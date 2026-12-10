import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Incidencia, Operario, Pedido, ProductoPedido } from '../common/entities';
import { IncidentsController } from './incidents.controller';
import { OrdersController } from './orders.controller';
import { OrdersGateway } from './orders.gateway';
import { OrdersService } from './orders.service';
import { SeedService } from './seed.service';

@Module({
  imports: [TypeOrmModule.forFeature([Pedido, ProductoPedido, Incidencia, Operario])],
  controllers: [OrdersController, IncidentsController],
  providers: [OrdersService, OrdersGateway, SeedService],
})
export class OrdersModule {}
