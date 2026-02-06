/**
 * Villa Prince Feature Toggle Configuration
 * 
 * Control which features are active in production.
 * Change these flags to enable/disable features without code changes.
 */

export interface FeatureFlags {
  // PHASE 1 - Active at Launch
  coreBooking: boolean;
  guestMessaging: boolean;
  housekeeping: boolean;
  analytics: boolean;
  channelManager: boolean;
  contactForm: boolean;
  emailNotifications: boolean;
  
  // PHASE 2 - Activate after 30 days
  chatbot: boolean;
  automatedEmails: boolean;
  abandonedCartRecovery: boolean;
  
  // PHASE 3 - Activate after 90 days
  dynamicPricing: boolean;
  multiLanguage: boolean;
  
  // PHASE 4 - Activate after 6 months
  loyaltyProgram: boolean;
  pwaInstall: boolean;
  advancedAI: boolean;
}

/**
 * PRODUCTION FEATURE FLAGS
 * 
 * PHASE 1 LAUNCH: Only core features enabled
 */
export const features: FeatureFlags = {
  // ✅ PHASE 1 - ACTIVE AT LAUNCH
  coreBooking: true,
  guestMessaging: true,
  housekeeping: true,
  analytics: true,
  channelManager: true,
  contactForm: true,
  emailNotifications: true,
  
  // ⏸️ PHASE 2 - DISABLED (Activate after 30 days)
  chatbot: false,
  automatedEmails: false,
  abandonedCartRecovery: false,
  
  // ⏸️ PHASE 3 - DISABLED (Activate after 90 days)
  dynamicPricing: false,
  multiLanguage: false,
  
  // ⏸️ PHASE 4 - DISABLED (Activate after 6 months)
  loyaltyProgram: false,
  pwaInstall: false,
  advancedAI: false,
};

/**
 * Helper function to check if feature is enabled
 */
export function isFeatureEnabled(feature: keyof FeatureFlags): boolean {
  return features[feature];
}

/**
 * Phase rollout schedule (for reference)
 */
export const ROLLOUT_SCHEDULE = {
  phase1: {
    name: 'Core Launch',
    timeline: 'Week 1',
    features: ['coreBooking', 'guestMessaging', 'housekeeping', 'analytics', 'channelManager', 'contactForm', 'emailNotifications']
  },
  phase2: {
    name: 'Automation & Engagement',
    timeline: 'After 30 days',
    prerequisites: ['20+ successful bookings', 'No critical bugs', 'Staff trained'],
    features: ['chatbot', 'automatedEmails', 'abandonedCartRecovery']
  },
  phase3: {
    name: 'Revenue Optimization',
    timeline: 'After 90 days',
    prerequisites: ['50+ bookings', 'Analytics data collected', 'Baseline metrics established'],
    features: ['dynamicPricing', 'multiLanguage']
  },
  phase4: {
    name: 'Advanced Features',
    timeline: 'After 6 months',
    prerequisites: ['100+ bookings', 'Repeat guest patterns', 'Clear operational flow'],
    features: ['loyaltyProgram', 'pwaInstall', 'advancedAI']
  }
};

/**
 * To activate a feature:
 * 1. Change the flag from false to true
 * 2. Deploy the change
 * 3. Test thoroughly in production
 * 4. Monitor for 1 week
 * 
 * Example:
 * chatbot: false → chatbot: true
 */
