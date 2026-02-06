# Testing Guide - Security Hardening & Cleanup

Complete guide to test all new security features: rate limiting, audit logging, and TTL cleanup.

---

## Prerequisites

1. ✅ SQL functions created (see SQL_FUNCTIONS_TO_RUN.md)
2. ✅ Edge function deployed
3. ✅ `PLATFORM_BOOTSTRAP_SECRET` environment variable set

---

## Test 1: Admin Login Rate Limiting

### Expected Behavior
- First 10 failed login attempts: return `401 Unauthorized`
- 11th failed attempt within 10 minutes: return `429 Too Many Requests`
- After 10 minutes: window resets

### Test Commands

```bash
# Get your project URL and anon key
PROJECT_URL="https://mhqrcfarxluqflcrekvv.supabase.co"
ANON_KEY="<YOUR_ANON_KEY>"

# Try 11 failed login attempts
for i in {1..11}; do
  echo "Attempt $i:"
  curl -X POST "$PROJECT_URL/functions/v1/make-server-f4a8a6e8/villa/admin/login" \
    -H "Authorization: Bearer $ANON_KEY" \
    -H "Content-Type: application/json" \
    -d '{"password":"wrongpassword"}' \
    -w "\nHTTP Status: %{http_code}\n\n"
  sleep 1
done
```

### Expected Output

**Attempts 1-10:**
```json
{"error":"Invalid credentials."}
HTTP Status: 401
```

**Attempt 11:**
```json
{"error":"Too many login attempts. Try again in 10 minutes.","retryAfterSec":600}
HTTP Status: 429
```

### Verify Audit Logs

```bash
# Check audit logs in KV (you'll need direct DB access or admin panel)
# Keys created:
# - t:villa-prince:villa:admin:login:ip:<your-ip>
# - t:villa-prince:villa:audit:admin:<timestamp>:<random> (multiple entries)
```

---

## Test 2: Successful Admin Login with Audit

### Test Command

```bash
curl -X POST "$PROJECT_URL/functions/v1/make-server-f4a8a6e8/villa/admin/login" \
  -H "Authorization: Bearer $ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{"password":"villaprince2026"}' \
  -w "\nHTTP Status: %{http_code}\n"
```

### Expected Output

```json
{"success":true,"token":"abc-123-xyz-456"}
HTTP Status: 200
```

### Verify Audit Log Entry

Check KV for key matching pattern:
```
t:villa-prince:villa:audit:admin:<timestamp>:<random>
```

Value should contain:
```json
{
  "action": "admin_login_success",
  "timestampMs": 1234567890,
  "createdAtMs": 1234567890,
  "createdAt": "2026-01-21T12:00:00.000Z",
  "ip": "1.2.3.4",
  "details": {
    "tokenPrefix": "abc-123-"
  }
}
```

---

## Test 3: Availability Blocking with Audit

### Block a Room

```bash
# Get admin token first (from Test 2)
ADMIN_TOKEN="<YOUR_ADMIN_TOKEN>"

curl -X POST "$PROJECT_URL/functions/v1/make-server-f4a8a6e8/villa/availability/grace-wing-1/block" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"date":"2026-02-15","roomNumber":"101"}' \
  -w "\nHTTP Status: %{http_code}\n"
```

### Expected Output

```json
{"success":true,"message":"Blocked room 101 on 2026-02-15"}
HTTP Status: 200
```

### Verify Audit Log

Key pattern: `t:villa-prince:villa:audit:admin:<timestamp>:<random>`

Value:
```json
{
  "action": "availability_blocked",
  "timestampMs": 1234567890,
  "createdAtMs": 1234567890,
  "createdAt": "2026-01-21T12:00:00.000Z",
  "ip": "1.2.3.4",
  "details": {
    "roomId": "grace-wing-1",
    "date": "2026-02-15",
    "roomNumber": "101"
  }
}
```

### Unblock the Room

```bash
curl -X POST "$PROJECT_URL/functions/v1/make-server-f4a8a6e8/villa/availability/grace-wing-1/unblock" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"date":"2026-02-15","roomNumber":"101"}' \
  -w "\nHTTP Status: %{http_code}\n"
```

### Expected Audit Action
`availability_unblocked`

---

## Test 4: iCal Feed Management with Audit

### Add iCal Feed

```bash
curl -X POST "$PROJECT_URL/functions/v1/make-server-f4a8a6e8/villa/admin/ical/feeds/grace-wing-1" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "source": "booking.com",
    "url": "https://admin.booking.com/hotel/calendar/ical.ics?t=abc123"
  }' \
  -w "\nHTTP Status: %{http_code}\n"
```

### Expected Output

```json
{
  "success": true,
  "feed": {
    "id": "feed-xyz-123",
    "roomId": "grace-wing-1",
    "source": "booking.com",
    "url": "https://admin.booking.com/hotel/calendar/ical.ics?t=abc123",
    "lastSync": null,
    "createdAt": "2026-01-21T12:00:00.000Z"
  }
}
HTTP Status: 200
```

### Expected Audit Action

```json
{
  "action": "ical_feed_created",
  "details": {
    "roomId": "grace-wing-1",
    "feedId": "feed-xyz-123",
    "source": "booking.com",
    "host": "admin.booking.com"
  }
}
```

### Delete iCal Feed

```bash
FEED_ID="<FEED_ID_FROM_ABOVE>"

curl -X DELETE "$PROJECT_URL/functions/v1/make-server-f4a8a6e8/villa/admin/ical/feeds/grace-wing-1/$FEED_ID" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -w "\nHTTP Status: %{http_code}\n"
```

### Expected Audit Action
`ical_feed_deleted`

---

## Test 5: Platform Cleanup Endpoint

### Prerequisites
- Need to create some expired sessions manually OR wait 24 hours
- Have `PLATFORM_BOOTSTRAP_SECRET` value

### Manual Test (Create Expired Session)

Run this SQL in Supabase SQL Editor to create an expired session:

```sql
INSERT INTO kv_store_f4a8a6e8 (key, value)
VALUES (
  't:villa-prince:villa:admin:session:expired-test-123',
  jsonb_build_object(
    'createdAt', '2026-01-20T12:00:00.000Z',
    'expiresAt', '2026-01-20T13:00:00.000Z',
    'expiresAtMs', 1737381600000,
    'admin', true
  )
);
```

### Call Cleanup Endpoint

```bash
PLATFORM_SECRET="<YOUR_PLATFORM_BOOTSTRAP_SECRET>"

curl -X POST "$PROJECT_URL/functions/v1/make-server-f4a8a6e8/platform/cleanup/sessions" \
  -H "x-platform-secret: $PLATFORM_SECRET" \
  -H "Content-Type: application/json" \
  -w "\nHTTP Status: %{http_code}\n"
```

### Expected Output

```json
{
  "success": true,
  "deleted": 1,
  "auditDeleted": 0,
  "nowMs": 1737468000000,
  "retentionDays": 90
}
HTTP Status: 200
```

### Verify Deletion

```sql
SELECT * FROM kv_store_f4a8a6e8
WHERE key = 't:villa-prince:villa:admin:session:expired-test-123';
-- Should return 0 rows
```

---

## Test 6: Unauthorized Cleanup Attempt

### Test Without Secret

```bash
curl -X POST "$PROJECT_URL/functions/v1/make-server-f4a8a6e8/platform/cleanup/sessions" \
  -H "Content-Type: application/json" \
  -w "\nHTTP Status: %{http_code}\n"
```

### Expected Output

```json
{"error":"Unauthorized"}
HTTP Status: 401
```

---

## Test 7: Session Expiry Enforcement

### Create Session and Wait 24 Hours

OR manually expire a session:

```sql
-- Update existing session to be expired
UPDATE kv_store_f4a8a6e8
SET value = jsonb_set(
  value,
  '{expiresAtMs}',
  to_jsonb(extract(epoch from now() - interval '1 hour')::bigint * 1000)
)
WHERE key LIKE 't:%:villa:admin:session:%'
LIMIT 1;
```

### Try Using Expired Token

```bash
EXPIRED_TOKEN="<TOKEN_FROM_SESSION>"

curl -X GET "$PROJECT_URL/functions/v1/make-server-f4a8a6e8/villa/admin/bookings" \
  -H "Authorization: Bearer $EXPIRED_TOKEN" \
  -w "\nHTTP Status: %{http_code}\n"
```

### Expected Output

```json
{"error":"Admin session expired. Please log in again."}
HTTP Status: 401
```

### Verify Auto-Deletion

The expired session should be automatically deleted from KV when validation fails.

---

## Test 8: Multi-Tenant Cleanup

### Create Expired Sessions for Multiple Tenants

```sql
INSERT INTO kv_store_f4a8a6e8 (key, value) VALUES
  ('t:tenant-a:villa:admin:session:expired-a', jsonb_build_object('expiresAtMs', 1000, 'admin', true)),
  ('t:tenant-b:villa:admin:session:expired-b', jsonb_build_object('expiresAtMs', 1000, 'admin', true)),
  ('t:villa-prince:villa:guest:otp:test@example.com', jsonb_build_object('expiresAtMs', 1000, 'code', '123456'));
```

### Run Cleanup

```bash
curl -X POST "$PROJECT_URL/functions/v1/make-server-f4a8a6e8/platform/cleanup/sessions" \
  -H "x-platform-secret: $PLATFORM_SECRET" \
  -w "\nHTTP Status: %{http_code}\n"
```

### Expected
- `deleted: 3` (all expired records across tenants)

---

## Test 9: Audit Log Retention (90 Days)

### Create Old Audit Logs

```sql
INSERT INTO kv_store_f4a8a6e8 (key, value)
VALUES (
  't:villa-prince:villa:audit:admin:1640000000000:test123',
  jsonb_build_object(
    'action', 'admin_login_success',
    'timestampMs', 1640000000000,
    'createdAtMs', 1640000000000,
    'ip', '1.2.3.4'
  )
);
```

### Run Cleanup

```bash
curl -X POST "$PROJECT_URL/functions/v1/make-server-f4a8a6e8/platform/cleanup/sessions" \
  -H "x-platform-secret: $PLATFORM_SECRET" \
  -w "\nHTTP Status: %{http_code}\n"
```

### Expected
- `auditDeleted: 1` (logs older than 90 days removed)

---

## Summary Checklist

- [ ] **Test 1:** Rate limiting blocks 11th login attempt within 10 minutes
- [ ] **Test 2:** Successful login creates audit log with IP and timestamp
- [ ] **Test 3:** Availability block/unblock creates audit entries
- [ ] **Test 4:** iCal feed add/delete creates audit entries
- [ ] **Test 5:** Cleanup endpoint deletes expired sessions
- [ ] **Test 6:** Cleanup endpoint rejects requests without platform secret
- [ ] **Test 7:** Expired session auto-deletes on validation
- [ ] **Test 8:** Multi-tenant cleanup works across all tenants
- [ ] **Test 9:** Audit logs older than 90 days are deleted

---

## Automated Monitoring

### Set Up UptimeRobot (Daily Cleanup)

1. Go to https://uptimerobot.com
2. Create new HTTP monitor:
   - **URL:** `https://mhqrcfarxluqflcrekvv.supabase.co/functions/v1/make-server-f4a8a6e8/platform/cleanup/sessions`
   - **Type:** POST
   - **Custom HTTP Headers:**
     ```
     x-platform-secret: <YOUR_PLATFORM_BOOTSTRAP_SECRET>
     Content-Type: application/json
     ```
   - **Interval:** Daily at 3:00 AM UTC
   - **Alert Contacts:** Your email
   - **Alert Threshold:** 3 consecutive failures

### Monitor Audit Logs

Query audit logs in Supabase SQL Editor:

```sql
-- Recent admin actions (last 24 hours)
SELECT 
  key,
  value->>'action' as action,
  value->>'ip' as ip,
  to_timestamp((value->>'timestampMs')::bigint / 1000.0) as timestamp,
  value->'details' as details
FROM kv_store_f4a8a6e8
WHERE key LIKE 't:%:villa:audit:admin:%'
  AND (value->>'timestampMs')::bigint > extract(epoch from now() - interval '24 hours')::bigint * 1000
ORDER BY (value->>'timestampMs')::bigint DESC
LIMIT 50;
```

---

**Status:** ✅ All tests documented and ready to run
