# 🚨 Production Rollback Plan - Villa Prince

## Purpose

This document provides step-by-step instructions for rolling back to the previous version if critical issues are discovered after deployment.

---

## 🎯 When to Rollback

**Rollback IMMEDIATELY if:**
- ❌ Payments are failing (guests can't complete bookings)
- ❌ Admin cannot login (locked out of admin panel)
- ❌ Bookings are not saving to database
- ❌ Guest dashboard is completely broken
- ❌ Website is showing white screen/500 errors

**DO NOT rollback for:**
- ✅ One admin section shows error boundary (expected behavior - user can retry)
- ✅ Toast notification doesn't appear (minor UI issue)
- ✅ Slow loading (optimize later)
- ✅ Cosmetic issues (fix with hotfix)

---

## 📋 Pre-Deployment Checklist

**Before you deploy, ensure you have:**

- [ ] **Database Backup** - Supabase automatic backups enabled
- [ ] **Git Commit Hash** - Note the current production commit
- [ ] **Previous Version URL** - If using Vercel/Netlify, note the previous deployment URL
- [ ] **Admin Access** - Admin password ready
- [ ] **Test Booking Data** - Test credit card info ready

**Record these values:**

```
Deployment Date/Time: _______________
Git Commit (Current): _______________
Git Commit (Previous): _______________
Database Backup Time: _______________
Deployed By: _______________
```

---

## 🔄 Rollback Methods

### **Method 1: Figma Sites Rollback** (Fastest - 30 seconds)

**If using Figma Sites:**

1. Open Figma Sites dashboard
2. Go to "Deployments" or "History"
3. Find the previous working deployment
4. Click "Restore" or "Rollback"
5. Verify site is live (check homepage + admin login)

**Time:** 30 seconds  
**Risk:** None (instant rollback)

---

### **Method 2: Git Revert** (If using Git deployment - 2 minutes)

**If using Vercel, Netlify, or similar:**

1. **Find previous commit hash:**
   ```bash
   git log --oneline -5
   ```

2. **Revert to previous commit:**
   ```bash
   # Option A: Hard reset (destructive, use with caution)
   git reset --hard <previous-commit-hash>
   git push origin main --force
   
   # Option B: Create revert commit (safer)
   git revert <bad-commit-hash>
   git push origin main
   ```

3. **Trigger deployment:**
   - Vercel/Netlify will auto-deploy on push
   - Or manually trigger in dashboard

4. **Verify:**
   - Check homepage loads
   - Test admin login
   - Test booking flow

**Time:** 2-5 minutes  
**Risk:** Low (can always re-deploy)

---

### **Method 3: Database Rollback** (If data corruption - 10 minutes)

**If bookings/data are corrupted:**

1. **Access Supabase Dashboard:**
   - Go to https://supabase.com/dashboard
   - Select your project

2. **Navigate to Backups:**
   - Click "Database" → "Backups"
   - Find latest backup before deployment

3. **Restore Database:**
   - Click "Restore" on backup
   - Confirm restoration
   - Wait for process to complete (2-5 minutes)

4. **Verify Data:**
   - Check bookings table
   - Verify room availability
   - Test admin login

**Time:** 10-15 minutes  
**Risk:** Medium (may lose 1-2 hours of bookings if restore is old)

---

## 🔍 Verification Checklist

After rollback, verify these critical functions:

### **Guest-Facing (Critical)**
- [ ] Homepage loads correctly
- [ ] Room pages show prices
- [ ] Booking form works
- [ ] Payment processing works (test with sandbox)
- [ ] Confirmation email sends
- [ ] Guest dashboard accessible

### **Admin Panel (Critical)**
- [ ] Admin login works (?admin=1#/villa-admin)
- [ ] Bookings list loads
- [ ] Can confirm/cancel bookings
- [ ] Room availability calendar shows
- [ ] Can block/unblock rooms

### **Background Services (Important)**
- [ ] Email notifications sending (check Resend dashboard)
- [ ] Session refresh working (check console logs)
- [ ] Channel manager syncing (if active)

---

## 📞 Emergency Contacts

**If rollback fails or you need help:**

1. **Figma Support:**
   - Help: https://help.figma.com
   - Status: https://status.figma.com

2. **Supabase Support:**
   - Dashboard: https://supabase.com/dashboard
   - Status: https://status.supabase.com
   - Docs: https://supabase.com/docs

3. **Payment Provider (Paynow):**
   - Support: [Add Paynow support contact]
   - Dashboard: [Add Paynow dashboard URL]

4. **Email Service (Resend):**
   - Dashboard: https://resend.com/dashboard
   - Status: https://resend.com/status

---

## 🛠️ Post-Rollback Actions

**After successful rollback:**

1. **Notify team:**
   - "Rolled back to previous version due to [issue]"
   - "Investigating root cause"
   - "ETA for fix: [timeframe]"

2. **Document the issue:**
   - What broke?
   - What symptoms did users see?
   - What triggered the rollback?

3. **Create hotfix branch:**
   ```bash
   git checkout -b hotfix/[issue-description]
   ```

4. **Test fix thoroughly:**
   - Reproduce issue locally
   - Fix and test
   - Test on staging
   - Deploy when confident

5. **Monitor closely:**
   - Watch error logs for 1 hour after re-deploy
   - Test all critical flows
   - Ask team to test

---

## 📊 Rollback Decision Matrix

| Symptom | Severity | Action | Time to Decide |
|---------|----------|--------|----------------|
| Payments failing | **P0** | Rollback immediately | 2 minutes |
| Admin login broken | **P0** | Rollback immediately | 2 minutes |
| Bookings not saving | **P0** | Rollback immediately | 2 minutes |
| White screen | **P0** | Rollback immediately | 2 minutes |
| 1 section error boundary | **P1** | Monitor, fix with hotfix | 30 minutes |
| Toast not showing | **P2** | Fix with hotfix | Next day |
| Slow performance | **P2** | Optimize, no rollback | Next day |
| Cosmetic bug | **P3** | Fix when convenient | Next week |

---

## 🔥 Emergency Scenarios

### **Scenario 1: Admin Locked Out**

**Symptoms:** Can't login to admin panel

**Quick Fix:**
1. Check admin URL: `?admin=1#/villa-admin`
2. Check password is correct
3. Check browser console for errors
4. Try incognito mode (clear cache)

**Rollback if:** Still can't login after 5 minutes

---

### **Scenario 2: Payments Failing**

**Symptoms:** Guests can't complete bookings, payment errors

**Quick Fix:**
1. Check Paynow dashboard - is service up?
2. Check Paynow API keys are correct
3. Check network tab for failed requests

**Rollback if:** Can't fix in 5 minutes (revenue loss is critical)

---

### **Scenario 3: Bookings Not Saving**

**Symptoms:** Guests book but no record in admin panel

**Quick Fix:**
1. Check Supabase dashboard - is database up?
2. Check database table exists
3. Check API endpoint logs

**Rollback if:** Losing bookings (critical data loss)

---

### **Scenario 4: Error Boundaries Everywhere**

**Symptoms:** Every admin section shows error UI

**Analysis:**
- If only 1-2 sections → Acceptable (boundary working as designed)
- If all sections → Something broke globally

**Rollback if:** More than 50% of sections broken

---

## 💾 Database Backup Strategy

**Automatic Backups (Supabase):**
- Daily: 7 days retention
- Point-in-time: Last 7 days

**Manual Backup Before Deploy:**

```bash
# Export key tables (optional, for peace of mind)
# Run these in Supabase SQL Editor

-- Export bookings
COPY (SELECT * FROM kv_store_f4a8a6e8 WHERE key LIKE 'villa-prince:bookings:%') 
TO '/tmp/bookings_backup.csv' CSV HEADER;

-- Export room blocks
COPY (SELECT * FROM kv_store_f4a8a6e8 WHERE key LIKE 'villa-prince:availability:%') 
TO '/tmp/availability_backup.csv' CSV HEADER;
```

**Note:** Supabase may not allow file exports. Use dashboard "Export" feature instead.

---

## 📱 Communication Templates

### **Template 1: Rollback Announcement (Internal)**

```
🚨 URGENT: Production Rollback

What: Rolled back Villa Prince to previous version
When: [Time]
Why: [Critical issue description]
Impact: [Who is affected]
Next Steps: [Hotfix ETA]
Status: All critical functions verified working

- [Your Name]
```

---

### **Template 2: Guest Notification (If needed)**

```
Dear Villa Prince Guest,

We experienced a brief technical issue with our booking system between [time] and [time] today. 

If you attempted to make a booking during this time:
- Please try again - the system is now fully operational
- If you need assistance, contact us at [phone/email]

We apologize for any inconvenience.

Best regards,
Villa Prince Team
```

---

## ✅ Post-Rollback Testing Script

Run this checklist immediately after rollback:

**Critical Path (5 minutes):**
1. [ ] Load homepage (should show rooms)
2. [ ] Click "Book Now" (form should appear)
3. [ ] Select dates (availability should show)
4. [ ] Add room to cart (price should calculate)
5. [ ] Proceed to checkout (form should appear)
6. [ ] Login to admin (`?admin=1#/villa-admin`)
7. [ ] View bookings (list should load)
8. [ ] Check room availability (calendar should show)

**Pass?** ✅ Rollback successful  
**Fail?** ⚠️ Escalate - may need deeper investigation

---

## 📈 Metrics to Monitor

**After rollback, watch these for 1 hour:**

- Error rate (should drop to near 0%)
- Booking completion rate (should return to normal)
- Admin logins (should work)
- Payment success rate (should be >95%)
- API response times (should be <500ms)

**Tools:**
- Browser console (for frontend errors)
- Supabase logs (for backend errors)
- Paynow dashboard (for payment errors)
- Resend dashboard (for email errors)

---

## 🎯 Success Criteria

**Rollback is successful when:**

- ✅ All critical functions work (payment, booking, admin)
- ✅ No errors in browser console
- ✅ Test booking completes end-to-end
- ✅ Admin can manage bookings
- ✅ Guests can access dashboard
- ✅ Team confirms all systems operational

**Time to full recovery:** 5-15 minutes typically

---

## 🔮 Prevention for Next Time

**Before next deployment:**

1. **Staging Environment:**
   - Test all changes on staging first
   - Run through full booking flow
   - Test admin panel features

2. **Gradual Rollout:**
   - Deploy to 10% of traffic first
   - Monitor for 1 hour
   - Then deploy to 100%

3. **Feature Flags:**
   - Wrap new features in flags
   - Can disable without redeploying

4. **Automated Tests:**
   - Add E2E tests for critical paths
   - Run before each deploy

5. **Better Monitoring:**
   - Set up Sentry (error tracking)
   - Set up uptime monitoring (UptimeRobot)
   - Set up performance monitoring

---

## 📝 Rollback Log Template

Keep a record of all rollbacks:

```markdown
### Rollback #1

**Date:** [Date/Time]
**Triggered By:** [Name]
**Reason:** [What broke]
**Method Used:** [Figma/Git/Database]
**Duration:** [Minutes to recovery]
**Bookings Lost:** [Number, if any]
**Root Cause:** [After investigation]
**Prevention:** [What we'll do differently]
```

---

## 🚀 Quick Reference

**Most Common Rollback (30 seconds):**

1. Go to Figma Sites dashboard
2. Click "Restore previous deployment"
3. Verify site loads

**That's it!**

---

**Remember:**
- ⚡ Speed matters - don't overthink it
- 🎯 Priority #1: Get site working
- 🔍 Priority #2: Investigate later
- 💪 You've got this!

---

**Last Updated:** [Date]  
**Owner:** [Your Name]  
**Review:** After each deployment
