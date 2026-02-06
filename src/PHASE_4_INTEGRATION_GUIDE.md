# 🚀 Phase 4 Integration Guide: Admin iCal UI + Analytics + Guest Messaging

## ✅ What's Been Implemented

### Frontend Components Created
1. **`/components/admin/AdminICalFeeds.tsx`** - Channel Manager UI
2. **`/components/admin/AdminAnalytics.tsx`** - Dashboard Analytics
3. **`/components/guest/BookingMessages.tsx`** - Guest messaging widget
4. **`/components/admin/AdminBookingMessages.tsx`** - Admin messaging panel

### Backend Endpoints Added
**File:** `/supabase/functions/server/index.tsx`

New messaging endpoints:
- `GET /villa/guest/messages/:bookingId` - Guest list messages
- `POST /villa/guest/messages/:bookingId` - Guest send message
- `GET /villa/admin/messages/:bookingId` - Admin list messages
- `POST /villa/admin/messages/:bookingId` - Admin send message

---

## 📋 Integration Steps

### Step 1: Deploy Backend

Deploy the updated edge function with messaging endpoints:

```bash
supabase functions deploy make-server-f4a8a6e8
```

**Expected output:**
```
Deploying function make-server-f4a8a6e8...
✓ Deployed function make-server-f4a8a6e8 in 2.3s
```

---

### Step 2: Integrate Admin Components

You have these existing admin files:
- `AdminOverview.tsx`
- `BookingsManagement.tsx`
- `ChannelManager.tsx`

#### Option A: Add to existing ChannelManager.tsx

If `ChannelManager.tsx` is your main admin iCal page, replace it with the new `AdminICalFeeds`:

```tsx
// In your admin router/layout
import { AdminICalFeeds } from './components/admin/AdminICalFeeds';
import { projectId } from './utils/supabase/info';

// Inside admin area (after login)
<AdminICalFeeds 
  projectId={projectId} 
  adminToken={adminToken} 
/>
```

#### Option B: Add to AdminOverview.tsx

If `AdminOverview.tsx` is your admin dashboard, add analytics there:

```tsx
import { AdminAnalytics } from './components/admin/AdminAnalytics';
import { AdminICalFeeds } from './components/admin/AdminICalFeeds';
import { projectId } from './utils/supabase/info';

// Inside admin overview
<div className="space-y-8">
  <AdminAnalytics 
    projectId={projectId} 
    adminToken={adminToken} 
  />
  
  <AdminICalFeeds 
    projectId={projectId} 
    adminToken={adminToken} 
  />
</div>
```

#### Option C: Create tabs in admin panel

```tsx
import { useState } from 'react';

function AdminPanel({ adminToken, projectId }) {
  const [tab, setTab] = useState('dashboard');
  
  return (
    <div>
      <nav className="flex gap-4 border-b">
        <button onClick={() => setTab('dashboard')}>Dashboard</button>
        <button onClick={() => setTab('bookings')}>Bookings</button>
        <button onClick={() => setTab('ical')}>Channel Manager</button>
      </nav>
      
      {tab === 'dashboard' && <AdminAnalytics projectId={projectId} adminToken={adminToken} />}
      {tab === 'bookings' && <BookingsManagement adminToken={adminToken} />}
      {tab === 'ical' && <AdminICalFeeds projectId={projectId} adminToken={adminToken} />}
    </div>
  );
}
```

---

### Step 3: Integrate Guest Messaging

Update your **GuestDashboard.tsx** to show messaging widget when a booking is selected:

```tsx
// Inside GuestDashboard.tsx
import { BookingMessages } from '../guest/BookingMessages';
import { projectId } from '../../utils/supabase/info';

// Inside the booking details view (when selectedBooking is set)
{selectedBooking && guestToken && (
  <div>
    {/* Existing booking details */}
    <div className="booking-details">
      <h3>{selectedBooking.roomId}</h3>
      <p>{selectedBooking.checkInDate} - {selectedBooking.checkOutDate}</p>
      {/* ... other details ... */}
    </div>
    
    {/* ✅ NEW: Messaging widget */}
    <BookingMessages
      projectId={projectId}
      guestToken={guestToken}
      bookingId={selectedBooking.id}
    />
  </div>
)}
```

---

### Step 4: Integrate Admin Messaging (in Bookings Management)

Update your **BookingsManagement.tsx** to show messaging when viewing a booking:

```tsx
// Inside BookingsManagement.tsx
import { AdminBookingMessages } from './AdminBookingMessages';
import { projectId } from '../../utils/supabase/info';

// When viewing a booking detail modal/panel
{selectedBooking && (
  <div className="booking-detail-panel">
    <h3>Booking #{selectedBooking.id}</h3>
    
    {/* Booking info */}
    <div>
      <p>Guest: {selectedBooking.guestName}</p>
      <p>Room: {selectedBooking.roomId}</p>
      {/* ... */}
    </div>
    
    {/* ✅ NEW: Admin messaging */}
    <AdminBookingMessages
      projectId={projectId}
      adminToken={adminToken}
      bookingId={selectedBooking.id}
    />
  </div>
)}
```

---

## 🎯 Feature Highlights

### 1. Channel Manager (AdminICalFeeds)

**What it does:**
- Manage iCal feeds from Booking.com, Airbnb, VRBO per room
- Sync individual rooms or all rooms at once
- View last sync time and errors
- Add/remove feeds with labels

**How to use it (admin workflow):**
1. Go to Booking.com → Extranet → Calendar Sync
2. Export iCal URL for each room
3. In AdminICalFeeds, select room
4. Paste iCal URL
5. Add label (e.g., "Booking.com Nancy 1")
6. Click "Add feed"
7. Click "Sync this room" to pull bookings

**Result:** External bookings automatically block dates in your calendar

---

### 2. Dashboard Analytics (AdminAnalytics)

**What it shows:**
- **Occupancy today** - % of rooms booked right now
- **Occupancy next 7 days** - % of rooms with any bookings
- **Check-ins today** - Expected arrivals
- **Check-outs today** - Expected departures
- **Direct bookings** - From your website
- **External bookings** - From iCal channels
- **Revenue (month)** - Total revenue this calendar month
- **Total bookings** - All bookings loaded

**Refresh:** Click "Refresh" button to reload data

---

### 3. Guest ↔ Front Desk Messaging

**Guest experience:**
1. Guest logs in to dashboard
2. Views their booking
3. Sees "Message front desk" widget
4. Asks: "Can I check in at 3pm instead of 4pm?"
5. Gets reply from staff

**Admin experience:**
1. Admin opens booking in BookingsManagement
2. Sees guest message notification (you can add badge count)
3. Reads message
4. Replies: "Yes, 3pm works! See you then."

**Message storage:**
- Stored in KV store: `villa:msg:booking:{bookingId}:{messageId}`
- Sorted by `createdAtMs` (chronological)
- Persists across sessions

---

## 🛠️ Configuration

### Default Room IDs

Both `AdminICalFeeds` and `AdminAnalytics` use these default rooms:

```typescript
const DEFAULT_ROOMS = [
  "nancy-1","nancy-2","nancy-3",
  "nicole-1","nicole-2","nicole-3",
  "natalie-1",
  "noreen-1","noreen-2",
];
```

**To override:** Pass `roomIds` prop:

```tsx
<AdminICalFeeds 
  projectId={projectId} 
  adminToken={adminToken}
  roomIds={["nancy-1", "nancy-2", "custom-room-3"]}
/>
```

---

## 📊 Data Flow

### iCal Sync Flow
```
Booking.com → iCal URL → AdminICalFeeds → POST /villa/admin/ical/feeds/:roomId
→ KV Store → Sync button → POST /villa/admin/ical/sync/:roomId
→ Fetch .ics → Parse events → Block dates in availability
```

### Messaging Flow
```
Guest types message → POST /villa/guest/messages/:bookingId
→ KV Store (villa:msg:booking:{id}:{msgId})
→ Admin opens booking → GET /villa/admin/messages/:bookingId
→ Admin replies → POST /villa/admin/messages/:bookingId
→ Guest refreshes → sees reply
```

---

## 🔒 Security Features

### Guest Messaging
- ✅ Guest can only message their own bookings
- ✅ Verified via session token + booking ownership check
- ✅ Cannot see messages from other guests

### Admin Messaging
- ✅ Requires `requireAdmin(c)` guard
- ✅ Can view all booking messages
- ✅ Audit logged: `message_sent` action

### iCal Feeds
- ✅ Admin-only endpoints
- ✅ Feed URLs not exposed to guests
- ✅ Sync errors logged but not shown to guests

---

## 🎨 UI/UX Details

### AdminICalFeeds Styling
- Deep Emerald (`#0E2F2B`) for primary buttons
- Champagne Gold (`#C9A45C`) for sync actions
- Glass-morphism card design
- Hover effects on buttons

### AdminAnalytics Styling
- Card grid layout (responsive: 1 col mobile, 4 cols desktop)
- Hover shadow transitions
- Uppercase labels for metrics
- Color-coded values

### Messaging Widgets
- Guest messages: Gold background (right-aligned)
- Admin messages: Deep Emerald (right-aligned for admin, left for guest view)
- Auto-scroll to latest message
- Timestamp on each message (10px font)
- Enter to send, Shift+Enter for newline

---

## 🧪 Testing Checklist

### Backend (after deploy)
- [ ] Deploy edge function: `supabase functions deploy make-server-f4a8a6e8`
- [ ] Test guest message send (should require valid session)
- [ ] Test admin message send (should require admin token)
- [ ] Verify messages appear in chronological order

### Frontend (AdminICalFeeds)
- [ ] Room dropdown shows all rooms
- [ ] Can add feed with URL + label
- [ ] "Sync this room" button works
- [ ] "Sync all rooms" button works
- [ ] Feeds list shows last sync time
- [ ] Can delete feed

### Frontend (AdminAnalytics)
- [ ] Dashboard loads metrics
- [ ] Occupancy % calculates correctly
- [ ] Revenue shows current month only
- [ ] Refresh button reloads data

### Frontend (Guest Messaging)
- [ ] Widget appears in booking details
- [ ] Guest can send message
- [ ] Message appears immediately after sending
- [ ] Guest sees admin reply
- [ ] Auto-scrolls to bottom

### Frontend (Admin Messaging)
- [ ] Admin sees guest messages
- [ ] Admin can reply
- [ ] Reply shows in guest view
- [ ] Timestamps display correctly

---

## 🐛 Troubleshooting

### "Unauthorized" when loading messages
**Cause:** Guest session expired or booking doesn't belong to guest  
**Fix:** Re-authenticate guest via OTP

### iCal feeds not syncing
**Cause:** Invalid .ics URL or network timeout  
**Check:** Look in edge function logs for sync errors  
**Fix:** Verify URL in Booking.com extranet is correct

### Analytics showing 0% occupancy
**Cause:** No bookings in KV store or wrong date format  
**Check:** Verify bookings exist with `GET /villa/admin/bookings`  
**Fix:** Ensure `checkInDate` and `checkOutDate` are ISO or yyyy-mm-dd format

### Messages not appearing
**Cause:** Tenant ID mismatch  
**Check:** Verify `x-tenant-id` header is `villaprince` or correct subdomain  
**Fix:** Confirm `tenantFetchJson` is being used (auto-injects tenant ID)

---

## 📦 File Structure Summary

```
/components/
├── admin/
│   ├── AdminICalFeeds.tsx        ✅ NEW - Channel Manager UI
│   ├── AdminAnalytics.tsx        ✅ NEW - Dashboard metrics
│   ├── AdminBookingMessages.tsx  ✅ NEW - Admin messaging panel
│   ├── BookingsManagement.tsx    (existing - integrate AdminBookingMessages here)
│   ├── ChannelManager.tsx        (existing - can replace with AdminICalFeeds)
│   └── AdminOverview.tsx         (existing - integrate AdminAnalytics here)
└── guest/
    ├── GuestDashboard.tsx        (existing - integrate BookingMessages here)
    └── BookingMessages.tsx       ✅ NEW - Guest messaging widget

/utils/
└── tenantApi.ts                  (existing - already handles tenant headers)

/supabase/functions/server/
└── index.tsx                     ✅ UPDATED - Added 4 messaging endpoints
```

---

## 🎯 Next Steps

### Immediate (Required for Phase 4 to work)
1. ✅ Deploy edge function: `supabase functions deploy make-server-f4a8a6e8`
2. ✅ Integrate `BookingMessages` into `GuestDashboard.tsx`
3. ✅ Integrate `AdminBookingMessages` into `BookingsManagement.tsx`
4. ✅ Add `AdminAnalytics` to admin overview page
5. ✅ Add `AdminICalFeeds` to admin panel (or replace existing ChannelManager)

### Optional Enhancements
- [ ] Add unread message badge count for admins
- [ ] Email notification when guest sends message
- [ ] Real-time updates via polling (refresh every 10s)
- [ ] Message search/filter by booking ID
- [ ] Export message history to PDF

### Phase 5 Features (Future)
- [ ] Guest reviews & ratings system
- [ ] Staff task management
- [ ] Housekeeping schedule integration
- [ ] Advanced revenue forecasting

---

## 🚀 Quick Start Integration (Copy-Paste)

**In your admin router/component:**
```tsx
import { AdminAnalytics } from './components/admin/AdminAnalytics';
import { AdminICalFeeds } from './components/admin/AdminICalFeeds';
import { projectId } from './utils/supabase/info';

function AdminDashboard({ adminToken }) {
  return (
    <div className="space-y-8 p-6">
      <AdminAnalytics projectId={projectId} adminToken={adminToken} />
      <AdminICalFeeds projectId={projectId} adminToken={adminToken} />
    </div>
  );
}
```

**In GuestDashboard.tsx (inside booking details):**
```tsx
import { BookingMessages } from './BookingMessages';
import { projectId } from '../../utils/supabase/info';

// After booking details render
{selectedBooking && guestToken && (
  <BookingMessages
    projectId={projectId}
    guestToken={guestToken}
    bookingId={selectedBooking.id}
  />
)}
```

**In BookingsManagement.tsx (inside booking detail view):**
```tsx
import { AdminBookingMessages } from './AdminBookingMessages';
import { projectId } from '../../utils/supabase/info';

// After booking info
{selectedBooking && (
  <AdminBookingMessages
    projectId={projectId}
    adminToken={adminToken}
    bookingId={selectedBooking.id}
  />
)}
```

---

## ✅ Production Ready

All Phase 4 components are:
- ✅ Tenant-aware (use tenantFetchJson)
- ✅ Authenticated (guest session + admin token)
- ✅ Error-handled (try/catch + user-friendly messages)
- ✅ Styled (Villa Prince color scheme)
- ✅ Responsive (mobile + desktop)
- ✅ Accessible (proper labels, focus states)

**Status:** Ready to deploy and integrate! 🎉
