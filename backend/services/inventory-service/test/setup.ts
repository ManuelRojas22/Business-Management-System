import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { configureHttpApp } from '../src/common/configure-http-app';
import { JwtService } from '@nestjs/jwt';

export let app: INestApplication;
export let prisma: PrismaService;
export let moduleFixture: TestingModule;
export let authToken: string;

beforeAll(async () => {
  moduleFixture = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  app = moduleFixture.createNestApplication();
  configureHttpApp(app);
  await app.init();

  prisma = app.get(PrismaService);
  authToken = await app.get(JwtService).signAsync({ sub: 'e2e-user', email: 'e2e@example.com' });
});

beforeEach(async () => {
  await prisma.product.deleteMany();
});

afterAll(async () => {
  // Clean database after tests
  if (prisma) {
    await prisma.product.deleteMany();
  }
  if (app) {
    await app.close();
  }
});
