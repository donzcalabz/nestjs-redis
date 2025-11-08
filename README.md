# NestJS Spring Session Authentication

A production-ready NestJS backend that validates Spring Session authentication from Redis, enabling session sharing between Spring Boot and NestJS applications.

## 🎯 Overview

This project implements a NestJS backend that can read and validate Spring Session data stored in Redis by a Spring Boot application. It allows seamless authentication sharing between Spring Boot (Java/Groovy) and NestJS (TypeScript) backends.

**🎉 KEY FEATURE:** This implementation can read **Java binary serialized** sessions directly without requiring any changes to your existing Spring Boot configuration!

## ✨ Features

- ✅ **Spring Session Integration** - Read and validate Spring Session data from Redis
- ✅ **Binary Serialization Support** - Parse Java binary serialized sessions (NO Spring Boot changes needed!)
- ✅ **JSON Serialization Support** - Also compatible with JSON-serialized sessions
- ✅ **Base64 Session ID Decoding** - Automatically handles Base64-encoded session cookies
- ✅ **Authentication Guard** - Protect routes with Spring Session authentication
- ✅ **User Extraction** - Parse Spring Security context to extract user information
- ✅ **Session Validation** - Check session existence and expiration
- ✅ **Cookie-based Auth** - Extract session ID from `SESSION` cookie
- ✅ **Type Safety** - Full TypeScript support with proper interfaces
- ✅ **Production Ready** - Comprehensive error handling and logging

## 📋 Prerequisites

- Node.js 18+ and npm
- Redis server (running locally or accessible remotely)
- Spring Boot application with Spring Session configured (see Spring Boot Configuration section)

## 🚀 Installation

1. **Clone or navigate to the project directory:**

   ```bash
   cd nestjs-redis
   ```

2. **Install dependencies:**

   ```bash
   npm install
   ```

3. **Configure environment variables:**
   Create or update `.env` file:
   ```env
   NODE_ENV=development
   PORT=3000
   REDIS_HOST=localhost
   REDIS_PORT=6379
   # REDIS_PASSWORD=  # Uncomment for production
   SESSION_COOKIE_NAME=SESSION
   ```

## 🏃 Running the Application

### Development mode (with hot-reload):

```bash
npm run start:dev
```

### Production mode:

```bash
npm run build
npm run start:prod
```

The server will start on `http://localhost:3000` (or the port specified in `.env`).

## 📚 API Endpoints

### Public Endpoints

#### `GET /`

Root endpoint with API information.

**Response:**

```json
{
  "message": "NestJS Spring Session Authentication API",
  "version": "1.0.0",
  "endpoints": {
    "checkAuth": "GET /check-auth",
    "protected": "GET /protected",
    "profile": "GET /profile",
    "debugSession": "GET /debug-session/:sessionId"
  }
}
```

#### `GET /health`

Health check endpoint.

**Response:**

```json
{
  "status": "ok",
  "timestamp": "2025-11-08T10:30:00.000Z"
}
```

### Protected Endpoints (Require Authentication)

#### `GET /check-auth`

Verify authentication status and get user info.

**Headers:**

```
Cookie: SESSION=your-session-id
```

**Response (200 OK):**

```json
{
  "authenticated": true,
  "user": {
    "username": "donzcalabz",
    "authorities": ["ROLE_USER", "ROLE_ADMIN"],
    "authenticated": true
  },
  "timestamp": "2025-11-08T10:30:00.000Z"
}
```

**Response (401 Unauthorized):**

```json
{
  "statusCode": 401,
  "message": "No session cookie found",
  "error": "Unauthorized"
}
```

#### `GET /protected`

Access a protected resource.

**Headers:**

```
Cookie: SESSION=your-session-id
```

**Response:**

```json
{
  "message": "Hello donzcalabz! This is a protected resource.",
  "user": {
    "username": "donzcalabz",
    "authorities": ["ROLE_USER", "ROLE_ADMIN"],
    "authenticated": true
  },
  "timestamp": "2025-11-08T10:30:00.000Z"
}
```

#### `GET /profile`

Get current user profile with role information.

**Headers:**

```
Cookie: SESSION=your-session-id
```

**Response:**

```json
{
  "username": "donzcalabz",
  "authorities": ["ROLE_USER", "ROLE_ADMIN"],
  "authenticated": true,
  "roles": ["ROLE_USER", "ROLE_ADMIN"]
}
```

### Debug Endpoints

#### `GET /debug-session/:sessionId`

Inspect raw session data from Redis (for debugging).

⚠️ **WARNING:** Remove or protect this endpoint in production!

**Example:**

```bash
curl http://localhost:3000/debug-session/abc-123-def-456
```

**Response:**

```json
{
  "exists": true,
  "sessionId": "abc-123-def-456",
  "key": "spring:session:sessions:abc-123-def-456",
  "ttl": 3456,
  "rawData": { ... },
  "parsedData": { ... },
  "userInfo": { ... },
  "isExpired": false
}
```

## 🔧 Spring Boot Configuration

### ⭐ NO CHANGES REQUIRED!

**Good news!** This NestJS implementation can read Spring Boot sessions using the **default JdkSerializationRedisSerializer** (binary format). You don't need to change anything in your Spring Boot application.

The NestJS service automatically:

1. Detects binary serialized data from Spring Boot
2. Parses the binary format to extract username
3. Extracts authorities (roles) using pattern matching
4. Handles Base64-encoded session IDs from cookies

### Your Current Spring Boot Configuration (No Changes Needed):

```groovy
@Configuration
@EnableRedisHttpSession(maxInactiveIntervalInSeconds = 3600)
class HttpSessionConfig {
    @Bean
    LettuceConnectionFactory connectionFactory() {
        return new LettuceConnectionFactory()
    }
    // Using default JdkSerializationRedisSerializer - works perfectly!
}
```

### Optional: JSON Serialization (If You Want To)

If you prefer JSON serialization for easier debugging, you can optionally update your config:

```groovy
@Configuration
@EnableRedisHttpSession(maxInactiveIntervalInSeconds = 3600)
class HttpSessionConfig {
    @Bean
    LettuceConnectionFactory connectionFactory() {
        return new LettuceConnectionFactory()
    }

    @Bean
    RedisSerializer<Object> springSessionDefaultRedisSerializer() {
        return new GenericJackson2JsonRedisSerializer()
    }
}
```

But again, **this is optional** - the NestJS app works with binary sessions out of the box!

## 🧪 Testing

### 1. Start Redis

```bash
# Using Docker
docker run -d -p 6379:6379 redis:latest

# Or using local Redis
redis-server
```

### 2. Start Your Spring Boot Application

Keep your existing Spring Boot configuration - no changes needed!

### 3. Login via Spring Boot

Login to your Spring Boot application to create a session.

### 4. Get Session Cookie from Browser

From your browser's developer tools (Application/Storage → Cookies), copy the `SESSION` cookie value.

**Note:** Spring Boot Base64-encodes the session ID in cookies!

- Cookie value: `ZWUzODA4Y2YtOTI2ZS00NWI5LWJiZWEtMWFmNzM2ZTNiMmE1` (Base64)
- Redis key: `spring:session:sessions:ee3808cf-926e-45b9-bbea-1af736e3b2a5` (UUID)

The NestJS app automatically handles this decoding!

### 5. Verify Session in Redis (Optional)

```bash
redis-cli

# List all session keys
KEYS spring:session:sessions:*

# View session data (replace with actual session ID - decoded UUID, not Base64!)
HGETALL spring:session:sessions:ee3808cf-926e-45b9-bbea-1af736e3b2a5

# Check specific field (will show binary data starting with \xac\xed\x00\x05)
HGET spring:session:sessions:ee3808cf-926e-45b9-bbea-1af736e3b2a5 sessionAttr:SPRING_SECURITY_CONTEXT
```

### 6. Test NestJS API

**Using the provided test script:**

```bash
# Make sure you have a valid session from Spring Boot first!
./test-session.sh ZWUzODA4Y2YtOTI2ZS00NWI5LWJiZWEtMWFmNzM2ZTNiMmE1
```

**Using curl (with Base64-encoded session ID from cookie):**

```bash
curl http://localhost:3000/check-auth \
  -H "Cookie: SESSION=ZWUzODA4Y2YtOTI2ZS00NWI5LWJiZWEtMWFmNzM2ZTNiMmE1"

curl http://localhost:3000/profile \
  -H "Cookie: SESSION=ZWUzODA4Y2YtOTI2ZS00NWI5LWJiZWEtMWFmNzM2ZTNiMmE1"
```

**Expected response:**

```json
{
  "username": "whinacay",
  "authorities": ["ROLE_USER", "ROLE_ADMIN"],
  "authenticated": true,
  "roles": ["ROLE_USER", "ROLE_ADMIN"]
}
```

**Using browser:**

1. Login to Spring Boot app (e.g., http://localhost:8080/login)
2. Open http://localhost:3000/profile in the same browser
3. Should see your user info (cookie is shared automatically)

### 7. Test Session Expiration

Wait for session to expire (default 60 minutes), or delete the session from Redis:

```bash
# Use the decoded UUID, not the Base64 cookie value!
redis-cli DEL spring:session:sessions:ee3808cf-926e-45b9-bbea-1af736e3b2a5
```

Then try accessing protected endpoint - should return 401 Unauthorized.

## 🏗️ Architecture

```
src/
├── redis/
│   ├── redis.module.ts          # Redis module configuration
│   └── redis.service.ts         # Redis client wrapper
├── auth/
│   ├── interfaces/
│   │   └── spring-session.interface.ts  # TypeScript interfaces
│   ├── spring-session.service.ts        # Session parsing & validation
│   ├── spring-session.guard.ts          # Authentication guard
│   ├── current-user.decorator.ts        # User extraction decorator
│   └── auth.module.ts                   # Auth module configuration
├── app.controller.ts            # API endpoints
├── app.module.ts                # Root module
└── main.ts                      # Application entry point
```

## 🔐 How It Works

### Binary Session Parsing Strategy

This implementation uses a clever pattern-matching approach to parse Java binary serialization without needing full Java deserialization:

```typescript
// 1. Check if data is binary (Buffer)
if (Buffer.isBuffer(securityContext)) {
  const binaryString = securityContext.toString('binary');

  // 2. Extract username using regex pattern
  const usernameMatch = binaryString.match(
    /username[\x00-\xFF]{1,5}t[\x00-\xFF]{1,5}([a-zA-Z0-9_-]+)/,
  );

  // 3. Extract authorities (ROLE_*) using pattern matching
  const authorityPattern = /ROLE_[A-Z_]+/g;
  const authorities = binaryString.match(authorityPattern);
}
```

**Why this works:**

- Java serialization stores string values as text within binary data
- Authority names (ROLE_USER, ROLE_ADMIN) are plain ASCII strings
- Usernames are also stored as text strings
- Pattern matching can reliably extract these values

**Binary format example:**

```
\xac\xed\x00\x05sr\x00=org.springframework.security.core.context.SecurityContextImpl...
username\x00\x00\x00\x08whinacay...ROLE_USER...ROLE_ADMIN...
```

### Session ID Base64 Encoding

Spring Boot Base64-encodes session IDs in cookies but stores them as UUIDs in Redis:

1. **Cookie value (Base64):** `ZWUzODA4Y2YtOTI2ZS00NWI5LWJiZWEtMWFmNzM2ZTNiMmE1`
2. **Decode to UUID:** `ee3808cf-926e-45b9-bbea-1af736e3b2a5`
3. **Redis key:** `spring:session:sessions:ee3808cf-926e-45b9-bbea-1af736e3b2a5`

The `SpringSessionService` automatically handles this:

```typescript
private decodeSessionId(sessionId: string): string {
  try {
    // Attempt Base64 decode
    const decoded = Buffer.from(sessionId, 'base64').toString('utf-8');

    // Validate if it's a proper UUID
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(decoded)) {
      return decoded;
    }
  } catch {
    // If decode fails, return original
  }
  return sessionId;
}
```

### Complete Authentication Flow

```
1. User logs in to Spring Boot
   ↓
2. Spring Boot creates session in Redis (binary serialized)
   ↓
3. Spring Boot sends Base64-encoded session ID in cookie
   ↓
4. User makes request to NestJS with SESSION cookie
   ↓
5. SpringSessionGuard extracts cookie
   ↓
6. Base64 decode session ID → UUID
   ↓
7. Look up "spring:session:sessions:{uuid}" in Redis
   ↓
8. Check session expiration
   ↓
9. Parse binary SPRING_SECURITY_CONTEXT field
   ↓
10. Extract username and authorities using pattern matching
   ↓
11. Inject user info into request
   ↓
12. Controller receives authenticated user
```

### 1. **Redis Connection**

- `RedisService` establishes connection to Redis using `ioredis`
- Provides methods to query Redis keys and hashes

### 2. **Session Validation**

- `SpringSessionService` reads session data from Redis hash
- Key format: `spring:session:sessions:{sessionId}`
- Validates session existence and expiration
- Calculates: `lastAccessedTime + maxInactiveInterval > now`

### 3. **User Extraction**

- Parses `sessionAttr:SPRING_SECURITY_CONTEXT` from Redis
- Supports both binary (Buffer) and JSON formats
- For binary: Uses pattern matching to extract username and authorities
- For JSON: Parses Spring's JSON format with `@class` type hints

### 4. **Authentication Guard**

- `SpringSessionGuard` intercepts requests to protected routes
- Extracts session ID from `SESSION` cookie
- Validates session and attaches user info to request
- Throws `UnauthorizedException` if validation fails

### 5. **User Decorator**

- `@CurrentUser()` parameter decorator extracts user from request
- Provides type-safe access to user information in controllers

## 🛡️ Security Considerations

### Production Checklist:

- [ ] Use strong Redis password (`REDIS_PASSWORD`)
- [ ] Enable Redis TLS/SSL connection
- [ ] Configure CORS to allow only your Spring Boot domain
- [ ] Remove or protect `/debug-session` endpoint
- [ ] Use secure cookies (httpOnly, secure, sameSite)
- [ ] Implement rate limiting
- [ ] Add request validation
- [ ] Enable helmet middleware for security headers
- [ ] Monitor failed authentication attempts
- [ ] Implement proper logging and alerting

### Environment Variables for Production:

```env
NODE_ENV=production
PORT=3000
REDIS_HOST=your-redis-host
REDIS_PORT=6379
REDIS_PASSWORD=your-strong-password
SESSION_COOKIE_NAME=SESSION
```

## 🔄 Session Data Format

### Redis Hash Structure (Binary Serialization - Default Spring Boot):

```
Key: spring:session:sessions:{uuid}
Type: Hash

Fields:
├── creationTime: "1699459200000"
├── lastAccessedTime: "1699462800000"
├── maxInactiveInterval: "3600"
└── sessionAttr:SPRING_SECURITY_CONTEXT: <Binary Buffer>
    Binary data starts with: \xac\xed\x00\x05sr...
    Contains username and ROLE_* strings as plain text within binary
```

### Redis Hash Structure (JSON Serialization - Optional):

```
Key: spring:session:sessions:{uuid}
Type: Hash

Fields:
├── sessionId: "abc-123-def-456"
├── creationTime: "1699459200000"
├── lastAccessedTime: "1699462800000"
├── maxInactiveInterval: "3600"
└── sessionAttr:SPRING_SECURITY_CONTEXT: {JSON}
```

### Security Context JSON Example (if using JSON serialization):

```json
{
  "@class": "org.springframework.security.core.context.SecurityContextImpl",
  "authentication": {
    "@class": "org.springframework.security.authentication.UsernamePasswordAuthenticationToken",
    "principal": {
      "@class": "org.springframework.security.core.userdetails.User",
      "username": "whinacay",
      "enabled": true,
      "authorities": [
        "java.util.Collections$UnmodifiableRandomAccessList",
        [
          {
            "@class": "org.springframework.security.core.authority.SimpleGrantedAuthority",
            "authority": "ROLE_USER"
          },
          {
            "@class": "org.springframework.security.core.authority.SimpleGrantedAuthority",
            "authority": "ROLE_ADMIN"
          }
        ]
      ]
    },
    "authenticated": true
  }
}
```

## 🐛 Troubleshooting

### Issue: "Cannot connect to Redis"

- Verify Redis is running: `redis-cli ping` (should return "PONG")
- Check `REDIS_HOST` and `REDIS_PORT` in `.env`
- Ensure no firewall blocking Redis port

### Issue: "No session cookie found"

- Check cookie name matches: `SESSION_COOKIE_NAME` in `.env` (default: "SESSION")
- Verify cookie is sent in request headers
- Check browser/client sends cookies with credentials
- **Important:** Spring Boot sends Base64-encoded session IDs in cookies

### Issue: "Session not found in Redis"

- Verify Spring Boot is writing sessions to Redis
- Check Redis: `redis-cli KEYS spring:session:sessions:*`
- **Remember:** Cookie contains Base64-encoded ID, Redis uses decoded UUID
- Use debug endpoint to see what's happening: `GET /debug-session/<base64-cookie-value>`
- Example: Cookie `ZWUzODA4Y2YtOTI2ZS00NWI5LWJiZWEtMWFmNzM2ZTNiMmE1` decodes to UUID `ee3808cf-926e-45b9-bbea-1af736e3b2a5`

### Issue: "Invalid security context format"

- **For binary sessions:** This is expected! The code handles binary format automatically.
- Check that the session attribute key is exactly `sessionAttr:SPRING_SECURITY_CONTEXT`
- Verify the binary data contains your username and ROLE\_ strings
- Use Redis CLI to inspect: `redis-cli HGET spring:session:sessions:{uuid} "sessionAttr:SPRING_SECURITY_CONTEXT"`

### Issue: "Empty authorities array"

- Check that your Spring Security user has granted authorities
- Verify authorities are named with `ROLE_` prefix (e.g., `ROLE_USER`, `ROLE_ADMIN`)
- For binary sessions: Check if ROLE\_ strings appear in the binary data
- For JSON sessions: Check the authorities array structure in the JSON

### Issue: "Session expired" (but should be valid)

- Check system time synchronization between servers
- Verify `maxInactiveInterval` in Redis matches Spring Boot config (default: 3600 seconds = 1 hour)
- Check `lastAccessedTime` is being updated by Spring Boot when session is accessed
- **Note:** NestJS only validates sessions, it doesn't update `lastAccessedTime` in Redis

## 📦 Deployment

### Using Docker:

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

EXPOSE 3000

CMD ["node", "dist/main.js"]
```

Build and run:

```bash
docker build -t nestjs-spring-session .
docker run -p 3000:3000 --env-file .env nestjs-spring-session
```

### Using PM2:

```bash
npm install -g pm2
npm run build
pm2 start dist/main.js --name nestjs-spring-session
pm2 save
pm2 startup
```

## 📄 License

MIT

## 👤 Author

donzcalabz

## 🙏 Acknowledgments

- Spring Session for Redis session management
- NestJS for the awesome framework
- ioredis for Redis client library

---

**Need help?** Check the `/debug-session/:sessionId` endpoint to inspect your session data!
