import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { EstadoOperario, TipoOperario } from '../common/enums';
import { CreateOperatorDto, UpdateOperatorStatusDto } from './dto/operator.dto';
import { OperariosService } from './operarios.service';

@ApiTags('operators')
@Controller('operators')
export class OperariosController {
  constructor(private readonly operators: OperariosService) {}

  @Get()
  @ApiOperation({ summary: 'List active operators' })
  @ApiQuery({ name: 'type', enum: TipoOperario, required: false })
  @ApiQuery({ name: 'status', enum: EstadoOperario, required: false })
  list(@Query('type') type?: TipoOperario, @Query('status') status?: EstadoOperario) {
    return this.operators.list(type, status);
  }

  @Post()
  @ApiOperation({ summary: 'Register an operator' })
  create(@Body() dto: CreateOperatorDto) {
    return this.operators.create(dto);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Change operator availability' })
  updateStatus(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateOperatorStatusDto) {
    return this.operators.updateStatus(id, dto);
  }
}
