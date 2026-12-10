import { Entity, Column, PrimaryGeneratedColumn, Index } from 'typeorm';
import { TipoOperario, EstadoOperario } from '../enums';
import type { EstadisticasOperario } from '../interfaces';

@Entity('operarios')
@Index(['tipo', 'estadoActual'])
@Index(['activo'])
export class Operario {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  nombre: string;

  @Column({
    type: 'enum',
    enum: TipoOperario,
  })
  tipo: TipoOperario;

  @Column({ default: true })
  activo: boolean;

  @Column('simple-array', { default: '' })
  pedidosAsignados: string[];

  @Column({
    type: 'enum',
    enum: EstadoOperario,
    default: EstadoOperario.DISPONIBLE,
  })
  estadoActual: EstadoOperario;

  @Column('int', { default: 0 })
  productividadHoy: number;

  @Column({ nullable: true })
  ubicacionActual: string;

  @Column({ nullable: true })
  email: string;

  @Column({ nullable: true })
  telefono: string;

  @Column('jsonb', { nullable: true })
  estadisticas: EstadisticasOperario;
}