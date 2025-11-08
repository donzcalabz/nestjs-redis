import { Module } from '@nestjs/common';
import { RedisModule } from '../redis/redis.module';
import { SpringSessionService } from './spring-session.service';
import { SpringSessionGuard } from './spring-session.guard';

@Module({
  imports: [RedisModule],
  providers: [SpringSessionService, SpringSessionGuard],
  exports: [SpringSessionService, SpringSessionGuard],
})
export class AuthModule {}
