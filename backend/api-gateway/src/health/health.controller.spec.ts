import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from './health.controller';
import { HealthCheckService } from '@nestjs/terminus';
import { InventoryHealthIndicator } from './inventory-health.indicator';

describe('HealthController', () => {
  let controller: HealthController;
  let healthCheckService: HealthCheckService;
  let inventoryHealth: InventoryHealthIndicator;

  const mockHealthCheckResult = { status: 'ok', details: {} };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: HealthCheckService,
          useValue: {
            check: jest.fn().mockResolvedValue(mockHealthCheckResult),
          },
        },
        {
          provide: InventoryHealthIndicator,
          useValue: {
            isHealthy: jest.fn().mockResolvedValue({ 'inventory-service': { status: 'up' } }),
          },
        },
      ],
    }).compile();

    controller = module.get<HealthController>(HealthController);
    healthCheckService = module.get<HealthCheckService>(HealthCheckService);
    inventoryHealth = module.get<InventoryHealthIndicator>(InventoryHealthIndicator);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('check', () => {
    it('should return health check result', async () => {
      const result = await controller.check();
      expect(healthCheckService.check).toHaveBeenCalledWith([expect.any(Function)]);
      const checks = (healthCheckService.check as jest.Mock).mock.calls[0][0] as Array<() => Promise<unknown>>;
      await checks[0]();
      expect(inventoryHealth.isHealthy).toHaveBeenCalledWith('inventory-service');
      expect(result).toEqual(mockHealthCheckResult);
    });
  });

  describe('liveness', () => {
    it('should return up status', () => {
      const result = controller.liveness();
      expect(result).toEqual({ status: 'ok', details: { liveness: { status: 'up' } } });
    });
  });

  describe('readiness', () => {
    it('should return health check result', async () => {
      const result = await controller.readiness();
      expect(healthCheckService.check).toHaveBeenCalledWith([expect.any(Function)]);
      const checks = (healthCheckService.check as jest.Mock).mock.calls[0][0] as Array<() => Promise<unknown>>;
      await checks[0]();
      expect(inventoryHealth.isHealthy).toHaveBeenCalledWith('inventory-service');
      expect(result).toEqual(mockHealthCheckResult);
    });
  });
});
