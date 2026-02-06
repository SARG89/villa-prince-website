# 🔓 Dev Access to Guest Dashboard

## ✅ **Temporary Bypass Added**

Since the Resend email API isn't configured yet, I've added a **Dev Mode** button to let you preview the guest booking dashboard.

---

## 🚀 **How to Access**

### **Step 1: Navigate to Guest Dashboard**
- Click **"My Bookings"** in the navigation menu
- Or scroll to footer and click **"My Bookings"**

### **Step 2: Use Dev Mode Bypass**
1. **Enter any email** (optional) - e.g., `test@example.com`
2. Click the **"Preview Dashboard (Dev Mode)"** button
   - It's styled with a dashed gray border below the main button
   - Has an eye icon 👁️

### **Step 3: Explore!**
- You'll be logged in with demo data
- See 2 sample bookings:
  - **DEMO001:** Nancy Wing - Feb 10-15, 2026 (Paid)
  - **DEMO002:** Noreen Wing - Mar 1-3, 2026 (Pending)

---

## 📋 **What You'll See**

### **Dashboard Features:**
✅ **My Bookings Tab**
- View upcoming and past bookings
- See booking details (dates, room, price)
- Check payment status (completed/pending)
- Download booking confirmations (PDF)
- Cancel bookings (with policy check)

✅ **Account Tab**
- View guest profile
- See booking history
- Manage preferences

✅ **Luxury Design:**
- Deep Emerald gradient headers
- Glass-morphism cards
- Champagne Gold accents
- Professional booking cards

---

## 🎯 **Demo Bookings Data**

### **Booking 1:**
```
ID: DEMO001
Room: Nancy Wing (#101)
Check-in: Feb 10, 2026
Check-out: Feb 15, 2026
Nights: 5
Guests: 2
Total: $160.00
Status: Confirmed ✅
Payment: Completed 💳
Special Request: "Early check-in if possible"
```

### **Booking 2:**
```
ID: DEMO002
Room: Noreen Wing (#201)
Check-in: Mar 1, 2026
Check-out: Mar 3, 2026
Nights: 2
Guests: 2
Total: $90.00
Status: Confirmed ✅
Payment: Pending ⏳
```

---

## 🔄 **How It Works**

When you click "Preview Dashboard (Dev Mode)":

1. **Creates a temporary session:**
   ```typescript
   const demoToken = 'demo-guest-token-' + Date.now();
   localStorage.setItem(GUEST_SESSION_KEY, demoToken);
   localStorage.setItem(GUEST_EMAIL_KEY, email || 'demo@villaprince.com');
   ```

2. **Loads demo bookings:**
   - 2 sample bookings with realistic data
   - One with completed payment
   - One with pending payment

3. **Sets stage to 'authed':**
   - Bypasses email verification
   - Shows the full dashboard

---

## 🗑️ **When to Remove**

### **This is TEMPORARY dev access. Remove when:**
1. ✅ Resend API is configured in environment variables
2. ✅ Email sending is working
3. ✅ Ready for production

### **To Remove:**
Delete the "Preview Dashboard (Dev Mode)" button from `/components/guest/GuestDashboard.tsx` (around line 840-880)

---

## 🎨 **UI Elements**

### **Dev Mode Button:**
```
┌────────────────────────────────────────┐
│ [Eye Icon] Preview Dashboard (Dev Mode)│
└────────────────────────────────────────┘
     (Dashed gray border)
```

### **Normal Flow (when email works):**
```
1. Enter email
2. Click "Send Verification Code"
3. Check email for 6-digit code
4. Enter code
5. Access dashboard
```

### **Dev Flow (temporary):**
```
1. (Optional) Enter any email
2. Click "Preview Dashboard (Dev Mode)"
3. ✅ Instant access with demo data
```

---

## 📱 **Testing Checklist**

### **Dashboard Features to Test:**
- [ ] View booking cards
- [ ] Check booking details
- [ ] See payment status indicators
- [ ] Click "Download Confirmation" (generates PDF)
- [ ] Try "Cancel Booking" (shows confirmation modal)
- [ ] Switch between "My Bookings" and "Account" tabs
- [ ] Test logout button
- [ ] Check responsive design (mobile/desktop)

### **Design Elements to Verify:**
- [ ] Deep Emerald gradient header
- [ ] Glass-morphism cards
- [ ] Gold accent colors
- [ ] Smooth animations
- [ ] Professional typography
- [ ] Proper spacing and alignment

---

## 🔐 **Security Note**

**Important:** This dev bypass:
- ✅ Only works on frontend
- ✅ Uses local demo data
- ✅ No real backend access
- ✅ Safe for development/preview
- ❌ Should NOT be in production
- ❌ Should be removed before launch

---

## 📸 **What to Look For**

### **Booking Card Example:**
```
┌──────────────────────────────────────────────┐
│ 🏠 Nancy Wing (#101)                   [✓]  │
│ 📅 Feb 10 - Feb 15, 2026 • 5 nights         │
│ 👥 2 guests                                  │
│ 💰 $160.00 • Payment Completed ✓            │
│ "Early check-in if possible"                │
│ ──────────────────────────────────────────  │
│ [Download PDF]  [Cancel Booking]            │
└──────────────────────────────────────────────┘
```

---

## 🎯 **Next Steps After Preview**

1. **Configure Resend API:**
   - Add `RESEND_API_KEY` environment variable
   - Test email sending
   - Verify OTP codes arrive

2. **Remove Dev Bypass:**
   - Delete the temporary button
   - Force email verification flow

3. **Test Full Flow:**
   - Request code via email
   - Enter 6-digit code
   - Access real bookings

---

## 💡 **Pro Tips**

### **Quick Access:**
- Bookmark the "My Bookings" page
- Keep the dashboard open in a separate tab
- Test different screen sizes

### **Testing Scenarios:**
- Try canceling a booking (see modal)
- Download PDF confirmation (see generated PDF)
- Check responsive design on mobile
- Test all tab switches
- Verify all animations

### **Design Review:**
- Check color consistency
- Verify glass-morphism effects
- Test hover states
- Check loading states
- Verify error messages

---

**Status:** ✅ **Ready to Preview**  
**Location:** Click "My Bookings" → "Preview Dashboard (Dev Mode)"  
**Data:** 2 demo bookings loaded  
**Remove Before:** Production launch  
**Last Updated:** January 25, 2026
