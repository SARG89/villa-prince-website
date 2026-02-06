@echo off
REM 📥 Villa Prince Backend Code Downloader (Windows)
REM Run this script to download all your Supabase backend code

SET PROJECT_ID=mhqrcfarxluqflcrekvv
SET OUTPUT_DIR=villa-prince-backend-%date:~-4,4%%date:~-10,2%%date:~-7,2%

echo 🚀 Villa Prince Backend Code Downloader
echo =======================================
echo.

REM Check if Supabase CLI is installed
where supabase >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ Supabase CLI not found!
    echo.
    echo 📦 Install it first:
    echo    npm install -g supabase
    echo.
    echo    OR (Windows with Scoop):
    echo    scoop bucket add supabase https://github.com/supabase/scoop-bucket.git
    echo    scoop install supabase
    echo.
    exit /b 1
)

echo ✅ Supabase CLI found
echo.

REM Create output directory
mkdir "%OUTPUT_DIR%" 2>nul
cd "%OUTPUT_DIR%"

echo 📁 Creating project directory: %OUTPUT_DIR%
echo.

REM Initialize Supabase
echo 🔧 Initializing Supabase...
supabase init

REM Link to project
echo 🔗 Linking to project: %PROJECT_ID%
supabase link --project-ref %PROJECT_ID%

REM Pull Edge Functions
echo 📥 Downloading Edge Functions...
supabase functions pull

REM Pull database schema
echo 📊 Downloading database schema...
supabase db pull

echo.
echo ✅ DOWNLOAD COMPLETE!
echo.
echo 📂 Your code is in: %cd%
echo.
echo 📁 Structure:
echo    supabase/
echo    ├── functions/
echo    │   └── make-server-f4a8a6e8/  ← Your backend code is here!
echo    │       ├── index.tsx
echo    │       ├── rate-limiter.ts
echo    │       ├── health-checks.ts
echo    │       ├── bulk-operations.ts
echo    │       ├── sla-breach-tracker.ts
echo    │       ├── financial-ledger.ts
echo    │       └── ... (20+ more files)
echo    ├── migrations/
echo    │   └── ... (database schema)
echo    └── config.toml
echo.
echo 🎉 Open in VS Code:
echo    code supabase\functions\make-server-f4a8a6e8\
echo.
echo 📖 To analyze the code:
echo    1. Open in your favorite editor
echo    2. Start with index.tsx (main file)
echo    3. Check out rate-limiter.ts, health-checks.ts, etc.
echo.
pause
