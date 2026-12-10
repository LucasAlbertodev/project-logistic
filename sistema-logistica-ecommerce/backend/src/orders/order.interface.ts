export type OrderStatus =
  | 'PREPARANDO'
  | 'LISTO_PARA_DESPACHO'
  | 'ENTREGADO'
  | 'INCIDENCIA';

export type ScanAction = 'CARGA' | 'DESCARGA' | 'INCIDENCIA';

export interface IOrder {
  id: string;
  customer: string;
  itemsCount: number;
  status: OrderStatus;
  updatedAt: string;
}
