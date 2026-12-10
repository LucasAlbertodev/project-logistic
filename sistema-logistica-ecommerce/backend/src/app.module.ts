import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { LogisticaModule } from './logistica/logistica.module';
import { OperariosModule } from './operarios/operarios.module';
import { IncidenciasModule } from './incidencias/incidencias.module';
import { RutasModule } from './rutas/rutas.module';
import { ZonasModule } from './zonas/zonas.module';
import { OrdersModule } from './orders/orders.module';

@Module({
  imports: [LogisticaModule, OperariosModule, IncidenciasModule, RutasModule, ZonasModule, OrdersModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
