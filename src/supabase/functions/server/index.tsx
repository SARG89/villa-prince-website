import { Hono } from 'npm:hono';
import { cors } from 'npm:hono/cors';
import { logger } from 'npm:hono/logger';
import { createClient } from 'npm:@supabase/supabase-js@2';
import * as kv from './kv_store.tsx';
import * as paynow from './paynow.tsx';
import * as emailService from './email-service.tsx';
import { generateInvoicePDF } from './pdf-invoice.tsx';
import { tenantMiddleware, kvTenant, getTenantConfig, ensureTenantConfig, type TenantConfig } from './tenant.tsx';
import * as icalSync from './ical-sync.tsx';
import { registerAdvancedFeatures } from './advanced-features.tsx';
import * as notifications from './notifications.ts'; // ✅ BIT 2: Multi-channel notifications
import * as notificationTriggers from './notification-triggers.ts'; // ✅ BIT 2: Auto notification triggers

const app = new Hono();

// Middleware
app.use('*', cors());
app.use('*', logger(console.log));
app.use('*', tenantMiddleware); // ✅ MULTI-TENANT: Resolve tenantId from subdomain

// Register advanced features (AI Chatbot, Analytics, Abandonment)
registerAdvancedFeatures(app);

// Create Supabase client
const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
);

// Create a client with anon key for validating user tokens
const supabaseAnon = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_ANON_KEY')!
);

// Track if we've initialized demo data
let demoDataInitialized = false;

// ==================== HELPER: FIX FOR getByPrefix ====================
// The kv.getByPrefix function only returns values, but we need keys too
// This helper fetches data with both key and value
async function getByPrefixWithKeys(prefix: string): Promise<Array<{key: string, value: any}>> {
  const { data, error } = await supabase
    .from("kv_store_f4a8a6e8")
    .select("key, value")
    .like("key", `${prefix}%`);
  
  if (error) {
    console.error('Error in getByPrefixWithKeys:', error);
    return [];
  }
  
  return data || [];
}

// ==================== TENANT-AWARE HELPER ====================
// Tenant-aware version that queries tenant-scoped keys with legacy fallback
async function getByPrefixWithKeysTenant(c: any, prefix: string): Promise<Array<{key: string, value: any}>> {
  const tid = (c.get("tenantId") as string) || "villa-prince";
  const scopedPrefix = `t:${tid}:${prefix}`;
  
  // Try tenant-scoped first
  const { data: primaryData, error: primaryError } = await supabase
    .from("kv_store_f4a8a6e8")
    .select("key, value")
    .like("key", `${scopedPrefix}%`);
  
  if (primaryError) {
    console.error('Error in getByPrefixWithKeysTenant (primary):', primaryError);
  }
  
  // If found data, return it
  if (primaryData && primaryData.length > 0) {
    return primaryData;
  }
  
  // Fallback to legacy for DEFAULT tenant only
  if (tid === "villa-prince") {
    const { data: legacyData, error: legacyError } = await supabase
      .from("kv_store_f4a8a6e8")
      .select("key, value")
      .like("key", `${prefix}%`);
    
    if (legacyError) {
      console.error('Error in getByPrefixWithKeysTenant (legacy fallback):', legacyError);
      return [];
    }
    
    return legacyData || [];
  }
  
  return [];
}
// ==================== END HELPER ====================

// Initialize demo data endpoint
app.get('/make-server-f4a8a6e8/init', async (c) => {
  await ensureDemoData();
  return c.json({ success: true, message: 'Demo data initialized' });
});

// Initialize demo data on first request
async function ensureDemoData() {
  if (demoDataInitialized) return;
  
  try {
    // Check if admin user exists
    const adminProfile = await kv.getByPrefix('profile:');
    const hasAdmin = adminProfile.some(p => p?.value?.email === 'admin@demo.com');
    
    if (!hasAdmin) {
      console.log('Initializing demo data...');
      await initializeDemoUsers();
      demoDataInitialized = true;
    } else {
      demoDataInitialized = true;
    }
  } catch (error) {
    console.error('Error checking demo data:', error);
  }
}

async function initializeDemoUsers() {
  // Create admin user
  try {
    const { data: adminData, error: adminError } = await supabase.auth.admin.createUser({
      email: 'admin@demo.com',
      password: 'admin123',
      email_confirm: true,
      user_metadata: { contact_name: 'Admin User' },
    });

    if (!adminError && adminData.user) {
      await kv.set(`profile:${adminData.user.id}`, {
        user_id: adminData.user.id,
        email: 'admin@demo.com',
        contact_name: 'Admin User',
        role: 'admin',
        created_at: new Date().toISOString(),
      });
      console.log('✓ Admin user created');
    }
  } catch (error) {
    console.log('Admin user may already exist');
  }

  // Create client user
  try {
    const { data: clientData, error: clientError } = await supabase.auth.admin.createUser({
      email: 'client@demo.com',
      password: 'client123',
      email_confirm: true,
      user_metadata: { company_name: 'Acme Corp', contact_name: 'John Smith' },
    });

    if (!clientError && clientData.user) {
      const clientId = clientData.user.id;

      await kv.set(`profile:${clientId}`, {
        user_id: clientId,
        email: 'client@demo.com',
        company_name: 'Acme Corp',
        contact_name: 'John Smith',
        phone: '555-0123',
        billing_address: '123 Main Street',
        city: 'San Francisco',
        state: 'CA',
        zip: '94102',
        country: 'USA',
        role: 'client',
        created_at: new Date().toISOString(),
      });

      // Create sample services
      const services = [
        {
          id: '1',
          service_name: 'Web Hosting - Pro Plan',
          description: 'Professional web hosting with 50GB storage',
          status: 'active',
          renewal_date: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString(),
          price: 24.99,
          domains: ['acmecorp.com', 'www.acmecorp.com'],
          features: ['50GB SSD Storage', '99.9% Uptime SLA', 'Free SSL Certificate', '24/7 Support'],
          is_ongoing: false,
        },
        {
          id: '2',
          service_name: 'Email Hosting',
          description: '10 Professional email accounts',
          status: 'active',
          renewal_date: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
          price: 7.99,
          features: ['10 Email Accounts', '25GB Storage per Account', 'Spam Protection'],
          is_ongoing: false,
        },
        {
          id: '3',
          service_name: 'Google Ads Management',
          description: 'Professional Google Ads campaign management',
          status: 'active',
          renewal_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          price: 399.00,
          features: ['Campaign Setup & Optimization', 'Weekly Performance Reports', 'Keyword Research', 'A/B Testing'],
          is_ongoing: true,
          metrics: {
            budget_spent: 2150,
            budget_total: 2800,
            impressions: 45230,
            clicks: 1254,
            conversions: 87,
            last_updated: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
          },
          activity: [
            {
              id: 'act1',
              type: 'success',
              message: 'Campaign performance improved by 23% this week',
              timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
            },
            {
              id: 'act2',
              type: 'info',
              message: 'New ad variations launched for summer promotion',
              timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
            },
            {
              id: 'act3',
              type: 'warning',
              message: 'Budget utilization at 81% - consider adjusting daily spend',
              timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
            },
          ],
          action_items: [
            'Review and approve new ad copy for Q1 campaign',
            'Update conversion tracking pixel on checkout page',
          ],
        },
        {
          id: '4',
          service_name: 'SEO Monthly Package',
          description: 'Ongoing SEO optimization and content strategy',
          status: 'active',
          renewal_date: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString(),
          price: 249.00,
          features: ['Keyword Tracking', 'Content Optimization', 'Backlink Analysis', 'Monthly Reports'],
          is_ongoing: true,
          metrics: {
            impressions: 128450,
            clicks: 3421,
            conversions: 156,
            last_updated: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
          },
          activity: [
            {
              id: 'seo1',
              type: 'success',
              message: 'Your site moved up to position #3 for "premium widgets"',
              timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
            },
            {
              id: 'seo2',
              type: 'info',
              message: '4 new high-quality backlinks acquired this month',
              timestamp: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
            },
          ],
          action_items: [
            'Approve new blog post titles for content calendar',
          ],
        },
        {
          id: '5',
          service_name: 'Professional Email Signatures',
          description: 'Custom HTML email signatures for your team',
          status: 'active',
          renewal_date: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
          price: 119.00,
          features: ['10 Custom Signatures', 'Mobile Responsive', 'Social Media Links', 'Brand Compliant Design'],
          is_ongoing: false,
          activity: [
            {
              id: 'email1',
              type: 'success',
              message: 'Email signatures delivered and installed for all team members',
              timestamp: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
            },
            {
              id: 'email2',
              type: 'info',
              message: 'Updated signatures with new office phone number',
              timestamp: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(),
            },
          ],
        },
        {
          id: '6',
          service_name: 'Business Card Design & Printing',
          description: 'Premium business cards - 500 units',
          status: 'active',
          renewal_date: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString(),
          price: 159.00,
          features: ['Custom Design', 'Premium Cardstock', '500 Cards', 'Multiple Employee Variations'],
          is_ongoing: false,
          activity: [
            {
              id: 'bc1',
              type: 'success',
              message: 'Business cards shipped - tracking #TW789456123',
              timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
            },
            {
              id: 'bc2',
              type: 'info',
              message: 'Final design approved by client',
              timestamp: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
            },
          ],
        },
        {
          id: '7',
          service_name: 'Social Media Management',
          description: 'Complete social media management across platforms',
          status: 'active',
          renewal_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          price: 479.00,
          features: ['Content Creation', 'Daily Posting', 'Community Management', 'Analytics Reports'],
          is_ongoing: true,
          metrics: {
            impressions: 89340,
            clicks: 2156,
            conversions: 124,
            last_updated: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
          },
          activity: [
            {
              id: 'sm1',
              type: 'success',
              message: 'Instagram reel reached 15.2K views - best performing content this month',
              timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
            },
            {
              id: 'sm2',
              type: 'info',
              message: 'Scheduled 18 posts for next week across all platforms',
              timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
            },
            {
              id: 'sm3',
              type: 'alert',
              message: 'Content calendar approval needed for February campaign',
              timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
            },
          ],
          action_items: [
            'Approve February social media content calendar',
            'Provide product photos for upcoming Instagram campaign',
          ],
        },
        {
          id: '8',
          service_name: 'Brand Identity Package',
          description: 'Complete brand identity including logo, colors, and guidelines',
          status: 'active',
          renewal_date: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
          price: 1199.00,
          features: ['Logo Design', 'Color Palette', 'Typography Guide', 'Brand Guidelines Document'],
          is_ongoing: false,
          activity: [
            {
              id: 'brand1',
              type: 'success',
              message: 'Brand guidelines document delivered in PDF format',
              timestamp: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
            },
            {
              id: 'brand2',
              type: 'info',
              message: 'Logo files delivered in all formats (SVG, PNG, AI)',
              timestamp: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString(),
            },
          ],
        },
        {
          id: '9',
          service_name: 'Website Maintenance Plan',
          description: 'Monthly website updates, security, and optimization',
          status: 'active',
          renewal_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          price: 119.00,
          features: ['Weekly Security Updates', 'Daily Backups', 'Performance Monitoring', 'Content Updates'],
          is_ongoing: true,
          activity: [
            {
              id: 'maint1',
              type: 'success',
              message: 'WordPress core and plugins updated to latest versions',
              timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
            },
            {
              id: 'maint2',
              type: 'info',
              message: 'Site speed improved by 18% after optimization',
              timestamp: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
            },
            {
              id: 'maint3',
              type: 'success',
              message: 'Automated daily backups running successfully',
              timestamp: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
            },
          ],
        },
        {
          id: '10',
          service_name: 'Content Writing Service',
          description: '4 blog posts per month with SEO optimization',
          status: 'active',
          renewal_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          price: 319.00,
          features: ['4 Blog Posts Monthly', 'SEO Keyword Research', 'Meta Descriptions', 'Image Sourcing'],
          is_ongoing: true,
          activity: [
            {
              id: 'content1',
              type: 'success',
              message: 'Published: "10 Tips for Modern Web Design in 2025"',
              timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
            },
            {
              id: 'content2',
              type: 'info',
              message: 'Draft ready for review: "E-commerce Best Practices"',
              timestamp: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(),
            },
          ],
          action_items: [
            'Review draft article: "E-commerce Best Practices for Small Business"',
          ],
        },
      ];

      for (const service of services) {
        await kv.set(`service:${clientId}:${service.id}`, service);
      }

      // Create sample invoice
      await kv.set(`invoice:${clientId}:2001`, {
        id: '2001',
        invoice_number: 'INV-2001',
        user_id: clientId,
        status: 'unpaid',
        total: 39.98,
        subtotal: 39.98,
        tax: 0,
        due_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        created_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
        items: [
          { description: 'Web Hosting - Pro Plan (Monthly)', quantity: 1, unit_price: 29.99, total: 29.99 },
          { description: 'Email Hosting (10 accounts)', quantity: 1, unit_price: 9.99, total: 9.99 },
        ],
      });

      // Create sample ticket
      await kv.set(`ticket:${clientId}:1001`, {
        id: '1001',
        ticket_number: 'TKT-001001',
        user_id: clientId,
        subject: 'Welcome to the portal!',
        message: 'This is a sample support ticket. You can create new tickets from the Support tab.',
        status: 'open',
        priority: 'low',
        category: 'general',
        created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
        unread_replies: 0,
      });

      // Create notification
      await kv.set(`notification:${clientId}:1`, {
        id: '1',
        message: 'Your Email Hosting service will renew in 10 days',
        type: 'renewal',
        created_at: new Date().toISOString(),
      });

      console.log(' Client user and demo data created');
    }
  } catch (error) {
    console.log('Client user may already exist');
  }

  // Create sample products
  const products = [
    {
      id: '1',
      name: 'SEO Optimization Package',
      description: 'Complete SEO audit and optimization service',
      price: 299,
      billing_period: 'one-time',
      category: 'Marketing & SEO',
      features: ['Keyword research', 'On-page optimization', 'Meta tags', 'Sitemap creation'],
      is_active: true,
    },
    {
      id: '2',
      name: 'Monthly Website Maintenance',
      description: 'Keep your website updated and secure',
      price: 99,
      billing_period: 'month',
      category: 'Maintenance',
      features: ['Weekly security updates', 'Daily backups', 'Performance monitoring', 'Priority support'],
      is_active: true,
    },
    {
      id: '3',
      name: 'Additional Storage - 50GB',
      description: 'Expand your hosting storage capacity',
      price: 15,
      billing_period: 'month',
      category: 'Hosting Add-ons',
      features: ['50GB SSD Storage', 'Instant activation', 'Scalable'],
      is_active: true,
    },
  ];

  for (const product of products) {
    await kv.set(`product:${product.id}`, product);
  }

  console.log('✓ Demo data initialization complete');
}

// Helper function to get user ID from token
async function getUserFromToken(authHeader: string | null) {
  if (!authHeader?.startsWith('Bearer ')) {
    console.log('No Bearer token in auth header');
    return null;
  }
  const token = authHeader.split(' ')[1];
  
  try {
    // Decode JWT to get user info (tokens from Supabase Auth are trusted)
    const parts = token.split('.');
    if (parts.length !== 3) {
      console.log('Invalid JWT format');
      return null;
    }
    
    const payload = JSON.parse(atob(parts[1]));
    console.log('JWT payload decoded:', payload.sub, payload.email);
    
    if (!payload.sub) {
      console.log('No user ID in JWT payload');
      return null;
    }
    
    return {
      id: payload.sub,
      email: payload.email,
    };
  } catch (err) {
    console.error('Exception decoding JWT:', err);
    return null;
  }
}

// Helper function to get user role
async function getUserRole(userId: string) {
  const profile = await kv.get(`profile:${userId}`);
  return profile?.role || 'client';
}

// ==================== AUTH ROUTES ====================

// Sign up
app.post('/make-server-f4a8a6e8/signup', async (c) => {
  try {
    const { email, password, companyName, contactName } = await c.req.json();

    // Create user with Supabase Auth
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Auto-confirm since email server hasn't been configured
      user_metadata: { company_name: companyName, contact_name: contactName },
    });

    if (error) throw error;

    const userId = data.user.id;

    // Create profile in KV store
    await kv.set(`profile:${userId}`, {
      user_id: userId,
      email,
      company_name: companyName,
      contact_name: contactName,
      role: 'client',
      created_at: new Date().toISOString(),
    });

    // Log activity
    await kv.set(`activity:${Date.now()}:${userId}`, {
      id: `${Date.now()}`,
      type: 'signup',
      description: `New client registered: ${companyName}`,
      created_at: new Date().toISOString(),
    });

    return c.json({ success: true, user: data.user });
  } catch (error: any) {
    console.error('Signup error:', error);
    return c.json({ error: error.message }, 400);
  }
});

// Get user role
app.get('/make-server-f4a8a6e8/user/role', async (c) => {
  console.log('=== GET /user/role called ===');
  
  const userId = c.req.header('X-User-Id');
  console.log('User ID from header:', userId);
  
  if (!userId) {
    console.log('No user ID provided');
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const profile = await kv.get(`profile:${userId}`);
  console.log('Profile found:', profile);
  const role = profile?.role || 'client';
  console.log(`User ${userId} has role: ${role}`);
  return c.json({ role });
});

// ==================== VILLA PRINCE ROUTES ====================

// Admin Session Validation Helper (tenant-scoped)
// ✅ Enforces expiry + automatic cleanup of expired sessions
async function validateAdminSession(c: any): Promise<boolean> {
  const auth = c.req.header("Authorization");
  if (!auth?.startsWith("Bearer ")) return false;

  const token = auth.slice("Bearer ".length).trim();
  if (!token) return false;

  const key = `villa:admin:session:${token}`;
  const session = await kvTenant.get(c, key);
  if (!session) return false;

  // Enforce expiry (prefer numeric expiresAtMs if present, fallback to parsing ISO)
  const expMs = Number(session.expiresAtMs) || Date.parse(String(session.expiresAt || ""));
  if (!Number.isFinite(expMs) || expMs <= Date.now()) {
    // Clean up expired session (safe, fire-and-forget)
    try { 
      await kvTenant.del(c, key); 
      console.log(`[Auth] Cleaned up expired admin session`);
    } catch (err) {
      console.error(`[Auth] Failed to clean expired session:`, err);
    }
    return false;
  }

  return true;
}

// ✅ Convenience guard (use in endpoints)
async function requireAdmin(c: any) {
  const auth = c.req.header("Authorization");
  if (!auth?.startsWith("Bearer ")) {
    return c.json({ error: "Unauthorized. Please log in." }, 401);
  }

  const ok = await validateAdminSession(c);
  if (!ok) return c.json({ error: "Admin session expired. Please log in again." }, 401);

  return null;
}

// ==================== PLATFORM SECRET GUARD ====================

function requirePlatformSecret(c: any) {
  const hdr = c.req.header("x-platform-secret") || "";
  const expected = Deno.env.get("PLATFORM_BOOTSTRAP_SECRET") || "";
  if (!expected || hdr !== expected) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  return null;
}

// ==================== AUDIT LOGGING HELPERS ====================

function safeNowIso() {
  try { return new Date().toISOString(); } catch { return ""; }
}

function randId(len = 10) {
  return Math.random().toString(36).slice(2, 2 + len);
}

function getClientIpHelper(c: any): string {
  return c.req.header("x-forwarded-for")?.split(",")[0]?.trim() || 
         c.req.header("x-real-ip") || 
         "unknown";
}

function nowMsHelper(): number {
  return Date.now();
}

/**
 * Tenant-scoped admin audit log in KV
 * Key: villa:audit:admin:<timestampMs>:<random>
 * Stored under tenant prefix automatically via kvTenant
 */
async function auditAdmin(c: any, action: string, details: Record<string, any> = {}) {
  try {
    const ts = Date.now();
    const ip = getClientIpHelper(c);

    const payload = {
      action,
      timestampMs: ts,
      createdAtMs: ts,
      createdAt: safeNowIso(),
      ip,
      // keep details small & safe
      details,
    };

    await kvTenant.set(c, `villa:audit:admin:${ts}:${randId(8)}`, payload);
  } catch (e) {
    // never block the request on audit logging
    console.warn("[Audit] failed:", e);
  }
}

// ==================== RATE LIMITING HELPERS ====================

async function enforceAdminLoginIpThrottle(c: any) {
  const ip = getClientIpHelper(c);
  const now = nowMsHelper();

  const WINDOW_MS = 10 * 60 * 1000;
  const MAX_REQ = 10;

  const key = `villa:admin:login:ip:${ip}`;
  const rec = await kvTenant.get(c, key);

  const windowStartMs = Number(rec?.windowStartMs || 0);
  const count = Number(rec?.count || 0);

  if (!windowStartMs || now - windowStartMs >= WINDOW_MS) {
    await kvTenant.set(c, key, { windowStartMs: now, count: 1, createdAtMs: now });
    return { ok: true as const };
  }

  if (count >= MAX_REQ) {
    const msLeft = WINDOW_MS - (now - windowStartMs);
    const retryAfterSec = Math.max(1, Math.ceil(msLeft / 1000));
    return {
      ok: false as const,
      retryAfterSec,
      error: `Too many login attempts. Try again in ${Math.ceil(retryAfterSec / 60)} minutes.`,
    };
  }

  await kvTenant.set(c, key, { windowStartMs, count: count + 1, createdAtMs: now });
  return { ok: true as const };
}

// ==================== SSRF PROTECTION HELPERS ====================

function maskUrl(u: string) {
  try {
    const url = new URL(u);
    // Strip query entirely (often contains tokens)
    url.search = "";
    // Keep only hostname + path for safe logs
    return `${url.protocol}//${url.host}${url.pathname}`;
  } catch {
    return "invalid-url";
  }
}

function isIpLiteral(hostname: string) {
  // IPv4 literal
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) return true;
  // very rough IPv6 literal check (URL parser removes brackets)
  if (hostname.includes(":")) return true;
  return false;
}

function isPrivateIpv4(ip: string) {
  const parts = ip.split(".").map((x) => Number(x));
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n) || n < 0 || n > 255)) return true;

  const [a, b] = parts;
  if (a === 10) return true;
  if (a === 127) return true;
  if (a === 0) return true;
  if (a === 169 && b === 254) return true; // link-local
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  return false;
}

// ✅ Strong-ish SSRF guard (without DNS resolution)
// Note: This blocks obvious private literals and localhost patterns.
function assertSafeFeedUrl(raw: string) {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return { ok: false as const, reason: "Invalid URL." };
  }

  if (!["https:"].includes(url.protocol)) {
    return { ok: false as const, reason: "Only https:// feed URLs are allowed." };
  }

  const host = url.hostname.toLowerCase().trim();

  // Block localhost-ish
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local")) {
    return { ok: false as const, reason: "Localhost feed URLs are not allowed." };
  }

  // Block common metadata hostnames
  if (host === "169.254.169.254" || host === "metadata.google.internal") {
    return { ok: false as const, reason: "Metadata feed URLs are not allowed." };
  }

  // If the host is an IP literal, block private ranges
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    if (isPrivateIpv4(host)) {
      return { ok: false as const, reason: "Private network IP feed URLs are not allowed." };
    }
  }

  return { ok: true as const, url };
}

// Villa Admin Login
app.post('/make-server-f4a8a6e8/villa/admin/login', async (c) => {
  try {
    // ✅ Rate limit first
    const gate = await enforceAdminLoginIpThrottle(c);
    if (!gate.ok) {
      try { c.header("Retry-After", String(gate.retryAfterSec)); } catch {}
      await auditAdmin(c, "admin_login_throttled", { retryAfterSec: gate.retryAfterSec });
      return c.json(
        { error: gate.error, retryAfterSec: gate.retryAfterSec },
        429
      );
    }

    const body = await c.req.json().catch(() => ({}));
    const password = String(body?.password || "");

    const expected = Deno.env.get("VILLA_ADMIN_PASSWORD") || "villaprince2026";
    if (password !== expected) {
      await auditAdmin(c, "admin_login_failed", {});
      return c.json({ error: "Invalid credentials." }, 401);
    }

    // ✅ Create session
    const token = crypto.randomUUID();
    const expiresAtMs = Date.now() + 24 * 60 * 60 * 1000;

    await kvTenant.set(c, `villa:admin:session:${token}`, {
      createdAt: new Date().toISOString(),
      createdAtMs: Date.now(),
      expiresAt: new Date(expiresAtMs).toISOString(),
      expiresAtMs,
      admin: true,
    });

    await auditAdmin(c, "admin_login_success", { tokenPrefix: token.slice(0, 8) });

    // ✅ AUDIT: Log admin login
    const tid = (c.get("tenantId") as string) || "villa-prince";
    await auditLogs.logAdminAction(
      tid,
      {
        userId: 'admin',
        userEmail: 'admin@villaprince.co.zw',
        userName: 'Villa Admin',
        userRole: 'admin'
      },
      'login',
      {
        ip: c.req.header('x-forwarded-for') || c.req.header('x-real-ip') || 'unknown',
        userAgent: c.req.header('user-agent')
      },
      { tokenPrefix: token.slice(0, 8) }
    );

    return c.json({ 
      success: true, 
      token,
      expiresAt: new Date(expiresAtMs).toISOString(),
      expiresAtMs
    });
  } catch (err: any) {
    console.error("Admin login error:", err);
    return c.json({ error: err?.message || "Login failed" }, 500);
  }
});

// Villa Admin Logout
app.post('/make-server-f4a8a6e8/villa/admin/logout', async (c) => {
  try {
    const auth = c.req.header("Authorization");
    
    if (auth?.startsWith("Bearer ")) {
      const token = auth.replace("Bearer ", "");
      await kvTenant.del(c, `villa:admin:session:${token}`);
      
      // ✅ AUDIT: Log admin logout
      const tid = (c.get("tenantId") as string) || "villa-prince";
      await auditLogs.logAdminAction(
        tid,
        {
          userId: 'admin',
          userEmail: 'admin@villaprince.co.zw',
          userName: 'Villa Admin',
          userRole: 'admin'
        },
        'logout',
        {
          ip: c.req.header('x-forwarded-for') || c.req.header('x-real-ip') || 'unknown',
          userAgent: c.req.header('user-agent')
        },
        { tokenPrefix: token.slice(0, 8) }
      );
    }
    
    return c.json({ success: true });
  } catch (error: any) {
    console.error('Villa admin logout error:', error);
    return c.json({ error: error.message }, 400);
  }
});

// Verify admin session
app.get('/make-server-f4a8a6e8/villa/admin/verify', async (c) => {
  try {
    const isValid = await validateAdminSession(c);
    
    if (isValid) {
      return c.json({ valid: true, admin: true });
    } else {
      return c.json({ valid: false }, 401);
    }
  } catch (error: any) {
    console.error('Villa admin verify error:', error);
    return c.json({ error: error.message }, 400);
  }
});

// Refresh admin session token
app.post('/make-server-f4a8a6e8/villa/admin/refresh', async (c) => {
  try {
    const auth = c.req.header("Authorization");
    if (!auth?.startsWith("Bearer ")) {
      return c.json({ error: "No token provided" }, 401);
    }

    const token = auth.slice("Bearer ".length).trim();
    if (!token) {
      return c.json({ error: "Invalid token" }, 401);
    }

    const key = `villa:admin:session:${token}`;
    const session = await kvTenant.get(c, key);
    
    if (!session) {
      return c.json({ error: "Session not found" }, 401);
    }

    // Check if expired
    const expMs = Number(session.expiresAtMs) || Date.parse(String(session.expiresAt || ""));
    if (!Number.isFinite(expMs) || expMs <= Date.now()) {
      await kvTenant.del(c, key);
      return c.json({ error: "Session expired" }, 401);
    }

    // Check if token is within refresh window (last 6 hours of 24-hour validity)
    const timeUntilExpiry = expMs - Date.now();
    const sixHoursMs = 6 * 60 * 60 * 1000;
    
    // Only refresh if within the last 6 hours of validity
    if (timeUntilExpiry < sixHoursMs) {
      // Extend expiration by another 24 hours
      const newExpiresAtMs = Date.now() + 24 * 60 * 60 * 1000;
      
      await kvTenant.set(c, key, {
        ...session,
        expiresAt: new Date(newExpiresAtMs).toISOString(),
        expiresAtMs: newExpiresAtMs,
        refreshedAt: new Date().toISOString(),
      });

      await auditAdmin(c, "admin_token_refreshed", { tokenPrefix: token.slice(0, 8) });
      
      return c.json({ 
        success: true, 
        token,
        expiresAt: new Date(newExpiresAtMs).toISOString(),
        expiresAtMs: newExpiresAtMs,
        refreshed: true
      });
    }

    // Token still valid but not in refresh window
    return c.json({ 
      success: true, 
      token,
      expiresAt: session.expiresAt,
      expiresAtMs: session.expiresAtMs,
      refreshed: false
    });
  } catch (err: any) {
    console.error("Admin token refresh error:", err);
    return c.json({ error: err?.message || "Refresh failed" }, 500);
  }
});

// ✅ Tenant-safe: Get blocked dates for a room (tenant-scoped keys + legacy fallback for default tenant)
app.get('/make-server-f4a8a6e8/villa/availability/:roomId', async (c) => {
  try {
    const roomId = c.req.param('roomId');
    if (!roomId) return c.json({ error: 'Room ID required' }, 400);

    // Tenant context (set by your tenant middleware)
    const tenantId = String(c.get('tenantId') || 'villa-prince');
    const isDefaultTenant = tenantId === 'villa-prince';

    // Query tenant-scoped keys: t:{tenantId}:villa:availability:{roomId}:*
    const tenantPrefix = `t:${tenantId}:villa:availability:${roomId}:`;
    const tenantLike = `${tenantPrefix}%`;

    const { data: tData, error: tErr } = await supabase
      .from('kv_store_f4a8a6e8')
      .select('key, value')
      .like('key', tenantLike);

    if (tErr) {
      console.error('Error fetching tenant availability:', tErr);
      return c.json({ error: tErr.message }, 500);
    }

    let rows = (tData || []) as Array<{ key: string; value: any }>;

    // ✅ Zero-downtime legacy fallback for default tenant only
    // If there are no tenant-scoped rows yet, also read old unscoped keys.
    if (isDefaultTenant && rows.length === 0) {
      const legacyLike = `villa:availability:${roomId}:%`;
      const { data: lData, error: lErr } = await supabase
        .from('kv_store_f4a8a6e8')
        .select('key, value')
        .like('key', legacyLike);

      if (lErr) {
        console.error('Error fetching legacy availability:', lErr);
        return c.json({ error: lErr.message }, 500);
      }

      rows = (lData || []) as Array<{ key: string; value: any }>;
    }

    // Return array of {key, ...value, blocked} objects
    const availability = rows.map((item) => ({
      key: item.key,
      ...(item.value || {}),
      blocked: !!(item.value?.blocked),
    }));

    return c.json({ availability });
  } catch (error: any) {
    console.error('Error fetching availability:', error);
    return c.json({ error: error.message }, 500);
  }
});

// ✅ NEW: Get availability dates for a specific room by wingId and roomNumber
app.get('/make-server-f4a8a6e8/villa/availability/room/:wingId/:roomNumber', async (c) => {
  try {
    const wingId = c.req.param('wingId');
    const roomNumber = parseInt(c.req.param('roomNumber'));
    
    if (!wingId || isNaN(roomNumber)) {
      return c.json({ error: 'Invalid wingId or roomNumber' }, 400);
    }

    // Get tenant context
    const tenantId = String(c.get('tenantId') || 'villa-prince');
    const isDefaultTenant = tenantId === 'villa-prince';
    
    // Build the roomId from wingId
    const roomId = wingId;
    
    // Query tenant-scoped keys for this specific room
    const tenantPrefix = `t:${tenantId}:villa:availability:${roomId}:`;
    const tenantLike = `${tenantPrefix}%`;

    const { data: tData, error: tErr } = await supabase
      .from('kv_store_f4a8a6e8')
      .select('key, value')
      .like('key', tenantLike);

    if (tErr) {
      console.error('Error fetching availability:', tErr);
      return c.json({ error: tErr.message }, 500);
    }

    let rows = (tData || []) as Array<{ key: string; value: any }>;

    // Legacy fallback for default tenant
    if (isDefaultTenant && rows.length === 0) {
      const legacyLike = `villa:availability:${roomId}:%`;
      const { data: lData } = await supabase
        .from('kv_store_f4a8a6e8')
        .select('key, value')
        .like('key', legacyLike);
      rows = (lData || []) as Array<{ key: string; value: any }>;
    }

    // Filter to only include this specific roomNumber and format for calendar
    const dates = rows
      .filter(item => {
        const value = item.value || {};
        return value.roomNumber === roomNumber && value.blocked;
      })
      .map(item => {
        // Extract date from key (format: t:{tenant}:villa:availability:{roomId}:{date}:{roomNumber})
        const parts = item.key.split(':');
        const dateStr = parts[parts.length - 2]; // Second to last part is the date
        return {
          date: dateStr,
          status: 'booked' as const
        };
      });

    return c.json({ dates });
  } catch (error: any) {
    console.error('Error fetching room availability:', error);
    return c.json({ error: error.message }, 500);
  }
});

// Block dates for a room (admin only) - now supports individual room numbers
app.post('/make-server-f4a8a6e8/villa/availability/:roomId/block', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;

  try {
    const roomId = c.req.param('roomId');
    const { date, roomNumber } = await c.req.json();
    
    // Block specific room on specific date
    await kvTenant.set(c, `villa:availability:${roomId}:${date}:${roomNumber}`, { 
      blocked: true, 
      blockedAt: new Date().toISOString(),
      roomNumber 
    });
    
    await auditAdmin(c, "availability_blocked", { roomId, date, roomNumber });
    
    return c.json({ success: true, message: `Blocked room ${roomNumber} on ${date}` });
  } catch (error: any) {
    console.error('Error blocking date:', error);
    return c.json({ error: error.message }, 500);
  }
});

// Unblock dates for a room (admin only) - now supports individual room numbers
app.post('/make-server-f4a8a6e8/villa/availability/:roomId/unblock', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;

  try {
    const roomId = c.req.param('roomId');
    const { date, roomNumber } = await c.req.json();
    
    // Unblock specific room on specific date
    await kvTenant.del(c, `villa:availability:${roomId}:${date}:${roomNumber}`);
    
    await auditAdmin(c, "availability_unblocked", { roomId, date, roomNumber });
    
    return c.json({ success: true, message: `Unblocked room ${roomNumber} on ${date}` });
  } catch (error: any) {
    console.error('Error unblocking date:', error);
    return c.json({ error: error.message }, 500);
  }
});

// Get reviews for a room
app.get('/make-server-f4a8a6e8/villa/reviews/:roomId', async (c) => {
  try {
    const roomId = c.req.param('roomId');
    const reviews = await kvTenant.getByPrefix(c, `villa:review:${roomId}:`);
    
    return c.json({ reviews: reviews || [] });
  } catch (error: any) {
    console.error('Error fetching reviews:', error);
    return c.json({ error: error.message }, 500);
  }
});

// Initialize Villa Prince demo reviews (call once)
app.post('/make-server-f4a8a6e8/villa/init-reviews', async (c) => {
  try {
    // Demo reviews for each wing
    const reviews = [
      // Nancy Wing Reviews
      {
        roomId: 'nancy',
        id: '1',
        guestName: 'Sarah Mitchell',
        location: 'Cape Town, South Africa',
        rating: 5,
        date: '2025-12-15',
        title: 'Perfect Family Stay',
        review: 'The Nancy Wing was absolutely perfect for our family of 5. The shared kitchen was well-equipped, and the kids loved having multiple TV rooms. Great value for money!',
        verified: true,
      },
      {
        roomId: 'nancy',
        id: '2',
        guestName: 'James Okonkwo',
        location: 'Lagos, Nigeria',
        rating: 5,
        date: '2025-11-28',
        title: 'Excellent for Long Stays',
        review: 'Stayed for 2 weeks on business. The kitchen access and lounge areas made it feel like home. Very comfortable and the hosts were wonderful.',
        verified: true,
      },
      {
        roomId: 'nancy',
        id: '3',
        guestName: 'Emma Thompson',
        location: 'London, UK',
        rating: 4,
        date: '2025-10-10',
        title: 'Great Budget Option',
        review: 'Clean, comfortable rooms with friendly staff. The shared spaces were nice for meeting other guests. Would definitely recommend for budget travelers.',
        verified: true,
      },
      
      // Nicole Wing Reviews
      {
        roomId: 'nicole',
        id: '1',
        guestName: 'Michael Chen',
        location: 'Singapore',
        rating: 5,
        date: '2026-01-05',
        title: 'Stunning Modern Design',
        review: 'The Nicole Wing exceeded our expectations! The balcony views were incredible, and the vibrant decor made our stay special. Highly recommended for couples.',
        verified: true,
      },
      {
        roomId: 'nicole',
        id: '2',
        guestName: 'Thandiwe Ncube',
        location: 'Bulawayo, Zimbabwe',
        rating: 5,
        date: '2025-12-20',
        title: 'Beautiful and Comfortable',
        review: 'Loved the bold colors and modern style! The balcony was perfect for morning coffee. Great location and very clean.',
        verified: true,
      },
      {
        roomId: 'nicole',
        id: '3',
        guestName: 'David Wilson',
        location: 'Melbourne, Australia',
        rating: 4,
        date: '2025-11-15',
        title: 'Stylish Stay',
        review: 'Really enjoyed the contemporary design. The two bathrooms were a great feature for our group. Would stay again.',
        verified: true,
      },
      
      // Natalie Wing Reviews
      {
        roomId: 'natalie',
        id: '1',
        guestName: 'Sophie Laurent',
        location: 'Paris, France',
        rating: 5,
        date: '2025-12-30',
        title: 'Romantic and Peaceful',
        review: 'Perfect for our honeymoon! The classic elegance and quiet setting created a romantic atmosphere. The wet room was a lovely touch.',
        verified: true,
      },
      {
        roomId: 'natalie',
        id: '2',
        guestName: 'Robert Makoni',
        location: 'Harare, Zimbabwe',
        rating: 5,
        date: '2025-11-22',
        title: 'Timeless Charm',
        review: 'The Natalie Wing has such character and warmth. Everything felt authentic and well-maintained. Excellent for couples.',
        verified: true,
      },
      
      // Noreen Wing Reviews
      {
        roomId: 'noreen',
        id: '1',
        guestName: 'Alexandra Rodriguez',
        location: 'Barcelona, Spain',
        rating: 5,
        date: '2026-01-08',
        title: 'Absolutely Stunning!',
        review: 'The Noreen Wing is a masterpiece! The bohemian decor, private lounge, and balcony made this the best accommodation we\'ve ever stayed in. Worth every penny.',
        verified: true,
      },
      {
        roomId: 'noreen',
        id: '2',
        guestName: 'Grace Mutasa',
        location: 'Mutare, Zimbabwe',
        rating: 5,
        date: '2025-12-18',
        title: 'Luxury at Its Best',
        review: 'Celebrated our anniversary here and it was perfect. The private lounge and balcony were amazing. The espresso machine was a nice touch!',
        verified: true,
      },
      {
        roomId: 'noreen',
        id: '3',
        guestName: 'William Anderson',
        location: 'New York, USA',
        rating: 5,
        date: '2025-11-05',
        title: 'Premium Experience',
        review: 'The artistic flair and attention to detail in the Noreen Wing is remarkable. Spacious, comfortable, and beautifully designed.',
        verified: true,
      },
    ];
    
    // Store each review
    for (const review of reviews) {
      await kvTenant.set(c, `villa:review:${review.roomId}:${review.id}`, review);
    }
    
    return c.json({ success: true, message: `Initialized ${reviews.length} reviews` });
  } catch (error: any) {
    console.error('Error initializing reviews:', error);
    return c.json({ error: error.message }, 500);
  }
});

// ==================== BOOKING ROUTES ====================

// Check availability for specific dates and room
// ✅ PHASE 3B: Now checks manual blocks + internal bookings + external iCal blocks
app.post('/make-server-f4a8a6e8/villa/availability/check', async (c) => {
  try {
    const { wingId, roomNumber, checkIn, checkOut } = await c.req.json();
    
    const roomId = `${wingId}-${roomNumber}`;
    
    // Get all dates in range
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    const dates = [];
    
    for (let d = new Date(start); d < end; d.setDate(d.getDate() + 1)) {
      dates.push(d.toISOString().split('T')[0]);
    }
    
    // ✅ 1) Check external iCal blocks (Booking.com, Airbnb, etc.)
    const checkInMs = new Date(checkIn).getTime();
    const checkOutMs = new Date(checkOut).getTime();
    const externalConflict = await icalSync.checkExternalConflict(c, roomId, checkInMs, checkOutMs);
    
    if (externalConflict) {
      const blockedDate = new Date(externalConflict.startMs).toISOString().split('T')[0];
      return c.json({ 
        available: false, 
        blockedDate,
        reason: `Booked on ${externalConflict.source}`,
      });
    }
    
    // ✅ 2) Check manual blocks and internal bookings
    for (const date of dates) {
      const blocked = await kvTenant.get(c, `villa:availability:${wingId}:${date}:${roomNumber}`);
      const bookings = await getByPrefixWithKeysTenant(c, `villa:booking:`);
      
      // Check if room is booked on this date
      const isBooked = bookings.some(b => {
        const booking = b.value;
        if (!booking || booking.status === 'cancelled') return false;
        if (booking.wingId !== wingId || booking.roomNumber !== roomNumber) return false;
        
        const bookingStart = new Date(booking.checkIn);
        const bookingEnd = new Date(booking.checkOut);
        const currentDate = new Date(date);
        
        return currentDate >= bookingStart && currentDate < bookingEnd;
      });
      
      if (blocked || isBooked) {
        return c.json({ available: false, blockedDate: date });
      }
    }
    
    return c.json({ available: true });
  } catch (error: any) {
    console.error('Error checking availability:', error);
    return c.json({ error: error.message }, 500);
  }
});

// ✅ GET version of availability check (accepts query params for RoomBookingCalendar)
app.get('/make-server-f4a8a6e8/villa/availability/check', async (c) => {
  try {
    const wingId = c.req.query('wingId');
    const roomNumber = parseInt(c.req.query('roomNumber') || '0');
    const startDate = c.req.query('startDate');
    const endDate = c.req.query('endDate');
    
    if (!wingId || !roomNumber || !startDate || !endDate) {
      return c.json({ error: 'Missing required parameters' }, 400);
    }
    
    const roomId = `${wingId}-${roomNumber}`;
    
    // Get all dates in range
    const start = new Date(startDate);
    const end = new Date(endDate);
    const availability: Record<string, boolean> = {};
    
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split('T')[0];
      
      // Check external iCal blocks
      const dayStart = new Date(dateStr).getTime();
      const dayEnd = dayStart + 86400000; // +24 hours
      const externalConflict = await icalSync.checkExternalConflict(c, roomId, dayStart, dayEnd);
      
      if (externalConflict) {
        availability[dateStr] = false;
        continue;
      }
      
      // Check manual blocks
      const blocked = await kvTenant.get(c, `villa:availability:${wingId}:${dateStr}:${roomNumber}`);
      if (blocked) {
        availability[dateStr] = false;
        continue;
      }
      
      // Check internal bookings
      const bookings = await getByPrefixWithKeysTenant(c, `villa:booking:`);
      const isBooked = bookings.some(b => {
        const booking = b.value;
        if (!booking || booking.status === 'cancelled') return false;
        if (booking.wingId !== wingId || booking.roomNumber !== roomNumber) return false;
        
        const bookingStart = new Date(booking.checkIn);
        const bookingEnd = new Date(booking.checkOut);
        const currentDate = new Date(dateStr);
        
        return currentDate >= bookingStart && currentDate < bookingEnd;
      });
      
      availability[dateStr] = !isBooked;
    }
    
    return c.json({ availability });
  } catch (error: any) {
    console.error('Error checking availability (GET):', error);
    return c.json({ error: error.message }, 500);
  }
});

// Create a new booking
app.post('/make-server-f4a8a6e8/villa/booking', async (c) => {
  try {
    const bookingData = await c.req.json();
    const bookingId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    // 🔒 LOCK pricing (line items + VAT rules) at booking time
    const locked = computeLockedLineItems(bookingData);

    // ✅ PRODUCTION-GRADE: Snapshot catalog prices (audit-proof, prevents version drift disputes)
    const catalogSnapshot: Record<string, number> = {};
    Object.keys(ADDON_CATALOG).forEach((key) => {
      catalogSnapshot[key] = ADDON_CATALOG[key].pricePerUnit;
    });

    const pricingSnapshot = {
      vatRate: VAT_RATE,
      vatMode: VAT_MODE,
      vatEnabled: VAT_ENABLED,
      catalogVersion: '2.0',
      catalog: catalogSnapshot, // ✅ Audit-safe: store actual prices, not just version
      snapshotDate: new Date().toISOString(),
      // ✅ THE IMPORTANT PART: snapshot unit prices
      lineItems: locked.lineItems,
      // Optional but useful for audits:
      totals: {
        subtotal: locked.subtotal,
        vat: locked.vat,
        preVatSubtotal: locked.preVatSubtotal,
        total: locked.total,
      },
    };
    
    const booking = {
      id: bookingId,
      ...bookingData,
      status: 'confirmed',
      // ✅ Force stored total to be the locked total (prevents disputes)
      totalAmount: locked.total,
      pricingSnapshot, // 🛡️ Audit-proof billing
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    // Save booking
    await kvTenant.set(c, `villa:booking:${bookingId}`, booking);
    
    // Also save with email index for guest lookup
    if (booking.guestEmail) {
      await kvTenant.set(c, `villa:booking:email:${booking.guestEmail}:${bookingId}`, { bookingId });
    }
    
    // Send confirmation emails (async, don't block response)
    emailService.sendBookingEmails({
      bookingId: booking.id,
      guestName: booking.guestName,
      guestEmail: booking.guestEmail,
      roomName: booking.roomName,
      checkIn: booking.checkIn,
      checkOut: booking.checkOut,
      guests: booking.guests,
      nights: booking.nights,
      totalAmount: booking.totalAmount,
      paymentStatus: booking.paymentStatus || 'pending',
      paymentMethod: booking.paymentMethod,
      specialRequests: booking.specialRequests,
      addOns: booking.addOns,
    }).then((result) => {
      console.log('📧 Booking emails sent:', result);
    }).catch((error) => {
      console.error('❌ Failed to send booking emails:', error);
    });
    
    // ✅ BIT 2: Send multi-channel booking confirmation (async, don't block response)
    const tid = (c.get("tenantId") as string) || "villa-prince";
    notificationTriggers.onBookingCreated(tid, {
      id: booking.id,
      guestEmail: booking.guestEmail,
      guestPhone: booking.guestPhone,
      guestName: booking.guestName,
      checkIn: booking.checkIn,
      checkOut: booking.checkOut,
      roomType: booking.roomName || 'Room',
      guests: booking.guests || 1,
      totalAmount: booking.totalAmount
    }).then((result) => {
      console.log('📲 Multi-channel booking confirmation sent:', result.success);
    }).catch((error) => {
      console.error('❌ Failed to send multi-channel confirmation:', error);
    });
    
    // ✅ AUDIT: Log booking creation
    await auditLogs.logBookingOperation(
      tid,
      {
        userId: booking.guestEmail,
        userEmail: booking.guestEmail,
        userName: booking.guestName,
        userRole: 'guest'
      },
      'create',
      booking.id,
      {
        bookingRef: booking.bookingRef,
        guestName: booking.guestName,
        checkIn: booking.checkIn,
        checkOut: booking.checkOut,
        totalAmount: booking.totalAmount
      }
    );
    
    return c.json({ success: true, booking });
  } catch (error: any) {
    console.error('Error creating booking:', error);
    return c.json({ error: error.message }, 500);
  }
});

// Get booking by ID
app.get('/make-server-f4a8a6e8/villa/booking/:id', async (c) => {
  try {
    const bookingId = c.req.param('id');
    const booking = await kvTenant.get(c, `villa:booking:${bookingId}`);
    
    if (!booking) {
      return c.json({ error: 'Booking not found' }, 404);
    }
    
    return c.json({ booking });
  } catch (error: any) {
    console.error('Error fetching booking:', error);
    return c.json({ error: error.message }, 500);
  }
});

// ============================================
// CONTACT FORM
// ============================================

// Submit contact form
app.post('/make-server-f4a8a6e8/villa/contact', async (c) => {
  try {
    const formData = await c.req.json();
    const { name, email, phone, subject, message } = formData;

    // Validate required fields
    if (!name || !email || !subject || !message) {
      return c.json({ 
        success: false, 
        message: 'Please fill in all required fields.' 
      }, 400);
    }

    // Save to KV store for admin to review
    const contactId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const contact = {
      id: contactId,
      name,
      email,
      phone: phone || '',
      subject,
      message,
      status: 'new',
      createdAt: new Date().toISOString(),
    };

    await kvTenant.set(c, `villa:contact:${contactId}`, contact);

    // Send email notification to admin
    emailService.sendContactFormNotification({
      contactId,
      name,
      email,
      phone: phone || 'Not provided',
      subject,
      message,
    }).then((result) => {
      console.log('📧 Contact form notification sent:', result);
    }).catch((error) => {
      console.error('❌ Failed to send contact notification:', error);
    });

    // Send confirmation email to guest
    emailService.sendContactConfirmation({
      guestName: name,
      guestEmail: email,
      subject,
    }).then((result) => {
      console.log('📧 Contact confirmation sent:', result);
    }).catch((error) => {
      console.error('❌ Failed to send contact confirmation:', error);
    });

    return c.json({ 
      success: true, 
      message: 'Thank you for contacting us! We will respond within 24 hours.' 
    });
  } catch (error: any) {
    console.error('Error submitting contact form:', error);
    return c.json({ 
      success: false, 
      message: 'An error occurred. Please try again or contact us directly.' 
    }, 500);
  }
});

// ============================================
// MESSAGING SYSTEM - Guest ↔ Hotel Communication
// ============================================

// ============================================
// MESSAGING TICKETING LAYER (BIT 1)
// ============================================

type TicketStatus = "open" | "pending" | "resolved";
type TicketPriority = "low" | "normal" | "high" | "urgent";

type TicketMeta = {
  bookingId: string;

  status: TicketStatus;
  priority: TicketPriority;
  category: string;          // e.g. "general" | "housekeeping" | "maintenance" | ...
  assignedTo: string | null; // e.g. staff id/email/name

  createdAtMs: number;
  updatedAtMs: number;

  lastMessageAtMs: number;
  lastGuestMessageAtMs: number | null;
  lastAdminMessageAtMs: number | null;

  // Optional: lightweight audit
  updatedBy?: {
    type: "admin" | "guest";
    email?: string;
    name?: string;
  };
};

function ticketKey(tenantId: string, bookingId: string) {
  return `t:${tenantId}:villa:ticket:booking:${bookingId}`;
}

async function getOrCreateTicketMeta(
  c: any,
  tenantId: string,
  bookingId: string
): Promise<TicketMeta> {
  const key = ticketKey(tenantId, bookingId);
  const existing = await kvTenant.get(c, key);
  if (existing) return existing as TicketMeta;

  const now = Date.now();
  const fresh: TicketMeta = {
    bookingId,
    status: "open",
    priority: "normal",
    category: "general",
    assignedTo: null,
    createdAtMs: now,
    updatedAtMs: now,
    lastMessageAtMs: now,
    lastGuestMessageAtMs: null,
    lastAdminMessageAtMs: null,
  };

  await kvTenant.set(c, key, fresh);
  return fresh;
}

async function saveTicketMeta(
  c: any,
  tenantId: string,
  bookingId: string,
  next: TicketMeta
) {
  await kvTenant.set(c, ticketKey(tenantId, bookingId), next);
}

// Only allow certain fields to be updated via API
function applyTicketPatch(
  current: TicketMeta,
  patch: Partial<Pick<TicketMeta, "status" | "priority" | "category" | "assignedTo">>,
  actor: { type: "admin" | "guest"; email?: string; name?: string }
): TicketMeta {
  const now = Date.now();

  const status = patch.status ?? current.status;
  const priority = patch.priority ?? current.priority;
  const category = (patch.category ?? current.category ?? "general").trim() || "general";
  const assignedTo =
    patch.assignedTo === undefined ? current.assignedTo : (patch.assignedTo?.trim() || null);

  // Basic validation (avoid junk)
  const allowedStatus: TicketStatus[] = ["open", "pending", "resolved"];
  const allowedPriority: TicketPriority[] = ["low", "normal", "high", "urgent"];

  const safeStatus = allowedStatus.includes(status as TicketStatus) ? (status as TicketStatus) : current.status;
  const safePriority = allowedPriority.includes(priority as TicketPriority) ? (priority as TicketPriority) : current.priority;

  return {
    ...current,
    status: safeStatus,
    priority: safePriority,
    category,
    assignedTo,
    updatedAtMs: now,
    updatedBy: actor,
  };
}

/**
 * Send a message (guest to hotel or hotel to guest)
 * POST /make-server-f4a8a6e8/villa/messages/send
 * Body: { bookingId, message, senderType: 'guest' | 'admin', ticket? }
 * 
 * Guest auth: Bearer token (guest session)
 * Admin auth: Bearer token (admin session)
 */
app.post('/make-server-f4a8a6e8/villa/messages/send', async (c) => {
  try {
    const tenantId = String(c.get('tenantId') || 'villa-prince');
    const body = await c.req.json();
    
    const bookingId = String(body?.bookingId || "").trim();
    const message = typeof body?.message === "string" ? body.message : "";
    const senderType = body?.senderType === "admin" ? "admin" : "guest";
    
    // NEW: optional ticket patch (admin only, validated after auth)
    let ticketPatch = body?.ticket && typeof body.ticket === "object" ? body.ticket : null;

    const isTicketOnlyUpdate = senderType === "admin" && ticketPatch && !message.trim();
    if (!bookingId) return c.json({ error: "Missing bookingId" }, 400);

    // If no message AND not a ticket-only update -> reject
    if (!message.trim() && !isTicketOnlyUpdate) {
      return c.json({ error: "Missing message" }, 400);
    }

    // Validate auth based on sender type
    const authHeader = c.req.header('Authorization');
    let senderName = 'Unknown';
    let senderEmail = '';

    if (senderType === 'guest') {
      // Guests cannot update ticket metadata - strip any patch attempt
      ticketPatch = null;
      
      // Verify guest session
      const token = authHeader?.replace('Bearer ', '');
      if (!token) {
        return c.json({ error: 'Unauthorized' }, 401);
      }

      const sessionKey = `t:${tenantId}:villa:guest-session:${token}`;
      const session = await kvTenant.get(c, sessionKey);
      
      if (!session || !session.email) {
        return c.json({ error: 'Invalid or expired session' }, 401);
      }

      // Verify this booking belongs to the guest
      const bookingKey = `t:${tenantId}:villa:booking:${bookingId}`;
      const booking = await kvTenant.get(c, bookingKey);
      
      if (!booking || booking.guestEmail !== session.email) {
        return c.json({ error: 'Unauthorized to message this booking' }, 403);
      }

      senderName = booking.guestName || session.email;
      senderEmail = session.email;
    } else if (senderType === 'admin') {
      // Verify admin session
      const token = authHeader?.replace('Bearer ', '');
      if (!token) {
        return c.json({ error: 'Unauthorized' }, 401);
      }

      const adminSessionKey = `t:${tenantId}:villa:admin-session:${token}`;
      const adminSession = await kvTenant.get(c, adminSessionKey);
      
      if (!adminSession) {
        return c.json({ error: 'Invalid admin session' }, 401);
      }

      senderName = 'Villa Prince Team';
      senderEmail = 'admin@villaprince.co.zw';
    } else {
      return c.json({ error: 'Invalid sender type' }, 400);
    }

    // Load or create ticket
    let ticket = await getOrCreateTicketMeta(c, tenantId, bookingId);

    // Apply admin patch if provided (admin only)
    if (senderType === "admin" && ticketPatch) {
      // Sanitize patch fields - only accept valid strings/null for allowed fields
      const safePatch: any = {};
      if (typeof ticketPatch.status === "string" && ["open", "pending", "resolved"].includes(ticketPatch.status)) {
        safePatch.status = ticketPatch.status;
      }
      if (typeof ticketPatch.priority === "string" && ["low", "normal", "high", "urgent"].includes(ticketPatch.priority)) {
        safePatch.priority = ticketPatch.priority;
      }
      if (typeof ticketPatch.category === "string") {
        safePatch.category = ticketPatch.category;
      }
      if (ticketPatch.assignedTo === null || typeof ticketPatch.assignedTo === "string") {
        safePatch.assignedTo = ticketPatch.assignedTo;
      }
      
      ticket = applyTicketPatch(
        ticket,
        safePatch,
        { type: "admin", email: senderEmail, name: senderName }
      );
    }

    // If we actually send a message, update ticket "last message" timestamps
    if (message.trim()) {
      const now = Date.now();
      ticket = {
        ...ticket,
        lastMessageAtMs: now,
        updatedAtMs: now,
        updatedBy: { type: senderType, email: senderEmail, name: senderName },
        lastGuestMessageAtMs: senderType === "guest" ? now : ticket.lastGuestMessageAtMs,
        lastAdminMessageAtMs: senderType === "admin" ? now : ticket.lastAdminMessageAtMs,
      };

      // OPTIONAL: auto-open when guest sends new message
      if (senderType === "guest" && ticket.status === "resolved") {
        ticket = { ...ticket, status: "open" as const };
      }
    }

    // Create message (only if message text provided)
    let messageId: string | null = null;
    let messageData: any = null;
    
    if (message.trim()) {
      messageId = `msg-${Date.now()}-${randId(8)}`;
      messageData = {
        id: messageId,
        bookingId,
        message: String(message).trim(),
        senderType,
        senderName,
        senderEmail,
        timestamp: new Date().toISOString(),
        read: false,
      };

      // Save message with multiple indexes for efficient querying
      const messageKey = `t:${tenantId}:villa:message:${messageId}`;
      const bookingMessageKey = `t:${tenantId}:villa:booking:${bookingId}:message:${messageId}`;
      
      await kvTenant.set(c, messageKey, messageData);
      await kvTenant.set(c, bookingMessageKey, { messageId });
    }

    // Update unread count and send emails (only if message sent)
    if (message.trim()) {
      if (senderType === 'guest') {
        // Increment admin unread count
        const unreadKey = `t:${tenantId}:villa:messages:admin-unread:${bookingId}`;
        const current = await kvTenant.get(c, unreadKey);
        await kvTenant.set(c, unreadKey, { count: (current?.count || 0) + 1 });

        // Send email to admin
        emailService.sendSimpleEmail(
          Deno.env.get('VILLA_ADMIN_EMAIL') || 'admin@villaprince.co.zw',
          `New message from ${senderName} - Booking ${bookingId}`,
          `
            <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #0E2F2B;">New Guest Message</h2>
              <p><strong>From:</strong> ${senderName} (${senderEmail})</p>
              <p><strong>Booking:</strong> ${bookingId}</p>
              <div style="background: #f5f5f5; padding: 16px; border-radius: 8px; margin: 16px 0;">
                <p style="margin: 0;">${message}</p>
              </div>
              <p style="color: #666; font-size: 14px;">Reply via your admin panel to continue the conversation.</p>
            </div>
          `
        ).catch(err => console.error('Failed to send message notification email:', err));
      } else {
        // Increment guest unread count
        const unreadKey = `t:${tenantId}:villa:messages:guest-unread:${bookingId}`;
        const current = await kvTenant.get(c, unreadKey);
        await kvTenant.set(c, unreadKey, { count: (current?.count || 0) + 1 });

        // Get booking to send email to guest
        const bookingKey = `t:${tenantId}:villa:booking:${bookingId}`;
        const booking = await kvTenant.get(c, bookingKey);
        
        if (booking?.guestEmail) {
          emailService.sendSimpleEmail(
            booking.guestEmail,
            'New message from Villa Prince',
            `
              <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #0E2F2B;">Message from Villa Prince</h2>
                <p><strong>Regarding:</strong> Your booking ${bookingId}</p>
                <div style="background: #f5f5f5; padding: 16px; border-radius: 8px; margin: 16px 0;">
                  <p style="margin: 0;">${message}</p>
                </div>
                <p style="color: #666; font-size: 14px;">You can reply by logging into your guest dashboard.</p>
              </div>
            `
          ).catch(err => console.error('Failed to send message notification email:', err));
        }
      }
      
      console.log(`✓ Message sent: ${messageId} from ${senderType}`);
    } else {
      console.log(`✓ Ticket updated: ${bookingId} by ${senderType}`);
    }

    // Persist final ticket state (after all timestamp/status updates)
    await saveTicketMeta(c, tenantId, bookingId, ticket);

    // ✅ AUDIT: Log ticket operation
    if (messageId) {
      // New message was sent
      await auditLogs.logAudit({
        tenantId,
        actor: {
          userId: senderEmail,
          userEmail: senderEmail,
          userName: senderName,
          userRole: senderType === 'admin' ? 'admin' : 'guest'
        },
        action: 'message.send',
        entity: {
          type: 'ticket',
          id: bookingId,
          name: `Ticket for booking ${bookingId}`
        },
        metadata: {
          messageId,
          messagePreview: message.slice(0, 100),
          ticketStatus: ticket.status,
          ticketPriority: ticket.priority
        },
        severity: 'info',
        success: true,
        context: {}
      });
    } else if (ticketPatch) {
      // Ticket metadata was updated (status/priority/etc)
      await auditLogs.logTicketOperation(
        tenantId,
        {
          userId: senderEmail,
          userEmail: senderEmail,
          userName: senderName,
          userRole: 'admin'
        },
        'update',
        bookingId,
        {
          ticketNumber: bookingId,
          subject: ticket.subject,
          priority: ticket.priority,
          status: ticket.status
        }
      );
    }

    return c.json({ 
      success: true, 
      messageId,
      ticket,
      message: messageData 
    });
  } catch (error: any) {
    console.error('Error sending message:', error);
    return c.json({ error: 'Failed to send message' }, 500);
  }
});

/**
 * Get messages for a booking
 * GET /make-server-f4a8a6e8/villa/messages/:bookingId
 * 
 * Guest auth: Bearer token (guest session)
 * Admin auth: Bearer token (admin session)
 */
app.get('/make-server-f4a8a6e8/villa/messages/:bookingId', async (c) => {
  try {
    const tenantId = String(c.get('tenantId') || 'villa-prince');
    const bookingId = c.req.param('bookingId');
    
    if (!bookingId) {
      return c.json({ error: 'Booking ID required' }, 400);
    }

    // Verify authorization
    const authHeader = c.req.header('Authorization');
    const token = authHeader?.replace('Bearer ', '');
    
    if (!token) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    // Check if guest or admin
    const guestSessionKey = `t:${tenantId}:villa:guest-session:${token}`;
    const guestSession = await kvTenant.get(c, guestSessionKey);
    
    const adminSessionKey = `t:${tenantId}:villa:admin-session:${token}`;
    const adminSession = await kvTenant.get(c, adminSessionKey);

    if (!guestSession && !adminSession) {
      return c.json({ error: 'Invalid session' }, 401);
    }

    // If guest, verify they own this booking
    if (guestSession) {
      const bookingKey = `t:${tenantId}:villa:booking:${bookingId}`;
      const booking = await kvTenant.get(c, bookingKey);
      
      if (!booking || booking.guestEmail !== guestSession.email) {
        return c.json({ error: 'Unauthorized' }, 403);
      }
    }

    // Fetch all messages for this booking
    const prefix = `t:${tenantId}:villa:booking:${bookingId}:message:`;
    const { data, error } = await supabase
      .from('kv_store_f4a8a6e8')
      .select('key, value')
      .like('key', `${prefix}%`);

    if (error) {
      console.error('Error fetching messages:', error);
      return c.json({ error: 'Failed to fetch messages' }, 500);
    }

    // Get full message data
    const messagePromises = (data || []).map(async (item: any) => {
      const messageId = item.value?.messageId;
      if (!messageId) return null;
      
      const messageKey = `t:${tenantId}:villa:message:${messageId}`;
      return await kvTenant.get(c, messageKey);
    });

    const messages = (await Promise.all(messagePromises))
      .filter(Boolean)
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

    // Mark as read based on user type
    const senderType = adminSession ? 'admin' : 'guest';
    const unreadKey = `t:${tenantId}:villa:messages:${senderType}-unread:${bookingId}`;
    await kvTenant.set(c, unreadKey, { count: 0 });

    // Get ticket metadata
    const ticket = await getOrCreateTicketMeta(c, tenantId, bookingId);

    return c.json({ 
      success: true,
      bookingId,
      ticket,
      messages 
    });
  } catch (error: any) {
    console.error('Error fetching messages:', error);
    return c.json({ error: 'Failed to fetch messages' }, 500);
  }
});

/**
 * Get unread message counts (admin only)
 * GET /make-server-f4a8a6e8/villa/messages/unread-counts
 */
app.get('/make-server-f4a8a6e8/villa/messages/unread-counts', async (c) => {
  try {
    const tenantId = String(c.get('tenantId') || 'villa-prince');
    
    // Verify admin session
    const authHeader = c.req.header('Authorization');
    const token = authHeader?.replace('Bearer ', '');
    
    if (!token) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const adminSessionKey = `t:${tenantId}:villa:admin-session:${token}`;
    const adminSession = await kvTenant.get(c, adminSessionKey);
    
    if (!adminSession) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    // Get all unread counts
    const prefix = `t:${tenantId}:villa:messages:admin-unread:`;
    const { data, error } = await supabase
      .from('kv_store_f4a8a6e8')
      .select('key, value')
      .like('key', `${prefix}%`);

    if (error) {
      console.error('Error fetching unread counts:', error);
      return c.json({ error: 'Failed to fetch unread counts' }, 500);
    }

    const unreadCounts: Record<string, number> = {};
    let totalUnread = 0;

    (data || []).forEach((item: any) => {
      const bookingId = item.key.replace(prefix, '');
      const count = item.value?.count || 0;
      if (count > 0) {
        unreadCounts[bookingId] = count;
        totalUnread += count;
      }
    });

    return c.json({ unreadCounts, totalUnread });
  } catch (error: any) {
    console.error('Error fetching unread counts:', error);
    return c.json({ error: 'Failed to fetch unread counts' }, 500);
  }
});

// ============================================
// GUEST AUTHENTICATION (OTP) - CONSOLIDATED
// ============================================

// Helper functions
function normalizeEmailHelper(email: string): string {
  return String(email || "").trim().toLowerCase();
}

function addHoursMsHelper(h: number) {
  return h * 60 * 60 * 1000;
}

function addMinutesMsHelper(m: number) {
  return m * 60 * 1000;
}

function generateOtp6Helper(): string {
  return String(Math.floor(100000 + Math.random() * 900000)).padStart(6, "0");
}

function generateTokenHelper(length = 40): string {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let out = "";
  for (let i = 0; i < length; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

function getBearerTokenHelper(c: any): string | null {
  const auth = c.req.header("Authorization") || c.req.header("authorization") || "";
  const m = auth.match(/^Bearer\s+(.+)$/i);
  return m ? m[1].trim() : null;
}

function parseISODateOnlyHelper(dateStr: string): Date | null {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const d = new Date(`${dateStr}T00:00:00`);
  if (isNaN(d.getTime())) return null;
  return d;
}

function canCancel48hHelper(checkIn: string): boolean {
  const d = parseISODateOnlyHelper(checkIn);
  if (!d) return false;
  const cutoff = new Date(d.getTime() - addHoursMsHelper(48));
  return new Date() <= cutoff;
}

function maskEmailHelper(email: string) {
  const [u, d] = email.split("@");
  if (!u || !d) return email;
  const head = u.slice(0, 2);
  return `${head}${"*".repeat(Math.max(0, u.length - 2))}@${d}`;
}

// ✅ OTP logging helpers (enhanced observability)
function logOtpEvent(kind: string, details: Record<string, any>) {
  // Never log OTP codes or full emails
  try {
    console.log(`[OTP] ${kind}`, JSON.stringify(details));
  } catch {
    console.log(`[OTP] ${kind}`);
  }
}

function safeMaskEmail(email: string) {
  try {
    return maskEmailHelper(email);
  } catch {
    return "masked";
  }
}

// ✅ IP-based throttle helpers (prevent mass email spam from single IP)
async function enforceOtpIpThrottleHelper(c: any) {
  const ip = getClientIpHelper(c);
  const now = nowMsHelper();

  // Tune these safely:
  const WINDOW_MS = 10 * 60 * 1000; // 10 minutes
  const MAX_REQ = 20;

  const ipKey = `villa:otp:ip:${ip}`;
  const record = await kvTenant.get(c, ipKey);

  const windowStartMs = Number(record?.windowStartMs || 0);
  const count = Number(record?.count || 0);

  // Start a new window if expired or missing
  if (!windowStartMs || now - windowStartMs >= WINDOW_MS) {
    await kvTenant.set(c, ipKey, { windowStartMs: now, count: 1 });
    return { ok: true as const };
  }

  // Still in same window
  if (count >= MAX_REQ) {
    const msLeft = WINDOW_MS - (now - windowStartMs);
    const retryAfterSec = Math.max(1, Math.ceil(msLeft / 1000));
    return {
      ok: false as const,
      status: 429,
      error: "Too many requests. Please wait before requesting a new code.",
      retryAfterSec,          // ✅ Standardized field (matches all other 429s)
      ipThrottleSec: retryAfterSec, // ✅ Optional convenience field
    };
  }

  await kvTenant.set(c, ipKey, { windowStartMs, count: count + 1 });
  return { ok: true as const };
}

// ✅ NEW: Request OTP (matches frontend path: /villa/guest/request-otp)
app.post('/make-server-f4a8a6e8/villa/guest/request-otp', async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const email = normalizeEmailHelper(body?.email);

    if (!email || !email.includes("@")) {
      return c.json({ error: "Valid email required." }, 400);
    }

    const now = nowMsHelper();
    const ip = getClientIpHelper(c);

    // Optional observability: flag unknown IP situations
    if (ip === "unknown") {
      logOtpEvent("UNKNOWN_IP", { email: safeMaskEmail(email) });
    }

    // ✅ IP throttle gate (20 / 10min)
    const ipGate = await enforceOtpIpThrottleHelper(c);
    if (!ipGate.ok) {
      const retryAfterSec = Number(ipGate.retryAfterSec || 60);
      try { c.header("Retry-After", String(retryAfterSec)); } catch {}
      logOtpEvent("IP_THROTTLE", { ip, email: safeMaskEmail(email) });
      return c.json(
        { 
          error: ipGate.error, 
          retryAfterSec, // ✅ Standardized field (all 429s)
          ipThrottleSec: retryAfterSec // ✅ Optional semantic field
        }, 
        429
      );
    }

    const otpKey = `villa:guest:otp:${email}`;
    const existingOtp = await kvTenant.get(c, otpKey);

    // ✅ Enforce lockout at request time (prevents spam while locked)
    // ✅ PRODUCTION-GRADE: Normalize to number (prevent type drift bugs)
    const lockedUntilMs = Number(existingOtp?.lockedUntil || 0);
    if (lockedUntilMs > now) {
      const lockoutSec = Math.ceil((lockedUntilMs - now) / 1000);
      const minutesLeft = Math.ceil(lockoutSec / 60);
      logOtpEvent("LOCKOUT_REQUEST_BLOCK", { ip, email: safeMaskEmail(email), minutesLeft });
      try { c.header("Retry-After", String(lockoutSec)); } catch {}
      return c.json(
        { 
          error: `Too many failed attempts. Try again in ${minutesLeft} minute${minutesLeft !== 1 ? "s" : ""}.`,
          retryAfterSec: lockoutSec, // ✅ Standardized field (all 429s)
          lockoutSec // ✅ Optional semantic field
        },
        429
      );
    }

    // ✅ 60s cooldown based on createdAtMs (stable)
    const createdAtMs = Number(existingOtp?.createdAtMs || 0);
    if (createdAtMs && now - createdAtMs < 60_000) {
      const cooldownSec = Math.max(1, Math.ceil((60_000 - (now - createdAtMs)) / 1000));
      try { c.header("Retry-After", String(cooldownSec)); } catch {}
      logOtpEvent("COOLDOWN_BLOCK", { ip, email: safeMaskEmail(email), secondsLeft: cooldownSec });
      return c.json(
        { 
          error: `Please wait before requesting a new code.`,
          retryAfterSec: cooldownSec, // ✅ Standardized field (all 429s)
          cooldownSec // ✅ Optional semantic field
        }, 
        429
      );
    }

    // ✅ RESEND SAME OTP if still valid (do not rotate)
    const expiresAtMs = Number(existingOtp?.expiresAt || 0);
    const isValidExisting = existingOtp?.code && expiresAtMs > now;

    const code = isValidExisting ? String(existingOtp.code) : generateOtp6Helper();
    // ✅ PRODUCTION-GRADE: Don't extend expiry on resend (only on new OTP generation)
    const expiresAt = isValidExisting ? expiresAtMs : now + addMinutesMsHelper(10);

    // ✅ CRITICAL: When resending, preserve attempts/lockedUntil (prevent brute-force reset)
    await kvTenant.set(c, otpKey, {
      code,
      expiresAt,
      attempts: isValidExisting ? Number(existingOtp?.attempts || 0) : 0, // ✅ Preserve on resend
      lockedUntil: isValidExisting ? existingOtp?.lockedUntil : null, // ✅ Preserve on resend
      createdAt: new Date().toISOString(),
      createdAtMs: now, // stable cooldown marker (always refresh for cooldown enforcement)
    });

    const subject = "Your Villa Prince verification code";
    const html = `
      <div style="font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial;">
        <div style="max-width:560px;margin:0 auto;padding:24px;border:1px solid #eee;border-radius:16px;">
          <h2 style="margin:0 0 12px;color:#0E2F2B;">Villa Prince</h2>
          <p style="margin:0 0 16px;color:#333;line-height:1.5;">
            Use the 6-digit code below to access your bookings. This code expires in <b>10 minutes</b>.
          </p>
          <div style="font-size:28px;letter-spacing:8px;font-weight:700;background:#FAF8F4;border:1px solid #eee;
                      padding:14px 16px;border-radius:12px;display:inline-block;color:#0E2F2B;">
            ${code}
          </div>
          <p style="margin:16px 0 0;color:#666;font-size:12px;line-height:1.5;">
            If you didn't request this code, you can safely ignore this email.
          </p>
        </div>
      </div>
    `;

    await emailService.sendSimpleEmail(email, subject, html);

    // 🔒 SECURITY: never log code
    logOtpEvent(isValidExisting ? "OTP_RESENT" : "OTP_SENT", { ip, email: safeMaskEmail(email) });

    return c.json({
      success: true,
      message: isValidExisting
        ? `We re-sent your existing code to ${safeMaskEmail(email)}`
        : `OTP sent to ${safeMaskEmail(email)}`,
    });
  } catch (err: any) {
    console.error("OTP request error:", err);
    return c.json({ error: err?.message || "Failed to send OTP." }, 500);
  }
});

// ✅ NEW: Verify OTP (matches frontend path: /villa/guest/verify-otp)
app.post('/make-server-f4a8a6e8/villa/guest/verify-otp', async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const email = normalizeEmailHelper(body?.email);
    const code = String(body?.code || "").trim();

    if (!email || !email.includes("@")) return c.json({ error: "Valid email required." }, 400);
    if (!/^\d{6}$/.test(code)) return c.json({ error: "6-digit code required." }, 400);

    const ip = getClientIpHelper(c);
    const otpKey = `villa:guest:otp:${email}`;
    const record = await kvTenant.get(c, otpKey);

    if (!record) return c.json({ error: "No OTP request found. Please request a new code." }, 400);
    
    // ✅ PRODUCTION-GRADE: Normalize to number (prevent type drift bugs)
    const expiresAtMs = Number(record.expiresAt || 0);
    if (!expiresAtMs || expiresAtMs <= nowMsHelper()) {
      await kvTenant.del(c, otpKey);
      return c.json({ error: "Code expired. Please request a new code." }, 400);
    }

    // ✅ CHECK FOR ACTIVE LOCKOUT (10-minute penalty after 5 failed attempts)
    const now = nowMsHelper();
    const lockedUntilMs = Number(record.lockedUntil || 0);
    if (lockedUntilMs > now) {
      const lockoutSec = Math.ceil((lockedUntilMs - now) / 1000);
      const minutesLeft = Math.ceil(lockoutSec / 60);
      logOtpEvent("LOCKOUT_VERIFY_BLOCK", { ip, email: safeMaskEmail(email), minutesLeft });
      try { c.header("Retry-After", String(lockoutSec)); } catch {}
      return c.json({ 
        error: `Too many failed attempts. Try again in ${minutesLeft} minute${minutesLeft !== 1 ? 's' : ''}.`,
        retryAfterSec: lockoutSec, // ✅ Standardized field (all 429s)
        lockoutSec // ✅ Optional semantic field
      }, 429);
    }

    const attempts = Number(record.attempts || 0);

    if (String(record.code) !== code) {
      const newAttempts = attempts + 1;
      
      // ✅ LOCK AFTER 5 FAILED ATTEMPTS (10-minute penalty)
      if (newAttempts >= 5) {
        const lockedUntil = now + 10 * 60 * 1000; // 10 minutes
        const lockoutSec = 600;
        await kvTenant.set(c, otpKey, { 
          ...record, 
          attempts: newAttempts, 
          lockedUntil 
        });
        logOtpEvent("LOCKOUT_TRIGGERED", { ip, email: safeMaskEmail(email) });
        try { c.header("Retry-After", String(lockoutSec)); } catch {}
        return c.json({ 
          error: "Too many failed attempts. Your account is locked for 10 minutes.",
          retryAfterSec: lockoutSec, // ✅ Standardized field (all 429s)
          lockoutSec // ✅ Optional semantic field
        }, 429);
      }

      await kvTenant.set(c, otpKey, { ...record, attempts: newAttempts });
      const remainingAttempts = 5 - newAttempts;
      logOtpEvent("OTP_INVALID", { ip, email: safeMaskEmail(email), attempts: newAttempts, remainingAttempts });
      return c.json({ 
        error: `Invalid code. ${remainingAttempts} attempt${remainingAttempts !== 1 ? 's' : ''} remaining.`,
        remainingAttempts // ✅ PRODUCTION-GRADE: Machine-readable field for premium UI
      }, 401);
    }

    // Success -> create 12h session token
    const token = generateTokenHelper(40);
    const expiresAt = nowMsHelper() + addHoursMsHelper(12);

    await kvTenant.set(c, `villa:guest:session:${token}`, {
      email,
      expiresAt,
      createdAt: new Date().toISOString(),
    });

    await kvTenant.del(c, otpKey);
    logOtpEvent("OTP_VERIFIED", { ip, email: safeMaskEmail(email) });

    return c.json({ success: true, token });
  } catch (err: any) {
    console.error("OTP verify error:", err);
    return c.json({ error: err?.message || "Failed to verify OTP." }, 500);
  }
});

// ✅ SECURE: Get bookings for authenticated guest (Bearer token required)
app.get('/make-server-f4a8a6e8/villa/bookings/guest', async (c) => {
  try {
    const token = getBearerTokenHelper(c);
    if (!token) return c.json({ error: "Missing Authorization token." }, 401);

    const session = await kvTenant.get(c, `villa:guest:session:${token}`);
    if (!session || typeof session.expiresAt !== "number" || session.expiresAt <= nowMsHelper()) {
      return c.json({ error: "Session expired. Please verify again." }, 401);
    }

    const email = normalizeEmailHelper(session.email);
    if (!email) return c.json({ error: "Invalid session." }, 401);

    const bookingRefs = await kvTenant.getByPrefix(c, `villa:booking:email:${email}:`);
    
    const bookings = [];
    for (const ref of bookingRefs || []) {
      // getByPrefix returns just values, so ref is {bookingId: "..."}
      const bookingId = ref?.bookingId;
      if (!bookingId) continue;
      const booking = await kvTenant.get(c, `villa:booking:${bookingId}`);
      if (booking) bookings.push(booking);
    }
    
    bookings.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    
    console.log(`✓ Guest bookings fetched: ${maskEmailHelper(email)} (${bookings.length} bookings)`);
    
    return c.json({ bookings });
  } catch (err: any) {
    console.error("Secure guest bookings error:", err);
    return c.json({ error: err?.message || "Failed to fetch bookings." }, 500);
  }
});

// Get all bookings (admin only)
app.get('/make-server-f4a8a6e8/villa/admin/bookings', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;

  try {
    const allBookings = await getByPrefixWithKeysTenant(c, 'villa:booking:');
    
    // Filter out email index entries
    const bookings = allBookings
      .filter(b => !b.key.includes(':email:'))
      .map(b => b.value)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    
    return c.json({ bookings });
  } catch (error: any) {
    console.error('Error fetching all bookings:', error);
    return c.json({ error: error.message }, 500);
  }
});

// ✅ Alias route for /villa/bookings/all (used by OperationsSummary)
app.get('/make-server-f4a8a6e8/villa/bookings/all', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;

  try {
    const allBookings = await getByPrefixWithKeysTenant(c, 'villa:booking:');
    
    // Filter out email index entries
    const bookings = allBookings
      .filter(b => !b.key.includes(':email:'))
      .map(b => b.value)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    
    return c.json({ bookings });
  } catch (error: any) {
    console.error('Error fetching all bookings:', error);
    return c.json({ error: error.message }, 500);
  }
});

// Update booking status (admin only)
app.put('/make-server-f4a8a6e8/villa/booking/:id', async (c) => {
  try {
    // Validate admin session
    if (!(await validateAdminSession(c))) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const bookingId = c.req.param('id');
    const updates = await c.req.json();
    
    const booking = await kvTenant.get(c, `villa:booking:${bookingId}`);
    
    if (!booking) {
      return c.json({ error: 'Booking not found' }, 404);
    }
    
    const updatedBooking = {
      ...booking,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    
    await kvTenant.set(c, `villa:booking:${bookingId}`, updatedBooking);
    
    return c.json({ success: true, booking: updatedBooking });
  } catch (error: any) {
    console.error('Error updating booking:', error);
    return c.json({ error: error.message }, 500);
  }
});

// ✅ SECURE: Cancel booking (Bearer token + 48h policy)
app.delete('/make-server-f4a8a6e8/villa/booking/:id', async (c) => {
  try {
    const bookingId = c.req.param('id');
    if (!bookingId) return c.json({ error: "Booking ID required." }, 400);

    const token = getBearerTokenHelper(c);
    if (!token) return c.json({ error: "Missing Authorization token." }, 401);

    const session = await kvTenant.get(c, `villa:guest:session:${token}`);
    if (!session || typeof session.expiresAt !== "number" || session.expiresAt <= nowMsHelper()) {
      return c.json({ error: "Session expired. Please verify again." }, 401);
    }

    const sessionEmail = normalizeEmailHelper(session.email);
    if (!sessionEmail) return c.json({ error: "Invalid session." }, 401);

    const bookingKey = `villa:booking:${bookingId}`;
    const booking = await kvTenant.get(c, bookingKey);

    if (!booking) return c.json({ error: "Booking not found." }, 404);

    const bookingEmail = normalizeEmailHelper(booking.guestEmail);
    if (bookingEmail !== sessionEmail) {
      return c.json({ error: "You can only cancel your own bookings." }, 403);
    }

    if (String(booking.status).toLowerCase() === "cancelled") {
      return c.json({ success: true, alreadyCancelled: true });
    }

    // ✅ 48-hour cancellation policy
    const checkIn = String(booking.checkIn || "");
    if (!canCancel48hHelper(checkIn)) {
      return c.json({
        error: "CANCELLATION_WINDOW_CLOSED",
        message: "Cancellations must be made at least 48 hours before check-in.",
        checkIn: booking.checkIn,
        roomName: booking.roomName,
        helpMessage: "Please contact Villa Prince via WhatsApp for assistance.",
      }, 409);
    }

    // Mark as cancelled
    const updated = {
      ...booking,
      status: "cancelled",
      cancelledAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await kvTenant.set(c, bookingKey, updated);

    console.log(`✓ Booking cancelled: ${bookingId} by ${maskEmailHelper(sessionEmail)}`);

    // ✅ Send cancellation emails (guest + admin) - non-blocking
    try {
      const emailResults = await emailService.sendCancellationEmails({
        bookingId: updated.bookingId,
        guestName: updated.guestName,
        guestEmail: updated.guestEmail,
        roomName: updated.roomName,
        checkIn: updated.checkIn,
        checkOut: updated.checkOut,
        guests: updated.guests,
        nights: updated.nights,
        totalAmount: updated.totalAmount,
        paymentStatus: updated.paymentStatus,
        paymentMethod: updated.paymentMethod,
        specialRequests: updated.specialRequests,
        addOns: updated.addOns,
      });

      if (emailResults.guestEmail.success) {
        console.log(`✓ Cancellation email sent to guest: ${maskEmailHelper(sessionEmail)}`);
      } else {
        console.error(`⚠️ Failed to send cancellation email to guest:`, emailResults.guestEmail.error);
      }

      if (emailResults.adminEmail.success) {
        console.log(`✓ Cancellation notification sent to admin`);
      } else {
        console.error(`⚠️ Failed to send cancellation notification to admin:`, emailResults.adminEmail.error);
      }
    } catch (emailError: any) {
      // Log but don't fail the cancellation
      console.error(`⚠️ Error sending cancellation emails:`, emailError);
    }

    // ✅ AUDIT: Log booking cancellation
    const tid = (c.get("tenantId") as string) || "villa-prince";
    await auditLogs.logBookingOperation(
      tid,
      {
        userId: sessionEmail,
        userEmail: sessionEmail,
        userName: updated.guestName,
        userRole: 'guest'
      },
      'cancel',
      bookingId,
      {
        bookingRef: updated.bookingRef,
        guestName: updated.guestName,
        checkIn: updated.checkIn,
        checkOut: updated.checkOut,
        totalAmount: updated.totalAmount
      },
      'Guest-initiated cancellation'
    );

    return c.json({ success: true });
  } catch (err: any) {
    console.error("Secure cancel error:", err);
    return c.json({ error: err?.message || "Failed to cancel booking." }, 500);
  }
});

// ==================== INVOICE HELPERS ====================

// Add-on pricing catalog (used by PDF invoice generator)
const ADDON_CATALOG: Record<string, { label: string; pricePerUnit: number }> = {
  "airport-transfer": { label: "Airport Transfers", pricePerUnit: 25 },
  "breakfast": { label: "Daily Breakfast", pricePerUnit: 12 },
  "laundry": { label: "Laundry Service", pricePerUnit: 8 },
  "wifi-upgrade": { label: "WiFi Upgrade", pricePerUnit: 6 },
  "spa": { label: "Spa Services", pricePerUnit: 30 },
};

// 🇿🇼 Zimbabwe Tax Configuration (VAT-INCLUSIVE)
const VAT_ENABLED = true;
const VAT_RATE = 0.15; // 15% Zimbabwe VAT
const VAT_MODE = 'inclusive'; // Prices shown to guests already include VAT

// 💰 Floating-point money rounding (prevents $0.01 drift)
const round2 = (n: number) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

function moneyNumber(n: number) {
  return round2(n);
}

/**
 * 🔒 COMPUTE LOCKED LINE ITEMS AT BOOKING TIME
 * ✅ Premium, audit-proof line-item snapshot with unit labels
 * Produces: "2 trips × $25.00", "3 days × $12.00", "1 session × $30.00"
 */
function computeLockedLineItems(bookingData: any) {
  // Unit labels + (optional) pluralization control
  const ADDON_UNITS: Record<string, { unitSingular: string; unitPlural: string }> = {
    "airport-transfer": { unitSingular: "trip", unitPlural: "trips" },
    "breakfast": { unitSingular: "day", unitPlural: "days" },
    "laundry": { unitSingular: "load", unitPlural: "loads" },
    "wifi-upgrade": { unitSingular: "day", unitPlural: "days" },
    "spa": { unitSingular: "session", unitPlural: "sessions" },
  };

  const nights = Number(bookingData.nights || 0);
  const basePrice = Number(bookingData.basePrice || 0);
  const baseSubtotal = round2(basePrice * nights);

  const addOns = bookingData.addOns || {};

  // ✅ addon line items (snapshotted with unitLabel + displayLabel)
  const addOnLines = Object.keys(addOns)
    .filter((k) => Number(addOns[k]) > 0 && ADDON_CATALOG[k])
    .map((k) => {
      const qty = Number(addOns[k]);
      const meta = ADDON_CATALOG[k];
      const unitPrice = Number(meta.pricePerUnit);
      const total = round2(qty * unitPrice);

      const unitMeta = ADDON_UNITS[k];
      const unitLabel =
        unitMeta ? (qty === 1 ? unitMeta.unitSingular : unitMeta.unitPlural) : "unit";

      // ✅ Human-friendly label for invoices
      // e.g. "Airport Transfers: 2 trips"
      const displayLabel = `${meta.label}: ${qty} ${unitLabel}`;

      return {
        type: "addon",
        key: k,
        label: meta.label,          // "Airport Transfers"
        displayLabel,               // "Airport Transfers: 2 trips"
        qty,
        unitLabel,                  // "trips"
        unitPrice,                  // 25
        total,                      // 50
      };
    });

  const addOnsTotal = round2(addOnLines.reduce((s, l) => s + l.total, 0));
  const subtotal = round2(baseSubtotal + addOnsTotal);

  // VAT / totals (kept identical to your system)
  let vat = 0;
  let preVatSubtotal = subtotal;
  let total = subtotal;

  if (VAT_ENABLED && VAT_MODE === "inclusive") {
    vat = round2(subtotal - subtotal / (1 + VAT_RATE));
    preVatSubtotal = round2(subtotal - vat);
    total = subtotal;
  } else if (VAT_ENABLED) {
    vat = round2(subtotal * VAT_RATE);
    total = round2(subtotal + vat);
  }

  // ✅ Final invoice snapshot lineItems
  // Room line includes nights to show "3 nights × $150.00"
  const roomUnitLabel = nights === 1 ? "night" : "nights";
  const lineItems = [
    {
      type: "room",
      label: `${bookingData.roomName || "Accommodation"}`,
      displayLabel: `${bookingData.roomName || "Accommodation"}: ${nights} ${roomUnitLabel}`,
      qty: nights,
      unitLabel: roomUnitLabel,
      unitPrice: basePrice,
      total: baseSubtotal,
    },
    ...addOnLines,
  ];

  return {
    nights,
    basePrice,
    baseSubtotal,
    addOnLines,
    addOnsTotal,
    subtotal,
    vat,
    preVatSubtotal,
    total,
    lineItems,
  };
}

function computeInvoice(booking: any) {
  const snap = booking?.pricingSnapshot;
  const vatEnabled = snap?.vatEnabled ?? VAT_ENABLED;
  const vatMode = snap?.vatMode ?? VAT_MODE;
  const vatRate = Number(snap?.vatRate ?? VAT_RATE);

  // ✅ Use locked line items if available (dispute-proof)
  const snapItems = Array.isArray(snap?.lineItems) ? snap.lineItems : null;

  let baseSubtotal = 0;
  let addOnLines: any[] = [];

  if (snapItems) {
    // Use snapshot unit prices (catalog changes cannot affect this booking)
    const roomLine = snapItems.find((l: any) => l.type === 'room');
    baseSubtotal = round2(Number(roomLine?.total ?? 0));

    addOnLines = snapItems
      .filter((l: any) => l.type === 'addon')
      .map((l: any) => ({
        key: l.key,
        label: l.label,
        qty: Number(l.qty),
        unitPrice: Number(l.unitPrice),
        total: round2(Number(l.total)),
      }));
  } else {
    // Fallback for old bookings without snapshots
    const nights = Number(booking.nights || 0);
    const basePrice = Number(booking.basePrice || 0);
    baseSubtotal = round2(basePrice * nights);

    const addOns = booking.addOns || {}
;
    // ✅ PRODUCTION-GRADE: Use snapshot catalog if available (version drift protection)
    const snapshotCatalog = snap?.catalog || ADDON_CATALOG;
    
    addOnLines = Object.keys(addOns)
      .filter((k) => Number(addOns[k]) > 0 && (snapshotCatalog[k] || ADDON_CATALOG[k]))
      .map((k) => {
        const qty = Number(addOns[k]);
        // Prefer snapshot price, fallback to current catalog
        const catalogEntry = snapshotCatalog[k] || ADDON_CATALOG[k];
        const unitPrice = typeof catalogEntry === 'number' 
          ? catalogEntry 
          : Number(catalogEntry.pricePerUnit);
        const label = ADDON_CATALOG[k]?.label || k;
        return { key: k, label, qty, unitPrice, total: round2(qty * unitPrice) };
      });
  }

  const addOnsTotal = round2(addOnLines.reduce((s, l) => s + l.total, 0));
  const subtotal = round2(baseSubtotal + addOnsTotal);

  let vat = 0;
  let preVatSubtotal = subtotal;
  let total = subtotal;

  if (vatEnabled && vatMode === 'inclusive') {
    vat = round2(subtotal - subtotal / (1 + vatRate));
    preVatSubtotal = round2(subtotal - vat);
    total = subtotal;
  } else if (vatEnabled) {
    vat = round2(subtotal * vatRate);
    total = round2(subtotal + vat);
  }

  // ✅ Final safety: prefer stored totalAmount if present
  const storedTotal = typeof booking.totalAmount === 'number' ? round2(booking.totalAmount) : undefined;
  if (storedTotal !== undefined) total = storedTotal;

  // ✅ Extract room line for PDF display (with displayLabel support)
  let roomLine = null;
  let nights = 0;
  let basePrice = 0;
  
  if (snapItems) {
    roomLine = snapItems.find((l: any) => l.type === 'room');
    nights = Number(roomLine?.qty || 0);
    basePrice = Number(roomLine?.unitPrice || 0);
  } else {
    nights = Number(booking.nights || 0);
    basePrice = Number(booking.basePrice || 0);
  }

  return {
    nights,
    basePrice,
    baseSubtotal,
    roomLine, // ✅ NEW: includes displayLabel for PDF
    addOnLines,
    addOnsTotal,
    subtotal,
    preVatSubtotal,
    vat,
    vatRate,
    vatEnabled,
    vatMode,
    total,
    pricingSnapshot: snap, // Include snapshot in invoice for transparency
  };
}

function money(n: number) {
  return `$${Number(n || 0).toFixed(2)}`;
}

// ==================== END INVOICE HELPERS ====================

// ==================== VILLA PRINCE PDF INVOICE ====================

/**
 * Generate premium PDF invoice for Villa Prince bookings
 * Security: Admin token OR guest session with email ownership
 */
app.get('/make-server-f4a8a6e8/villa/invoice/:bookingId.pdf', async (c) => {
  try {
    const bookingId = c.req.param('bookingId');
    if (!bookingId) return c.json({ error: 'Booking ID required' }, 400);

    let authorized = false;
    let sessionEmail = '';

    // 1) Admin session (ensure it returns boolean, not Response)
    try {
      const adminValid = await validateAdminSession(c);
      if (adminValid === true) {
        authorized = true;
      }
    } catch (err) {
      // Admin validation failed, try guest session
    }

    // 2) Guest session (if admin didn't authorize)
    if (!authorized) {
      const token = getBearerTokenHelper(c);
      if (token) {
        const session = await kvTenant.get(c, `villa:guest:session:${token}`);
        // ✅ FIX: Handle expiresAt as string or number
        const expiresAt = Number(session?.expiresAt || 0);

        if (session && expiresAt > nowMsHelper()) {
          sessionEmail = normalizeEmailHelper(session.email);
          authorized = !!sessionEmail; // ✅ CRITICAL: Set authorized to true
        }
      }
    }

    if (!authorized) {
      return c.json({ error: 'Unauthorized. Admin or guest session required.' }, 401);
    }

    // Fetch booking
    const booking = await kvTenant.get(c, `villa:booking:${bookingId}`);
    if (!booking) {
      return c.json({ error: 'Booking not found' }, 404);
    }

    // If guest session, verify ownership
    if (sessionEmail) {
      const bookingEmail = normalizeEmailHelper(booking.guestEmail);
      if (bookingEmail !== sessionEmail) {
        return c.json({ error: 'You can only download your own invoices.' }, 403);
      }
    }

    console.log(`📄 Generating PDF invoice for booking: ${bookingId}`);

    // Generate PDF
    const pdfBytes = await generateInvoicePDF(booking, computeInvoice, money);
    // ✅ PRODUCTION-GRADE: Always use booking.id (not booking.bookingId) for consistency
    const bookingIdShort = String(booking.id || bookingId).slice(0, 8).toUpperCase();

    console.log(`✓ PDF invoice generated successfully: ${bookingIdShort}`);

    // ✅ Return PDF with inline disposition for better mobile preview + cache control
    return c.body(pdfBytes, 200, {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="VillaPrince-Invoice-${bookingIdShort}.pdf"`,
      'Content-Length': String(pdfBytes.length),
      'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
      'Pragma': 'no-cache',
      'Expires': '0',
    });
  } catch (err: any) {
    console.error('PDF invoice generation error:', err);
    return c.json({ error: err?.message || 'Failed to generate invoice' }, 500);
  }
});

// ==================== END VILLA PRINCE PDF INVOICE ====================

// ==================== PRICING CATALOG (SINGLE SOURCE OF TRUTH) ====================
/**
 * Public endpoint - Returns canonical pricing catalog
 * Prevents drift between frontend/PDF/invoices
 */
app.get('/make-server-f4a8a6e8/villa/pricing', async (c) => {
  return c.json({
    currency: 'USD',
    vat: { 
      enabled: VAT_ENABLED, 
      rate: VAT_RATE, 
      mode: VAT_MODE 
    },
    addons: ADDON_CATALOG,
  });
});
// ==================== END PRICING CATALOG ====================

// ==================== KILL INSECURE LEGACY ROUTES ====================
/**
 * 🚨 SECURITY: Permanently disable insecure legacy endpoints
 * Return 410 Gone to prevent accidental use and security regressions
 */
app.get('/make-server-f4a8a6e8/villa/bookings/guest/:email', async (c) => {
  return c.json(
    { 
      error: 'This endpoint has been permanently removed for security reasons.',
      message: 'Email-based authentication is insecure. Use OTP-based authentication instead.',
      migration: 'Use POST /villa/guest/request-otp-secure and POST /villa/guest/verify-otp-secure'
    },
    410
  );
});

app.post('/make-server-f4a8a6e8/villa/guest/auth/request-otp', async (c) => {
  return c.json({ 
    error: 'This endpoint has been permanently removed.',
    migration: 'Use POST /make-server-f4a8a6e8/villa/guest/request-otp-secure' 
  }, 410);
});

app.post('/make-server-f4a8a6e8/villa/guest/auth/verify-otp', async (c) => {
  return c.json({ 
    error: 'This endpoint has been permanently removed.',
    migration: 'Use POST /make-server-f4a8a6e8/villa/guest/verify-otp-secure' 
  }, 410);
});
// ==================== END LEGACY ROUTE PROTECTION ====================

// Get recent bookings for social proof notifications (public endpoint)
app.get('/make-server-f4a8a6e8/villa/recent-bookings', async (c) => {
  try {
    console.log('📊 Fetching recent bookings for social proof...');
    
    const allBookings = await getByPrefixWithKeysTenant(c, 'villa:booking:');
    console.log(`Found ${allBookings.length} total booking entries`);
    
    // Filter out email index entries and get confirmed bookings
    const recentBookings = allBookings
      .filter(b => {
        // Skip email index entries
        if (b.key.includes(':email:')) return false;
        // Ensure we have a valid booking object
        if (!b.value || typeof b.value !== 'object') return false;
        return true;
      })
      .map(b => b.value)
      .filter(b => b && b.status === 'confirmed')
      .sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return dateB - dateA;
      })
      .slice(0, 10)
      .map(b => ({
        guestName: b.guestName?.split(' ')[0] || 'A guest', // First name only
        location: b.guestCountry || 'somewhere',
        roomName: b.roomName || 'Room',
        createdAt: b.createdAt || new Date().toISOString(),
      }));
    
    console.log(`✓ Returning ${recentBookings.length} recent bookings`);
    return c.json({ bookings: recentBookings });
  } catch (error: any) {
    console.error('❌ Error fetching recent bookings:', error);
    // Return empty array instead of error to prevent frontend crashes
    return c.json({ bookings: [] });
  }
});

// ==================== PAYNOW PAYMENT ROUTES ====================

// Initiate Paynow payment
app.post('/make-server-f4a8a6e8/villa/payment/initiate', async (c) => {
  try {
    const { bookingId, method, phone } = await c.req.json();
    
    // Get booking details
    const booking = await kvTenant.get(c, `villa:booking:${bookingId}`);
    
    if (!booking) {
      return c.json({ error: 'Booking not found' }, 404);
    }
    
    // Get Paynow credentials from environment
    const integrationId = Deno.env.get('PAYNOW_INTEGRATION_ID');
    const integrationKey = Deno.env.get('PAYNOW_INTEGRATION_KEY');
    
    if (!integrationId || !integrationKey) {
      console.error('Paynow credentials not configured');
      return c.json({ 
        error: 'Payment system not configured. Please contact Villa Prince to set up Paynow payments.',
        errorType: 'configuration'
      }, 500);
    }
    
    // Build return and result URLs
    const baseUrl = Deno.env.get('SUPABASE_URL')?.replace('/supabase', '') || '';
    const returnUrl = `${baseUrl}/#/booking-confirmation/${bookingId}`;
    const resultUrl = `${baseUrl}/functions/v1/make-server-f4a8a6e8/villa/payment/callback`;
    
    // Format phone number for mobile money
    const formattedPhone = phone ? paynow.formatZimbabwePhone(phone) : undefined;
    
    // Initiate payment
    const paymentResponse = await paynow.initiatePaynowPayment(
      {
        integrationId,
        integrationKey,
        returnUrl,
        resultUrl,
      },
      {
        reference: bookingId,
        amount: booking.totalAmount,
        email: booking.guestEmail,
        phone: formattedPhone,
        additionalInfo: `Villa Prince - ${booking.roomName} - ${booking.guestName}`,
      },
      method
    );
    
    if (paymentResponse.success) {
      // Store payment initiation
      await kvTenant.set(c, `villa:payment:${bookingId}`, {
        bookingId,
        method,
        amount: booking.totalAmount,
        status: 'initiated',
        pollUrl: paymentResponse.pollUrl,
        redirectUrl: paymentResponse.redirectUrl,
        initiatedAt: new Date().toISOString(),
      });
      
      // Update booking with payment info
      await kvTenant.set(c, `villa:booking:${bookingId}`, {
        ...booking,
        paymentStatus: 'pending',
        paymentMethod: method,
        updatedAt: new Date().toISOString(),
      });
      
      return c.json({
        success: true,
        redirectUrl: paymentResponse.redirectUrl,
        pollUrl: paymentResponse.pollUrl,
        instructions: paymentResponse.instructions,
      });
    } else {
      return c.json({
        success: false,
        error: paymentResponse.error || 'Payment initiation failed',
      }, 400);
    }
  } catch (error: any) {
    console.error('Payment initiation error:', error);
    return c.json({ error: error.message || 'Payment initiation failed' }, 500);
  }
});

// Check payment status
app.get('/make-server-f4a8a6e8/villa/payment/status/:bookingId', async (c) => {
  try {
    const bookingId = c.req.param('bookingId');
    
    // Get payment record
    const payment = await kvTenant.get(c, `villa:payment:${bookingId}`);
    
    if (!payment || !payment.pollUrl) {
      return c.json({ error: 'Payment not found' }, 404);
    }
    
    // Check status with Paynow
    const statusResponse = await paynow.checkPaymentStatus(payment.pollUrl);
    
    if (statusResponse.success) {
      // Update payment status
      const updatedPayment = {
        ...payment,
        status: statusResponse.paid ? 'paid' : statusResponse.status?.toLowerCase() || 'pending',
        lastChecked: new Date().toISOString(),
      };
      await kvTenant.set(c, `villa:payment:${bookingId}`, updatedPayment);
      
      // If paid, update booking and send payment receipt
      if (statusResponse.paid) {
        const booking = await kvTenant.get(c, `villa:booking:${bookingId}`);
        if (booking && booking.paymentStatus !== 'paid') {
          await kvTenant.set(c, `villa:booking:${bookingId}`, {
            ...booking,
            paymentStatus: 'paid',
            status: 'confirmed',
            paidAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
          
          // Send payment receipt emails (async)
          emailService.sendPaymentEmails({
            bookingId: booking.id,
            guestName: booking.guestName,
            guestEmail: booking.guestEmail,
            roomName: booking.roomName,
            checkIn: booking.checkIn,
            checkOut: booking.checkOut,
            guests: booking.guests,
            nights: booking.nights,
            totalAmount: booking.totalAmount,
            paymentStatus: 'paid',
            paymentMethod: booking.paymentMethod,
            specialRequests: booking.specialRequests,
            addOns: booking.addOns,
          }).then((result) => {
            console.log('📧 Payment receipt emails sent:', result);
          }).catch((error) => {
            console.error('❌ Failed to send payment emails:', error);
          });
        }
      }
      
      return c.json({
        success: true,
        paid: statusResponse.paid,
        status: statusResponse.status,
      });
    } else {
      return c.json({
        success: false,
        error: statusResponse.error,
      }, 500);
    }
  } catch (error: any) {
    console.error('Payment status check error:', error);
    return c.json({ error: error.message }, 500);
  }
});

// Paynow callback webhook
app.post('/make-server-f4a8a6e8/villa/payment/callback', async (c) => {
  try {
    const data = await c.req.json();
    
    console.log('Paynow callback received:', data);
    
    const integrationKey = Deno.env.get('PAYNOW_INTEGRATION_KEY');
    
    if (!integrationKey) {
      console.error('Paynow integration key not configured');
      return c.text('Error: Configuration missing', 500);
    }
    
    // Verify callback authenticity
    const isValid = paynow.verifyPaynowCallback(data, integrationKey);
    
    if (!isValid) {
      console.error('Invalid Paynow callback - hash mismatch');
      return c.text('Invalid callback', 400);
    }
    
    const reference = data.reference; // This is our bookingId
    const status = data.status?.toLowerCase();
    
    // Update payment record
    const payment = await kvTenant.get(c, `villa:payment:${reference}`);
    if (payment) {
      await kvTenant.set(c, `villa:payment:${reference}`, {
        ...payment,
        status: status,
        paynowReference: data.paynowreference,
        callbackReceivedAt: new Date().toISOString(),
      });
    }
    
    // Update booking if payment was successful
    if (status === 'paid') {
      const booking = await kvTenant.get(c, `villa:booking:${reference}`);
      if (booking) {
        await kvTenant.set(c, `villa:booking:${reference}`, {
          ...booking,
          paymentStatus: 'paid',
          status: 'confirmed',
          paidAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        
        console.log(`✓ Payment confirmed for booking ${reference}`);
        
        // Send payment receipt emails (async)
        emailService.sendPaymentEmails({
          bookingId: booking.id,
          guestName: booking.guestName,
          guestEmail: booking.guestEmail,
          roomName: booking.roomName,
          checkIn: booking.checkIn,
          checkOut: booking.checkOut,
          guests: booking.guests,
          nights: booking.nights,
          totalAmount: booking.totalAmount,
          paymentStatus: 'paid',
          paymentMethod: booking.paymentMethod,
          specialRequests: booking.specialRequests,
          addOns: booking.addOns,
        }).then((result) => {
          console.log('📧 Payment emails sent via webhook:', result);
        }).catch((error) => {
          console.error('❌ Failed to send payment emails via webhook:', error);
        });
        
        // ✅ BIT 2: Send multi-channel payment receipt (async)
        const tid = (c.get("tenantId") as string) || "villa-prince";
        notificationTriggers.onPaymentReceived(tid, {
          bookingId: booking.id,
          guestEmail: booking.guestEmail,
          guestPhone: booking.guestPhone,
          guestName: booking.guestName,
          amount: booking.totalAmount,
          paymentMethod: booking.paymentMethod || 'Paynow',
          transactionId: data.paynowreference || reference
        }).then((result) => {
          console.log('📲 Multi-channel payment receipt sent:', result.success);
        }).catch((error) => {
          console.error('❌ Failed to send multi-channel payment receipt:', error);
        });
      }
    }
    
    return c.text('OK', 200);
  } catch (error: any) {
    console.error('Paynow callback error:', error);
    return c.text('Error processing callback', 500);
  }
});

// ==================== PROFILE ROUTES ====================

// Get profile
app.get('/make-server-f4a8a6e8/profile', async (c) => {
  const user = await getUserFromToken(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const profile = await kv.get(`profile:${user.id}`);
  return c.json({ profile: profile || {} });
});

// Update profile
app.put('/make-server-f4a8a6e8/profile', async (c) => {
  const user = await getUserFromToken(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const updates = await c.req.json();
  const profile = await kv.get(`profile:${user.id}`) || {};
  
  const updatedProfile = { ...profile, ...updates, updated_at: new Date().toISOString() };
  await kv.set(`profile:${user.id}`, updatedProfile);

  return c.json({ success: true });
});

// ==================== SERVICES ROUTES ====================

// Get services for authenticated user
app.get('/make-server-f4a8a6e8/services', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    
    if (error || !user?.id) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const services = await kv.getByPrefix(`service:${user.id}:`);
    return c.json({ services });
  } catch (error) {
    console.error('Error fetching services:', error);
    return c.json({ error: 'Failed to fetch services' }, 500);
  }
});

// Renew service
app.post('/make-server-f4a8a6e8/services/:id/renew', async (c) => {
  const user = await getUserFromToken(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const serviceId = c.req.param('id');
  const service = await kv.get(`service:${user.id}:${serviceId}`);
  
  if (!service) {
    return c.json({ error: 'Service not found' }, 404);
  }

  // Create renewal invoice
  const invoiceNumber = `INV-${Date.now()}`;
  const invoiceId = `${Date.now()}`;
  
  await kv.set(`invoice:${user.id}:${invoiceId}`, {
    id: invoiceId,
    invoice_number: invoiceNumber,
    user_id: user.id,
    status: 'unpaid',
    total: service.price,
    subtotal: service.price,
    tax: 0,
    due_date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
    created_at: new Date().toISOString(),
    items: [{
      description: `${service.service_name} Renewal`,
      quantity: 1,
      unit_price: service.price,
      total: service.price,
    }],
  });

  return c.json({ success: true, invoiceId });
});

// Reset demo data endpoint
app.post('/make-server-f4a8a6e8/reset-demo-data', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    
    if (error || !user?.id) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    // Delete existing services
    const existingServices = await kv.getByPrefix(`service:${user.id}:`);
    for (const service of existingServices) {
      await kv.del(`service:${user.id}:${service.id}`);
    }

    // Recreate services with new data
    const services = [
      {
        id: '1',
        service_name: 'Web Hosting - Pro Plan',
        description: 'Professional web hosting with 50GB storage',
        status: 'active',
        renewal_date: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString(),
        price: 24.99,
        domains: ['acmecorp.com', 'www.acmecorp.com'],
        features: ['50GB SSD Storage', '99.9% Uptime SLA', 'Free SSL Certificate', '24/7 Support'],
        is_ongoing: false,
      },
      {
        id: '2',
        service_name: 'Email Hosting',
        description: '10 Professional email accounts',
        status: 'active',
        renewal_date: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
        price: 7.99,
        features: ['10 Email Accounts', '25GB Storage per Account', 'Spam Protection'],
        is_ongoing: false,
      },
      {
        id: '3',
        service_name: 'Google Ads Management',
        description: 'Professional Google Ads campaign management',
        status: 'active',
        renewal_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        price: 399.00,
        features: ['Campaign Setup & Optimization', 'Weekly Performance Reports', 'Keyword Research', 'A/B Testing'],
        is_ongoing: true,
        metrics: {
          budget_spent: 2150,
          budget_total: 2800,
          impressions: 45230,
          clicks: 1254,
          conversions: 87,
          last_updated: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        },
        activity: [
          {
            id: 'act1',
            type: 'success',
            message: 'Campaign performance improved by 23% this week',
            timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: 'act2',
            type: 'info',
            message: 'New ad variations launched for summer promotion',
            timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: 'act3',
            type: 'warning',
            message: 'Budget utilization at 81% - consider adjusting daily spend',
            timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
          },
        ],
        action_items: [
          'Review and approve new ad copy for Q1 campaign',
          'Update conversion tracking pixel on checkout page',
        ],
      },
      {
        id: '4',
        service_name: 'SEO Monthly Package',
        description: 'Ongoing SEO optimization and content strategy',
        status: 'active',
        renewal_date: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString(),
        price: 249.00,
        features: ['Keyword Tracking', 'Content Optimization', 'Backlink Analysis', 'Monthly Reports'],
        is_ongoing: true,
        metrics: {
          impressions: 128450,
          clicks: 3421,
          conversions: 156,
          last_updated: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
        },
        activity: [
          {
            id: 'seo1',
            type: 'success',
            message: 'Your site moved up to position #3 for "premium widgets"',
            timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: 'seo2',
            type: 'info',
            message: '4 new high-quality backlinks acquired this month',
            timestamp: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
          },
        ],
        action_items: [
          'Approve new blog post titles for content calendar',
        ],
      },
      {
        id: '5',
        service_name: 'Professional Email Signatures',
        description: 'Custom HTML email signatures for your team',
        status: 'active',
        renewal_date: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
        price: 119.00,
        features: ['10 Custom Signatures', 'Mobile Responsive', 'Social Media Links', 'Brand Compliant Design'],
        is_ongoing: false,
        activity: [
          {
            id: 'email1',
            type: 'success',
            message: 'Email signatures delivered and installed for all team members',
            timestamp: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: 'email2',
            type: 'info',
            message: 'Updated signatures with new office phone number',
            timestamp: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(),
          },
        ],
      },
      {
        id: '6',
        service_name: 'Business Card Design & Printing',
        description: 'Premium business cards - 500 units',
        status: 'active',
        renewal_date: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString(),
        price: 159.00,
        features: ['Custom Design', 'Premium Cardstock', '500 Cards', 'Multiple Employee Variations'],
        is_ongoing: false,
        activity: [
          {
            id: 'bc1',
            type: 'success',
            message: 'Business cards shipped - tracking #TW789456123',
            timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: 'bc2',
            type: 'info',
            message: 'Final design approved by client',
            timestamp: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
          },
        ],
      },
      {
        id: '7',
        service_name: 'Social Media Management',
        description: 'Complete social media management across platforms',
        status: 'active',
        renewal_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        price: 479.00,
        features: ['Content Creation', 'Daily Posting', 'Community Management', 'Analytics Reports'],
        is_ongoing: true,
        metrics: {
          impressions: 89340,
          clicks: 2156,
          conversions: 124,
          last_updated: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
        },
        activity: [
          {
            id: 'sm1',
            type: 'success',
            message: 'Instagram reel reached 15.2K views - best performing content this month',
            timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: 'sm2',
            type: 'info',
            message: 'Scheduled 18 posts for next week across all platforms',
            timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: 'sm3',
            type: 'alert',
            message: 'Content calendar approval needed for February campaign',
            timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
          },
        ],
        action_items: [
          'Approve February social media content calendar',
          'Provide product photos for upcoming Instagram campaign',
        ],
      },
      {
        id: '8',
        service_name: 'Brand Identity Package',
        description: 'Complete brand identity including logo, colors, and guidelines',
        status: 'active',
        renewal_date: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
        price: 1199.00,
        features: ['Logo Design', 'Color Palette', 'Typography Guide', 'Brand Guidelines Document'],
        is_ongoing: false,
        activity: [
          {
            id: 'brand1',
            type: 'success',
            message: 'Brand guidelines document delivered in PDF format',
            timestamp: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: 'brand2',
            type: 'info',
            message: 'Logo files delivered in all formats (SVG, PNG, AI)',
            timestamp: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString(),
          },
        ],
      },
      {
        id: '9',
        service_name: 'Website Maintenance Plan',
        description: 'Monthly website updates, security, and optimization',
        status: 'active',
        renewal_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        price: 119.00,
        features: ['Weekly Security Updates', 'Daily Backups', 'Performance Monitoring', 'Content Updates'],
        is_ongoing: true,
        activity: [
          {
            id: 'maint1',
            type: 'success',
            message: 'WordPress core and plugins updated to latest versions',
            timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: 'maint2',
            type: 'info',
            message: 'Site speed improved by 18% after optimization',
            timestamp: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: 'maint3',
            type: 'success',
            message: 'Automated daily backups running successfully',
            timestamp: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
          },
        ],
      },
      {
        id: '10',
        service_name: 'Content Writing Service',
        description: '4 blog posts per month with SEO optimization',
        status: 'active',
        renewal_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        price: 319.00,
        features: ['4 Blog Posts Monthly', 'SEO Keyword Research', 'Meta Descriptions', 'Image Sourcing'],
        is_ongoing: true,
        activity: [
          {
            id: 'content1',
            type: 'success',
            message: 'Published: "10 Tips for Modern Web Design in 2025"',
            timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: 'content2',
            type: 'info',
            message: 'Draft ready for review: "E-commerce Best Practices"',
            timestamp: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(),
          },
        ],
        action_items: [
          'Review draft article: "E-commerce Best Practices for Small Business"',
        ],
      },
    ];

    for (const service of services) {
      await kv.set(`service:${user.id}:${service.id}`, service);
    }

    return c.json({ success: true, message: 'Demo data reset successfully' });
  } catch (error) {
    console.error('Error resetting demo data:', error);
    return c.json({ error: 'Failed to reset demo data' }, 500);
  }
});

// ==================== TICKETS ROUTES ====================

// Get tickets for current user
app.get('/make-server-f4a8a6e8/tickets', async (c) => {
  const user = await getUserFromToken(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const tickets = await kv.getByPrefix(`ticket:${user.id}:`);
  return c.json({ tickets: tickets.map(t => t.value) });
});

// Get ticket detail
app.get('/make-server-f4a8a6e8/tickets/:id', async (c) => {
  const user = await getUserFromToken(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const ticketId = c.req.param('id');
  const ticket = await kv.get(`ticket:${user.id}:${ticketId}`);
  
  if (!ticket) {
    return c.json({ error: 'Ticket not found' }, 404);
  }

  // Get replies
  const replies = await kv.getByPrefix(`ticket_reply:${ticketId}:`);
  ticket.replies = replies.map(r => r.value).sort((a, b) => 
    new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );

  return c.json({ ticket });
});

// Create ticket
app.post('/make-server-f4a8a6e8/tickets', async (c) => {
  const user = await getUserFromToken(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const { subject, message, priority, category } = await c.req.json();
  const ticketId = `${Date.now()}`;
  const ticketNumber = `TKT-${Date.now().toString().slice(-6)}`;

  const profile = await kv.get(`profile:${user.id}`) || {};

  const ticket = {
    id: ticketId,
    ticket_number: ticketNumber,
    user_id: user.id,
    subject,
    message,
    status: 'open',
    priority,
    category,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    unread_replies: 0,
  };

  await kv.set(`ticket:${user.id}:${ticketId}`, ticket);

  // Log activity
  await kv.set(`activity:${Date.now()}`, {
    id: `${Date.now()}`,
    type: 'ticket_created',
    description: `New ticket #${ticketNumber}: ${subject}`,
    created_at: new Date().toISOString(),
  });

  return c.json({ success: true, ticketId });
});

// Reply to ticket
app.post('/make-server-f4a8a6e8/tickets/:id/reply', async (c) => {
  const user = await getUserFromToken(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const ticketId = c.req.param('id');
  const { message } = await c.req.json();
  const profile = await kv.get(`profile:${user.id}`) || {};
  const role = await getUserRole(user.id);

  const replyId = `${Date.now()}`;
  const reply = {
    id: replyId,
    ticket_id: ticketId,
    message,
    author_name: profile.contact_name || user.email,
    author_role: role,
    created_at: new Date().toISOString(),
  };

  await kv.set(`ticket_reply:${ticketId}:${replyId}`, reply);

  // Update ticket
  const ticket = await kv.get(`ticket:${user.id}:${ticketId}`);
  if (ticket) {
    ticket.updated_at = new Date().toISOString();
    if (role === 'client') {
      ticket.status = 'waiting-client';
    }
    await kv.set(`ticket:${user.id}:${ticketId}`, ticket);
  }

  return c.json({ success: true });
});

// ==================== INVOICES ROUTES ====================

// Get invoices for current user
app.get('/make-server-f4a8a6e8/invoices', async (c) => {
  const user = await getUserFromToken(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const invoices = await kv.getByPrefix(`invoice:${user.id}:`);
  return c.json({ invoices: invoices.map(i => i.value) });
});

// Pay invoice (create Stripe checkout)
app.post('/make-server-f4a8a6e8/invoices/:id/pay', async (c) => {
  const user = await getUserFromToken(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const invoiceId = c.req.param('id');
  // In a real app, create Stripe checkout session here
  // For now, just return a placeholder URL
  return c.json({ paymentUrl: '#payment-placeholder' });
});

// Download invoice PDF
app.get('/make-server-f4a8a6e8/invoices/:id/pdf', async (c) => {
  const user = await getUserFromToken(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  // In a real app, generate PDF here
  return c.json({ error: 'PDF generation not implemented' }, 501);
});

// ==================== PRODUCTS ROUTES ====================

// Get products
app.get('/make-server-f4a8a6e8/products', async (c) => {
  const products = await kv.getByPrefix('product:');
  return c.json({ products: products.map(p => p.value).filter(p => p.is_active) });
});

// Purchase product
app.post('/make-server-f4a8a6e8/products/:id/purchase', async (c) => {
  const user = await getUserFromToken(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const productId = c.req.param('id');
  const product = await kv.get(`product:${productId}`);
  
  if (!product) {
    return c.json({ error: 'Product not found' }, 404);
  }

  // Create invoice for product
  const invoiceNumber = `INV-${Date.now()}`;
  const invoiceId = `${Date.now()}`;
  
  await kv.set(`invoice:${user.id}:${invoiceId}`, {
    id: invoiceId,
    invoice_number: invoiceNumber,
    user_id: user.id,
    status: 'unpaid',
    total: product.price,
    subtotal: product.price,
    tax: 0,
    due_date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
    created_at: new Date().toISOString(),
    items: [{
      description: product.name,
      quantity: 1,
      unit_price: product.price,
      total: product.price,
    }],
  });

  return c.json({ success: true, invoiceId });
});

// ==================== NOTIFICATIONS ROUTES ====================

// Get notifications
app.get('/make-server-f4a8a6e8/notifications', async (c) => {
  const user = await getUserFromToken(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const notifications = await kv.getByPrefix(`notification:${user.id}:`);
  return c.json({ notifications: notifications.map(n => n.value) });
});

// ==================== ADMIN ROUTES ====================

// Get admin stats
app.get('/make-server-f4a8a6e8/admin/stats', async (c) => {
  const user = await getUserFromToken(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const role = await getUserRole(user.id);
  if (role !== 'admin' && role !== 'staff') {
    return c.json({ error: 'Forbidden' }, 403);
  }

  const allProfiles = await kv.getByPrefix('profile:');
  const allTickets = await kv.getByPrefix('ticket:');
  const allInvoices = await kv.getByPrefix('invoice:');
  const allServices = await kv.getByPrefix('service:');

  const openTickets = allTickets.filter(t => 
    t.value.status === 'open' || t.value.status === 'in-progress'
  );
  const overdueInvoices = allInvoices.filter(i => 
    i.value.status === 'overdue'
  );
  const upcomingRenewals = allServices.filter(s => {
    const renewalDate = new Date(s.value.renewal_date);
    const daysUntil = (renewalDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
    return daysUntil <= 30 && daysUntil > 0;
  });

  return c.json({
    stats: {
      total_clients: allProfiles.filter(p => p.value.role === 'client').length,
      open_tickets: openTickets.length,
      overdue_invoices: overdueInvoices.length,
      upcoming_renewals: upcomingRenewals.length,
    },
  });
});

// Get admin activities
app.get('/make-server-f4a8a6e8/admin/activities', async (c) => {
  const user = await getUserFromToken(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const role = await getUserRole(user.id);
  if (role !== 'admin' && role !== 'staff') {
    return c.json({ error: 'Forbidden' }, 403);
  }

  const activities = await kv.getByPrefix('activity:');
  const sorted = activities
    .map(a => a.value)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  return c.json({ activities: sorted });
});

// Get all clients (admin)
app.get('/make-server-f4a8a6e8/admin/clients', async (c) => {
  const user = await getUserFromToken(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const role = await getUserRole(user.id);
  if (role !== 'admin' && role !== 'staff') {
    return c.json({ error: 'Forbidden' }, 403);
  }

  const profiles = await kv.getByPrefix('profile:');
  const clients = profiles
    .filter(p => p.value.role === 'client')
    .map(p => {
      return {
        id: p.value.user_id,
        company_name: p.value.company_name || 'N/A',
        contact_name: p.value.contact_name || 'N/A',
        email: p.value.email,
        phone: p.value.phone || '',
        active_services: 0,
        total_spent: 0,
        created_at: p.value.created_at,
      };
    });

  return c.json({ clients });
});

// Get all tickets (admin)
app.get('/make-server-f4a8a6e8/admin/tickets', async (c) => {
  const user = await getUserFromToken(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const role = await getUserRole(user.id);
  if (role !== 'admin' && role !== 'staff') {
    return c.json({ error: 'Forbidden' }, 403);
  }

  const allTickets = await kv.getByPrefix('ticket:');
  const tickets = await Promise.all(
    allTickets.map(async (t) => {
      const profile = await kv.get(`profile:${t.value.user_id}`) || {};
      return {
        ...t.value,
        client_name: profile.company_name || profile.contact_name || 'Unknown',
        client_email: profile.email || '',
      };
    })
  );

  return c.json({ tickets });
});

// Get all invoices (admin)
app.get('/make-server-f4a8a6e8/admin/invoices', async (c) => {
  const user = await getUserFromToken(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const role = await getUserRole(user.id);
  if (role !== 'admin' && role !== 'staff') {
    return c.json({ error: 'Forbidden' }, 403);
  }

  const allInvoices = await kv.getByPrefix('invoice:');
  const invoices = await Promise.all(
    allInvoices.map(async (i) => {
      const profile = await kv.get(`profile:${i.value.user_id}`) || {};
      return {
        ...i.value,
        client_name: profile.company_name || profile.contact_name || 'Unknown',
        client_email: profile.email || '',
      };
    })
  );

  return c.json({ invoices });
});

// Mark invoice as paid (admin)
app.post('/make-server-f4a8a6e8/admin/invoices/:id/mark-paid', async (c) => {
  const user = await getUserFromToken(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const role = await getUserRole(user.id);
  if (role !== 'admin') {
    return c.json({ error: 'Forbidden' }, 403);
  }

  const invoiceId = c.req.param('id');
  const allInvoices = await kv.getByPrefix('invoice:');
  const invoiceEntry = allInvoices.find(i => i.value.id === invoiceId);
  
  if (!invoiceEntry) {
    return c.json({ error: 'Invoice not found' }, 404);
  }

  const invoice = invoiceEntry.value;
  invoice.status = 'paid';
  invoice.paid_date = new Date().toISOString();
  
  await kv.set(invoiceEntry.key, invoice);

  return c.json({ success: true });
});

// Resend invoice (admin)
app.post('/make-server-f4a8a6e8/admin/invoices/:id/resend', async (c) => {
  const user = await getUserFromToken(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const role = await getUserRole(user.id);
  if (role !== 'admin' && role !== 'staff') {
    return c.json({ error: 'Forbidden' }, 403);
  }

  // In a real app, send email here
  return c.json({ success: true });
});

// Create invoice (admin)
app.post('/make-server-f4a8a6e8/admin/invoices/create', async (c) => {
  const user = await getUserFromToken(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const role = await getUserRole(user.id);
  if (role !== 'admin') {
    return c.json({ error: 'Forbidden - Admin only' }, 403);
  }

  const { clientEmail, total, dueDate, description } = await c.req.json();

  // Find client by email
  const allUsers = await kv.getByPrefix('user:');
  const clientUser = allUsers.find((entry: any) => entry.value?.email === clientEmail);

  if (!clientUser) {
    return c.json({ error: 'Client not found with that email' }, 404);
  }

  const clientId = clientUser.value.id;
  const invoiceId = `${Date.now()}`;
  const invoiceNumber = `INV-${Date.now()}`;

  const invoice = {
    id: invoiceId,
    invoice_number: invoiceNumber,
    client_id: clientId,
    status: 'unpaid',
    total,
    subtotal: total * 0.8,
    tax: total * 0.2,
    due_date: dueDate,
    created_at: new Date().toISOString(),
    items: [
      {
        description,
        quantity: 1,
        unit_price: total,
        total: total,
      },
    ],
  };

  await kv.set(`invoice:${invoiceId}`, invoice);

  // Log activity
  const activityId = `${Date.now()}-activity`;
  await kv.set(`activity:${activityId}`, {
    id: activityId,
    type: 'invoice_created',
    description: `Invoice ${invoiceNumber} created for ${clientEmail} - £${total}`,
    created_at: new Date().toISOString(),
  });

  return c.json({ success: true, invoice });
});

// Create client (admin)
app.post('/make-server-f4a8a6e8/admin/clients/create', async (c) => {
  const user = await getUserFromToken(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const role = await getUserRole(user.id);
  if (role !== 'admin') {
    return c.json({ error: 'Forbidden - Admin only' }, 403);
  }

  const { companyName, contactName, email, phone, password } = await c.req.json();

  // Check if email already exists
  const allUsers = await kv.getByPrefix('user:');
  const existingUser = allUsers.find((entry: any) => entry.value?.email === email);

  if (existingUser) {
    return c.json({ error: 'Email already exists' }, 400);
  }

  // Create user in Supabase Auth
  try {
    const { data: clientData, error: clientError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Auto-confirm since we haven't configured email server
      user_metadata: {
        company_name: companyName,
        contact_name: contactName,
        phone: phone || '',
      },
    });

    if (clientError) {
      console.error('Error creating client user:', clientError);
      return c.json({ error: `Failed to create user: ${clientError.message}` }, 500);
    }

    const clientId = clientData.user.id;

    // Store user data in KV
    await kv.set(`user:${clientId}`, {
      id: clientId,
      email,
      company_name: companyName,
      contact_name: contactName,
      phone: phone || '',
      role: 'client',
      created_at: new Date().toISOString(),
    });

    // Log activity
    const activityId = `${Date.now()}-activity`;
    await kv.set(`activity:${activityId}`, {
      id: activityId,
      type: 'client_created',
      description: `New client added: ${companyName} (${email})`,
      created_at: new Date().toISOString(),
    });

    return c.json({ success: true, clientId });
  } catch (error) {
    console.error('Error creating client:', error);
    return c.json({ error: 'Failed to create client' }, 500);
  }
});

// Get all products (admin)
app.get('/make-server-f4a8a6e8/admin/products', async (c) => {
  const user = await getUserFromToken(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const role = await getUserRole(user.id);
  if (role !== 'admin' && role !== 'staff') {
    return c.json({ error: 'Forbidden' }, 403);
  }

  const products = await kv.getByPrefix('product:');
  return c.json({ products: products.map(p => p.value) });
});

// Update product (admin)
app.patch('/make-server-f4a8a6e8/admin/products/:id', async (c) => {
  const user = await getUserFromToken(c.req.header('Authorization'));
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const role = await getUserRole(user.id);
  if (role !== 'admin') {
    return c.json({ error: 'Forbidden' }, 403);
  }

  const productId = c.req.param('id');
  const updates = await c.req.json();
  const product = await kv.get(`product:${productId}`);
  
  if (!product) {
    return c.json({ error: 'Product not found' }, 404);
  }

  const updatedProduct = { ...product, ...updates };
  await kv.set(`product:${productId}`, updatedProduct);

  return c.json({ success: true });
});

// ==================== MULTI-TENANT GUEST AUTH + INVOICES ====================

// ✅ Deno Web Crypto helpers (no Node.js crypto)
const GUEST_SESSION_HOURS = 12;
const OTP_TTL_MINUTES = 10;
const OTP_RESEND_COOLDOWN_SECONDS = 45;
const OTP_MAX_ATTEMPTS = 6;

function normalizeEmail(email: string) {
  return (email || "").trim().toLowerCase();
}

function nowMs() {
  return Date.now();
}

function minutesFromNow(min: number) {
  return nowMs() + min * 60 * 1000;
}

function hoursFromNow(hours: number) {
  return nowMs() + hours * 60 * 60 * 1000;
}

function rand6Digit() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

async function sha256(input: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
}

function randomToken(): string {
  const array = new Uint8Array(24);
  crypto.getRandomValues(array);
  return Array.from(array, b => b.toString(16).padStart(2, "0")).join("");
}

function tenantFromReq(c: any): string {
  // 1) URL param /tenant/:tenantId/...
  const tParam = c.req.param?.("tenantId");
  if (tParam) return String(tParam).trim().toLowerCase();

  // 2) Query ?t=villa-prince
  const t = (c.req.query?.("t") || "").trim().toLowerCase();
  return t || "villa-prince";
}

async function requireGuestSession(c: any) {
  const auth = c.req.header("authorization") || "";
  const token = auth.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : "";
  if (!token) return { ok: false, status: 401, message: "Missing token" };

  const tenantId = tenantFromReq(c);
  const session = await kv.get(`tenant:${tenantId}:guestSession:${token}`);
  if (!session) return { ok: false, status: 401, message: "Invalid session" };

  const expired = session.expiresAt && nowMs() > new Date(session.expiresAt).getTime();
  if (expired) return { ok: false, status: 401, message: "Session expired" };

  return { ok: true, token, session };
}

// ---------- OTP: request ----------
app.post("/make-server-f4a8a6e8/tenant/:tenantId/guest/request-otp", async (c) => {
  try {
    const tenantId = tenantFromReq(c);
    const { email } = await c.req.json();
    const emailLower = normalizeEmail(email);

    if (!emailLower || !emailLower.includes("@")) {
      return c.json({ error: "Valid email required" }, 400);
    }

    // Optional: only allow OTP if email has bookings
    const refs = await kv.getByPrefix(`tenant:${tenantId}:bookingEmail:${emailLower}:`);
    if (!refs || refs.length === 0) {
      // Don't leak whether the email exists. Return success anyway.
      return c.json({ success: true, message: "If bookings exist, an OTP was sent." });
    }

    const key = `tenant:${tenantId}:otp:${emailLower}`;
    const existing = await kv.get(key);

    if (existing?.lastSentAt) {
      const last = new Date(existing.lastSentAt).getTime();
      const secondsSince = Math.floor((nowMs() - last) / 1000);
      if (secondsSince < OTP_RESEND_COOLDOWN_SECONDS) {
        return c.json({
          success: true,
          cooldown: OTP_RESEND_COOLDOWN_SECONDS - secondsSince,
          message: "OTP recently sent. Please wait.",
        });
      }
    }

    const code = rand6Digit();
    const codeHash = await sha256(`${tenantId}:${emailLower}:${code}`);

    await kv.set(key, {
      codeHash,
      attempts: 0,
      expiresAt: new Date(minutesFromNow(OTP_TTL_MINUTES)).toISOString(),
      lastSentAt: new Date().toISOString(),
    });

    // Send email via existing email service
    const brandName = tenantId === "villa-prince" ? "Villa Prince" : tenantId;
    await emailService.sendSimpleEmail(
      emailLower,
      `Your ${brandName} booking access code`,
      `
        <div style="font-family: ui-sans-serif, system-ui; line-height:1.5; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #0E2F2B 0%, #1a4a43 100%); padding: 32px; text-align: center; border-radius: 16px 16px 0 0;">
            <h1 style="margin:0; color: #fff; font-size: 28px; font-weight: 600;">${brandName}</h1>
          </div>
          <div style="background: #fff; padding: 40px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 16px 16px;">
            <h2 style="margin:0 0 16px; font-size: 24px; color: #0E2F2B;">Your verification code</h2>
            <p style="margin:0 0 24px; color: #6b7280; font-size: 16px;">Use this 6-digit code to view your bookings:</p>
            <div style="background: linear-gradient(135deg, #FAF8F4 0%, #F5F2ED 100%); border: 2px solid #C9A45C; border-radius: 12px; padding: 24px; text-align: center; margin: 0 0 24px;">
              <div style="font-size: 48px; letter-spacing: 12px; font-weight: 700; color: #C9A45C; font-family: 'Courier New', monospace;">${code}</div>
            </div>
            <p style="margin:0; color: #9ca3af; font-size: 14px; text-align: center;">This code expires in ${OTP_TTL_MINUTES} minutes.</p>
          </div>
        </div>
      `
    );

    return c.json({ success: true, message: "OTP sent." });
  } catch (e: any) {
    console.error("request-otp error", e);
    return c.json({ error: e.message }, 500);
  }
});

// ---------- OTP: verify ----------
app.post("/make-server-f4a8a6e8/tenant/:tenantId/guest/verify-otp", async (c) => {
  try {
    const tenantId = tenantFromReq(c);
    const { email, code } = await c.req.json();
    const emailLower = normalizeEmail(email);
    const otp = String(code || "").trim();

    if (!emailLower || otp.length !== 6) {
      return c.json({ error: "Invalid payload" }, 400);
    }

    const key = `tenant:${tenantId}:otp:${emailLower}`;
    const stored = await kv.get(key);

    if (!stored) {
      return c.json({ error: "Code expired. Request a new one." }, 401);
    }

    const expired = stored.expiresAt && nowMs() > new Date(stored.expiresAt).getTime();
    if (expired) {
      await kv.del(key);
      return c.json({ error: "Code expired. Request a new one." }, 401);
    }

    if ((stored.attempts || 0) >= OTP_MAX_ATTEMPTS) {
      await kv.del(key);
      return c.json({ error: "Too many attempts. Request a new code." }, 429);
    }

    const expectedHash = await sha256(`${tenantId}:${emailLower}:${otp}`);
    if (expectedHash !== stored.codeHash) {
      await kv.set(key, { ...stored, attempts: (stored.attempts || 0) + 1 });
      return c.json({ error: "Incorrect code." }, 401);
    }

    // Success → create session
    const token = randomToken();
    const sessionKey = `tenant:${tenantId}:guestSession:${token}`;
    await kv.set(sessionKey, {
      tenantId,
      emailLower,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(hoursFromNow(GUEST_SESSION_HOURS)).toISOString(),
    });

    // OTP is one-time
    await kv.del(key);

    return c.json({ success: true, token, expiresHours: GUEST_SESSION_HOURS });
  } catch (e: any) {
    console.error("verify-otp error", e);
    return c.json({ error: e.message }, 500);
  }
});

// ---------- Secure bookings (guest session required) ----------
app.get("/make-server-f4a8a6e8/tenant/:tenantId/guest/bookings", async (c) => {
  try {
    const tenantId = tenantFromReq(c);
    const auth = await requireGuestSession(c);
    if (!auth.ok) return c.json({ error: auth.message }, auth.status);

    const emailLower = auth.session.emailLower;
    const bookingRefs = await kv.getByPrefix(`tenant:${tenantId}:bookingEmail:${emailLower}:`);

    const bookings: any[] = [];
    for (const ref of bookingRefs) {
      const bookingId = ref.value?.bookingId;
      if (!bookingId) continue;
      const booking = await kv.get(`tenant:${tenantId}:booking:${bookingId}`);
      if (booking) bookings.push(booking);
    }

    bookings.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return c.json({ bookings });
  } catch (e: any) {
    console.error("guest bookings error", e);
    return c.json({ error: e.message }, 500);
  }
});

// ---------- Simple text invoice (guest session required) ----------
app.get("/make-server-f4a8a6e8/tenant/:tenantId/invoice/:bookingId.pdf", async (c) => {
  try {
    const tenantId = tenantFromReq(c);
    const bookingId = c.req.param("bookingId");

    // Require guest session
    const auth = await requireGuestSession(c);
    if (!auth.ok) return c.json({ error: auth.message }, auth.status);

    const booking = await kv.get(`tenant:${tenantId}:booking:${bookingId}`);
    if (!booking) return c.json({ error: "Not found" }, 404);

    // Ensure guest owns booking
    if (normalizeEmail(booking.guestEmail) !== auth.session.emailLower) {
      return c.json({ error: "Forbidden" }, 403);
    }

    const inv = computeInvoice(booking);
    const brandName = tenantId === "villa-prince" ? "Villa Prince" : tenantId;
    const idShort = String(booking.id || bookingId).slice(0, 8).toUpperCase();

    // Simple text invoice - can be upgraded to PDF with pdf-lib later
    const invoiceText = `
${brandName.toUpperCase()} - INVOICE

Booking ID: ${idShort}
Status: ${(booking.status || "").toUpperCase()}

Guest Information:
Name: ${booking.guestName || booking.guestEmail}
Email: ${booking.guestEmail}
Phone: ${booking.guestPhone || "N/A"}

Room Details:
Room: ${booking.roomName}
Check-in: ${booking.checkIn}
Check-out: ${booking.checkOut}
Nights: ${inv.nights}
Guests: ${booking.guests}

Charges:
Base (${inv.nights} nights × ${money(inv.basePrice)}/night): ${money(inv.baseSubtotal)}
${inv.addOnLines.map(l => `${l.label} (x${l.qty} × ${money(l.unitPrice)}): ${money(l.total)}`).join('\n')}
${inv.feesTotal > 0 ? `Fees: ${money(inv.feesTotal)}` : ''}
${inv.taxTotal > 0 ? `Tax: ${money(inv.taxTotal)}` : ''}

TOTAL: ${money(inv.total)}

Payment Status: ${(booking.paymentStatus || "pending").toUpperCase()}
Payment Method: ${(booking.paymentMethod || "N/A").toUpperCase()}

Thank you for choosing ${brandName}.
    `.trim();

    return new Response(invoiceText, {
      headers: {
        "Content-Type": "text/plain",
        "Content-Disposition": `attachment; filename="invoice-${idShort}.txt"`,
      },
    });
  } catch (e: any) {
    console.error("invoice error", e);
    return c.json({ error: e.message }, 500);
  }
});

// ==================== END MULTI-TENANT GUEST AUTH ====================

// ==================== MULTI-TENANT PLATFORM ADMIN ====================

// ✅ Public tenant config (branding + currency only)
// Returns only safe public fields for frontend theming
app.get("/make-server-f4a8a6e8/villa/public/config", async (c) => {
  try {
    const tid = (c.get("tenantId") as string) || "villa-prince";

    // Stored per tenant
    const cfg = await kvTenant.get(c, `platform:tenant:${tid}`);

    // Safe defaults (so tenants work even before bootstrap)
    const fallback = {
      tenantId: tid,
      name: tid,
      vertical: "hospitality",
      currency: "USD",
      theme: {
        brandName: tid,
        primary: "#0E2F2B",
        accent: "#C9A45C",
      },
    };

    const merged = { ...fallback, ...(cfg || {}) };

    // Return only public fields (do not leak admin emails etc later)
    return c.json({
      tenantId: merged.tenantId,
      name: merged.name,
      vertical: merged.vertical,
      currency: merged.currency,
      theme: merged.theme,
    });
  } catch (err: any) {
    console.error("public config error:", err);
    return c.json({ error: "Failed to load tenant config" }, 500);
  }
});

/**
 * Bootstrap a new tenant (one-time setup per client/property)
 * 
 * POST /make-server-f4a8a6e8/platform/tenant/bootstrap
 * Headers: x-platform-secret: <PLATFORM_BOOTSTRAP_SECRET>
 * {
 *   "tenantId": "villaprince",
 *   "name": "Villa Prince",
 *   "vertical": "hospitality",
 *   "currency": "USD",
 *   "theme": {
 *     "brandName": "Villa Prince",
 *     "primary": "#0E2F2B",
 *     "accent": "#C9A45C",
 *     "logoUrl": "https://..."
 *   }
 * }
 */
app.post('/make-server-f4a8a6e8/platform/tenant/bootstrap', async (c) => {
  try {
    // Require platform secret for security
    const guard = requirePlatformSecret(c);
    if (guard) return guard;
    
    const body = await c.req.json().catch(() => ({}));
    const rawTenant = body?.tenantId;
    
    if (!rawTenant || typeof rawTenant !== 'string') {
      return c.json({ error: "tenantId required" }, 400);
    }
    
    const tenantId = String(rawTenant).trim().toLowerCase();
    
    const cfg: TenantConfig = {
      tenantId,
      name: String(body?.name || tenantId),
      vertical: body?.vertical || "hospitality",
      currency: body?.currency || "USD",
      theme: {
        brandName: String(body?.theme?.brandName || body?.name || "Atyourservice"),
        primary: String(body?.theme?.primary || "#0E2F2B"),
        accent: String(body?.theme?.accent || "#C9A45C"),
        logoUrl: body?.theme?.logoUrl ? String(body.theme.logoUrl) : undefined,
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    // IMPORTANT: Override tenantId to write config under the requested tenant
    c.set("tenantId", tenantId);
    await ensureTenantConfig(c, cfg);
    
    console.log(`✓ Tenant bootstrapped: ${tenantId}`);
    
    return c.json({ success: true, tenantId, config: cfg });
  } catch (err: any) {
    console.error("Tenant bootstrap error:", err);
    return c.json({ error: err?.message || "Failed to bootstrap tenant" }, 500);
  }
});

/**
 * Platform Cleanup Endpoint
 * POST /make-server-f4a8a6e8/platform/cleanup/sessions
 * 
 * Deletes expired:
 * - Admin sessions
 * - Guest sessions
 * - OTP records
 * - Audit logs older than 90 days
 * 
 * Protected by PLATFORM_BOOTSTRAP_SECRET
 */
app.post("/make-server-f4a8a6e8/platform/cleanup/sessions", async (c) => {
  const guard = requirePlatformSecret(c);
  if (guard) return guard;

  try {
    const nowMs = Date.now();

    // These prefixes match the tenancy key structure: t:<tenantId>:<legacyKey>
    // Using SQL LIKE patterns to match across ALL tenants
    const prefixes = [
      "t:%:villa:admin:session:%",   // admin sessions
      "t:%:villa:guest:session:%",   // guest sessions
      "t:%:villa:guest:otp:%",       // OTP keys
    ];

    let deleted = 0;

    for (const pattern of prefixes) {
      const { data, error } = await supabase.rpc("kv_delete_expired_like", {
        pattern,
        now_ms: nowMs,
      });
      if (error) throw new Error(error.message);
      deleted += Number(data || 0);
    }

    // Optional: prune admin audit logs older than 90 days
    const retentionDays = 90;
    const cutoffMs = nowMs - retentionDays * 24 * 60 * 60 * 1000;

    const { data: auditDeleted, error: auditErr } = await supabase.rpc("kv_delete_older_than_like", {
      pattern: "t:%:villa:audit:admin:%",
      cutoff_ms: cutoffMs,
    });
    if (auditErr) throw new Error(auditErr.message);

    return c.json({
      success: true,
      deleted,
      auditDeleted: Number(auditDeleted || 0),
      nowMs,
      retentionDays,
    });
  } catch (err: any) {
    console.error("[Cleanup] error:", err);
    return c.json({ error: err?.message || "Cleanup failed" }, 500);
  }
});

/**
 * Get current tenant config (based on subdomain/header)
 * 
 * GET /make-server-f4a8a6e8/platform/tenant/me
 */
app.get('/make-server-f4a8a6e8/platform/tenant/me', async (c) => {
  try {
    const tenantId = c.get("tenantId") as string;
    const cfg = await getTenantConfig(c);
    
    return c.json({
      tenantId,
      config: cfg,
    });
  } catch (err: any) {
    console.error("Get tenant config error:", err);
    return c.json({ error: err?.message || "Failed to get tenant config" }, 500);
  }
});

// ==================== END MULTI-TENANT PLATFORM ADMIN ====================

// ==================== PHASE 3B: iCAL FEED MANAGEMENT ====================

/**
 * GET /make-server-f4a8a6e8/villa/admin/ical/feeds/:roomId
 * Get all iCal feeds for a room
 */
app.get('/make-server-f4a8a6e8/villa/admin/ical/feeds/:roomId', async (c) => {
  const denied = await requireAdmin(c);
  if (denied) return denied;

  try {
    const roomId = c.req.param('roomId');
    if (!roomId) {
      return c.json({ error: 'roomId required' }, 400);
    }

    const feedsCfg = await icalSync.getFeeds(c, roomId);
    return c.json({
      success: true,
      roomId,
      feeds: feedsCfg?.feeds || [],
      updatedAt: feedsCfg?.updatedAt || null,
    });
  } catch (err: any) {
    console.error('[iCal Feeds GET] Error:', err);
    return c.json({ error: err?.message || 'Failed to get feeds' }, 500);
  }
});

/**
 * POST /make-server-f4a8a6e8/villa/admin/ical/feeds/:roomId
 * Add a new iCal feed for a room
 * Body: { source: "booking.com", url: "https://..." }
 */
app.post('/make-server-f4a8a6e8/villa/admin/ical/feeds/:roomId', async (c) => {
  const denied = await requireAdmin(c);
  if (denied) return denied;

  try {
    const roomId = c.req.param('roomId');
    if (!roomId) {
      return c.json({ error: 'roomId required' }, 400);
    }

    const body = await c.req.json().catch(() => ({}));
    const { source, url } = body;

    if (!source || !url) {
      return c.json({ error: 'source and url required' }, 400);
    }

    // ✅ SSRF protection
    const safe = assertSafeFeedUrl(url);
    if (!safe.ok) {
      return c.json({ error: safe.reason }, 400);
    }
    const normalizedUrl = safe.url.toString();

    console.log(`[iCal] Adding feed for ${roomId}: ${maskUrl(normalizedUrl)}`);
    const newFeed = await icalSync.addFeed(c, roomId, source, normalizedUrl);

    console.log(`[iCal] Added feed for ${roomId}: ${source} - ${url}`);

    await auditAdmin(c, "ical_feed_created", { 
      roomId, 
      feedId: newFeed.id, 
      source, 
      host: new URL(normalizedUrl).host 
    });

    return c.json({
      success: true,
      feed: newFeed,
    });
  } catch (err: any) {
    console.error('[iCal Feeds POST] Error:', err);
    return c.json({ error: err?.message || 'Failed to add feed' }, 500);
  }
});

/**
 * DELETE /make-server-f4a8a6e8/villa/admin/ical/feeds/:roomId/:feedId
 * Remove an iCal feed
 */
app.delete('/make-server-f4a8a6e8/villa/admin/ical/feeds/:roomId/:feedId', async (c) => {
  const denied = await requireAdmin(c);
  if (denied) return denied;

  try {
    const roomId = c.req.param('roomId');
    const feedId = c.req.param('feedId');

    if (!roomId || !feedId) {
      return c.json({ error: 'roomId and feedId required' }, 400);
    }

    const removed = await icalSync.removeFeed(c, roomId, feedId);

    if (!removed) {
      return c.json({ error: 'Feed not found' }, 404);
    }

    console.log(`[iCal] Removed feed ${feedId} from ${roomId}`);

    await auditAdmin(c, "ical_feed_deleted", { roomId, feedId });

    return c.json({ success: true });
  } catch (err: any) {
    console.error('[iCal Feeds DELETE] Error:', err);
    return c.json({ error: err?.message || 'Failed to remove feed' }, 500);
  }
});

/**
 * POST /make-server-f4a8a6e8/villa/admin/ical/sync/:roomId
 * Manual trigger to sync iCal feeds for a room
 */
app.post('/make-server-f4a8a6e8/villa/admin/ical/sync/:roomId', async (c) => {
  const denied = await requireAdmin(c);
  if (denied) return denied;

  try {
    const roomId = c.req.param('roomId');
    if (!roomId) {
      return c.json({ error: 'roomId required' }, 400);
    }

    const result = await icalSync.syncRoomFeeds(c, roomId);

    console.log(`[iCal Sync] ${roomId}: ${result.blocksCount} blocks, ${result.errors.length} errors`);

    return c.json({
      success: result.success,
      roomId,
      blocksCount: result.blocksCount,
      errors: result.errors,
    });
  } catch (err: any) {
    console.error('[iCal Sync] Error:', err);
    return c.json({ error: err?.message || 'Sync failed' }, 500);
  }
});

/**
 * POST /make-server-f4a8a6e8/villa/admin/ical/sync-all
 * Sync all rooms that have iCal feeds configured
 */
app.post('/make-server-f4a8a6e8/villa/admin/ical/sync-all', async (c) => {
  const denied = await requireAdmin(c);
  if (denied) return denied;

  try {
    // Standard Villa Prince rooms
    const allRooms = [
      'nancy-1', 'nancy-2', 'nancy-3',
      'nicole-1', 'nicole-2', 'nicole-3',
      'natalie-1',
      'noreen-1', 'noreen-2',
    ];

    const results: any[] = [];
    let totalBlocks = 0;
    let totalErrors = 0;

    for (const roomId of allRooms) {
      const result = await icalSync.syncRoomFeeds(c, roomId);
      totalBlocks += result.blocksCount;
      totalErrors += result.errors.length;

      if (result.blocksCount > 0 || result.errors.length > 0) {
        results.push({
          roomId,
          blocksCount: result.blocksCount,
          errors: result.errors,
        });
      }
    }

    console.log(`[iCal Sync All] Total: ${totalBlocks} blocks, ${totalErrors} errors`);

    return c.json({
      success: totalErrors === 0,
      totalBlocks,
      totalErrors,
      rooms: results,
    });
  } catch (err: any) {
    console.error('[iCal Sync All] Error:', err);
    return c.json({ error: err?.message || 'Sync all failed' }, 500);
  }
});

// ==================== END PHASE 3B: iCAL FEED MANAGEMENT ====================

// ==================== BIT 2: MULTI-CHANNEL NOTIFICATIONS ====================

/**
 * Send notification on multiple channels (email/SMS/WhatsApp)
 * Protected route - requires authentication
 */
app.post('/make-server-f4a8a6e8/villa/notifications/send', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tid = (c.get("tenantId") as string) || "villa-prince";
    const request = await c.req.json();
    
    // Validate request
    if (!request.template || !request.recipient) {
      return c.json({ error: 'Missing template or recipient' }, 400);
    }
    
    // Send notification
    const result = await notifications.sendNotification({
      tenantId: tid,
      ...request
    });
    
    return c.json(result);
  } catch (error: any) {
    console.error('[Notifications] Send error:', error);
    return c.json({ error: error.message || 'Failed to send notification' }, 500);
  }
});

/**
 * Get notification settings for tenant
 * Protected route - requires admin authentication
 */
app.get('/make-server-f4a8a6e8/villa/notifications/settings', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tid = (c.get("tenantId") as string) || "villa-prince";
    const settings = await notifications.getNotificationSettings(tid);
    return c.json(settings);
  } catch (error: any) {
    console.error('[Notifications] Get settings error:', error);
    return c.json({ error: error.message || 'Failed to get settings' }, 500);
  }
});

/**
 * Update notification settings for tenant
 * Protected route - requires admin authentication
 */
app.post('/make-server-f4a8a6e8/villa/notifications/settings', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tid = (c.get("tenantId") as string) || "villa-prince";
    const updates = await c.req.json();
    
    // ✅ AUDIT: Get before state
    const beforeSettings = await notifications.getNotificationSettings(tid);
    
    await notifications.updateNotificationSettings(tid, updates);
    const settings = await notifications.getNotificationSettings(tid);
    
    // ✅ AUDIT: Log settings change
    const actor = c.get('adminUser') as any;
    await auditLogs.logSettingsChange(
      tid,
      {
        userId: actor?.id,
        userEmail: actor?.email,
        userName: actor?.name || actor?.email,
        userRole: 'admin'
      },
      'notification',
      beforeSettings,
      settings,
      updates.reason // Optional reason from request
    );
    
    return c.json({ success: true, settings });
  } catch (error: any) {
    console.error('[Notifications] Update settings error:', error);
    return c.json({ error: error.message || 'Failed to update settings' }, 500);
  }
});

/**
 * Send test notification
 * Protected route - requires admin authentication
 */
app.post('/make-server-f4a8a6e8/villa/notifications/test', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tid = (c.get("tenantId") as string) || "villa-prince";
    const { channel, recipient } = await c.req.json();
    
    if (!channel || !recipient) {
      return c.json({ error: 'Missing channel or recipient' }, 400);
    }
    
    // Send test notification
    const result = await notifications.sendNotification({
      tenantId: tid,
      recipient,
      template: 'booking_confirmation',
      channels: [channel],
      priority: 'normal',
      data: {
        guestName: 'Test User',
        bookingRef: 'TEST-' + Date.now(),
        checkIn: new Date(Date.now() + 86400000).toLocaleDateString(),
        checkOut: new Date(Date.now() + 172800000).toLocaleDateString(),
        roomType: 'Test Room',
        guests: '2',
        totalAmount: '199.00'
      },
      metadata: {
        bookingId: 'test-booking'
      }
    });
    
    // ✅ AUDIT: Log manual notification send
    const actor = c.get('adminUser') as any;
    await auditLogs.logNotificationSend(
      tid,
      {
        userId: actor?.id,
        userEmail: actor?.email,
        userName: actor?.name || actor?.email,
        userRole: 'admin'
      },
      result.notificationId || 'test-notification',
      'booking_confirmation',
      recipient.email || recipient.phone || 'unknown',
      [channel],
      true, // isManual
      result.success
    );
    
    return c.json(result);
  } catch (error: any) {
    console.error('[Notifications] Test error:', error);
    return c.json({ error: error.message || 'Failed to send test notification' }, 500);
  }
});

/**
 * Get notification cost analytics
 * Protected route - requires admin authentication
 */
app.get('/make-server-f4a8a6e8/villa/notifications/costs', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tid = (c.get("tenantId") as string) || "villa-prince";
    const month = c.req.query('month'); // Optional YYYY-MM format
    
    const costs = await notifications.getNotificationCosts(tid, month);
    return c.json(costs);
  } catch (error: any) {
    console.error('[Notifications] Get costs error:', error);
    return c.json({ error: error.message || 'Failed to get costs' }, 500);
  }
});

/**
 * Get notification history
 * Protected route - requires admin authentication
 */
app.get('/make-server-f4a8a6e8/villa/notifications/history', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tid = (c.get("tenantId") as string) || "villa-prince";
    const limit = parseInt(c.req.query('limit') || '50');
    
    const history = await notifications.getNotificationHistory(tid, limit);
    return c.json(history);
  } catch (error: any) {
    console.error('[Notifications] Get history error:', error);
    return c.json({ error: error.message || 'Failed to get history' }, 500);
  }
});

// ==================== END BIT 2: MULTI-CHANNEL NOTIFICATIONS ====================

// ==================== BIT 2.5: DELIVERY STATUS WEBHOOKS ====================
// Africa's Talking calls this when SMS/WhatsApp delivery status changes

app.post('/make-server-f4a8a6e8/webhooks/delivery-status', async (c) => {
  try {
    const deliveryData = await c.req.json();
    console.log('[DeliveryWebhook] Received delivery status:', deliveryData);
    
    // Africa's Talking delivery report format:
    // {
    //   id: "ATXid_...",  // Message ID
    //   status: "Success" | "Failed",
    //   phoneNumber: "+263...",
    //   networkCode: "63902",
    //   retryCount: 0,
    //   failureReason: "...",
    //   cost: "USD 0.01"
    // }
    
    const { id: messageId, status, phoneNumber, failureReason } = deliveryData;
    
    if (!messageId) {
      return c.json({ error: 'Missing message ID' }, 400);
    }
    
    // Find notification by messageId
    const tenantId = (c.get('tenantId') as string) || 'villa-prince';
    const historyPrefix = `notification_history:${tenantId}`;
    const history = await kv.getByPrefix(historyPrefix);
    
    for (const item of history) {
      const notification = item as any;
      
      // Check if this notification contains the messageId
      const matchingChannel = notification.channelResults?.find(
        (r: any) => r.messageId === messageId
      );
      
      if (matchingChannel) {
        // Update the status: sent → delivered or failed
        matchingChannel.status = status === 'Success' ? 'delivered' : 'failed';
        if (failureReason) {
          matchingChannel.deliveryError = failureReason;
        }
        matchingChannel.deliveredAt = new Date().toISOString();
        
        // Update the notification history
        const historyKey = `notification_history:${tenantId}:${notification.sentAt}`;
        await kv.set(historyKey, notification);
        
        console.log(`[DeliveryWebhook] ✅ Updated notification ${notification.notificationId}: ${matchingChannel.channel} → ${matchingChannel.status}`);
        
        return c.json({ received: true, updated: true });
      }
    }
    
    console.log(`[DeliveryWebhook] ⚠️  No notification found for messageId: ${messageId}`);
    return c.json({ received: true, updated: false });
    
  } catch (error: any) {
    console.error('[DeliveryWebhook] Error processing delivery status:', error);
    return c.json({ error: error.message }, 500);
  }
});

// ==================== END BIT 2.5: DELIVERY STATUS WEBHOOKS ====================

// ==================== E1.1: AUDIT LOGS - GOVERNANCE LAYER ====================
import * as auditLogs from './audit-logs.ts';

// Query audit logs (admin only)
app.get('/make-server-f4a8a6e8/admin/audit-logs', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    
    const startDate = c.req.query('startDate');
    const endDate = c.req.query('endDate');
    const action = c.req.query('action') as auditLogs.AuditAction | undefined;
    const entityType = c.req.query('entityType');
    const entityId = c.req.query('entityId');
    const userId = c.req.query('userId');
    const severity = c.req.query('severity') as auditLogs.AuditSeverity | undefined;
    const successStr = c.req.query('success');
    const success = successStr ? successStr === 'true' : undefined;
    const limit = parseInt(c.req.query('limit') || '100');
    const offset = parseInt(c.req.query('offset') || '0');
    
    const result = await auditLogs.queryAuditLogs({
      tenantId,
      startDate,
      endDate,
      action,
      entityType,
      entityId,
      userId,
      severity,
      success,
      limit,
      offset
    });
    
    return c.json(result);
  } catch (error: any) {
    console.error('[AuditLogs] Query error:', error);
    return c.json({ error: error.message || 'Failed to query audit logs' }, 500);
  }
});

// Export audit logs (admin only)
app.get('/make-server-f4a8a6e8/admin/audit-logs/export', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const format = (c.req.query('format') || 'csv') as 'json' | 'csv';
    
    const startDate = c.req.query('startDate');
    const endDate = c.req.query('endDate');
    const action = c.req.query('action') as auditLogs.AuditAction | undefined;
    
    const exportData = await auditLogs.exportAuditLogs(
      {
        tenantId,
        startDate,
        endDate,
        action,
        limit: 10000
      },
      format
    );
    
    const contentType = format === 'json' ? 'application/json' : 'text/csv';
    const filename = `audit-logs-${tenantId}-${new Date().toISOString().slice(0, 10)}.${format}`;
    
    return new Response(exportData, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${filename}"`
      }
    });
  } catch (error: any) {
    console.error('[AuditLogs] Export error:', error);
    return c.json({ error: error.message || 'Failed to export audit logs' }, 500);
  }
});

// Get audit logs for specific entity (admin only)
app.get('/make-server-f4a8a6e8/admin/audit-logs/entity/:entityType/:entityId', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const entityType = c.req.param('entityType');
    const entityId = c.req.param('entityId');
    
    const result = await auditLogs.queryAuditLogs({
      tenantId,
      entityType,
      entityId,
      limit: 100
    });
    
    return c.json(result);
  } catch (error: any) {
    console.error('[AuditLogs] Entity query error:', error);
    return c.json({ error: error.message || 'Failed to query entity audit logs' }, 500);
  }
});

// ==================== END E1.1: AUDIT LOGS ====================

// ==================== E1.2: ROLE-BASED ACCESS CONTROL (RBAC) ====================
import * as rbac from './rbac.ts';

// Create a new user (admin only)
app.post('/make-server-f4a8a6e8/admin/users', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const actor = c.get('adminUser') as any;
    const { email, name, role, metadata } = await c.req.json();
    
    // Validate required fields
    if (!email || !role) {
      return c.json({ error: 'Email and role are required' }, 400);
    }
    
    // Validate role
    if (!['admin', 'manager', 'staff', 'guest'].includes(role)) {
      return c.json({ error: 'Invalid role' }, 400);
    }
    
    // Check if admin can assign this role
    if (!rbac.canManageRole(actor?.role || 'admin', role)) {
      return c.json({ error: 'Cannot assign a role equal to or higher than your own' }, 403);
    }
    
    // Check if user already exists
    const existing = await rbac.getUserByEmail(tenantId, email);
    if (existing) {
      return c.json({ error: 'User with this email already exists' }, 409);
    }
    
    // Create user
    const user = await rbac.createUser(
      tenantId,
      { email, name, role, active: true, metadata },
      actor?.id || 'admin'
    );
    
    // Log to audit trail
    await auditLogs.logAudit({
      tenantId,
      actor: {
        userId: actor?.id,
        userEmail: actor?.email,
        userName: actor?.name,
        userRole: actor?.role || 'admin'
      },
      action: 'admin.user.create',
      entity: {
        type: 'user',
        id: user.id,
        name: user.email
      },
      metadata: {
        userRole: user.role,
        userName: user.name
      },
      severity: 'info',
      success: true,
      context: {}
    });
    
    return c.json({ success: true, user });
  } catch (error: any) {
    console.error('[RBAC] Create user error:', error);
    return c.json({ error: error.message || 'Failed to create user' }, 500);
  }
});

// List all users (admin/manager)
app.get('/make-server-f4a8a6e8/admin/users', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const users = await rbac.listUsers(tenantId);
    
    return c.json({ users });
  } catch (error: any) {
    console.error('[RBAC] List users error:', error);
    return c.json({ error: error.message || 'Failed to list users' }, 500);
  }
});

// Get user by ID (admin/manager)
app.get('/make-server-f4a8a6e8/admin/users/:userId', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const userId = c.req.param('userId');
    
    const user = await rbac.getUser(tenantId, userId);
    if (!user) {
      return c.json({ error: 'User not found' }, 404);
    }
    
    return c.json({ user });
  } catch (error: any) {
    console.error('[RBAC] Get user error:', error);
    return c.json({ error: error.message || 'Failed to get user' }, 500);
  }
});

// Update user (admin only)
app.patch('/make-server-f4a8a6e8/admin/users/:userId', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const actor = c.get('adminUser') as any;
    const userId = c.req.param('userId');
    const updates = await c.req.json();
    
    // Get current user
    const currentUser = await rbac.getUser(tenantId, userId);
    if (!currentUser) {
      return c.json({ error: 'User not found' }, 404);
    }
    
    // If changing role, check permissions
    if (updates.role && updates.role !== currentUser.role) {
      if (!rbac.canManageRole(actor?.role || 'admin', updates.role)) {
        return c.json({ error: 'Cannot assign a role equal to or higher than your own' }, 403);
      }
    }
    
    // Update user
    const user = await rbac.updateUser(tenantId, userId, updates);
    
    // Log to audit trail
    await auditLogs.logAudit({
      tenantId,
      actor: {
        userId: actor?.id,
        userEmail: actor?.email,
        userName: actor?.name,
        userRole: actor?.role || 'admin'
      },
      action: 'admin.user.modify',
      entity: {
        type: 'user',
        id: userId,
        name: user?.email
      },
      changes: {
        before: currentUser,
        after: user || undefined,
        diff: auditLogs.calculateDiff(currentUser, user || {})
      },
      severity: 'info',
      success: true,
      context: {}
    });
    
    return c.json({ success: true, user });
  } catch (error: any) {
    console.error('[RBAC] Update user error:', error);
    return c.json({ error: error.message || 'Failed to update user' }, 500);
  }
});

// Delete user (admin only)
app.delete('/make-server-f4a8a6e8/admin/users/:userId', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const actor = c.get('adminUser') as any;
    const userId = c.req.param('userId');
    
    // Get user before deleting
    const user = await rbac.getUser(tenantId, userId);
    if (!user) {
      return c.json({ error: 'User not found' }, 404);
    }
    
    // Check if admin can delete this user
    if (!rbac.canManageRole(actor?.role || 'admin', user.role)) {
      return c.json({ error: 'Cannot delete a user with equal or higher role' }, 403);
    }
    
    // Delete user
    const success = await rbac.deleteUser(tenantId, userId);
    
    // Log to audit trail
    await auditLogs.logAudit({
      tenantId,
      actor: {
        userId: actor?.id,
        userEmail: actor?.email,
        userName: actor?.name,
        userRole: actor?.role || 'admin'
      },
      action: 'admin.user.delete',
      entity: {
        type: 'user',
        id: userId,
        name: user.email
      },
      metadata: {
        userRole: user.role,
        userName: user.name
      },
      severity: 'warning',
      success,
      context: {}
    });
    
    return c.json({ success });
  } catch (error: any) {
    console.error('[RBAC] Delete user error:', error);
    return c.json({ error: error.message || 'Failed to delete user' }, 500);
  }
});

// Assign role to user (admin only)
app.post('/make-server-f4a8a6e8/admin/users/:userId/role', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const actor = c.get('adminUser') as any;
    const userId = c.req.param('userId');
    const { role } = await c.req.json();
    
    if (!role) {
      return c.json({ error: 'Role is required' }, 400);
    }
    
    // Validate role
    if (!['admin', 'manager', 'staff', 'guest'].includes(role)) {
      return c.json({ error: 'Invalid role' }, 400);
    }
    
    // Check if admin can assign this role
    if (!rbac.canManageRole(actor?.role || 'admin', role)) {
      return c.json({ error: 'Cannot assign a role equal to or higher than your own' }, 403);
    }
    
    // Get current user
    const currentUser = await rbac.getUser(tenantId, userId);
    if (!currentUser) {
      return c.json({ error: 'User not found' }, 404);
    }
    
    // Assign role
    const user = await rbac.assignRole(tenantId, userId, role, actor?.id || 'admin');
    
    // Log to audit trail
    await auditLogs.logAudit({
      tenantId,
      actor: {
        userId: actor?.id,
        userEmail: actor?.email,
        userName: actor?.name,
        userRole: actor?.role || 'admin'
      },
      action: 'admin.role.change',
      entity: {
        type: 'user',
        id: userId,
        name: user?.email
      },
      metadata: {
        oldRole: currentUser.role,
        newRole: role
      },
      severity: 'warning',
      success: true,
      context: {}
    });
    
    return c.json({ success: true, user });
  } catch (error: any) {
    console.error('[RBAC] Assign role error:', error);
    return c.json({ error: error.message || 'Failed to assign role' }, 500);
  }
});

// Get permission matrix (admin only)
app.get('/make-server-f4a8a6e8/admin/permissions/matrix', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const matrix = rbac.getPermissionMatrix();
    const roles = rbac.getAllRoles();
    
    return c.json({ matrix, roles });
  } catch (error: any) {
    console.error('[RBAC] Get matrix error:', error);
    return c.json({ error: error.message || 'Failed to get permission matrix' }, 500);
  }
});

// Check if current user has permission (any authenticated user)
app.post('/make-server-f4a8a6e8/admin/permissions/check', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const actor = c.get('adminUser') as any;
    const { permission, resourceOwnerId } = await c.req.json();
    
    if (!permission) {
      return c.json({ error: 'Permission is required' }, 400);
    }
    
    const context: rbac.AuthContext = {
      userId: actor?.id || 'admin',
      userEmail: actor?.email || 'admin@villaprince.co.zw',
      userName: actor?.name,
      role: actor?.role || 'admin',
      tenantId: c.get('tenantId') as string || 'villa-prince'
    };
    
    const result = await rbac.checkPermission(context, permission, {
      requireOwnership: true,
      resourceOwnerId
    });
    
    return c.json(result);
  } catch (error: any) {
    console.error('[RBAC] Check permission error:', error);
    return c.json({ error: error.message || 'Failed to check permission' }, 500);
  }
});

// ==================== END E1.2: RBAC ====================

// ==================== E1.3: ADVANCED ANALYTICS ====================
import * as analytics from './analytics.ts';

// Get analytics report for a time range
app.post('/make-server-f4a8a6e8/admin/analytics/report', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const { startDate, endDate, totalRooms } = await c.req.json();
    
    if (!startDate || !endDate) {
      return c.json({ error: 'Start date and end date are required' }, 400);
    }
    
    const report = await analytics.generateAnalyticsReport(
      tenantId,
      { startDate, endDate },
      totalRooms || 20
    );
    
    return c.json({ success: true, report });
  } catch (error: any) {
    console.error('[Analytics] Report generation error:', error);
    return c.json({ error: error.message || 'Failed to generate report' }, 500);
  }
});

// Export analytics report as CSV
app.post('/make-server-f4a8a6e8/admin/analytics/export/csv', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const { startDate, endDate, totalRooms } = await c.req.json();
    
    if (!startDate || !endDate) {
      return c.json({ error: 'Start date and end date are required' }, 400);
    }
    
    const report = await analytics.generateAnalyticsReport(
      tenantId,
      { startDate, endDate },
      totalRooms || 20
    );
    
    const csv = analytics.formatReportAsCSV(report);
    
    return new Response(csv, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="villa-prince-analytics-${startDate}-${endDate}.csv"`
      }
    });
  } catch (error: any) {
    console.error('[Analytics] CSV export error:', error);
    return c.json({ error: error.message || 'Failed to export CSV' }, 500);
  }
});

// Export analytics report as JSON
app.post('/make-server-f4a8a6e8/admin/analytics/export/json', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const { startDate, endDate, totalRooms } = await c.req.json();
    
    if (!startDate || !endDate) {
      return c.json({ error: 'Start date and end date are required' }, 400);
    }
    
    const report = await analytics.generateAnalyticsReport(
      tenantId,
      { startDate, endDate },
      totalRooms || 20
    );
    
    const json = analytics.formatReportAsJSON(report);
    
    return new Response(json, {
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="villa-prince-analytics-${startDate}-${endDate}.json"`
      }
    });
  } catch (error: any) {
    console.error('[Analytics] JSON export error:', error);
    return c.json({ error: error.message || 'Failed to export JSON' }, 500);
  }
});

// Get quick stats (lightweight endpoint for dashboard widgets)
app.get('/make-server-f4a8a6e8/admin/analytics/stats', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    
    // Last 30 days
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 30);
    
    const report = await analytics.generateAnalyticsReport(
      tenantId,
      { 
        startDate: startDate.toISOString().split('T')[0], 
        endDate: endDate.toISOString().split('T')[0] 
      },
      20
    );
    
    // Return just key metrics for quick dashboard display
    return c.json({
      success: true,
      stats: {
        revenue: report.metrics.confirmedRevenue,
        bookings: report.metrics.confirmedBookings,
        occupancy: report.metrics.occupancyRate,
        adr: report.metrics.averageDailyRate,
        revpar: report.metrics.revenuePerAvailableRoom,
        forecast: report.forecast.nextMonth
      }
    });
  } catch (error: any) {
    console.error('[Analytics] Stats error:', error);
    return c.json({ error: error.message || 'Failed to get stats' }, 500);
  }
});

// ==================== END E1.3: ADVANCED ANALYTICS ====================

// ==================== E2.1: AUTOMATED BACKUP & RESTORE ====================
import * as backup from './backup.ts';

// Create a new backup
app.post('/make-server-f4a8a6e8/admin/backup/create', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const actor = c.get('adminUser') as any;
    const { keyPrefixes, compress } = await c.req.json().catch(() => ({}));
    
    console.log('[Backup] Creating backup for tenant:', tenantId);
    
    const metadata = await backup.createBackup(
      tenantId,
      'manual',
      actor?.id || 'admin',
      { keyPrefixes, compress }
    );
    
    // Log to audit trail
    await auditLogs.logAudit({
      tenantId,
      actor: {
        userId: actor?.id,
        userEmail: actor?.email,
        userName: actor?.name,
        userRole: actor?.role || 'admin'
      },
      action: 'system.backup.create',
      entity: {
        type: 'backup',
        id: metadata.id,
        name: `Backup ${metadata.timestamp}`
      },
      metadata: {
        recordCount: metadata.recordCount,
        size: metadata.size,
        triggerType: metadata.triggerType
      },
      severity: 'info',
      success: true,
      context: {}
    });
    
    return c.json({ success: true, backup: metadata });
  } catch (error: any) {
    console.error('[Backup] Create error:', error);
    return c.json({ error: error.message || 'Failed to create backup' }, 500);
  }
});

// List all backups
app.get('/make-server-f4a8a6e8/admin/backup/list', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const backups = await backup.listBackups(tenantId);
    
    return c.json({ success: true, backups });
  } catch (error: any) {
    console.error('[Backup] List error:', error);
    return c.json({ error: error.message || 'Failed to list backups' }, 500);
  }
});

// Get backup statistics
app.get('/make-server-f4a8a6e8/admin/backup/stats', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const stats = await backup.getBackupStats(tenantId);
    
    return c.json({ success: true, stats });
  } catch (error: any) {
    console.error('[Backup] Stats error:', error);
    return c.json({ error: error.message || 'Failed to get stats' }, 500);
  }
});

// Download backup data
app.get('/make-server-f4a8a6e8/admin/backup/download/:backupId', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const backupId = c.req.param('backupId');
    
    const backupData = await backup.getBackupData(tenantId, backupId);
    
    if (!backupData) {
      return c.json({ error: 'Backup not found' }, 404);
    }
    
    const json = JSON.stringify(backupData, null, 2);
    
    return new Response(json, {
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="villa-prince-backup-${backupId}.json"`
      }
    });
  } catch (error: any) {
    console.error('[Backup] Download error:', error);
    return c.json({ error: error.message || 'Failed to download backup' }, 500);
  }
});

// Restore from backup
app.post('/make-server-f4a8a6e8/admin/backup/restore/:backupId', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const actor = c.get('adminUser') as any;
    const backupId = c.req.param('backupId');
    const { overwrite, keyPrefixes, dryRun } = await c.req.json().catch(() => ({}));
    
    console.log('[Backup] Restoring backup:', backupId, { overwrite, dryRun });
    
    const result = await backup.restoreBackup(tenantId, backupId, {
      overwrite,
      keyPrefixes,
      dryRun
    });
    
    // Log to audit trail (unless dry run)
    if (!dryRun) {
      await auditLogs.logAudit({
        tenantId,
        actor: {
          userId: actor?.id,
          userEmail: actor?.email,
          userName: actor?.name,
          userRole: actor?.role || 'admin'
        },
        action: 'system.backup.restore',
        entity: {
          type: 'backup',
          id: backupId,
          name: `Restore from backup ${backupId}`
        },
        metadata: {
          recordsRestored: result.recordsRestored,
          recordsFailed: result.recordsFailed,
          overwrite,
          duration: result.duration
        },
        severity: 'critical',
        success: result.success,
        context: {}
      });
    }
    
    return c.json({ success: result.success, result });
  } catch (error: any) {
    console.error('[Backup] Restore error:', error);
    return c.json({ error: error.message || 'Failed to restore backup' }, 500);
  }
});

// Delete a backup
app.delete('/make-server-f4a8a6e8/admin/backup/delete/:backupId', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const actor = c.get('adminUser') as any;
    const backupId = c.req.param('backupId');
    
    const success = await backup.deleteBackup(tenantId, backupId);
    
    // Log to audit trail
    await auditLogs.logAudit({
      tenantId,
      actor: {
        userId: actor?.id,
        userEmail: actor?.email,
        userName: actor?.name,
        userRole: actor?.role || 'admin'
      },
      action: 'system.backup.delete',
      entity: {
        type: 'backup',
        id: backupId,
        name: `Backup ${backupId}`
      },
      severity: 'warning',
      success,
      context: {}
    });
    
    return c.json({ success });
  } catch (error: any) {
    console.error('[Backup] Delete error:', error);
    return c.json({ error: error.message || 'Failed to delete backup' }, 500);
  }
});

// Get backup schedule
app.get('/make-server-f4a8a6e8/admin/backup/schedule', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const schedule = await backup.getBackupSchedule(tenantId);
    
    return c.json({ success: true, schedule });
  } catch (error: any) {
    console.error('[Backup] Get schedule error:', error);
    return c.json({ error: error.message || 'Failed to get schedule' }, 500);
  }
});

// Set backup schedule
app.post('/make-server-f4a8a6e8/admin/backup/schedule', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const actor = c.get('adminUser') as any;
    const scheduleData = await c.req.json();
    
    const schedule = await backup.setBackupSchedule(tenantId, scheduleData);
    
    // Log to audit trail
    await auditLogs.logAudit({
      tenantId,
      actor: {
        userId: actor?.id,
        userEmail: actor?.email,
        userName: actor?.name,
        userRole: actor?.role || 'admin'
      },
      action: 'system.backup.schedule.update',
      entity: {
        type: 'backup_schedule',
        id: schedule.id,
        name: 'Backup Schedule'
      },
      metadata: {
        frequency: schedule.frequency,
        enabled: schedule.enabled,
        retentionDays: schedule.retentionDays
      },
      severity: 'info',
      success: true,
      context: {}
    });
    
    return c.json({ success: true, schedule });
  } catch (error: any) {
    console.error('[Backup] Set schedule error:', error);
    return c.json({ error: error.message || 'Failed to set schedule' }, 500);
  }
});

// Clean up old backups
app.post('/make-server-f4a8a6e8/admin/backup/cleanup', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const actor = c.get('adminUser') as any;
    const { retentionDays } = await c.req.json();
    
    if (!retentionDays || retentionDays < 1) {
      return c.json({ error: 'Invalid retention days' }, 400);
    }
    
    const deletedCount = await backup.cleanupOldBackups(tenantId, retentionDays);
    
    // Log to audit trail
    await auditLogs.logAudit({
      tenantId,
      actor: {
        userId: actor?.id,
        userEmail: actor?.email,
        userName: actor?.name,
        userRole: actor?.role || 'admin'
      },
      action: 'system.backup.cleanup',
      entity: {
        type: 'backup',
        id: 'cleanup',
        name: 'Backup Cleanup'
      },
      metadata: {
        deletedCount,
        retentionDays
      },
      severity: 'info',
      success: true,
      context: {}
    });
    
    return c.json({ success: true, deletedCount });
  } catch (error: any) {
    console.error('[Backup] Cleanup error:', error);
    return c.json({ error: error.message || 'Failed to cleanup backups' }, 500);
  }
});

// ==================== END E2.1: BACKUP & RESTORE ====================

// ==================== E3.1: REAL-TIME MONITORING & ALERTS ====================
import * as monitoring from './monitoring.ts';

// Initialize monitoring on server start
monitoring.initializeMonitoring();

// Get system health status
app.get('/make-server-f4a8a6e8/admin/monitoring/health', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const health = await monitoring.performHealthCheck(tenantId);
    
    return c.json({ success: true, health });
  } catch (error: any) {
    console.error('[Monitoring] Health check error:', error);
    return c.json({ error: error.message || 'Health check failed' }, 500);
  }
});

// Get monitoring statistics
app.get('/make-server-f4a8a6e8/admin/monitoring/stats', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    
    // Last 24 hours
    const endDate = new Date();
    const startDate = new Date(Date.now() - 24 * 60 * 60 * 1000);
    
    const stats = await monitoring.getMonitoringStats(
      tenantId,
      startDate.toISOString(),
      endDate.toISOString()
    );
    
    return c.json({ success: true, stats });
  } catch (error: any) {
    console.error('[Monitoring] Stats error:', error);
    return c.json({ error: error.message || 'Failed to get stats' }, 500);
  }
});

// Get recent metrics
app.get('/make-server-f4a8a6e8/admin/monitoring/metrics', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const minutes = parseInt(c.req.query('minutes') || '60');
    const metricType = c.req.query('type');
    
    const metrics = await monitoring.getRecentMetrics(
      tenantId,
      minutes,
      metricType as any
    );
    
    return c.json({ success: true, metrics });
  } catch (error: any) {
    console.error('[Monitoring] Metrics error:', error);
    return c.json({ error: error.message || 'Failed to get metrics' }, 500);
  }
});

// List alerts
app.get('/make-server-f4a8a6e8/admin/monitoring/alerts', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const alerts = await monitoring.listAlerts(tenantId);
    
    return c.json({ success: true, alerts });
  } catch (error: any) {
    console.error('[Monitoring] List alerts error:', error);
    return c.json({ error: error.message || 'Failed to list alerts' }, 500);
  }
});

// Create alert
app.post('/make-server-f4a8a6e8/admin/monitoring/alerts', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const actor = c.get('adminUser') as any;
    const alertData = await c.req.json();
    
    const alert = await monitoring.createAlert(tenantId, alertData);
    
    // Log to audit trail
    await auditLogs.logAudit({
      tenantId,
      actor: {
        userId: actor?.id,
        userEmail: actor?.email,
        userName: actor?.name,
        userRole: actor?.role || 'admin'
      },
      action: 'monitoring.alert.create',
      entity: {
        type: 'alert',
        id: alert.id,
        name: alert.name
      },
      metadata: {
        metricType: alert.metricType,
        threshold: alert.threshold,
        condition: alert.condition
      },
      severity: 'info',
      success: true,
      context: {}
    });
    
    return c.json({ success: true, alert });
  } catch (error: any) {
    console.error('[Monitoring] Create alert error:', error);
    return c.json({ error: error.message || 'Failed to create alert' }, 500);
  }
});

// Update alert
app.put('/make-server-f4a8a6e8/admin/monitoring/alerts/:alertId', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const actor = c.get('adminUser') as any;
    const alertId = c.req.param('alertId');
    const updates = await c.req.json();
    
    const alert = await monitoring.updateAlert(tenantId, alertId, updates);
    
    if (!alert) {
      return c.json({ error: 'Alert not found' }, 404);
    }
    
    // Log to audit trail
    await auditLogs.logAudit({
      tenantId,
      actor: {
        userId: actor?.id,
        userEmail: actor?.email,
        userName: actor?.name,
        userRole: actor?.role || 'admin'
      },
      action: 'monitoring.alert.update',
      entity: {
        type: 'alert',
        id: alert.id,
        name: alert.name
      },
      severity: 'info',
      success: true,
      context: {}
    });
    
    return c.json({ success: true, alert });
  } catch (error: any) {
    console.error('[Monitoring] Update alert error:', error);
    return c.json({ error: error.message || 'Failed to update alert' }, 500);
  }
});

// Delete alert
app.delete('/make-server-f4a8a6e8/admin/monitoring/alerts/:alertId', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const actor = c.get('adminUser') as any;
    const alertId = c.req.param('alertId');
    
    const success = await monitoring.deleteAlert(tenantId, alertId);
    
    // Log to audit trail
    await auditLogs.logAudit({
      tenantId,
      actor: {
        userId: actor?.id,
        userEmail: actor?.email,
        userName: actor?.name,
        userRole: actor?.role || 'admin'
      },
      action: 'monitoring.alert.delete',
      entity: {
        type: 'alert',
        id: alertId,
        name: `Alert ${alertId}`
      },
      severity: 'warning',
      success,
      context: {}
    });
    
    return c.json({ success });
  } catch (error: any) {
    console.error('[Monitoring] Delete alert error:', error);
    return c.json({ error: error.message || 'Failed to delete alert' }, 500);
  }
});

// Get incidents
app.get('/make-server-f4a8a6e8/admin/monitoring/incidents', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const status = c.req.query('status') as 'open' | 'investigating' | 'resolved' | undefined;
    
    const incidents = await monitoring.getIncidents(tenantId, status);
    
    return c.json({ success: true, incidents });
  } catch (error: any) {
    console.error('[Monitoring] Get incidents error:', error);
    return c.json({ error: error.message || 'Failed to get incidents' }, 500);
  }
});

// Create incident
app.post('/make-server-f4a8a6e8/admin/monitoring/incidents', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const actor = c.get('adminUser') as any;
    const incidentData = await c.req.json();
    
    const incident = await monitoring.createIncident(tenantId, incidentData);
    
    // Log to audit trail
    await auditLogs.logAudit({
      tenantId,
      actor: {
        userId: actor?.id,
        userEmail: actor?.email,
        userName: actor?.name,
        userRole: actor?.role || 'admin'
      },
      action: 'monitoring.incident.create',
      entity: {
        type: 'incident',
        id: incident.id,
        name: incident.title
      },
      metadata: {
        severity: incident.severity,
        affectedServices: incident.affectedServices
      },
      severity: incident.severity === 'critical' ? 'critical' : 'warning',
      success: true,
      context: {}
    });
    
    return c.json({ success: true, incident });
  } catch (error: any) {
    console.error('[Monitoring] Create incident error:', error);
    return c.json({ error: error.message || 'Failed to create incident' }, 500);
  }
});

// Resolve incident
app.post('/make-server-f4a8a6e8/admin/monitoring/incidents/:incidentId/resolve', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const actor = c.get('adminUser') as any;
    const incidentId = c.req.param('incidentId');
    const { note } = await c.req.json().catch(() => ({}));
    
    const incident = await monitoring.resolveIncident(
      tenantId,
      incidentId,
      actor?.email || 'admin',
      note
    );
    
    if (!incident) {
      return c.json({ error: 'Incident not found' }, 404);
    }
    
    // Log to audit trail
    await auditLogs.logAudit({
      tenantId,
      actor: {
        userId: actor?.id,
        userEmail: actor?.email,
        userName: actor?.name,
        userRole: actor?.role || 'admin'
      },
      action: 'monitoring.incident.resolve',
      entity: {
        type: 'incident',
        id: incident.id,
        name: incident.title
      },
      severity: 'info',
      success: true,
      context: {}
    });
    
    return c.json({ success: true, incident });
  } catch (error: any) {
    console.error('[Monitoring] Resolve incident error:', error);
    return c.json({ error: error.message || 'Failed to resolve incident' }, 500);
  }
});

// ==================== END E3.1: MONITORING & ALERTS ====================

// ==================== F1: FINANCIAL & ACCOUNTING SYSTEM ====================
import * as financial from './financial.ts';

// Create invoice
app.post('/make-server-f4a8a6e8/admin/invoices/create', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const actor = c.get('adminUser') as any;
    const data = await c.req.json();
    
    const invoice = await financial.createInvoice(tenantId, {
      ...data,
      createdBy: actor?.email || 'admin'
    });
    
    return c.json({ success: true, invoice });
  } catch (error: any) {
    console.error('[Financial] Create invoice error:', error);
    return c.json({ error: error.message || 'Failed to create invoice' }, 500);
  }
});

// List invoices
app.get('/make-server-f4a8a6e8/admin/invoices', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const status = c.req.query('status') as any;
    const startDate = c.req.query('startDate');
    const endDate = c.req.query('endDate');
    
    const invoices = await financial.listInvoices(tenantId, {
      status,
      startDate,
      endDate
    });
    
    return c.json({ success: true, invoices });
  } catch (error: any) {
    console.error('[Financial] List invoices error:', error);
    return c.json({ error: error.message || 'Failed to list invoices' }, 500);
  }
});

// Get invoice by ID
app.get('/make-server-f4a8a6e8/admin/invoices/:invoiceId', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const invoiceId = c.req.param('invoiceId');
    
    const invoice = await financial.getInvoice(tenantId, invoiceId);
    
    if (!invoice) {
      return c.json({ error: 'Invoice not found' }, 404);
    }
    
    return c.json({ success: true, invoice });
  } catch (error: any) {
    console.error('[Financial] Get invoice error:', error);
    return c.json({ error: error.message || 'Failed to get invoice' }, 500);
  }
});

// Update invoice payment
app.post('/make-server-f4a8a6e8/admin/invoices/:invoiceId/payment', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const invoiceId = c.req.param('invoiceId');
    const payment = await c.req.json();
    
    const invoice = await financial.updateInvoicePayment(tenantId, invoiceId, payment);
    
    if (!invoice) {
      return c.json({ error: 'Invoice not found' }, 404);
    }
    
    return c.json({ success: true, invoice });
  } catch (error: any) {
    console.error('[Financial] Update payment error:', error);
    return c.json({ error: error.message || 'Failed to update payment' }, 500);
  }
});

// Create expense
app.post('/make-server-f4a8a6e8/admin/expenses/create', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const actor = c.get('adminUser') as any;
    const data = await c.req.json();
    
    const expense = await financial.createExpense(tenantId, {
      ...data,
      createdBy: actor?.email || 'admin'
    });
    
    return c.json({ success: true, expense });
  } catch (error: any) {
    console.error('[Financial] Create expense error:', error);
    return c.json({ error: error.message || 'Failed to create expense' }, 500);
  }
});

// List expenses
app.get('/make-server-f4a8a6e8/admin/expenses', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const category = c.req.query('category') as any;
    const status = c.req.query('status') as any;
    const startDate = c.req.query('startDate');
    const endDate = c.req.query('endDate');
    
    const expenses = await financial.listExpenses(tenantId, {
      category,
      status,
      startDate,
      endDate
    });
    
    return c.json({ success: true, expenses });
  } catch (error: any) {
    console.error('[Financial] List expenses error:', error);
    return c.json({ error: error.message || 'Failed to list expenses' }, 500);
  }
});

// Update expense status
app.put('/make-server-f4a8a6e8/admin/expenses/:expenseId/status', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const actor = c.get('adminUser') as any;
    const expenseId = c.req.param('expenseId');
    const { status } = await c.req.json();
    
    const expense = await financial.updateExpenseStatus(
      tenantId,
      expenseId,
      status,
      actor?.email || 'admin'
    );
    
    if (!expense) {
      return c.json({ error: 'Expense not found' }, 404);
    }
    
    return c.json({ success: true, expense });
  } catch (error: any) {
    console.error('[Financial] Update expense status error:', error);
    return c.json({ error: error.message || 'Failed to update expense' }, 500);
  }
});

// Get financial summary
app.get('/make-server-f4a8a6e8/admin/financial/summary', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const period = (c.req.query('period') || 'month') as 'today' | 'week' | 'month' | 'year';
    
    const summary = await financial.getFinancialSummary(tenantId, period);
    
    return c.json({ success: true, summary });
  } catch (error: any) {
    console.error('[Financial] Get summary error:', error);
    return c.json({ error: error.message || 'Failed to get summary' }, 500);
  }
});

// Generate P&L report
app.get('/make-server-f4a8a6e8/admin/financial/reports/profit-loss', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const startDate = c.req.query('startDate') || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const endDate = c.req.query('endDate') || new Date().toISOString();
    
    const report = await financial.generateProfitLossReport(tenantId, startDate, endDate);
    
    return c.json({ success: true, report });
  } catch (error: any) {
    console.error('[Financial] Generate P&L error:', error);
    return c.json({ error: error.message || 'Failed to generate report' }, 500);
  }
});

// Create refund
app.post('/make-server-f4a8a6e8/admin/refunds/create', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const actor = c.get('adminUser') as any;
    const data = await c.req.json();
    
    const refund = await financial.createRefund(tenantId, {
      ...data,
      createdBy: actor?.email || 'admin'
    });
    
    return c.json({ success: true, refund });
  } catch (error: any) {
    console.error('[Financial] Create refund error:', error);
    return c.json({ error: error.message || 'Failed to create refund' }, 500);
  }
});

// List refunds
app.get('/make-server-f4a8a6e8/admin/refunds', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const status = c.req.query('status') as any;
    const invoiceId = c.req.query('invoiceId');
    
    const refunds = await financial.listRefunds(tenantId, {
      status,
      invoiceId
    });
    
    return c.json({ success: true, refunds });
  } catch (error: any) {
    console.error('[Financial] List refunds error:', error);
    return c.json({ error: error.message || 'Failed to list refunds' }, 500);
  }
});

// Process refund
app.post('/make-server-f4a8a6e8/admin/refunds/:refundId/process', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const actor = c.get('adminUser') as any;
    const refundId = c.req.param('refundId');
    
    const refund = await financial.processRefund(
      tenantId,
      refundId,
      actor?.email || 'admin'
    );
    
    if (!refund) {
      return c.json({ error: 'Refund not found' }, 404);
    }
    
    return c.json({ success: true, refund });
  } catch (error: any) {
    console.error('[Financial] Process refund error:', error);
    return c.json({ error: error.message || 'Failed to process refund' }, 500);
  }
});

// ==================== END F1: FINANCIAL & ACCOUNTING ====================

// ==================== F2: GUEST CRM & PROFILES ====================
import * as crm from './crm.ts';

// Create/Update guest profile
app.post('/make-server-f4a8a6e8/admin/crm/guests/upsert', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const data = await c.req.json();
    const profile = await crm.upsertGuestProfile(tenantId, data);
    return c.json({ success: true, profile });
  } catch (error: any) {
    console.error('[CRM] Upsert guest profile error:', error);
    return c.json({ error: error.message || 'Failed to upsert guest' }, 500);
  }
});

// List guest profiles
app.get('/make-server-f4a8a6e8/admin/crm/guests', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const vipStatus = c.req.query('vipStatus') as any;
    const segment = c.req.query('segment');
    const minBookings = c.req.query('minBookings') ? parseInt(c.req.query('minBookings')!) : undefined;
    const searchQuery = c.req.query('search');
    
    const profiles = await crm.listGuestProfiles(tenantId, { vipStatus, segment, minBookings, searchQuery });
    return c.json({ success: true, profiles });
  } catch (error: any) {
    console.error('[CRM] List guests error:', error);
    return c.json({ error: error.message || 'Failed to list guests' }, 500);
  }
});

// Create review
app.post('/make-server-f4a8a6e8/admin/crm/reviews/create', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const data = await c.req.json();
    const review = await crm.createGuestReview(tenantId, data);
    return c.json({ success: true, review });
  } catch (error: any) {
    console.error('[CRM] Create review error:', error);
    return c.json({ error: error.message || 'Failed to create review' }, 500);
  }
});

// List reviews
app.get('/make-server-f4a8a6e8/admin/crm/reviews', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const guestId = c.req.query('guestId');
    const source = c.req.query('source') as any;
    const sentiment = c.req.query('sentiment') as any;
    const responded = c.req.query('responded') === 'true' ? true : c.req.query('responded') === 'false' ? false : undefined;
    
    const reviews = await crm.listReviews(tenantId, { guestId, source, sentiment, responded });
    return c.json({ success: true, reviews });
  } catch (error: any) {
    console.error('[CRM] List reviews error:', error);
    return c.json({ error: error.message || 'Failed to list reviews' }, 500);
  }
});

// Respond to review
app.post('/make-server-f4a8a6e8/admin/crm/reviews/:reviewId/respond', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const actor = c.get('adminUser') as any;
    const reviewId = c.req.param('reviewId');
    const { response } = await c.req.json();
    
    const review = await crm.respondToReview(tenantId, reviewId, response, actor?.email || 'admin');
    return c.json({ success: true, review });
  } catch (error: any) {
    console.error('[CRM] Respond to review error:', error);
    return c.json({ error: error.message || 'Failed to respond' }, 500);
  }
});

// Create campaign
app.post('/make-server-f4a8a6e8/admin/crm/campaigns/create', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const actor = c.get('adminUser') as any;
    const data = await c.req.json();
    
    const campaign = await crm.createCampaign(tenantId, { ...data, createdBy: actor?.email || 'admin' });
    return c.json({ success: true, campaign });
  } catch (error: any) {
    console.error('[CRM] Create campaign error:', error);
    return c.json({ error: error.message || 'Failed to create campaign' }, 500);
  }
});

// List campaigns
app.get('/make-server-f4a8a6e8/admin/crm/campaigns', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const status = c.req.query('status') as any;
    const campaigns = await crm.listCampaigns(tenantId, { status });
    return c.json({ success: true, campaigns });
  } catch (error: any) {
    console.error('[CRM] List campaigns error:', error);
    return c.json({ error: error.message || 'Failed to list campaigns' }, 500);
  }
});

// ==================== END F2: GUEST CRM & PROFILES ====================

// ==================== F3: LEGAL & COMPLIANCE ====================
import * as legal from './legal.ts';

app.post('/make-server-f4a8a6e8/admin/legal/agreements/create', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const data = await c.req.json();
    const agreement = await legal.createGuestAgreement(tenantId, data);
    return c.json({ success: true, agreement });
  } catch (error: any) {
    console.error('[Legal] Create agreement error:', error);
    return c.json({ error: error.message || 'Failed to create agreement' }, 500);
  }
});

app.get('/make-server-f4a8a6e8/admin/legal/agreements', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const agreements = await legal.listAgreements(tenantId);
    return c.json({ success: true, agreements });
  } catch (error: any) {
    console.error('[Legal] List agreements error:', error);
    return c.json({ error: error.message || 'Failed to list agreements' }, 500);
  }
});

app.post('/make-server-f4a8a6e8/admin/legal/licenses/create', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const data = await c.req.json();
    const license = await legal.createLicense(tenantId, data);
    return c.json({ success: true, license });
  } catch (error: any) {
    console.error('[Legal] Create license error:', error);
    return c.json({ error: error.message || 'Failed to create license' }, 500);
  }
});

app.get('/make-server-f4a8a6e8/admin/legal/licenses', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const licenses = await legal.listLicenses(tenantId);
    return c.json({ success: true, licenses });
  } catch (error: any) {
    console.error('[Legal] List licenses error:', error);
    return c.json({ error: error.message || 'Failed to list licenses' }, 500);
  }
});

app.post('/make-server-f4a8a6e8/admin/legal/compliance/create', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const data = await c.req.json();
    const item = await legal.createComplianceItem(tenantId, data);
    return c.json({ success: true, item });
  } catch (error: any) {
    console.error('[Legal] Create compliance item error:', error);
    return c.json({ error: error.message || 'Failed to create item' }, 500);
  }
});

app.get('/make-server-f4a8a6e8/admin/legal/compliance', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const items = await legal.listComplianceItems(tenantId);
    return c.json({ success: true, items });
  } catch (error: any) {
    console.error('[Legal] List compliance items error:', error);
    return c.json({ error: error.message || 'Failed to list items' }, 500);
  }
});

app.post('/make-server-f4a8a6e8/admin/legal/insurance/create', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const data = await c.req.json();
    const policy = await legal.createInsurancePolicy(tenantId, data);
    return c.json({ success: true, policy });
  } catch (error: any) {
    console.error('[Legal] Create insurance error:', error);
    return c.json({ error: error.message || 'Failed to create policy' }, 500);
  }
});

app.get('/make-server-f4a8a6e8/admin/legal/insurance', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const policies = await legal.listInsurancePolicies(tenantId);
    return c.json({ success: true, policies });
  } catch (error: any) {
    console.error('[Legal] List insurance error:', error);
    return c.json({ error: error.message || 'Failed to list policies' }, 500);
  }
});
// ==================== END F3: LEGAL & COMPLIANCE ====================

// ==================== F4: STAFF & OPERATIONS ====================
import * as ops from './operations.ts';

app.post('/make-server-f4a8a6e8/admin/ops/staff/create', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const data = await c.req.json();
    const staff = await ops.createStaffMember(tenantId, data);
    return c.json({ success: true, staff });
  } catch (error: any) {
    console.error('[Ops] Create staff error:', error);
    return c.json({ error: error.message || 'Failed to create staff' }, 500);
  }
});

app.get('/make-server-f4a8a6e8/admin/ops/staff', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const staff = await ops.listStaffMembers(tenantId);
    return c.json({ success: true, staff });
  } catch (error: any) {
    console.error('[Ops] List staff error:', error);
    return c.json({ error: error.message || 'Failed to list staff' }, 500);
  }
});

app.post('/make-server-f4a8a6e8/admin/ops/shifts/create', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const data = await c.req.json();
    const shift = await ops.createShift(tenantId, data);
    return c.json({ success: true, shift });
  } catch (error: any) {
    console.error('[Ops] Create shift error:', error);
    return c.json({ error: error.message || 'Failed to create shift' }, 500);
  }
});

app.get('/make-server-f4a8a6e8/admin/ops/shifts', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const shifts = await ops.listShifts(tenantId);
    return c.json({ success: true, shifts });
  } catch (error: any) {
    console.error('[Ops] List shifts error:', error);
    return c.json({ error: error.message || 'Failed to list shifts' }, 500);
  }
});

app.post('/make-server-f4a8a6e8/admin/ops/inventory/create', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const data = await c.req.json();
    const item = await ops.createInventoryItem(tenantId, data);
    return c.json({ success: true, item });
  } catch (error: any) {
    console.error('[Ops] Create inventory error:', error);
    return c.json({ error: error.message || 'Failed to create item' }, 500);
  }
});

app.get('/make-server-f4a8a6e8/admin/ops/inventory', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const inventory = await ops.listInventory(tenantId);
    return c.json({ success: true, inventory });
  } catch (error: any) {
    console.error('[Ops] List inventory error:', error);
    return c.json({ error: error.message || 'Failed to list inventory' }, 500);
  }
});

app.post('/make-server-f4a8a6e8/admin/ops/maintenance/create', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const data = await c.req.json();
    const request = await ops.createMaintenanceRequest(tenantId, data);
    return c.json({ success: true, request });
  } catch (error: any) {
    console.error('[Ops] Create maintenance error:', error);
    return c.json({ error: error.message || 'Failed to create request' }, 500);
  }
});

app.get('/make-server-f4a8a6e8/admin/ops/maintenance', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const requests = await ops.listMaintenanceRequests(tenantId);
    return c.json({ success: true, requests });
  } catch (error: any) {
    console.error('[Ops] List maintenance error:', error);
    return c.json({ error: error.message || 'Failed to list requests' }, 500);
  }
});
// ==================== END F4: STAFF & OPERATIONS ====================

// ==================== F5: MARKETING & DISTRIBUTION ====================
import * as marketing from './marketing.ts';

app.post('/make-server-f4a8a6e8/admin/marketing/promo/create', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const actor = c.get('adminUser') as any;
    const data = await c.req.json();
    const promo = await marketing.createPromoCode(tenantId, { ...data, createdBy: actor?.email || 'admin' });
    return c.json({ success: true, promo });
  } catch (error: any) {
    console.error('[Marketing] Create promo error:', error);
    return c.json({ error: error.message || 'Failed to create promo' }, 500);
  }
});

app.get('/make-server-f4a8a6e8/admin/marketing/promo', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const promos = await marketing.listPromoCodes(tenantId);
    return c.json({ success: true, promos });
  } catch (error: any) {
    console.error('[Marketing] List promos error:', error);
    return c.json({ error: error.message || 'Failed to list promos' }, 500);
  }
});

app.post('/make-server-f4a8a6e8/public/marketing/promo/validate', async (c) => {
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const { code, bookingDetails } = await c.req.json();
    const result = await marketing.validatePromoCode(tenantId, code, bookingDetails);
    return c.json({ success: true, ...result });
  } catch (error: any) {
    console.error('[Marketing] Validate promo error:', error);
    return c.json({ error: error.message || 'Failed to validate promo' }, 500);
  }
});

app.post('/make-server-f4a8a6e8/admin/marketing/flash/create', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const actor = c.get('adminUser') as any;
    const data = await c.req.json();
    const sale = await marketing.createFlashSale(tenantId, { ...data, createdBy: actor?.email || 'admin' });
    return c.json({ success: true, sale });
  } catch (error: any) {
    console.error('[Marketing] Create flash sale error:', error);
    return c.json({ error: error.message || 'Failed to create sale' }, 500);
  }
});

app.get('/make-server-f4a8a6e8/admin/marketing/flash', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const sales = await marketing.listFlashSales(tenantId);
    return c.json({ success: true, sales });
  } catch (error: any) {
    console.error('[Marketing] List flash sales error:', error);
    return c.json({ error: error.message || 'Failed to list sales' }, 500);
  }
});

app.post('/make-server-f4a8a6e8/admin/marketing/packages/create', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const actor = c.get('adminUser') as any;
    const data = await c.req.json();
    const pkg = await marketing.createPackage(tenantId, { ...data, createdBy: actor?.email || 'admin' });
    return c.json({ success: true, package: pkg });
  } catch (error: any) {
    console.error('[Marketing] Create package error:', error);
    return c.json({ error: error.message || 'Failed to create package' }, 500);
  }
});

app.get('/make-server-f4a8a6e8/admin/marketing/packages', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const packages = await marketing.listPackages(tenantId);
    return c.json({ success: true, packages });
  } catch (error: any) {
    console.error('[Marketing] List packages error:', error);
    return c.json({ error: error.message || 'Failed to list packages' }, 500);
  }
});
// ==================== END F5: MARKETING & DISTRIBUTION ====================

// ==================== ADVANCED: 100% FEATURES ====================
import * as finAdv from './financial_advanced.ts';
import * as crmAdv from './crm_advanced.ts';

// Invoice PDF
app.post('/make-server-f4a8a6e8/admin/financial/invoice/:invoiceId/pdf', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const invoiceId = c.req.param('invoiceId');
    const invoiceKey = `invoice:${tenantId}:${invoiceId}`;
    const invoice = await kv.get(invoiceKey);
    if (!invoice) return c.json({ error: 'Invoice not found' }, 404);
    const html = await finAdv.generateInvoicePDF(tenantId, invoiceId, invoice as any);
    return c.html(html);
  } catch (error: any) {
    return c.json({ error: error.message }, 500);
  }
});

// Bank reconciliation
app.post('/make-server-f4a8a6e8/admin/financial/bank/create', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const data = await c.req.json();
    const transaction = await finAdv.createBankTransaction(tenantId, data);
    return c.json({ success: true, transaction });
  } catch (error: any) {
    return c.json({ error: error.message }, 500);
  }
});

app.get('/make-server-f4a8a6e8/admin/financial/bank', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const transactions = await finAdv.listBankTransactions(tenantId);
    return c.json({ success: true, transactions });
  } catch (error: any) {
    return c.json({ error: error.message }, 500);
  }
});

// Tax reports
app.post('/make-server-f4a8a6e8/admin/financial/tax/report', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const actor = c.get('adminUser') as any;
    const { startDate, endDate } = await c.req.json();
    const report = await finAdv.generateTaxReport(tenantId, startDate, endDate, actor?.email || 'admin');
    return c.json({ success: true, report });
  } catch (error: any) {
    return c.json({ error: error.message }, 500);
  }
});

// Review sync
app.post('/make-server-f4a8a6e8/admin/crm/reviews/sync/:platform', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const platform = c.req.param('platform') as any;
    const syncKey = `review_sync:${tenantId}:${platform}`;
    const syncConfig = await kv.get(syncKey);
    if (!syncConfig) return c.json({ error: 'Sync not configured' }, 404);
    let result = { imported: 0, errors: 0 };
    if (platform === 'booking_com') result = await crmAdv.syncBookingComReviews(tenantId, syncConfig as any);
    return c.json({ success: true, ...result });
  } catch (error: any) {
    return c.json({ error: error.message }, 500);
  }
});

// Campaign analytics
app.get('/make-server-f4a8a6e8/admin/crm/campaigns/:campaignId/analytics', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const campaignId = c.req.param('campaignId');
    const analytics = await crmAdv.getCampaignAnalytics(tenantId, campaignId);
    return c.json({ success: true, analytics });
  } catch (error: any) {
    return c.json({ error: error.message }, 500);
  }
});

// A/B testing
app.post('/make-server-f4a8a6e8/admin/crm/abtest/create', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const actor = c.get('adminUser') as any;
    const data = await c.req.json();
    const test = await crmAdv.createABTestCampaign(tenantId, { ...data, createdBy: actor?.email || 'admin' });
    return c.json({ success: true, test });
  } catch (error: any) {
    return c.json({ error: error.message }, 500);
  }
});

// Referrals
app.post('/make-server-f4a8a6e8/admin/crm/referral/create', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const data = await c.req.json();
    const program = await crmAdv.createReferralProgram(tenantId, data);
    return c.json({ success: true, program });
  } catch (error: any) {
    return c.json({ error: error.message }, 500);
  }
});

// ==================== END ADVANCED ====================

// ==================== INTEGRATIONS & VERIFICATION ====================
import * as integrations from './integrations_complete.ts';
import * as verification from './system_verification.ts';
import * as healthChecks from './health-checks.ts'; // ✅ ENTERPRISE: Health monitoring
import * as rateLimiter from './rate-limiter.ts'; // ✅ ENTERPRISE: Rate limiting

app.get('/make-server-f4a8a6e8/admin/integrations', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const intgs = await integrations.listIntegrations(tenantId);
    return c.json({ success: true, integrations: intgs });
  } catch (error: any) {
    return c.json({ error: error.message }, 500);
  }
});

app.post('/make-server-f4a8a6e8/admin/integrations/upsert', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const data = await c.req.json();
    const integration = await integrations.upsertIntegration(tenantId, data);
    return c.json({ success: true, integration });
  } catch (error: any) {
    return c.json({ error: error.message }, 500);
  }
});

app.get('/make-server-f4a8a6e8/admin/system/verify', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    const health = await verification.runSystemVerification(tenantId);
    return c.json({ success: true, health });
  } catch (error: any) {
    return c.json({ error: error.message }, 500);
  }
});

app.post('/make-server-f4a8a6e8/admin/integrations/initialize', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  try {
    const tenantId = c.get('tenantId') as string || 'villa-prince';
    await integrations.initializeRecommendedIntegrations(tenantId);
    return c.json({ success: true });
  } catch (error: any) {
    return c.json({ error: error.message }, 500);
  }
});

// ==================== END INTEGRATIONS & VERIFICATION ====================

// ==================== HEALTH CHECKS (ENTERPRISE) ====================
// Basic health check (no auth required - for load balancers)
app.get('/health', async (c) => {
  const health = await healthChecks.basicHealth();
  return c.json(health, health.status === 'healthy' ? 200 : 503);
});

// Database health check
app.get('/health/db', async (c) => {
  const health = await healthChecks.databaseHealth();
  return c.json(health, health.status === 'healthy' ? 200 : 503);
});

// KV store health check
app.get('/health/kv', async (c) => {
  const health = await healthChecks.kvHealth();
  return c.json(health, health.status === 'healthy' ? 200 : 503);
});

// External dependencies health check
app.get('/health/deps', async (c) => {
  const health = await healthChecks.dependenciesHealth();
  return c.json(health, health.status === 'healthy' ? 200 : 503);
});

// Full system health check (admin only)
app.get('/make-server-f4a8a6e8/health/full', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  const health = await healthChecks.fullHealth();
  return c.json(health, health.status === 'healthy' ? 200 : 503);
});

// Health metrics (admin only)
app.get('/make-server-f4a8a6e8/health/metrics', async (c) => {
  const guard = await requireAdmin(c);
  if (guard) return guard;
  
  const metrics = await healthChecks.getHealthMetrics();
  return c.json({ success: true, metrics });
});

// ==================== END HEALTH CHECKS ====================

Deno.serve(async (req) => {
  return app.fetch(req);
});