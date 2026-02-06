/**
 * 🌐 COMPLETE INTEGRATIONS MODULE
 * 
 * All external platform integrations in one place:
 * - iCal feeds (TripAdvisor, Expedia, VRBO, Agoda, Hotels.com)
 * - Review platforms (Booking.com, Airbnb, Google, TripAdvisor)
 * - Payment gateways (Paynow, Stripe, PayPal)
 * - Communication (Resend, Africa's Talking, WhatsApp)
 * - Analytics (Google Analytics, Meta Pixel)
 */

import * as kv from './kv_store.tsx';

// ================================
// TYPES
// ================================

export interface Integration {
  id: string;
  tenantId: string;
  
  // Integration Details
  platform: IntegrationPlatform;
  category: IntegrationCategory;
  name: string;
  description: string;
  
  // Status
  status: 'active' | 'inactive' | 'error' | 'pending';
  enabled: boolean;
  
  // Configuration
  config: Record<string, any>;
  credentials?: {
    apiKey?: string;
    accessToken?: string;
    refreshToken?: string;
    webhookSecret?: string;
    propertyId?: string;
    accountId?: string;
  };
  
  // Health
  lastSync?: string;
  lastError?: string;
  syncFrequency?: 'realtime' | 'hourly' | 'daily' | 'manual';
  
  // Metrics
  totalSyncs: number;
  successfulSyncs: number;
  failedSyncs: number;
  
  // Metadata
  createdAt: string;
  updatedAt: string;
}

export type IntegrationPlatform = 
  // iCal/Booking Platforms
  | 'booking_com'
  | 'airbnb'
  | 'tripadvisor'
  | 'expedia'
  | 'vrbo'
  | 'agoda'
  | 'hotels_com'
  
  // Review Platforms
  | 'google_reviews'
  | 'tripadvisor_reviews'
  
  // Payment Gateways
  | 'paynow'
  | 'stripe'
  | 'paypal'
  
  // Communication
  | 'resend_email'
  | 'africas_talking'
  | 'whatsapp_business'
  | 'twilio'
  
  // Analytics
  | 'google_analytics'
  | 'meta_pixel'
  | 'hotjar';

export type IntegrationCategory = 
  | 'ical_sync'
  | 'reviews'
  | 'payments'
  | 'communication'
  | 'analytics'
  | 'accounting';

// ================================
// INTEGRATION TEMPLATES
// ================================

export const INTEGRATION_TEMPLATES: Record<IntegrationPlatform, Partial<Integration>> = {
  // iCal Platforms
  booking_com: {
    platform: 'booking_com',
    category: 'ical_sync',
    name: 'Booking.com',
    description: 'Sync bookings via iCal feed',
    config: {
      icalUrl: '',
      roomMapping: {}
    },
    syncFrequency: 'hourly'
  },
  
  airbnb: {
    platform: 'airbnb',
    category: 'ical_sync',
    name: 'Airbnb',
    description: 'Sync bookings via iCal feed',
    config: {
      icalUrl: '',
      roomMapping: {}
    },
    syncFrequency: 'hourly'
  },
  
  tripadvisor: {
    platform: 'tripadvisor',
    category: 'ical_sync',
    name: 'TripAdvisor',
    description: 'Sync bookings and reviews from TripAdvisor',
    config: {
      icalUrl: '',
      propertyId: '',
      roomMapping: {},
      enableReviews: true
    },
    syncFrequency: 'hourly'
  },
  
  expedia: {
    platform: 'expedia',
    category: 'ical_sync',
    name: 'Expedia',
    description: 'Sync bookings via iCal feed',
    config: {
      icalUrl: '',
      roomMapping: {}
    },
    syncFrequency: 'hourly'
  },
  
  vrbo: {
    platform: 'vrbo',
    category: 'ical_sync',
    name: 'VRBO / HomeAway',
    description: 'Sync bookings via iCal feed',
    config: {
      icalUrl: '',
      roomMapping: {}
    },
    syncFrequency: 'hourly'
  },
  
  agoda: {
    platform: 'agoda',
    category: 'ical_sync',
    name: 'Agoda',
    description: 'Sync bookings via iCal feed',
    config: {
      icalUrl: '',
      roomMapping: {}
    },
    syncFrequency: 'hourly'
  },
  
  hotels_com: {
    platform: 'hotels_com',
    category: 'ical_sync',
    name: 'Hotels.com',
    description: 'Sync bookings via iCal feed',
    config: {
      icalUrl: '',
      roomMapping: {}
    },
    syncFrequency: 'hourly'
  },
  
  // Review Platforms
  google_reviews: {
    platform: 'google_reviews',
    category: 'reviews',
    name: 'Google Reviews',
    description: 'Import reviews from Google My Business',
    config: {
      placeId: '',
      autoRespond: false
    },
    syncFrequency: 'daily'
  },
  
  tripadvisor_reviews: {
    platform: 'tripadvisor_reviews',
    category: 'reviews',
    name: 'TripAdvisor Reviews',
    description: 'Import reviews from TripAdvisor',
    config: {
      propertyId: '',
      autoRespond: false
    },
    syncFrequency: 'daily'
  },
  
  // Payment Gateways
  paynow: {
    platform: 'paynow',
    category: 'payments',
    name: 'Paynow Zimbabwe',
    description: 'Accept payments via Paynow',
    config: {
      integrationId: '',
      integrationKey: '',
      environment: 'production'
    },
    syncFrequency: 'realtime'
  },
  
  stripe: {
    platform: 'stripe',
    category: 'payments',
    name: 'Stripe',
    description: 'Accept international credit cards',
    config: {
      publishableKey: '',
      webhookEndpoint: ''
    },
    syncFrequency: 'realtime'
  },
  
  paypal: {
    platform: 'paypal',
    category: 'payments',
    name: 'PayPal',
    description: 'Accept PayPal payments',
    config: {
      clientId: '',
      environment: 'production'
    },
    syncFrequency: 'realtime'
  },
  
  // Communication
  resend_email: {
    platform: 'resend_email',
    category: 'communication',
    name: 'Resend Email',
    description: 'Transactional email service',
    config: {
      fromEmail: 'reservations@villaprince.co.zw',
      fromName: 'Villa Prince'
    },
    syncFrequency: 'realtime'
  },
  
  africas_talking: {
    platform: 'africas_talking',
    category: 'communication',
    name: "Africa's Talking",
    description: 'SMS notifications for Africa',
    config: {
      username: '',
      senderId: 'VillaPrince'
    },
    syncFrequency: 'realtime'
  },
  
  whatsapp_business: {
    platform: 'whatsapp_business',
    category: 'communication',
    name: 'WhatsApp Business',
    description: 'WhatsApp notifications',
    config: {
      phoneNumberId: '',
      businessAccountId: ''
    },
    syncFrequency: 'realtime'
  },
  
  twilio: {
    platform: 'twilio',
    category: 'communication',
    name: 'Twilio',
    description: 'SMS and voice services',
    config: {
      accountSid: '',
      phoneNumber: ''
    },
    syncFrequency: 'realtime'
  },
  
  // Analytics
  google_analytics: {
    platform: 'google_analytics',
    category: 'analytics',
    name: 'Google Analytics',
    description: 'Website analytics',
    config: {
      measurementId: '',
      trackingId: ''
    },
    syncFrequency: 'realtime'
  },
  
  meta_pixel: {
    platform: 'meta_pixel',
    category: 'analytics',
    name: 'Meta Pixel',
    description: 'Facebook/Instagram advertising',
    config: {
      pixelId: ''
    },
    syncFrequency: 'realtime'
  },
  
  hotjar: {
    platform: 'hotjar',
    category: 'analytics',
    name: 'Hotjar',
    description: 'User behavior analytics',
    config: {
      siteId: ''
    },
    syncFrequency: 'realtime'
  }
};

// ================================
// INTEGRATION MANAGEMENT
// ================================

/**
 * Create or update integration
 */
export async function upsertIntegration(
  tenantId: string,
  data: {
    platform: IntegrationPlatform;
    enabled?: boolean;
    config?: Record<string, any>;
    credentials?: Integration['credentials'];
  }
): Promise<Integration> {
  // Check if integration exists
  const existingKey = `integration:${tenantId}:${data.platform}`;
  const existing = await kv.get(existingKey) as Integration | null;
  
  const template = INTEGRATION_TEMPLATES[data.platform];
  
  const integration: Integration = {
    id: existing?.id || `int_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`,
    tenantId,
    platform: data.platform,
    category: template.category!,
    name: template.name!,
    description: template.description!,
    status: existing?.status || 'pending',
    enabled: data.enabled ?? existing?.enabled ?? false,
    config: { ...template.config, ...existing?.config, ...data.config },
    credentials: { ...existing?.credentials, ...data.credentials },
    lastSync: existing?.lastSync,
    lastError: existing?.lastError,
    syncFrequency: template.syncFrequency,
    totalSyncs: existing?.totalSyncs || 0,
    successfulSyncs: existing?.successfulSyncs || 0,
    failedSyncs: existing?.failedSyncs || 0,
    createdAt: existing?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  await kv.set(existingKey, integration);
  
  return integration;
}

/**
 * Get integration by platform
 */
export async function getIntegration(
  tenantId: string,
  platform: IntegrationPlatform
): Promise<Integration | null> {
  const key = `integration:${tenantId}:${platform}`;
  return await kv.get(key) as Integration | null;
}

/**
 * List all integrations
 */
export async function listIntegrations(
  tenantId: string,
  filters?: {
    category?: IntegrationCategory;
    enabled?: boolean;
    status?: Integration['status'];
  }
): Promise<Integration[]> {
  const prefix = `integration:${tenantId}:`;
  const allIntegrations = await kv.getByPrefix(prefix);
  
  let integrations = allIntegrations
    .filter(item => item && typeof item === 'object' && 'id' in item)
    .map(item => item as Integration);
  
  if (filters?.category) {
    integrations = integrations.filter(i => i.category === filters.category);
  }
  
  if (filters?.enabled !== undefined) {
    integrations = integrations.filter(i => i.enabled === filters.enabled);
  }
  
  if (filters?.status) {
    integrations = integrations.filter(i => i.status === filters.status);
  }
  
  return integrations;
}

/**
 * Update integration sync status
 */
export async function updateSyncStatus(
  tenantId: string,
  platform: IntegrationPlatform,
  success: boolean,
  error?: string
): Promise<void> {
  const integration = await getIntegration(tenantId, platform);
  if (!integration) return;
  
  const updated: Integration = {
    ...integration,
    status: success ? 'active' : 'error',
    lastSync: new Date().toISOString(),
    lastError: error,
    totalSyncs: integration.totalSyncs + 1,
    successfulSyncs: integration.successfulSyncs + (success ? 1 : 0),
    failedSyncs: integration.failedSyncs + (success ? 0 : 1),
    updatedAt: new Date().toISOString()
  };
  
  const key = `integration:${tenantId}:${platform}`;
  await kv.set(key, updated);
}

/**
 * Get integration health summary
 */
export async function getIntegrationHealth(tenantId: string): Promise<{
  total: number;
  active: number;
  inactive: number;
  errors: number;
  byCategory: Record<IntegrationCategory, number>;
}> {
  const integrations = await listIntegrations(tenantId);
  
  const health = {
    total: integrations.length,
    active: integrations.filter(i => i.status === 'active' && i.enabled).length,
    inactive: integrations.filter(i => !i.enabled).length,
    errors: integrations.filter(i => i.status === 'error').length,
    byCategory: {
      ical_sync: integrations.filter(i => i.category === 'ical_sync').length,
      reviews: integrations.filter(i => i.category === 'reviews').length,
      payments: integrations.filter(i => i.category === 'payments').length,
      communication: integrations.filter(i => i.category === 'communication').length,
      analytics: integrations.filter(i => i.category === 'analytics').length,
      accounting: integrations.filter(i => i.category === 'accounting').length
    }
  };
  
  return health;
}

// ================================
// RECOMMENDED INTEGRATIONS
// ================================

export const RECOMMENDED_INTEGRATIONS: IntegrationPlatform[] = [
  // Essential iCal feeds
  'booking_com',
  'airbnb',
  'tripadvisor',
  'expedia',
  
  // Payment gateways
  'paynow', // Already active
  'stripe', // For international cards
  
  // Communication
  'resend_email', // Already active
  'africas_talking', // Already active
  'whatsapp_business', // Highly recommended for Zimbabwe
  
  // Reviews
  'google_reviews',
  'tripadvisor_reviews',
  
  // Analytics
  'google_analytics',
  'meta_pixel'
];

/**
 * Initialize recommended integrations (disabled by default)
 */
export async function initializeRecommendedIntegrations(tenantId: string): Promise<void> {
  for (const platform of RECOMMENDED_INTEGRATIONS) {
    await upsertIntegration(tenantId, {
      platform,
      enabled: false // Admin must configure and enable
    });
  }
}
