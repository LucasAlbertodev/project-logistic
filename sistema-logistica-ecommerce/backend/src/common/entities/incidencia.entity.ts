import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  Index,
  JoinColumn,
} from 'typeorm';
import { TipoIncidencia, PrioridadIncidencia } from '../enums';
import { Pedido } from './pedido.entity';

@Entity('incidencias')
@Index(['pedido', 'resuelta'])
@Index(['tipo', 'prioridad'])
@Index(['fechaResolucion'])
export class Incidencia {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @CreateDateColumn()
  timestamp: Date;

  @Column({
    type: 'enum',
    enum: TipoIncidencia,
  })
  tipo: TipoIncidencia;

  @Column('text')
  descripcion: string;

  @Column()
  usuario: string;

  @ManyToOne(() => Pedido, (pedido) => pedido.incidencias, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'pedidoId' })
  pedido: Pedido;

  @Column({ nullable: true })
  productoAfectado: string;

  @Column({ default: false })
  resuelta: boolean;

  @Column({ type: 'text', nullable: true })
  solucion: string;

  @Column('simple-array', { nullable: true })
  imagenes: string[];

  @Column({
    type: 'enum',
    enum: PrioridadIncidencia,
    default: PrioridadIncidencia.MEDIA,
  })
  prioridad: PrioridadIncidencia;

  @Column({ type: 'timestamp', nullable: true })
  fechaResolucion: Date;

  @Column({ nullable: true })
  resueltoP!: string;
}
