# 🏗️ Multi-Tenant Migration Guide

## 🎉 STATUS: PHASE 2 COMPLETE (All Villa Keys Migrated!)

**What's Done:**
- ✅ **PHASE 1:** Tenant middleware installed
- ✅ **PHASE 2:** All 54 villa:* operations migrated to kvTenant
- ✅ Tenant-aware `getByPrefixWithKeysTenant()` helper added
- ✅ Zero breaking changes (legacy fallback active)

**Current State:**
- ✅ All new writes go to `t:<tenantId>:villa:*` keys
- ✅ Legacy-read fallback ENABLED for `villa-prince` tenant
- ✅ Production site continues working (reads legacy keys via fallback)
- 🚀 **READY FOR PHASE 3:** Bootstrap Villa Prince tenant

---

## 📊 KEY PATTERN INVENTORY (113 operations across 12 patterns)

### **Villa Prince Production Keys** (54 operations - MUST MIGRATE)

| **Pattern** | **Count** | **Purpose** | **Priority** |
|-------------|-----------|-------------|--------------|
| `villa:booking:${id}` | 18 | Booking records | 🔴 CRITICAL |
| `villa:booking:email:${email}:${id}` | 3 | Email index | 🔴 CRITICAL |
| `villa:payment:${id}` | 6 | Paynow payments | 🔴 CRITICAL |
| `villa:guest:session:${token}` | 6 | Guest auth | 🔴 CRITICAL |
| `villa:guest:otp:${email}` | 8 | OTP records | 🔴 CRITICAL |
| `villa:otp:ip:${ip}` | 3 | IP throttle | 🔴 CRITICAL |
| `villa:admin:session:${token}` | 3 | Admin auth | 🟡 HIGH |
| `villa:availability:${room}:${date}` | 4 | Date blocks | 🟡 HIGH |
| `villa:review:${roomId}:${id}` | 3 | Reviews | 🟢 MEDIUM |

### **Deprecated/Unused Keys** (49 operations - SKIP)

| **Pattern** | **Count** | **Purpose** | **Status** |
|-------------|-----------|-------------|------------|
| `profile:${userId}` | 10 | User profiles | ⚠️ OPTIONAL |
| `service:*` | 7 | Service records | ❌ UNUSED |
| `invoice:*` | 9 | Invoice records | ❌ UNUSED |
| `ticket:*` | 6 | Support tickets | ❌ UNUSED |
| `ticket_reply:*` | 2 | Ticket replies | ❌ UNUSED |
| `activity:*` | 5 | Activity logs | ❌ UNUSED |
| `notification:*` | 2 | User notifications | ❌ UNUSED |
| `product:*` | 6 | Product catalog | ❌ UNUSED |
| `user:*` | 3 | User accounts | ❌ UNUSED |

### **Special Helpers**

| **Helper** | **Count** | **Purpose** | **Action** |
|-----------|-----------|-------------|------------|
| `getByPrefixWithKeys()` | 3 usages | Returns {key, value} pairs | Create tenant-aware version |

**Total Operations:** 113 (54 migrate + 10 optional + 49 skip)

---

## 🎯 MIGRATION STRATEGY (Zero Downtime)

### **Phase 1: Infrastructure (✅ COMPLETE)**
- [x] Install tenant middleware
- [x] Add kvTenant wrapper with fallback
- [x] Add platform admin endpoints

### **Phase 2: Mechanical Migration (READY TO START)**
**Goal:** Convert all `kv.*` calls to `kvTenant.*` calls

**Find/Replace Rules:**
```typescript
// BEFORE                          // AFTER
await kv.set(                  →  await kvTenant.set(c,
await kv.get(                  →  await kvTenant.get(c,
await kv.del(                  →  await kvTenant.del(c,
await kv.mset(                 →  await kvTenant.mset(c,
await kv.mget(                 →  await kvTenant.mget(c,
await kv.mdel(                 →  await kvTenant.mdel(c,
await kv.getByPrefix(          →  await kvTenant.getByPrefix(c,
```

**IMPORTANT:** Keep the legacy key strings unchanged:
```typescript
// ✅ CORRECT
await kvTenant.set(c, `villa:booking:${bookingId}`, booking);

// ❌ WRONG (don't manually add tenant prefix)
await kvTenant.set(c, `t:villa-prince:villa:booking:${bookingId}`, booking);
```

**Modules to Migrate (in order):**

1. **Auth & Sessions** (Lines 600-650, 1200-1425, 1490-1510, 1835-1840)
   - `villa:admin:session:*`
   - `villa:guest:session:*`
   - `villa:guest:otp:*`
   - `villa:otp:ip:*`

2. **Bookings** (Lines 927, 999-1004, 1038-1040, 1405-1414, 1435-1475, 1499-1505, 1851-1855, 1944-1950, 1988-1990)
   - `villa:booking:*`
   - `villa:booking:email:*`

3. **Payments** (Lines 2034-2098, 2172-2190)
   - `villa:payment:*`

4. **Availability** (Lines 681-740, 926-930)
   - `villa:availability:*`

5. **Reviews** (Lines 752-755, 898-900)
   - `villa:review:*`

6. **Profiles** (Lines 61-62, 87-88, 112-113, 523-524, 547-548, 583-584, 2235-2250, 2657-2660)
   - `profile:*`

### **Phase 3: Bootstrap Villa Prince** (ONE-TIME SETUP)

**Test Locally First:**
```bash
curl -X POST http://localhost:54321/functions/v1/make-server-f4a8a6e8/platform/tenant/bootstrap \
  -H "Content-Type: application/json" \
  -d '{
    "tenantId": "villaprince",
    "name": "Villa Prince",
    "vertical": "hospitality",
    "currency": "USD",
    "theme": {
      "brandName": "Villa Prince",
      "primary": "#0E2F2B",
      "accent": "#C9A45C"
    }
  }'
```

**Then Production:**
```bash
curl -X POST https://mhqrcfarxluqflcrekvv.supabase.co/functions/v1/make-server-f4a8a6e8/platform/tenant/bootstrap \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <ANON_KEY>" \
  -d '{
    "tenantId": "villaprince",
    "name": "Villa Prince",
    "vertical": "hospitality",
    "currency": "USD",
    "theme": {
      "brandName": "Villa Prince",
      "primary": "#0E2F2B",
      "accent": "#C9A45C"
    }
  }'
```

### **Phase 4: Testing & Validation**

**Verify Tenant Resolution:**
```bash
# Should return { tenantId: "villaprince", config: {...} }
curl https://villaprince.atyourservice.cloud/functions/v1/make-server-f4a8a6e8/platform/tenant/me

# Legacy should work (falls back to villa-prince)
curl https://mhqrcfarxluqflcrekvv.supabase.co/functions/v1/make-server-f4a8a6e8/platform/tenant/me
```

**Test Key Scenarios:**
1. ✅ Create booking on villaprince.atyourservice.cloud
2. ✅ Verify booking writes to `t:villaprince:villa:booking:*`
3. ✅ Verify legacy site still reads old `villa:booking:*` keys
4. ✅ Guest login/OTP flow
5. ✅ Admin panel bookings list
6. ✅ Payment initiation/webhook

### **Phase 5: Data Migration (Optional)**

**Only needed if you want to:**
- Clean up old keys
- Disable legacy-read fallback
- Prepare for multi-tenant launch

**Migration Script Pattern:**
```typescript
// Copy all villa:* keys to t:villa-prince:villa:* keys
const legacyKeys = await kv.getByPrefix('villa:');
for (const key of legacyKeys) {
  const value = await kv.get(key);
  await kv.set(`t:villa-prince:${key}`, value);
}

// Verify counts match
const legacyCount = (await kv.getByPrefix('villa:')).length;
const tenantCount = (await kv.getByPrefix('t:villa-prince:villa:')).length;
console.log({ legacyCount, tenantCount });

// Later, delete legacy keys (ONLY after full verification)
// await kv.mdel(legacyKeys);
```

---

## 🚀 NEXT ACTIONS

### **Immediate (Now):**
1. Run Phase 2 migration (mechanical kv → kvTenant replacements)
2. Bootstrap Villa Prince tenant (Phase 3)
3. Test all critical flows (Phase 4)

### **Before Multi-Tenant Launch:**
1. Secure `/platform/tenant/bootstrap` endpoint (require platform admin auth)
2. Add tenant-level rate limits
3. Consider data migration (Phase 5) if you want to disable legacy fallback

### **Multi-Tenant Workflow (Future):**
1. Client signs up → creates subdomain
2. You call `/platform/tenant/bootstrap` with their config
3. They get `{client}.atyourservice.cloud`
4. All their data isolated under `t:{client}:*`

---

## 🔒 SECURITY NOTES

**Current State (Development-Friendly):**
- ✅ Tenant isolation via KV keys
- ✅ Legacy fallback prevents breaking production
- ⚠️ Bootstrap endpoint is OPEN (no auth)

**Before Production Multi-Tenant:**
- [ ] Add platform admin role/session check to bootstrap endpoint
- [ ] Add tenant quota limits (max bookings, storage, etc.)
- [ ] Add tenant-level rate limiting (beyond IP throttle)
- [ ] Consider encrypting sensitive tenant config
- [ ] Add audit logs for cross-tenant access attempts

---

## 📝 EXAMPLE: BEFORE/AFTER

### **Booking Create (BEFORE):**
```typescript
await kv.set(`villa:booking:${bookingId}`, booking);
await kv.set(`villa:booking:email:${email}:${bookingId}`, { bookingId });
```

### **Booking Create (AFTER):**
```typescript
await kvTenant.set(c, `villa:booking:${bookingId}`, booking);
await kvTenant.set(c, `villa:booking:email:${email}:${bookingId}`, { bookingId });
```

**What Changed:**
- `kv.set` → `kvTenant.set(c, ...)`
- Added `c` (Context) parameter
- Key string stays the same

**What Happens Under the Hood:**
- Request to `villaprince.atyourservice.cloud` → `tenantId = "villaprince"`
- `kvTenant.set(c, "villa:booking:123", {...})` → writes to `t:villaprince:villa:booking:123`
- Legacy site → `tenantId = "villa-prince"` → reads from `t:villa-prince:villa:booking:123` OR falls back to `villa:booking:123`

---

## 🎯 SUCCESS CRITERIA

**Phase 2 Complete When:**
- [ ] All 60 `kv.*` calls replaced with `kvTenant.*`
- [ ] No direct `kv.*` imports in route handlers (except admin utils)
- [ ] Code compiles without errors

**Phase 3 Complete When:**
- [ ] Villa Prince tenant config exists in KV
- [ ] `/platform/tenant/me` returns correct config for villaprince subdomain

**Phase 4 Complete When:**
- [ ] Full booking flow works on `villaprince.atyourservice.cloud`
- [ ] Guest dashboard works (OTP, sessions, bookings)
- [ ] Admin panel works (sessions, booking management)
- [ ] Payment webhooks update correct tenant keys
- [ ] Legacy site still works (fallback reads succeed)

**Ready for Multi-Tenant Launch When:**
- [ ] All phases complete
- [ ] Bootstrap endpoint secured
- [ ] Tenant limits implemented
- [ ] Documentation for onboarding new clients

---

## 🆘 TROUBLESHOOTING

**Symptom:** Booking not found after creation
- **Cause:** Write to tenant key, read from wrong tenant
- **Fix:** Check `c.get("tenantId")` in both read/write handlers

**Symptom:** OTP not working
- **Cause:** Session key mismatch (tenant scoping)
- **Fix:** Verify OTP write/read use same tenant

**Symptom:** Legacy site broken
- **Cause:** Legacy fallback disabled OR wrong DEFAULT_TENANT_ID
- **Fix:** Set `LEGACY_READ_FALLBACK_ENABLED = true` in `tenant.tsx`

**Symptom:** Subdomain returns DEFAULT tenant instead of custom
- **Cause:** DNS not configured OR subdomain normalization issue
- **Fix:** Check `ROOT_DOMAIN` in `tenant.tsx` matches your DNS

---

## 📚 REFERENCE

**Files Modified:**
- `/supabase/functions/server/tenant.tsx` (NEW)
- `/supabase/functions/server/index.tsx` (imports + middleware + endpoints)

**Files To Migrate:**
- `/supabase/functions/server/index.tsx` (~60 KV operations)

**Files NOT Touched:**
- `/supabase/functions/server/kv_store.tsx` (protected)
- `/supabase/functions/server/paynow.tsx` (no KV operations)
- `/supabase/functions/server/email-service.tsx` (no KV operations)
- `/supabase/functions/server/pdf-invoice.tsx` (no KV operations)

---

**Last Updated:** January 20, 2026  
**Migration Status:** Phase 1 Complete, Phase 2 Ready