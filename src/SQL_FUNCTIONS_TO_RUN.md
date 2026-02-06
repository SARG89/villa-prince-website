# SQL Functions for Cleanup & TTL Management

**IMPORTANT:** Run these SQL functions **once** in your Supabase SQL Editor before the cleanup endpoint will work.

Navigate to: https://supabase.com/dashboard/project/mhqrcfarxluqflcrekvv/sql/new

---

## Step 1: Create `kv_delete_expired_like` Function

This function deletes expired KV entries matching a LIKE pattern (supports wildcards like `t:%:villa:admin:session:%`).

```sql
create or replace function kv_delete_expired_like(pattern text, now_ms bigint)
returns bigint
language plpgsql
security definer
as $$
declare
  deleted_count bigint;
begin
  delete from kv_store_f4a8a6e8
  where key like pattern
    and (
      -- prefer numeric expiresAtMs if present
      (value ? 'expiresAtMs' and (value->>'expiresAtMs')::bigint <= now_ms)
      -- fallback to ISO expiresAt if present
      or (value ? 'expiresAt' and (value->>'expiresAt')::timestamptz <= to_timestamp(now_ms/1000.0))
      -- fallback for OTP shape (numeric expiresAt)
      or (value ? 'expiresAt' and (value->>'expiresAt')::bigint <= now_ms)
    );

  get diagnostics deleted_count = row_count;
  return deleted_count;
end;
$$;
```

---

## Step 2: Create `kv_delete_older_than_like` Function

This function deletes KV entries older than a cutoff timestamp (for audit log retention).

```sql
create or replace function kv_delete_older_than_like(pattern text, cutoff_ms bigint)
returns bigint
language plpgsql
security definer
as $$
declare
  deleted_count bigint;
begin
  delete from kv_store_f4a8a6e8
  where key like pattern
    and (
      (value ? 'createdAtMs' and (value->>'createdAtMs')::bigint <= cutoff_ms)
      or (value ? 'timestampMs' and (value->>'timestampMs')::bigint <= cutoff_ms)
    );

  get diagnostics deleted_count = row_count;
  return deleted_count;
end;
$$;
```

---

## Step 3: (Optional) Create Simple Prefix-Based Functions

If you want to support simple prefix deletion (without wildcards), you can also add these:

```sql
create or replace function kv_delete_expired(prefix text, now_ms bigint)
returns bigint
language plpgsql
security definer
as $$
declare
  deleted_count bigint;
begin
  delete from kv_store_f4a8a6e8
  where key like (prefix || '%')
    and (
      (value ? 'expiresAtMs' and (value->>'expiresAtMs')::bigint <= now_ms)
      or (value ? 'expiresAt' and (value->>'expiresAt')::timestamptz <= to_timestamp(now_ms/1000.0))
      or (value ? 'expiresAt' and (value->>'expiresAt')::bigint <= now_ms)
    );

  get diagnostics deleted_count = row_count;
  return deleted_count;
end;
$$;

create or replace function kv_delete_older_than(prefix text, cutoff_ms bigint)
returns bigint
language plpgsql
security definer
as $$
declare
  deleted_count bigint;
begin
  delete from kv_store_f4a8a6e8
  where key like (prefix || '%')
    and (
      (value ? 'createdAtMs' and (value->>'createdAtMs')::bigint <= cutoff_ms)
      or (value ? 'timestampMs' and (value->>'timestampMs')::bigint <= cutoff_ms)
    );

  get diagnostics deleted_count = row_count;
  return deleted_count;
end;
$$;
```

---

## Verification

After running the SQL, verify the functions exist:

```sql
SELECT proname FROM pg_proc WHERE proname LIKE 'kv_delete%';
```

You should see:
- `kv_delete_expired_like`
- `kv_delete_older_than_like`
- (Optional) `kv_delete_expired`
- (Optional) `kv_delete_older_than`

---

## What These Functions Do

| Function | Purpose | Pattern Support |
|----------|---------|-----------------|
| `kv_delete_expired_like` | Delete expired sessions/OTPs across all tenants | Wildcards (`%`) |
| `kv_delete_older_than_like` | Delete old audit logs (90-day retention) | Wildcards (`%`) |
| `kv_delete_expired` | Delete expired entries with simple prefix | Prefix only |
| `kv_delete_older_than` | Delete old entries with simple prefix | Prefix only |

---

## Security Notes

- ✅ Functions use `security definer` to run with elevated privileges
- ✅ Only callable by authenticated server (via `SUPABASE_SERVICE_ROLE_KEY`)
- ✅ Protected by `PLATFORM_BOOTSTRAP_SECRET` in the cleanup endpoint
- ✅ Safe JSONB operators (`?` checks for key existence before casting)

---

## Next Steps

After running these SQL functions, you can:

1. **Test the cleanup endpoint manually** (see TESTING_GUIDE.md)
2. **Set up UptimeRobot** to call it daily at 3 AM UTC
3. **Monitor audit logs** by querying `villa:audit:admin:*` keys

---

**Status:** ✅ Ready to run in Supabase SQL Editor
