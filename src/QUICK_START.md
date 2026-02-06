# ⚡ VILLA PRINCE - 5-MINUTE QUICK START GUIDE

## 🚀 **GET RUNNING IN 5 STEPS**

### **STEP 1: Set Environment Variables** (2 minutes)

Go to your Supabase project → Settings → Edge Functions → Secrets

Add these 3 required keys:

```bash
RESEND_API_KEY=re_xxxxxxxxxxxxx
PAYNOW_INTEGRATION_ID=12345
PAYNOW_INTEGRATION_KEY=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
```

**Where to get them:**
- **Resend:** Sign up at https://resend.com → Get API key
- **Paynow:** Login at https://www.paynow.co.zw → Settings → Integration

---

### **STEP 2: Deploy** (1 minute)

```bash
# Deploy the edge function
supabase functions deploy make-server-f4a8a6e8
```

Done! Your backend is live.

---

### **STEP 3: Test Booking** (1 minute)

1. Go to your website
2. Click "Book Now"
3. Select dates & room
4. Fill in guest info:
   - Name: Test Guest
   - Email: your@email.com
   - Phone: +263 XXX XXX XXX
5. Click "Proceed to Payment"
6. Complete Paynow payment

✅ You should receive confirmation email within 30 seconds!

---

### **STEP 4: Access Admin Panel** (30 seconds)

1. Go to: `https://yoursite.com/?admin=1#/villa-admin`
2. Enter admin password (check your env vars)
3. See your test booking in "Bookings Management"

✅ Admin panel is working!

---

### **STEP 5: Train Your Team** (30 seconds)

Show them:
- **Front Desk:** How to confirm bookings & reply to messages
- **Housekeeping:** How to update room status
- **Management:** How to view analytics

Done! You're live! 🎉

---

## 📋 **DAILY OPERATIONS**

### **Morning Routine (5 minutes):**
1. Login to admin panel
2. Check new bookings → Confirm them
3. Check messages → Reply if needed
4. Update housekeeping status

### **Throughout Day:**
- Respond to new messages within 1 hour
- Update room status after cleaning
- Check WhatsApp widget for quick replies

### **Evening:**
- Review tomorrow's check-ins
- Verify rooms are ready
- Block any dates if needed

---

## 🔧 **MOST COMMON TASKS**

### **How to Confirm a Booking:**
1. Admin Panel → Bookings Management
2. Find booking
3. Click "Confirm"
4. Guest gets email automatically

### **How to Block Dates:**
1. Admin Panel → Room Availability
2. Select room wing
3. Pick dates on calendar
4. Click "Block Selected Dates"

### **How to Reply to Guest:**
1. Click green "Messages" button (top-right)
2. Select conversation
3. Type reply → Send
4. Or use WhatsApp/Call button

### **How to Update Room Status:**
1. Admin Panel → Housekeeping Operations
2. Click room card
3. Select new status (Dirty/Cleaning/Clean/Inspected)
4. Optionally add notes

### **How to View Revenue:**
1. Admin Panel → Revenue Analytics
2. Select time period (7d/30d/90d)
3. See occupancy, ADR, RevPAR, revenue

---

## ⚠️ **TROUBLESHOOTING**

| Problem | Solution |
|---------|----------|
| Email not received | Check spam folder, verify Resend API key |
| Payment failed | Check Paynow dashboard, verify credentials |
| Can't login to admin | Clear cache, try incognito mode |
| Booking not showing | Refresh page, check payment completed |
| Room not available | Check if dates blocked in admin panel |

---

## 🎯 **WEEK 1 GOALS**

- [ ] 1+ successful booking
- [ ] All staff trained
- [ ] Zero critical bugs
- [ ] Email delivery 100%
- [ ] Response time <5 minutes

---

## 📞 **NEED HELP?**

**Documentation:**
- `/PRODUCTION_READY_SUMMARY.md` - Complete guide
- `/LAUNCH_CHECKLIST.md` - Detailed checklist
- `/IMPLEMENTATION_COMPLETE.md` - All features explained

**Support:**
- Supabase: https://supabase.com/support
- Resend: support@resend.com
- Paynow: https://www.paynow.co.zw/Support

---

## 🎉 **YOU'RE LIVE!**

Your booking system is now running. Focus on:

1. **Week 1:** Get first real bookings, train staff
2. **Week 2-4:** Collect feedback, fix minor issues
3. **Month 2:** Activate Phase 2 features (chatbot, automated emails)
4. **Month 3+:** Optimize pricing, expand marketing

**Good luck! 🚀**
