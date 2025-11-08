import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';
import {
  SpringSessionData,
  SpringSecurityContext,
  UserInfo,
} from './interfaces/spring-session.interface';

@Injectable()
export class SpringSessionService {
  private readonly logger = new Logger(SpringSessionService.name);
  private readonly SESSION_KEY_PREFIX = 'spring:session:sessions:';
  private readonly SECURITY_CONTEXT_KEY = 'sessionAttr:SPRING_SECURITY_CONTEXT';

  constructor(private readonly redisService: RedisService) {}

  /**
   * Decode Base64-encoded session ID if needed
   * Spring Boot by default Base64-encodes session IDs in cookies
   * but stores them decoded in Redis
   */
  private decodeSessionId(sessionId: string): string {
    try {
      // Try to decode as Base64
      const decoded = Buffer.from(sessionId, 'base64').toString('utf-8');

      // Validate the decoded value matches UUID format (Spring Session format)
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

      if (uuidRegex.test(decoded)) {
        this.logger.debug(`Decoded base64 session ID: ${sessionId} -> ${decoded}`);
        return decoded;
      }

      // If decoded value doesn't look like UUID, use original
      this.logger.debug(`Decoded value doesn't match UUID format, using original: ${sessionId}`);
      return sessionId;
    } catch (error) {
      // If decode fails, assume it's already decoded
      this.logger.debug(`Session ID is not base64 encoded: ${sessionId}`);
      return sessionId;
    }
  }

  /**
   * Get the Redis key for a session ID
   */
  private getSessionKey(sessionId: string): string {
    return `${this.SESSION_KEY_PREFIX}${sessionId}`;
  }

  /**
   * Validate if a session exists and is not expired
   */
  async validateSession(sessionId: string): Promise<boolean> {
    try {
      // Decode session ID if Base64 encoded
      const decodedSessionId = this.decodeSessionId(sessionId);
      const sessionKey = this.getSessionKey(decodedSessionId);

      this.logger.debug(`Validating session: ${sessionKey}`);

      const exists = await this.redisService.exists(sessionKey);

      if (!exists) {
        this.logger.debug(`Session ${decodedSessionId} does not exist`);
        return false;
      }

      const sessionData = await this.getSessionData(decodedSessionId);
      if (!sessionData) {
        return false;
      }

      // Check if session is expired
      const now = Date.now();
      const maxInactiveIntervalMs = sessionData.maxInactiveInterval * 1000;
      const expirationTime = sessionData.lastAccessedTime + maxInactiveIntervalMs;

      if (now > expirationTime) {
        this.logger.debug(`Session ${decodedSessionId} is expired`);
        return false;
      }

      this.logger.debug(`Session ${decodedSessionId} is valid`);
      return true;
    } catch (error) {
      this.logger.error(`Error validating session ${sessionId}:`, error);
      return false;
    }
  }

  /**
   * Parse Java Long from binary serialization
   * Java serialization format for Long: ends with 8 bytes representing the long value
   */
  private parseBinaryLong(buffer: Buffer): number {
    try {
      this.logger.debug(`Parsing binary Long from buffer of length ${buffer.length}`);
      // Java Long is serialized as 8 bytes at the end of the buffer
      // Read the last 8 bytes as a big-endian long
      const offset = buffer.length - 8;
      if (offset >= 0) {
        const value = Number(buffer.readBigInt64BE(offset));
        this.logger.debug(`Parsed Long value: ${value}`);
        return value;
      }
    } catch (error) {
      this.logger.warn('Failed to parse binary Long', error);
    }
    return 0;
  }

  /**
   * Parse Java Integer from binary serialization
   * Java serialization format for Integer: ends with 4 bytes representing the int value
   */
  private parseBinaryInt(buffer: Buffer): number {
    try {
      this.logger.debug(`Parsing binary Int from buffer of length ${buffer.length}`);
      // Java Integer is serialized as 4 bytes at the end of the buffer
      const offset = buffer.length - 4;
      if (offset >= 0) {
        const value = buffer.readInt32BE(offset);
        this.logger.debug(`Parsed Int value: ${value}`);
        return value;
      }
    } catch (error) {
      this.logger.warn('Failed to parse binary Integer', error);
    }
    return 0;
  }

  /**
   * Get session data from Redis
   */
  async getSessionData(sessionId: string): Promise<SpringSessionData | null> {
    try {
      // Decode session ID if Base64 encoded
      const decodedSessionId = this.decodeSessionId(sessionId);
      const sessionKey = this.getSessionKey(decodedSessionId);

      this.logger.debug(`Getting session data: ${sessionKey}`);

      // Get data as buffers to handle binary serialization
      const data = await this.redisService.hgetallBuffer(sessionKey);

      if (!data || Object.keys(data).length === 0) {
        return null;
      }

      // Parse timestamps and intervals from binary format
      let creationTime = 0;
      let lastAccessedTime = 0;
      let maxInactiveInterval = 3600;

      if (data.creationTime) {
        creationTime = this.parseBinaryLong(data.creationTime);
      }

      if (data.lastAccessedTime) {
        lastAccessedTime = this.parseBinaryLong(data.lastAccessedTime);
      }

      if (data.maxInactiveInterval) {
        maxInactiveInterval = this.parseBinaryInt(data.maxInactiveInterval);
      }

      this.logger.debug(
        `Session times - creation: ${creationTime}, lastAccessed: ${lastAccessedTime}, maxInactive: ${maxInactiveInterval}`,
      );

      // Parse session attributes
      const sessionAttrs: Record<string, any> = {};
      Object.keys(data).forEach((key) => {
        if (key.startsWith('sessionAttr:')) {
          const attrName = key.substring('sessionAttr:'.length);
          // Store as Buffer for binary data
          sessionAttrs[attrName] = data[key];
        }
      });

      return {
        sessionId: data.sessionId?.toString() || decodedSessionId,
        creationTime,
        lastAccessedTime,
        maxInactiveInterval,
        sessionAttrs,
      };
    } catch (error) {
      this.logger.error(`Error getting session data for ${sessionId}:`, error);
      return null;
    }
  }

  /**
   * Extract user information from session
   */
  async getUserInfo(sessionId: string): Promise<UserInfo> {
    // Decode session ID if Base64 encoded
    const decodedSessionId = this.decodeSessionId(sessionId);

    this.logger.debug(`Getting user info from session: ${decodedSessionId}`);

    const sessionData = await this.getSessionData(decodedSessionId);

    if (!sessionData) {
      throw new UnauthorizedException('Session not found');
    }

    const securityContext = sessionData.sessionAttrs['SPRING_SECURITY_CONTEXT'];

    if (!securityContext) {
      throw new UnauthorizedException('No security context in session');
    }

    return this.parseSecurityContext(securityContext);
  }

  /**
   * Parse Spring Security context to extract user info
   */
  private parseSecurityContext(securityContext: any): UserInfo {
    try {
      let context: SpringSecurityContext;
      let authorities: string[] = [];

      // If it's a Buffer (binary data from Spring), parse it as text
      if (Buffer.isBuffer(securityContext)) {
        const binaryString = securityContext.toString('binary');

        // Extract username from binary data
        // The username is typically at the very end after the bcrypt hash
        // Look for: $2a$10$hash...{some binary}username
        const usernamePatterns = [
          // Match the last alphanumeric string at the end of the buffer
          // Look for it after any binary characters following the password hash
          /\$2a\$\d+\$[a-zA-Z0-9./]+.{0,10}?([a-zA-Z][a-zA-Z0-9_-]{2,30})$/s,
          // Try after "username" field marker
          /username.{1,10}?t.{0,5}?([a-zA-Z][a-zA-Z0-9_-]{2,30})/s,
          // Fallback: last reasonable string before end
          /([a-zA-Z][a-zA-Z0-9_-]{3,30})[\x00-\xFF]{0,5}$/,
        ];

        let username: string | null = null;
        for (const pattern of usernamePatterns) {
          const match = binaryString.match(pattern);
          if (match && match[1]) {
            username = match[1];
            this.logger.debug(`Found username using pattern: ${username}`);
            break;
          }
        }

        // Extract authorities from binary data
        // Pattern: look for ROLE_ strings which are Spring Security authorities
        const authorityPattern = /ROLE_[A-Z_]+/g;
        const foundAuthorities = binaryString.match(authorityPattern);
        authorities = foundAuthorities ? Array.from(new Set(foundAuthorities)) : [];

        if (!username) {
          this.logger.error('Could not extract username from binary session');
          // Try to extract any reasonable string from the end
          const fallbackMatch = binaryString.match(/([a-z]{4,20})[\x00-\xFF]{0,5}$/i);
          if (fallbackMatch) {
            username = fallbackMatch[1];
            this.logger.debug(`Using fallback username: ${username}`);
          } else {
            throw new UnauthorizedException('Could not extract username from binary session');
          }
        }

        this.logger.debug(
          `Extracted from binary - username: ${username}, authorities: ${authorities.join(', ')}`,
        );

        return {
          username,
          authorities,
          authenticated: true,
        };
      }

      // If it's a string, try parsing as JSON
      if (typeof securityContext === 'string') {
        context = JSON.parse(securityContext);
      } else {
        context = securityContext as SpringSecurityContext;
      }

      if (!context.authentication) {
        throw new UnauthorizedException('No authentication in security context');
      }

      const { authentication } = context;

      if (!authentication.authenticated) {
        throw new UnauthorizedException('User is not authenticated');
      }

      const username = authentication.principal?.username || authentication.principal;
      authorities = (authentication.authorities || []).map((auth) => auth.authority);

      return {
        username: typeof username === 'string' ? username : String(username),
        authorities,
        authenticated: authentication.authenticated,
      };
    } catch (error) {
      this.logger.error('Error parsing security context:', error);
      throw new UnauthorizedException('Invalid security context format');
    }
  }

  /**
   * Get username from session (convenience method)
   */
  async getUsernameFromSession(sessionId: string): Promise<string> {
    const userInfo = await this.getUserInfo(sessionId);
    return userInfo.username;
  }

  /**
   * Check if user has a specific authority/role
   */
  async hasAuthority(sessionId: string, authority: string): Promise<boolean> {
    try {
      const userInfo = await this.getUserInfo(sessionId);
      return userInfo.authorities.includes(authority);
    } catch {
      return false;
    }
  }

  /**
   * Debug method to get raw session data
   */
  async debugSession(sessionId: string): Promise<any> {
    // Decode session ID if Base64 encoded
    const decodedSessionId = this.decodeSessionId(sessionId);
    const sessionKey = this.getSessionKey(decodedSessionId);

    const exists = await this.redisService.exists(sessionKey);

    if (!exists) {
      return {
        exists: false,
        originalSessionId: sessionId,
        sessionId: decodedSessionId,
        wasBase64Encoded: sessionId !== decodedSessionId,
        key: sessionKey,
      };
    }

    const rawData = await this.redisService.hgetall(sessionKey);
    const sessionData = await this.getSessionData(decodedSessionId);
    const ttl = await this.redisService.ttl(sessionKey);

    let userInfo = null;
    try {
      userInfo = await this.getUserInfo(decodedSessionId);
    } catch (error) {
      userInfo = { error: error.message };
    }

    return {
      exists: true,
      originalSessionId: sessionId,
      sessionId: decodedSessionId,
      wasBase64Encoded: sessionId !== decodedSessionId,
      key: sessionKey,
      ttl,
      rawData,
      parsedData: sessionData,
      userInfo,
      isExpired: sessionData
        ? Date.now() > sessionData.lastAccessedTime + sessionData.maxInactiveInterval * 1000
        : null,
    };
  }
}
