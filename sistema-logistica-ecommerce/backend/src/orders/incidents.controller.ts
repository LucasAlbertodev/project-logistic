import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { ResolveIncidentDto } from './dto/order-actions.dto';
import { OrdersService } from './orders.service';

@ApiTags('incidents')
@Controller('incidents')
export class IncidentsController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  @ApiOperation({ summary: 'Latest incidents' })
  @ApiQuery({ name: 'resolved', required: false, type: Boolean })
  list(@Query('resolved') resolved?: string) {
    return this.orders.listIncidents(resolved === undefined ? undefined : resolved === 'true');
  }

  @Patch(':id/resolve')
  @ApiOperation({ summary: 'Resolve an incident' })
  resolve(@Param('id') id: string, @Body() dto: ResolveIncidentDto) {
    return this.orders.resolveIncident(id, dto);
  }
}
