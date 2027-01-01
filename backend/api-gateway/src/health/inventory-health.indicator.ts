import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HealthCheckError, HealthIndicator, HealthIndicatorResult } from '@nestjs/terminus';

@Injectable()
export class InventoryHealthIndicator extends HealthIndicator {
  constructor(private readonly config: ConfigService) {
    super();
  }

  async isHealthy(key: string): Promise<HealthIndicatorResult> {
    const host = this.config.get<string>('INVENTORY_SERVICE_HOST') || 'localhost';
    const port = this.config.get<string>('INVENTORY_SERVICE_PORT') || '3001';

    try {
      const response = await fetch(`http://${host}:${port}/api/health/readiness`, {
        signal: AbortSignal.timeout(3000),
      });

      if (!response.ok) {
        throw new Error(`Inventory service returned ${response.status}`);
      }

      return this.getStatus(key, true);
    } catch {
      throw new HealthCheckError(
        'Inventory service is unavailable',
        this.getStatus(key, false, { error: 'Inventory service is unavailable' }),
      );
    }
  }
}
