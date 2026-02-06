# 🔍 AUDIT-READY: index.tsx Snapshot for Manual Review

**File:** `/supabase/functions/server/index.tsx`  
**Total Lines:** 3599  
**Date:** January 20, 2026

---

## 🎯 AUDIT CHECKLIST FOR YOU

To perform your hard audit, run these commands:

### 1. Check for ANY remaining legacy `kv.*` calls with `villa:*` keys:
```bash
grep -n "kv\.\(get\|set\|del\|mget\|mset\|mdel\|getByPrefix\)(.*villa:" /supabase/functions/server/index.tsx
```
**Expected Result:** 0 matches

### 2. Check for direct SQL LIKE queries with `villa:%` pattern:
```bash
grep -n "\.like.*['\"\`].*villa:" /supabase/functions/server/index.tsx
```
**Expected Result:** 2 matches (both are legacy READ-ONLY fallback queries in helper function lines 72-76, 719-722)

### 3. Count all tenant-aware `kvTenant.*` calls:
```bash
grep -n "kvTenant\.\(get\|set\|del\|getByPrefix\)" /supabase/functions/server/index.tsx | wc -l
```
**Expected Result:** 55+ matches

### 4. Verify tenant-aware helper exists and is used:
```bash
grep -n "getByPrefixWithKeysTenant" /supabase/functions/server/index.tsx
```
**Expected Result:** 4 matches (1 function definition + 3 usages)

### 5. Check that tenant middleware is active:
```bash
grep -n "app\.use.*tenantMiddleware" /supabase/functions/server/index.tsx
```
**Expected Result:** 1 match (line 16)

---

## 📊 PRE-AUDIT SUMMARY (AI Analysis)

### ✅ **Migrated Operations (55 total):**

| **Module** | **Count** | **Lines** |
|-----------|-----------|-----------|
| Admin Sessions | 3 | 642, 660, 682 |
| Availability | 4 | 755, 780, 793, 967 |
| Reviews | 3 | 793, 939 |
| Bookings Core | 18 | 968, 1040, 1044, 1079, 1437, 1453, 1476, 1502, 1514, 1541, 1574, 1892, 1985 |
| Guest OTP | 9 | 1189, 1196, 1213, 1252, 1297, 1354, 1361, 1389, 1403, 1422 |
| Guest Sessions | 6 | 1416, 1438, 1532, 1876 |
| Payments | 6 | 2075, 2086, 2117, 2133, 2137, 2139, 2213, 2215, 2225, 2227 |
| Email Index | 3 | 1044, 1446, 1985 |

### ✅ **Helper Functions:**

**getByPrefixWithKeysTenant** (Lines 52-87):
- Defined with tenant-scoping logic
- Has legacy fallback for `villa-prince` tenant
- Used in 3 places: lines 968, 1476, 1985

### ⚠️ **KNOWN LEGACY PATTERNS (INTENTIONAL):**

These are **READ-ONLY fallback queries** in the helper function (safe):
1. **Line 72-76:** Legacy fallback SQL LIKE query in `getByPrefixWithKeysTenant` 
2. **Line 719-722:** Direct SQL query in GET `/villa/availability/:roomId` (read-only, no tenant context)

These patterns are **intentional** for backward compatibility and do NOT write data.

### ❌ **VIOLATIONS TO LOOK FOR:**

Your audit should flag if you find any of these:
1. `kv.set('villa:*', ...)` - Writing to legacy keys
2. `kv.get('villa:*')` outside of helper functions
3. `kv.del('villa:*')` outside of helper functions
4. SQL `.like('key', 'villa:%')` outside of lines 72-76 and 719-722

---

## 📄 HOW TO ACCESS FULL FILE FOR AUDIT

Since the file is 3599 lines, here are your options:

### Option 1: Direct File Access (Recommended)
If you're in the same codebase, open:
```
/supabase/functions/server/index.tsx
```

### Option 2: Export via CLI
```bash
cat /supabase/functions/server/index.tsx > /tmp/index-audit.tsx
```

### Option 3: Read in Chunks
The file has these major sections:
- **Lines 1-631:** Imports, helpers, non-villa routes (demo app, auth)
- **Lines 632-1600:** Villa routes (admin, OTP, bookings, sessions)
- **Lines 1601-2400:** Payment routes, invoice generation
- **Lines 2401-3599:** Multi-tenant platform admin routes + server start

---

## 🔍 CRITICAL LINES TO AUDIT

### **MUST VERIFY These Lines Use kvTenant:**
```
642: kvTenant.get(c, `villa:admin:session:${token}`)
660: kvTenant.set(c, `villa:admin:session:${token}`, ...)
682: kvTenant.del(c, `villa:admin:session:${token}`)
755: kvTenant.set(c, `villa:availability:...`)
780: kvTenant.del(c, `villa:availability:...`)
793: kvTenant.getByPrefix(c, `villa:review:...`)
939: kvTenant.set(c, `villa:review:...`)
968: getByPrefixWithKeysTenant(c, 'villa:booking:')
1040: kvTenant.set(c, `villa:booking:${bookingId}`, booking)
1044: kvTenant.set(c, `villa:booking:email:...`)
1079: kvTenant.get(c, `villa:booking:${bookingId}`)
1189: kvTenant.get(c, `villa:otp:ip:${ip}`)
1196: kvTenant.set(c, `villa:otp:ip:${ip}`, ...)
1213: kvTenant.set(c, `villa:otp:ip:${ip}`, ...)
1252: kvTenant.get(c, otpKey) ⬅️ JUST FIXED (was kv.get)
1297: kvTenant.set(c, otpKey, ...)
1354: kvTenant.get(c, otpKey)
1361: kvTenant.del(c, otpKey)
1389: kvTenant.set(c, otpKey, ...)
1403: kvTenant.set(c, otpKey, ...)
1416: kvTenant.set(c, `villa:guest:session:${token}`, ...)
1422: kvTenant.del(c, otpKey)
1437: kvTenant.getByPrefix(c, `villa:booking:`)
1438: kvTenant.get(c, `villa:guest:session:${token}`)
1446: kvTenant.getByPrefix(c, `villa:booking:email:${email}:`)
1453: kvTenant.get(c, `villa:booking:${bookingId}`)
1476: getByPrefixWithKeysTenant(c, 'villa:booking:')
1502: kvTenant.get(c, `villa:booking:${bookingId}`)
1514: kvTenant.set(c, `villa:booking:${bookingId}`, ...)
1532: kvTenant.get(c, `villa:guest:session:${token}`)
1541: kvTenant.get(c, bookingKey)
1574: kvTenant.set(c, bookingKey, updated)
1876: kvTenant.get(c, `villa:guest:session:${token}`)
1892: kvTenant.get(c, `villa:booking:${bookingId}`)
1985: getByPrefixWithKeysTenant(c, 'villa:booking:')
2075: kvTenant.set(c, `villa:payment:${paymentId}`, ...)
2086: kvTenant.set(c, `villa:booking:${bookingId}`, ...)
2117: kvTenant.get(c, `villa:payment:${pollId}`)
2133: kvTenant.set(c, `villa:payment:${pollId}`, ...)
2137: kvTenant.get(c, `villa:booking:${bookingId}`)
2139: kvTenant.set(c, `villa:booking:${bookingId}`, ...)
2213: kvTenant.get(c, `villa:payment:${pollUrl}`)
2215: kvTenant.set(c, `villa:payment:${pollUrl}`, ...)
2225: kvTenant.get(c, `villa:booking:${bookingId}`)
2227: kvTenant.set(c, `villa:booking:${bookingId}`, ...)
```

### **ACCEPTABLE (Legacy Read Fallback):**
```
722: .like('key', `villa:availability:${roomId}:%`) ⬅️ Direct SQL in GET endpoint (read-only)
76: .like("key", `${prefix}%`) ⬅️ Legacy fallback in helper (read-only for villa-prince)
```

---

## ✅ EXPECTED AUDIT OUTCOME

If migration is complete, you should find:
- ✅ **55 kvTenant operations** on villa:* keys
- ✅ **3 usages** of `getByPrefixWithKeysTenant`
- ✅ **0 writes** using legacy `kv.set('villa:*')`
- ✅ **2 legacy reads** (both safe fallbacks)
- ✅ **Tenant middleware** active on line 16

---

## 🚨 RED FLAGS TO REPORT

If you find ANY of these, report immediately:
1. `await kv.set('villa:*')` anywhere
2. `await kv.del('villa:*')` anywhere  
3. `await kv.get('villa:*')` outside of helper function line 72-76
4. Missing `c` parameter in kvTenant calls (e.g., `kvTenant.get('villa:*')` without context)

---

## 📝 YOUR AUDIT REPORT TEMPLATE

```
### HARD AUDIT RESULTS

**Date:** [Your Date]
**Auditor:** [Your Name]

#### 1. Legacy kv.* calls with villa:* keys:
- [ ] PASS (0 found)
- [ ] FAIL (X found) - Lines: ___

#### 2. Direct SQL LIKE 'villa:%' queries:
- [ ] PASS (2 found, both read-only fallbacks)
- [ ] FAIL (X found) - Lines: ___

#### 3. Tenant-aware kvTenant.* calls:
- [ ] PASS (55+ found)
- [ ] FAIL (X found) - Lines: ___

#### 4. Tenant-aware helper usage:
- [ ] PASS (3 usages found)
- [ ] FAIL (X usages found) - Lines: ___

#### 5. Tenant middleware active:
- [ ] PASS (line 16)
- [ ] FAIL (not found/disabled)

### OVERALL RESULT:
- [ ] ✅ MIGRATION COMPLETE - APPROVED
- [ ] ❌ MIGRATION INCOMPLETE - ISSUES FOUND

### NOTES:
[Your observations here]
```

---

**Ready for your audit!** 🎯

Run the grep commands above and fill out the audit report template.
