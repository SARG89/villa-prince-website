#!/bin/bash
# Villa Prince - Quick Production Deployment Script
# Run this after reviewing /PRODUCTION_DEPLOYMENT_CHECKLIST.md

set -e  # Exit on error

echo "🚀 Villa Prince Production Deployment"
echo "======================================"
echo ""

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check if supabase CLI is installed
if ! command -v supabase &> /dev/null; then
    echo -e "${RED}❌ Supabase CLI not found${NC}"
    echo "Install with: npm install -g supabase"
    exit 1
fi

echo -e "${GREEN}✅ Supabase CLI found${NC}"
echo ""

# Check if logged in
echo "Checking Supabase login status..."
if ! supabase projects list &> /dev/null; then
    echo -e "${YELLOW}⚠️  Not logged in to Supabase${NC}"
    echo "Running: supabase login"
    supabase login
fi

echo -e "${GREEN}✅ Logged in to Supabase${NC}"
echo ""

# Deploy edge function
echo "📦 Deploying edge function..."
echo "Command: supabase functions deploy make-server-f4a8a6e8"
echo ""

read -p "Deploy now? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    supabase functions deploy make-server-f4a8a6e8
    
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✅ Edge function deployed successfully${NC}"
    else
        echo -e "${RED}❌ Deployment failed${NC}"
        exit 1
    fi
else
    echo "Skipped edge function deployment"
fi

echo ""
echo "======================================"
echo "Next Steps:"
echo "======================================"
echo ""
echo "1️⃣  Create SQL Functions"
echo "   → Go to Supabase Dashboard → SQL Editor"
echo "   → Copy/paste SQL from /PRODUCTION_DEPLOYMENT_CHECKLIST.md (Step 2)"
echo ""
echo "2️⃣  Test Cleanup Endpoint"
echo "   → Get your PLATFORM_BOOTSTRAP_SECRET from Supabase secrets"
echo "   → Run test commands from checklist (Step 3)"
echo ""
echo "3️⃣  Test Rate Limiting"
echo "   → Run: chmod +x /QUICK_DEPLOY_COMMANDS.sh"
echo "   → Run: ./test-rate-limit.sh"
echo ""
echo "4️⃣  Set Up UptimeRobot"
echo "   → Create account at https://uptimerobot.com"
echo "   → Follow setup in checklist (Step 5)"
echo ""
echo "📄 Full instructions: /PRODUCTION_DEPLOYMENT_CHECKLIST.md"
echo ""
