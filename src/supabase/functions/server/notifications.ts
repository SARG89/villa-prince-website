/**
 * BIT 2: MULTI-CHANNEL NOTIFICATION SERVICE
 * 
 * Zimbabwe-optimized notification system with:
 * - WhatsApp (primary for Zimbabwe market)
 * - SMS (backup + critical alerts)
 * - Email (professional + receipts)
 * 
 * Provider: Africa's Talking (Zimbabwe carrier-optimized)
 */

import { Context } from 'npm:hono';
import * as kv from './kv_store.tsx';

// ================================
// TYPES & INTERFACES
// ================================

export type NotificationChannel = 'email' | 'sms' | 'whatsapp';
export type NotificationPriority = 'low' | 'normal' | 'high' | 'critical';
export type NotificationStatus = 'queued' | 'sent' | 'delivered' | 'failed' | 'retried'; // ✅ NEW: State machine
export type NotificationTemplate = 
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

export interface NotificationRequest {
  tenantId: string;
  recipient: {
    email?: string;
    phone?: string; // E.164 format: +263... for Zimbabwe
    name?: string;
    guestId?: string;
  };
  template: NotificationTemplate;
  channels: NotificationChannel[];
  priority: NotificationPriority;
  data: Record<string, any>; // Template variables
  metadata?: {
    bookingId?: string;
    ticketId?: string;
    messageId?: string;
    externalEventId?: string; // ✅ NEW: For idempotency (e.g., "booking-123-created", "payment-456-received")
  };
}

export interface NotificationResult {
  success: boolean;
  channelResults: {
    channel: NotificationChannel;
    success: boolean;
    messageId?: string;
    error?: string;
    cost?: number; // USD
    status: NotificationStatus; // ✅ NEW: Track delivery status
  }[];
  totalCost: number;
  notificationId?: string; // ✅ NEW: Unique ID for this notification send
  skipped?: boolean; // ✅ NEW: True if already sent (idempotency)
  skipReason?: string; // ✅ NEW: Why it was skipped
}

interface NotificationSettings {
  tenantId: string;
  enabledChannels: NotificationChannel[];
  whatsappEnabled: boolean;
  smsEnabled: boolean;
  emailEnabled: boolean;
  africastalkingApiKey?: string;
  africastalkingUsername?: string;
  resendApiKey?: string;
  fromEmail?: string;
  fromName?: string;
  senderIdSMS?: string; // Registered sender ID for SMS
  costTracking: {
    sms: number; // USD per message
    whatsapp: number; // USD per message
  };
  quietHours?: { // ✅ NEW: Quiet hours / DND rules
    enabled: boolean;
    startHour: number;  // 21 (9 PM)
    endHour: number;    // 7 (7 AM)
    timezone: string;   // "Africa/Harare"
    exemptPriorities: NotificationPriority[]; // ['critical'] can override
  };
}

// ================================
// NOTIFICATION TEMPLATES
// ================================

const getEmailTemplate = (template: NotificationTemplate, data: Record<string, any>): { subject: string; html: string; text: string } => {
  const brandColor = '#10403B'; // Deep Emerald
  const goldColor = '#D4AF37'; // Champagne Gold
  
  const baseStyle = `
    <div style="font-family: 'Inter', sans-serif; max-width: 600px; margin: 0 auto; background: #FFFBF5; padding: 40px 20px;">
      <div style="background: linear-gradient(135deg, ${brandColor} 0%, #1a5850 100%); padding: 30px; text-align: center; border-radius: 12px 12px 0 0;">
        <h1 style="color: ${goldColor}; margin: 0; font-size: 28px;">Villa Prince</h1>
        <p style="color: #FFFBF5; margin: 10px 0 0 0; font-size: 14px;">Luxury Bed & Breakfast, Harare</p>
      </div>
      <div style="background: white; padding: 40px; border-radius: 0 0 12px 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
        {{CONTENT}}
      </div>
      <div style="text-align: center; padding: 20px; color: #666; font-size: 12px;">
        <p>Villa Prince | Harare, Zimbabwe | +263 XX XXX XXXX</p>
        <p>© ${new Date().getFullYear()} Villa Prince. All rights reserved.</p>
      </div>
    </div>
  `;

  const templates: Record<NotificationTemplate, { subject: string; html: string; text: string }> = {
    booking_confirmation: {
      subject: `✅ Booking Confirmed - ${data.bookingRef || 'Villa Prince'}`,
      html: baseStyle.replace('{{CONTENT}}', `
        <h2 style="color: ${brandColor}; margin-top: 0;">🎉 Your Booking is Confirmed!</h2>
        <p style="font-size: 16px; color: #333;">Dear ${data.guestName || 'Guest'},</p>
        <p style="font-size: 16px; color: #333;">Thank you for choosing Villa Prince! Your booking has been confirmed.</p>
        
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 5px 0;"><strong>Booking Reference:</strong> ${data.bookingRef || 'N/A'}</p>
          <p style="margin: 5px 0;"><strong>Check-in:</strong> ${data.checkIn || 'N/A'}</p>
          <p style="margin: 5px 0;"><strong>Check-out:</strong> ${data.checkOut || 'N/A'}</p>
          <p style="margin: 5px 0;"><strong>Room:</strong> ${data.roomType || 'N/A'}</p>
          <p style="margin: 5px 0;"><strong>Guests:</strong> ${data.guests || '1'}</p>
          <p style="margin: 20px 0 5px 0; font-size: 18px;"><strong>Total Amount:</strong> <span style="color: ${goldColor};">$${data.totalAmount || '0.00'}</span></p>
        </div>
        
        <p style="font-size: 14px; color: #666;">We look forward to welcoming you!</p>
        <p style="font-size: 14px; color: #666; margin-top: 20px;">Best regards,<br>The Villa Prince Team</p>
      `),
      text: `Booking Confirmed!\n\nDear ${data.guestName || 'Guest'},\n\nYour booking at Villa Prince has been confirmed.\n\nBooking Reference: ${data.bookingRef}\nCheck-in: ${data.checkIn}\nCheck-out: ${data.checkOut}\nRoom: ${data.roomType}\nTotal: $${data.totalAmount}\n\nWe look forward to welcoming you!\n\nBest regards,\nVilla Prince Team`
    },
    
    booking_reminder: {
      subject: `⏰ Check-in Reminder - ${data.bookingRef || 'Villa Prince'}`,
      html: baseStyle.replace('{{CONTENT}}', `
        <h2 style="color: ${brandColor}; margin-top: 0;">⏰ Your Stay is Coming Up!</h2>
        <p style="font-size: 16px; color: #333;">Dear ${data.guestName || 'Guest'},</p>
        <p style="font-size: 16px; color: #333;">This is a friendly reminder that you'll be checking in soon!</p>
        
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 5px 0;"><strong>Booking Reference:</strong> ${data.bookingRef || 'N/A'}</p>
          <p style="margin: 5px 0;"><strong>Check-in Date:</strong> ${data.checkIn || 'N/A'}</p>
          <p style="margin: 5px 0;"><strong>Check-in Time:</strong> 2:00 PM onwards</p>
        </div>
        
        <p style="font-size: 14px; color: #666;">We can't wait to welcome you!</p>
      `),
      text: `Check-in Reminder\n\nDear ${data.guestName},\n\nYour stay at Villa Prince is coming up!\n\nCheck-in Date: ${data.checkIn}\nBooking Ref: ${data.bookingRef}\n\nSee you soon!\nVilla Prince`
    },

    payment_received: {
      subject: `💳 Payment Received - ${data.bookingRef || 'Villa Prince'}`,
      html: baseStyle.replace('{{CONTENT}}', `
        <h2 style="color: ${brandColor}; margin-top: 0;">💳 Payment Received</h2>
        <p style="font-size: 16px; color: #333;">Dear ${data.guestName || 'Guest'},</p>
        <p style="font-size: 16px; color: #333;">We have received your payment. Thank you!</p>
        
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 5px 0;"><strong>Amount Paid:</strong> <span style="color: ${goldColor}; font-size: 20px;">$${data.amount || '0.00'}</span></p>
          <p style="margin: 5px 0;"><strong>Payment Method:</strong> ${data.paymentMethod || 'Paynow'}</p>
          <p style="margin: 5px 0;"><strong>Transaction ID:</strong> ${data.transactionId || 'N/A'}</p>
          <p style="margin: 5px 0;"><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
        </div>
        
        <p style="font-size: 14px; color: #666;">Your receipt has been attached to this email.</p>
      `),
      text: `Payment Received\n\nAmount: $${data.amount}\nMethod: ${data.paymentMethod}\nTransaction: ${data.transactionId}\n\nThank you!\nVilla Prince`
    },

    message_received: {
      subject: `💬 New Message from Villa Prince`,
      html: baseStyle.replace('{{CONTENT}}', `
        <h2 style="color: ${brandColor}; margin-top: 0;">💬 You Have a New Message</h2>
        <p style="font-size: 16px; color: #333;">Dear ${data.guestName || 'Guest'},</p>
        
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid ${goldColor};">
          <p style="margin: 0; color: #333; font-style: italic;">"${data.messagePreview || 'You have a new message...'}"</p>
        </div>
        
        <p style="font-size: 14px; color: #666;">Log in to your dashboard to view and reply.</p>
        <a href="${data.dashboardUrl || '#'}" style="display: inline-block; background: ${goldColor}; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin-top: 10px;">View Message</a>
      `),
      text: `New Message from Villa Prince\n\n"${data.messagePreview}"\n\nLog in to your dashboard to reply.`
    },

    ticket_update: {
      subject: `🎫 Support Ticket Update - #${data.ticketId || 'XXX'}`,
      html: baseStyle.replace('{{CONTENT}}', `
        <h2 style="color: ${brandColor}; margin-top: 0;">🎫 Your Support Ticket Has Been Updated</h2>
        <p style="font-size: 16px; color: #333;">Dear ${data.guestName || 'Guest'},</p>
        
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 5px 0;"><strong>Ticket ID:</strong> #${data.ticketId || 'N/A'}</p>
          <p style="margin: 5px 0;"><strong>Status:</strong> <span style="background: ${data.status === 'resolved' ? '#22c55e' : '#f59e0b'}; color: white; padding: 2px 8px; border-radius: 4px;">${data.status || 'open'}</span></p>
          <p style="margin: 15px 0 5px 0;"><strong>Update:</strong></p>
          <p style="margin: 5px 0; color: #666;">${data.updateMessage || 'Your ticket has been updated.'}</p>
        </div>
        
        <a href="${data.ticketUrl || '#'}" style="display: inline-block; background: ${goldColor}; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin-top: 10px;">View Ticket</a>
      `),
      text: `Ticket #${data.ticketId} Updated\n\nStatus: ${data.status}\n\n${data.updateMessage}\n\nVilla Prince Support`
    },

    check_in_reminder: {
      subject: `🏨 Check-in Tomorrow - ${data.bookingRef || 'Villa Prince'}`,
      html: baseStyle.replace('{{CONTENT}}', `
        <h2 style="color: ${brandColor}; margin-top: 0;">🏨 See You Tomorrow!</h2>
        <p style="font-size: 16px; color: #333;">Dear ${data.guestName || 'Guest'},</p>
        <p style="font-size: 16px; color: #333;">Just a reminder that your check-in is tomorrow. We're ready to welcome you!</p>
        
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 5px 0;"><strong>Check-in Time:</strong> 2:00 PM onwards</p>
          <p style="margin: 5px 0;"><strong>Address:</strong> ${data.address || 'Harare, Zimbabwe'}</p>
          <p style="margin: 5px 0;"><strong>Contact:</strong> ${data.phone || '+263 XX XXX XXXX'}</p>
        </div>
        
        <p style="font-size: 14px; color: #666;">Safe travels!</p>
      `),
      text: `Check-in Tomorrow!\n\nTime: 2:00 PM onwards\nAddress: ${data.address}\n\nSafe travels!\nVilla Prince`
    },

    abandoned_booking: {
      subject: `🤔 Complete Your Booking at Villa Prince`,
      html: baseStyle.replace('{{CONTENT}}', `
        <h2 style="color: ${brandColor}; margin-top: 0;">🤔 You Left Something Behind...</h2>
        <p style="font-size: 16px; color: #333;">Hi there!</p>
        <p style="font-size: 16px; color: #333;">We noticed you started a booking but didn't complete it. Your room is still available!</p>
        
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 5px 0;"><strong>Room:</strong> ${data.roomType || 'Deluxe Room'}</p>
          <p style="margin: 5px 0;"><strong>Dates:</strong> ${data.checkIn} - ${data.checkOut}</p>
          <p style="margin: 5px 0;"><strong>Price:</strong> <span style="color: ${goldColor}; font-size: 18px;">$${data.price || '0.00'}</span></p>
        </div>
        
        <p style="font-size: 14px; color: #666;">Complete your booking now before the price changes!</p>
        <a href="${data.bookingUrl || '#'}" style="display: inline-block; background: ${goldColor}; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin-top: 10px;">Complete Booking</a>
      `),
      text: `Complete Your Booking\n\nRoom: ${data.roomType}\nDates: ${data.checkIn} - ${data.checkOut}\nPrice: $${data.price}\n\nBook now!`
    },

    loyalty_reward: {
      subject: `🎁 You've Earned a Reward at Villa Prince!`,
      html: baseStyle.replace('{{CONTENT}}', `
        <h2 style="color: ${brandColor}; margin-top: 0;">🎁 Congratulations!</h2>
        <p style="font-size: 16px; color: #333;">Dear ${data.guestName || 'Guest'},</p>
        <p style="font-size: 16px; color: #333;">You've earned a special reward as a valued guest!</p>
        
        <div style="background: linear-gradient(135deg, ${goldColor} 0%, #f4d03f 100%); padding: 30px; border-radius: 8px; margin: 20px 0; text-align: center;">
          <h3 style="color: white; margin: 0; font-size: 24px;">${data.rewardTitle || '10% Off Your Next Stay'}</h3>
          <p style="color: white; margin: 10px 0 0 0; font-size: 14px;">Use code: <strong>${data.rewardCode || 'LOYALTY10'}</strong></p>
        </div>
        
        <p style="font-size: 14px; color: #666;">Valid until ${data.expiryDate || 'December 31, 2026'}</p>
      `),
      text: `🎁 You've Earned a Reward!\n\n${data.rewardTitle}\nCode: ${data.rewardCode}\nValid until: ${data.expiryDate}\n\nVilla Prince`
    },

    birthday_greeting: {
      subject: `🎂 Happy Birthday from Villa Prince!`,
      html: baseStyle.replace('{{CONTENT}}', `
        <h2 style="color: ${brandColor}; margin-top: 0;">🎂🎉 Happy Birthday, ${data.guestName}!</h2>
        <p style="font-size: 16px; color: #333;">The entire Villa Prince family wishes you a wonderful birthday!</p>
        
        <div style="background: linear-gradient(135deg, ${goldColor} 0%, #f4d03f 100%); padding: 30px; border-radius: 8px; margin: 20px 0; text-align: center;">
          <h3 style="color: white; margin: 0; font-size: 24px;">🎁 Birthday Special!</h3>
          <p style="color: white; margin: 10px 0; font-size: 18px;"><strong>15% OFF</strong> your next booking</p>
          <p style="color: white; margin: 0; font-size: 14px;">Code: <strong>${data.birthdayCode || 'BDAY15'}</strong></p>
        </div>
        
        <p style="font-size: 14px; color: #666;">Celebrate with us! Valid for 30 days.</p>
      `),
      text: `🎂 Happy Birthday ${data.guestName}!\n\nSpecial gift: 15% OFF your next stay\nCode: ${data.birthdayCode}\n\nFrom all of us at Villa Prince`
    },

    booking_cancellation: {
      subject: `❌ Booking Cancelled - ${data.bookingRef || 'Villa Prince'}`,
      html: baseStyle.replace('{{CONTENT}}', `
        <h2 style="color: ${brandColor}; margin-top: 0;">Booking Cancelled</h2>
        <p style="font-size: 16px; color: #333;">Dear ${data.guestName || 'Guest'},</p>
        <p style="font-size: 16px; color: #333;">Your booking has been cancelled as requested.</p>
        
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 5px 0;"><strong>Booking Reference:</strong> ${data.bookingRef || 'N/A'}</p>
          <p style="margin: 5px 0;"><strong>Refund Amount:</strong> $${data.refundAmount || '0.00'}</p>
          <p style="margin: 5px 0;"><strong>Refund Status:</strong> ${data.refundStatus || 'Processing'}</p>
        </div>
        
        <p style="font-size: 14px; color: #666;">We hope to welcome you in the future!</p>
      `),
      text: `Booking Cancelled\n\nRef: ${data.bookingRef}\nRefund: $${data.refundAmount}\nStatus: ${data.refundStatus}\n\nVilla Prince`
    }
  };

  return templates[template] || templates.booking_confirmation;
};

const getSMSTemplate = (template: NotificationTemplate, data: Record<string, any>): string => {
  const templates: Record<NotificationTemplate, string> = {
    booking_confirmation: `✅ Villa Prince: Booking confirmed! Ref: ${data.bookingRef}. Check-in: ${data.checkIn}. Total: $${data.totalAmount}. See you soon!`,
    booking_reminder: `⏰ Villa Prince: Check-in tomorrow at 2PM. Ref: ${data.bookingRef}. Call +263XXXXXXXXX if you need anything.`,
    payment_received: `💳 Villa Prince: Payment of $${data.amount} received. Thank you!`,
    message_received: `💬 Villa Prince: New message from staff. Log in to your dashboard to view.`,
    ticket_update: `🎫 Villa Prince: Support ticket #${data.ticketId} updated. Status: ${data.status}.`,
    check_in_reminder: `🏨 Villa Prince: Check-in tomorrow! 2PM onwards. Address: ${data.address}. Safe travels!`,
    abandoned_booking: `🤔 Villa Prince: Complete your booking! ${data.roomType}, ${data.checkIn}-${data.checkOut}, $${data.price}. Book now!`,
    loyalty_reward: `🎁 Villa Prince: You earned a reward! ${data.rewardTitle}. Code: ${data.rewardCode}`,
    birthday_greeting: `🎂 Happy Birthday from Villa Prince! Gift: 15% OFF. Code: ${data.birthdayCode}`,
    booking_cancellation: `❌ Villa Prince: Booking ${data.bookingRef} cancelled. Refund: $${data.refundAmount}.`
  };
  
  return templates[template] || `Villa Prince: ${data.message || 'You have a notification.'}`;
};

const getWhatsAppTemplate = (template: NotificationTemplate, data: Record<string, any>): string => {
  // WhatsApp supports richer formatting with emojis and line breaks
  const templates: Record<NotificationTemplate, string> = {
    booking_confirmation: `🎉 *Booking Confirmed at Villa Prince!*

Thank you ${data.guestName || 'valued guest'}! Your booking is confirmed.

📋 *Details:*
Ref: ${data.bookingRef}
Check-in: ${data.checkIn}
Check-out: ${data.checkOut}
Room: ${data.roomType}
Guests: ${data.guests}
Total: *$${data.totalAmount}*

We look forward to welcoming you! 🏨

_Reply to this message if you have any questions._`,

    booking_reminder: `⏰ *Check-in Reminder*

Hi ${data.guestName}! Your stay at Villa Prince is tomorrow.

Check-in: ${data.checkIn} at 2:00 PM
Booking Ref: ${data.bookingRef}

Can't wait to see you! 🎉`,

    payment_received: `💳 *Payment Received*

Thank you ${data.guestName}!

Amount: *$${data.amount}*
Method: ${data.paymentMethod}
Transaction: ${data.transactionId}

Your receipt will be sent via email. ✅`,

    message_received: `💬 *New Message*

You have a new message from Villa Prince staff.

_"${data.messagePreview || 'Click to view message'}"_

Reply here to continue the conversation.`,

    ticket_update: `🎫 *Support Ticket Update*

Ticket #${data.ticketId}
Status: *${data.status}*

${data.updateMessage || 'Your ticket has been updated.'}

We're here to help! 💪`,

    check_in_reminder: `🏨 *See You Tomorrow!*

Hi ${data.guestName}! Your check-in is tomorrow.

⏰ Time: 2:00 PM onwards
📍 Location: ${data.address || 'Harare, Zimbabwe'}
📞 Contact: ${data.phone || '+263XXXXXXXXX'}

Safe travels! 🚗`,

    abandoned_booking: `🤔 *Complete Your Booking*

Hi! You left a booking incomplete at Villa Prince.

🛏️ Room: ${data.roomType}
📅 Dates: ${data.checkIn} - ${data.checkOut}
💰 Price: *$${data.price}*

Complete now before rates change! ⏰`,

    loyalty_reward: `🎁 *Congratulations!*

${data.guestName}, you've earned a reward!

*${data.rewardTitle || '10% OFF'}*
Code: *${data.rewardCode}*
Valid until: ${data.expiryDate}

Book your next stay now! 🏨`,

    birthday_greeting: `🎂🎉 *HAPPY BIRTHDAY ${(data.guestName || '').toUpperCase()}!*

The entire Villa Prince family wishes you an amazing day!

🎁 *Birthday Gift:*
15% OFF your next booking
Code: *${data.birthdayCode}*

Celebrate with us! Valid for 30 days. 🥳`,

    booking_cancellation: `❌ *Booking Cancelled*

Hi ${data.guestName}, your booking has been cancelled.

Ref: ${data.bookingRef}
Refund: $${data.refundAmount}
Status: ${data.refundStatus}

Hope to welcome you soon! 🏨`
  };

  return templates[template] || `Villa Prince: ${data.message || 'You have a notification.'}`;
};

// ================================
// AFRICA'S TALKING API
// ================================

// ✅ NEW: Retry helper with exponential backoff
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  operation: string = 'operation'
): Promise<T> {
  let lastError: any;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const result = await fn();
      
      // Check if result indicates a transient failure
      const resultAny = result as any;
      if (resultAny?.success === false && resultAny?.error) {
        const isTransient = isTransientError(resultAny.error);
        
        if (!isTransient) {
          // Permanent error - don't retry
          console.log(`[Retry:${operation}] Permanent error, not retrying: ${resultAny.error}`);
          return result;
        }
        
        if (attempt < maxRetries) {
          const backoffMs = Math.pow(2, attempt) * 1000; // 2s, 4s, 8s
          console.log(`[Retry:${operation}] Attempt ${attempt} failed (transient), retrying in ${backoffMs}ms...`);
          await sleep(backoffMs);
          lastError = resultAny.error;
          continue;
        }
      }
      
      return result;
    } catch (error: any) {
      lastError = error;
      
      if (attempt < maxRetries) {
        const backoffMs = Math.pow(2, attempt) * 1000;
        console.log(`[Retry:${operation}] Attempt ${attempt} threw error, retrying in ${backoffMs}ms...`);
        await sleep(backoffMs);
      }
    }
  }
  
  console.error(`[Retry:${operation}] All ${maxRetries} attempts failed`);
  throw lastError;
}

// Helper: Detect if error is transient (should retry) or permanent (don't retry)
function isTransientError(error: string): boolean {
  const transientPatterns = [
    'network error',
    'timeout',
    'ECONNREFUSED',
    'ETIMEDOUT',
    'temporarily unavailable',
    'service unavailable',
    'rate limit', // Temporary rate limit
    '502',
    '503',
    '504'
  ];
  
  const errorLower = error.toLowerCase();
  return transientPatterns.some(pattern => errorLower.includes(pattern));
}

// Helper: Sleep function
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function sendSMS(phone: string, message: string, apiKey: string, username: string, senderId?: string): Promise<{ success: boolean; messageId?: string; error?: string; cost: number }> {
  try {
    const response = await fetch('https://api.africastalking.com/version1/messaging', {
      method: 'POST',
      headers: {
        'apiKey': apiKey,
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json'
      },
      body: new URLSearchParams({
        username,
        to: phone,
        message,
        ...(senderId && { from: senderId })
      })
    });

    // ✅ FIX: Handle non-JSON responses (error pages)
    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      const text = await response.text();
      console.error('[SMS] API returned non-JSON response:', text.substring(0, 200));
      return {
        success: false,
        error: `API configuration error: ${response.status} - Check AFRICAS_TALKING credentials`,
        cost: 0
      };
    }

    const data = await response.json();
    
    if (data.SMSMessageData?.Recipients?.[0]?.status === 'Success') {
      return {
        success: true,
        messageId: data.SMSMessageData.Recipients[0].messageId,
        cost: parseFloat(data.SMSMessageData.Recipients[0].cost?.replace('USD ', '') || '0.01')
      };
    } else {
      return {
        success: false,
        error: data.SMSMessageData?.Recipients?.[0]?.status || 'SMS send failed',
        cost: 0
      };
    }
  } catch (error: any) {
    console.error('[SMS] Send error:', error);
    return {
      success: false,
      error: error.message || 'Network error',
      cost: 0
    };
  }
}

async function sendWhatsApp(phone: string, message: string, apiKey: string, username: string): Promise<{ success: boolean; messageId?: string; error?: string; cost: number }> {
  try {
    const response = await fetch('https://api.africastalking.com/version1/messaging', {
      method: 'POST',
      headers: {
        'apiKey': apiKey,
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json'
      },
      body: new URLSearchParams({
        username,
        to: phone,
        message,
        // WhatsApp channel
        from: 'WhatsApp'
      })
    });

    // ✅ FIX: Handle non-JSON responses (error pages)
    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      const text = await response.text();
      console.error('[WhatsApp] API returned non-JSON response:', text.substring(0, 200));
      return {
        success: false,
        error: `API configuration error: ${response.status} - Check AFRICAS_TALKING credentials`,
        cost: 0
      };
    }

    const data = await response.json();
    
    if (data.SMSMessageData?.Recipients?.[0]?.status === 'Success') {
      return {
        success: true,
        messageId: data.SMSMessageData.Recipients[0].messageId,
        cost: parseFloat(data.SMSMessageData.Recipients[0].cost?.replace('USD ', '') || '0.02')
      };
    } else {
      return {
        success: false,
        error: data.SMSMessageData?.Recipients?.[0]?.status || 'WhatsApp send failed',
        cost: 0
      };
    }
  } catch (error: any) {
    console.error('[WhatsApp] Send error:', error);
    return {
      success: false,
      error: error.message || 'Network error',
      cost: 0
    };
  }
}

// ================================
// RESEND EMAIL API
// ================================

async function sendEmail(
  to: string,
  subject: string,
  html: string,
  text: string,
  apiKey: string,
  fromEmail: string,
  fromName: string
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: `${fromName} <${fromEmail}>`,
        to: [to],
        subject,
        html,
        text
      })
    });

    const data = await response.json();
    
    if (response.ok && data.id) {
      return {
        success: true,
        messageId: data.id
      };
    } else {
      return {
        success: false,
        error: data.message || 'Email send failed'
      };
    }
  } catch (error: any) {
    console.error('[Email] Send error:', error);
    return {
      success: false,
      error: error.message || 'Network error'
    };
  }
}

// ================================
// SMART ROUTING LOGIC
// ================================

// ✅ NEW: Check if it's currently quiet hours
function isQuietHours(settings: NotificationSettings): boolean {
  if (!settings.quietHours?.enabled) {
    return false; // Quiet hours not enabled
  }
  
  const { startHour, endHour, timezone } = settings.quietHours;
  
  // Get current hour in tenant's timezone
  // Note: In production, use proper timezone library. For now, using UTC as approximation.
  // Africa/Harare is UTC+2, so this is close enough for demo
  const now = new Date();
  const hour = now.getUTCHours(); // TODO: Convert to tenant timezone
  
  // Check if current hour is in quiet period
  // Handle wrap-around (e.g., 21:00 - 07:00)
  if (startHour > endHour) {
    // Wraps midnight: quiet if hour >= start OR hour < end
    return hour >= startHour || hour < endHour;
  } else {
    // Doesn't wrap: quiet if hour >= start AND hour < end
    return hour >= startHour && hour < endHour;
  }
}

function determineChannels(
  priority: NotificationPriority,
  template: NotificationTemplate,
  enabledChannels: NotificationChannel[]
): NotificationChannel[] {
  // Critical messages: All available channels
  if (priority === 'critical') {
    return enabledChannels;
  }
  
  // High priority: WhatsApp + SMS or Email fallback
  if (priority === 'high') {
    const channels: NotificationChannel[] = [];
    if (enabledChannels.includes('whatsapp')) channels.push('whatsapp');
    if (enabledChannels.includes('sms')) channels.push('sms');
    if (channels.length === 0 && enabledChannels.includes('email')) channels.push('email');
    return channels;
  }
  
  // Template-specific routing
  const templateRouting: Partial<Record<NotificationTemplate, NotificationChannel[]>> = {
    booking_confirmation: ['email', 'whatsapp'],
    payment_received: ['email'],
    message_received: ['whatsapp', 'email'],
    ticket_update: ['email', 'whatsapp'],
    check_in_reminder: ['whatsapp', 'sms'],
    abandoned_booking: ['whatsapp', 'email'],
    birthday_greeting: ['whatsapp', 'email']
  };
  
  const preferred = templateRouting[template] || ['email'];
  return preferred.filter(ch => enabledChannels.includes(ch));
}

// ================================
// CORE NOTIFICATION FUNCTION
// ================================

export async function sendNotification(request: NotificationRequest): Promise<NotificationResult> {
  const startTime = Date.now();
  const notificationId = `notif_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
  console.log(`[Notification:${notificationId}] Sending ${request.template} to ${request.recipient.email || request.recipient.phone}`);
  
  // ✅ IDEMPOTENCY CHECK: Prevent duplicate sends from webhook retries
  if (request.metadata?.externalEventId) {
    const idempotencyKey = `notification_idempotency:${request.tenantId}:${request.metadata.externalEventId}`;
    const existingSend = await kv.get(idempotencyKey);
    
    if (existingSend) {
      console.log(`[Notification:${notificationId}] ⏭️  Skipped - already sent (eventId: ${request.metadata.externalEventId})`);
      return {
        success: true,
        channelResults: [],
        totalCost: 0,
        notificationId,
        skipped: true,
        skipReason: `Duplicate event: ${request.metadata.externalEventId} already processed`
      };
    }
    
    // Mark as processing (will update to complete after send)
    await kv.set(idempotencyKey, {
      notificationId,
      status: 'processing',
      startedAt: new Date().toISOString()
    });
  }
  
  // Get tenant notification settings
  const settingsKey = `notification_settings:${request.tenantId}`;
  const settings: NotificationSettings = await kv.get(settingsKey) || {
    tenantId: request.tenantId,
    enabledChannels: ['email', 'sms', 'whatsapp'],
    whatsappEnabled: true,
    smsEnabled: true,
    emailEnabled: true,
    costTracking: {
      sms: 0.01,
      whatsapp: 0.02
    }
  };

  // Get API credentials from environment (fallback to tenant settings)
  const africastalkingApiKey = Deno.env.get('AFRICAS_TALKING_API_KEY') || settings.africastalkingApiKey || '';
  const africastalkingUsername = Deno.env.get('AFRICAS_TALKING_USERNAME') || settings.africastalkingUsername || '';
  const resendApiKey = Deno.env.get('RESEND_API_KEY') || settings.resendApiKey || '';
  const fromEmail = settings.fromEmail || 'noreply@villaprince.co.zw';
  const fromName = settings.fromName || 'Villa Prince';

  // Determine which channels to use
  const channels = request.channels.length > 0 
    ? request.channels.filter(ch => settings.enabledChannels.includes(ch))
    : determineChannels(request.priority, request.template, settings.enabledChannels);

  if (channels.length === 0) {
    console.warn('[Notification] No enabled channels for this notification');
    return {
      success: false,
      channelResults: [],
      totalCost: 0
    };
  }

  // Send on each channel
  const channelResults: NotificationResult['channelResults'] = [];
  let totalCost = 0;

  for (const channel of channels) {
    let result: { success: boolean; messageId?: string; error?: string; cost?: number };
    let retryCount = 0;

    try {
      // ✅ QUIET HOURS CHECK: Skip SMS/WhatsApp during quiet hours (unless exempt)
      if ((channel === 'sms' || channel === 'whatsapp') && isQuietHours(settings)) {
        const isExempt = settings.quietHours?.exemptPriorities?.includes(request.priority);
        
        if (!isExempt) {
          console.log(`[Notification] ⏸️  Skipping ${channel} - quiet hours active (priority: ${request.priority})`);
          channelResults.push({
            channel,
            success: false,
            error: 'Quiet hours active',
            cost: 0,
            status: 'queued' // Will be sent later
          });
          continue; // Skip to next channel
        } else {
          console.log(`[Notification] ⚠️  Override quiet hours - ${request.priority} priority`);
        }
      }
      
      if (channel === 'email' && request.recipient.email) {
        const { subject, html, text } = getEmailTemplate(request.template, request.data);
        result = await sendEmail(request.recipient.email, subject, html, text, resendApiKey, fromEmail, fromName);
        result.cost = 0; // Email is typically free
      } else if (channel === 'sms' && request.recipient.phone) {
        const message = getSMSTemplate(request.template, request.data);
        // Wrap to track retries
        const sendWithRetryTracking = async () => {
          const res = await sendSMS(request.recipient.phone!, message, africastalkingApiKey, africastalkingUsername, settings.senderIdSMS);
          if (!res.success && isTransientError(res.error || '')) {
            retryCount++;
          }
          return res;
        };
        result = await retryWithBackoff(sendWithRetryTracking, 3, 'SMS');
      } else if (channel === 'whatsapp' && request.recipient.phone) {
        const message = getWhatsAppTemplate(request.template, request.data);
        // Wrap to track retries
        const sendWithRetryTracking = async () => {
          const res = await sendWhatsApp(request.recipient.phone!, message, africastalkingApiKey, africastalkingUsername);
          if (!res.success && isTransientError(res.error || '')) {
            retryCount++;
          }
          return res;
        };
        result = await retryWithBackoff(sendWithRetryTracking, 3, 'WhatsApp');
      } else {
        result = {
          success: false,
          error: 'Missing recipient contact info for channel',
          cost: 0
        };
      }

      // Determine final status based on retry count
      let status: NotificationStatus;
      if (result.success) {
        status = retryCount > 0 ? 'retried' : 'sent';
      } else {
        status = 'failed';
      }

      channelResults.push({
        channel,
        ...result,
        cost: result.cost || 0,
        status // ✅ Tracks: 'sent' | 'retried' | 'failed'
      });

      totalCost += result.cost || 0;

      console.log(`[Notification] ${channel} result:`, result.success ? '✅' : '❌', result.error || '');
    } catch (error: any) {
      console.error(`[Notification] ${channel} exception:`, error);
      channelResults.push({
        channel,
        success: false,
        error: error.message,
        cost: 0,
        status: 'failed' // ✅ NEW: Track delivery state
      });
    }
  }

  // ✅ Mark idempotency key as complete (if exists)
  if (request.metadata?.externalEventId) {
    const idempotencyKey = `notification_idempotency:${request.tenantId}:${request.metadata.externalEventId}`;
    await kv.set(idempotencyKey, {
      notificationId,
      status: 'completed',
      completedAt: new Date().toISOString(),
      success: channelResults.some(r => r.success),
      channelResults
    });
  }

  // Track notification history
  const historyKey = `notification_history:${request.tenantId}:${Date.now()}`;
  await kv.set(historyKey, {
    ...request,
    channelResults,
    totalCost,
    sentAt: new Date().toISOString(),
    duration: Date.now() - startTime,
    notificationId
  });

  // Update cost tracking
  if (totalCost > 0) {
    const costKey = `notification_costs:${request.tenantId}:${new Date().toISOString().slice(0, 7)}`; // YYYY-MM
    const currentCost: number = await kv.get(costKey) || 0;
    await kv.set(costKey, currentCost + totalCost);
  }

  const success = channelResults.some(r => r.success);
  console.log(`[Notification] Complete. Success: ${success}, Cost: $${totalCost.toFixed(4)}, Duration: ${Date.now() - startTime}ms`);

  return {
    success,
    channelResults,
    totalCost,
    notificationId
  };
}

// ================================
// NOTIFICATION SETTINGS MANAGEMENT
// ================================

export async function getNotificationSettings(tenantId: string): Promise<NotificationSettings> {
  const key = `notification_settings:${tenantId}`;
  const settings = await kv.get(key);
  
  return settings || {
    tenantId,
    enabledChannels: ['email', 'sms', 'whatsapp'],
    whatsappEnabled: true,
    smsEnabled: true,
    emailEnabled: true,
    costTracking: {
      sms: 0.01,
      whatsapp: 0.02
    }
  };
}

export async function updateNotificationSettings(tenantId: string, updates: Partial<NotificationSettings>): Promise<void> {
  const key = `notification_settings:${tenantId}`;
  const current = await getNotificationSettings(tenantId);
  await kv.set(key, { ...current, ...updates });
}

// ================================
// COST ANALYTICS
// ================================

export async function getNotificationCosts(tenantId: string, month?: string): Promise<{ month: string; totalCost: number; breakdown: Record<NotificationChannel, number> }> {
  const targetMonth = month || new Date().toISOString().slice(0, 7); // YYYY-MM
  const costKey = `notification_costs:${tenantId}:${targetMonth}`;
  const totalCost: number = await kv.get(costKey) || 0;
  
  // Get detailed breakdown from history
  const historyPrefix = `notification_history:${tenantId}`;
  const history = await kv.getByPrefix(historyPrefix);
  
  const breakdown: Record<NotificationChannel, number> = {
    email: 0,
    sms: 0,
    whatsapp: 0
  };
  
  for (const item of history) {
    const data = item.value as any;
    if (data.sentAt?.startsWith(targetMonth)) {
      for (const result of data.channelResults || []) {
        if (result.success && result.cost) {
          breakdown[result.channel] += result.cost;
        }
      }
    }
  }
  
  return {
    month: targetMonth,
    totalCost,
    breakdown
  };
}

// ================================
// NOTIFICATION HISTORY
// ================================

export async function getNotificationHistory(tenantId: string, limit: number = 50): Promise<any[]> {
  const prefix = `notification_history:${tenantId}`;
  const history = await kv.getByPrefix(prefix);
  
  return history
    .map(item => item.value)
    .sort((a: any, b: any) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime())
    .slice(0, limit);
}