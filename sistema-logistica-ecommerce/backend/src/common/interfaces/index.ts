import { EstadoPedido, TipoOperario, TipoCheckpoint } from '../enums';

export interface HistorialEvento {
  timestamp: Date;
  estado: EstadoPedido;
  usuario: string;
  tipoOperario?: TipoOperario;
  descripcion: string;
  ubicacion?: string;
  duracion?: number; // minutos en ese estado
}

export interface Checkpoint {
  id: string;
  timestamp: Date;
  tipo: TipoCheckpoint;
  descripcion: string;
  usuario: string;
  ubicacion: string;
  datosAdicionales?: any;
}

export interface Coordenadas {
  lat: number;
  lng: number;
}

export interface EstadisticasOperario {
  pedidosTotales: number;
  tiempoPromedio: number;
  tasaExito: number;
  incidenciasReportadas: number;
}

export interface ConfiguracionZona {
  alertaCapacidad?: number; // % para alertar
  tiempoPromedioEstancia?: number; // minutos
  operariosAsignados?: string[];
}

export interface MetricasOperativas {
  // Productividad
  pedidosProcesadosHoy: number;
  tiempoPromedioPreparacion: number;
  tiempoPromedioDespacho: number;
  tasaErrores: number;

  // Capacidad
  operariosDisponibles: number;
  operariosOcupados: number;
  capacidadUtilizada: number;

  // Alertas
  pedidosAtrasados: number;
  incidenciasAbiertas: number;
  stockCritico: number;

  // Rendimiento
  pedidosEntregadosHoy: number;
  tasaEntregaExitosa: number;
  satisfaccionCliente?: number;
}
