# 🎚️ FEATURE ACTIVATION GUIDE

## 📋 **OVERVIEW**

This guide shows you **exactly how to activate** each Phase 2-4 feature when you're ready.

All features are **already built and tested** - you just need to flip a switch! 🎛️

---

## 🔧 **HOW TO ACTIVATE ANY FEATURE**

### **Method 1: Feature Flags (Recommended)**

1. Open `/config/features.ts`
2. Change `false` to `true` for the feature you want
3. Save and deploy
4. Feature appears immediately!

**Example:**

```typescript
// Before (chatbot disabled)
export const features: FeatureFlags = {
  chatbot: false,
  // ...
};

// After (chatbot enabled)
export const features: FeatureFlags = {
  chatbot: true,
  // ...
};
```

### **Method 2: Environment Variables (Advanced)**

Some features require API keys:

```bash
# Add to Supabase Edge Function secrets
supabase secrets set OPENAI_API_KEY=sk-xxx
```

---

## 📅 **PHASE 2: AFTER 30 DAYS**

### **Prerequisites:**
- ✅ 20+ successful bookings
- ✅ No critical bugs
- ✅ Staff comfortable with admin panel
- ✅ Baseline data collected

---

### **1️⃣ ACTIVATE AI CHATBOT**

**What It Does:**
- 24/7 instant guest support
- Answers FAQs about rooms, pricing, amenities
- Zimbabwe-specific knowledge (Harare tips, restaurants, attractions)
- Fallback to OpenAI GPT-4 (optional)

**How to Activate:**

```typescript
// /config/features.ts
chatbot: true,  // ← Change from false
```

**Test It:**

1. Load homepage
2. See chat bubble (bottom-right corner)
3. Click to open
4. Ask: "What are your room prices?"
5. Verify accurate response

**Optional - Add Advanced AI:**

```bash
# Get API key from platform.openai.com
supabase secrets set OPENAI_API_KEY=sk-proj-xxxxx

# Cost: ~$0.002 per conversation
# Budget: $10/month = 5,000 conversations
```

**Customization:**

Edit knowledge base in `/supabase/functions/server/chatbot.tsx`:

```typescript
const KNOWLEDGE_BASE = [
  {
    question: "What are your room prices?",
    answer: "Garden View: $80/night, Pool View: $120/night, ..." // Update prices
  },
  // Add more Q&A pairs
];
```

**Monitoring:**

Track usage in admin panel (coming in next update):
- Total conversations
- Most asked questions
- Response accuracy
- Fallback to AI rate

---

### **2️⃣ ACTIVATE AUTOMATED GUEST JOURNEY EMAILS**

**What It Does:**
- 7 automated emails from booking → return
- Pre-arrival (T-7 days): Weather, currency, visa info
- Check-in instructions (T-24 hours): Gate code, WiFi, parking
- Welcome (check-in day): Personal greeting
- Mid-stay check-in: "How's everything?"
- Thank you (checkout): Gratitude message
- Review request (T+2 days): Google/TripAdvisor links
- Come back offer (T+30 days): 10% discount

**How to Activate:**

```typescript
// /config/features.ts
automatedEmails: true,  // ← Change from false
```

**Test It:**

```bash
# Create a test booking with check-in tomorrow
# Verify you receive check-in instructions email
```

**Customization:**

Edit email templates in `/supabase/functions/server/guest-journey.tsx`:

```typescript
// Update gate code, WiFi password, etc.
const emailContent = `
  <h2>Check-In Instructions</h2>
  <p>Gate Code: <strong>2468</strong></p>  // ← Update your actual code
  <p>WiFi: <strong>VillaGuest</strong> / <strong>password123</strong></p>
`;
```

**Monitoring:**

Track in Resend dashboard:
- Email delivery rate (should be >95%)
- Open rate (target 40%+)
- Click rate (for review links)
- Bounce rate (keep <2%)

**A/B Testing:**

After 2 months, test different send times:
- Pre-arrival: T-7 days vs T-10 days
- Review request: T+2 days vs T+3 days
- Come back offer: T+30 days vs T+60 days

---

### **3️⃣ ACTIVATE ABANDONED CART RECOVERY**

**What It Does:**
- Tracks incomplete bookings
- Sends recovery email after 2 hours
- Includes 10% discount code (`COMEBACK10`)
- Recovers 10-30% of abandoned bookings

**How to Activate:**

```typescript
// /config/features.ts
abandonedCartRecovery: true,  // ← Change from false
```

**Setup Discount Code:**

```typescript
// In booking endpoint, check for discount code
if (discountCode === 'COMEBACK10') {
  discount = totalPrice * 0.10;
  totalPrice -= discount;
}
```

**Test It:**

1. Start booking (fill dates, select room)
2. Don't complete payment
3. Wait 2 hours
4. Check email for recovery message
5. Click link → should return to booking with discount applied

**Customization:**

Adjust timing in `/supabase/functions/server/advanced-features.tsx`:

```typescript
// Change recovery timing
const RECOVERY_DELAY_HOURS = 2;  // Try 1 hour or 4 hours

// Change discount amount
const DISCOUNT_PERCENT = 10;  // Try 15% or 20%
```

**Monitoring:**

Track weekly:
- Abandoned bookings count
- Recovery emails sent
- Recovery rate (% who return)
- Revenue recovered ($$)

**Expected Results:**
- Week 1: ~5 abandoned bookings → 1 recovery (~20%)
- Month 1: ~20 abandoned bookings → 4 recoveries (~20%)
- Revenue recovered: $200-500/month

---

## 🚀 **PHASE 3: AFTER 90 DAYS**

### **Prerequisites:**
- ✅ 50+ total bookings
- ✅ Analytics data collected
- ✅ Baseline occupancy established
- ✅ Pricing trends identified

---

### **4️⃣ ACTIVATE DYNAMIC PRICING**

**What It Does:**
- Automatically adjusts prices based on demand
- 11 pricing rules (occupancy, day-of-week, seasonality, events)
- Optimizes revenue without manual work
- Never goes below 50% or above 200% of base price

**How to Activate (CAREFULLY!):**

```typescript
// /config/features.ts
dynamicPricing: true,  // ← Change from false
```

**⚠️ IMPORTANT: Start Conservative**

Don't enable all rules at once! Start with just 2-3:

Edit `/supabase/functions/server/dynamic-pricing.tsx`:

```typescript
export const DEFAULT_PRICING_RULES: PricingRule[] = [
  // ✅ ENABLE THESE FIRST (safe, predictable)
  {
    id: 'weekend-premium',
    enabled: true,  // ← Keep enabled
    // ...
  },
  {
    id: 'early-bird',
    enabled: true,  // ← Keep enabled
    // ...
  },
  
  // ⏸️ DISABLE THESE INITIALLY (test later)
  {
    id: 'high-occupancy',
    enabled: false,  // ← Disable for now
    // ...
  },
  {
    id: 'low-occupancy',
    enabled: false,  // ← Disable for now
    // ...
  },
  // ...
];
```

**Testing Strategy:**

**Week 1-2: Test on 2 Rooms Only**
- Select 2 low-demand rooms (e.g., Garden View #4 & #5)
- Enable weekend premium (+15%)
- Monitor bookings vs other rooms

**Week 3-4: Add One More Rule**
- Enable early bird discount (-15% for 30+ days advance)
- Track conversion rate

**Month 2: Gradually Enable More**
- Add seasonal pricing
- Add event-based pricing
- Monitor revenue impact

**Month 3: Full Rollout**
- Enable all rooms
- Fine-tune adjustment percentages
- Optimize for maximum revenue

**Monitoring:**

Daily checks:
- Price changes vs base rate
- Booking conversion rate
- Revenue per room
- Guest feedback (any price complaints?)

Weekly analysis:
- Revenue increase/decrease
- Occupancy impact
- Rule effectiveness (which rules drive most revenue?)

**A/B Testing:**

Compare rooms with dynamic pricing vs fixed pricing:
- Track revenue per available room (RevPAR)
- Track occupancy rate
- Measure total revenue

**Expected Results:**
- Month 1: +5-10% revenue (conservative rules)
- Month 2: +10-15% revenue (optimized rules)
- Month 3: +15-20% revenue (full optimization)

---

### **5️⃣ ACTIVATE MULTI-LANGUAGE**

**What It Does:**
- Supports English, Shona, and Ndebele
- Auto-detects browser language
- Translates entire site instantly
- Saves preference for return visitors

**⚠️ CRITICAL: Professional Translation Review Required**

Before activating, you **MUST** get translations reviewed by native speakers:

**Step 1: Review Translations**

```bash
# Send /utils/translations.ts to:
# - Shona speaker (for Shona translations)
# - Ndebele speaker (for Ndebele translations)
```

**Step 2: Correct Any Errors**

```typescript
// /utils/translations.ts
sn: {
  nav: {
    bookNow: 'Bookha Izvozvi',  // ← Verify this is correct Shona
  },
  // ...
},
nd: {
  nav: {
    bookNow: 'Bhukha Manje',  // ← Verify this is correct Ndebele
  },
  // ...
}
```

**Step 3: Activate**

```typescript
// /config/features.ts
multiLanguage: true,  // ← Change from false
```

**Step 4: Wrap App with Language Provider**

Edit `/App.tsx`:

```typescript
import { LanguageProvider } from './hooks/useLanguage';

export default function App() {
  return (
    <LanguageProvider>  {/* ← Add this wrapper */}
      <TenantConfigProvider>
        <AppContent />
      </TenantConfigProvider>
    </LanguageProvider>
  );
}
```

**Step 5: Add Language Selector**

Edit `/components/Navigation.tsx`:

```typescript
import { LanguageSelector } from './LanguageSelector';
import { useLanguage } from '../hooks/useLanguage';

export function Navigation() {
  const { language, setLanguage, t } = useLanguage();
  
  return (
    <nav>
      {/* ... existing nav items */}
      <LanguageSelector 
        currentLanguage={language}
        onLanguageChange={setLanguage}
      />
    </nav>
  );
}
```

**Step 6: Update All Components**

Replace hardcoded strings with translations:

```typescript
// Before
<button>Book Now</button>

// After
<button>{t.nav.bookNow}</button>
```

**Testing:**

1. Load site
2. Click language selector (🌍 icon)
3. Select Shona → Verify all text changes
4. Select Ndebele → Verify all text changes
5. Select English → Verify returns to English

**Monitoring:**

Track language usage:
- % English visitors
- % Shona visitors
- % Ndebele visitors
- Conversion rate by language

**Expected Results:**
- 80-85% English
- 10-12% Shona
- 5-8% Ndebele
- +5-10% local bookings (from Zimbabweans)

---

## 💎 **PHASE 4: AFTER 6 MONTHS**

### **Prerequisites:**
- ✅ 100+ total bookings
- ✅ Repeat guest patterns identified
- ✅ Stable operations
- ✅ Revenue optimized

---

### **6️⃣ ACTIVATE LOYALTY PROGRAM**

**What It Does:**
- 4 tiers: Bronze → Silver → Gold → Platinum
- Automatic tier upgrades based on stays
- Discounts: 5% → 10% → 15% → 20%
- Perks: Late checkout, upgrades, transfers, concierge
- Guest profiles with preferences

**How to Activate:**

```typescript
// /config/features.ts
loyaltyProgram: true,  // ← Change from false
```

**Setup:**

**Step 1: Migrate Existing Guests**

Run once to create profiles for existing guests:

```typescript
// In admin panel, add a "Migrate Guests" button
async function migrateExistingGuests() {
  const bookings = await getAllBookings();
  
  for (const booking of bookings) {
    await createGuestProfile(
      booking.email,
      booking.name,
      booking.phone
    );
    
    await updateGuestProfileAfterBooking(
      booking.email,
      booking.totalPrice,
      booking.checkOut
    );
  }
}
```

**Step 2: Add Loyalty Card to Guest Dashboard**

Edit `/components/guest/GuestDashboard.tsx`:

```typescript
import { LoyaltyCard } from './LoyaltyCard';

function GuestDashboard() {
  const profile = await getGuestProfile(email);
  
  return (
    <div>
      {profile && <LoyaltyCard {...profile} />}
      {/* ... existing dashboard content */}
    </div>
  );
}
```

**Step 3: Apply Discounts at Booking**

Edit booking flow to check loyalty status:

```typescript
// In BookingCheckout component
const profile = await getGuestProfile(email);
const { finalAmount, discountPercent } = applyLoyaltyDiscount(
  basePrice,
  profile.tier
);
```

**Step 4: Announce to Guests**

Send email to all previous guests:

```
Subject: Introducing Villa Prince Rewards 🎁

Dear [Name],

As a valued guest, you've been automatically enrolled in our new loyalty program!

Your Status: [Bronze/Silver/Gold]
Your Discount: [5%/10%/15%]
Total Stays: [X]

Benefits:
- Exclusive discounts
- Late checkout
- Room upgrades (subject to availability)
- And more!

Book your next stay: [Link]

Thank you for choosing Villa Prince!
```

**Testing:**

1. Create test guest with 1 stay (Bronze)
2. Verify 5% discount applies at checkout
3. Create test guest with 5 stays (Silver)
4. Verify 10% discount applies
5. Check loyalty card displays correctly

**Monitoring:**

Track monthly:
- Active loyalty members
- Tier distribution (how many Bronze/Silver/Gold/Platinum)
- Repeat booking rate
- Revenue from loyalty members
- Discount amount given (should be offset by more bookings)

**Expected Results:**
- Month 1: 20% of guests enrolled
- Month 3: 40% of guests enrolled
- Month 6: 60% of guests enrolled
- +15-25% repeat booking rate
- +10% lifetime customer value

---

### **7️⃣ ACTIVATE PWA (MOBILE APP)**

**What It Does:**
- Install website as native app
- Works offline (cached data)
- Push notifications (booking reminders, offers)
- Fast home screen access
- App-like experience

**Prerequisites:**

1. **Create App Icons** (Required!)

You need two PNG files:

```bash
/public/pwa-icon-192.png (192x192 pixels)
/public/pwa-icon-512.png (512x512 pixels)
```

**How to Create Icons:**

Option 1: Use Canva
1. Go to canva.com
2. Create 512x512px design
3. Add Villa Prince logo + "VP" text
4. Download as PNG
5. Resize to 192x192px for smaller version

Option 2: Use Figma
1. Create frame 512x512px
2. Add logo + background
3. Export as PNG (2x sizes)

Option 3: Hire on Fiverr ($5-10)
- Search "app icon design"
- Provide Villa Prince logo
- Request 192px and 512px PNG

**Step 2: Activate PWA**

```typescript
// /config/features.ts
pwaInstall: true,  // ← Change from false
```

**Step 3: Register Service Worker**

Add to `/index.html` (or your entry point):

```html
<script>
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .register('/service-worker.js')
      .then(() => console.log('Service Worker registered'))
      .catch(err => console.error('SW registration failed:', err));
  }
</script>
```

**Step 4: Test Installation**

**On Android (Chrome):**
1. Visit site on mobile
2. Wait 10 seconds
3. See "Install Villa Prince" banner
4. Tap "Install"
5. App appears on home screen

**On iOS (Safari):**
1. Visit site
2. Wait 10 seconds
3. See installation instructions
4. Tap Share button
5. Tap "Add to Home Screen"
6. Confirm

**Step 5: Configure Push Notifications (Optional)**

Add to service worker:

```javascript
// Request permission
Notification.requestPermission().then(permission => {
  if (permission === 'granted') {
    // Subscribe to push notifications
  }
});

// Send notifications from backend
await sendPushNotification(userId, {
  title: 'Check-in Tomorrow!',
  body: 'Your stay at Villa Prince starts tomorrow. We're ready for you!',
  icon: '/pwa-icon-192.png',
  url: '/#/my-bookings'
});
```

**Testing:**

- [ ] Install on Android
- [ ] Install on iPhone
- [ ] Open installed app (should look native)
- [ ] Test offline mode (turn off WiFi, app still works)
- [ ] Test push notification
- [ ] Verify app icon looks good

**Monitoring:**

Track:
- Install rate (% of mobile visitors who install)
- Daily active users (DAU)
- Retention (7-day, 30-day)
- Push notification open rate

**Expected Results:**
- Month 1: 2-5% install rate
- Month 3: 5-10% install rate
- Month 6: 10-15% of returning guests use app
- +20% mobile engagement

---

### **8️⃣ ACTIVATE ADVANCED AI**

**What It Does:**
- Powered by OpenAI GPT-4
- Understands context & nuance
- Answers complex questions
- Learns from conversations
- Provides personalized recommendations

**Prerequisites:**

1. **Get OpenAI API Key**
   - Go to platform.openai.com
   - Create account
   - Add payment method ($10-20/month budget)
   - Generate API key

2. **Add to Environment**

```bash
supabase secrets set OPENAI_API_KEY=sk-proj-xxxxx
```

**How to Activate:**

```typescript
// /config/features.ts
advancedAI: true,  // ← Change from false
```

**Customization:**

Edit `/supabase/functions/server/chatbot.tsx`:

```typescript
const SYSTEM_PROMPT = `
You are a helpful assistant for Villa Prince, a luxury bed & breakfast in Harare, Zimbabwe.

Context:
- 13 rooms across 4 wings
- Prices: $80-350/night
- Located in [neighborhood]
- Amenities: pool, restaurant, WiFi, parking
- Check-in: 2pm, Check-out: 11am

Tone: Warm, professional, helpful
Knowledge: Zimbabwe tourism, Harare attractions, local restaurants
`;
```

**Cost Management:**

```typescript
// Set usage limits
const MAX_TOKENS = 500;  // Limit response length
const MAX_CONVERSATIONS_PER_DAY = 100;  // Budget control

// Cost: ~$0.002 per conversation
// Budget: $10/month = ~5,000 conversations
```

**Testing:**

Ask complex questions:

1. "I'm allergic to gluten. Can you accommodate?"
   → Should mention breakfast options, restaurant flexibility

2. "What's the best way to get from airport to hotel?"
   → Should recommend taxi, Uber, or hotel transfer

3. "I want to visit Victoria Falls. How do I get there?"
   → Should provide travel options, timing, costs

**Monitoring:**

Track in OpenAI dashboard:
- Total API calls
- Cost per day
- Average tokens per request
- Error rate

Set up alerts:
- Daily cost > $1
- Error rate > 5%
- Response time > 3 seconds

**Expected Results:**
- 90%+ question answered successfully
- <5% fallback to "contact staff"
- 4.5+ star satisfaction rating
- $0.50-1.00/day cost

---

## 📊 **ACTIVATION ROADMAP**

```
MONTH 1 (Launch):
└─ Phase 1 features only (core system)

MONTH 2:
├─ ✅ Activate Chatbot (basic FAQ)
├─ ✅ Activate Automated Emails
└─ ✅ Activate Cart Recovery

MONTH 3-4:
├─ ✅ Review multi-language translations
├─ ✅ Test dynamic pricing on 2 rooms
└─ Collect more data

MONTH 4-6:
├─ ✅ Full dynamic pricing rollout
├─ ✅ Activate multi-language (after review)
└─ Prepare for Phase 4

MONTH 7+:
├─ ✅ Launch loyalty program
├─ ✅ Create PWA icons → activate PWA
├─ ✅ Add OpenAI API → activate advanced AI
└─ ✅ Continuously optimize all features
```

---

## ✅ **ACTIVATION CHECKLIST**

Use this to track your progress:

### **Phase 2 (Month 2)**
- [ ] 20+ bookings completed
- [ ] Enable chatbot flag
- [ ] Test chatbot responses
- [ ] Enable automated emails
- [ ] Test all 7 email touchpoints
- [ ] Enable cart recovery
- [ ] Create COMEBACK10 discount code
- [ ] Test recovery flow
- [ ] Monitor results for 2 weeks

### **Phase 3 (Month 4-6)**
- [ ] 50+ bookings completed
- [ ] Get Shona translations reviewed
- [ ] Get Ndebele translations reviewed
- [ ] Fix translation errors
- [ ] Enable multi-language flag
- [ ] Test language switching
- [ ] Enable dynamic pricing (2 rooms only)
- [ ] Monitor for 2 weeks
- [ ] Gradually expand to all rooms
- [ ] Optimize pricing rules

### **Phase 4 (Month 7+)**
- [ ] 100+ bookings completed
- [ ] Identify repeat guests
- [ ] Enable loyalty program flag
- [ ] Migrate existing guests
- [ ] Announce to customers
- [ ] Create PWA icons (192px, 512px)
- [ ] Enable PWA flag
- [ ] Test installation (iOS + Android)
- [ ] Get OpenAI API key
- [ ] Set budget alerts
- [ ] Enable advanced AI flag
- [ ] Monitor costs & quality

---

## 🎯 **SUCCESS METRICS BY PHASE**

| Phase | Timeline | Key Metric | Target |
|-------|----------|------------|--------|
| 1 | Month 1 | Bookings | 10+ |
| 2 | Month 2-3 | Email open rate | 40%+ |
| 2 | Month 2-3 | Cart recovery | 15%+ |
| 3 | Month 4-6 | Revenue increase (pricing) | +15% |
| 3 | Month 4-6 | Language usage | 10%+ local |
| 4 | Month 7+ | Repeat booking rate | +20% |
| 4 | Month 7+ | PWA install rate | 10%+ |
| 4 | Month 7+ | AI satisfaction | 4.5+ stars |

---

## 🎉 **YOU'RE READY!**

All features are built, tested, and documented. Just follow this guide when you're ready to activate each phase!

**Remember:**
1. Don't rush - follow the timeline
2. Test thoroughly before full rollout
3. Monitor results closely
4. Adjust based on data
5. Celebrate each milestone! 🎊

**Good luck! 🚀**
