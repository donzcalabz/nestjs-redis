#!/bin/bash

# Test script for Spring Session authentication
# Usage: ./test-session.sh <base64-encoded-session-id>

if [ -z "$1" ]; then
  echo "Usage: $0 <base64-encoded-session-id>"
  echo ""
  echo "To get a valid session:"
  echo "1. Start your Spring Boot application"
  echo "2. Login through Spring Boot"
  echo "3. Get the SESSION cookie from your browser"
  echo "4. Pass it to this script"
  echo ""
  echo "Example: $0 ZWUzODA4Y2YtOTI2ZS00NWI5LWJiZWEtMWFmNzM2ZTNiMmE1"
  exit 1
fi

SESSION_ID="$1"
BASE_URL="http://localhost:3000"

echo "🔍 Testing Spring Session authentication in NestJS"
echo "=================================================="
echo ""

echo "📝 Session ID (Base64): $SESSION_ID"
echo ""

echo "1️⃣ Testing health endpoint (no auth required):"
curl -s "$BASE_URL/health" | jq .
echo ""

echo "2️⃣ Testing check-auth endpoint:"
curl -s "$BASE_URL/check-auth" -H "Cookie: SESSION=$SESSION_ID" | jq .
echo ""

echo "3️⃣ Testing profile endpoint (requires auth):"
curl -s "$BASE_URL/profile" -H "Cookie: SESSION=$SESSION_ID" | jq .
echo ""

echo "4️⃣ Testing protected endpoint (requires auth):"
curl -s "$BASE_URL/protected" -H "Cookie: SESSION=$SESSION_ID" | jq .
echo ""

echo "✅ All tests completed!"
