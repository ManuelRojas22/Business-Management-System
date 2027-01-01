import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { HealthController } from './health.controller';
import { InventoryHealthIndicator } from './inventory-health.indicator';

@Module({
  imports: [TerminusModule],
  controllers: [HealthController],
  providers: [InventoryHealthIndicator],
})
export class HealthModule {}
