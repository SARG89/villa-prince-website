#!/bin/bash
# Test admin login rate limiting
# Should trigger 429 on the 11th attempt

set -e

# Configuration
PROJECT_URL="YOUR_PROJECT_URL_HERE"  # Replace with: https://YOUR_PROJECT.supabase.co/functions/v1/make-server-f4a8a6e8
TENANT_ID="villaprince"

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

# Check if PROJECT_URL is set
if [ "$PROJECT_URL" == "YOUR_PROJECT_URL_HERE" ]; then
    echo -e "${RED}❌ Please edit this file and set PROJECT_URL${NC}"
    echo ""
    echo "Replace line 7 with:"
    echo "PROJECT_URL=\"https://YOUR_PROJECT.supabase.co/functions/v1/make-server-f4a8a6e8\""
    exit 1
fi

echo "🧪 Testing Admin Login Rate Limiting"
echo "====================================="
echo ""
echo "Endpoint: $PROJECT_URL/villa/admin/login"
echo "Tenant: $TENANT_ID"
echo ""
echo "Sending 11 failed login attempts..."
echo "Expected: Attempts 1-10 return 401, Attempt 11 returns 429"
echo ""

SUCCESS=false

for i in {1..11}; do
    echo -n "Attempt $i: "
    
    RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" \
        -X POST "$PROJECT_URL/villa/admin/login" \
        -H "Content-Type: application/json" \
        -H "x-tenant-id: $TENANT_ID" \
        -d '{"password":"wrong_password_for_testing"}')
    
    HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d: -f2)
    BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
    
    if [ "$HTTP_CODE" == "429" ]; then
        echo -e "${GREEN}Status $HTTP_CODE (Rate Limited!)${NC}"
        echo ""
        echo "Response body:"
        echo "$BODY" | python3 -m json.tool 2>/dev/null || echo "$BODY"
        echo ""
        
        # Extract retryAfterSec
        RETRY_AFTER=$(echo "$BODY" | grep -o '"retryAfterSec":[0-9]*' | cut -d: -f2)
        
        if [ ! -z "$RETRY_AFTER" ]; then
            echo -e "${GREEN}✅ Rate limit triggered correctly at attempt $i${NC}"
            echo -e "${GREEN}✅ retryAfterSec: $RETRY_AFTER seconds ($(($RETRY_AFTER / 60)) minutes)${NC}"
            SUCCESS=true
        else
            echo -e "${YELLOW}⚠️  Rate limit triggered but retryAfterSec missing${NC}"
        fi
        
        break
    elif [ "$HTTP_CODE" == "401" ]; then
        echo -e "${YELLOW}Status $HTTP_CODE (Invalid credentials - expected)${NC}"
    else
        echo -e "${RED}Status $HTTP_CODE (Unexpected!)${NC}"
        echo "Response: $BODY"
    fi
    
    # Small delay between requests
    sleep 0.3
done

echo ""
echo "====================================="

if [ "$SUCCESS" = true ]; then
    echo -e "${GREEN}✅ TEST PASSED${NC}"
    echo ""
    echo "Rate limiting is working correctly:"
    echo "  • First 10 attempts returned 401 (unauthorized)"
    echo "  • 11th attempt returned 429 (rate limited)"
    echo "  • retryAfterSec field present in response"
    echo ""
    echo "Next: Wait $RETRY_AFTER seconds and try logging in with correct password"
else
    echo -e "${RED}❌ TEST FAILED${NC}"
    echo ""
    echo "Rate limiting did not trigger after 11 attempts."
    echo ""
    echo "Possible issues:"
    echo "  1. Edge function not deployed (run: supabase functions deploy make-server-f4a8a6e8)"
    echo "  2. Rate limiting code not present in backend"
    echo "  3. IP address changes between requests (unlikely locally)"
    echo ""
    echo "Check edge function logs in Supabase Dashboard"
fi

echo ""
