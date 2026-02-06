#!/bin/bash
# 📥 Villa Prince Backend Code Downloader
# Run this script to download all your Supabase backend code

PROJECT_ID="mhqrcfarxluqflcrekvv"
OUTPUT_DIR="villa-prince-backend-$(date +%Y%m%d)"

echo "🚀 Villa Prince Backend Code Downloader"
echo "======================================="
echo ""

# Check if Supabase CLI is installed
if ! command -v supabase &> /dev/null; then
    echo "❌ Supabase CLI not found!"
    echo ""
    echo "📦 Install it first:"
    echo "   npm install -g supabase"
    echo ""
    echo "   OR (Mac):"
    echo "   brew install supabase/tap/supabase"
    echo ""
    exit 1
fi

echo "✅ Supabase CLI found"
echo ""

# Check if logged in
echo "🔐 Checking login status..."
if ! supabase projects list &> /dev/null; then
    echo "❌ Not logged in to Supabase"
    echo ""
    echo "Please login first:"
    echo "   supabase login"
    echo ""
    exit 1
fi

echo "✅ Logged in"
echo ""

# Create output directory
mkdir -p "$OUTPUT_DIR"
cd "$OUTPUT_DIR"

echo "📁 Creating project directory: $OUTPUT_DIR"
echo ""

# Initialize Supabase
echo "🔧 Initializing Supabase..."
supabase init

# Link to project
echo "🔗 Linking to project: $PROJECT_ID"
supabase link --project-ref "$PROJECT_ID"

# Pull Edge Functions
echo "📥 Downloading Edge Functions..."
supabase functions pull

# Pull database schema
echo "📊 Downloading database schema..."
supabase db pull

echo ""
echo "✅ DOWNLOAD COMPLETE!"
echo ""
echo "📂 Your code is in: $(pwd)"
echo ""
echo "📁 Structure:"
echo "   supabase/"
echo "   ├── functions/"
echo "   │   └── make-server-f4a8a6e8/  ← Your backend code is here!"
echo "   │       ├── index.tsx"
echo "   │       ├── rate-limiter.ts"
echo "   │       ├── health-checks.ts"
echo "   │       ├── bulk-operations.ts"
echo "   │       ├── sla-breach-tracker.ts"
echo "   │       ├── financial-ledger.ts"
echo "   │       └── ... (20+ more files)"
echo "   ├── migrations/"
echo "   │   └── ... (database schema)"
echo "   └── config.toml"
echo ""
echo "🎉 Open in VS Code:"
echo "   code supabase/functions/make-server-f4a8a6e8/"
echo ""
echo "📖 To analyze the code:"
echo "   1. Open in your favorite editor"
echo "   2. Start with index.tsx (main file)"
echo "   3. Check out rate-limiter.ts, health-checks.ts, etc."
echo ""
