# 🔍 COMPLETE KEY PATTERN INVENTORY

## 📊 ALL KEY PREFIXES (113 Total KV Operations)

### **Villa Prince Production Keys** (Villa-specific, tenant-scope these)

| **Pattern** | **Count** | **Purpose** | **Priority** | **Line References** |
|-------------|-----------|-------------|--------------|---------------------|
| `villa:booking:${id}` | 18 | Primary booking records | 🔴 CRITICAL | 1001, 1005, 1040, 1414, 1463, 1475, 1502, 1535, 1853, 1990, 2047, 2100, 2188 |
| `villa:booking:email:${email}:${id}` | 3 | Guest booking index | 🔴 CRITICAL | 1005, 1407, 1441 filter |
| `villa:payment:${id}` | 6 | Paynow payment tracking | 🔴 CRITICAL | 2036, 2078, 2094, 2174, 2176 |
| `villa:guest:session:${token}` | 6 | Guest auth sessions (7-day) | 🔴 CRITICAL | 1377, 1399, 1493, 1837 |
| `villa:guest:otp:${email}` | 8 | OTP verification records | 🔴 CRITICAL | 1210, 1213, 1258, 1315, 1322, 1350, 1364, 1383 |
| `villa:otp:ip:${ip}` | 3 | IP-based rate limiting | 🔴 CRITICAL | 1147, 1150, 1157, 1174 |
| `villa:admin:session:${token}` | 3 | Admin sessions (12-hour) | 🟡 HIGH | 603, 621, 643 |
| `villa:availability:${room}:${date}:${number}` | 4 | Manual availability blocks | 🟡 HIGH | 716, 741, 928, 681 query |
| `villa:review:${roomId}:${id}` | 3 | Room reviews | 🟢 MEDIUM | 754, 900 |

**Villa Keys Subtotal:** 54 operations  
**Migration Strategy:** All `villa:*` keys → scope under tenant

---

### **Legacy Demo/Unused Keys** (Non-villa features, consider deprecating)

| **Pattern** | **Count** | **Purpose** | **Status** | **Line References** |
|-------------|-----------|-------------|------------|---------------------|
| `profile:${userId}` | 10 | User profiles (admin/client) | ⚠️ LEGACY | 63, 89, 114, 525, 549, 585, 2237, 2249, 2252, 2659, 2697, 2929, 2956 |
| `service:${userId}:${id}` | 7 | Service records | ⚠️ UNUSED | 399, 2269, 2285, 2327, 2329, 2602, 2839 query |
| `invoice:${userId}:${id}` | 9 | Invoice records | ⚠️ UNUSED | 403, 2295, 2734, 2788, 2838 query, 2953, 2981, 2992, 3059 |
| `ticket:${userId}:${id}` | 6 | Support tickets | ⚠️ UNUSED | 420, 2621, 2633, 2675, 2713, 2719, 2837 query, 2926 query |
| `ticket_reply:${ticketId}:${id}` | 2 | Ticket replies | ⚠️ UNUSED | 2640, 2710 |
| `activity:${timestamp}(:${userId})?` | 5 | Activity logs | ⚠️ UNUSED | 559, 2678, 2875 query, 3063, 3128 |
| `notification:${userId}:${id}` | 2 | User notifications | ⚠️ UNUSED | 435, 2818 query |
| `product:${id}` | 6 | Product catalog | ⚠️ UNUSED | 483, 2766 query, 2778, 3154 query, 3172, 3179 |
| `user:${id}` | 3 | User accounts | ⚠️ UNUSED | 3028 query, 3088 query, 3116 |

**Legacy Keys Subtotal:** 50 operations  
**Migration Strategy:** 
- Keep `profile:*` for admin system (migrate if multi-tenant admin needed)
- Deprecate all others (invoice/ticket/service/product not used in Villa Prince)

---

### **Special Cases**

#### **1. `getByPrefixWithKeys()` Helper (3 usages)**
Custom helper that returns `{key, value}` instead of just `value`:

**Lines:** 36 (definition), 929 (availability check), 1437 (admin bookings), 1946 (recent bookings)

**Migration Required:**
```typescript
// BEFORE
const bookings = await getByPrefixWithKeys('villa:booking:');

// AFTER (create tenant-aware version)
async function getByPrefixWithKeysTenant(c: Context, prefix: string) {
  const tid = c.get("tenantId") as string || DEFAULT_TENANT_ID;
  const scopedPrefix = `t:${tid}:${prefix}`;
  
  // Try tenant-scoped first
  let { data } = await supabase
    .from("kv_store_f4a8a6e8")
    .select("key, value")
    .like("key", `${scopedPrefix}%`);
  
  // Fallback to legacy for DEFAULT tenant
  if ((!data || data.length === 0) && tid === DEFAULT_TENANT_ID) {
    const legacy = await supabase
      .from("kv_store_f4a8a6e8")
      .select("key, value")
      .like("key", `${prefix}%`);
    data = legacy.data;
  }
  
  return data || [];
}

const bookings = await getByPrefixWithKeysTenant(c, 'villa:booking:');
```

---

## 🎯 MIGRATION PRIORITY MATRIX

### **Phase 2A: Critical Path (Must Migrate First)**
**Impact:** Breaks guest bookings/payments if wrong tenant
**Operations:** 44

| **Module** | **Operations** | **Lines** |
|-----------|---------------|-----------|
| **Bookings Core** | 18 | 1001, 1040, 1414, 1463, 1475, 1502, 1535, 1853, 1990, 2047, 2100, 2188 |
| **Booking Email Index** | 3 | 1005, 1407 |
| **Payments** | 6 | 2036, 2078, 2094, 2174, 2176 |
| **Guest Auth** | 6 | 1377, 1399, 1493, 1837 |
| **Guest OTP** | 8 | 1213, 1258, 1315, 1322, 1350, 1364, 1383 |
| **IP Throttle** | 3 | 1150, 1157, 1174 |

### **Phase 2B: High Priority (Should Migrate)**
**Impact:** Admin panel / availability management
**Operations:** 7

| **Module** | **Operations** | **Lines** |
|-----------|---------------|-----------|
| **Admin Auth** | 3 | 603, 621, 643 |
| **Availability** | 4 | 716, 741, 928 |

### **Phase 2C: Medium Priority (Can Migrate)**
**Impact:** Reviews / profiles
**Operations:** 13

| **Module** | **Operations** | **Lines** |
|-----------|---------------|-----------|
| **Reviews** | 3 | 754, 900 |
| **Profiles** | 10 | 63, 89, 114, 525, 549, 585, 2237, 2249, 2252, 2659 |

### **Phase 2D: Skip (Deprecated Features)**
**Impact:** None (unused code from demo)
**Operations:** 49

- `service:*` (7 ops)
- `invoice:*` (9 ops)
- `ticket:*` (6 ops)
- `ticket_reply:*` (2 ops)
- `activity:*` (5 ops)
- `notification:*` (2 ops)
- `product:*` (6 ops)
- `user:*` (3 ops)

**Recommendation:** Leave as-is (not used by Villa Prince)

---

## 📋 PRECISE MIGRATION CHECKLIST

### **✅ STEP 1: Add Tenant-Aware Helper (NEW)**

Add this after the existing `getByPrefixWithKeys` helper (~line 50):

```typescript
// ==================== TENANT-AWARE HELPER ====================
async function getByPrefixWithKeysTenant(c: Context, prefix: string): Promise<Array<{key: string, value: any}>> {
  const tid = (c.get("tenantId") as string) || DEFAULT_TENANT_ID;
  const scopedPrefix = `t:${tid}:${prefix}`;
  
  // Try tenant-scoped first
  const { data: primaryData, error: primaryError } = await supabase
    .from("kv_store_f4a8a6e8")
    .select("key, value")
    .like("key", `${scopedPrefix}%`);
  
  if (primaryError) {
    console.error('Error in getByPrefixWithKeysTenant:', primaryError);
  }
  
  // If found data, return it
  if (primaryData && primaryData.length > 0) {
    return primaryData;
  }
  
  // Fallback to legacy for DEFAULT tenant only
  if (tid === DEFAULT_TENANT_ID) {
    const { data: legacyData, error: legacyError } = await supabase
      .from("kv_store_f4a8a6e8")
      .select("key, value")
      .like("key", `${prefix}%`);
    
    if (legacyError) {
      console.error('Error in legacy fallback:', legacyError);
      return [];
    }
    
    return legacyData || [];
  }
  
  return [];
}
// ==================== END TENANT-AWARE HELPER ====================
```

---

### **✅ STEP 2: Migrate Critical Path (Phase 2A)**

**Find/Replace Pattern:**
```typescript
// SIMPLE OPERATIONS
kv.set(          → kvTenant.set(c,
kv.get(          → kvTenant.get(c,
kv.del(          → kvTenant.del(c,
kv.getByPrefix(  → kvTenant.getByPrefix(c,

// SPECIAL CASE: getByPrefixWithKeys
getByPrefixWithKeys('villa:booking:')  → getByPrefixWithKeysTenant(c, 'villa:booking:')
```

**Line-by-Line Checklist:**

#### **Bookings Module (Lines 929-1535)**
- [ ] Line 929: `getByPrefixWithKeys('villa:booking:')` → `getByPrefixWithKeysTenant(c, 'villa:booking:')`
- [ ] Line 1001: `kv.set(\`villa:booking:${bookingId}\`, booking)` → `kvTenant.set(c, \`villa:booking:${bookingId}\`, booking)`
- [ ] Line 1005: `kv.set(\`villa:booking:email:...` → `kvTenant.set(c, \`villa:booking:email:...`
- [ ] Line 1040: `kv.get(\`villa:booking:${bookingId}\`)` → `kvTenant.get(c, \`villa:booking:${bookingId}\`)`
- [ ] Line 1407: `kv.getByPrefix(\`villa:booking:email:...` → `kvTenant.getByPrefix(c, \`villa:booking:email:...`
- [ ] Line 1414: `kv.get(\`villa:booking:${bookingId}\`)` → `kvTenant.get(c, \`villa:booking:${bookingId}\`)`
- [ ] Line 1437: `getByPrefixWithKeys('villa:booking:')` → `getByPrefixWithKeysTenant(c, 'villa:booking:')`
- [ ] Line 1463: `kv.get(\`villa:booking:${bookingId}\`)` → `kvTenant.get(c, \`villa:booking:${bookingId}\`)`
- [ ] Line 1475: `kv.set(\`villa:booking:${bookingId}\`, updatedBooking)` → `kvTenant.set(c, \`villa:booking:${bookingId}\`, updatedBooking)`
- [ ] Line 1502: `kv.get(bookingKey)` → `kvTenant.get(c, bookingKey)`
- [ ] Line 1535: `kv.set(bookingKey, updated)` → `kvTenant.set(c, bookingKey, updated)`

#### **Guest OTP Module (Lines 1147-1383)**
- [ ] Line 1150: `kv.get(ipKey)` → `kvTenant.get(c, ipKey)`
- [ ] Line 1157: `kv.set(ipKey, ...)` → `kvTenant.set(c, ipKey, ...)`
- [ ] Line 1174: `kv.set(ipKey, ...)` → `kvTenant.set(c, ipKey, ...)`
- [ ] Line 1213: `kv.get(otpKey)` → `kvTenant.get(c, otpKey)`
- [ ] Line 1258: `kv.set(otpKey, ...)` → `kvTenant.set(c, otpKey, ...)`
- [ ] Line 1315: `kv.get(otpKey)` → `kvTenant.get(c, otpKey)`
- [ ] Line 1322: `kv.del(otpKey)` → `kvTenant.del(c, otpKey)`
- [ ] Line 1350: `kv.set(otpKey, ...)` → `kvTenant.set(c, otpKey, ...)`
- [ ] Line 1364: `kv.set(otpKey, ...)` → `kvTenant.set(c, otpKey, ...)`
- [ ] Line 1377: `kv.set(\`villa:guest:session:...` → `kvTenant.set(c, \`villa:guest:session:...`
- [ ] Line 1383: `kv.del(otpKey)` → `kvTenant.del(c, otpKey)`

#### **Guest Session Module (Lines 1399-1837)**
- [ ] Line 1399: `kv.get(\`villa:guest:session:${token}\`)` → `kvTenant.get(c, \`villa:guest:session:${token}\`)`
- [ ] Line 1493: `kv.get(\`villa:guest:session:${token}\`)` → `kvTenant.get(c, \`villa:guest:session:${token}\`)`
- [ ] Line 1837: `kv.get(\`villa:guest:session:${token}\`)` → `kvTenant.get(c, \`villa:guest:session:${token}\`)`

#### **Recent Bookings (Line 1946)**
- [ ] Line 1946: `getByPrefixWithKeys('villa:booking:')` → `getByPrefixWithKeysTenant(c, 'villa:booking:')`

#### **Booking Details (Lines 1853-1990)**
- [ ] Line 1853: `kv.get(\`villa:booking:${bookingId}\`)` → `kvTenant.get(c, \`villa:booking:${bookingId}\`)`
- [ ] Line 1990: `kv.get(\`villa:booking:${bookingId}\`)` → `kvTenant.get(c, \`villa:booking:${bookingId}\`)`

#### **Payments Module (Lines 2036-2188)**
- [ ] Line 2036: `kv.set(\`villa:payment:${bookingId}\`, ...)` → `kvTenant.set(c, \`villa:payment:${bookingId}\`, ...)`
- [ ] Line 2047: `kv.set(\`villa:booking:${bookingId}\`, ...)` → `kvTenant.set(c, \`villa:booking:${bookingId}\`, ...)`
- [ ] Line 2078: `kv.get(\`villa:payment:${bookingId}\`)` → `kvTenant.get(c, \`villa:payment:${bookingId}\`)`
- [ ] Line 2094: `kv.set(\`villa:payment:${bookingId}\`, updatedPayment)` → `kvTenant.set(c, \`villa:payment:${bookingId}\`, updatedPayment)`
- [ ] Line 2098: `kv.get(\`villa:booking:${bookingId}\`)` → `kvTenant.get(c, \`villa:booking:${bookingId}\`)`
- [ ] Line 2100: `kv.set(\`villa:booking:${bookingId}\`, ...)` → `kvTenant.set(c, \`villa:booking:${bookingId}\`, ...)`
- [ ] Line 2174: `kv.get(\`villa:payment:${reference}\`)` → `kvTenant.get(c, \`villa:payment:${reference}\`)`
- [ ] Line 2176: `kv.set(\`villa:payment:${reference}\`, ...)` → `kvTenant.set(c, \`villa:payment:${reference}\`, ...)`
- [ ] Line 2186: `kv.get(\`villa:booking:${reference}\`)` → `kvTenant.get(c, \`villa:booking:${reference}\`)`
- [ ] Line 2188: `kv.set(\`villa:booking:${reference}\`, ...)` → `kvTenant.set(c, \`villa:booking:${reference}\`, ...)`

**Phase 2A Total:** 44 operations

---

### **✅ STEP 3: Migrate High Priority (Phase 2B)**

#### **Admin Auth (Lines 603-643)**
- [ ] Line 603: `kv.get(\`villa:admin:session:${token}\`)` → `kvTenant.get(c, \`villa:admin:session:${token}\`)`
- [ ] Line 621: `kv.set(\`villa:admin:session:${token}\`, ...)` → `kvTenant.set(c, \`villa:admin:session:${token}\`, ...)`
- [ ] Line 643: `kv.del(\`villa:admin:session:${token}\`)` → `kvTenant.del(c, \`villa:admin:session:${token}\`)`

#### **Availability (Lines 681-928)**
- [ ] Line 716: `kv.set(\`villa:availability:...` → `kvTenant.set(c, \`villa:availability:...`
- [ ] Line 741: `kv.del(\`villa:availability:...` → `kvTenant.del(c, \`villa:availability:...`
- [ ] Line 928: `kv.get(\`villa:availability:...` → `kvTenant.get(c, \`villa:availability:...`

**Phase 2B Total:** 7 operations

---

### **✅ STEP 4: Migrate Reviews (Phase 2C)**

#### **Reviews (Lines 754-900)**
- [ ] Line 754: `kv.getByPrefix(\`villa:review:${roomId}:\`)` → `kvTenant.getByPrefix(c, \`villa:review:${roomId}:\`)`
- [ ] Line 900: `kv.set(\`villa:review:...` → `kvTenant.set(c, \`villa:review:...`

**Phase 2C Total:** 3 operations

---

### **✅ STEP 5: (Optional) Migrate Profiles**

**Decision Point:** Only migrate if you need multi-tenant admin system.

If YES:
- [ ] Lines 63, 89, 114, 525, 549, 585, 2237, 2249, 2252, 2659, 2697

If NO: Leave as global shared profiles (fine for Villa Prince only)

---

## 🎯 FINAL SUMMARY

**Total KV Operations:** 113  
**Villa Prince Core:** 54 (MIGRATE)  
**Profiles:** 10 (OPTIONAL)  
**Deprecated/Unused:** 49 (SKIP)

**Critical Path:** 44 operations (Phase 2A)  
**High Priority:** 7 operations (Phase 2B)  
**Medium Priority:** 3 operations (Phase 2C)

---

## ✅ COMPLETION CRITERIA

**Phase 2A Complete:**
- [ ] All 44 critical operations migrated
- [ ] `getByPrefixWithKeysTenant` helper added
- [ ] No `kv.set/get/del` calls remain in lines 929-2188 (except profile lines)
- [ ] Code compiles without errors

**Phase 2B Complete:**
- [ ] Admin auth migrated (3 ops)
- [ ] Availability migrated (4 ops)
- [ ] Admin panel tested

**Phase 2C Complete:**
- [ ] Reviews migrated (3 ops)
- [ ] Room details page tested

**Ready to Ship:**
- [ ] All villa:* keys migrated
- [ ] Bootstrap endpoint called for Villa Prince
- [ ] Full booking flow tested (create → pay → view)
- [ ] Guest dashboard tested (OTP → login → bookings)
- [ ] Admin panel tested (login → bookings → stats)

---

**Last Updated:** January 20, 2026  
**Next Action:** Proceed with Phase 2A migration (44 operations)
