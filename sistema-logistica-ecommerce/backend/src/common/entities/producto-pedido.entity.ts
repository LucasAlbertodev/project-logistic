import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Pedido } from './pedido.entity';

@Entity('productos_pedido')
export class ProductoPedido {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  sku: string;

  @Column()
  nombre: string;

  @Column('int')
  cantidad: number;

  @Column({ nullable: true })
  ubicacion: string; // Ejemplo: "A3-E2-N1" (Pasillo-Estantería-Nivel)

  @Column('decimal', { precision: 10, scale: 2, nullable: true })
  peso: number;

  @Column({ nullable: true })
  dimensiones: string;

  @Column({ nullable: true })
  lote: string;

  @Column({ default: false })
  verificado: boolean;

  @ManyToOne(() => Pedido, (pedido) => pedido.productos, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'pedidoId' })
  pedido: Pedido;
}
