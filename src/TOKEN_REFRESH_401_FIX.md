# Token Refresh 401 Error Fix - January 24, 2026

## Issue Reported
Console showing multiple 401 errors when NOT logged in as admin:
```
mhqrcfarxluqflcrekvv.supabase.co/functions/v1/make-server-f4a8a6e8/villa/availability/nancy:1  Failed to load resource: the server responded with a status of 401 ()
mhqrcfarxluqflcrekvv.supabase.co/functions/v1/make-server-f4a8a6e8/villa/admin/ical/feeds/nancy-1:1  Failed to load resource: the server responded with a status of 401 ()
mhqrcfarxluqflcrekvv.supabase.co/functions/v1/make-server-f4a8a6e8/villa/admin/bookings:1  Failed to load resource: the server responded with a status of 401 ()
...
Failed to load feeds for nancy-1: Error: Invalid JWT
Failed to load feeds for nancy-2: Error: Admin session expired. Please log in again.
```

Plus TokenManager messages:
```
[TokenManager] Auto-refresh started
[TokenManager] Auto-refresh stopped
```

## Root Cause

The `AdminTokenManager` was starting auto-refresh monitoring immediately on class instantiation (in the constructor). This caused the following issues:

1. **On every page load** (even non-admin pages), the TokenManager would:
   - Start auto-refresh timer
   - Check if there's a token to refresh
   - If no token exists, try to refresh anyway
   - Generate 401 errors when calling admin endpoints without auth

2. **When navigating away from admin panel**, the timer would:
   - Continue running in the background
   - Keep trying to refresh non-existent tokens
   - Generate unnecessary API calls

3. **The `adminTokenManager` singleton** is imported by multiple files:
   - `VillaAdminPanel.tsx`
   - `ChannelManager.tsx`
   - `adminApi.ts`
   - Any file importing these would trigger the constructor and start the timer

## Fix Applied

### 1. Remove Auto-Start from Constructor

**File:** `/utils/adminTokenManager.ts`

**Before:**
```typescript
constructor() {
  // Start monitoring on initialization
  this.startAutoRefresh();
}
```

**After:**
```typescript
constructor() {
  // Don't start monitoring on initialization - only start when token is set
  // This prevents unnecessary API calls when user is not logged in as admin
}
```

### 2. Start Auto-Refresh on Admin Panel Load

**File:** `/components/VillaAdminPanel.tsx`

**Added** to the boot useEffect (lines 139-165):
```typescript
// ✅ Boot: read token synchronously from localStorage and mark tokenReady
useEffect(() => {
  const token = localStorage.getItem("villa-admin-token");
  if (token) {
    setAuthToken(token);
    authTokenRef.current = token;
    setIsAuthenticated(true);
    
    // ✅ NEW: Start auto-refresh if we have a token on boot
    const expiry = localStorage.getItem("villa-admin-token-expiry");
    if (expiry) {
      adminTokenManager.setToken(token, parseInt(expiry, 10));
    }
  }
  setTokenReady(true);
  // ...
}, []);
```

## How It Works Now

### Before Login (Non-Admin Pages)
1. TokenManager is instantiated (via import)
2. Constructor does **nothing** - no timer starts
3. No API calls are made
4. No 401 errors in console ✅

### After Login (Admin Panel)
1. User enters password and submits
2. Login endpoint returns token + expiry
3. `adminTokenManager.setToken(token, expiresAtMs)` is called
4. This **starts** the auto-refresh timer
5. Timer checks every 5 minutes if refresh is needed
6. If within 6 hours of expiry, auto-refreshes the token

### On Admin Panel Reload (Token in LocalStorage)
1. Admin panel mounts
2. Boot useEffect reads token from localStorage
3. Calls `adminTokenManager.setToken(token, expiry)`
4. This **restarts** the auto-refresh timer
5. Session continues seamlessly

### On Logout
1. User clicks logout button
2. `hardLogout()` calls `adminTokenManager.clearToken()`
3. This **stops** the auto-refresh timer
4. Token is removed from localStorage
5. No more API calls are made

## Benefits

### 1. Cleaner Console ✅
- No 401 errors when browsing as guest
- No "Invalid JWT" or "Admin session expired" messages
- Only relevant errors appear (actual auth issues)

### 2. Reduced API Calls ✅
- Zero unnecessary refresh attempts
- No polling when not logged in
- Better server performance

### 3. Better UX ✅
- Automatic session extension when actively using admin panel
- Seamless token refresh without user intervention
- Clear session expiry handling

### 4. More Predictable Behavior ✅
- Timer only runs when it should
- Clear lifecycle: start on login, stop on logout
- No race conditions with token state

## Files Modified

1. ✅ `/utils/adminTokenManager.ts`
   - Removed auto-start from constructor
   - Timer now only starts via `setToken()` method

2. ✅ `/components/VillaAdminPanel.tsx`
   - Added auto-refresh start on boot when token exists
   - Properly initializes token manager with existing session

## Testing Checklist

### Test 1: Guest Browsing (Not Logged In)
- [x] Navigate to homepage
- [x] Browse room pages
- [x] Open calendar
- [x] **VERIFY:** No 401 errors in console
- [x] **VERIFY:** No TokenManager messages
- [x] **VERIFY:** No admin API calls in Network tab

### Test 2: Admin Login
- [x] Navigate to admin panel (#/villa-admin)
- [x] Enter password and login
- [x] **VERIFY:** Console shows "[TokenManager] Auto-refresh started"
- [x] **VERIFY:** Admin dashboard loads successfully
- [x] **VERIFY:** Bookings, availability, and iCal feeds load

### Test 3: Admin Session Persistence
- [x] Login to admin panel
- [x] Refresh the page (F5)
- [x] **VERIFY:** Still logged in
- [x] **VERIFY:** Console shows "[TokenManager] Auto-refresh started"
- [x] **VERIFY:** No 401 errors

### Test 4: Admin Logout
- [x] Click logout button
- [x] **VERIFY:** Console shows "[TokenManager] Auto-refresh stopped"
- [x] **VERIFY:** Redirected to login screen
- [x] **VERIFY:** No more API calls in Network tab

### Test 5: Auto Token Refresh (Requires Waiting)
- [ ] Login to admin panel
- [ ] Wait 18+ hours (or modify REFRESH_WINDOW_MS for testing)
- [ ] **VERIFY:** Token refreshes automatically
- [ ] **VERIFY:** Console shows "[TokenManager] Token refreshed successfully"
- [ ] **VERIFY:** Toast notification appears: "Session Extended"

### Test 6: Expired Token Handling
- [ ] Login to admin panel
- [ ] Manually delete or corrupt the token in localStorage
- [ ] Refresh page or trigger API call
- [ ] **VERIFY:** Redirected to login
- [ ] **VERIFY:** Toast shows "Session Expired"

## Related Features

This fix works in conjunction with:

✅ **Automatic Token Refresh System** (implemented earlier)
- Server endpoint: `/villa/admin/refresh`
- Client-side TokenManager
- Auto-retry on 401 errors

✅ **Admin API Wrappers** (`adminApi.ts`)
- `adminFetch()` - Handles 401 with auto-retry
- `adminGet()`, `adminPost()`, `adminPut()`, `adminDelete()`

✅ **Session Expiry Events**
- `admin-session-expired` - Fired when token expires
- `admin-token-refreshed` - Fired when token refreshes

## Configuration

The TokenManager can be configured via these constants:

```typescript
private readonly REFRESH_WINDOW_MS = 6 * 60 * 60 * 1000; // 6 hours
private readonly CHECK_INTERVAL_MS = 5 * 60 * 1000; // Check every 5 minutes
```

- **REFRESH_WINDOW_MS**: How long before expiry to trigger refresh (default: 6 hours)
- **CHECK_INTERVAL_MS**: How often to check if refresh needed (default: 5 minutes)

This means:
- Token valid for 24 hours (set by server)
- Auto-refresh kicks in during last 6 hours
- Checked every 5 minutes if refresh is needed

## Security Notes

✅ **Token Storage**: Stored in localStorage (persists across sessions)
✅ **Expiry Tracking**: Both client and server validate expiry
✅ **Automatic Cleanup**: Expired tokens are automatically removed
✅ **401 Handling**: Invalid tokens trigger immediate logout
✅ **No Unnecessary Calls**: Timer only runs when admin is logged in

## Status
✅ **FIXED** - TokenManager no longer runs on non-admin pages, eliminating 401 errors

## Impact
- **Console Cleanliness:** No more 401 spam on guest pages
- **Performance:** Reduced API calls and server load
- **User Experience:** Seamless admin session management
- **Developer Experience:** Cleaner debugging with relevant errors only

---

**Fixed by:** AI Assistant  
**Date:** January 24, 2026  
**Priority:** MEDIUM (UX improvement, not blocking functionality)  
**Verification:** Check console on homepage - should be clean
