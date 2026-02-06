/**
 * F5: MARKETING & DISTRIBUTION SYSTEM
 * 
 * Complete marketing tools with:
 * - Promotional codes & discounts
 * - Flash sales engine
 * - Package deals
 * - SEO optimization tools
 * - Rate parity monitoring
 */

import * as kv from './kv_store.tsx';

// ================================
// TYPE DEFINITIONS
// ================================

export interface PromoCode {
  id: string;
  tenantId: string;
  
  // Code Details
  code: string; // e.g., "SUMMER2026"
  name: string;
  description?: string;
  
  // Discount
  discountType: 'percentage' | 'fixed';
  discountValue: number; // percentage (0-100) or fixed amount
  currency?: string; // for fixed discounts
  
  // Restrictions
  minBookingAmount?: number;
  maxDiscountAmount?: number;
  minStayNights?: number;
  roomTypes?: string[];
  
  // Validity
  startDate: string;
  endDate: string;
  
  // Usage Limits
  maxUsageTotal?: number; // total uses across all guests
  maxUsagePerGuest?: number;
  currentUsage: number;
  
  // Blackout Dates
  blackoutDates?: string[]; // ISO date strings
  
  // Status
  status: 'active' | 'paused' | 'expired';
  
  // Metadata
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface PromoCodeUsage {
  id: string;
  tenantId: string;
  promoCodeId: string;
  promoCode: string;
  
  // Usage Details
  bookingId: string;
  guestId: string;
  guestEmail: string;
  
  // Discount Applied
  originalAmount: number;
  discountAmount: number;
  finalAmount: number;
  
  // Metadata
  usedAt: string;
}

export interface FlashSale {
  id: string;
  tenantId: string;
  
  // Sale Details
  name: string;
  description: string;
  
  // Discount
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  
  // Target
  roomTypes?: string[];
  allRooms: boolean;
  
  // Validity
  startDate: string;
  endDate: string;
  
  // Inventory
  totalInventory?: number; // max rooms to sell at this price
  soldInventory: number;
  
  // Display
  badgeText?: string; // e.g., "🔥 Flash Sale"
  highlighted: boolean;
  
  // Status
  status: 'scheduled' | 'active' | 'ended' | 'sold_out';
  
  // Metadata
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface Package {
  id: string;
  tenantId: string;
  
  // Package Details
  name: string;
  description: string;
  tagline?: string;
  
  // Inclusions
  roomType: string;
  nights: number;
  inclusions: {
    id: string;
    type: 'service' | 'amenity' | 'activity' | 'meal';
    name: string;
    description?: string;
    value?: number;
  }[];
  
  // Pricing
  originalPrice: number;
  packagePrice: number;
  savings: number;
  currency: string;
  
  // Validity
  startDate: string;
  endDate: string;
  
  // Availability
  maxQuantity?: number;
  soldQuantity: number;
  
  // Display
  imageUrl?: string;
  featured: boolean;
  
  // Status
  status: 'active' | 'paused' | 'expired';
  
  // Metadata
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface RateParityCheck {
  id: string;
  tenantId: string;
  
  // Check Details
  checkDate: string;
  roomType: string;
  checkInDate: string;
  
  // Rates
  directRate: number; // our website rate
  otaRates: {
    channel: string; // e.g., 'booking_com', 'airbnb'
    rate: number;
    url?: string;
  }[];
  
  // Analysis
  hasDisparity: boolean;
  lowestOtaRate?: number;
  lowestOtaChannel?: string;
  disparityAmount?: number; // how much cheaper OTA is
  
  // Status
  status: 'ok' | 'disparity_found' | 'needs_review';
  
  // Metadata
  notes?: string;
  createdAt: string;
}

// ================================
// PROMO CODE MANAGEMENT
// ================================

/**
 * Create promo code
 */
export async function createPromoCode(
  tenantId: string,
  data: {
    code: string;
    name: string;
    description?: string;
    discountType: PromoCode['discountType'];
    discountValue: number;
    currency?: string;
    minBookingAmount?: number;
    maxDiscountAmount?: number;
    minStayNights?: number;
    roomTypes?: string[];
    startDate: string;
    endDate: string;
    maxUsageTotal?: number;
    maxUsagePerGuest?: number;
    blackoutDates?: string[];
    createdBy: string;
  }
): Promise<PromoCode> {
  const promoId = `promo_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
  
  // Check if code already exists
  const existingCodes = await kv.getByPrefix(`promo:${tenantId}:promo_`);
  const codeExists = existingCodes.some(
    (p: any) => p && p.code?.toUpperCase() === data.code.toUpperCase()
  );
  
  if (codeExists) {
    throw new Error('Promo code already exists');
  }
  
  // Determine status
  const now = new Date();
  const startDate = new Date(data.startDate);
  const endDate = new Date(data.endDate);
  
  let status: PromoCode['status'] = 'active';
  if (now < startDate) status = 'paused';
  if (now > endDate) status = 'expired';
  
  const promo: PromoCode = {
    id: promoId,
    tenantId,
    code: data.code.toUpperCase(),
    name: data.name,
    description: data.description,
    discountType: data.discountType,
    discountValue: data.discountValue,
    currency: data.currency,
    minBookingAmount: data.minBookingAmount,
    maxDiscountAmount: data.maxDiscountAmount,
    minStayNights: data.minStayNights,
    roomTypes: data.roomTypes,
    startDate: data.startDate,
    endDate: data.endDate,
    maxUsageTotal: data.maxUsageTotal,
    maxUsagePerGuest: data.maxUsagePerGuest,
    currentUsage: 0,
    blackoutDates: data.blackoutDates,
    status,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: data.createdBy
  };
  
  const key = `promo:${tenantId}:${promoId}`;
  await kv.set(key, promo);
  
  // Index by code
  const codeKey = `promo:${tenantId}:code:${data.code.toUpperCase()}`;
  await kv.set(codeKey, promoId);
  
  return promo;
}

/**
 * Validate promo code
 */
export async function validatePromoCode(
  tenantId: string,
  code: string,
  bookingDetails: {
    roomType: string;
    checkInDate: string;
    checkOutDate: string;
    totalAmount: number;
    guestId?: string;
  }
): Promise<{
  valid: boolean;
  promo?: PromoCode;
  discountAmount?: number;
  finalAmount?: number;
  error?: string;
}> {
  // Get promo by code
  const codeKey = `promo:${tenantId}:code:${code.toUpperCase()}`;
  const promoId = await kv.get(codeKey) as string | null;
  
  if (!promoId) {
    return { valid: false, error: 'Invalid promo code' };
  }
  
  const promoKey = `promo:${tenantId}:${promoId}`;
  const promo = await kv.get(promoKey) as PromoCode | null;
  
  if (!promo) {
    return { valid: false, error: 'Invalid promo code' };
  }
  
  // Check status
  if (promo.status !== 'active') {
    return { valid: false, error: 'Promo code is not active' };
  }
  
  // Check dates
  const now = new Date();
  if (now < new Date(promo.startDate) || now > new Date(promo.endDate)) {
    return { valid: false, error: 'Promo code has expired' };
  }
  
  // Check usage limits
  if (promo.maxUsageTotal && promo.currentUsage >= promo.maxUsageTotal) {
    return { valid: false, error: 'Promo code usage limit reached' };
  }
  
  // Check per-guest usage
  if (promo.maxUsagePerGuest && bookingDetails.guestId) {
    const usages = await kv.getByPrefix(`promo_usage:${tenantId}:${promoId}:${bookingDetails.guestId}`);
    if (usages.length >= promo.maxUsagePerGuest) {
      return { valid: false, error: 'You have already used this promo code' };
    }
  }
  
  // Check min booking amount
  if (promo.minBookingAmount && bookingDetails.totalAmount < promo.minBookingAmount) {
    return { valid: false, error: `Minimum booking amount is ${promo.minBookingAmount}` };
  }
  
  // Check min stay nights
  if (promo.minStayNights) {
    const checkIn = new Date(bookingDetails.checkInDate);
    const checkOut = new Date(bookingDetails.checkOutDate);
    const nights = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));
    
    if (nights < promo.minStayNights) {
      return { valid: false, error: `Minimum stay is ${promo.minStayNights} nights` };
    }
  }
  
  // Check room types
  if (promo.roomTypes && promo.roomTypes.length > 0) {
    if (!promo.roomTypes.includes(bookingDetails.roomType)) {
      return { valid: false, error: 'This promo code is not valid for this room type' };
    }
  }
  
  // Check blackout dates
  if (promo.blackoutDates && promo.blackoutDates.length > 0) {
    const checkIn = new Date(bookingDetails.checkInDate);
    const checkOut = new Date(bookingDetails.checkOutDate);
    
    for (const blackout of promo.blackoutDates) {
      const blackoutDate = new Date(blackout);
      if (blackoutDate >= checkIn && blackoutDate <= checkOut) {
        return { valid: false, error: 'Promo code not valid for selected dates' };
      }
    }
  }
  
  // Calculate discount
  let discountAmount = 0;
  if (promo.discountType === 'percentage') {
    discountAmount = (bookingDetails.totalAmount * promo.discountValue) / 100;
  } else {
    discountAmount = promo.discountValue;
  }
  
  // Apply max discount cap
  if (promo.maxDiscountAmount && discountAmount > promo.maxDiscountAmount) {
    discountAmount = promo.maxDiscountAmount;
  }
  
  const finalAmount = bookingDetails.totalAmount - discountAmount;
  
  return {
    valid: true,
    promo,
    discountAmount,
    finalAmount
  };
}

/**
 * List promo codes
 */
export async function listPromoCodes(
  tenantId: string,
  filters?: {
    status?: PromoCode['status'];
  }
): Promise<PromoCode[]> {
  const prefix = `promo:${tenantId}:promo_`;
  const allPromos = await kv.getByPrefix(prefix);
  
  let promos = allPromos
    .filter(item => item && typeof item === 'object' && 'id' in item)
    .map(item => item as PromoCode);
  
  if (filters?.status) {
    promos = promos.filter(p => p.status === filters.status);
  }
  
  return promos.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

// ================================
// FLASH SALES
// ================================

/**
 * Create flash sale
 */
export async function createFlashSale(
  tenantId: string,
  data: {
    name: string;
    description: string;
    discountType: FlashSale['discountType'];
    discountValue: number;
    roomTypes?: string[];
    allRooms?: boolean;
    startDate: string;
    endDate: string;
    totalInventory?: number;
    badgeText?: string;
    highlighted?: boolean;
    createdBy: string;
  }
): Promise<FlashSale> {
  const saleId = `flash_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
  
  // Determine status
  const now = new Date();
  const startDate = new Date(data.startDate);
  const endDate = new Date(data.endDate);
  
  let status: FlashSale['status'] = 'active';
  if (now < startDate) status = 'scheduled';
  if (now > endDate) status = 'ended';
  
  const sale: FlashSale = {
    id: saleId,
    tenantId,
    name: data.name,
    description: data.description,
    discountType: data.discountType,
    discountValue: data.discountValue,
    roomTypes: data.roomTypes,
    allRooms: data.allRooms ?? false,
    startDate: data.startDate,
    endDate: data.endDate,
    totalInventory: data.totalInventory,
    soldInventory: 0,
    badgeText: data.badgeText,
    highlighted: data.highlighted ?? true,
    status,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: data.createdBy
  };
  
  const key = `flash:${tenantId}:${saleId}`;
  await kv.set(key, sale);
  
  return sale;
}

/**
 * List flash sales
 */
export async function listFlashSales(
  tenantId: string,
  filters?: {
    status?: FlashSale['status'];
  }
): Promise<FlashSale[]> {
  const prefix = `flash:${tenantId}:flash_`;
  const allSales = await kv.getByPrefix(prefix);
  
  let sales = allSales
    .filter(item => item && typeof item === 'object' && 'id' in item)
    .map(item => item as FlashSale);
  
  if (filters?.status) {
    sales = sales.filter(s => s.status === filters.status);
  }
  
  return sales.sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
}

// ================================
// PACKAGE DEALS
// ================================

/**
 * Create package
 */
export async function createPackage(
  tenantId: string,
  data: {
    name: string;
    description: string;
    tagline?: string;
    roomType: string;
    nights: number;
    inclusions: Package['inclusions'];
    originalPrice: number;
    packagePrice: number;
    currency: string;
    startDate: string;
    endDate: string;
    maxQuantity?: number;
    imageUrl?: string;
    featured?: boolean;
    createdBy: string;
  }
): Promise<Package> {
  const packageId = `package_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
  
  const savings = data.originalPrice - data.packagePrice;
  
  const pkg: Package = {
    id: packageId,
    tenantId,
    name: data.name,
    description: data.description,
    tagline: data.tagline,
    roomType: data.roomType,
    nights: data.nights,
    inclusions: data.inclusions,
    originalPrice: data.originalPrice,
    packagePrice: data.packagePrice,
    savings,
    currency: data.currency,
    startDate: data.startDate,
    endDate: data.endDate,
    maxQuantity: data.maxQuantity,
    soldQuantity: 0,
    imageUrl: data.imageUrl,
    featured: data.featured ?? false,
    status: 'active',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: data.createdBy
  };
  
  const key = `package:${tenantId}:${packageId}`;
  await kv.set(key, pkg);
  
  return pkg;
}

/**
 * List packages
 */
export async function listPackages(
  tenantId: string,
  filters?: {
    status?: Package['status'];
    featured?: boolean;
  }
): Promise<Package[]> {
  const prefix = `package:${tenantId}:package_`;
  const allPackages = await kv.getByPrefix(prefix);
  
  let packages = allPackages
    .filter(item => item && typeof item === 'object' && 'id' in item)
    .map(item => item as Package);
  
  if (filters?.status) {
    packages = packages.filter(p => p.status === filters.status);
  }
  
  if (filters?.featured !== undefined) {
    packages = packages.filter(p => p.featured === filters.featured);
  }
  
  return packages.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}
