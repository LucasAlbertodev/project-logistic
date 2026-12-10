import type { Incident, Operator, Order, OrderPage, Stats } from './types';

export const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

export class ApiError extends Error {}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const message = Array.isArray(body?.message) ? body.message.join(', ') : body?.message;
    throw new ApiError(message ?? `Error ${res.status}`);
  }
  return body as T;
}

const send = (method: string, body?: unknown): RequestInit => ({
  method,
  body: body === undefined ? undefined : JSON.stringify(body),
});

export interface Filters {
  search: string;
  status: string;
  priority: string;
  activeOnly: boolean;
}

export const api = {
  listOrders(f: Filters): Promise<OrderPage> {
    const q = new URLSearchParams({ limit: '100' });
    if (f.search.trim()) q.set('search', f.search.trim());
    if (f.status) q.set('status', f.status);
    if (f.priority) q.set('priority', f.priority);
    if (f.activeOnly) q.set('active', 'true');
    return request(`/orders?${q}`);
  },
  getOrder: (ref: string) => request<Order>(`/orders/${encodeURIComponent(ref)}`),
  stats: () => request<Stats>('/orders/stats'),
  operators: () => request<Operator[]>('/operators'),
  createOrder: (body: unknown) => request<Order>('/orders', send('POST', body)),
  advance: (ref: string) => request<Order>(`/orders/${ref}/advance`, send('PATCH', { user: 'Dashboard' })),
  changeStatus: (ref: string, status: string) =>
    request<Order>(`/orders/${ref}/status`, send('PATCH', { status, user: 'Dashboard' })),
  assign: (ref: string, operatorId: string) =>
    request<Order>(`/orders/${ref}/assign`, send('PATCH', { operatorId })),
  reportIncident: (ref: string, body: unknown) =>
    request<Order>(`/orders/${ref}/incidents`, send('POST', { ...(body as object), user: 'Dashboard' })),
  resolveIncident: (id: string, solution: string) =>
    request<Order>(`/incidents/${id}/resolve`, send('PATCH', { solution, user: 'Dashboard' })),
  qrUrl: (ref: string) => `${API_URL}/orders/${encodeURIComponent(ref)}/qr`,
};

export type { Incident };
