import { io } from 'socket.io-client';
import { api, API_URL, type Filters } from './api';
import {
  INCIDENT_LABEL, OPERATOR_LABEL, PRIORITY_LABEL, STATUS_LABEL,
  esc, formatDateTime, formatDuration, label,
} from './labels';
import type { Operator, Order, Stats } from './types';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const body = $<HTMLTableSectionElement>('queue-body');
const kpis = $<HTMLElement>('kpis');
const conn = $<HTMLElement>('conn');
const toast = $<HTMLElement>('toast');
const detail = $<HTMLDialogElement>('detail');
const count = $<HTMLElement>('count');
const fSearch = $<HTMLInputElement>('f-search');
const fStatus = $<HTMLSelectElement>('f-status');
const fPriority = $<HTMLSelectElement>('f-priority');
const fActive = $<HTMLInputElement>('f-active');

let operators: Operator[] = [];
let openRef: string | null = null;
let openSignature = '';

// ---------- helpers ----------

function statusClass(s: string): string {
  if (s === 'ENTREGADO') return 'st-done';
  if (['RETENIDO', 'STOCK_INCOMPLETO', 'ENTREGA_FALLIDA'].includes(s)) return 'st-warn';
  if (['CANCELADO', 'EXTRAVIADO', 'CONTROL_RECHAZADO', 'DEVUELTO_A_DEPOSITO'].includes(s)) return 'st-bad';
  if (['EN_ZONA_DESPACHO', 'EN_TRANSITO'].includes(s)) return 'st-move';
  if (['EN_PICKING', 'EN_EMPAQUE', 'EN_CONTROL_CALIDAD'].includes(s)) return 'st-flow';
  return 'st-prep';
}
const badge = (s: string) => `<span class="badge ${statusClass(s)}">${esc(label(STATUS_LABEL, s))}</span>`;
const prBadge = (p: string) => `<span class="badge pr-${esc(p)}">${esc(label(PRIORITY_LABEL, p))}</span>`;

let toastTimer: number | undefined;
function showToast(message: string, kind: '' | 'error' | 'alert' = '') {
  toast.textContent = message;
  toast.className = `toast ${kind}`;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.add('hidden'), 5000);
}

async function run<T>(action: Promise<T>): Promise<T | undefined> {
  try {
    return await action;
  } catch (e) {
    showToast(e instanceof Error ? e.message : 'Error inesperado', 'error');
    return undefined;
  }
}

function filters(): Filters {
  return { search: fSearch.value, status: fStatus.value, priority: fPriority.value, activeOnly: fActive.checked };
}

// ---------- rendering ----------

function renderKpis(s: Stats) {
  const cards: [string, string | number, string][] = [
    ['Pedidos activos', s.active, ''],
    ['Entregados hoy', s.deliveredToday, 'good'],
    ['Atrasados', s.overdue, s.overdue ? 'bad' : ''],
    ['Incidencias abiertas', s.openIncidents, s.openIncidents ? 'bad' : ''],
    ['Tiempo prom. entrega', formatDuration(s.avgDeliveryMinutes), ''],
    ['Operarios libres', `${s.operators.available} / ${s.operators.total}`, ''],
  ];
  kpis.innerHTML = cards
    .map(([name, value, cls]) => `<div class="kpi ${cls}"><b>${esc(value)}</b><span>${esc(name)}</span></div>`)
    .join('');
}

function renderQueue(orders: Order[], total: number) {
  count.textContent = `${orders.length} de ${total} pedidos`;
  if (orders.length === 0) {
    body.innerHTML = '<tr><td colspan="7" class="empty">No hay pedidos con estos filtros.</td></tr>';
    return;
  }
  body.innerHTML = orders
    .map((o) => {
      const rowClass = o.status === 'RETENIDO' ? 'row-hold' : o.overdue ? 'row-late' : '';
      const assigned = [o.picker?.name, o.courier?.name].filter(Boolean).map(esc).join(' · ') || '—';
      return `<tr class="${rowClass}">
        <td class="mono">${esc(o.orderNumber)}${o.openIncidents ? '<span class="flag" title="Incidencias abiertas">⚠</span>' : ''}</td>
        <td>${esc(o.customer)}<br><span class="muted small">${esc(o.itemsCount)} u. · ${esc(o.destination)}</span></td>
        <td>${prBadge(o.priority)}</td>
        <td>${badge(o.status)}</td>
        <td>${esc(formatDateTime(o.estimatedDelivery))}${o.overdue ? ' · atrasado' : ''}</td>
        <td>${assigned}</td>
        <td class="actions">
          ${o.canAdvance ? `<button class="btn btn-sm" data-advance="${esc(o.id)}">Avanzar</button>` : ''}
          <button class="btn btn-sm" data-detail="${esc(o.id)}">Detalle</button>
        </td>
      </tr>`;
    })
    .join('');
}

function operatorSelect(id: string, types: string[], current: string | undefined): string {
  const opts = operators
    .filter((o) => types.includes(o.tipo))
    .map((o) => `<option value="${esc(o.id)}" ${o.id === current ? 'selected' : ''}>${esc(o.nombre)} (${esc(label(OPERATOR_LABEL, o.tipo))}${o.estadoActual === 'OCUPADO' ? ', ocupado' : ''})</option>`)
    .join('');
  return `<select id="${id}"><option value="">Sin asignar</option>${opts}</select>`;
}

function renderDetail(o: Order) {
  const terminal = o.nextStates.length === 0;
  detail.innerHTML = `<div class="dlg">
    <div class="dlg-head">
      <div>
        <h2><span class="mono">${esc(o.orderNumber)}</span></h2>
        ${badge(o.status)} ${prBadge(o.priority)} ${o.fragile ? '<span class="badge st-warn">Frágil</span>' : ''}
        ${o.overdue ? '<span class="badge st-bad">Atrasado</span>' : ''}
      </div>
      <button class="btn btn-sm" data-close>Cerrar</button>
    </div>

    <div class="cols">
      <dl>
        <dt>Cliente</dt><dd>${esc(o.customer)}</dd>
        <dt>Dirección</dt><dd>${esc(o.destination)}</dd>
        <dt>Contacto</dt><dd>${esc([o.email, o.phone].filter(Boolean).join(' · ') || '—')}</dd>
        <dt>Productos</dt><dd>${o.items.map((i) => `${esc(i.quantity)} × ${esc(i.name)} <span class="muted small">${esc(i.sku)}</span>`).join('<br>')}</dd>
        <dt>Creado</dt><dd>${esc(formatDateTime(o.createdAt))}</dd>
        <dt>Entrega est.</dt><dd>${esc(formatDateTime(o.estimatedDelivery))}</dd>
        <dt>Tiempo total</dt><dd>${esc(formatDuration(o.totalMinutes))}</dd>
        ${o.notes ? `<dt>Notas</dt><dd>${esc(o.notes)}</dd>` : ''}
      </dl>
      <img class="qr" alt="Código QR ${esc(o.orderNumber)}" src="${esc(api.qrUrl(o.orderNumber))}" />
    </div>

    ${terminal ? '' : `
    <h3>Acciones</h3>
    <div class="btns">
      ${o.nextStates.map((s) => `<button class="btn btn-sm ${['CANCELADO', 'EXTRAVIADO'].includes(s) ? 'btn-danger' : ''}" data-status="${esc(s)}">→ ${esc(label(STATUS_LABEL, s))}</button>`).join('')}
    </div>

    <h3>Asignación</h3>
    <div class="inline-form">
      <label>Piso (picking / empaque)${operatorSelect('as-picker', ['PREPARADOR', 'PICKER', 'EMPACADOR'], o.picker?.id)}</label>
      <label>Reparto${operatorSelect('as-courier', ['REPARTIDOR'], o.courier?.id)}</label>
    </div>

    <h3>Reportar incidencia</h3>
    <form id="incident-form" class="inline-form">
      <select id="inc-type">${Object.entries(INCIDENT_LABEL).map(([k, v]) => `<option value="${esc(k)}">${esc(v)}</option>`).join('')}</select>
      <select id="inc-priority"><option value="BAJA">Baja</option><option value="MEDIA" selected>Media</option><option value="ALTA">Alta (retiene)</option><option value="CRITICA">Crítica (retiene)</option></select>
      <input id="inc-desc" required placeholder="Descripción" style="flex-basis:100%" />
      <button class="btn btn-danger btn-inline" type="submit">Reportar</button>
    </form>`}

    ${o.incidents.length ? `<h3>Incidencias</h3>${o.incidents.map((i) => `
      <div class="incident ${i.resolved ? '' : 'open'}">
        <b>${esc(label(INCIDENT_LABEL, i.type))}</b> · ${esc(i.priority)} · ${esc(formatDateTime(i.createdAt))}<br>${esc(i.description)}
        ${i.resolved
          ? `<br><span class="muted">Resuelta: ${esc(i.solution)}</span>`
          : `<form class="inline-form" data-resolve="${esc(i.id)}" style="margin-top:8px"><input required placeholder="Solución" /><button class="btn btn-sm btn-inline" type="submit">Resolver</button></form>`}
      </div>`).join('')}` : ''}

    <h3>Historial</h3>
    <ul class="timeline">
      ${[...o.history].reverse().map((h) => `<li><b>${esc(label(STATUS_LABEL, h.status))}</b> · ${esc(formatDateTime(h.timestamp))}<br><span class="muted">${esc(h.description)} — ${esc(h.user)}</span></li>`).join('')}
    </ul>
  </div>`;
}

const signature = (o: Order) =>
  [o.updatedAt, o.history.length, o.incidents.map((i) => i.resolved).join(), o.picker?.id, o.courier?.id].join('|');

async function openDetail(ref: string) {
  const order = await run(api.getOrder(ref));
  if (!order) return;
  openRef = ref;
  openSignature = signature(order);
  renderDetail(order);
  if (!detail.open) detail.showModal();
}

// ---------- data loading ----------

let reloadTimer: number | undefined;
function scheduleReload() {
  window.clearTimeout(reloadTimer);
  reloadTimer = window.setTimeout(reload, 150);
}

async function reload() {
  const page = await run(api.listOrders(filters()));
  if (page) renderQueue(page.data, page.total);
  if (openRef && detail.open) {
    const fresh = await run(api.getOrder(openRef));
    if (fresh && signature(fresh) !== openSignature) {
      openSignature = signature(fresh);
      renderDetail(fresh);
    }
  }
}

async function loadOperators() {
  operators = (await run(api.operators())) ?? operators;
}

// ---------- events ----------

body.addEventListener('click', async (e) => {
  const target = (e.target as HTMLElement).closest<HTMLElement>('button');
  if (!target) return;
  if (target.dataset.detail) return openDetail(target.dataset.detail);
  if (target.dataset.advance) {
    target.setAttribute('disabled', '');
    await run(api.advance(target.dataset.advance));
    scheduleReload();
  }
});

detail.addEventListener('click', async (e) => {
  const el = e.target as HTMLElement;
  if (el === detail || el.closest('[data-close]')) return detail.close();
  const statusBtn = el.closest<HTMLElement>('[data-status]');
  if (statusBtn && openRef) {
    if (statusBtn.dataset.status === 'CANCELADO' && !confirm('¿Cancelar este pedido? No se puede deshacer.')) return;
    const updated = await run(api.changeStatus(openRef, statusBtn.dataset.status!));
    if (updated) await openDetail(openRef);
  }
});

detail.addEventListener('change', async (e) => {
  const el = e.target as HTMLSelectElement;
  if ((el.id === 'as-picker' || el.id === 'as-courier') && el.value && openRef) {
    const updated = await run(api.assign(openRef, el.value));
    if (updated) {
      await loadOperators();
      await openDetail(openRef);
    }
  }
});

detail.addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target as HTMLFormElement;
  if (!openRef) return;
  if (form.id === 'incident-form') {
    const updated = await run(
      api.reportIncident(openRef, {
        type: $<HTMLSelectElement>('inc-type').value,
        priority: $<HTMLSelectElement>('inc-priority').value,
        description: $<HTMLInputElement>('inc-desc').value,
      }),
    );
    if (updated) await openDetail(openRef);
  } else if (form.dataset.resolve) {
    const solution = form.querySelector('input')!.value;
    const updated = await run(api.resolveIncident(form.dataset.resolve, solution));
    if (updated) await openDetail(openRef);
  }
});

detail.addEventListener('close', () => {
  openRef = null;
});

$<HTMLFormElement>('order-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target as HTMLFormElement;
  const created = await run(
    api.createOrder({
      customer: $<HTMLInputElement>('customer').value,
      destination: $<HTMLInputElement>('destination').value,
      priority: $<HTMLSelectElement>('priority').value,
      fragile: $<HTMLInputElement>('fragile').checked,
      items: [{ name: $<HTMLInputElement>('product').value, quantity: Number($<HTMLInputElement>('quantity').value) }],
    }),
  );
  if (created) {
    form.reset();
    showToast(`Pedido ${created.orderNumber} creado`);
  }
});

for (const el of [fSearch, fStatus, fPriority, fActive]) {
  el.addEventListener(el === fSearch ? 'input' : 'change', scheduleReload);
}

// ---------- boot ----------

fStatus.innerHTML += Object.entries(STATUS_LABEL).map(([k, v]) => `<option value="${esc(k)}">${esc(v)}</option>`).join('');
fPriority.innerHTML += Object.entries(PRIORITY_LABEL).map(([k, v]) => `<option value="${esc(k)}">${esc(v)}</option>`).join('');

const socket = io(API_URL);
socket.on('connect', async () => {
  conn.textContent = 'En vivo';
  conn.className = 'pill pill-on';
  await loadOperators();
  await reload();
  const stats = await run(api.stats());
  if (stats) renderKpis(stats);
});
socket.on('disconnect', () => {
  conn.textContent = 'Sin conexión';
  conn.className = 'pill pill-off';
});
socket.on('queue_updated', scheduleReload);
socket.on('stats_updated', (s: Stats) => renderKpis(s));
socket.on('order_alert', (d: { message: string }) => showToast(d.message, 'alert'));
