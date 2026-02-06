/**
 * Dynamic Pricing Engine for Villa Prince
 * Automatically adjusts room prices based on demand, occupancy, seasonality, and events
 */

import * as kvStore from './kv_store.tsx';

export interface PricingRule {
  id: string;
  name: string;
  type: 'occupancy' | 'day-of-week' | 'seasonal' | 'event' | 'advance-booking' | 'length-of-stay';
  enabled: boolean;
  conditions: any;
  adjustment: {
    type: 'percentage' | 'fixed';
    value: number; // percentage or dollar amount
  };
  priority: number; // Higher priority rules apply first
}

export interface PricingContext {
  checkIn: Date;
  checkOut: Date;
  roomType: string;
  basePrice: number;
  currentOccupancy: number; // 0-100
  advanceDays: number; // How many days in advance
  lengthOfStay: number; // Number of nights
  tenantId: string;
}

export interface PricingResult {
  basePrice: number;
  adjustments: {
    ruleName: string;
    amount: number;
    reason: string;
  }[];
  finalPrice: number;
  savingsPercent?: number;
}

/**
 * Default pricing rules for Villa Prince
 */
export const DEFAULT_PRICING_RULES: PricingRule[] = [
  {
    id: 'high-occupancy',
    name: 'High Occupancy Premium',
    type: 'occupancy',
    enabled: true,
    conditions: { minOccupancy: 80 },
    adjustment: { type: 'percentage', value: 20 },
    priority: 100
  },
  {
    id: 'low-occupancy',
    name: 'Low Occupancy Discount',
    type: 'occupancy',
    enabled: true,
    conditions: { maxOccupancy: 30 },
    adjustment: { type: 'percentage', value: -15 },
    priority: 90
  },
  {
    id: 'weekend-premium',
    name: 'Weekend Premium',
    type: 'day-of-week',
    enabled: true,
    conditions: { days: [5, 6] }, // Friday, Saturday (0=Sunday)
    adjustment: { type: 'percentage', value: 15 },
    priority: 80
  },
  {
    id: 'midweek-discount',
    name: 'Midweek Special',
    type: 'day-of-week',
    enabled: true,
    conditions: { days: [1, 2, 3] }, // Monday, Tuesday, Wednesday
    adjustment: { type: 'percentage', value: -10 },
    priority: 75
  },
  {
    id: 'high-season',
    name: 'Peak Season',
    type: 'seasonal',
    enabled: true,
    conditions: {
      // December holidays, Easter, school holidays
      periods: [
        { start: '12-15', end: '01-10' }, // Christmas/New Year
        { start: '04-01', end: '04-20' }, // Easter period
        { start: '07-01', end: '08-31' }  // Winter school holidays
      ]
    },
    adjustment: { type: 'percentage', value: 25 },
    priority: 95
  },
  {
    id: 'low-season',
    name: 'Off-Season Discount',
    type: 'seasonal',
    enabled: true,
    conditions: {
      periods: [
        { start: '01-15', end: '03-31' }, // After New Year
        { start: '05-01', end: '06-30' }  // Post-Easter
      ]
    },
    adjustment: { type: 'percentage', value: -12 },
    priority: 70
  },
  {
    id: 'early-bird',
    name: 'Early Bird Discount',
    type: 'advance-booking',
    enabled: true,
    conditions: { minDays: 30 },
    adjustment: { type: 'percentage', value: -15 },
    priority: 60
  },
  {
    id: 'last-minute',
    name: 'Last Minute Deal',
    type: 'advance-booking',
    enabled: true,
    conditions: { maxDays: 3 },
    adjustment: { type: 'percentage', value: -10 },
    priority: 85
  },
  {
    id: 'extended-stay',
    name: 'Extended Stay Discount',
    type: 'length-of-stay',
    enabled: true,
    conditions: { minNights: 7 },
    adjustment: { type: 'percentage', value: -20 },
    priority: 65
  },
  {
    id: 'zimbabwe-independence',
    name: 'Zimbabwe Independence Day',
    type: 'event',
    enabled: true,
    conditions: { dates: ['04-18'] }, // April 18
    adjustment: { type: 'percentage', value: 30 },
    priority: 110
  },
  {
    id: 'harare-agricultural-show',
    name: 'Harare Agricultural Show',
    type: 'event',
    enabled: true,
    conditions: { dates: ['08-20', '08-21', '08-22', '08-23', '08-24'] }, // Late August
    adjustment: { type: 'percentage', value: 35 },
    priority: 110
  }
];

/**
 * Calculate dynamic price based on context
 */
export function calculateDynamicPrice(context: PricingContext, rules: PricingRule[] = DEFAULT_PRICING_RULES): PricingResult {
  const activeRules = rules.filter(r => r.enabled).sort((a, b) => b.priority - a.priority);
  
  let currentPrice = context.basePrice;
  const adjustments: PricingResult['adjustments'] = [];

  for (const rule of activeRules) {
    const { applies, reason } = checkRuleApplies(rule, context);
    
    if (applies) {
      const adjustment = calculateAdjustment(rule, currentPrice);
      adjustments.push({
        ruleName: rule.name,
        amount: adjustment,
        reason: reason || rule.name
      });
      currentPrice += adjustment;
    }
  }

  // Ensure price doesn't go below 50% of base or above 200% of base
  const minPrice = context.basePrice * 0.5;
  const maxPrice = context.basePrice * 2.0;
  currentPrice = Math.max(minPrice, Math.min(maxPrice, currentPrice));

  const savingsPercent = currentPrice < context.basePrice
    ? Math.round(((context.basePrice - currentPrice) / context.basePrice) * 100)
    : undefined;

  return {
    basePrice: context.basePrice,
    adjustments,
    finalPrice: Math.round(currentPrice),
    savingsPercent
  };
}

/**
 * Check if a rule applies to the current context
 */
function checkRuleApplies(rule: PricingRule, context: PricingContext): { applies: boolean; reason?: string } {
  switch (rule.type) {
    case 'occupancy':
      if (rule.conditions.minOccupancy && context.currentOccupancy >= rule.conditions.minOccupancy) {
        return { applies: true, reason: `High demand (${context.currentOccupancy}% occupied)` };
      }
      if (rule.conditions.maxOccupancy && context.currentOccupancy <= rule.conditions.maxOccupancy) {
        return { applies: true, reason: `Special offer (${context.currentOccupancy}% occupied)` };
      }
      return { applies: false };

    case 'day-of-week':
      const dayOfWeek = context.checkIn.getDay();
      if (rule.conditions.days?.includes(dayOfWeek)) {
        const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        return { applies: true, reason: `${dayNames[dayOfWeek]} rate` };
      }
      return { applies: false };

    case 'seasonal':
      const checkInMonth = context.checkIn.getMonth() + 1;
      const checkInDay = context.checkIn.getDate();
      const checkInStr = `${String(checkInMonth).padStart(2, '0')}-${String(checkInDay).padStart(2, '0')}`;
      
      for (const period of rule.conditions.periods || []) {
        if (isDateInPeriod(checkInStr, period.start, period.end)) {
          return { applies: true, reason: rule.name };
        }
      }
      return { applies: false };

    case 'event':
      const eventMonth = context.checkIn.getMonth() + 1;
      const eventDay = context.checkIn.getDate();
      const eventStr = `${String(eventMonth).padStart(2, '0')}-${String(eventDay).padStart(2, '0')}`;
      
      if (rule.conditions.dates?.includes(eventStr)) {
        return { applies: true, reason: rule.name };
      }
      return { applies: false };

    case 'advance-booking':
      if (rule.conditions.minDays && context.advanceDays >= rule.conditions.minDays) {
        return { applies: true, reason: `Booked ${context.advanceDays} days in advance` };
      }
      if (rule.conditions.maxDays && context.advanceDays <= rule.conditions.maxDays) {
        return { applies: true, reason: `Last minute booking` };
      }
      return { applies: false };

    case 'length-of-stay':
      if (rule.conditions.minNights && context.lengthOfStay >= rule.conditions.minNights) {
        return { applies: true, reason: `${context.lengthOfStay}-night stay` };
      }
      return { applies: false };

    default:
      return { applies: false };
  }
}

/**
 * Calculate adjustment amount
 */
function calculateAdjustment(rule: PricingRule, currentPrice: number): number {
  if (rule.adjustment.type === 'percentage') {
    return Math.round(currentPrice * (rule.adjustment.value / 100));
  } else {
    return rule.adjustment.value;
  }
}

/**
 * Check if date is in period (handles year wrap)
 */
function isDateInPeriod(date: string, start: string, end: string): boolean {
  // Convert MM-DD to numbers for comparison
  const [dateM, dateD] = date.split('-').map(Number);
  const [startM, startD] = start.split('-').map(Number);
  const [endM, endD] = end.split('-').map(Number);
  
  const dateNum = dateM * 100 + dateD;
  const startNum = startM * 100 + startD;
  const endNum = endM * 100 + endD;
  
  // Handle year wrap (e.g., Dec 15 - Jan 10)
  if (startNum > endNum) {
    return dateNum >= startNum || dateNum <= endNum;
  }
  
  return dateNum >= startNum && dateNum <= endNum;
}

/**
 * Get current occupancy rate
 */
export async function getCurrentOccupancy(tenantId: string, checkIn: Date, checkOut: Date): Promise<number> {
  // This would query actual bookings to calculate occupancy
  // For now, return a simulated value
  
  const dayOfWeek = checkIn.getDay();
  const isWeekend = dayOfWeek === 5 || dayOfWeek === 6;
  const month = checkIn.getMonth();
  
  // Simulate higher occupancy on weekends and certain months
  let baseOccupancy = 50;
  
  if (isWeekend) baseOccupancy += 20;
  if (month === 11 || month === 0) baseOccupancy += 15; // December/January
  if (month === 7) baseOccupancy += 10; // August
  
  // Add some randomness
  baseOccupancy += Math.random() * 10 - 5;
  
  return Math.max(0, Math.min(100, baseOccupancy));
}

/**
 * Get pricing rules from KV store
 */
export async function getPricingRules(tenantId: string = 'villa-prince'): Promise<PricingRule[]> {
  const key = `t:${tenantId}:villa:pricing-rules`;
  const rules = await kvStore.get(key);
  return rules ? (rules as PricingRule[]) : DEFAULT_PRICING_RULES;
}

/**
 * Save pricing rules to KV store
 */
export async function savePricingRules(rules: PricingRule[], tenantId: string = 'villa-prince'): Promise<void> {
  const key = `t:${tenantId}:villa:pricing-rules`;
  await kvStore.set(key, rules);
}
