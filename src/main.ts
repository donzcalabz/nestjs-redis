import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import cookieParser from 'cookie-parser';
import { Logger } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const logger = new Logger('Bootstrap');

  // Enable cookie parser middleware
  app.use(cookieParser());

  // Enable CORS if needed (configure according to your needs)
  app.enableCors({
    origin: true, // In production, specify your Spring Boot app URL
    credentials: true, // Important for sending cookies
  });

  const port = process.env.PORT || 3000;
  await app.listen(port);

  logger.log(`🚀 Application is running on: http://localhost:${port}`);
  logger.log(`📝 Health check: http://localhost:${port}/health`);
  logger.log(`🔒 Protected endpoint: http://localhost:${port}/protected`);
  logger.log(`✅ Check auth: http://localhost:${port}/check-auth`);
}

bootstrap();
