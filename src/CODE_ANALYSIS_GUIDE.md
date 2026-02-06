# 🔍 **CODE ANALYSIS GUIDE**

Once you've downloaded your backend code, here's how to analyze it effectively.

---

## **📂 FILE STRUCTURE**

```
villa-prince-backend/
└── supabase/
    ├── functions/
    │   └── make-server-f4a8a6e8/
    │       ├── index.tsx                    ← START HERE! Main server file (85+ routes)
    │       ├── rate-limiter.ts              ← Rate limiting (6 tiers)
    │       ├── health-checks.ts             ← Health monitoring (6 endpoints)
    │       ├── bulk-operations.ts           ← Bulk operations (4 types)
    │       ├── sla-breach-tracker.ts        ← SLA tracking & analytics
    │       ├── financial-ledger.ts          ← Immutable financial records
    │       ├── audit-logs.ts                ← Audit logging (25+ events)
    │       ├── kv_store.tsx                 ← KV store utilities (PROTECTED)
    │       ├── integrations_complete.ts     ← 19 platform integrations
    │       ├── system_verification.ts       ← 23 health checks
    │       ├── tenant.tsx                   ← Multi-tenant middleware
    │       ├── rbac.ts                      ← Role-based access control
    │       ├── adminTokenManager.ts         ← Admin authentication
    │       ├── backup.ts                    ← Backup & restore
    │       ├── monitoring.ts                ← Real-time monitoring
    │       ├── advanced_analytics.ts        ← Analytics engine
    │       ├── dynamic_pricing.ts           ← AI pricing engine
    │       ├── loyalty.ts                   ← Loyalty program
    │       ├── notifications_enhanced.ts    ← Email/SMS/WhatsApp
    │       ├── abandoned_booking.ts         ← Booking recovery
    │       └── ... (10+ more files)
    ├── migrations/
    │   └── ... (database schema)
    └── config.toml                          ← Supabase config
```

---

## **🗺️ CODE NAVIGATION MAP**

### **1. START: Main Server (`index.tsx`)**

**Lines to check:**
- **Line 1-50:** Imports and setup
- **Line 50-100:** Middleware (CORS, tenant, auth)
- **Line 100-500:** Core booking routes
- **Line 500-1000:** Admin routes
- **Line 1000-2000:** Guest routes
- **Line 2000-3000:** Messaging routes
- **Line 3000-4000:** Payment routes
- **Line 4000-5000:** Housekeeping routes
- **Line 5000-6000:** Analytics routes
- **Line 6000-7000:** Integration routes
- **Line 7000+:** Health checks

**Key sections:**
```typescript
// Authentication middleware (around line 150)
async function requireAuth(c: Context)

// Admin authentication (around line 180)
async function requireAdmin(c: Context)

// Tenant resolution (around line 220)
app.use('*', async (c, next) => {
  // Extracts tenant from subdomain
})

// Your 85+ routes start around line 300
app.post('/make-server-f4a8a6e8/bookings/create', ...)
app.get('/make-server-f4a8a6e8/admin/bookings', ...)
// etc.
```

### **2. Security: Rate Limiting (`rate-limiter.ts`)**

**Key functions:**
```typescript
// Check rate limit (line ~80)
export async function checkRateLimit(
  tenantId: string,
  identifier: string,
  config: { maxRequests: number; windowMs: number }
): Promise<RateLimitResult>

// Middleware (line ~140)
export async function rateLimitMiddleware(c: any, config: ...)

// Presets (line ~40)
export const RateLimits = {
  AUTH: { maxRequests: 5, windowMs: 60000 },
  MESSAGING: { maxRequests: 30, windowMs: 60000 },
  // ...
}
```

**How it works:**
1. Stores request timestamps in KV store
2. Filters out old requests (sliding window)
3. Checks if count exceeds limit
4. Returns 429 if exceeded

### **3. Reliability: Health Checks (`health-checks.ts`)**

**Key functions:**
```typescript
// Basic health (line ~50)
export async function basicHealth(): Promise<HealthStatus>

// Database health (line ~70)
export async function databaseHealth(): Promise<HealthStatus>

// KV store health (line ~120)
export async function kvHealth(): Promise<HealthStatus>

// Full health (line ~230)
export async function fullHealth(): Promise<HealthStatus>
```

**Health status levels:**
- `healthy` - All good (200 OK)
- `degraded` - Slow but working (503)
- `unhealthy` - Critical failure (503)

### **4. Compliance: Audit Logs (`audit-logs.ts`)**

**Key types:**
```typescript
// 25+ audit actions (line ~20)
export type AuditAction = 
  | 'booking.create'
  | 'booking.price.override'
  | 'payment.refund'
  | 'admin.login'
  // ... 21+ more

// Audit entry structure (line ~75)
export interface AuditLogEntry {
  id: string;
  tenantId: string;
  actor: { userId, userName, userRole };
  action: AuditAction;
  entity: { type, id, name };
  changes: { before, after, diff };
  timestamp: string;
  severity: 'info' | 'warning' | 'error' | 'critical';
}
```

**Key functions:**
```typescript
// Log an audit event (line ~150)
export async function logAudit(entry: AuditLogEntry)

// Query audit logs (line ~200)
export async function queryAuditLogs(filters: ...)

// Export to CSV (line ~300)
export async function exportAuditLogs(format: 'csv' | 'json')
```

### **5. Operations: Bulk Operations (`bulk-operations.ts`)**

**Key functions:**
```typescript
// Bulk message guests (line ~50)
export async function bulkMessageGuests(
  tenantId: string,
  userId: string,
  guestIds: string[],
  message: string,
  channel: 'email' | 'sms' | 'whatsapp'
): Promise<BulkOperation>

// Bulk assign housekeeping (line ~100)
export async function bulkAssignHousekeeping(...)

// Bulk close tickets (line ~180)
export async function bulkCloseTickets(...)

// Get operation status (line ~280)
export async function getBulkOperation(...)
```

**Operation tracking:**
```typescript
interface BulkOperation {
  id: string;
  type: 'message' | 'housekeeping' | 'tickets' | 'rooms';
  status: 'pending' | 'processing' | 'completed' | 'failed';
  total: number;
  processed: number;
  succeeded: number;
  failed: number;
  errors: string[];
}
```

### **6. Analytics: SLA Breach Tracker (`sla-breach-tracker.ts`)**

**Key functions:**
```typescript
// Check if ticket breached SLA (line ~80)
export function checkSLABreach(
  createdAt: Date,
  firstResponseAt: Date | null,
  resolvedAt: Date | null,
  config: SLAConfig
)

// Record breach (line ~140)
export async function recordSLABreach(...)

// Get SLA metrics (line ~250)
export async function getSLAMetrics(
  tenantId: string,
  startDate: string,
  endDate: string
): Promise<SLAMetrics>

// Export SLA report (line ~350)
export async function exportSLAReport(...)
```

**SLA configs:**
```typescript
export const DEFAULT_SLA_CONFIGS: SLAConfig[] = [
  { ticketType: 'emergency', priority: 'critical', responseTimeMinutes: 5, resolutionTimeMinutes: 30 },
  { ticketType: 'urgent', priority: 'high', responseTimeMinutes: 15, resolutionTimeMinutes: 120 },
  { ticketType: 'maintenance', priority: 'medium', responseTimeMinutes: 60, resolutionTimeMinutes: 480 },
  // ...
]
```

### **7. Finance: Financial Ledger (`financial-ledger.ts`)**

**Key concepts:**
```typescript
// 8 ledger entry types (line ~20)
export type LedgerEntryType = 
  | 'charge'        // Initial charge
  | 'payment'       // Payment received
  | 'refund'        // Money returned
  | 'adjustment'    // Manual adjustment
  | 'fee'           // Additional fee
  | 'tax'           // Tax applied
  | 'commission'    // Platform commission
  | 'chargeback'    // Payment disputed

// Ledger entry (line ~40)
export interface LedgerEntry {
  id: string;
  type: LedgerEntryType;
  amount: number;
  currency: 'USD' | 'ZWL';
  debitAccount: string;  // Double-entry bookkeeping
  creditAccount: string;
  status: 'pending' | 'posted' | 'reconciled' | 'voided';
  // ... immutable timestamps
}
```

**Key functions:**
```typescript
// Create entry (line ~100) - APPEND ONLY!
export async function createLedgerEntry(...)

// Calculate balance (line ~250)
export async function calculateBalance(...)

// Reconcile with bank (line ~320)
export async function reconcileLedgerEntry(...)

// Quick helpers (line ~380)
export async function recordCharge(...)
export async function recordPayment(...)
export async function recordRefund(...)
```

---

## **🔬 ANALYSIS CHECKLIST**

### **✅ Code Quality:**
- [ ] Check error handling (all try-catch blocks)
- [ ] Check input validation
- [ ] Check rate limiting implementation
- [ ] Check security (no exposed secrets)
- [ ] Check database queries (no SQL injection)

### **✅ Architecture:**
- [ ] Understand routing structure
- [ ] Review middleware chain
- [ ] Check tenant isolation
- [ ] Review RBAC implementation
- [ ] Understand KV store usage

### **✅ Performance:**
- [ ] Check database query optimization
- [ ] Review caching strategy
- [ ] Check response times
- [ ] Review rate limiting thresholds
- [ ] Check memory usage patterns

### **✅ Security:**
- [ ] Review authentication flow
- [ ] Check authorization rules
- [ ] Verify audit logging coverage
- [ ] Review rate limiting
- [ ] Check CORS configuration

### **✅ Compliance:**
- [ ] Verify audit log completeness
- [ ] Check GDPR compliance
- [ ] Review financial ledger immutability
- [ ] Check data retention policies
- [ ] Verify export capabilities

---

## **🧪 TESTING LOCALLY**

### **1. Install Dependencies:**
```bash
cd villa-prince-backend
npm install
```

### **2. Set Environment Variables:**
```bash
# Copy from Supabase dashboard
cp .env.example .env

# Edit .env and add:
SUPABASE_URL=https://mhqrcfarxluqflcrekvv.supabase.co
SUPABASE_ANON_KEY=eyJhbGc...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc... (get from dashboard)
RESEND_API_KEY=re_...
AFRICAS_TALKING_API_KEY=...
AFRICAS_TALKING_USERNAME=...
```

### **3. Run Locally:**
```bash
# Start Edge Functions locally
supabase functions serve make-server-f4a8a6e8

# Your API will be at:
# http://localhost:54321/functions/v1/make-server-f4a8a6e8
```

### **4. Test Endpoints:**
```bash
# Test health check
curl http://localhost:54321/functions/v1/health

# Test auth (should fail without token)
curl http://localhost:54321/functions/v1/make-server-f4a8a6e8/admin/bookings

# Test with valid token
curl -H "Authorization: Bearer YOUR_TOKEN" \
  http://localhost:54321/functions/v1/make-server-f4a8a6e8/admin/bookings
```

---

## **📊 KEY METRICS TO ANALYZE**

### **Code Metrics:**
- **Total Lines:** ~8,000+ lines
- **Total Files:** 25+ files
- **Total Routes:** 85+ endpoints
- **Integrations:** 19 platforms
- **Health Checks:** 23 checks

### **Performance Targets:**
- **Health Check Response:** < 100ms
- **Database Query:** < 200ms
- **API Response:** < 500ms
- **Rate Limit Check:** < 50ms

### **Security Metrics:**
- **Rate Limits:** 6 tiers
- **Audit Events:** 25+ types
- **RBAC Roles:** 6 roles
- **Auth Methods:** JWT + Session

---

## **🎓 LEARNING PATH**

### **Beginner (1-2 hours):**
1. Read `index.tsx` overview
2. Understand routing structure
3. Check authentication flow
4. Review basic endpoints

### **Intermediate (3-5 hours):**
1. Analyze rate limiting
2. Understand audit logging
3. Review financial ledger
4. Study bulk operations

### **Advanced (1-2 days):**
1. Deep dive into integrations
2. Analyze SLA tracking
3. Review monitoring system
4. Understand multi-tenancy

---

## **🛠️ RECOMMENDED TOOLS**

### **Code Analysis:**
- **VS Code** - Best for TypeScript
- **WebStorm** - Great for debugging
- **Cursor** - AI-powered analysis

### **Database:**
- **Supabase Studio** - https://supabase.com/dashboard
- **DBeaver** - Database client

### **API Testing:**
- **Postman** - API testing
- **Insomnia** - Alternative to Postman
- **curl** - Command line

### **Monitoring:**
- **Supabase Logs** - Built-in logging
- **Sentry** - Error tracking (integrate later)
- **LogRocket** - Session replay

---

## **🚀 NEXT STEPS**

1. **Download the code** (use the scripts above)
2. **Open in VS Code**
3. **Start with `index.tsx`**
4. **Follow the imports** to understand flow
5. **Run locally** to test
6. **Modify and deploy** when ready!

---

**Happy analyzing! 🔍**
