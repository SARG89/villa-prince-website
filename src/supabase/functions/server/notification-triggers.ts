/**
 * BIT 2: NOTIFICATION TRIGGERS
 * 
 * Automatic notification triggers for booking lifecycle events
 * Called server-side, no admin auth required
 */

import * as notifications from './notifications.ts';
import * as kv from './kv_store.tsx';

/**
 * Trigger notification when booking is created
 */
export async function onBookingCreated(
  tenantId: string,
  booking: {
    id: string;
    guestEmail: string;
    guestPhone?: string;
    guestName: string;
    checkIn: string;
    checkOut: string;
    roomType: string;
    guests: number;
    totalAmount: number;
  }
) {
  console.log(`[NotificationTrigger] Booking created: ${booking.id}`);
  
  // ⏸️ NOTIFICATIONS TEMPORARILY DISABLED
  // TO ENABLE: Set up RESEND_API_KEY in Supabase env vars, then remove the return below
  console.log('⏸️  Notifications disabled - booking saved successfully without notifications');
  return;
  
  try {
    const result = await notifications.sendNotification({
      tenantId,
      recipient: {
        email: booking.guestEmail,
        phone: booking.guestPhone,
        name: booking.guestName
      },
      template: 'booking_confirmation',
      channels: [], // Smart routing will decide
      priority: 'high',
      data: {
        guestName: booking.guestName,
        bookingRef: booking.id,
        checkIn: new Date(booking.checkIn).toLocaleDateString('en-US', { 
          weekday: 'long', 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        }),
        checkOut: new Date(booking.checkOut).toLocaleDateString('en-US', { 
          weekday: 'long', 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        }),
        roomType: booking.roomType,
        guests: booking.guests.toString(),
        totalAmount: booking.totalAmount.toFixed(2)
      },
      metadata: {
        bookingId: booking.id,
        externalEventId: `booking-${booking.id}-created` // ✅ NEW: Idempotency key
      }
    });

    console.log(`[NotificationTrigger] Booking confirmation sent:`, result.success);
    return result;
  } catch (error: any) {
    console.error(`[NotificationTrigger] Failed to send booking confirmation:`, error);
    // Don't throw - notification failure shouldn't block booking creation
    return { success: false, error: error.message };
  }
}

/**
 * Trigger notification when payment is received
 */
export async function onPaymentReceived(
  tenantId: string,
  payment: {
    bookingId: string;
    guestEmail: string;
    guestPhone?: string;
    guestName: string;
    amount: number;
    paymentMethod: string;
    transactionId: string;
  }
) {
  console.log(`[NotificationTrigger] Payment received for booking: ${payment.bookingId}`);
  
  try {
    const result = await notifications.sendNotification({
      tenantId,
      recipient: {
        email: payment.guestEmail,
        phone: payment.guestPhone,
        name: payment.guestName
      },
      template: 'payment_received',
      channels: ['email'], // Always send receipt via email
      priority: 'high',
      data: {
        guestName: payment.guestName,
        amount: payment.amount.toFixed(2),
        paymentMethod: payment.paymentMethod,
        transactionId: payment.transactionId,
        bookingRef: payment.bookingId
      },
      metadata: {
        bookingId: payment.bookingId,
        externalEventId: `payment-${payment.transactionId}-received` // ✅ NEW: Idempotency key (CRITICAL for webhook retries!)
      }
    });

    console.log(`[NotificationTrigger] Payment receipt sent:`, result.success);
    return result;
  } catch (error: any) {
    console.error(`[NotificationTrigger] Failed to send payment receipt:`, error);
    return { success: false, error: error.message };
  }
}

/**
 * Trigger notification when a message is sent to a guest
 */
export async function onGuestMessageReceived(
  tenantId: string,
  message: {
    guestEmail: string;
    guestPhone?: string;
    guestName: string;
    messagePreview: string;
    bookingId?: string;
  }
) {
  console.log(`[NotificationTrigger] Guest message notification for: ${message.guestEmail}`);
  
  try {
    // Get tenant config for dashboard URL
    const configKey = `tenant_config:${tenantId}`;
    const config = await kv.get(configKey) || {};
    const dashboardUrl = config.customDomain 
      ? `https://${config.customDomain}/#/guest-dashboard`
      : `https://${tenantId}.villaprince.com/#/guest-dashboard`;

    const result = await notifications.sendNotification({
      tenantId,
      recipient: {
        email: message.guestEmail,
        phone: message.guestPhone,
        name: message.guestName
      },
      template: 'message_received',
      channels: ['whatsapp', 'email'], // Prefer WhatsApp for instant messaging
      priority: 'normal',
      data: {
        guestName: message.guestName,
        messagePreview: message.messagePreview,
        dashboardUrl
      },
      metadata: {
        bookingId: message.bookingId
      }
    });

    console.log(`[NotificationTrigger] Message notification sent:`, result.success);
    return result;
  } catch (error: any) {
    console.error(`[NotificationTrigger] Failed to send message notification:`, error);
    return { success: false, error: error.message };
  }
}

/**
 * Trigger notification when a support ticket is updated
 */
export async function onTicketUpdated(
  tenantId: string,
  ticket: {
    id: string;
    guestEmail: string;
    guestPhone?: string;
    guestName: string;
    status: string;
    updateMessage: string;
  }
) {
  console.log(`[NotificationTrigger] Ticket updated: ${ticket.id}`);
  
  try {
    const configKey = `tenant_config:${tenantId}`;
    const config = await kv.get(configKey) || {};
    const ticketUrl = config.customDomain 
      ? `https://${config.customDomain}/#/guest-dashboard?tab=tickets`
      : `https://${tenantId}.villaprince.com/#/guest-dashboard?tab=tickets`;

    const result = await notifications.sendNotification({
      tenantId,
      recipient: {
        email: ticket.guestEmail,
        phone: ticket.guestPhone,
        name: ticket.guestName
      },
      template: 'ticket_update',
      channels: [], // Smart routing
      priority: 'normal',
      data: {
        guestName: ticket.guestName,
        ticketId: ticket.id,
        status: ticket.status,
        updateMessage: ticket.updateMessage,
        ticketUrl
      },
      metadata: {
        ticketId: ticket.id
      }
    });

    console.log(`[NotificationTrigger] Ticket notification sent:`, result.success);
    return result;
  } catch (error: any) {
    console.error(`[NotificationTrigger] Failed to send ticket notification:`, error);
    return { success: false, error: error.message };
  }
}

/**
 * Schedule check-in reminders (to be called by a cron job)
 * This checks for bookings checking in tomorrow and sends reminders
 */
export async function sendCheckInReminders(tenantId: string) {
  console.log(`[NotificationTrigger] Checking for tomorrow's check-ins (tenant: ${tenantId})`);
  
  try {
    // Get all bookings for tenant
    const bookingsPrefix = `t:${tenantId}:booking:`;
    const bookings = await kv.getByPrefix(bookingsPrefix);
    
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];
    
    let remindersSent = 0;
    
    for (const item of bookings) {
      const booking = item as any;
      
      // Check if check-in is tomorrow
      if (booking.checkIn?.startsWith(tomorrowStr)) {
        try {
          const configKey = `tenant_config:${tenantId}`;
          const config = await kv.get(configKey) || {};
          
          await notifications.sendNotification({
            tenantId,
            recipient: {
              email: booking.guestEmail,
              phone: booking.guestPhone,
              name: booking.guestName
            },
            template: 'check_in_reminder',
            channels: ['whatsapp', 'sms'], // Prefer instant channels for reminders
            priority: 'high',
            data: {
              guestName: booking.guestName,
              bookingRef: booking.id,
              checkIn: new Date(booking.checkIn).toLocaleDateString('en-US', { 
                weekday: 'long', 
                month: 'long', 
                day: 'numeric' 
              }),
              address: config.address || 'Harare, Zimbabwe',
              phone: config.phone || '+263 XX XXX XXXX'
            },
            metadata: {
              bookingId: booking.id
            }
          });
          
          remindersSent++;
        } catch (error: any) {
          console.error(`[NotificationTrigger] Failed to send check-in reminder for ${booking.id}:`, error);
        }
      }
    }
    
    console.log(`[NotificationTrigger] Sent ${remindersSent} check-in reminders`);
    return { success: true, remindersSent };
  } catch (error: any) {
    console.error(`[NotificationTrigger] Failed to process check-in reminders:`, error);
    return { success: false, error: error.message };
  }
}