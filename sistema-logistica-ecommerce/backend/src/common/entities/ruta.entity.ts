import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  Index,
  JoinColumn,
} from 'typeorm';
import { EstadoRuta } from '../enums';
import { Operario } from './operario.entity';

@Entity('rutas')
@Index(['repartidor', 'fecha'])
@Index(['estado'])
export class Ruta {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Operario, { eager: true })
  @JoinColumn({ name: 'repartidorId' })
  repartidor!: Operario;

  @CreateDateColumn()
  fecha!: Date;

  @Column('simple-array')
  pedidos!: string[];

  @Column({
    type: 'enum',
    enum: EstadoRuta,
    default: EstadoRuta.PLANIFICADA,
  })
  estado!: EstadoRuta;

  @Column('decimal', { precision: 10, scale: 2, nullable: true })
  distanciaTotal!: number; // km

  @Column('int', { nullable: true })
  tiempoEstimado!: number; // minutos

  @Column('simple-array', { nullable: true })
  ordenOptimizado!: string[];

  @Column({ type: 'timestamp', nullable: true })
  horaInicio!: Date;

  @Column({ type: 'timestamp', nullable: true })
  horaFin!: Date;

  @Column('int', { default: 0 })
  pedidosEntregados!: number;

  @Column('int', { default: 0 })
  pedidosFallidos!: number;

  @Column('text', { nullable: true })
  observaciones!: string;
}
