import { Module } from '@nestjs/common';
import { LogisticaService } from './logistica.service';
import { LogisticaController } from './logistica.controller';
import { LogisticaGateway } from './logistica.gateway';

@Module({
  providers: [LogisticaService, LogisticaGateway],
  controllers: [LogisticaController]
})
export class LogisticaModule {}
