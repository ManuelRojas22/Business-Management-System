import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { configureHttpApp } from '../src/common/configure-http-app';
import { ThrottlerGuard } from '@nestjs/throttler';

export let app: INestApplication;
export let prisma: PrismaService;
export let moduleFixture: TestingModule;

beforeAll(async () => {
  moduleFixture = await Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideGuard(ThrottlerGuard)
    .useValue({ canActivate: () => true })
    .compile();

  app = moduleFixture.createNestApplication();
  configureHttpApp(app);
  await app.init();

  prisma = app.get(PrismaService);
});

beforeEach(async () => {
  await prisma.user.deleteMany();
});

afterAll(async () => {
  // Clean database after tests
  if (prisma) {
    await prisma.user.deleteMany();
  }
  if (app) {
    await app.close();
  }
});
