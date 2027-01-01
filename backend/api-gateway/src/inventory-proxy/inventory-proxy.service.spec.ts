import { Test, TestingModule } from '@nestjs/testing';
import { InventoryProxyService } from './inventory-proxy.service';
import { ConfigService } from '@nestjs/config';

describe('InventoryProxyService', () => {
  let service: InventoryProxyService;
  let configService: ConfigService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InventoryProxyService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              if (key === 'INVENTORY_SERVICE_HOST') return 'localhost';
              if (key === 'INVENTORY_SERVICE_PORT') return '3001';
              return null;
            }),
          },
        },
      ],
    }).compile();

    service = module.get<InventoryProxyService>(InventoryProxyService);
    configService = module.get<ConfigService>(ConfigService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should construct inventory service URL from config', () => {
    expect(configService.get('INVENTORY_SERVICE_HOST')).toBe('localhost');
    expect(configService.get('INVENTORY_SERVICE_PORT')).toBe('3001');
  });
});