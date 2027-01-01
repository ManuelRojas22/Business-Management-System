import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { InventoryProxyModule } from './inventory-proxy/inventory-proxy.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),
    InventoryProxyModule,
  ],
})
export class AppModule {}