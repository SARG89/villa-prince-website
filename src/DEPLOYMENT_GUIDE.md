# 🚀 Complete Deployment Guide - Client Portal System

## 📋 Pre-Deployment Checklist

Before downloading and deploying to GitHub, verify everything is working:

### ✅ System Functionality Check

**Login & Authentication:**
- [ ] Login page loads correctly
- [ ] Can sign in with admin@demo.com / admin123
- [ ] Can sign in with client@demo.com / client123
- [ ] Sign up creates new accounts
- [ ] Logout works properly
- [ ] Session persists on page reload

**Client Dashboard (login as client@demo.com):**
- [ ] Overview tab loads with stats
- [ ] Click "Active Services" card → navigates to Services tab
- [ ] Click "Monthly Spend" card → navigates to Services tab
- [ ] Click "Unpaid Invoices" card → navigates to Invoices tab
- [ ] Click "Performance ROI" card → navigates to Services tab
- [ ] Quick Actions: "View Invoices" → navigates to Invoices
- [ ] Quick Actions: "Support Tickets" → navigates to Support
- [ ] Quick Actions: "Add Services" → navigates to Products
- [ ] Quick Actions: "Service Renewals" → navigates to Services
- [ ] All 10 services display correctly
- [ ] Service details expand/collapse
- [ ] Renewal dates show correctly
- [ ] Can create support ticket
- [ ] Can view ticket details
- [ ] Can reply to tickets
- [ ] Invoices list displays
- [ ] Products catalog displays
- [ ] Profile tab shows user info
- [ ] Can update profile information

**Admin Dashboard (login as admin@demo.com):**
- [ ] Overview tab loads with stats
- [ ] Click "View Tickets" → navigates to Tickets tab
- [ ] Click "View Renewals" → navigates to Products tab  
- [ ] Click "View Invoices" → navigates to Invoices tab
- [ ] Clients tab shows all clients
- [ ] **Click "Add Client" → opens modal**
- [ ] **Fill out Add Client form → creates new client**
- [ ] Tickets tab shows all tickets
- [ ] Can view ticket details from admin side
- [ ] Can reply to tickets as admin
- [ ] Invoices tab shows all invoices
- [ ] **Click "Create Invoice" → opens modal**
- [ ] **Fill out Create Invoice form → creates invoice**
- [ ] Can mark invoice as paid
- [ ] Products tab shows all products
- [ ] Can toggle product active/inactive
- [ ] Activity log displays recent actions

---

## 📦 Step 1: Download Files from Figma Make

### What to Download

Your project contains these key files:

**Root Files:**
```
/App.tsx                          - Main application entry
/README.md                        - Project overview
/SETUP_INSTRUCTIONS.md            - Setup guide
/DEPLOYMENT_GUIDE.md              - This file
/Attributions.md                  - Credits
```

**Components:**
```
/components/
  ├── AdminDashboard.tsx          - Admin layout
  ├── ClientDashboard.tsx         - Client layout
  ├── LoginPage.tsx               - Authentication UI
  ├── admin/                      - Admin components
  │   ├── AdminOverview.tsx
  │   ├── AdminClients.tsx        - ✨ Add Client modal
  │   ├── AdminTickets.tsx
  │   ├── AdminInvoices.tsx       - ✨ Create Invoice modal
  │   └── AdminProducts.tsx
  ├── client/                     - Client components
  │   ├── ClientOverview.tsx      - ✨ All navigation working
  │   ├── ClientServices.tsx
  │   ├── ClientTickets.tsx
  │   ├── ClientInvoices.tsx
  │   ├── ClientProducts.tsx
  │   └── ClientProfile.tsx
  ├── tickets/                    - Ticket modals
  │   ├── CreateTicketModal.tsx
  │   └── TicketDetailModal.tsx
  ├── figma/                      - Utilities
  │   └── ImageWithFallback.tsx
  └── ui/                         - UI component library
      └── (50+ UI components)
```

**Backend:**
```
/supabase/functions/server/
  ├── index.tsx                   - Main API server
  ├── kv_store.tsx               - Database utilities (protected)
  └── seed.tsx                   - Demo data script
```

**Styles & Config:**
```
/styles/globals.css               - Tailwind config
/utils/supabase/
  ├── client.ts                  - Supabase client
  └── info.tsx                   - Connection info
```

**Assets:**
```
/imports/                         - Figma-imported assets
  └── (TradeWeb logos and images)
```

### How to Download

1. **In Figma Make**, look for the download/export option
2. Download as a **ZIP file** or use the "Download Project" button
3. Extract the ZIP to a local folder (e.g., `client-portal-system`)

---

## 🔧 Step 2: Prepare for GitHub

### 2.1 Initialize Git Repository

```bash
cd client-portal-system
git init
```

### 2.2 Create .gitignore

Create a `.gitignore` file in the root:

```
# Dependencies
node_modules/
.pnp
.pnp.js

# Testing
coverage/

# Production
build/
dist/

# Misc
.DS_Store
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# Environment variables
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# IDE
.vscode/
.idea/
*.swp
*.swo
*~

# Supabase
.supabase/

# Temp files
*.tmp
.cache/
```

### 2.3 Create Environment Variables File Template

Create `.env.example`:

```env
# Supabase Configuration
VITE_SUPABASE_URL=your_supabase_url_here
VITE_SUPABASE_ANON_KEY=your_anon_key_here

# Optional: Stripe (for payments)
STRIPE_PUBLISHABLE_KEY=pk_test_xxxxx
STRIPE_SECRET_KEY=sk_test_xxxxx

# Optional: Email Service (e.g., Resend)
RESEND_API_KEY=re_xxxxx

# Optional: File Storage
SUPABASE_STORAGE_BUCKET=make-f4a8a6e8-attachments
```

### 2.4 Update Package.json

Create or update `package.json`:

```json
{
  "name": "client-portal-system",
  "version": "1.0.0",
  "description": "Comprehensive client portal for web hosting and service agencies",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview",
    "lint": "eslint . --ext ts,tsx --report-unused-disable-directives --max-warnings 0"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "@supabase/supabase-js": "^2.39.0",
    "lucide-react": "^0.263.1",
    "motion": "^10.16.2",
    "sonner": "^2.0.3",
    "recharts": "^2.10.0"
  },
  "devDependencies": {
    "@types/react": "^18.3.1",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.2.1",
    "typescript": "^5.3.3",
    "vite": "^5.1.0",
    "tailwindcss": "^4.0.0",
    "eslint": "^8.56.0"
  }
}
```

---

## 📤 Step 3: Push to GitHub

### 3.1 Create GitHub Repository

1. Go to [github.com](https://github.com)
2. Click **"New Repository"** (green button)
3. Repository name: `client-portal-system` (or your choice)
4. Description: "Comprehensive client portal for web hosting agencies"
5. Choose **Public** or **Private**
6. ❌ **DO NOT** initialize with README (you already have one)
7. Click **"Create repository"**

### 3.2 Connect and Push

```bash
# Stage all files
git add .

# Create initial commit
git commit -m "Initial commit: Client Portal System v1.0

Features:
- Client dashboard with services, tickets, invoices
- Admin dashboard with full management tools
- Add Client modal with user creation
- Create Invoice modal with KV storage
- Support ticket system with threaded replies
- Product catalog with purchase flow
- Profile management
- Premium dark luxury UI design
- All navigation fully operational"

# Add GitHub remote (replace with your repo URL)
git remote add origin https://github.com/YOUR_USERNAME/client-portal-system.git

# Push to GitHub
git branch -M main
git push -u origin main
```

### 3.3 Verify Upload

Go to your GitHub repository and verify:
- ✅ All files are uploaded
- ✅ README.md displays correctly
- ✅ No sensitive data (API keys) in public view
- ✅ .gitignore is working (no node_modules)

---

## 🌐 Step 4: Deploy to Production

### Option A: Deploy to Vercel (Recommended)

**1. Install Vercel CLI:**
```bash
npm i -g vercel
```

**2. Deploy:**
```bash
cd client-portal-system
vercel
```

**3. Configure Environment Variables:**
- Go to Vercel Dashboard → Your Project → Settings → Environment Variables
- Add:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`
  - Any other optional keys

**4. Set Build Settings:**
```
Build Command: npm run build
Output Directory: dist
Install Command: npm install
```

### Option B: Deploy to Netlify

**1. Install Netlify CLI:**
```bash
npm i -g netlify-cli
```

**2. Deploy:**
```bash
netlify init
netlify deploy --prod
```

**3. Configure:**
- Build command: `npm run build`
- Publish directory: `dist`
- Add environment variables in Netlify dashboard

### Option C: Deploy to Your Own Server

**1. Build for production:**
```bash
npm run build
```

**2. Upload `dist` folder to your server**

**3. Configure web server (Nginx example):**
```nginx
server {
    listen 80;
    server_name yourdomain.com;
    root /var/www/client-portal/dist;
    
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

---

## 🔐 Step 5: Configure Supabase for Production

### 5.1 Deploy Edge Functions

Your backend is in `/supabase/functions/server/index.tsx`

**Deploy using Supabase CLI:**

```bash
# Install Supabase CLI
npm i -g supabase

# Login
supabase login

# Link to your project
supabase link --project-ref YOUR_PROJECT_ID

# Deploy functions
supabase functions deploy make-server-f4a8a6e8
```

### 5.2 Set Production Secrets

```bash
supabase secrets set SUPABASE_URL="your_url"
supabase secrets set SUPABASE_SERVICE_ROLE_KEY="your_key"
supabase secrets set SUPABASE_ANON_KEY="your_anon_key"

# Optional
supabase secrets set STRIPE_SECRET_KEY="sk_live_xxxxx"
supabase secrets set RESEND_API_KEY="re_xxxxx"
```

### 5.3 Initialize Production Data

Run the seed script to create demo users:

```bash
# Via Supabase CLI
supabase functions invoke make-server-f4a8a6e8 --data '{"path": "/init"}'
```

Or call from browser:
```
https://YOUR_PROJECT.supabase.co/functions/v1/make-server-f4a8a6e8/init
```

---

## 🔒 Step 6: Security Hardening

### Before Going Live

**1. Update CORS Settings:**

In `/supabase/functions/server/index.tsx`:

```typescript
app.use('*', cors({
  origin: ['https://yourdomain.com'],
  credentials: true,
}));
```

**2. Enable Rate Limiting:**

```typescript
import { rateLimiter } from 'npm:hono-rate-limiter';

app.use('*', rateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
}));
```

**3. Review Row-Level Security:**

While this app uses KV store (not PostgreSQL tables), ensure:
- User can only access their own data
- Admin/staff have appropriate elevated permissions
- API endpoints verify user roles

**4. Implement HTTPS Only:**

In production deployment, force HTTPS redirects.

**5. Update Demo Credentials:**

For production, either:
- Remove demo users entirely
- Change demo passwords to strong ones

---

## 📊 Step 7: Post-Deployment Testing

### Test All Features in Production

**As Client:**
1. Sign up new account
2. Navigate through all tabs
3. Click all stat cards (should navigate)
4. Click all Quick Action buttons (should navigate)
5. View services, create tickets, check invoices
6. Update profile

**As Admin:**
7. Login to admin dashboard
8. Click all overview action buttons (should navigate)
9. Create new client via "Add Client" button
10. Create new invoice via "Create Invoice" button
11. Mark invoice as paid
12. Toggle product active/inactive
13. Reply to support tickets

### Monitor Production

**Check logs:**
```bash
supabase functions logs make-server-f4a8a6e8
```

**Monitor errors:**
- Set up error tracking (Sentry, LogRocket)
- Monitor Supabase dashboard for function errors
- Check analytics for user behavior

---

## 🎯 Step 8: Optional Enhancements

### Add Stripe Payments

1. **Install Stripe in Edge Function:**

```typescript
import Stripe from 'npm:stripe';
const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!);
```

2. **Update payment endpoint:**

```typescript
app.post('/make-server-f4a8a6e8/invoices/:id/pay', async (c) => {
  const invoice = // ... fetch invoice
  
  const session = await stripe.checkout.sessions.create({
    payment_method_types: ['card'],
    line_items: [{
      price_data: {
        currency: 'gbp',
        product_data: {
          name: `Invoice ${invoice.invoice_number}`,
        },
        unit_amount: invoice.total * 100, // Convert to pence
      },
      quantity: 1,
    }],
    mode: 'payment',
    success_url: `https://yourdomain.com/invoices?success=true`,
    cancel_url: `https://yourdomain.com/invoices?canceled=true`,
  });
  
  return c.json({ paymentUrl: session.url });
});
```

3. **Set up webhook:**

```typescript
app.post('/make-server-f4a8a6e8/stripe-webhook', async (c) => {
  const sig = c.req.header('stripe-signature');
  const event = stripe.webhooks.constructEvent(
    await c.req.text(),
    sig,
    Deno.env.get('STRIPE_WEBHOOK_SECRET')!
  );
  
  if (event.type === 'checkout.session.completed') {
    // Mark invoice as paid
  }
  
  return c.json({ received: true });
});
```

### Add Email Notifications

Using Resend:

```typescript
import { Resend } from 'npm:resend';
const resend = new Resend(Deno.env.get('RESEND_API_KEY'));

// When creating ticket
await resend.emails.send({
  from: 'support@yourdomain.com',
  to: 'admin@yourdomain.com',
  subject: `New Ticket: ${ticket.subject}`,
  html: `
    <h2>New Support Ticket</h2>
    <p><strong>From:</strong> ${user.email}</p>
    <p><strong>Subject:</strong> ${ticket.subject}</p>
    <p><strong>Priority:</strong> ${ticket.priority}</p>
    <p>${ticket.message}</p>
  `,
});
```

---

## 📝 Final Checklist

Before announcing your portal:

- [ ] All functionality tested in production
- [ ] Demo data populated
- [ ] HTTPS enabled
- [ ] Environment variables secured
- [ ] Error monitoring set up
- [ ] Backup strategy in place
- [ ] Terms of Service added
- [ ] Privacy Policy added
- [ ] Contact support email configured
- [ ] User documentation created
- [ ] Admin training completed

---

## 🆘 Troubleshooting

### Issue: "Failed to fetch" errors in production

**Solution:**
- Verify Edge Function is deployed: `supabase functions list`
- Check CORS configuration allows your domain
- Verify API endpoint URLs are correct

### Issue: Login works locally but not in production

**Solution:**
- Check environment variables are set in hosting platform
- Verify Supabase URL and keys are production values
- Check browser console for CORS errors

### Issue: Buttons don't do anything

**Solution:**
- Hard refresh: Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac)
- Clear browser cache
- Check console for JavaScript errors

### Issue: "Unauthorized" on all API calls

**Solution:**
- Verify Supabase project is not paused
- Check SUPABASE_SERVICE_ROLE_KEY is set correctly
- Verify user session is active (check dev tools → Application → Local Storage)

---

## 📞 Support Resources

- **Supabase Docs:** https://supabase.com/docs
- **Stripe Docs:** https://stripe.com/docs
- **Vercel Docs:** https://vercel.com/docs
- **React Docs:** https://react.dev

---

## 🎉 Congratulations!

Your Client Portal System is now live! 🚀

**Next Steps:**
1. Share login credentials with your team
2. Import real client data
3. Configure payment processing
4. Set up email notifications
5. Customize branding and colors

---

**Built with ❤️ using Figma Make**

*Last Updated: January 2026*
