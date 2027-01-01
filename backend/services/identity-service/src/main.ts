import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { configureHttpApp } from './common/configure-http-app';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  configureHttpApp(app);

  const port = configService.get<number>('PORT') || 3001;
  await app.listen(port);
  console.log(`Identity service running on port ${port}`);
}

bootstrap();
