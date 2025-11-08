import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { SpringSessionService } from './spring-session.service';
import { UserInfo } from './interfaces/spring-session.interface';

// Extend Express Request type to include user
declare global {
  namespace Express {
    interface Request {
      user?: UserInfo;
    }
  }
}

@Injectable()
export class SpringSessionGuard implements CanActivate {
  private readonly logger = new Logger(SpringSessionGuard.name);
  private readonly sessionCookieName: string;

  constructor(
    private readonly springSessionService: SpringSessionService,
    private readonly configService: ConfigService,
  ) {
    this.sessionCookieName = this.configService.get<string>(
      'SESSION_COOKIE_NAME',
      'SESSION',
    );
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const sessionId = this.extractSessionId(request);

    if (!sessionId) {
      this.logger.debug('No session cookie found');
      throw new UnauthorizedException('No session cookie found');
    }

    // Validate session exists and is not expired
    const isValid = await this.springSessionService.validateSession(sessionId);

    if (!isValid) {
      this.logger.debug(`Invalid or expired session: ${sessionId}`);
      throw new UnauthorizedException('Invalid or expired session');
    }

    // Get user information from session
    try {
      const userInfo = await this.springSessionService.getUserInfo(sessionId);

      if (!userInfo.authenticated) {
        this.logger.debug(`User not authenticated in session: ${sessionId}`);
        throw new UnauthorizedException('User is not authenticated');
      }

      // Attach user info to request
      request.user = userInfo;

      this.logger.debug(
        `Authenticated user: ${userInfo.username} with authorities: ${userInfo.authorities.join(', ')}`,
      );

      return true;
    } catch (error) {
      this.logger.error(`Error getting user info from session ${sessionId}:`, error);
      throw new UnauthorizedException('Failed to authenticate user');
    }
  }

  /**
   * Extract session ID from cookie
   */
  private extractSessionId(request: Request): string | null {
    const cookies = request.cookies;

    if (!cookies || !cookies[this.sessionCookieName]) {
      return null;
    }

    return cookies[this.sessionCookieName];
  }
}
