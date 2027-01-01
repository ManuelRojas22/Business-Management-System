import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { configureHttpApp } from '../src/common/configure-http-app';

export let app: INestApplication;
export let prisma: PrismaService;
export let moduleFixture: TestingModule;

beforeAll(async () => {
  moduleFixture = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  app = moduleFixture.createNestApplication();
  configureHttpApp(app);
  await app.init();

  prisma = app.get(PrismaService);
});

afterAll(async () => {
  await app.close();
});
