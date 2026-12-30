import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { rateLimitMiddleware, securityHeadersMiddleware } from './security';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.use(securityHeadersMiddleware);
  app.use(rateLimitMiddleware);
  app.enableCors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization', 'x-org-id', 'x-employee-id'],
  });

  const port = Number(process.env.PORT || 4000);
  await app.listen(port);
  console.log(`LeaveFlow API running on http://localhost:${port}/api/v1`);
}

bootstrap();
