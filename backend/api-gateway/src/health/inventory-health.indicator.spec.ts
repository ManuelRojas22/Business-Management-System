import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { HealthCheckError } from '@nestjs/terminus';
import { InventoryHealthIndicator } from './inventory-health.indicator';

describe('InventoryHealthIndicator', () => {
  let indicator: InventoryHealthIndicator;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InventoryHealthIndicator,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              if (key === 'INVENTORY_SERVICE_HOST') return 'inventory.local';
              if (key === 'INVENTORY_SERVICE_PORT') return '3001';
              return undefined;
            }),
          },
        },
      ],
    }).compile();

    indicator = module.get<InventoryHealthIndicator>(InventoryHealthIndicator);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('reports the inventory service as healthy when readiness succeeds', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: true, status: 200 } as Response);

    await expect(indicator.isHealthy('inventory')).resolves.toEqual({
      inventory: { status: 'up' },
    });
    expect(fetch).toHaveBeenCalledWith(
      'http://inventory.local:3001/api/health/readiness',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it('reports the inventory service as unhealthy when readiness fails', async () => {
    jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('connection refused'));

    await expect(indicator.isHealthy('inventory')).rejects.toBeInstanceOf(HealthCheckError);
  });
});
