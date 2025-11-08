#!/bin/bash

# NestJS Spring Session - Test Script
# This script helps test the integration between Spring Boot and NestJS

set -e

echo "🧪 NestJS Spring Session Test Script"
echo "===================================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
NESTJS_URL="${NESTJS_URL:-http://localhost:3000}"
SESSION_ID="${SESSION_ID:-}"

# Functions
print_success() {
    echo -e "${GREEN}✓${NC} $1"
}

print_error() {
    echo -e "${RED}✗${NC} $1"
}

print_info() {
    echo -e "${YELLOW}ℹ${NC} $1"
}

# Test 1: Check if NestJS is running
test_health() {
    echo "Test 1: Health Check"
    echo "--------------------"
    
    if curl -s -f "${NESTJS_URL}/health" > /dev/null; then
        print_success "NestJS server is running"
        curl -s "${NESTJS_URL}/health" | jq '.' || curl -s "${NESTJS_URL}/health"
    else
        print_error "NestJS server is not responding"
        exit 1
    fi
    echo ""
}

# Test 2: Check Redis connection
test_redis() {
    echo "Test 2: Redis Connection"
    echo "------------------------"
    
    if command -v redis-cli &> /dev/null; then
        if redis-cli ping > /dev/null 2>&1; then
            print_success "Redis is running"
            
            # Check for Spring Session keys
            SESSION_COUNT=$(redis-cli KEYS "spring:session:sessions:*" | wc -l)
            print_info "Found $SESSION_COUNT Spring Session(s) in Redis"
        else
            print_error "Cannot connect to Redis"
            print_info "Make sure Redis is running: redis-server"
        fi
    else
        print_info "redis-cli not found, skipping Redis checks"
    fi
    echo ""
}

# Test 3: Test without authentication
test_no_auth() {
    echo "Test 3: Access Without Authentication"
    echo "-------------------------------------"
    
    HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" "${NESTJS_URL}/protected")
    
    if [ "$HTTP_CODE" -eq 401 ]; then
        print_success "Correctly rejected unauthenticated request (401)"
    else
        print_error "Expected 401, got $HTTP_CODE"
    fi
    echo ""
}

# Test 4: Test with session ID
test_with_session() {
    if [ -z "$SESSION_ID" ]; then
        echo "Test 4: Access With Authentication"
        echo "----------------------------------"
        print_info "Skipping - No SESSION_ID provided"
        print_info "Run with: SESSION_ID=your-session-id ./test.sh"
        echo ""
        return
    fi
    
    echo "Test 4: Access With Authentication"
    echo "----------------------------------"
    print_info "Using Session ID: $SESSION_ID"
    
    # Test check-auth endpoint
    echo ""
    echo "4a. Testing /check-auth endpoint:"
    RESPONSE=$(curl -s -w "\n%{http_code}" "${NESTJS_URL}/check-auth" \
        -H "Cookie: SESSION=${SESSION_ID}")
    
    HTTP_CODE=$(echo "$RESPONSE" | tail -n1)
    BODY=$(echo "$RESPONSE" | sed '$d')
    
    if [ "$HTTP_CODE" -eq 200 ]; then
        print_success "Authentication successful (200)"
        echo "$BODY" | jq '.' 2>/dev/null || echo "$BODY"
    else
        print_error "Authentication failed ($HTTP_CODE)"
        echo "$BODY"
    fi
    
    # Test protected endpoint
    echo ""
    echo "4b. Testing /protected endpoint:"
    RESPONSE=$(curl -s -w "\n%{http_code}" "${NESTJS_URL}/protected" \
        -H "Cookie: SESSION=${SESSION_ID}")
    
    HTTP_CODE=$(echo "$RESPONSE" | tail -n1)
    BODY=$(echo "$RESPONSE" | sed '$d')
    
    if [ "$HTTP_CODE" -eq 200 ]; then
        print_success "Protected resource accessed successfully (200)"
        echo "$BODY" | jq '.' 2>/dev/null || echo "$BODY"
    else
        print_error "Failed to access protected resource ($HTTP_CODE)"
        echo "$BODY"
    fi
    
    # Test profile endpoint
    echo ""
    echo "4c. Testing /profile endpoint:"
    RESPONSE=$(curl -s -w "\n%{http_code}" "${NESTJS_URL}/profile" \
        -H "Cookie: SESSION=${SESSION_ID}")
    
    HTTP_CODE=$(echo "$RESPONSE" | tail -n1)
    BODY=$(echo "$RESPONSE" | sed '$d')
    
    if [ "$HTTP_CODE" -eq 200 ]; then
        print_success "Profile retrieved successfully (200)"
        echo "$BODY" | jq '.' 2>/dev/null || echo "$BODY"
    else
        print_error "Failed to retrieve profile ($HTTP_CODE)"
        echo "$BODY"
    fi
    
    echo ""
}

# Test 5: Debug session
test_debug_session() {
    if [ -z "$SESSION_ID" ]; then
        return
    fi
    
    echo "Test 5: Debug Session Data"
    echo "--------------------------"
    
    RESPONSE=$(curl -s "${NESTJS_URL}/debug-session/${SESSION_ID}")
    echo "$RESPONSE" | jq '.' 2>/dev/null || echo "$RESPONSE"
    echo ""
}

# Main execution
main() {
    test_health
    test_redis
    test_no_auth
    test_with_session
    test_debug_session
    
    echo "===================================="
    echo "✅ Test suite completed"
    echo ""
    
    if [ -z "$SESSION_ID" ]; then
        print_info "To test with authentication, run:"
        echo "  SESSION_ID=your-session-id ./test.sh"
        echo ""
        print_info "To get a session ID:"
        echo "  1. Login to your Spring Boot application"
        echo "  2. Copy the SESSION cookie value"
        echo "  3. Or check Redis: redis-cli KEYS 'spring:session:sessions:*'"
    fi
}

# Run tests
main
