import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { EstadoOperario, TipoOperario } from '../../common/enums';

export class CreateOperatorDto {
  @ApiProperty({ example: 'María Gómez' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name: string;

  @ApiProperty({ enum: TipoOperario })
  @IsEnum(TipoOperario)
  type: TipoOperario;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  phone?: string;
}

export class UpdateOperatorStatusDto {
  @ApiProperty({ enum: EstadoOperario })
  @IsEnum(EstadoOperario)
  status: EstadoOperario;
}
