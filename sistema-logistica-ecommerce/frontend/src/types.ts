export type Priority = 'NORMAL' | 'EXPRESS' | 'URGENTE' | 'SAME_DAY';

export interface Incident {
  id: string;
  type: string;
  description: string;
  priority: 'BAJA' | 'MEDIA' | 'ALTA' | 'CRITICA';
  user: string;
  affectedProduct: string | null;
  resolved: boolean;
  solution: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface Order {
  id: string;
  orderNumber: string;
  customer: string;
  email: string | null;
  phone: string | null;
  destination: string;
  priority: Priority;
  status: string;
  items: { sku: string; name: string; quantity: number; location: string | null }[];
  itemsCount: number;
  picker: { id: string; name: string } | null;
  courier: { id: string; name: string } | null;
  fragile: boolean;
  declaredValue: number | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  estimatedDelivery: string | null;
  overdue: boolean;
  totalMinutes: number | null;
  nextStates: string[];
  canAdvance: boolean;
  openIncidents: number;
  history: { timestamp: string; status: string; user: string; description: string }[];
  incidents: Incident[];
}

export interface Stats {
  active: number;
  deliveredToday: number;
  overdue: number;
  openIncidents: number;
  avgDeliveryMinutes: number | null;
  byStatus: Record<string, number>;
  byPriority: Record<string, number>;
  operators: { available: number; busy: number; total: number };
}

export interface Operator {
  id: string;
  nombre: string;
  tipo: string;
  estadoActual: string;
}

export interface OrderPage {
  data: Order[];
  total: number;
  page: number;
  limit: number;
}
