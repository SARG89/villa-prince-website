# 🇿🇼 Paynow Payment Setup Guide for Villa Prince

## What is Paynow?

Paynow is Zimbabwe's leading payment gateway, trusted by thousands of businesses. It allows you to accept:
- ✅ **EcoCash** (95% of Zimbabweans use this!)
- ✅ **OneMoney** mobile money
- ✅ **Visa & Mastercard** (local and international)
- ✅ **ZWL and USD** currencies

## Step 1: Register for Paynow Account

### 1.1 Visit Paynow Website
- Go to: **https://www.paynow.co.zw**
- Click **"Register as Merchant"**

### 1.2 Provide Business Information
You'll need:
- **Business Name**: Villa Prince Bed & Breakfast
- **Business Registration Number** (if registered)
- **Physical Address**: Your Harare location
- **Contact Person**: Owner's name
- **Email Address**: Business email
- **Phone Number**: Contact number
- **Bank Account Details**: For receiving settlements

### 1.3 Submit Documents
Upload:
- ✅ Business registration certificate (or owner's ID if sole proprietor)
- ✅ Proof of business address
- ✅ Bank statement (last 3 months)
- ✅ Director's ID copy

### 1.4 Wait for Approval
- Paynow typically approves accounts within **1-3 business days**
- You'll receive an email when approved

---

## Step 2: Get Your Credentials

Once approved, log into your Paynow dashboard:

### 2.1 Find Your Integration Details
1. Log in to https://www.paynow.co.zw
2. Go to **"Integration Settings"** or **"Developer Settings"**
3. You'll see two important values:

   - **Integration ID**: A number like `12345`
   - **Integration Key**: A long code like `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`

⚠️ **IMPORTANT**: Keep these credentials private and secure!

---

## Step 3: Add Credentials to Your Website

### 3.1 Access Supabase Dashboard
1. Go to your Supabase project dashboard
2. Navigate to **Settings** → **Edge Functions** → **Secrets**

### 3.2 Add Environment Variables
Add these two secrets:

**Secret Name**: `PAYNOW_INTEGRATION_ID`  
**Value**: Your Integration ID from Paynow (e.g., `12345`)

**Secret Name**: `PAYNOW_INTEGRATION_KEY`  
**Value**: Your Integration Key from Paynow (e.g., `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`)

### 3.3 Save and Deploy
- Click **"Save"** for each secret
- Your payment system will activate automatically!

---

## Step 4: Test the Payment System

### 4.1 Use Paynow Test Mode (Optional)
Paynow provides a sandbox environment for testing. Ask their support team for test credentials.

### 4.2 Make a Real Test Booking
1. Visit your Villa Prince website
2. Select a room and dates
3. Go through the booking process
4. On the payment page, try each method:
   - **EcoCash**: You'll get a prompt on your phone
   - **OneMoney**: Similar phone prompt
   - **Card**: Redirects to secure payment page
   - **Pay at Property**: Skips payment

---

## Step 5: Configure Webhooks (Recommended)

### 5.1 Set Result URL
In your Paynow merchant dashboard:
1. Go to **Integration Settings**
2. Set **Result URL** to:
   ```
   https://[YOUR-PROJECT-ID].supabase.co/functions/v1/make-server-f4a8a6e8/villa/payment/callback
   ```
3. This allows real-time payment confirmations

---

## Paynow Fees & Settlements

### Transaction Fees
- **EcoCash/OneMoney**: ~2.5% - 3.5%
- **Visa/Mastercard**: ~3.5% - 4.5%
- **USD transactions**: May have additional fees

### Settlement Times
- Funds are typically settled to your bank account within **24-48 hours**
- You can configure settlement frequency in your dashboard

---

## Support & Help

### Paynow Support
- **Email**: support@paynow.co.zw
- **Phone**: +263 242 703033
- **Website**: https://www.paynow.co.zw/support

### Technical Issues
If you encounter any issues with the website integration, contact your web developer with:
1. Screenshots of any error messages
2. The booking ID (if available)
3. Time and date of the issue

---

## Payment Flow for Your Guests

### EcoCash/OneMoney
1. Guest selects room and completes booking form
2. Guest chooses EcoCash or OneMoney
3. Guest enters their mobile number (07XXXXXXXX)
4. Guest receives USSD prompt on their phone: **"Press 1 to approve $XX.XX payment to Villa Prince"**
5. Guest enters PIN to confirm
6. Booking confirmed instantly!

### Visa/Mastercard
1. Guest selects room and completes booking form
2. Guest chooses Card payment
3. Guest is redirected to secure Paynow payment page
4. Guest enters card details
5. Redirected back to Villa Prince with confirmation

### Pay at Property
1. Guest selects room and completes booking form
2. Guest chooses "Pay at Property"
3. Booking is confirmed immediately
4. Guest pays cash upon arrival (USD or ZWL)

---

## Quick Checklist

Before going live, ensure:
- ✅ Paynow account is approved and active
- ✅ Integration ID and Key are added to Supabase
- ✅ Test booking completed successfully
- ✅ Bank account is verified for settlements
- ✅ Staff trained on handling cash payments
- ✅ Email notifications are working

---

## What Happens Without Paynow Credentials?

If credentials are not yet configured:
- ✅ Website will work normally
- ✅ Guests can still make bookings
- ✅ "Pay at Property" option will be available
- ⚠️ EcoCash, OneMoney, and Card payments will show an error asking guests to contact you directly

---

## Benefits of Paynow Integration

✅ **Instant Confirmations**: No waiting for bank transfers  
✅ **Trust**: Guests see professional payment options  
✅ **Convenience**: 95% of Zimbabweans have mobile money  
✅ **International**: Accept Visa/Mastercard from overseas guests  
✅ **Automatic**: No manual payment tracking needed  
✅ **Secure**: PCI-compliant and encrypted  

---

## Questions?

Feel free to reach out to Paynow support or your website developer for any clarifications!

**Good luck with your payments! 🎉**
