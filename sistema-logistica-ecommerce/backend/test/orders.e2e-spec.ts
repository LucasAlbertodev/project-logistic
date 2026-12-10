import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Client } from 'pg';
import request from 'supertest';
import { DataSource } from 'typeorm';

/**
 * Runs against a real Postgres (see docker-compose.yml) in a separate database,
 * so the development data is never touched.
 */
const TEST_DB = process.env.DB_NAME_TEST ?? 'logistica_test';

/** The suite truncates tables, so it must never point at the development database. */
function assertNotDevelopmentDatabase() {
  const development = process.env.DB_NAME ?? 'logistica';
  if (TEST_DB === development) {
    throw new Error(
      `Refusing to run e2e tests: DB_NAME_TEST ("${TEST_DB}") is the same as the development database.`,
    );
  }
}

async function ensureDatabase() {
  const admin = new Client({
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5432),
    user: process.env.DB_USER ?? 'logistica',
    password: process.env.DB_PASSWORD ?? 'logistica',
    database: 'postgres',
  });
  await admin.connect();
  const exists = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [TEST_DB]);
  if (exists.rowCount === 0) await admin.query(`CREATE DATABASE "${TEST_DB}"`);
  await admin.end();
}

describe('Orders API (e2e)', () => {
  let app: INestApplication;
  let http: ReturnType<typeof request>;

  const order = (over: object = {}) => ({
    customer: 'Test Customer',
    destination: 'Calle Falsa 123',
    items: [{ name: 'Teclado mecánico', quantity: 2 }],
    ...over,
  });
  const create = async (over: object = {}) =>
    (await http.post('/orders').send(order(over)).expect(201)).body;
  const advance = (ref: string) => http.patch(`/orders/${ref}/advance`).send({});

  beforeAll(async () => {
    assertNotDevelopmentDatabase();
    process.env.DB_NAME = TEST_DB;
    process.env.SEED_DEMO = 'false';
    process.env.DB_SYNCHRONIZE = 'true';
    await ensureDatabase();

    // Imported after the env is set so ConfigModule reads the test database.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { AppModule } = require('../src/app.module') as typeof import('../src/app.module');
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
    http = request(app.getHttpServer()) as unknown as ReturnType<typeof request>;

    const ds = app.get(DataSource);
    await ds.query('TRUNCATE incidencias, productos_pedido, pedidos, operarios CASCADE');
  });

  afterAll(async () => {
    await app?.close();
  });

  it('rejects invalid input and unknown fields', async () => {
    await http.post('/orders').send({}).expect(400);
    await http.post('/orders').send(order({ items: [] })).expect(400);
    await http.post('/orders').send(order({ hack: true })).expect(400);
    await http.post('/orders').send(order({ items: [{ name: 'x', quantity: 0 }] })).expect(400);
  });

  it('creates an order in PAGO_CONFIRMADO with an estimate by priority', async () => {
    const o = await create({ priority: 'SAME_DAY' });
    expect(o.orderNumber).toMatch(/^QR-[0-9A-F]{5}$/);
    expect(o.status).toBe('PAGO_CONFIRMADO');
    expect(o.itemsCount).toBe(2);
    expect(o.items[0].sku).toBe('SKU-TECLADO-MECANICO');
    const hours = (Date.parse(o.estimatedDelivery) - Date.parse(o.createdAt)) / 3_600_000;
    expect(Math.round(hours)).toBe(6);
    expect(o.history).toHaveLength(1);
  });

  it('refuses invalid transitions with 409 and keeps the state', async () => {
    const o = await create();
    const res = await http.patch(`/orders/${o.orderNumber}/status`).send({ status: 'ENTREGADO' }).expect(409);
    expect(res.body.message).toContain('PAGO_CONFIRMADO → ENTREGADO');
    expect((await http.get(`/orders/${o.orderNumber}`).expect(200)).body.status).toBe('PAGO_CONFIRMADO');
  });

  it('walks the full flow to ENTREGADO and then refuses to move', async () => {
    const o = await create();
    let last: any;
    for (let i = 0; i < 7; i++) last = (await advance(o.orderNumber).expect(200)).body;
    expect(last.status).toBe('ENTREGADO');
    expect(last.history.map((h: any) => h.status)).toHaveLength(8);
    expect(last.totalMinutes).toBeGreaterThanOrEqual(0);
    expect(last.canAdvance).toBe(false);
    await advance(o.orderNumber).expect(409);
  });

  it('a critical incident holds the order; resolving and resuming returns to the previous state', async () => {
    const o = await create();
    await advance(o.orderNumber);
    await advance(o.orderNumber); // EN_PICKING

    const held = (
      await http
        .post(`/orders/${o.orderNumber}/incidents`)
        .send({ type: 'PRODUCTO_DAÑADO', description: 'Caja rota', priority: 'CRITICA' })
        .expect(201)
    ).body;
    expect(held.status).toBe('RETENIDO');
    expect(held.openIncidents).toBe(1);

    await http.patch(`/orders/${o.orderNumber}/status`).send({ status: 'EN_EMPAQUE' }).expect(409);
    const resolved = (
      await http.patch(`/incidents/${held.incidents[0].id}/resolve`).send({ solution: 'Repuesto' }).expect(200)
    ).body;
    expect(resolved.openIncidents).toBe(0);
    await http.patch(`/incidents/${held.incidents[0].id}/resolve`).send({ solution: 'otra vez' }).expect(409);

    const resumed = (await http.patch(`/orders/${o.orderNumber}/status`).send({ status: 'EN_PICKING' }).expect(200)).body;
    expect(resumed.status).toBe('EN_PICKING');
  });

  it('a low priority incident does not hold the order', async () => {
    const o = await create();
    const res = await http
      .post(`/orders/${o.orderNumber}/incidents`)
      .send({ type: 'OTRO', description: 'Etiqueta ilegible', priority: 'BAJA' })
      .expect(201);
    expect(res.body.status).toBe('PAGO_CONFIRMADO');
    expect(res.body.openIncidents).toBe(1);
  });

  it('assigns operators, marks them busy and frees them when the order finishes', async () => {
    const picker = (await http.post('/operators').send({ name: 'Pat Picker', type: 'PICKER' }).expect(201)).body;
    const boss = (await http.post('/operators').send({ name: 'Sam Super', type: 'SUPERVISOR' }).expect(201)).body;
    const o = await create();

    await http.patch(`/orders/${o.orderNumber}/assign`).send({ operatorId: boss.id }).expect(400);
    const assigned = (await http.patch(`/orders/${o.orderNumber}/assign`).send({ operatorId: picker.id }).expect(200)).body;
    expect(assigned.picker).toEqual({ id: picker.id, name: 'Pat Picker' });

    const busy = (await http.get('/operators?status=OCUPADO').expect(200)).body;
    expect(busy.map((x: any) => x.id)).toContain(picker.id);

    await http.patch(`/orders/${o.orderNumber}/status`).send({ status: 'CANCELADO' }).expect(200);
    const free = (await http.get('/operators?status=DISPONIBLE').expect(200)).body;
    expect(free.map((x: any) => x.id)).toContain(picker.id);
  });

  it('filters, searches and reports stats', async () => {
    const urgent = await create({ customer: 'Zoe Zapata', priority: 'URGENTE' });
    const done = await create({ customer: 'Dana Delivered' });
    for (let i = 0; i < 7; i++) await advance(done.orderNumber).expect(200);

    const bySearch = (await http.get('/orders').query({ search: 'zapata' }).expect(200)).body;
    expect(bySearch.data.map((x: any) => x.orderNumber)).toEqual([urgent.orderNumber]);

    const byPriority = (await http.get('/orders').query({ priority: 'URGENTE', active: 'true' }).expect(200)).body;
    expect(byPriority.data.every((x: any) => x.priority === 'URGENTE')).toBe(true);

    const delivered = (await http.get('/orders').query({ status: 'ENTREGADO' }).expect(200)).body;
    expect(delivered.data.map((x: any) => x.orderNumber)).toContain(done.orderNumber);

    const stats = (await http.get('/orders/stats').expect(200)).body;
    expect(stats.deliveredToday).toBeGreaterThanOrEqual(1);
    expect(stats.avgDeliveryMinutes).toBeGreaterThanOrEqual(0);
    expect(stats.active).toBeGreaterThanOrEqual(1);
    expect(stats.byStatus.ENTREGADO).toBeGreaterThanOrEqual(1);
  });

  it('serves a PNG QR label and 404s for unknown orders', async () => {
    const o = await create();
    const res = await http.get(`/orders/${o.orderNumber}/qr`).expect(200);
    expect(res.headers['content-type']).toContain('image/png');
    await http.get('/orders/QR-NOPE1').expect(404);
    await http.patch('/incidents/not-a-uuid/resolve').send({ solution: 'x' }).expect(404);
  });
});
