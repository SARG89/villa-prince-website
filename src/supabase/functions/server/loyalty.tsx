/**
 * Villa Prince Loyalty Program
 * Rewards repeat guests with discounts and perks
 */

import * as kvStore from './kv_store.tsx';

export interface GuestProfile {
  email: string;
  name: string;
  phone?: string;
  totalStays: number;
  totalSpent: number;
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
  points: number;
  preferences: {
    roomType?: string;
    bedType?: string;
    floor?: string;
    specialRequests?: string[];
  };
  specialDates: {
    birthday?: string;
    anniversary?: string;
  };
  dietaryRestrictions?: string[];
  lastStayDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LoyaltyTier {
  name: string;
  minStays: number;
  discountPercent: number;
  perks: string[];
  color: string;
}

export const LOYALTY_TIERS: Record<string, LoyaltyTier> = {
  bronze: {
    name: 'Bronze',
    minStays: 1,
    discountPercent: 5,
    perks: ['5% discount on future stays', 'Welcome drink on arrival'],
    color: '#CD7F32'
  },
  silver: {
    name: 'Silver',
    minStays: 3,
    discountPercent: 10,
    perks: ['10% discount', 'Late checkout (2pm)', 'Room upgrade (subject to availability)', 'Priority support'],
    color: '#C0C0C0'
  },
  gold: {
    name: 'Gold',
    minStays: 6,
    discountPercent: 15,
    perks: ['15% discount', 'Late checkout (6pm)', 'Guaranteed room upgrade', 'Free airport transfer', 'Welcome amenity', 'Priority booking'],
    color: '#FFD700'
  },
  platinum: {
    name: 'Platinum',
    minStays: 10,
    discountPercent: 20,
    perks: ['20% discount', 'Late checkout (anytime)', 'Complimentary suite upgrade', 'Free airport transfers (both ways)', 'Dedicated concierge', 'Birthday/Anniversary surprise', 'Early check-in guaranteed'],
    color: '#E5E4E2'
  }
};

/**
 * Get or create guest profile
 */
export async function getGuestProfile(email: string, tenantId: string = 'villa-prince'): Promise<GuestProfile | null> {
  const key = `t:${tenantId}:villa:loyalty:${email}`;
  const profile = await kvStore.get(key);
  return profile as GuestProfile | null;
}

/**
 * Create new guest profile
 */
export async function createGuestProfile(
  email: string,
  name: string,
  phone?: string,
  tenantId: string = 'villa-prince'
): Promise<GuestProfile> {
  const profile: GuestProfile = {
    email,
    name,
    phone,
    totalStays: 0,
    totalSpent: 0,
    tier: 'bronze',
    points: 0,
    preferences: {},
    specialDates: {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  const key = `t:${tenantId}:villa:loyalty:${email}`;
  await kvStore.set(key, profile);
  
  return profile;
}

/**
 * Update guest profile after booking
 */
export async function updateGuestProfileAfterBooking(
  email: string,
  bookingAmount: number,
  checkOutDate: string,
  tenantId: string = 'villa-prince'
): Promise<GuestProfile> {
  let profile = await getGuestProfile(email, tenantId);
  
  if (!profile) {
    profile = await createGuestProfile(email, email.split('@')[0], undefined, tenantId);
  }

  // Update stats
  profile.totalStays += 1;
  profile.totalSpent += bookingAmount;
  profile.lastStayDate = checkOutDate;
  profile.points += Math.floor(bookingAmount); // 1 point per dollar
  profile.updatedAt = new Date().toISOString();

  // Calculate tier
  profile.tier = calculateTier(profile.totalStays);

  const key = `t:${tenantId}:villa:loyalty:${email}`;
  await kvStore.set(key, profile);

  return profile;
}

/**
 * Calculate loyalty tier based on stays
 */
export function calculateTier(totalStays: number): 'bronze' | 'silver' | 'gold' | 'platinum' {
  if (totalStays >= 10) return 'platinum';
  if (totalStays >= 6) return 'gold';
  if (totalStays >= 3) return 'silver';
  return 'bronze';
}

/**
 * Get discount for guest
 */
export function getDiscountPercent(tier: string): number {
  return LOYALTY_TIERS[tier]?.discountPercent || 0;
}

/**
 * Apply loyalty discount to booking
 */
export function applyLoyaltyDiscount(amount: number, tier: string): { 
  originalAmount: number;
  discountPercent: number;
  discountAmount: number;
  finalAmount: number;
} {
  const discountPercent = getDiscountPercent(tier);
  const discountAmount = Math.round(amount * (discountPercent / 100));
  const finalAmount = amount - discountAmount;

  return {
    originalAmount: amount,
    discountPercent,
    discountAmount,
    finalAmount
  };
}

/**
 * Update guest preferences
 */
export async function updateGuestPreferences(
  email: string,
  preferences: Partial<GuestProfile['preferences']>,
  tenantId: string = 'villa-prince'
): Promise<GuestProfile | null> {
  const profile = await getGuestProfile(email, tenantId);
  if (!profile) return null;

  profile.preferences = { ...profile.preferences, ...preferences };
  profile.updatedAt = new Date().toISOString();

  const key = `t:${tenantId}:villa:loyalty:${email}`;
  await kvStore.set(key, profile);

  return profile;
}

/**
 * Update special dates
 */
export async function updateSpecialDates(
  email: string,
  specialDates: Partial<GuestProfile['specialDates']>,
  tenantId: string = 'villa-prince'
): Promise<GuestProfile | null> {
  const profile = await getGuestProfile(email, tenantId);
  if (!profile) return null;

  profile.specialDates = { ...profile.specialDates, ...specialDates };
  profile.updatedAt = new Date().toISOString();

  const key = `t:${tenantId}:villa:loyalty:${email}`;
  await kvStore.set(key, profile);

  return profile;
}

/**
 * Check if today is special occasion
 */
export function isSpecialOccasion(profile: GuestProfile): {
  isBirthday: boolean;
  isAnniversary: boolean;
  message?: string;
} {
  const today = new Date();
  const todayStr = `${today.getMonth() + 1}-${today.getDate()}`;

  let isBirthday = false;
  let isAnniversary = false;
  let message = '';

  if (profile.specialDates.birthday) {
    const birthday = new Date(profile.specialDates.birthday);
    const birthdayStr = `${birthday.getMonth() + 1}-${birthday.getDate()}`;
    isBirthday = birthdayStr === todayStr;
    if (isBirthday) message = '🎂 Happy Birthday! Enjoy complimentary champagne in your room!';
  }

  if (profile.specialDates.anniversary) {
    const anniversary = new Date(profile.specialDates.anniversary);
    const anniversaryStr = `${anniversary.getMonth() + 1}-${anniversary.getDate()}`;
    isAnniversary = anniversaryStr === todayStr;
    if (isAnniversary) message = '💐 Happy Anniversary! We\'ve prepared a special surprise!';
  }

  return { isBirthday, isAnniversary, message };
}
