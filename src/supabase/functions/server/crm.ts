/**
 * F2: GUEST CRM & PROFILES SYSTEM
 * 
 * Complete guest relationship management with:
 * - Guest profiles & database
 * - Booking history tracking
 * - Guest preferences & notes
 * - Review management & sentiment analysis
 * - Guest segmentation
 * - Marketing campaigns
 * - VIP tagging
 */

import * as kv from './kv_store.tsx';

// ================================
// TYPE DEFINITIONS
// ================================

export interface GuestProfile {
  id: string;
  tenantId: string;
  
  // Basic Info
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  address?: {
    street?: string;
    city?: string;
    country?: string;
    postalCode?: string;
  };
  
  // Profile Details
  dateOfBirth?: string;
  nationality?: string;
  passportNumber?: string;
  
  // Preferences
  preferences: {
    roomType?: string[];
    bedType?: 'single' | 'double' | 'king' | 'twin';
    floor?: 'low' | 'high' | 'any';
    smoking?: boolean;
    specialRequests?: string[];
  };
  
  // VIP Status
  vipStatus: 'standard' | 'silver' | 'gold' | 'platinum';
  vipNotes?: string;
  
  // Statistics
  stats: {
    totalBookings: number;
    totalSpent: number;
    averageStayDuration: number;
    lastBookingDate?: string;
    firstBookingDate?: string;
    cancellationRate: number;
  };
  
  // Segments
  segments: string[]; // e.g., 'high-value', 'frequent', 'at-risk', 'new'
  
  // Notes & Tags
  notes?: string;
  tags: string[];
  
  // Marketing
  marketingConsent: boolean;
  emailSubscribed: boolean;
  smsSubscribed: boolean;
  
  // Metadata
  createdAt: string;
  updatedAt: string;
  lastContactDate?: string;
}

export interface GuestReview {
  id: string;
  tenantId: string;
  guestId: string;
  
  // Review Source
  source: 'booking_com' | 'airbnb' | 'google' | 'tripadvisor' | 'direct';
  externalId?: string;
  
  // Review Details
  rating: number; // 1-5 or 1-10 depending on source
  title?: string;
  comment: string;
  reviewDate: string;
  
  // Sentiment Analysis
  sentiment: 'positive' | 'neutral' | 'negative';
  sentimentScore: number; // -1 to 1
  
  // Response
  responded: boolean;
  response?: string;
  responseDate?: string;
  respondedBy?: string;
  
  // Metadata
  bookingId?: string;
  verified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MarketingCampaign {
  id: string;
  tenantId: string;
  
  // Campaign Details
  name: string;
  type: 'email' | 'sms' | 'both';
  subject?: string;
  message: string;
  
  // Targeting
  targetSegments: string[];
  targetVipLevels: GuestProfile['vipStatus'][];
  customFilters?: {
    minBookings?: number;
    maxBookings?: number;
    minSpent?: number;
    lastBookingDaysAgo?: number;
  };
  
  // Scheduling
  status: 'draft' | 'scheduled' | 'sending' | 'sent' | 'paused';
  scheduledFor?: string;
  sentAt?: string;
  
  // Results
  results: {
    totalRecipients: number;
    delivered: number;
    opened: number;
    clicked: number;
    converted: number;
    unsubscribed: number;
  };
  
  // Discount Code
  discountCode?: string;
  discountAmount?: number;
  discountType?: 'percentage' | 'fixed';
  
  // Metadata
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface GuestSegment {
  id: string;
  name: string;
  description: string;
  criteria: {
    minBookings?: number;
    maxBookings?: number;
    minSpent?: number;
    maxSpent?: number;
    daysSinceLastBooking?: number;
    vipLevels?: GuestProfile['vipStatus'][];
    tags?: string[];
  };
  guestCount?: number;
}

// ================================
// GUEST PROFILE MANAGEMENT
// ================================

/**
 * Create or update guest profile
 */
export async function upsertGuestProfile(
  tenantId: string,
  data: {
    email: string;
    firstName: string;
    lastName: string;
    phone?: string;
    address?: GuestProfile['address'];
    dateOfBirth?: string;
    nationality?: string;
    passportNumber?: string;
    preferences?: Partial<GuestProfile['preferences']>;
    vipStatus?: GuestProfile['vipStatus'];
    vipNotes?: string;
    notes?: string;
    tags?: string[];
    marketingConsent?: boolean;
    emailSubscribed?: boolean;
    smsSubscribed?: boolean;
  }
): Promise<GuestProfile> {
  // Check if guest exists
  const existingGuests = await kv.getByPrefix(`guest:${tenantId}:profile:`);
  const existing = existingGuests.find(
    (g: any) => g && g.email?.toLowerCase() === data.email.toLowerCase()
  ) as GuestProfile | undefined;
  
  const guestId = existing?.id || `guest_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
  const now = new Date().toISOString();
  
  const profile: GuestProfile = {
    id: guestId,
    tenantId,
    email: data.email,
    firstName: data.firstName,
    lastName: data.lastName,
    phone: data.phone || existing?.phone,
    address: data.address || existing?.address,
    dateOfBirth: data.dateOfBirth || existing?.dateOfBirth,
    nationality: data.nationality || existing?.nationality,
    passportNumber: data.passportNumber || existing?.passportNumber,
    preferences: {
      ...existing?.preferences,
      ...data.preferences
    },
    vipStatus: data.vipStatus || existing?.vipStatus || 'standard',
    vipNotes: data.vipNotes || existing?.vipNotes,
    stats: existing?.stats || {
      totalBookings: 0,
      totalSpent: 0,
      averageStayDuration: 0,
      cancellationRate: 0
    },
    segments: existing?.segments || [],
    notes: data.notes || existing?.notes,
    tags: data.tags || existing?.tags || [],
    marketingConsent: data.marketingConsent ?? existing?.marketingConsent ?? false,
    emailSubscribed: data.emailSubscribed ?? existing?.emailSubscribed ?? false,
    smsSubscribed: data.smsSubscribed ?? existing?.smsSubscribed ?? false,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
    lastContactDate: existing?.lastContactDate
  };
  
  const key = `guest:${tenantId}:profile:${guestId}`;
  await kv.set(key, profile);
  
  // Index by email
  const emailKey = `guest:${tenantId}:email:${data.email.toLowerCase()}`;
  await kv.set(emailKey, guestId);
  
  return profile;
}

/**
 * Get guest profile by ID
 */
export async function getGuestProfile(tenantId: string, guestId: string): Promise<GuestProfile | null> {
  const key = `guest:${tenantId}:profile:${guestId}`;
  return await kv.get(key) as GuestProfile | null;
}

/**
 * Get guest profile by email
 */
export async function getGuestByEmail(tenantId: string, email: string): Promise<GuestProfile | null> {
  const emailKey = `guest:${tenantId}:email:${email.toLowerCase()}`;
  const guestId = await kv.get(emailKey) as string | null;
  
  if (!guestId) return null;
  
  return await getGuestProfile(tenantId, guestId);
}

/**
 * List all guest profiles
 */
export async function listGuestProfiles(
  tenantId: string,
  filters?: {
    vipStatus?: GuestProfile['vipStatus'];
    segment?: string;
    minBookings?: number;
    searchQuery?: string;
  }
): Promise<GuestProfile[]> {
  const prefix = `guest:${tenantId}:profile:`;
  const allProfiles = await kv.getByPrefix(prefix);
  
  let profiles = allProfiles
    .filter(item => item && typeof item === 'object' && 'id' in item)
    .map(item => item as GuestProfile);
  
  // Apply filters
  if (filters?.vipStatus) {
    profiles = profiles.filter(p => p.vipStatus === filters.vipStatus);
  }
  
  if (filters?.segment) {
    profiles = profiles.filter(p => p.segments.includes(filters.segment!));
  }
  
  if (filters?.minBookings) {
    profiles = profiles.filter(p => p.stats.totalBookings >= filters.minBookings!);
  }
  
  if (filters?.searchQuery) {
    const query = filters.searchQuery.toLowerCase();
    profiles = profiles.filter(p => 
      p.firstName.toLowerCase().includes(query) ||
      p.lastName.toLowerCase().includes(query) ||
      p.email.toLowerCase().includes(query)
    );
  }
  
  return profiles.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

/**
 * Update guest booking statistics
 */
export async function updateGuestStats(
  tenantId: string,
  guestId: string,
  booking: {
    totalAmount: number;
    stayDuration: number;
    bookingDate: string;
    cancelled?: boolean;
  }
): Promise<GuestProfile | null> {
  const profile = await getGuestProfile(tenantId, guestId);
  if (!profile) return null;
  
  const totalBookings = profile.stats.totalBookings + 1;
  const totalSpent = profile.stats.totalSpent + booking.totalAmount;
  const totalDuration = (profile.stats.averageStayDuration * profile.stats.totalBookings) + booking.stayDuration;
  const averageStayDuration = totalDuration / totalBookings;
  
  const cancellations = booking.cancelled ? 1 : 0;
  const cancellationRate = ((profile.stats.cancellationRate * profile.stats.totalBookings) + cancellations) / totalBookings;
  
  const updated: GuestProfile = {
    ...profile,
    stats: {
      totalBookings,
      totalSpent,
      averageStayDuration,
      lastBookingDate: booking.bookingDate,
      firstBookingDate: profile.stats.firstBookingDate || booking.bookingDate,
      cancellationRate
    },
    updatedAt: new Date().toISOString()
  };
  
  // Auto-update VIP status based on spending
  if (totalSpent >= 10000) {
    updated.vipStatus = 'platinum';
  } else if (totalSpent >= 5000) {
    updated.vipStatus = 'gold';
  } else if (totalSpent >= 2000) {
    updated.vipStatus = 'silver';
  }
  
  // Auto-segment
  const segments: string[] = [];
  if (totalBookings >= 5) segments.push('frequent');
  if (totalSpent >= 5000) segments.push('high-value');
  if (totalBookings === 1) segments.push('new');
  
  const daysSinceLastBooking = profile.stats.lastBookingDate 
    ? Math.floor((Date.now() - new Date(profile.stats.lastBookingDate).getTime()) / (1000 * 60 * 60 * 24))
    : 0;
  
  if (daysSinceLastBooking > 180) segments.push('at-risk');
  
  updated.segments = segments;
  
  const key = `guest:${tenantId}:profile:${guestId}`;
  await kv.set(key, updated);
  
  return updated;
}

// ================================
// REVIEW MANAGEMENT
// ================================

/**
 * Create guest review
 */
export async function createGuestReview(
  tenantId: string,
  data: {
    guestId: string;
    source: GuestReview['source'];
    externalId?: string;
    rating: number;
    title?: string;
    comment: string;
    reviewDate: string;
    bookingId?: string;
    verified?: boolean;
  }
): Promise<GuestReview> {
  const reviewId = `review_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
  
  // Simple sentiment analysis
  const sentiment = analyzeSentiment(data.comment, data.rating);
  
  const review: GuestReview = {
    id: reviewId,
    tenantId,
    guestId: data.guestId,
    source: data.source,
    externalId: data.externalId,
    rating: data.rating,
    title: data.title,
    comment: data.comment,
    reviewDate: data.reviewDate,
    sentiment: sentiment.sentiment,
    sentimentScore: sentiment.score,
    responded: false,
    bookingId: data.bookingId,
    verified: data.verified ?? false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  const key = `review:${tenantId}:${reviewId}`;
  await kv.set(key, review);
  
  // Index by guest
  const guestIndexKey = `review:${tenantId}:guest:${data.guestId}:${reviewId}`;
  await kv.set(guestIndexKey, reviewId);
  
  return review;
}

/**
 * Respond to review
 */
export async function respondToReview(
  tenantId: string,
  reviewId: string,
  response: string,
  respondedBy: string
): Promise<GuestReview | null> {
  const key = `review:${tenantId}:${reviewId}`;
  const review = await kv.get(key) as GuestReview | null;
  
  if (!review) return null;
  
  const updated: GuestReview = {
    ...review,
    responded: true,
    response,
    responseDate: new Date().toISOString(),
    respondedBy,
    updatedAt: new Date().toISOString()
  };
  
  await kv.set(key, updated);
  return updated;
}

/**
 * List reviews
 */
export async function listReviews(
  tenantId: string,
  filters?: {
    guestId?: string;
    source?: GuestReview['source'];
    sentiment?: GuestReview['sentiment'];
    responded?: boolean;
  }
): Promise<GuestReview[]> {
  const prefix = `review:${tenantId}:review_`;
  const allReviews = await kv.getByPrefix(prefix);
  
  let reviews = allReviews
    .filter(item => item && typeof item === 'object' && 'id' in item)
    .map(item => item as GuestReview);
  
  if (filters?.guestId) {
    reviews = reviews.filter(r => r.guestId === filters.guestId);
  }
  
  if (filters?.source) {
    reviews = reviews.filter(r => r.source === filters.source);
  }
  
  if (filters?.sentiment) {
    reviews = reviews.filter(r => r.sentiment === filters.sentiment);
  }
  
  if (filters?.responded !== undefined) {
    reviews = reviews.filter(r => r.responded === filters.responded);
  }
  
  return reviews.sort((a, b) => new Date(b.reviewDate).getTime() - new Date(a.reviewDate).getTime());
}

/**
 * Simple sentiment analysis
 */
function analyzeSentiment(text: string, rating: number): { sentiment: 'positive' | 'neutral' | 'negative'; score: number } {
  const positiveWords = ['excellent', 'amazing', 'wonderful', 'great', 'fantastic', 'love', 'perfect', 'best', 'clean', 'comfortable'];
  const negativeWords = ['terrible', 'awful', 'bad', 'worst', 'dirty', 'uncomfortable', 'poor', 'disappointing', 'noisy'];
  
  const lowerText = text.toLowerCase();
  
  let score = 0;
  positiveWords.forEach(word => {
    if (lowerText.includes(word)) score += 0.1;
  });
  
  negativeWords.forEach(word => {
    if (lowerText.includes(word)) score -= 0.1;
  });
  
  // Factor in rating
  if (rating >= 4) score += 0.3;
  if (rating <= 2) score -= 0.3;
  
  // Clamp between -1 and 1
  score = Math.max(-1, Math.min(1, score));
  
  let sentiment: 'positive' | 'neutral' | 'negative';
  if (score > 0.2) sentiment = 'positive';
  else if (score < -0.2) sentiment = 'negative';
  else sentiment = 'neutral';
  
  return { sentiment, score };
}

// ================================
// MARKETING CAMPAIGNS
// ================================

/**
 * Create marketing campaign
 */
export async function createCampaign(
  tenantId: string,
  data: {
    name: string;
    type: MarketingCampaign['type'];
    subject?: string;
    message: string;
    targetSegments?: string[];
    targetVipLevels?: GuestProfile['vipStatus'][];
    customFilters?: MarketingCampaign['customFilters'];
    scheduledFor?: string;
    discountCode?: string;
    discountAmount?: number;
    discountType?: 'percentage' | 'fixed';
    createdBy: string;
  }
): Promise<MarketingCampaign> {
  const campaignId = `campaign_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
  
  const campaign: MarketingCampaign = {
    id: campaignId,
    tenantId,
    name: data.name,
    type: data.type,
    subject: data.subject,
    message: data.message,
    targetSegments: data.targetSegments || [],
    targetVipLevels: data.targetVipLevels || [],
    customFilters: data.customFilters,
    status: data.scheduledFor ? 'scheduled' : 'draft',
    scheduledFor: data.scheduledFor,
    results: {
      totalRecipients: 0,
      delivered: 0,
      opened: 0,
      clicked: 0,
      converted: 0,
      unsubscribed: 0
    },
    discountCode: data.discountCode,
    discountAmount: data.discountAmount,
    discountType: data.discountType,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: data.createdBy
  };
  
  const key = `campaign:${tenantId}:${campaignId}`;
  await kv.set(key, campaign);
  
  return campaign;
}

/**
 * List campaigns
 */
export async function listCampaigns(
  tenantId: string,
  filters?: {
    status?: MarketingCampaign['status'];
  }
): Promise<MarketingCampaign[]> {
  const prefix = `campaign:${tenantId}:campaign_`;
  const allCampaigns = await kv.getByPrefix(prefix);
  
  let campaigns = allCampaigns
    .filter(item => item && typeof item === 'object' && 'id' in item)
    .map(item => item as MarketingCampaign);
  
  if (filters?.status) {
    campaigns = campaigns.filter(c => c.status === filters.status);
  }
  
  return campaigns.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

/**
 * Get campaign recipients
 */
export async function getCampaignRecipients(
  tenantId: string,
  campaign: MarketingCampaign
): Promise<GuestProfile[]> {
  const allGuests = await listGuestProfiles(tenantId);
  
  return allGuests.filter(guest => {
    // Check marketing consent
    if (!guest.marketingConsent) return false;
    if (campaign.type === 'email' && !guest.emailSubscribed) return false;
    if (campaign.type === 'sms' && !guest.smsSubscribed) return false;
    
    // Check segments
    if (campaign.targetSegments.length > 0) {
      const hasSegment = campaign.targetSegments.some(seg => guest.segments.includes(seg));
      if (!hasSegment) return false;
    }
    
    // Check VIP levels
    if (campaign.targetVipLevels.length > 0) {
      if (!campaign.targetVipLevels.includes(guest.vipStatus)) return false;
    }
    
    // Check custom filters
    if (campaign.customFilters) {
      const filters = campaign.customFilters;
      
      if (filters.minBookings && guest.stats.totalBookings < filters.minBookings) return false;
      if (filters.maxBookings && guest.stats.totalBookings > filters.maxBookings) return false;
      if (filters.minSpent && guest.stats.totalSpent < filters.minSpent) return false;
      
      if (filters.lastBookingDaysAgo && guest.stats.lastBookingDate) {
        const daysSince = Math.floor(
          (Date.now() - new Date(guest.stats.lastBookingDate).getTime()) / (1000 * 60 * 60 * 24)
        );
        if (daysSince < filters.lastBookingDaysAgo) return false;
      }
    }
    
    return true;
  });
}

// ================================
// PREDEFINED SEGMENTS
// ================================

export const PREDEFINED_SEGMENTS: GuestSegment[] = [
  {
    id: 'high-value',
    name: 'High Value Guests',
    description: 'Guests who have spent $5,000+',
    criteria: { minSpent: 5000 }
  },
  {
    id: 'frequent',
    name: 'Frequent Guests',
    description: 'Guests with 5+ bookings',
    criteria: { minBookings: 5 }
  },
  {
    id: 'new',
    name: 'New Guests',
    description: 'First-time guests',
    criteria: { maxBookings: 1 }
  },
  {
    id: 'at-risk',
    name: 'At Risk',
    description: 'Haven\'t booked in 180+ days',
    criteria: { daysSinceLastBooking: 180 }
  },
  {
    id: 'vip',
    name: 'VIP Guests',
    description: 'Gold and Platinum members',
    criteria: { vipLevels: ['gold', 'platinum'] }
  }
];
