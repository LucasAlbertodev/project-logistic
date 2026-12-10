import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { LogisticaModule } from './logistica/logistica.module';
import { OperariosModule } from './operarios/operarios.module';
import { IncidenciasModule } from './incidencias/incidencias.module';
import { RutasModule } from './rutas/rutas.module';
import { ZonasModule } from './zonas/zonas.module';
import { OrdersModule } from './orders/orders.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get('DB_HOST', 'localhost'),
        port: Number(config.get('DB_PORT', 5432)),
        username: config.get('DB_USER', 'logistica'),
        password: config.get('DB_PASSWORD', 'logistica'),
        database: config.get('DB_NAME', 'logistica'),
        // Entities use `timestamp` (no time zone): keep DB and Node on the same zone.
        extra: { options: `-c timezone=${Intl.DateTimeFormat().resolvedOptions().timeZone}` },
        autoLoadEntities: true,
        synchronize: config.get('DB_SYNCHRONIZE', 'true') === 'true',
      }),
    }),
    LogisticaModule,
    OperariosModule,
    IncidenciasModule,
    RutasModule,
    ZonasModule,
    OrdersModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
