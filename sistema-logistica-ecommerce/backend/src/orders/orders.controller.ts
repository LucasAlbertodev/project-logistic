import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import type { ScanAction } from './order.interface';
import { OrdersService } from './orders.service';

@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get('queue')
  queue() {
    return this.orders.getQueue();
  }

  @Post()
  create(@Body() body: { customer: string; itemsCount: number }) {
    return this.orders.create(body.customer, body.itemsCount);
  }

  @Patch('scan/:id')
  scan(@Param('id') id: string, @Body() body: { action: ScanAction }) {
    return this.orders.scan(id, body.action);
  }
}
