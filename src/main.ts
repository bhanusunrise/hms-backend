import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import * as express from 'express';
import cookieParser from 'cookie-parser';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ limit: '10mb', extended: true }));
  app.use(cookieParser());

  // 🔥 CRITICAL FIX (put BEFORE enableCors)
  app.use((req, res, next) => {
    res.header(
      'Access-Control-Allow-Origin',
      'https://hardwarebuddy.vercel.app',
    );
    res.header('Access-Control-Allow-Credentials', 'true');
    res.header(
      'Access-Control-Allow-Headers',
      'Origin, X-Requested-With, Content-Type, Accept, Authorization',
    );
    res.header(
      'Access-Control-Allow-Methods',
      'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    );

    // ✅ HANDLE PREFLIGHT
    if (req.method === 'OPTIONS') {
      return res.sendStatus(200);
    }

    next();
  });

  app.enableCors({
    origin: ['https://hardwarebuddy.vercel.app'],
    credentials: true,
  });

  await app.listen(process.env.PORT ?? 3001);
}

bootstrap();
