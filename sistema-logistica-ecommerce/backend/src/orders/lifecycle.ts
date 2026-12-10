import { EstadoPedido, Prioridad } from '../common/enums';

export const TERMINAL_STATES: EstadoPedido[] = [
  EstadoPedido.ENTREGADO,
  EstadoPedido.CANCELADO,
  EstadoPedido.EXTRAVIADO,
  EstadoPedido.DEVUELTO_A_DEPOSITO,
];

/** Next step of the normal flow, used by the "advance" action. */
export const HAPPY_PATH: Partial<Record<EstadoPedido, EstadoPedido>> = {
  [EstadoPedido.PAGO_CONFIRMADO]: EstadoPedido.EN_PREPARACION,
  [EstadoPedido.EN_PREPARACION]: EstadoPedido.EN_PICKING,
  [EstadoPedido.EN_PICKING]: EstadoPedido.EN_EMPAQUE,
  [EstadoPedido.EN_EMPAQUE]: EstadoPedido.EN_CONTROL_CALIDAD,
  [EstadoPedido.EN_CONTROL_CALIDAD]: EstadoPedido.EN_ZONA_DESPACHO,
  [EstadoPedido.EN_ZONA_DESPACHO]: EstadoPedido.EN_TRANSITO,
  [EstadoPedido.EN_TRANSITO]: EstadoPedido.ENTREGADO,
};

const E = EstadoPedido;

const TRANSITIONS: Partial<Record<EstadoPedido, EstadoPedido[]>> = {
  [E.PAGO_CONFIRMADO]: [E.EN_PREPARACION, E.CANCELADO],
  [E.EN_PREPARACION]: [E.EN_PICKING, E.STOCK_INCOMPLETO, E.RETENIDO, E.CANCELADO],
  [E.STOCK_INCOMPLETO]: [E.EN_PREPARACION, E.CANCELADO],
  [E.EN_PICKING]: [E.EN_EMPAQUE, E.RETENIDO, E.CANCELADO],
  [E.EN_EMPAQUE]: [E.EN_CONTROL_CALIDAD, E.RETENIDO],
  [E.EN_CONTROL_CALIDAD]: [E.EN_ZONA_DESPACHO, E.CONTROL_RECHAZADO],
  [E.CONTROL_RECHAZADO]: [E.EN_EMPAQUE, E.CANCELADO],
  [E.EN_ZONA_DESPACHO]: [E.EN_TRANSITO, E.RETENIDO],
  [E.EN_TRANSITO]: [E.ENTREGADO, E.ENTREGA_FALLIDA, E.EXTRAVIADO],
  [E.ENTREGA_FALLIDA]: [E.EN_TRANSITO, E.DEVUELTO_A_DEPOSITO],
};

export function isTerminal(state: EstadoPedido): boolean {
  return TERMINAL_STATES.includes(state);
}

/**
 * States reachable from `current`. A held order (RETENIDO) can resume only
 * to the state it was held from, or be cancelled.
 */
export function allowedNext(
  current: EstadoPedido,
  previousState?: EstadoPedido,
): EstadoPedido[] {
  if (current === E.RETENIDO) {
    return previousState ? [previousState, E.CANCELADO] : [E.CANCELADO];
  }
  return TRANSITIONS[current] ?? [];
}

/** Hours a delivery may take, by priority. Used for the delivery estimate. */
export const SLA_HOURS: Record<Prioridad, number> = {
  [Prioridad.NORMAL]: 72,
  [Prioridad.EXPRESS]: 24,
  [Prioridad.URGENTE]: 12,
  [Prioridad.SAME_DAY]: 6,
};
