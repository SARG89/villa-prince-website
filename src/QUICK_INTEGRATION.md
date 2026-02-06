# 🎯 COPY-PASTE INTEGRATION GUIDE

## Quick Integration (5 Minutes)

### **1. Update Admin Panel**

Add this to the TOP of `/components/VillaAdminPanel.tsx`:

```tsx
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';
import { useSessionRefresh } from '../hooks/useSessionRefresh';
import { CommandPalette } from './ui/CommandPalette';
import { AdminQuickActions } from './ui/FloatingQuickActions';
```

Add these hooks INSIDE the component:

```tsx
export function VillaAdminPanel() {
  // ... existing state ...

  // ✅ 1. Prevent session expiry (CRITICAL)
  useSessionRefresh(10);

  // ✅ 2. Keyboard shortcuts (POWER USER)
  useKeyboardShortcuts({
    'b': () => setActiveTab('bookings'),
    'm': () => setShowMessageCenter(true),
    'a': () => setActiveTab('analytics'),
    'h': () => setActiveTab('housekeeping'),
    'c': () => setActiveTab('channel-manager'),
  });

  // ✅ 3. Command palette data
  const commands = [
    { id: 'bookings', label: 'Go to Bookings', icon: '📅', action: () => setActiveTab('bookings'), keywords: ['reservations', 'orders'] },
    { id: 'messages', label: 'Open Messages', icon: '💬', action: () => setShowMessageCenter(true), keywords: ['inbox', 'chat'] },
    { id: 'analytics', label: 'View Analytics', icon: '📊', action: () => setActiveTab('analytics'), keywords: ['reports', 'stats'] },
    { id: 'housekeeping', label: 'Housekeeping Dashboard', icon: '🧹', action: () => setActiveTab('housekeeping'), keywords: ['rooms', 'cleaning'] },
    { id: 'channel', label: 'Channel Manager', icon: '🔗', action: () => setActiveTab('channel-manager'), keywords: ['ical', 'sync'] },
  ];

  // ... rest of your component ...

  return (
    <div className="min-h-screen ...">
      {/* Your existing content */}

      {/* ✅ Add these at the END, before closing </div> */}
      <CommandPalette commands={commands} />
      <AdminQuickActions
        onNewMessage={() => setShowMessageCenter(true)}
      />
      <BackToTop />
    </div>
  );
}
```

---

### **2. Update Booking Checkout (if still having issues)**

Replace the "Confirm Reservation" button in `/components/booking/BookingCheckout.tsx`:

```tsx
import { SafeButton } from './ui/SafeButton';

// Find this button:
<button onClick={handleConfirm} ...>
  Confirm Reservation
</button>

// Replace with:
<SafeButton onClick={handleConfirm} className="...">
  Confirm Reservation
</SafeButton>
```

---

### **3. Test Checklist**

✅ **Session Refresh:**
- Stay logged in admin for 30+ minutes
- Should NOT get logged out

✅ **Keyboard Shortcuts:**
- Press `b` → Go to bookings
- Press `m` → Open messages
- Press `a` → Go to analytics

✅ **Command Palette:**
- Press `⌘K` (Mac) or `Ctrl+K` (Windows)
- Type "book" → See bookings option
- Press ESC → Closes

✅ **Floating Actions:**
- Scroll down 600px
- See floating action buttons appear
- Hover to see labels

✅ **Booking Button:**
- Go through booking flow
- Click "Confirm Reservation"
- Should NOT redirect to homepage
- Should complete booking

---

## Done! 🎊

Your admin panel now has:
- ✅ No session expiry issues
- ✅ Keyboard shortcuts (b, m, a, h, c)
- ✅ Command palette (⌘K)
- ✅ Floating quick actions
- ✅ Rock-solid booking flow

**If you see ANY errors in console, check that you're using:**
```tsx
const { useState, useEffect } = React;
```

**Instead of:**
```tsx
import { useState, useEffect } from 'react';
```
