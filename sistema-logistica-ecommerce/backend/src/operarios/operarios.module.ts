import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Operario } from '../common/entities';
import { OperariosController } from './operarios.controller';
import { OperariosService } from './operarios.service';

@Module({
  imports: [TypeOrmModule.forFeature([Operario])],
  providers: [OperariosService],
  controllers: [OperariosController],
})
export class OperariosModule {}
