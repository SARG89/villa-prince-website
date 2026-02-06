# 🚀 Phase 1 Backend Deployment - EXECUTE NOW

**What This Does:**
- Deploys security features (rate limiting, cleanup, audit logging)
- Deploys contact form endpoint (just added)
- Sets up SQL cleanup functions
- Configures monitoring

**Time Required:** 15 minutes  
**Risk Level:** Low (no breaking changes)

---

## 📋 PRE-FLIGHT CHECKLIST

### Step 0: Verify Project Connection

```bash
# Check if you're linked to correct project
supabase status
```

**If "not linked":**
```bash
# Login first (if needed)
supabase login

# Link to your project
supabase link --project-ref YOUR_PROJECT_REF
```

**How to find your project ref:**
- Supabase Dashboard → Settings → General → Reference ID

---

## 🔧 DEPLOYMENT STEPS

### Step 1: Deploy Edge Function

```bash
# Deploy the backend server
supabase functions deploy make-server-f4a8a6e8
```

**Expected Output:**
```
Deploying function make-server-f4a8a6e8...
✓ Deployed function make-server-f4a8a6e8 in 2.1s
```

**If you get errors:**
- Make sure you're in the project root directory
- Check that `/supabase/functions/server/` exists
- Verify Supabase CLI is updated: `supabase --version`

---

### Step 2: Create SQL Cleanup Functions

**Where:** Supabase Dashboard → SQL Editor → New Query

**Paste this EXACT SQL:**

```sql
-- Function 1: Delete expired entries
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

-- Function 2: Delete entries older than cutoff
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

**Click "RUN"**

**Expected:** "Success. No rows returned"

**Verify functions were created:**
```sql
SELECT proname
FROM pg_proc
WHERE proname IN ('kv_delete_expired_like','kv_delete_older_than_like');
```

**Expected:** 2 rows returned

---

### Step 3: Get Your Function URL

**Option A: From Supabase Dashboard**
- Dashboard → Edge Functions → make-server-f4a8a6e8 → Copy URL

**Option B: From CLI**
```bash
supabase status | grep "API URL"
```

**Your function URL format:**
```
https://YOUR_PROJECT_REF.supabase.co/functions/v1/make-server-f4a8a6e8
```

**Replace `YOUR_PROJECT_REF` in all curl commands below!**

---

### Step 4: Test Cleanup Endpoint

#### Test A: Wrong Secret (Should FAIL with 401)

```bash
curl -i -X POST "https://YOUR_PROJECT_REF.supabase.co/functions/v1/make-server-f4a8a6e8/platform/cleanup/sessions" \
  -H "x-platform-secret: WRONG" \
  -H "Content-Type: application/json" \
  -d "{}"
```

**Expected Response:**
```
HTTP/2 401
{"error":"Unauthorized"}
```

✅ **PASS:** 401 error received

---

#### Test B: Correct Secret (Should SUCCEED with 200)

**Find your secret:**
- Supabase Dashboard → Settings → Edge Functions → Secrets → `PLATFORM_BOOTSTRAP_SECRET`

```bash
curl -i -X POST "https://YOUR_PROJECT_REF.supabase.co/functions/v1/make-server-f4a8a6e8/platform/cleanup/sessions" \
  -H "x-platform-secret: YOUR_ACTUAL_PLATFORM_BOOTSTRAP_SECRET" \
  -H "Content-Type: application/json" \
  -d "{}"
```

**Expected Response:**
```
HTTP/2 200
{
  "success": true,
  "deletedAdminSessions": 0,
  "deletedGuestSessions": 0,
  "deletedFailedLoginAttempts": 0,
  "deletedOldOTPs": 0,
  "deletedOldAuditLogs": 0
}
```

✅ **PASS:** 200 + JSON with cleanup results

---

### Step 5: Test Rate Limiting

**Run 11 failed login attempts:**

```bash
for i in {1..11}; do
  echo "Attempt $i"
  curl -s -X POST "https://YOUR_PROJECT_REF.supabase.co/functions/v1/make-server-f4a8a6e8/villa/admin/login" \
    -H "Content-Type: application/json" \
    -H "x-tenant-id: villaprince" \
    -d '{"password":"wrong"}'
  echo
  echo "---"
done
```

**Expected Output:**

**Attempts 1-10:**
```json
{"error":"Invalid credentials."}
```

**Attempt 11:**
```json
{
  "error": "Too many failed login attempts. Please try again in 10 minutes.",
  "retryAfterSec": 600
}
```

✅ **PASS:** 11th attempt returns 429 with retry message

---

### Step 6: Test Contact Form Endpoint (NEW!)

**Test the newly added contact form:**

```bash
curl -i -X POST "https://YOUR_PROJECT_REF.supabase.co/functions/v1/make-server-f4a8a6e8/villa/contact" \
  -H "Content-Type: application/json" \
  -H "x-tenant-id: villaprince" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "+263771234567",
    "subject": "booking",
    "message": "I would like to inquire about availability for next weekend."
  }'
```

**Expected Response:**
```
HTTP/2 200
{
  "success": true,
  "message": "Thank you for contacting us! We will respond within 24 hours."
}
```

**What happens:**
1. ✅ Saves to KV store: `villa:contact:{id}`
2. ✅ Sends email to admin: `info@villaprince.co.zw`
3. ✅ Sends confirmation to guest: `john@example.com`

**Check your admin email for the notification!**

---

### Step 7: Test Invalid Contact Form (Validation)

```bash
curl -i -X POST "https://YOUR_PROJECT_REF.supabase.co/functions/v1/make-server-f4a8a6e8/villa/contact" \
  -H "Content-Type: application/json" \
  -H "x-tenant-id: villaprince" \
  -d '{
    "name": "John Doe"
  }'
```

**Expected Response:**
```
HTTP/2 400
{
  "success": false,
  "message": "Please fill in all required fields."
}
```

✅ **PASS:** Validation working

---

### Step 8: Set Up UptimeRobot Monitoring

**Sign up:** https://uptimerobot.com (free tier)

**Create New Monitor:**

| Field | Value |
|-------|-------|
| Monitor Type | HTTP(s) |
| Friendly Name | `Villa Prince - Daily Cleanup` |
| URL | `https://YOUR_PROJECT_REF.supabase.co/functions/v1/make-server-f4a8a6e8/platform/cleanup/sessions` |
| Monitoring Interval | `Every 24 hours` (or `Custom` → 1440 min) |

**Advanced Settings → Custom HTTP Headers:**
```
x-platform-secret: YOUR_ACTUAL_PLATFORM_BOOTSTRAP_SECRET
Content-Type: application/json
```

**Advanced Settings → POST Value (Raw Data - JSON):**
```json
{}
```

**Alert Contacts:** Add your email

**Click "Create Monitor"**

**Expected:** Green "Up" status within 1 minute

---

## ✅ DEPLOYMENT VERIFICATION CHECKLIST

After running all steps:

### Backend
- [ ] Edge function deployed successfully
- [ ] SQL functions created (verified with SELECT query)
- [ ] Cleanup endpoint returns 401 with wrong secret
- [ ] Cleanup endpoint returns 200 with correct secret
- [ ] Rate limiting triggers on 11th attempt
- [ ] Contact form endpoint returns 200
- [ ] Contact form validation returns 400
- [ ] Admin email received contact notification
- [ ] Guest email received confirmation

### Monitoring
- [ ] UptimeRobot monitor created
- [ ] Monitor shows green "Up" status
- [ ] Test alert sent to email (optional: trigger down alert)

### Frontend
- [ ] Contact form at `/#/contact` works
- [ ] Success message appears after submission
- [ ] Error message appears for invalid input
- [ ] Emails delivered to correct addresses

---

## 🐛 TROUBLESHOOTING

### Issue: Function deploy fails

**Error:** `Function not found`
```bash
# Check function files exist
ls -la supabase/functions/server/

# Should show: index.tsx, email-service.tsx, email-templates.tsx
```

**Error:** `Permission denied`
```bash
# Re-login
supabase login
```

---

### Issue: SQL functions not created

**Error:** `relation "kv_store_f4a8a6e8" does not exist`

**Fix:** Run table creation first:
```sql
CREATE TABLE IF NOT EXISTS kv_store_f4a8a6e8 (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

### Issue: Cleanup endpoint always returns 401

**Check 1: Secret name**
```bash
# In Supabase Dashboard → Settings → Edge Functions → Secrets
# Verify secret is named: PLATFORM_BOOTSTRAP_SECRET
```

**Check 2: Header name**
```bash
# Make sure you're using lowercase: x-platform-secret
# NOT: X-Platform-Secret or x_platform_secret
```

---

### Issue: Rate limiting not triggering

**Possible cause:** IP address changing between requests

**Debug:**
```bash
# Check what IP the server sees
curl -s https://YOUR_PROJECT_REF.supabase.co/functions/v1/make-server-f4a8a6e8/villa/admin/login \
  -H "Content-Type: application/json" \
  -H "x-tenant-id: villaprince" \
  -d '{"password":"wrong"}' | jq .

# If rate limiting still doesn't work, check server logs:
# Supabase Dashboard → Edge Functions → make-server-f4a8a6e8 → Logs
```

---

### Issue: Contact form emails not sending

**Check 1: Resend API key**
```bash
# Supabase Dashboard → Settings → Edge Functions → Secrets
# Verify: RESEND_API_KEY exists and is valid
```

**Check 2: Email configuration**
```bash
# Verify these secrets exist:
# - RESEND_API_KEY
# - VILLA_ADMIN_EMAIL (e.g., info@villaprince.co.zw)
# - RESEND_FROM_EMAIL (e.g., noreply@villaprince.co.zw)
```

**Check 3: Edge function logs**
```bash
# Supabase Dashboard → Edge Functions → make-server-f4a8a6e8 → Logs
# Look for: "📧 Contact form notification sent" or error messages
```

**Check 4: Spam folder**
- Check admin email spam folder
- Check guest email spam folder
- Add `noreply@villaprince.co.zw` to contacts

---

### Issue: UptimeRobot shows "Down"

**Check 1: URL is correct**
```bash
# Test manually with correct secret
curl -i -X POST "YOUR_MONITOR_URL" \
  -H "x-platform-secret: YOUR_SECRET" \
  -H "Content-Type: application/json" \
  -d "{}"
```

**Check 2: Headers set correctly**
- UptimeRobot → Edit Monitor → Custom HTTP Headers
- Make sure headers are on separate lines
- No extra spaces or quotes

**Check 3: POST body is JSON**
- Advanced Settings → POST Value
- Select "Raw Data - JSON"
- Body should be exactly: `{}`

---

## 📊 VERIFICATION QUERIES

### Check contact form submissions

```sql
-- View all contact submissions
SELECT * FROM kv_store_f4a8a6e8
WHERE key LIKE 'villaprince:villa:contact:%'
ORDER BY (value->>'createdAt') DESC
LIMIT 10;
```

### Check rate limit attempts

```sql
-- View failed login attempts
SELECT * FROM kv_store_f4a8a6e8
WHERE key LIKE 'villaprince:admin:failed-login:%'
ORDER BY key DESC
LIMIT 20;
```

### Check audit logs

```sql
-- View recent admin actions
SELECT * FROM kv_store_f4a8a6e8
WHERE key LIKE 'villaprince:audit:%'
ORDER BY (value->>'timestamp') DESC
LIMIT 50;
```

---

## 🎯 WHAT'S NEXT AFTER PHASE 1?

### ✅ Phase 1 Complete When:
- [x] Backend deployed
- [x] SQL functions created
- [x] Security features tested (rate limiting, cleanup)
- [x] Contact form working
- [x] Monitoring configured
- [x] All tests passing

### 🔜 Phase 2: Product Features (Optional)

These are **NOT required** for launch but can be added later:

1. **Admin iCal Sync UI** (prevent double bookings from Booking.com)
   - Components already exist: `/components/admin/AdminICalFeeds.tsx`
   - Integration guide: `/VILLA_ADMIN_INTEGRATION.md`

2. **Analytics Dashboard** (booking metrics + revenue reports)
   - Component exists: `/components/admin/AdminAnalytics.tsx`

3. **Guest Messaging** (internal chat between guests and staff)
   - Components exist: `BookingMessages.tsx`, `AdminBookingMessages.tsx`
   - Needs messaging endpoints in backend

4. **Email Reports** (daily/weekly booking summaries)
   - Extend email service with report templates

5. **Multi-Property Support** (if expanding beyond Villa Prince)
   - Already architected for multi-tenant (subdomain-based)

---

## 📞 SUPPORT & DEBUGGING

### View Live Logs

```bash
# Follow edge function logs in real-time
supabase functions logs make-server-f4a8a6e8 --follow
```

### Common Log Messages

**Success:**
```
✓ Guest bookings fetched: j***@example.com (3 bookings)
📧 Contact form notification sent: { success: true }
```

**Errors:**
```
❌ Failed to send contact notification: Error: Invalid API key
Authorization error while signing in user: Invalid credentials
```

### Get Help

**Backend Issues:**
- Check: Supabase Dashboard → Edge Functions → Logs
- Check: Supabase Dashboard → Database → Query Editor

**Email Issues:**
- Check: Resend Dashboard → Logs
- Check: Spam folders

**Frontend Issues:**
- Check: Browser Console (F12 → Console)
- Check: Network tab (F12 → Network)

---

## 🎉 SUCCESS CRITERIA

**You're DONE when you see:**

✅ Edge function deployed (Step 1)  
✅ SQL functions created (Step 2)  
✅ Cleanup endpoint responds correctly (Steps 4A + 4B)  
✅ Rate limiting triggers (Step 5)  
✅ Contact form saves + emails (Step 6)  
✅ UptimeRobot shows green (Step 8)  

**Time to celebrate! 🎊**

---

## 📋 QUICK REFERENCE

### Your Environment

```bash
# Project Reference ID
YOUR_PROJECT_REF=xyzabc123def

# Function Base URL
https://xyzabc123def.supabase.co/functions/v1/make-server-f4a8a6e8

# Secrets to verify
PLATFORM_BOOTSTRAP_SECRET=xxxxx
RESEND_API_KEY=re_xxxxx
VILLA_ADMIN_EMAIL=info@villaprince.co.zw
RESEND_FROM_EMAIL=noreply@villaprince.co.zw
VILLA_ADMIN_PASSWORD=xxxxx
```

### Quick Test Commands

```bash
# Test cleanup (200)
curl -i -X POST "https://YOUR_PROJECT.supabase.co/functions/v1/make-server-f4a8a6e8/platform/cleanup/sessions" \
  -H "x-platform-secret: YOUR_SECRET" \
  -H "Content-Type: application/json" \
  -d "{}"

# Test contact form (200)
curl -i -X POST "https://YOUR_PROJECT.supabase.co/functions/v1/make-server-f4a8a6e8/villa/contact" \
  -H "Content-Type: application/json" \
  -H "x-tenant-id: villaprince" \
  -d '{"name":"Test","email":"test@example.com","subject":"test","message":"Test"}'

# Test rate limit (429 on 11th)
for i in {1..11}; do
  curl -s -X POST "https://YOUR_PROJECT.supabase.co/functions/v1/make-server-f4a8a6e8/villa/admin/login" \
    -H "Content-Type: application/json" \
    -H "x-tenant-id: villaprince" \
    -d '{"password":"wrong"}'
  echo
done
```

---

**Ready to deploy? Start with Step 0!** 🚀

**Estimated time:** 15 minutes from start to finish.

**Need help?** Check troubleshooting section or review edge function logs.
