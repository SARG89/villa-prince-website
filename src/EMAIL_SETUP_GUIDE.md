# 📧 Email Notification Setup Guide for Villa Prince

## What's Been Built

Your Villa Prince website now has a **complete automated email system** that sends:

1. ✅ **Guest Booking Confirmations** - Beautiful branded emails with all booking details
2. ✅ **Payment Receipts** - Professional receipts when payments are completed
3. ✅ **Admin Notifications** - Instant alerts to Villa Prince when bookings are made
4. ✅ **Pre-Check-in Reminders** - Friendly reminders 48 hours before guest arrival

---

## 🚀 How to Activate Email Notifications

### Option 1: Using Resend (Recommended - FREE for 100 emails/day)

#### Step 1: Create Resend Account (5 minutes)
1. Go to **https://resend.com**
2. Click "Get Started" or "Sign Up"
3. Sign up with your email (GitHub login also available)
4. Verify your email address

#### Step 2: Get Your API Key (2 minutes)
1. Log into Resend dashboard: https://resend.com/dashboard
2. Click **"API Keys"** in the left sidebar
3. Click **"Create API Key"**
4. Name it: "Villa Prince Production"
5. Copy the API key (looks like: `re_xxxxxxxxxxxxxxxxxxxx`)
   ⚠️ **Save this immediately - you can only see it once!**

#### Step 3: Verify Your Domain (Optional but Recommended)
**Without domain verification**, emails will be sent from `onboarding@resend.dev` (works fine for testing)

**With domain verification**, emails will be sent from `bookings@villaprince.co.zw` (more professional)

To verify:
1. In Resend dashboard, go to **"Domains"**
2. Click **"Add Domain"**
3. Enter your domain: `villaprince.co.zw`
4. Add the DNS records Resend provides to your domain registrar
5. Wait 24-48 hours for DNS propagation
6. Resend will verify automatically

**For now**: Skip this step and use the default `onboarding@resend.dev` sender

#### Step 4: Add Credentials to Supabase (3 minutes)
1. Go to your Supabase project dashboard
2. Navigate to **Settings** → **Edge Functions** → **Secrets**
3. Add the following environment variables:

**Secret Name**: `RESEND_API_KEY`  
**Value**: `re_xxxxxxxxxxxxxxxxxxxx` (your API key from Step 2)

**Secret Name**: `VILLA_ADMIN_EMAIL`  
**Value**: `your-email@example.com` (where you want to receive booking notifications)

**Secret Name**: `VILLA_EMAIL_FROM` (optional)  
**Value**: `bookings@villaprince.co.zw` (if you verified your domain)

**Secret Name**: `VILLA_EMAIL_FROM_NAME` (optional)  
**Value**: `Villa Prince`

4. Click **"Save"** for each secret

#### Step 5: Test It! (1 minute)
1. Go to your Villa Prince website
2. Make a test booking
3. Check your email inbox (both guest and admin emails)
4. Check Resend dashboard to see email logs

**That's it! Emails are now live!** 🎉

---

### Option 2: Using SendGrid (Alternative)

If you prefer SendGrid:

1. Sign up at https://sendgrid.com (100 emails/day free)
2. Get your API key from SendGrid dashboard
3. In the server code (`/supabase/functions/server/email-service.tsx`), change:
   - API endpoint from `https://api.resend.com/emails` to SendGrid's endpoint
   - Adjust the request format for SendGrid
4. Add `SENDGRID_API_KEY` to Supabase environment variables

---

## 📧 Email Templates Overview

### 1. Guest Booking Confirmation
**Sent**: Immediately after booking is created  
**To**: Guest's email address  
**Contains**:
- Booking reference number
- Room details
- Check-in/Check-out dates
- Total amount
- Payment status
- Special requests
- Check-in instructions
- WhatsApp contact button

### 2. Admin Booking Notification
**Sent**: Immediately after booking is created  
**To**: Villa Prince admin email  
**Contains**:
- Full booking details
- Guest contact information
- Payment status
- Add-ons requested
- Special requests
- Direct link to admin panel

### 3. Payment Receipt
**Sent**: When payment is confirmed (EcoCash, OneMoney, or Card)  
**To**: Guest's email address  
**Contains**:
- Transaction confirmation
- Payment method
- Amount paid
- Booking summary
- Receipt for records

### 4. Pre-Check-in Reminder
**Sent**: 48 hours before check-in  
**To**: Guest's email address  
**Contains**:
- Friendly reminder
- Check-in time and location
- What to bring
- Payment reminder (if not paid)
- WhatsApp contact button

---

## 🎨 Email Design Features

- ✅ **Branded Colors**: Deep Emerald and Champagne Gold from Villa Prince design
- ✅ **Mobile Responsive**: Perfect on phones, tablets, and desktop
- ✅ **Professional Layout**: Clean, modern hotel-style design
- ✅ **Clear Call-to-Actions**: WhatsApp buttons, admin panel links
- ✅ **Payment Status Badges**: Visual indicators for paid/pending
- ✅ **Easy to Read**: Clear typography and spacing

---

## 🔧 Configuration Options

### Environment Variables

| Variable | Required? | Default | Description |
|----------|-----------|---------|-------------|
| `RESEND_API_KEY` | ✅ Required | - | Your Resend API key |
| `VILLA_ADMIN_EMAIL` | ✅ Required | `admin@villaprince.co.zw` | Where admin notifications go |
| `VILLA_EMAIL_FROM` | Optional | `onboarding@resend.dev` | Sender email address |
| `VILLA_EMAIL_FROM_NAME` | Optional | `Villa Prince` | Sender name |

---

## 📊 Monitoring & Logs

### In Supabase Logs:
- Look for: `📧 Sending email to...`
- Success: `✅ Email sent successfully to...`
- Failed: `❌ Failed to send email to...`

### In Resend Dashboard:
- View all sent emails
- See delivery status
- Check open/click rates
- Debug failed sends
- View email content

---

## ⚠️ What Happens Without Email Setup?

**Your website will work perfectly!**

- ✅ Bookings are created and saved
- ✅ Payments are processed
- ✅ Admin panel shows all bookings
- ⚠️ No emails are sent (but everything else works)
- ⚠️ Console logs will show: "Email not configured: RESEND_API_KEY missing"

**You can launch your website immediately and add email later!**

---

## 🚨 Troubleshooting

### "Email not configured" in logs
➜ Add `RESEND_API_KEY` to Supabase environment variables

### Emails not arriving
➜ Check spam/junk folder  
➜ Verify email address is correct  
➜ Check Resend dashboard for delivery status  
➜ Make sure Resend API key is valid

### "Invalid API key" error
➜ Check that you copied the full API key (starts with `re_`)  
➜ Create a new API key in Resend dashboard  
➜ Make sure there are no extra spaces

### Admin not receiving notifications
➜ Check `VILLA_ADMIN_EMAIL` environment variable  
➜ Verify it's set to correct email address  
➜ Check spam folder

### Want to change email design
➜ Edit `/supabase/functions/server/email-templates.tsx`  
➜ Modify HTML templates  
➜ Deploy changes

---

## 📈 Resend Free Tier Limits

**Free Plan includes:**
- ✅ 3,000 emails per month (100/day)
- ✅ 1 verified domain
- ✅ Email logs (3 days retention)
- ✅ API access
- ✅ 99.99% uptime

**For Villa Prince**, this is MORE than enough:
- Even with 50 bookings per month = 150 emails/month
- Well within the 3,000 limit!

**Paid plans** (if you grow):
- $20/month: 50,000 emails
- $80/month: 100,000 emails

---

## 🎯 Quick Checklist

Before going live:
- [ ] Resend account created
- [ ] API key obtained
- [ ] `RESEND_API_KEY` added to Supabase
- [ ] `VILLA_ADMIN_EMAIL` added to Supabase
- [ ] Test booking completed
- [ ] Guest confirmation email received
- [ ] Admin notification email received
- [ ] Payment receipt tested (if using Paynow)
- [ ] Domain verified (optional, for professional sender address)

---

## 💡 Pro Tips

1. **Test with Real Email First**: Use your personal email for first booking to see how it looks
2. **Check Spam Folder**: First emails might go to spam until sender reputation builds
3. **Save Sample Emails**: Forward one of each type to yourself as examples
4. **Monitor Resend Dashboard**: Watch email delivery during first week
5. **Domain Verification**: Do this when you have time - not required to start

---

## 📞 Support

### Resend Support
- **Docs**: https://resend.com/docs
- **Support**: support@resend.com
- **Discord**: https://resend.com/discord

### Technical Issues
Contact your web developer with:
- Screenshot of Supabase logs
- Screenshot of Resend dashboard
- Booking ID (if applicable)
- Email address used

---

## ✨ What's Next?

After email is working:
1. ✅ **Monitor first bookings** - Make sure emails arrive
2. 📱 **Add WhatsApp notifications** - Instant alerts via WhatsApp
3. 📊 **Set up analytics** - Track email open rates
4. 🎨 **Customize templates** - Add your logo, adjust colors
5. 📧 **Pre-check-in automation** - Auto-send reminders 48hrs before

---

**Ready to send beautiful emails? Let's go!** 🚀

## Quick Start (Copy-Paste Checklist)

```
1. Go to: https://resend.com
2. Sign up with email
3. Get API key: https://resend.com/dashboard/api-keys
4. Go to Supabase: Settings → Edge Functions → Secrets
5. Add: RESEND_API_KEY = [your key]
6. Add: VILLA_ADMIN_EMAIL = [your email]
7. Test with a booking!
```

That's it! Your emails are live! 📧✨
