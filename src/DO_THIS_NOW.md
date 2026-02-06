# 🚀 DO THIS NOW - Backend Deployment

**Time:** 15 minutes  
**Risk:** Low (no frontend changes)  
**Goal:** Deploy security features + monitoring

---

## Step 1: Deploy Edge Function

```bash
supabase functions deploy make-server-f4a8a6e8
```

**If not logged in:**
```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy make-server-f4a8a6e8
```

**Expected:**
```
✓ Deployed function make-server-f4a8a6e8 in 2.3s
```

---

## Step 2: Create SQL Functions

**Where:** Supabase Dashboard → SQL Editor

**Copy/paste this:**

```sql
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

**Expected:** "Success. No rows returned"

---

## Step 3: Test Cleanup Endpoint

**Get your secret:**
- Supabase Dashboard → Project Settings → Edge Functions → Secrets
- Find: `PLATFORM_BOOTSTRAP_SECRET`

**Test wrong secret (should fail):**
```bash
curl -i -X POST "https://YOUR_PROJECT.supabase.co/functions/v1/make-server-f4a8a6e8/platform/cleanup/sessions" \
  -H "x-platform-secret: WRONG" \
  -H "Content-Type: application/json" \
  -d "{}"
```

**Expected:** `HTTP/2 401` + `{"error":"Unauthorized"}`

**Test correct secret (should succeed):**
```bash
curl -i -X POST "https://YOUR_PROJECT.supabase.co/functions/v1/make-server-f4a8a6e8/platform/cleanup/sessions" \
  -H "x-platform-secret: YOUR_ACTUAL_SECRET" \
  -H "Content-Type: application/json" \
  -d "{}"
```

**Expected:** `HTTP/2 200` + `{"success":true,"deletedAdminSessions":X,...}`

---

## Step 4: Test Rate Limiting

**Run 11 failed logins:**
```bash
for i in {1..11}; do
  echo "Attempt $i"
  curl -s -X POST "https://YOUR_PROJECT.supabase.co/functions/v1/make-server-f4a8a6e8/villa/admin/login" \
    -H "Content-Type: application/json" \
    -H "x-tenant-id: villaprince" \
    -d '{"password":"wrong"}'
  echo
done
```

**Expected:**
- Attempts 1-10: `{"error":"Invalid credentials."}` (401)
- Attempt 11: `{"error":"Too many failed login attempts...","retryAfterSec":600}` (429)

---

## Step 5: Set Up UptimeRobot

**Sign up:** https://uptimerobot.com (free)

**Create Monitor:**
- Monitor Type: `HTTP(s) - POST`
- Friendly Name: `Villa Prince - Daily Cleanup`
- URL: `https://YOUR_PROJECT.supabase.co/functions/v1/make-server-f4a8a6e8/platform/cleanup/sessions`
- Monitoring Interval: `Every 24 hours`

**Advanced Settings → Custom HTTP Headers:**
```
x-platform-secret: YOUR_PLATFORM_BOOTSTRAP_SECRET
Content-Type: application/json
```

**POST Body:**
```json
{}
```

**Save** → Should show green "Up" status

---

## ✅ Checklist

- [ ] Step 1: Edge function deployed
- [ ] Step 2: SQL functions created
- [ ] Step 3: Cleanup endpoint returns 401 (wrong secret)
- [ ] Step 3: Cleanup endpoint returns 200 (correct secret)
- [ ] Step 4: 11th login attempt returns 429
- [ ] Step 5: UptimeRobot monitor created and green

---

## 🎉 When Done

You'll have:
- ✅ Rate limiting (10 attempts per 10 min)
- ✅ Auto cleanup of expired sessions
- ✅ Audit logging
- ✅ Daily monitoring

**Next:** Integrate Phase 4 UI (see `/PHASE_4_INTEGRATION_GUIDE.md`)

---

**Questions?** Check `/PRODUCTION_DEPLOYMENT_CHECKLIST.md` for troubleshooting.
