# Quick Start Guide

This guide will help you get up and running quickly with the NestJS Spring Session Authentication integration.

## Prerequisites Checklist

- [ ] Node.js 18+ installed
- [ ] Redis server running
- [ ] Spring Boot application with Spring Session configured
- [ ] Spring Boot application uses JSON serialization (see main README)

## Quick Setup (5 minutes)

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Copy and update `.env`:

```env
REDIS_HOST=localhost
REDIS_PORT=6379
SESSION_COOKIE_NAME=SESSION
PORT=3000
```

### 3. Start the Server

```bash
npm run start:dev
```

### 4. Verify Installation

Open http://localhost:3000 - you should see the API info.

## Quick Test

### Option A: Using curl

1. Login to your Spring Boot app and get the SESSION cookie value:

```bash
# From browser DevTools > Application > Cookies
# Or from login response headers
```

2. Test the NestJS endpoint:

```bash
curl http://localhost:3000/check-auth \
  -H "Cookie: SESSION=your-session-id-here"
```

### Option B: Using Browser

1. Login to Spring Boot app (e.g., http://localhost:8080/login)
2. Open http://localhost:3000/check-auth in the **same browser**
3. You should see your user info!

## Verify Spring Boot Configuration

Check if your Spring Boot is using JSON serialization:

```bash
# Connect to Redis
redis-cli

# List sessions
KEYS spring:session:sessions:*

# View session data
HGET spring:session:sessions:YOUR-SESSION-ID sessionAttr:SPRING_SECURITY_CONTEXT
```

**✅ Good:** You see JSON with "username", "authorities", etc.  
**❌ Bad:** You see binary data or `"\xac\xed\x00\x05sr..."`

If you see binary data, update your Spring Boot `HttpSessionConfig` (see main README).

## Common Issues

### "Cannot connect to Redis"

```bash
# Check Redis is running
redis-cli ping
# Should return: PONG

# If not, start Redis:
redis-server
# Or using Docker:
docker run -d -p 6379:6379 redis
```

### "No session cookie found"

- Make sure you're logged in to Spring Boot first
- Check that the cookie name is `SESSION` (configurable in `.env`)
- Verify cookies are being sent (check browser DevTools > Network)

### "Session not found"

- **Spring Boot Base64-encodes session IDs** in cookies by default
- The NestJS service automatically decodes them (no action needed)
- To verify: `echo "YOUR-COOKIE-VALUE" | base64 -d` should match the Redis key
- Verify Spring Boot is writing to the same Redis instance
- Check Redis contains session keys: `redis-cli KEYS spring:session:*`

## Next Steps

1. Read the full [README.md](./README.md) for detailed documentation
2. Review the [Spring Boot configuration](./spring-boot-config/HttpSessionConfig.groovy)
3. Explore the API endpoints
4. Implement custom authorization logic if needed

## API Endpoints Summary

| Endpoint                 | Auth Required | Description           |
| ------------------------ | ------------- | --------------------- |
| `GET /`                  | No            | API info              |
| `GET /health`            | No            | Health check          |
| `GET /check-auth`        | Yes           | Verify authentication |
| `GET /protected`         | Yes           | Protected resource    |
| `GET /profile`           | Yes           | User profile          |
| `GET /debug-session/:id` | No            | Debug session data    |

## Development Tips

### Watch Redis in real-time:

```bash
redis-cli MONITOR
```

### Check session expiration:

```bash
redis-cli TTL spring:session:sessions:YOUR-SESSION-ID
```

### Clear all sessions:

```bash
redis-cli KEYS "spring:session:*" | xargs redis-cli DEL
```

## Need Help?

1. Check the main [README.md](./README.md) troubleshooting section
2. Use the `/debug-session/:sessionId` endpoint to inspect session data
3. Enable debug logging in NestJS (logs show in console)

---

**Ready to deploy?** See the Deployment section in [README.md](./README.md).
