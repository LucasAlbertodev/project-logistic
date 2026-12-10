import { EstadoPedido, Prioridad, PrioridadIncidencia, TipoIncidencia } from '../common/enums';

export interface IncidentView {
  id: string;
  type: TipoIncidencia;
  description: string;
  priority: PrioridadIncidencia;
  user: string;
  affectedProduct: string | null;
  resolved: boolean;
  solution: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface OperatorRef {
  id: string;
  name: string;
}

export interface OrderView {
  id: string;
  orderNumber: string;
  customer: string;
  email: string | null;
  phone: string | null;
  destination: string;
  priority: Prioridad;
  status: EstadoPedido;
  items: { sku: string; name: string; quantity: number; location: string | null }[];
  itemsCount: number;
  picker: OperatorRef | null;
  courier: OperatorRef | null;
  fragile: boolean;
  declaredValue: number | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  estimatedDelivery: string | null;
  overdue: boolean;
  totalMinutes: number | null;
  nextStates: EstadoPedido[];
  canAdvance: boolean;
  openIncidents: number;
  history: { timestamp: string; status: EstadoPedido; user: string; description: string }[];
  incidents: IncidentView[];
}

export interface OrderStats {
  active: number;
  deliveredToday: number;
  overdue: number;
  openIncidents: number;
  avgDeliveryMinutes: number | null;
  byStatus: Record<string, number>;
  byPriority: Record<string, number>;
  operators: { available: number; busy: number; total: number };
}
