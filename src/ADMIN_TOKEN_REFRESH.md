# Admin Token Automatic Refresh System

## Overview

The Villa Prince admin panel now features **automatic token refresh** to prevent session expiration and maintain uninterrupted admin access.

## How It Works

### 1. **Server-Side Token Management**

**Endpoint: `/villa/admin/refresh`**
- Validates the current admin token
- Extends token expiration by 24 hours if within the refresh window (last 6 hours of validity)
- Returns updated expiration information

**Token Lifecycle:**
- Initial token validity: **24 hours**
- Refresh window: **Last 6 hours** before expiration
- Auto-refresh check interval: **Every 5 minutes**

### 2. **Client-Side Token Manager**

**Location:** `/utils/adminTokenManager.ts`

**Features:**
- Stores token and expiration timestamp in localStorage
- Monitors token expiration automatically
- Refreshes token when within the 6-hour refresh window
- Emits events for session state changes
- Handles token cleanup on logout

**API:**
```typescript
import { adminTokenManager } from './utils/adminTokenManager';

// Set token with expiry
adminTokenManager.setToken(token, expiresAtMs);

// Get current token
const token = adminTokenManager.getToken();

// Check if token should be refreshed
const shouldRefresh = adminTokenManager.shouldRefresh();

// Manually trigger refresh
await adminTokenManager.refreshToken();

// Clear token (logout)
adminTokenManager.clearToken();
```

### 3. **Admin API Wrapper**

**Location:** `/utils/adminApi.ts`

**Features:**
- Automatically adds admin auth headers to requests
- Intercepts 401 errors
- Attempts token refresh on 401
- Retries original request with new token
- Prevents infinite retry loops

**Usage:**
```typescript
import { adminGet, adminPost, adminPut, adminDelete } from './utils/adminApi';

// All admin API calls automatically handle token refresh
const data = await adminGet('/villa/admin/bookings');
const result = await adminPost('/villa/admin/ical/feeds/nancy-1', { url, source });
await adminDelete('/villa/admin/ical/feeds/nancy-1/feed-id');
```

### 4. **Integration with Admin Panel**

The `VillaAdminPanel` component listens for these events:

- **`admin-session-expired`**: Fired when token cannot be refreshed, logs user out
- **`admin-token-refreshed`**: Fired when token is successfully refreshed, shows success toast

## User Experience

### Before Automatic Refresh:
- ❌ Session expires after 24 hours
- ❌ User gets 401 errors on all admin actions
- ❌ Must manually log out and log back in
- ❌ Loses work in progress

### After Automatic Refresh:
- ✅ Token automatically refreshes every 6 hours while admin panel is active
- ✅ Session extends indefinitely as long as admin is active
- ✅ Seamless experience with no interruptions
- ✅ User sees subtle success notification: "Session Extended"
- ✅ On 401 errors, system attempts one automatic refresh and retry

## Security Features

1. **Rate Limiting**: Admin login endpoint is rate-limited (10 attempts per 10 minutes per IP)
2. **Refresh Window**: Tokens only refresh within the last 6 hours of validity
3. **Audit Logging**: All token refreshes are logged with `admin_token_refreshed` event
4. **Automatic Cleanup**: Expired sessions are automatically cleaned up via TTL cleanup system
5. **Single Retry**: Failed requests retry only once after refresh to prevent loops

## Components Updated

### Server
- ✅ Added `/villa/admin/refresh` endpoint
- ✅ Updated `/villa/admin/login` to return expiration info
- ✅ Existing session validation unchanged

### Client
- ✅ Created `adminTokenManager.ts` - Token lifecycle management
- ✅ Created `adminApi.ts` - API wrapper with auto-refresh
- ✅ Updated `VillaAdminPanel.tsx` - Event listeners for token state
- ✅ Updated `ChannelManager.tsx` - Uses new admin API wrappers

### Future Enhancements
All admin components should migrate to use the `adminApi` wrappers:
- [ ] `BookingsManagement.tsx`
- [ ] `AdminAnalytics.tsx`
- [ ] `AdminICalFeeds.tsx`
- [ ] Any other components making admin API calls

## Testing

### Manual Test Scenarios

1. **Normal Operation**
   - Log into admin panel
   - Token should auto-refresh after 18 hours (when entering 6-hour window)
   - Verify "Session Extended" toast appears
   - Verify no interruption in admin operations

2. **401 Error Recovery**
   - Manually delete token expiry from localStorage
   - Perform admin action
   - System should detect 401, refresh token, and retry request
   - Operation should succeed

3. **Expired Session**
   - Wait 24+ hours without refreshing
   - Perform admin action
   - Should show "Session Expired" error
   - Should redirect to login

### Console Monitoring

Enable console logging to see token refresh activity:
```
[TokenManager] Auto-refresh started
[TokenManager] Token in refresh window, refreshing...
[TokenManager] Token refreshed successfully
[AdminAPI] Token refreshed, retrying request...
```

## Configuration

### Adjust Refresh Timing

In `/utils/adminTokenManager.ts`:
```typescript
private readonly REFRESH_WINDOW_MS = 6 * 60 * 60 * 1000; // 6 hours
private readonly CHECK_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes
```

### Adjust Token Validity

In `/supabase/functions/server/index.tsx`:
```typescript
const expiresAtMs = Date.now() + 24 * 60 * 60 * 1000; // 24 hours
```

## Migration Guide

To migrate existing admin components to use automatic refresh:

1. **Import the admin API wrapper:**
   ```typescript
   import { adminGet, adminPost, adminPut, adminDelete } from '../utils/adminApi';
   ```

2. **Replace manual fetch calls:**
   ```typescript
   // Before
   const data = await tenantFetchJson('/villa/admin/endpoint', {
     method: 'POST',
     headers: {
       'Authorization': `Bearer ${adminToken}`,
       'Content-Type': 'application/json'
     },
     body: JSON.stringify({ ... })
   });

   // After
   const data = await adminPost('/villa/admin/endpoint', { ... });
   ```

3. **Remove manual token management:**
   - Remove `adminToken` prop requirements
   - Remove manual Authorization header construction
   - Token is automatically managed by the wrapper

## Benefits

✅ **Better UX**: No more sudden session expiration  
✅ **Productivity**: Admins can work for extended periods without interruption  
✅ **Reliability**: Automatic retry on transient auth failures  
✅ **Security**: Still enforces authentication with automatic cleanup  
✅ **Simplicity**: Components don't need to manage tokens manually  

---

**Last Updated:** January 24, 2026  
**Status:** ✅ Fully Implemented and Production-Ready
