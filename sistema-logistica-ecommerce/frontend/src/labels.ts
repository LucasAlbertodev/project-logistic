export const STATUS_LABEL: Record<string, string> = {
  PAGO_CONFIRMADO: 'Pago confirmado',
  EN_PREPARACION: 'En preparación',
  STOCK_INCOMPLETO: 'Stock incompleto',
  EN_PICKING: 'En picking',
  EN_EMPAQUE: 'En empaque',
  EN_CONTROL_CALIDAD: 'Control de calidad',
  CONTROL_RECHAZADO: 'Control rechazado',
  EN_ZONA_DESPACHO: 'En despacho',
  EN_TRANSITO: 'En tránsito',
  ENTREGADO: 'Entregado',
  ENTREGA_FALLIDA: 'Entrega fallida',
  DEVUELTO_A_DEPOSITO: 'Devuelto a depósito',
  RETENIDO: 'Retenido',
  CANCELADO: 'Cancelado',
  EXTRAVIADO: 'Extraviado',
};

export const PRIORITY_LABEL: Record<string, string> = {
  NORMAL: 'Normal',
  EXPRESS: 'Express',
  URGENTE: 'Urgente',
  SAME_DAY: 'Mismo día',
};

export const INCIDENT_LABEL: Record<string, string> = {
  PRODUCTO_FALTANTE: 'Producto faltante',
  PRODUCTO_DAÑADO: 'Producto dañado',
  STOCK_INSUFICIENTE: 'Stock insuficiente',
  ERROR_PICKING: 'Error de picking',
  ERROR_EMPAQUE: 'Error de empaque',
  CONTROL_RECHAZADO: 'Control rechazado',
  DIRECCION_INCORRECTA: 'Dirección incorrecta',
  CLIENTE_AUSENTE: 'Cliente ausente',
  ACCIDENTE: 'Accidente',
  OTRO: 'Otro',
};

export const OPERATOR_LABEL: Record<string, string> = {
  PREPARADOR: 'Preparador',
  PICKER: 'Picker',
  EMPACADOR: 'Empacador',
  CONTROLADOR: 'Controlador',
  SUPERVISOR: 'Supervisor',
  REPARTIDOR: 'Repartidor',
};

export const label = (map: Record<string, string>, key: string) => map[key] ?? key;

/** Escape text before inserting it in innerHTML (customer names are user input). */
export function esc(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );
}

export function formatDuration(minutes: number | null): string {
  if (minutes === null) return '—';
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  return `${h} h ${minutes % 60} min`;
}

export function formatDateTime(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('es-AR', {
    day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
  });
}
