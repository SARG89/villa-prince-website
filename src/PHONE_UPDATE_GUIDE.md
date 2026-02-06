# 📞 Quick Phone Number Update Guide

## Current Placeholder
`263242000000`

## Files to Update (6 total)

### 1. Navigation Component
**File:** `/components/Navigation.tsx`  
**Line:** 303  
**Code:**
```tsx
href="tel:+263242000000"
```
**Change to:**
```tsx
href="tel:+263XXXXXXXXXX"  // Your actual number
```

---

### 2. Footer Component
**File:** `/components/Footer.tsx`  
**Line:** 114 & 117  
**Code:**
```tsx
href="tel:+263242000000"
// ...
+263 24 200 0000
```
**Change to:**
```tsx
href="tel:+263XXXXXXXXXX"
// ...
+263 XX XXX XXXX  // Formatted for display
```

---

### 3. Location Contact Component
**File:** `/components/LocationContact.tsx`  
**Line:** 85 & 88  
**Code:**
```tsx
href="tel:+263242000000"
// ...
+263 24 200 0000
```
**Change to:**
```tsx
href="tel:+263XXXXXXXXXX"
// ...
+263 XX XXX XXXX
```

---

### 4. WhatsApp Widget
**File:** `/components/WhatsAppWidget.tsx`  
**Line:** 9  
**Code:**
```tsx
const phoneNumber = '263242000000'; // Format: country code + number without +
```
**Change to:**
```tsx
const phoneNumber = '263XXXXXXXXXX'; // Your WhatsApp number
```

**Important:** Remove the `+` symbol and spaces. Just digits!

---

### 5. Enhanced Features Component
**File:** `/components/EnhancedFeatures.tsx`  
**Line:** 331  
**Code:**
```tsx
href="https://wa.me/263242000000?text=Hello%2C%20I%20need%20help%20planning%20my%20visit%20to%20Harare"
```
**Change to:**
```tsx
href="https://wa.me/263XXXXXXXXXX?text=Hello%2C%20I%20need%20help%20planning%20my%20visit%20to%20Harare"
```

**Line:** 342  
**Code:**
```tsx
href="tel:+263242000000"
```
**Change to:**
```tsx
href="tel:+263XXXXXXXXXX"
```

---

## 🔍 Quick Search & Replace

You can use Find & Replace in your editor:

**Find:** `263242000000`  
**Replace:** `263XXXXXXXXXX` (your actual number)

**⚠️ Important:** Make sure to update the display text too (formatted with spaces)!

---

## ✅ After Updating

1. **Test phone links** - Click to verify they work
2. **Test WhatsApp** - Open WhatsApp widget and click "Start Chat"
3. **Check display formatting** - Numbers should show as: `+263 XX XXX XXXX`

---

## 📱 Phone Number Format

**For `href="tel:"` links:**
- Format: `+263XXXXXXXXXX` (with + symbol)
- Example: `+263712345678`

**For WhatsApp:**
- Format: `263XXXXXXXXXX` (WITHOUT + symbol)
- Example: `263712345678`

**For display text:**
- Format: `+263 XX XXX XXXX` (with spaces for readability)
- Example: `+263 71 234 5678`

---

## 🎯 Quick Test

After updating, visit your site and:
1. ✅ Click phone number in header → Should dial
2. ✅ Click phone in footer → Should dial
3. ✅ Open WhatsApp widget → Should open WhatsApp
4. ✅ Click phone in contact section → Should dial

---

**Need help?** All phone numbers are easy to find - just search for `263242000000` in your project!
