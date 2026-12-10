import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { CorsIoAdapter } from './cors-io.adapter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors();
  app.useWebSocketAdapter(new CorsIoAdapter(app));
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );

  const docs = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('Logistics API')
      .setDescription('Order queue, lifecycle, incidents and operators for an e-commerce warehouse')
      .setVersion('1.0')
      .build(),
  );
  SwaggerModule.setup('api', app, docs);

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
