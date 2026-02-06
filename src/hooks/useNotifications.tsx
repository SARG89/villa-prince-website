/**
 * BIT 2: NOTIFICATION HOOKS
 * 
 * React hooks for triggering multi-channel notifications
 * from the frontend (via server-side notification service)
 */

import { useCallback } from 'react';
import { tenantFetchJson } from '../utils/tenantApi';
import { adminTokenManager } from '../utils/adminAuth';

type NotificationChannel = 'email' | 'sms' | 'whatsapp';
type NotificationPriority = 'low' | 'normal' | 'high' | 'critical';
type NotificationTemplate = 
  | 'booking_confirmation'
  | 'booking_reminder'
  | 'booking_cancellation'
  | 'payment_received'
  | 'message_received'
  | 'ticket_update'
  | 'check_in_reminder'
  | 'abandoned_booking'
  | 'loyalty_reward'
  | 'birthday_greeting';

interface NotificationRecipient {
  email?: string;
  phone?: string;
  name?: string;
  guestId?: string;
}

interface SendNotificationParams {
  recipient: NotificationRecipient;
  template: NotificationTemplate;
  channels?: NotificationChannel[];
  priority?: NotificationPriority;
  data: Record<string, any>;
  metadata?: {
    bookingId?: string;
    ticketId?: string;
    messageId?: string;
  };
}

/**
 * Hook for sending notifications (admin-only)
 */
export function useNotifications() {
  const sendNotification = useCallback(async (params: SendNotificationParams) => {
    try {
      const token = adminTokenManager.getToken();
      
      if (!token) {
        console.warn('[Notifications] No admin token available, skipping notification');
        return { success: false, error: 'Not authenticated' };
      }

      const result = await tenantFetchJson('/villa/notifications/send', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...params,
          channels: params.channels || [],
          priority: params.priority || 'normal'
        })
      });

      return result;
    } catch (error: any) {
      console.error('[Notifications] Send error:', error);
      return { success: false, error: error.message };
    }
  }, []);

  const sendBookingConfirmation = useCallback(async (
    recipient: NotificationRecipient,
    bookingData: {
      bookingRef: string;
      checkIn: string;
      checkOut: string;
      roomType: string;
      guests: number;
      totalAmount: string;
    }
  ) => {
    return sendNotification({
      recipient,
      template: 'booking_confirmation',
      priority: 'high',
      data: {
        guestName: recipient.name || 'Guest',
        ...bookingData
      },
      metadata: {
        bookingId: bookingData.bookingRef
      }
    });
  }, [sendNotification]);

  const sendPaymentConfirmation = useCallback(async (
    recipient: NotificationRecipient,
    paymentData: {
      amount: string;
      paymentMethod: string;
      transactionId: string;
      bookingRef: string;
    }
  ) => {
    return sendNotification({
      recipient,
      template: 'payment_received',
      priority: 'high',
      data: {
        guestName: recipient.name || 'Guest',
        ...paymentData
      },
      metadata: {
        bookingId: paymentData.bookingRef
      }
    });
  }, [sendNotification]);

  const sendMessageNotification = useCallback(async (
    recipient: NotificationRecipient,
    messageData: {
      messagePreview: string;
      dashboardUrl: string;
    }
  ) => {
    return sendNotification({
      recipient,
      template: 'message_received',
      priority: 'normal',
      channels: ['whatsapp', 'email'], // Prefer WhatsApp for messages
      data: {
        guestName: recipient.name || 'Guest',
        ...messageData
      }
    });
  }, [sendNotification]);

  const sendTicketUpdate = useCallback(async (
    recipient: NotificationRecipient,
    ticketData: {
      ticketId: string;
      status: string;
      updateMessage: string;
      ticketUrl: string;
    }
  ) => {
    return sendNotification({
      recipient,
      template: 'ticket_update',
      priority: 'normal',
      data: {
        guestName: recipient.name || 'Guest',
        ...ticketData
      },
      metadata: {
        ticketId: ticketData.ticketId
      }
    });
  }, [sendNotification]);

  const sendCheckInReminder = useCallback(async (
    recipient: NotificationRecipient,
    bookingData: {
      bookingRef: string;
      checkIn: string;
      address?: string;
      phone?: string;
    }
  ) => {
    return sendNotification({
      recipient,
      template: 'check_in_reminder',
      priority: 'high',
      channels: ['whatsapp', 'sms'], // Use WhatsApp/SMS for reminders
      data: {
        guestName: recipient.name || 'Guest',
        ...bookingData
      },
      metadata: {
        bookingId: bookingData.bookingRef
      }
    });
  }, [sendNotification]);

  const sendAbandonedBookingReminder = useCallback(async (
    recipient: NotificationRecipient,
    abandonedData: {
      roomType: string;
      checkIn: string;
      checkOut: string;
      price: string;
      bookingUrl: string;
    }
  ) => {
    return sendNotification({
      recipient,
      template: 'abandoned_booking',
      priority: 'normal',
      channels: ['whatsapp', 'email'], // WhatsApp for higher engagement
      data: abandonedData
    });
  }, [sendNotification]);

  return {
    sendNotification,
    sendBookingConfirmation,
    sendPaymentConfirmation,
    sendMessageNotification,
    sendTicketUpdate,
    sendCheckInReminder,
    sendAbandonedBookingReminder
  };
}

/**
 * Background notification helper (doesn't throw errors, just logs)
 * Use this when notifications are "nice-to-have" and shouldn't block UX
 */
export async function sendNotificationBackground(params: SendNotificationParams) {
  try {
    const token = adminTokenManager.getToken();
    
    if (!token) {
      console.log('[Notifications] Skipping background notification (no auth)');
      return;
    }

    // Fire and forget
    tenantFetchJson('/villa/notifications/send', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        ...params,
        channels: params.channels || [],
        priority: params.priority || 'normal'
      })
    }).catch(err => {
      console.warn('[Notifications] Background notification failed:', err.message);
    });
  } catch (error: any) {
    console.warn('[Notifications] Background notification error:', error.message);
  }
}
