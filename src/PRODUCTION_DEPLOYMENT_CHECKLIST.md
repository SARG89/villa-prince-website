# 🚀 Production Deployment Checklist (Track A)

## ✅ Current Status

**Backend Security Features (Already in Code):**
- ✅ Admin login rate limiting (10 attempts per 10 minutes per IP)
- ✅ Platform cleanup endpoint (`/platform/cleanup/sessions`)
- ✅ Audit logging for key admin actions
- ✅ TTL-based session expiration
- ✅ IP-based throttling using KV store

**What's NOT Deployed Yet:**
- ⏳ Edge function (still needs `supabase functions deploy`)
- ⏳ SQL cleanup functions (need to run in Supabase SQL Editor)
- ⏳ UptimeRobot monitoring (daily cleanup automation)

---

## 📋 Step-by-Step Deployment

### Prerequisites

1. **Supabase CLI installed:**
   ```bash
   npm install -g supabase
   ```

2. **Logged in to Supabase:**
   ```bash
   supabase login
   ```

3. **Project linked:**
   ```bash
   supabase link --project-ref YOUR_PROJECT_REF
   ```
   
   *Find your project ref at: https://supabase.com/dashboard/project/YOUR_PROJECT/settings/general*

---

## 🟢 Step 1: Deploy Edge Function

**What this does:**
- Deploys `/supabase/functions/server/index.tsx` to Supabase Edge Functions
- Makes all backend routes live (including new security features)

**Command:**
```bash
supabase functions deploy make-server-f4a8a6e8
```

**Expected Output:**
```
Deploying function make-server-f4a8a6e8...
✓ Deployed function make-server-f4a8a6e8 in 2.3s
Function URL: https://YOUR_PROJECT.supabase.co/functions/v1/make-server-f4a8a6e8
```

**Verification:**
```bash
# Test basic health check
curl https://YOUR_PROJECT.supabase.co/functions/v1/make-server-f4a8a6e8/health
```

**Expected:** `{"ok":true}` or similar

---

## 🟢 Step 2: Create SQL Cleanup Functions

**What this does:**
- Creates stored procedures for bulk deletion of expired records
- Used by cleanup endpoint to efficiently remove stale data

**Where:** Supabase Dashboard → SQL Editor

**SQL to run:**

```sql
-- Function 1: Delete expired records (based on expiresAtMs field)
CREATE OR REPLACE FUNCTION kv_delete_expired_like(pattern TEXT, now_ms BIGINT)
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM kv_store_f4a8a6e8
  WHERE key LIKE pattern
    AND (value->>'expiresAtMs')::BIGINT <= now_ms;

  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Function 2: Delete old records (based on createdAtMs field)
CREATE OR REPLACE FUNCTION kv_delete_older_than_like(pattern TEXT, cutoff_ms BIGINT)
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM kv_store_f4a8a6e8
  WHERE key LIKE pattern
    AND (value->>'createdAtMs')::BIGINT < cutoff_ms;

  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;
```

**Verification:**
```sql
-- Test that functions exist
SELECT routine_name FROM information_schema.routines 
WHERE routine_name IN ('kv_delete_expired_like', 'kv_delete_older_than_like');
```

**Expected:** 2 rows returned

---

## 🟢 Step 3: Test Cleanup Endpoint

**What this tests:**
- Platform secret authentication
- SQL functions working correctly
- Cleanup logic executing properly

### Test 3A: Wrong Secret (Should Fail)

```bash
curl -i -X POST "https://YOUR_PROJECT.supabase.co/functions/v1/make-server-f4a8a6e8/platform/cleanup/sessions" \
  -H "x-platform-secret: WRONG_SECRET" \
  -H "Content-Type: application/json" \
  -d "{}"
```

**Expected:**
```
HTTP/2 401 
{"error":"Unauthorized"}
```

### Test 3B: Correct Secret (Should Succeed)

**Find your secret:**
- Supabase Dashboard → Project Settings → Edge Functions → Secrets
- Look for `PLATFORM_BOOTSTRAP_SECRET`

```bash
curl -i -X POST "https://YOUR_PROJECT.supabase.co/functions/v1/make-server-f4a8a6e8/platform/cleanup/sessions" \
  -H "x-platform-secret: YOUR_ACTUAL_SECRET_HERE" \
  -H "Content-Type: application/json" \
  -d "{}"
```

**Expected:**
```json
HTTP/2 200

{
  "success": true,
  "deletedAdminSessions": 0,
  "deletedGuestSessions": 2,
  "deletedOtps": 5,
  "deletedAuditLogs": 0
}
```

**Note:** Counts will vary based on your actual expired data.

---

## 🟢 Step 4: Test Rate Limiting

**What this tests:**
- IP-based throttling working
- Rate limit window (10 attempts per 10 minutes)
- Retry-After header returned correctly

### Automated Test (Bash)

```bash
#!/bin/bash
# Save as test-rate-limit.sh

PROJECT_URL="https://YOUR_PROJECT.supabase.co/functions/v1/make-server-f4a8a6e8"

echo "Testing admin login rate limiting..."
echo "Sending 11 failed login attempts..."
echo ""

for i in {1..11}; do
  echo "Attempt $i:"
  
  RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" \
    -X POST "$PROJECT_URL/villa/admin/login" \
    -H "Content-Type: application/json" \
    -H "x-tenant-id: villaprince" \
    -d '{"password":"wrong_password"}')
  
  HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d: -f2)
  BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
  
  echo "Status: $HTTP_CODE"
  echo "Response: $BODY"
  echo ""
  
  if [ "$HTTP_CODE" == "429" ]; then
    echo "✅ Rate limit triggered at attempt $i"
    echo "$BODY" | grep -o '"retryAfterSec":[0-9]*'
    exit 0
  fi
  
  sleep 0.5
done

echo "❌ Rate limit did not trigger after 11 attempts"
exit 1
```

**Run:**
```bash
chmod +x test-rate-limit.sh
./test-rate-limit.sh
```

**Expected Output:**
```
Attempt 1:
Status: 401
Response: {"error":"Invalid credentials."}

Attempt 2:
Status: 401
Response: {"error":"Invalid credentials."}

... (attempts 3-10 similar) ...

Attempt 11:
Status: 429
Response: {"error":"Too many failed login attempts. Please try again later.","retryAfterSec":600}

✅ Rate limit triggered at attempt 11
"retryAfterSec":600
```

---

## 🟢 Step 5: Set Up UptimeRobot Monitoring

**What this does:**
- Automatically triggers cleanup endpoint daily at 3:00 AM UTC
- Prevents KV store from growing unbounded with expired records
- Alerts you if cleanup fails

### Option A: UptimeRobot (Recommended - Free)

1. **Sign up:** https://uptimerobot.com/
2. **Add New Monitor:**
   - Monitor Type: `HTTP(s) - POST`
   - Friendly Name: `Villa Prince - Daily Cleanup`
   - URL: `https://YOUR_PROJECT.supabase.co/functions/v1/make-server-f4a8a6e8/platform/cleanup/sessions`
   - Monitoring Interval: `Every 24 hours` (or `Every 1 day`)
   - Alert Contacts: Your email

3. **Add Custom HTTP Headers:**
   - Click "Advanced Settings"
   - Add header: `x-platform-secret: YOUR_PLATFORM_BOOTSTRAP_SECRET`
   - Add header: `Content-Type: application/json`

4. **Set POST Body:**
   ```json
   {}
   ```

5. **Save**

**Expected:** Monitor status shows green "Up" after first run.

### Option B: BetterUptime (Alternative)

1. **Sign up:** https://betterstack.com/better-uptime
2. **Create Monitor:**
   - Name: `Villa Prince Cleanup`
   - URL: `https://YOUR_PROJECT.supabase.co/functions/v1/make-server-f4a8a6e8/platform/cleanup/sessions`
   - Method: `POST`
   - Headers:
     ```
     x-platform-secret: YOUR_PLATFORM_BOOTSTRAP_SECRET
     Content-Type: application/json
     ```
   - Request Body: `{}`
   - Check Frequency: `Daily at 3:00 AM UTC`

### Option C: Supabase Cron (Future)

*Not available yet, but Supabase is working on native cron jobs for Edge Functions.*

When available:
```typescript
// In /supabase/functions/server/index.tsx
Deno.cron("Daily cleanup", "0 3 * * *", async () => {
  // Trigger cleanup logic
});
```

---

## 🟢 Step 6: Verify Everything Works

### 6A: Check Cleanup Runs Successfully

**After 24 hours, check UptimeRobot logs:**
- Should show HTTP 200 responses
- Response body should include `"success":true`

**Manual verification:**
```bash
# Check if expired sessions are being cleaned up
# (This queries the KV store directly via Supabase SQL Editor)
SELECT COUNT(*) FROM kv_store_f4a8a6e8 
WHERE key LIKE '%admin:session:%' 
  AND (value->>'expiresAtMs')::BIGINT <= EXTRACT(EPOCH FROM NOW()) * 1000;
```

**Expected:** Should be 0 or very low (expired sessions cleaned up)

### 6B: Test Admin Login Protection

```bash
# Try logging in with correct password after rate limit expires
curl -X POST "https://YOUR_PROJECT.supabase.co/functions/v1/make-server-f4a8a6e8/villa/admin/login" \
  -H "Content-Type: application/json" \
  -H "x-tenant-id: villaprince" \
  -d '{"password":"YOUR_ACTUAL_ADMIN_PASSWORD"}'
```

**Expected:**
```json
{
  "success": true,
  "token": "abc123...",
  "expiresAtMs": 1738540800000
}
```

### 6C: Check Audit Logs

**In Supabase SQL Editor:**
```sql
SELECT 
  key,
  value->>'action' as action,
  value->>'timestamp' as timestamp,
  value->>'ip' as ip
FROM kv_store_f4a8a6e8 
WHERE key LIKE '%audit:%'
ORDER BY key DESC
LIMIT 20;
```

**Expected:** See recent audit entries like:
- `admin_login_success`
- `admin_login_failed`
- `admin_login_throttled`

---

## ✅ Deployment Complete Checklist

- [ ] **Step 1:** Edge function deployed successfully
- [ ] **Step 2:** SQL cleanup functions created
- [ ] **Step 3:** Cleanup endpoint tested (401 for wrong secret, 200 for correct)
- [ ] **Step 4:** Rate limiting tested (11th attempt returns 429)
- [ ] **Step 5:** UptimeRobot monitor created and active
- [ ] **Step 6:** Verified cleanup runs, admin login works, audit logs present

---

## 🚨 Troubleshooting

### Error: "Function not found"

**Problem:** Edge function not deployed correctly

**Fix:**
```bash
# Check deployed functions
supabase functions list

# Redeploy
supabase functions deploy make-server-f4a8a6e8
```

### Error: "Function kv_delete_expired_like does not exist"

**Problem:** SQL functions not created

**Fix:** Run the SQL from Step 2 again in Supabase SQL Editor

### Rate limit not working (401 on all attempts)

**Problem:** Rate limit logic might be bypassed

**Fix:** Check that `enforceAdminLoginIpThrottle` is called at line 844 in `/supabase/functions/server/index.tsx`

### Cleanup endpoint returns 500

**Problem:** SQL functions might have wrong permissions

**Fix:**
```sql
-- Grant execute permissions
GRANT EXECUTE ON FUNCTION kv_delete_expired_like(TEXT, BIGINT) TO postgres;
GRANT EXECUTE ON FUNCTION kv_delete_older_than_like(TEXT, BIGINT) TO postgres;
```

---

## 📊 Monitoring After Deployment

### Daily Checks (First Week)

1. **UptimeRobot dashboard:** Check cleanup runs successfully
2. **Supabase Logs:** Look for edge function errors
3. **KV Store growth:** Monitor table size

**SQL to check KV store size:**
```sql
SELECT 
  pg_size_pretty(pg_total_relation_size('kv_store_f4a8a6e8')) as total_size,
  COUNT(*) as row_count
FROM kv_store_f4a8a6e8;
```

### Weekly Checks (Ongoing)

1. **Audit logs:** Review any suspicious activity
2. **Rate limit triggers:** Check how many IPs are being throttled
3. **Cleanup counts:** Verify records are being removed

**SQL to check rate limit activity:**
```sql
SELECT 
  value->>'ip' as ip,
  COUNT(*) as throttle_count
FROM kv_store_f4a8a6e8 
WHERE key LIKE '%audit:%' 
  AND value->>'action' = 'admin_login_throttled'
GROUP BY value->>'ip'
ORDER BY throttle_count DESC
LIMIT 10;
```

---

## 🎉 Success Criteria

Your deployment is successful when:

✅ Edge function deploys without errors  
✅ Cleanup endpoint returns 200 with correct secret  
✅ Cleanup endpoint returns 401 with wrong secret  
✅ 11th failed login returns 429 (rate limited)  
✅ UptimeRobot shows "Up" status  
✅ Cleanup runs daily and removes expired records  
✅ Audit logs capture admin actions  
✅ No errors in Supabase Edge Function logs  

---

## 🔐 Security Checklist

- [ ] `PLATFORM_BOOTSTRAP_SECRET` is stored in Supabase secrets (not in code)
- [ ] `VILLA_ADMIN_PASSWORD` is strong and unique
- [ ] Admin panel is only accessible via authenticated session
- [ ] Rate limiting is active and tested
- [ ] Audit logs are being written
- [ ] Cleanup endpoint is protected by platform secret
- [ ] UptimeRobot secret is not exposed in public monitors

---

## 📝 Next Steps After Deployment

Once Track A is complete, you can proceed with **Track B: Phase 4 Integration**:

1. Integrate `AdminICalFeeds` into `VillaAdminPanel`
2. Add `AdminAnalytics` to dashboard
3. Add `BookingMessages` to guest booking details
4. Test end-to-end iCal sync flow
5. Test guest messaging flow

See `/PHASE_4_INTEGRATION_GUIDE.md` for detailed instructions.

---

**Status:** Ready to deploy! 🚀

**Estimated Time:** 15-20 minutes

**Risk Level:** Low (all changes are additive, existing functionality not affected)
