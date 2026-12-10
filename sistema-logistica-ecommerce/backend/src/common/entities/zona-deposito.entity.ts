import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';
import { TipoZona } from '../enums';
import type { ConfiguracionZona } from '../interfaces';

@Entity('zonas_deposito')
export class ZonaDeposito {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  nombre: string;

  @Column({
    type: 'enum',
    enum: TipoZona,
  })
  tipo: TipoZona;

  @Column('int')
  capacidad: number;

  @Column('int', { default: 0 })
  ocupacion: number;

  @Column('simple-array', { default: '' })
  pedidosEnZona: string[];

  @Column({ default: true })
  activa: boolean;

  @Column({ nullable: true })
  descripcion: string;

  @Column('jsonb', { nullable: true })
  configuracion: ConfiguracionZona;
}