package hisd3.atlas.config

import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.data.redis.connection.lettuce.LettuceConnectionFactory
import org.springframework.data.redis.serializer.GenericJackson2JsonRedisSerializer
import org.springframework.data.redis.serializer.RedisSerializer
import org.springframework.session.data.redis.config.annotation.web.http.EnableRedisHttpSession

/**
 * Spring Session Configuration with JSON Serialization
 * 
 * This configuration enables Spring Session with Redis storage and uses JSON serialization
 * instead of Java binary serialization. This allows other applications (like NestJS) to
 * easily read and parse the session data.
 * 
 * Key Changes from Default Configuration:
 * 1. Uses GenericJackson2JsonRedisSerializer instead of JdkSerializationRedisSerializer
 * 2. Session data is stored as human-readable JSON in Redis
 * 3. Makes session sharing across different tech stacks possible
 * 
 * @maxInactiveIntervalInSeconds: Session timeout in seconds (3600 = 60 minutes)
 */
@Configuration
@EnableRedisHttpSession(maxInactiveIntervalInSeconds = 3600)
class HttpSessionConfig {

    /**
     * Configure Redis connection factory
     * This example assumes Redis is running locally without authentication
     * Modify as needed for your environment
     */
    @Bean
    LettuceConnectionFactory connectionFactory() {
        return new LettuceConnectionFactory()
    }

    /**
     * Configure session serializer to use JSON instead of Java serialization
     * 
     * This is CRITICAL for cross-platform session sharing!
     * 
     * GenericJackson2JsonRedisSerializer:
     * - Serializes objects to JSON format
     * - Includes type information for deserialization
     * - Makes session data readable by non-Java applications
     * 
     * Without this bean, Spring Session defaults to JdkSerializationRedisSerializer
     * which produces binary data that's difficult to parse in other languages.
     */
    @Bean
    RedisSerializer<Object> springSessionDefaultRedisSerializer() {
        return new GenericJackson2JsonRedisSerializer()
    }
}

/**
 * Redis Session Data Format with JSON Serialization:
 * 
 * Key: spring:session:sessions:{uuid}
 * Type: Hash
 * 
 * Example Fields:
 * - creationTime: 1699459200000
 * - lastAccessedTime: 1699462800000
 * - maxInactiveInterval: 3600
 * - sessionAttr:SPRING_SECURITY_CONTEXT: {
 *     "@class": "org.springframework.security.core.context.SecurityContextImpl",
 *     "authentication": {
 *       "@class": "org.springframework.security.authentication.UsernamePasswordAuthenticationToken",
 *       "principal": {
 *         "@class": "org.springframework.security.core.userdetails.User",
 *         "username": "donzcalabz",
 *         "password": null,
 *         "enabled": true,
 *         "accountNonExpired": true,
 *         "credentialsNonExpired": true,
 *         "accountNonLocked": true,
 *         "authorities": [
 *           "java.util.Collections$UnmodifiableRandomAccessList",
 *           [
 *             {
 *               "@class": "org.springframework.security.core.authority.SimpleGrantedAuthority",
 *               "authority": "ROLE_USER"
 *             },
 *             {
 *               "@class": "org.springframework.security.core.authority.SimpleGrantedAuthority",
 *               "authority": "ROLE_ADMIN"
 *             }
 *           ]
 *         ]
 *       },
 *       "credentials": null,
 *       "authenticated": true,
 *       "details": null,
 *       "authorities": [
 *         "java.util.Collections$UnmodifiableRandomAccessList",
 *         [
 *           {
 *             "@class": "org.springframework.security.core.authority.SimpleGrantedAuthority",
 *             "authority": "ROLE_USER"
 *           }
 *         ]
 *       ]
 *     }
 *   }
 * 
 * Testing the Configuration:
 * 
 * 1. Start your Spring Boot application with this configuration
 * 2. Login to create a session
 * 3. Check Redis with redis-cli:
 *    > KEYS spring:session:sessions:*
 *    > HGETALL spring:session:sessions:{your-session-id}
 * 4. Verify the sessionAttr:SPRING_SECURITY_CONTEXT is JSON (not binary)
 * 5. Test with NestJS application using the SESSION cookie
 */
