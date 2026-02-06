# 📦 **HOW TO EXPORT YOUR CODE FROM FIGMA MAKE**

## **IMPORTANT: Your Code is Already Deployed!**

Your Villa Prince application is **already running** on Supabase Edge Functions. You don't need to manually export anything to use it in production.

---

## **METHOD 1: ACCESS YOUR LIVE CODE (EASIEST)** ⭐

### **Your Code is Already Here:**

Your full codebase is deployed and running at:

```
🌐 Frontend: https://[your-project-id].figma.site
🔧 Backend:  https://[your-project-id].supabase.co/functions/v1/make-server-f4a8a6e8
```

### **To Find Your Project ID:**

1. Open your browser DevTools (F12)
2. Go to Console tab
3. Look for: `[your-project-id].supabase.co` in any network request
4. Or check `/utils/supabase/info.tsx` - it contains your `projectId`

### **Access Your Supabase Project:**

1. **Go to:** https://supabase.com/dashboard
2. **Sign in** with the account you used to connect Supabase to Figma Make
3. **Find your project:** Look for the project with the ID from step above
4. **You'll see:**
   - Database (with `kv_store_f4a8a6e8` table)
   - Edge Functions (your backend code)
   - Storage (if you use file uploads)
   - Authentication (if you enable auth)

---

## **METHOD 2: VIEW/EDIT CODE IN SUPABASE DASHBOARD**

### **Backend Code (Edge Functions):**

1. Go to: https://supabase.com/dashboard/project/[your-project-id]/functions
2. You'll see: `make-server-f4a8a6e8` (your main backend function)
3. Click it to view/edit the code
4. You can:
   - View the full code
   - Edit it directly in the dashboard
   - Deploy changes
   - View logs
   - Monitor performance

### **Frontend Code (Figma Make):**

Your frontend code is managed by Figma Make. To access it:

1. Stay in Figma Make (this interface)
2. Your code is in the left sidebar file tree
3. You can read, edit, and download files using the tools available here

---

## **METHOD 3: DOWNLOAD CODE TO YOUR COMPUTER**

### **Option A: Download Individual Files** (Manual)

Use the `read` tool in this chat to view any file, then copy-paste:

```
Example:
"Can you show me the contents of /App.tsx?"
```

I'll display the full file, and you can copy it.

### **Option B: Download via Supabase CLI** (Recommended for Backend)

1. **Install Supabase CLI:**
   ```bash
   npm install -g supabase
   ```

2. **Login:**
   ```bash
   supabase login
   ```

3. **Link your project:**
   ```bash
   supabase link --project-ref [your-project-id]
   ```

4. **Pull Edge Functions:**
   ```bash
   supabase functions pull
   ```
   
   This downloads all your backend code to:
   ```
   ./supabase/functions/
   ```

5. **Your files will be at:**
   ```
   ./supabase/functions/make-server-f4a8a6e8/
   ├── index.tsx
   ├── rate-limiter.ts
   ├── health-checks.ts
   ├── bulk-operations.ts
   ├── sla-breach-tracker.ts
   ├── financial-ledger.ts
   ├── audit-logs.ts
   ├── kv_store.tsx
   └── ... (all other backend files)
   ```

### **Option C: Export Database Schema**

1. **Go to:** https://supabase.com/dashboard/project/[your-project-id]/database/tables
2. Click on any table (e.g., `kv_store_f4a8a6e8`)
3. Click **"⋮" menu** → **"Export Schema"**
4. You'll get SQL code to recreate the table

---

## **METHOD 4: MIGRATE TO YOUR OWN HOSTING**

If you want to move away from Figma Make and host yourself:

### **Step 1: Export Frontend (React App)**

Your frontend is a React app. To get the full source:

1. **Ask me to create a downloadable bundle:**
   ```
   "Can you create a zip file with all frontend code?"
   ```

2. **Or manually copy files:**
   - All files in `/components/`
   - All files in `/hooks/`
   - All files in `/utils/`
   - `/App.tsx`
   - `/styles/globals.css`
   - `package.json` (if exists)

3. **Set up locally:**
   ```bash
   # Create new Vite React app
   npm create vite@latest villa-prince -- --template react-ts
   cd villa-prince
   
   # Copy all your files into it
   # (components/, utils/, hooks/, App.tsx, etc.)
   
   # Install dependencies
   npm install
   npm install lucide-react recharts sonner
   
   # Run locally
   npm run dev
   ```

### **Step 2: Keep Backend on Supabase (Recommended)**

Your backend is already on Supabase Edge Functions - **keep it there!** It's:
- ✅ Free up to 500K function invocations/month
- ✅ Auto-scaling
- ✅ Global edge network
- ✅ Zero maintenance

Just point your frontend to:
```typescript
const API_URL = 'https://[your-project-id].supabase.co/functions/v1/make-server-f4a8a6e8';
```

### **Step 3: Deploy Frontend Anywhere**

You can deploy the React frontend to:

**Free Options:**
- **Vercel:** `npx vercel deploy`
- **Netlify:** `npx netlify deploy`
- **Cloudflare Pages:** `npx wrangler pages publish`
- **GitHub Pages:** `npm run build` → push to gh-pages branch

**Paid Options:**
- **AWS S3 + CloudFront**
- **Google Cloud Storage**
- **DigitalOcean App Platform**

---

## **METHOD 5: CONNECT TO GITHUB (BEST FOR VERSION CONTROL)**

### **Supabase + GitHub Integration:**

1. **Go to:** https://supabase.com/dashboard/project/[your-project-id]/settings/integrations
2. **Connect GitHub:**
   - Click "Connect to GitHub"
   - Authorize Supabase
   - Select a repo (create new or use existing)
3. **Enable GitHub Actions:**
   ```yaml
   # .github/workflows/deploy.yml
   name: Deploy Edge Functions
   on:
     push:
       branches: [main]
   jobs:
     deploy:
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@v3
         - uses: supabase/setup-cli@v1
         - run: supabase functions deploy
           env:
             SUPABASE_ACCESS_TOKEN: ${{ secrets.SUPABASE_ACCESS_TOKEN }}
   ```

4. **Now every push to GitHub auto-deploys!**

---

## **METHOD 6: BACKUP EVERYTHING (SAFETY FIRST)**

### **Full Backup Script:**

```bash
#!/bin/bash
# backup-villa-prince.sh

PROJECT_ID="[your-project-id]"
BACKUP_DIR="villa-prince-backup-$(date +%Y%m%d)"

mkdir -p "$BACKUP_DIR"

# 1. Pull Edge Functions
supabase functions pull --project-ref "$PROJECT_ID"
cp -r supabase/functions "$BACKUP_DIR/"

# 2. Export Database
supabase db dump --project-ref "$PROJECT_ID" > "$BACKUP_DIR/database.sql"

# 3. Export Auth Users
supabase db dump --project-ref "$PROJECT_ID" --schema auth > "$BACKUP_DIR/auth.sql"

# 4. Export Storage Files (if any)
# supabase storage download --project-ref "$PROJECT_ID" --bucket-name your-bucket --download-to "$BACKUP_DIR/storage"

# 5. Create archive
tar -czf "$BACKUP_DIR.tar.gz" "$BACKUP_DIR"

echo "✅ Backup complete: $BACKUP_DIR.tar.gz"
```

**Run this monthly** for safety!

---

## **QUICK REFERENCE:**

### **Your Environment Variables:**

These are stored in Supabase dashboard:

1. **Go to:** https://supabase.com/dashboard/project/[your-project-id]/settings/functions
2. **Click:** "Edge Function Configuration"
3. **You'll see:**
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `SUPABASE_DB_URL`
   - `RESEND_API_KEY`
   - `AFRICAS_TALKING_API_KEY`
   - `AFRICAS_TALKING_USERNAME`

4. **To update:** Click "Add Secret" or edit existing ones

---

## **COMMON SCENARIOS:**

### **"I want to work on code locally"**

```bash
# 1. Pull backend
supabase functions pull

# 2. Copy frontend from Figma Make (ask me for specific files)

# 3. Run locally
npm run dev  # Frontend
supabase functions serve  # Backend
```

### **"I want to deploy to production myself"**

**Option 1: Keep Supabase backend (recommended)**
- Frontend → Vercel/Netlify
- Backend → Already on Supabase (done!)

**Option 2: Full self-hosted**
- Frontend → Your VPS/Cloud
- Backend → Deploy Deno functions to Deno Deploy or AWS Lambda

### **"I want to white-label for clients"**

1. **Clone the Supabase project:**
   - Create new project per client
   - Import your Edge Functions
   - Update tenant config

2. **Deploy frontend per client:**
   - Each client gets their own subdomain
   - Point to their Supabase project

3. **Use multi-tenancy (already built!):**
   - One codebase
   - Tenant-based routing
   - Separate data per subdomain

---

## **PRICING AFTER EXPORT:**

### **Supabase (Backend):**
- **Free:** Up to 500K function invocations/month
- **Pro:** $25/month (2M invocations)
- **Database:** 500MB free, then $0.125/GB

### **Frontend Hosting:**
- **Vercel Free:** 100GB bandwidth/month
- **Netlify Free:** 100GB bandwidth/month
- **Cloudflare Pages:** Unlimited (FREE!)

### **Total Cost for Small Hotel:**
```
Supabase:        $0 (free tier covers most)
Frontend:        $0 (Cloudflare Pages)
Domain:          $12/year
TOTAL:           ~$1/month 🎉
```

---

## **GET YOUR PROJECT ID RIGHT NOW:**

Run this in your browser console (F12):

```javascript
// Get project ID
fetch('/utils/supabase/info.tsx')
  .then(r => r.text())
  .then(code => {
    const match = code.match(/projectId.*?['"]([^'"]+)['"]/);
    console.log('🎉 Your Project ID:', match ? match[1] : 'Not found');
  });

// Or just check network tab
console.log('🔍 Look at any fetch() request - you\'ll see the project ID in the URL');
```

---

## **NEED HELP?**

1. **Check Supabase Docs:** https://supabase.com/docs
2. **Supabase CLI Guide:** https://supabase.com/docs/guides/cli
3. **Figma Make Docs:** (in Figma Help)
4. **Ask me:** "How do I export [specific file]?"

---

## **🎊 YOU'RE READY!**

Your code is:
- ✅ Already deployed
- ✅ Already backed up (by Supabase)
- ✅ Accessible via dashboard
- ✅ Exportable anytime
- ✅ Version controlled (with GitHub integration)

**You own 100% of the code** - Figma Make and Supabase are just hosting it for convenience!

---

**Last Updated:** February 1, 2026  
**Status:** ✅ Ready for export/migration anytime  
**Your data:** Safe and exportable
