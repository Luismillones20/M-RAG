// Must run before AppModule is imported: JwtModule.register() in auth.module.ts
// reads process.env.JWT_SECRET synchronously at module-decoration time, which
// happens as soon as AppModule (and its imports) are imported below — earlier
// than ConfigModule.forRoot() would load .env at Nest's runtime init. Loading
// dotenv here, first, ensures process.env is already populated by then.
import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.use(cookieParser());

  app.enableCors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3001',
    credentials: true, // required so the browser sends the httpOnly auth cookie
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`Application is running on: http://localhost:${port}`);
}

bootstrap();
