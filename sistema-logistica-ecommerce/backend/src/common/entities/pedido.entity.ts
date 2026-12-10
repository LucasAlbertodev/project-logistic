import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  Index,
} from 'typeorm';
import { EstadoPedido, Prioridad } from '../enums';
import type { HistorialEvento, Checkpoint, Coordenadas } from '../interfaces';
import { ProductoPedido } from './producto-pedido.entity';
import { Incidencia } from './incidencia.entity';

@Entity('pedidos')
@Index(['estado', 'prioridad', 'fechaCreacion'])
@Index(['numeroOrden'], { unique: true })
@Index(['preparadorAsignado'])
@Index(['repartidorAsignado'])
@Index(['estado', 'ventanaEntrega'])
export class Pedido {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  numeroOrden: string;

  @Column({
    type: 'enum',
    enum: EstadoPedido,
    default: EstadoPedido.PAGO_CONFIRMADO,
  })
  estado: EstadoPedido;

  @Column({
    type: 'enum',
    enum: Prioridad,
    default: Prioridad.NORMAL,
  })
  prioridad: Prioridad;

  // === INFORMACIÓN DEL CLIENTE ===
  @Column()
  cliente: string;

  @Column({ nullable: true })
  email: string;

  @Column({ nullable: true })
  telefono: string;

  @Column('text')
  destino: string;

  @Column({ nullable: true })
  codigoPostal: string;

  @Column('jsonb', { nullable: true })
  coordenadas: Coordenadas;

  // === PRODUCTOS (RELACIÓN) ===
  @OneToMany(() => ProductoPedido, (producto) => producto.pedido, {
    cascade: true,
    eager: true,
  })
  productos: ProductoPedido[];

  @Column('decimal', { precision: 10, scale: 2, nullable: true })
  pesoTotal: number;

  @Column('decimal', { precision: 10, scale: 2, nullable: true })
  volumenTotal: number;

  // === ASIGNACIONES ===
  @Column({ nullable: true })
  preparadorAsignado: string;

  @Column({ nullable: true })
  repartidorAsignado: string;

  // === TIEMPOS ===
  @CreateDateColumn()
  fechaCreacion: Date;

  @UpdateDateColumn()
  fechaActualizacion: Date;

  @Column({ type: 'timestamp', nullable: true })
  ventanaEntrega: Date;

  @Column({ type: 'timestamp', nullable: true })
  horaEstimadaEntrega: Date;

  @Column('int', { nullable: true })
  tiempoEnPreparacion: number; // minutos

  @Column('int', { nullable: true })
  tiempoEnDespacho: number;

  @Column('int', { nullable: true })
  tiempoTotal: number;

  // === TRAZABILIDAD ===
  @Column({ type: 'text', nullable: true })
  observaciones: string;

  @Column({ type: 'text', nullable: true })
  qrCode: string;

  @Column({ nullable: true })
  codigoBarras: string;

  @Column({ nullable: true })
  numeroSeguimiento: string;

  // === CONTEXTO OPERATIVO ===
  @Column({ type: 'jsonb', default: [] })
  historial: HistorialEvento[];

  @OneToMany(() => Incidencia, (incidencia) => incidencia.pedido, {
    cascade: true,
    eager: true,
  })
  incidencias: Incidencia[];

  @Column({ type: 'jsonb', default: [] })
  checkpoints: Checkpoint[];

  // === FLAGS DE CONTROL ===
  @Column({ default: false })
  requiereVerificacionExtra: boolean;

  @Column({ default: false })
  fragil: boolean;

  @Column({ default: false })
  requiereRefrigeracion: boolean;

  @Column('decimal', { precision: 10, scale: 2, nullable: true })
  valorDeclarado: number;
}
