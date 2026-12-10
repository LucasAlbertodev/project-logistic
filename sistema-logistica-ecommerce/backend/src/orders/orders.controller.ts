import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  Patch,
  Post,
  Query,
  StreamableFile,
} from '@nestjs/common';
import { ApiOperation, ApiProduces, ApiTags } from '@nestjs/swagger';
import * as QRCode from 'qrcode';
import { CreateOrderDto } from './dto/create-order.dto';
import {
  AdvanceDto,
  AssignDto,
  ChangeStatusDto,
  CreateIncidentDto,
} from './dto/order-actions.dto';
import { QueryOrdersDto } from './dto/query-orders.dto';
import { OrdersService } from './orders.service';

@ApiTags('orders')
@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  @ApiOperation({ summary: 'List orders with filters, search and pagination' })
  list(@Query() query: QueryOrdersDto) {
    return this.orders.list(query);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Operational KPIs' })
  stats() {
    return this.orders.stats();
  }

  @Get(':ref')
  @ApiOperation({ summary: 'Order detail with history and incidents (id or QR-XXXXX)' })
  detail(@Param('ref') ref: string) {
    return this.orders.getByRef(ref);
  }

  @Get(':ref/qr')
  @ApiOperation({ summary: 'QR label (PNG) that encodes the order number' })
  @ApiProduces('image/png')
  @Header('Content-Type', 'image/png')
  @Header('Cache-Control', 'public, max-age=86400')
  async qr(@Param('ref') ref: string) {
    const payload = await this.orders.qrPayload(ref);
    const png = await QRCode.toBuffer(payload, { width: 320, margin: 2 });
    return new StreamableFile(png);
  }

  @Post()
  @ApiOperation({ summary: 'Create an order' })
  create(@Body() dto: CreateOrderDto) {
    return this.orders.create(dto);
  }

  @Patch(':ref/advance')
  @ApiOperation({ summary: 'Move the order to the next step of the normal flow' })
  advance(@Param('ref') ref: string, @Body() dto: AdvanceDto) {
    return this.orders.advance(ref, dto);
  }

  @Patch(':ref/status')
  @ApiOperation({ summary: 'Move the order to a specific state (validated)' })
  changeStatus(@Param('ref') ref: string, @Body() dto: ChangeStatusDto) {
    return this.orders.changeStatus(ref, dto);
  }

  @Patch(':ref/assign')
  @ApiOperation({ summary: 'Assign a picker/packer or a courier' })
  assign(@Param('ref') ref: string, @Body() dto: AssignDto) {
    return this.orders.assign(ref, dto);
  }

  @Post(':ref/incidents')
  @ApiOperation({ summary: 'Report an incident. HIGH/CRITICAL ones put the order on hold' })
  reportIncident(@Param('ref') ref: string, @Body() dto: CreateIncidentDto) {
    return this.orders.reportIncident(ref, dto);
  }
}
