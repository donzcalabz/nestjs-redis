# Spring Boot JSON Serialization Setup Guide

## Problem

By default, Spring Session uses Java binary serialization (`JdkSerializationRedisSerializer`) to store session data in Redis. This produces binary data that cannot be easily read by non-Java applications like NestJS.

## Solution

Configure Spring Session to use JSON serialization (`GenericJackson2JsonRedisSerializer`) so the session data is stored as human-readable JSON that can be parsed by any application.

## Step-by-Step Instructions

### 1. Update Dependencies (if needed)

Ensure you have the required dependencies in your `build.gradle` or `pom.xml`:

**Gradle (build.gradle):**
```groovy
dependencies {
    implementation 'org.springframework.boot:spring-boot-starter-data-redis'
    implementation 'org.springframework.session:spring-session-data-redis'
    implementation 'io.lettuce:lettuce-core'
    implementation 'com.fasterxml.jackson.core:jackson-databind'
}
```

**Maven (pom.xml):**
```xml
<dependencies>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-data-redis</artifactId>
    </dependency>
    <dependency>
        <groupId>org.springframework.session</groupId>
        <artifactId>spring-session-data-redis</artifactId>
    </dependency>
    <dependency>
        <groupId>io.lettuce</groupId>
        <artifactId>lettuce-core</artifactId>
    </dependency>
    <dependency>
        <groupId>com.fasterxml.jackson.core</groupId>
        <artifactId>jackson-databind</artifactId>
    </dependency>
</dependencies>
```

### 2. Update HttpSessionConfig

Replace your existing Spring Session configuration with this:

**For Groovy (`HttpSessionConfig.groovy`):**

```groovy
package hisd3.atlas.config

import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.data.redis.connection.lettuce.LettuceConnectionFactory
import org.springframework.data.redis.serializer.GenericJackson2JsonRedisSerializer
import org.springframework.data.redis.serializer.RedisSerializer
import org.springframework.session.data.redis.config.annotation.web.http.EnableRedisHttpSession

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

**For Java (`HttpSessionConfig.java`):**

```java
package hisd3.atlas.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.connection.lettuce.LettuceConnectionFactory;
import org.springframework.data.redis.serializer.GenericJackson2JsonRedisSerializer;
import org.springframework.data.redis.serializer.RedisSerializer;
import org.springframework.session.data.redis.config.annotation.web.http.EnableRedisHttpSession;

@Configuration
@EnableRedisHttpSession(maxInactiveIntervalInSeconds = 3600)
public class HttpSessionConfig {

    @Bean
    public LettuceConnectionFactory connectionFactory() {
        return new LettuceConnectionFactory();
    }

    @Bean
    public RedisSerializer<Object> springSessionDefaultRedisSerializer() {
        return new GenericJackson2JsonRedisSerializer();
    }
}
```

### 3. Configure Redis Connection (Optional)

If your Redis is not on localhost or requires authentication, configure it in `application.properties` or `application.yml`:

**application.properties:**
```properties
spring.redis.host=localhost
spring.redis.port=6379
# spring.redis.password=your-password
spring.session.store-type=redis
spring.session.timeout=3600s
```

**application.yml:**
```yaml
spring:
  redis:
    host: localhost
    port: 6379
    # password: your-password
  session:
    store-type: redis
    timeout: 3600s
```

### 4. Clear Existing Sessions

⚠️ **IMPORTANT:** After changing serialization, existing sessions will become unreadable. You must clear them:

```bash
# Connect to Redis
redis-cli

# Delete all existing Spring Sessions
KEYS spring:session:sessions:* | xargs redis-cli DEL

# Or delete everything (use with caution!)
FLUSHDB
```

### 5. Restart Spring Boot Application

```bash
./gradlew bootRun
# or
mvn spring-boot:run
```

### 6. Verify JSON Serialization

After restarting and logging in:

```bash
# 1. Find your session ID
redis-cli KEYS "spring:session:sessions:*"

# 2. Check the security context is JSON
redis-cli HGET "spring:session:sessions:YOUR-SESSION-ID" "sessionAttr:SPRING_SECURITY_CONTEXT"
```

**✅ Correct Output (JSON):**
```json
{
  "@class": "org.springframework.security.core.context.SecurityContextImpl",
  "authentication": {
    "@class": "org.springframework.security.authentication.UsernamePasswordAuthenticationToken",
    "principal": {
      "@class": "org.springframework.security.core.userdetails.User",
      "username": "donzcalabz",
      ...
    }
  }
}
```

**❌ Wrong Output (Binary):**
```
\xac\xed\x00\x05sr\x00...
```

## Understanding the Configuration

### `@EnableRedisHttpSession`
- Enables Spring Session with Redis backend
- `maxInactiveIntervalInSeconds = 3600` sets 60-minute session timeout

### `LettuceConnectionFactory`
- Provides Redis connection using Lettuce client (default for Spring Boot)
- Thread-safe and supports Redis Cluster

### `GenericJackson2JsonRedisSerializer`
- Serializes objects to JSON using Jackson
- Includes `@class` type hints for proper deserialization
- Makes session data readable across different platforms

## Advanced Configuration

### Custom Redis Configuration

```groovy
@Bean
LettuceConnectionFactory connectionFactory() {
    RedisStandaloneConfiguration config = new RedisStandaloneConfiguration()
    config.setHostName("your-redis-host")
    config.setPort(6379)
    config.setPassword(RedisPassword.of("your-password"))
    
    return new LettuceConnectionFactory(config)
}
```

### Custom JSON Serializer (with specific ObjectMapper)

```groovy
@Bean
RedisSerializer<Object> springSessionDefaultRedisSerializer() {
    ObjectMapper objectMapper = new ObjectMapper()
    objectMapper.registerModule(new JavaTimeModule())
    objectMapper.disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS)
    
    return new GenericJackson2JsonRedisSerializer(objectMapper)
}
```

### Redis Sentinel Configuration

```groovy
@Bean
LettuceConnectionFactory connectionFactory() {
    RedisSentinelConfiguration sentinelConfig = new RedisSentinelConfiguration()
        .master("mymaster")
        .sentinel("sentinel-host-1", 26379)
        .sentinel("sentinel-host-2", 26379)
    
    return new LettuceConnectionFactory(sentinelConfig)
}
```

## Troubleshooting

### Issue: "Could not read JSON"

**Cause:** Mixed binary and JSON sessions in Redis  
**Solution:** Clear all sessions and restart

```bash
redis-cli KEYS "spring:session:sessions:*" | xargs redis-cli DEL
```

### Issue: Sessions not persisting

**Cause:** Redis not configured properly  
**Solution:** Check Redis connection in Spring Boot logs

```bash
# Check Spring Boot can connect to Redis
redis-cli PING
# Should return: PONG
```

### Issue: NestJS can't parse security context

**Cause:** Custom UserDetails class not serializing properly  
**Solution:** Ensure your User class is serializable or use standard User class

```groovy
// Use Spring Security's standard User class
import org.springframework.security.core.userdetails.User
```

## Migration Checklist

- [ ] Add `GenericJackson2JsonRedisSerializer` bean to Spring Config
- [ ] Verify Jackson dependencies are in classpath
- [ ] Clear existing Redis sessions
- [ ] Restart Spring Boot application
- [ ] Login and verify session creates JSON in Redis
- [ ] Test NestJS can read the session
- [ ] Update any custom serialization logic
- [ ] Test session expiration works correctly
- [ ] Deploy to staging/production with cleared sessions

## Additional Resources

- [Spring Session Documentation](https://docs.spring.io/spring-session/reference/)
- [GenericJackson2JsonRedisSerializer Javadoc](https://docs.spring.io/spring-data/redis/docs/current/api/org/springframework/data/redis/serializer/GenericJackson2JsonRedisSerializer.html)
- [Redis Serialization Guide](https://spring.io/guides/gs/messaging-redis/)

---

**Questions?** Check the main [README.md](./README.md) or test with the debug endpoint: `/debug-session/:sessionId`
