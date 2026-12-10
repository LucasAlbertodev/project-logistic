# Project Logistic

Order-fulfilment dashboard for an e-commerce warehouse. Orders move through a validated lifecycle (payment → picking → packing → quality control → dispatch → delivery), every change is stored with its history, and all connected screens update in real time.

![CI](https://github.com/LucasAlbertodev/project-logistic/actions/workflows/ci.yml/badge.svg)

## Features

- **Order lifecycle** with 15 states from the `EstadoPedido` domain model. Invalid jumps are rejected with `409`; every transition is recorded in the order history with user and duration.
- **Priorities and delivery estimate**: Normal (72 h), Express (24 h), Urgent (12 h), Same day (6 h). Late orders are flagged.
- **Incidents**: 10 types, 4 priorities. High and critical incidents put the order on hold (`RETENIDO`); it can only resume to the state it was held from.
- **Operators**: pickers, packers, controllers and couriers. Assigning marks them busy; they are freed when the order finishes.
- **Live dashboard**: KPIs, search and filters, order detail with timeline, QR label, assignment and incident handling. Updates arrive over Socket.IO.
- **QR labels** (PNG) that encode the order number.
- **Swagger docs** at `/api`.
- **PostgreSQL + TypeORM**, demo data seeded on first start.

## Stack

| Layer    | Tech                                                        |
|----------|-------------------------------------------------------------|
| Backend  | NestJS 11, TypeORM, PostgreSQL 16, Socket.IO, class-validator, Swagger |
| Frontend | Vite, TypeScript (no framework), socket.io-client           |
| Tooling  | Docker Compose, Jest + Supertest, GitHub Actions            |

```
sistema-logistica-ecommerce/
├── docker-compose.yml   PostgreSQL
├── backend/             NestJS API + WebSocket gateway
└── frontend/            Dashboard
```

## Run locally

Requires Node.js 20+ and Docker.

```bash
cd sistema-logistica-ecommerce

# 1. Database (PostgreSQL on :5432)
docker compose up -d

# 2. Backend on http://localhost:3000 (Swagger: /api)
cd backend
npm install
npm run start:dev

# 3. Frontend on http://localhost:5173 (new terminal)
cd ../frontend
npm install
npm run dev
```

Defaults work without any `.env`. To change them, copy `backend/.env.example` to `backend/.env` (database credentials, `PORT`, `SEED_DEMO`) and `frontend/.env.example` to `frontend/.env` (`VITE_API_URL`).

Reset the database (and the demo data) with `docker compose down -v`.

## API

Full, interactive documentation: **`http://localhost:3000/api`**. Summary:

| Method | Path                         | Description                                          |
|--------|------------------------------|------------------------------------------------------|
| GET    | `/orders`                    | List with `status`, `priority`, `search`, `active`, `page`, `limit` |
| GET    | `/orders/stats`              | KPIs (active, delivered today, late, incidents, averages) |
| GET    | `/orders/:ref`               | Detail with history and incidents (`ref` = id or `QR-XXXXX`) |
| GET    | `/orders/:ref/qr`            | QR label (PNG)                                       |
| POST   | `/orders`                    | Create an order                                      |
| PATCH  | `/orders/:ref/advance`       | Next step of the normal flow                         |
| PATCH  | `/orders/:ref/status`        | Move to a specific state (validated)                 |
| PATCH  | `/orders/:ref/assign`        | Assign a picker/packer or courier                    |
| POST   | `/orders/:ref/incidents`     | Report an incident                                   |
| GET    | `/incidents`                 | Latest incidents (`?resolved=true\|false`)           |
| PATCH  | `/incidents/:id/resolve`     | Resolve an incident                                  |
| GET/POST | `/operators`               | List / register operators                            |
| PATCH  | `/operators/:id/status`      | Change availability                                  |

### Socket.IO events (server → client)

| Event           | Payload                              | When                                   |
|-----------------|--------------------------------------|----------------------------------------|
| `queue_updated` | active orders (clients refetch with their own filters) | any order change |
| `stats_updated` | KPI object                           | any order change                       |
| `order_alert`   | `{ message, order }`                 | an incident is reported                |

## Tests

```bash
cd sistema-logistica-ecommerce/backend
npm test            # unit tests
npm run test:e2e    # API tests against PostgreSQL (needs `docker compose up -d`)
```

The e2e suite uses its own database (`logistica_test`), so development data is never touched. CI runs build, unit and e2e tests for the backend and a build for the frontend on every push and pull request.

## Known limits

- `DB_SYNCHRONIZE=true` creates tables from the entities. Fine for development; production needs migrations.
- No authentication yet: anyone who can reach the API can create orders and change states.
- The `logistica`, `incidencias`, `rutas` and `zonas` modules are scaffolding; routes and zones are not implemented.
- The dashboard is not covered by automated tests.

## License

MIT
