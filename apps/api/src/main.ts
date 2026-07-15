import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { json, urlencoded } from 'express';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true, bodyParser: false });
  app.getHttpAdapter().getInstance().set('trust proxy', 1);
  app.use(json({ limit: process.env.REQUEST_BODY_LIMIT ?? '1mb' }), urlencoded({ extended: false, limit: process.env.REQUEST_BODY_LIMIT ?? '1mb' }));
  const production = process.env.NODE_ENV === 'production';
  app.use(helmet(production ? {} : { contentSecurityPolicy: false }));
  const renderOrigins = [process.env.ADVERTISER_ORIGIN_HOST, process.env.ADMIN_ORIGIN_HOST].filter(Boolean).map(host => `https://${host}`);
  const configuredOrigins = [...(process.env.CORS_ORIGINS ?? '').split(','), ...renderOrigins].map(value => value.trim()).filter(Boolean);
  const origins = configuredOrigins.length ? configuredOrigins : [/^http:\/\/localhost:\d+$/];
  app.enableCors({ origin: origins, credentials: true });
  app.setGlobalPrefix('api/v1', { exclude: ['health', 'ready', 'live', 'metrics'] });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  if (!production) {
    const config = new DocumentBuilder().setTitle('RidesAds API').setVersion('1.0').addBearerAuth().addApiKey({ type: 'apiKey', in: 'header', name: 'Authorization', description: 'Device {token}' }, 'device-token').build();
    SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config));
  }
  app.enableShutdownHooks();
  await app.listen(Number(process.env.PORT ?? process.env.API_PORT ?? 4000), '0.0.0.0');
}
void bootstrap();
