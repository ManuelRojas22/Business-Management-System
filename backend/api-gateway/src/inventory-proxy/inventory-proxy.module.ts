import { Module } from '@nestjs/common';
import { InventoryProxyController } from './inventory-proxy.controller';
import { InventoryProxyService } from './inventory-proxy.service';

@Module({
  controllers: [InventoryProxyController],
  providers: [InventoryProxyService],
})
export class InventoryProxyModule {}