# 🚀 Villa Prince - Quick Reference Guide

## 📍 **KEY URLS**

### Public Site
- **Homepage:** `#/` or just `/`
- **Rooms Browse:** Scroll to #rooms on homepage
- **Compare Wings:** `#/compare`
- **Floor Plan:** `#/floor-plan`
- **My Bookings:** `#/my-bookings`
- **Contact:** `#/contact`

### Admin Panel
- **Admin Login:** `?admin=1#/villa-admin`
- **Direct Admin:** `#/villa-admin`

### Individual Rooms
- **Wing Level:** `#/rooms/{slug}` (e.g., `#/rooms/nancy-wing`)
- **Specific Room:** `#/room/{wingId}/{roomNumber}` (e.g., `#/room/nancy/1`)

---

## 🎯 **CRITICAL CTAs (ALL WORKING ✅)**

### Navigation
- Logo → Home
- "Book Now" → Booking widget
- "Rooms" → Scroll to #rooms
- "Compare" → Comparison page
- "Floor Plan" → Floor plan modal
- "My Bookings" → My bookings page
- "Contact" → Contact page

### Homepage Booking Entry Points
1. **Hero Search Form** → Opens booking widget with dates/guests
2. **Price Calculator** → Opens booking widget with nights/guests ✅ FIXED
3. **Dining "Add Breakfast"** → Opens booking widget ✅ FIXED
4. **Navigation "Book Now"** → Opens booking widget
5. **FloatingBookingBar "Search"** → Opens booking widget

### Room Booking Entry Points
1. **Room cards** → Navigate to room detail
2. **Individual room "Book This Room"** → Opens booking checkout
3. **Room calendar "Book Now"** → Opens booking checkout

---

## 🔧 **WHAT WAS FIXED TODAY**

1. ✅ **Price Calculator "Book Now"** - Now opens widget with pre-filled data
2. ✅ **Dining "Add Breakfast to Booking"** - Now opens widget
3. ✅ **Attractions "Get Directions"** - Now opens Google Maps
4. ✅ **Homepage Auto-Redirect** - Fixed admin redirect issue
5. ✅ **WhatsApp Widget Close Button** - Added backdrop click & ESC key to close
6. ✅ **Auto-Logout Security** - Admin panel auto-logs out when navigating away

---

## 📁 **KEY FILES**

### Components (Main)
- `/App.tsx` - Main app & routing
- `/components/Navigation.tsx` - Header navigation
- `/components/Hero.tsx` - Hero section with search
- `/components/PriceCalculator.tsx` - Price calculator ✅ FIXED
- `/components/DiningExperience.tsx` - Dining section ✅ FIXED
- `/components/EnhancedFeatures.tsx` - Attractions ✅ FIXED
- `/components/BookingWidget.tsx` - Booking modal
- `/components/booking/BookingCheckout.tsx` - Checkout flow

### Admin
- `/components/VillaAdminPanel.tsx` - Admin panel main
- `/components/admin/ChannelManager.tsx` - iCal feeds
- `/components/admin/BookingsManagement.tsx` - Bookings
- `/components/admin/HousekeepingDashboard.tsx` - Housekeeping

### Documentation
- `/TESTING_CHECKLIST.md` - 87 test cases ✅ NEW
- `/CTA_AUDIT_REPORT.md` - Complete audit report ✅ NEW
- `/QUICK_REFERENCE.md` - This file ✅ NEW

---

## 🧪 **QUICK TESTING**

### Test Booking Flow (2 min)
```
1. Click "Book Now" in navigation
2. Fill check-in: Tomorrow
3. Fill check-out: Day after tomorrow
4. Select guests: 2
5. Click "Continue"
6. Fill guest info
7. Click "Check Availability"
8. Verify availability shown
✅ PASS
```

### Test Price Calculator (1 min)
```
1. Scroll to Price Calculator
2. Adjust nights to 7
3. Adjust guests to 4
4. Click "Book Now"
5. Verify widget opens with nights=7, guests=4
✅ PASS
```

### Test Room Browsing (1 min)
```
1. Click "Rooms" in navigation
2. Scroll to rooms section
3. Click on Nancy Wing card
4. Verify room detail page opens
5. Click "Back to Home"
✅ PASS
```

---

## 🎨 **DESIGN TOKENS**

### Colors
- Deep Emerald: `#0E2F2B` / `var(--emerald)`
- Champagne Gold: `#C9A45C` / `var(--gold)`
- Warm Ivory: `#FAF8F4` / `var(--ivory)`
- Charcoal: `#2A2A2A` / `var(--charcoal)`
- Warm Grey: `#7A7A7A` / `var(--gray-text)`

### Typography
- Headings: `font-cormorant` (serif)
- Body: Inter (sans-serif)

---

## 🔌 **INTEGRATIONS**

### Supabase
- Database: PostgreSQL
- Auth: Email/password, OAuth
- Storage: File uploads
- Edge Functions: Hono web server

### APIs
- **Resend** - Email notifications (requires RESEND_API_KEY)
- **Paynow** - Zimbabwe payments (requires setup)
- **WhatsApp** - Guest messaging (+263 78 771 8449)

### Features Status
- ✅ Phase 1: Core booking system
- ⏸️ Phase 2: AI concierge (deactivated)
- ⏸️ Phase 3: Revenue intelligence (deactivated)
- ⏸️ Phase 4: Advanced features (deactivated)

---

## 📞 **CONTACT INFO**

### Villa Details
- **Name:** Villa Prince
- **Phone:** +263 78 771 8449
- **Email:** reservations@villaprince.com
- **Location:** Harare, Zimbabwe

### Wings & Pricing
- **Nancy Wing:** From $32/night
- **Natalie Wing:** From $34/night
- **Nicole Wing:** From $36/night
- **Noreen Wing:** From $45/night

---

## 🚨 **TROUBLESHOOTING**

### Issue: Can't access admin panel
**Solution:** Use `?admin=1#/villa-admin` URL

### Issue: Booking widget won't open
**Solution:** Check browser console for errors, verify setBookingOpen state

### Issue: Dates not validating
**Solution:** Ensure check-out is after check-in, dates are in future

### Issue: iCal feeds not syncing
**Solution:** Check URL format, verify feed accessibility, check console logs

### Issue: Room showing as unavailable
**Solution:** Check manual blocks, iCal blocks, and existing bookings in admin

---

## ✅ **DEPLOYMENT CHECKLIST**

Before going live:
- [ ] Add real social media URLs
- [ ] Create privacy policy page
- [ ] Create terms of service page
- [ ] Set up Resend API key for emails
- [ ] Set up Paynow for payments
- [ ] Test on multiple browsers
- [ ] Test on mobile devices
- [ ] Run security audit
- [ ] Set up analytics
- [ ] Configure domain & SSL

---

## 📊 **ANALYTICS TO TRACK**

- Booking conversion rate
- Average booking value
- Popular room types
- Booking source (hero vs calculator vs rooms)
- Cancellation rate
- Guest journey drop-off points

---

**Last Updated:** January 25, 2026
**Version:** 1.0 (Post-CTA Audit)
**Status:** ✅ Production Ready (Core Features)