import { Controller, Get, UseGuards, Param, HttpCode, HttpStatus } from '@nestjs/common';
import { SpringSessionGuard } from './auth/spring-session.guard';
import { CurrentUser } from './auth/current-user.decorator';
import { UserInfo } from './auth/interfaces/spring-session.interface';
import { SpringSessionService } from './auth/spring-session.service';

@Controller()
export class AppController {
  constructor(private readonly springSessionService: SpringSessionService) {}

  @Get()
  getRoot() {
    return {
      message: 'NestJS Spring Session Authentication API',
      version: '1.0.0',
      endpoints: {
        checkAuth: 'GET /check-auth',
        protected: 'GET /protected',
        profile: 'GET /profile',
        debugSession: 'GET /debug-session/:sessionId',
      },
    };
  }

  /**
   * Check authentication status
   * Returns user info if authenticated, otherwise 401
   */
  @Get('check-auth')
  @UseGuards(SpringSessionGuard)
  @HttpCode(HttpStatus.OK)
  checkAuth(@CurrentUser() user: UserInfo) {
    return {
      authenticated: true,
      user,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Protected route - requires authentication
   */
  @Get('protected')
  @UseGuards(SpringSessionGuard)
  getProtected(@CurrentUser() user: UserInfo) {
    return {
      message: `Hello ${user.username}! This is a protected resource.`,
      user: {
        username: user.username,
        authorities: user.authorities,
        authenticated: user.authenticated,
      },
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Get current user profile
   */
  @Get('profile')
  @UseGuards(SpringSessionGuard)
  getProfile(@CurrentUser() user: UserInfo) {
    return {
      username: user.username,
      authorities: user.authorities || [],
      authenticated: user.authenticated,
      roles: (user.authorities || []).filter((auth) => auth.startsWith('ROLE_')),
    };
  }

  /**
   * Debug endpoint to inspect session data
   * WARNING: Remove or protect this endpoint in production!
   */
  @Get('debug-session/:sessionId')
  async debugSession(@Param('sessionId') sessionId: string) {
    return await this.springSessionService.debugSession(sessionId);
  }

  /**
   * Health check endpoint
   */
  @Get('health')
  health() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
    };
  }
}
