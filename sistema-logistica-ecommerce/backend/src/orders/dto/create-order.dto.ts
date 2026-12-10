import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Prioridad } from '../../common/enums';

export class OrderItemDto {
  @ApiPropertyOptional({ example: 'SKU-KEYB-01', description: 'Generated from the name when omitted' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  sku?: string;

  @ApiProperty({ example: 'Mechanical keyboard' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name: string;

  @ApiProperty({ example: 2, minimum: 1 })
  @IsInt()
  @Min(1)
  quantity: number;

  @ApiPropertyOptional({ example: 'A3-E2-N1', description: 'Aisle-shelf-level' })
  @IsOptional()
  @IsString()
  location?: string;
}

export class CreateOrderDto {
  @ApiProperty({ example: 'Lucas Cupolo' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  customer: string;

  @ApiProperty({ example: 'Av. Corrientes 1234, Buenos Aires' })
  @IsString()
  @IsNotEmpty()
  destination: string;

  @ApiPropertyOptional({ example: 'customer@example.com' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: '+54 11 5555 0000' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ enum: Prioridad, default: Prioridad.NORMAL })
  @IsOptional()
  @IsEnum(Prioridad)
  priority?: Prioridad;

  @ApiProperty({ type: [OrderItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  fragile?: boolean;

  @ApiPropertyOptional({ example: 150000 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  declaredValue?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}
