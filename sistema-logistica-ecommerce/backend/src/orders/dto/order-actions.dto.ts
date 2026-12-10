import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import {
  EstadoPedido,
  PrioridadIncidencia,
  TipoIncidencia,
} from '../../common/enums';

export class ChangeStatusDto {
  @ApiProperty({ enum: EstadoPedido })
  @IsEnum(EstadoPedido)
  status: EstadoPedido;

  @ApiPropertyOptional({ example: 'Operator name', default: 'system' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  user?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  note?: string;
}

export class AdvanceDto {
  @ApiPropertyOptional({ example: 'Operator name', default: 'system' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  user?: string;
}

export class AssignDto {
  @ApiProperty({ description: 'Operator id' })
  @IsUUID()
  operatorId: string;
}

export class CreateIncidentDto {
  @ApiProperty({ enum: TipoIncidencia })
  @IsEnum(TipoIncidencia)
  type: TipoIncidencia;

  @ApiProperty({ example: 'Box arrived crushed at the packing station' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiPropertyOptional({ enum: PrioridadIncidencia, default: PrioridadIncidencia.MEDIA })
  @IsOptional()
  @IsEnum(PrioridadIncidencia)
  priority?: PrioridadIncidencia;

  @ApiPropertyOptional({ example: 'Operator name', default: 'system' })
  @IsOptional()
  @IsString()
  user?: string;

  @ApiPropertyOptional({ description: 'SKU of the affected product' })
  @IsOptional()
  @IsString()
  affectedProduct?: string;
}

export class ResolveIncidentDto {
  @ApiProperty({ example: 'Item replaced from stock' })
  @IsString()
  @IsNotEmpty()
  solution: string;

  @ApiPropertyOptional({ example: 'Supervisor name', default: 'system' })
  @IsOptional()
  @IsString()
  user?: string;
}
