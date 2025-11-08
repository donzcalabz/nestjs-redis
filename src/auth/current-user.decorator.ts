import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { UserInfo } from './interfaces/spring-session.interface';

/**
 * Parameter decorator to extract current user from request
 * 
 * Usage:
 * @Get('/profile')
 * @UseGuards(SpringSessionGuard)
 * getProfile(@CurrentUser() user: UserInfo) {
 *   return user;
 * }
 */
export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): UserInfo => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);
