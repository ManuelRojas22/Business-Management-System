import { Module } from '@nestjs/common';
import { AuthProxyService } from './auth-proxy.service';
import { AuthProxyController } from './auth-proxy.controller';

@Module({
  controllers: [AuthProxyController],
  providers: [AuthProxyService],
  exports: [AuthProxyService],
})
export class AuthProxyModule {}