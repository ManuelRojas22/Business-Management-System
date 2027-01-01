import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from './health.controller';
import { HealthCheckService } from '@nestjs/terminus';
import { PrismaHealthIndicator } from './prisma-health.indicator';

describe('HealthController', () => {
  let controller: HealthController;

  const mockHealthCheckService = {
    check: jest.fn().mockResolvedValue({ status: 'ok' }),
  };

  const mockPrismaHealthIndicator = {
    isHealthy: jest.fn().mockResolvedValue({ database: { status: 'up' } }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        { provide: HealthCheckService, useValue: mockHealthCheckService },
        { provide: PrismaHealthIndicator, useValue: mockPrismaHealthIndicator },
      ],
    }).compile();

    controller = module.get<HealthController>(HealthController);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('check', () => {
    it('should return health check result', async () => {
      const result = await controller.check();
      expect(mockHealthCheckService.check).toHaveBeenCalled();
      expect(result).toEqual({ status: 'ok' });
    });
  });

  describe('liveness', () => {
    it('should return liveness status', () => {
      const result = controller.liveness();
      expect(result).toEqual({ status: 'ok', details: { liveness: { status: 'up' } } });
    });
  });

  describe('readiness', () => {
    it('should return readiness check result', async () => {
      const result = await controller.readiness();
      expect(mockHealthCheckService.check).toHaveBeenCalled();
      expect(result).toEqual({ status: 'ok' });
    });
  });
});