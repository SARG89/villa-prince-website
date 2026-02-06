/**
 * Email Service using Resend API
 * https://resend.com/docs/send-with-nodejs
 */

import {
  getGuestConfirmationEmail,
  getAdminNotificationEmail,
  getPaymentReceiptEmail,
  getCheckInReminderEmail,
} from './email-templates.tsx';

interface EmailConfig {
  apiKey: string;
  fromEmail: string;
  fromName: string;
  adminEmail: string;
}

interface BookingEmailData {
  bookingId: string;
  guestName: string;
  guestEmail: string;
  roomName: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  nights: number;
  totalAmount: number;
  paymentStatus: string;
  paymentMethod?: string;
  specialRequests?: string;
  addOns?: Record<string, number>;
}

/**
 * Get email configuration from environment variables
 */
function getEmailConfig(): EmailConfig | null {
  const apiKey = Deno.env.get('RESEND_API_KEY');
  const fromEmail = Deno.env.get('VILLA_EMAIL_FROM') || 'bookings@villaprince.co.zw';
  const fromName = Deno.env.get('VILLA_EMAIL_FROM_NAME') || 'Villa Prince';
  const adminEmail = Deno.env.get('VILLA_ADMIN_EMAIL') || 'admin@villaprince.co.zw';

  if (!apiKey) {
    console.log('⚠️  Email not configured: RESEND_API_KEY missing');
    return null;
  }

  return { apiKey, fromEmail, fromName, adminEmail };
}

/**
 * Send email via Resend API
 */
async function sendEmail(
  config: EmailConfig,
  to: string,
  subject: string,
  html: string
): Promise<{ success: boolean; error?: string; messageId?: string }> {
  try {
    console.log(`📧 Sending email to ${to}: ${subject}`);

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: `${config.fromName} <${config.fromEmail}>`,
        to: [to],
        subject: subject,
        html: html,
      }),
    });

    const data = await response.json();

    if (response.ok) {
      console.log(`✅ Email sent successfully to ${to} (ID: ${data.id})`);
      return { success: true, messageId: data.id };
    } else {
      console.error(`❌ Failed to send email to ${to}:`, data);
      return { success: false, error: data.message || 'Failed to send email' };
    }
  } catch (error: any) {
    console.error(`❌ Email sending error to ${to}:`, error);
    return { success: false, error: error.message };
  }
}

/**
 * Send booking confirmation email to guest
 */
export async function sendGuestConfirmationEmail(
  booking: BookingEmailData
): Promise<{ success: boolean; error?: string }> {
  const config = getEmailConfig();
  if (!config) {
    return { success: false, error: 'Email not configured' };
  }

  const subject = `Booking Confirmed - Villa Prince (#${booking.bookingId.slice(0, 8).toUpperCase()})`;
  const html = getGuestConfirmationEmail(booking);

  return await sendEmail(config, booking.guestEmail, subject, html);
}

/**
 * Send booking notification email to admin
 */
export async function sendAdminNotificationEmail(
  booking: BookingEmailData
): Promise<{ success: boolean; error?: string }> {
  const config = getEmailConfig();
  if (!config) {
    return { success: false, error: 'Email not configured' };
  }

  const subject = `🔔 New Booking: ${booking.roomName} - ${booking.guestName}`;
  const html = getAdminNotificationEmail(booking);

  return await sendEmail(config, config.adminEmail, subject, html);
}

/**
 * Send payment receipt email to guest
 */
export async function sendPaymentReceiptEmail(
  booking: BookingEmailData
): Promise<{ success: boolean; error?: string }> {
  const config = getEmailConfig();
  if (!config) {
    return { success: false, error: 'Email not configured' };
  }

  const subject = `Payment Receipt - Villa Prince (#${booking.bookingId.slice(0, 8).toUpperCase()})`;
  const html = getPaymentReceiptEmail(booking);

  return await sendEmail(config, booking.guestEmail, subject, html);
}

/**
 * Send check-in reminder email (48 hours before)
 */
export async function sendCheckInReminderEmail(
  booking: BookingEmailData
): Promise<{ success: boolean; error?: string }> {
  const config = getEmailConfig();
  if (!config) {
    return { success: false, error: 'Email not configured' };
  }

  const subject = `Your stay at Villa Prince is in 2 days! 🎉`;
  const html = getCheckInReminderEmail(booking);

  return await sendEmail(config, booking.guestEmail, subject, html);
}

/**
 * Send all booking-related emails (guest confirmation + admin notification)
 */
export async function sendBookingEmails(
  booking: BookingEmailData
): Promise<{ guestEmail: { success: boolean; error?: string }; adminEmail: { success: boolean; error?: string } }> {
  const [guestResult, adminResult] = await Promise.all([
    sendGuestConfirmationEmail(booking),
    sendAdminNotificationEmail(booking),
  ]);

  return {
    guestEmail: guestResult,
    adminEmail: adminResult,
  };
}

/**
 * Send payment confirmation emails (receipt to guest + notification to admin)
 */
export async function sendPaymentEmails(
  booking: BookingEmailData
): Promise<{ receiptEmail: { success: boolean; error?: string }; adminEmail: { success: boolean; error?: string } }> {
  const config = getEmailConfig();
  if (!config) {
    return {
      receiptEmail: { success: false, error: 'Email not configured' },
      adminEmail: { success: false, error: 'Email not configured' },
    };
  }

  const [receiptResult, adminResult] = await Promise.all([
    sendPaymentReceiptEmail(booking),
    sendEmail(
      config,
      config.adminEmail,
      `💰 Payment Received: ${booking.guestName} - $${booking.totalAmount.toFixed(2)}`,
      getAdminNotificationEmail({ ...booking, paymentStatus: 'paid' })
    ),
  ]);

  return {
    receiptEmail: receiptResult,
    adminEmail: adminResult,
  };
}

/**
 * Send OTP verification code to guest email
 */
export async function sendOTPEmail(
  email: string,
  code: string
): Promise<{ success: boolean; error?: string }> {
  const config = getEmailConfig();
  if (!config) {
    return { success: false, error: 'Email not configured' };
  }

  const subject = `Your Villa Prince Verification Code: ${code}`;
  
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Verification Code</title>
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #FAF8F4;">
        <table cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color: #FAF8F4; padding: 40px 20px;">
          <tr>
            <td align="center">
              <table cellpadding="0" cellspacing="0" border="0" width="600" style="max-width: 600px; background-color: #ffffff; border-radius: 16px; box-shadow: 0 4px 24px rgba(0,0,0,0.08); overflow: hidden;">
                
                <!-- Header -->
                <tr>
                  <td style="background: linear-gradient(135deg, #0E2F2B 0%, #1a4a43 100%); padding: 40px 32px; text-align: center;">
                    <h1 style="margin: 0; color: #C9A45C; font-size: 28px; font-weight: 300; letter-spacing: 2px;">VILLA PRINCE</h1>
                    <p style="margin: 8px 0 0 0; color: rgba(255,255,255,0.8); font-size: 14px;">Harare, Zimbabwe</p>
                  </td>
                </tr>
                
                <!-- Content -->
                <tr>
                  <td style="padding: 48px 32px;">
                    <h2 style="margin: 0 0 16px 0; color: #0E2F2B; font-size: 24px; font-weight: 600;">Verification Code</h2>
                    
                    <p style="margin: 0 0 24px 0; color: #2A2A2A; font-size: 16px; line-height: 1.6;">
                      Thank you for accessing your Villa Prince reservations. Use the verification code below to continue:
                    </p>
                    
                    <!-- OTP Code Box -->
                    <table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin: 32px 0;">
                      <tr>
                        <td align="center" style="background: linear-gradient(135deg, #FAF8F4 0%, #F5F2ED 100%); border: 2px solid #C9A45C; border-radius: 12px; padding: 24px;">
                          <div style="font-size: 48px; font-weight: 700; letter-spacing: 8px; color: #C9A45C; font-family: 'Courier New', monospace;">
                            ${code}
                          </div>
                        </td>
                      </tr>
                    </table>
                    
                    <p style="margin: 24px 0 0 0; color: #7A7A7A; font-size: 14px; line-height: 1.6;">
                      This code will expire in <strong>10 minutes</strong> for your security.
                    </p>
                    
                    <div style="margin: 32px 0 0 0; padding: 20px; background-color: #FEF3E2; border-left: 4px solid #C9A45C; border-radius: 8px;">
                      <p style="margin: 0; color: #2A2A2A; font-size: 14px; line-height: 1.6;">
                        <strong>🔒 Security Notice</strong><br>
                        If you didn't request this code, please ignore this email. Your bookings remain secure.
                      </p>
                    </div>
                  </td>
                </tr>
                
                <!-- Footer -->
                <tr>
                  <td style="background-color: #FAF8F4; padding: 32px; text-align: center; border-top: 1px solid #E5E5E5;">
                    <p style="margin: 0 0 8px 0; color: #7A7A7A; font-size: 13px;">
                      Questions? Contact us at <a href="mailto:info@villaprince.co.zw" style="color: #C9A45C; text-decoration: none;">info@villaprince.co.zw</a>
                    </p>
                    <p style="margin: 0; color: #7A7A7A; font-size: 13px;">
                      © ${new Date().getFullYear()} Villa Prince. All rights reserved.
                    </p>
                  </td>
                </tr>
                
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;

  return await sendEmail(config, email, subject, html);
}

/**
 * Send cancellation confirmation email to guest
 */
export async function sendCancellationEmail(
  booking: BookingEmailData
): Promise<{ success: boolean; error?: string }> {
  const config = getEmailConfig();
  if (!config) {
    return { success: false, error: 'Email not configured' };
  }

  const subject = `Booking Cancelled - Villa Prince (#${booking.bookingId.slice(0, 8).toUpperCase()})`;
  
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Booking Cancelled</title>
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #FAF8F4;">
        <table cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color: #FAF8F4; padding: 40px 20px;">
          <tr>
            <td align="center">
              <table cellpadding="0" cellspacing="0" border="0" width="600" style="max-width: 600px; background-color: #ffffff; border-radius: 16px; box-shadow: 0 4px 24px rgba(0,0,0,0.08); overflow: hidden;">
                
                <!-- Header -->
                <tr>
                  <td style="background: linear-gradient(135deg, #0E2F2B 0%, #1a4a43 100%); padding: 40px 32px; text-align: center;">
                    <h1 style="margin: 0; color: #C9A45C; font-size: 28px; font-weight: 300; letter-spacing: 2px;">VILLA PRINCE</h1>
                    <p style="margin: 8px 0 0 0; color: rgba(255,255,255,0.8); font-size: 14px;">Harare, Zimbabwe</p>
                  </td>
                </tr>
                
                <!-- Content -->
                <tr>
                  <td style="padding: 48px 32px;">
                    <h2 style="margin: 0 0 16px 0; color: #0E2F2B; font-size: 24px; font-weight: 600;">Booking Cancelled</h2>
                    
                    <p style="margin: 0 0 24px 0; color: #2A2A2A; font-size: 16px; line-height: 1.6;">
                      Dear ${booking.guestName},
                    </p>
                    
                    <p style="margin: 0 0 24px 0; color: #2A2A2A; font-size: 16px; line-height: 1.6;">
                      Your booking has been successfully cancelled. We're sorry to see you go, but we hope to welcome you in the future.
                    </p>
                    
                    <!-- Booking Details -->
                    <div style="background: linear-gradient(135deg, #FAF8F4 0%, #F5F2ED 100%); border-left: 4px solid #C9A45C; border-radius: 8px; padding: 24px; margin: 32px 0;">
                      <h3 style="margin: 0 0 16px 0; color: #0E2F2B; font-size: 18px; font-weight: 600;">Cancelled Reservation</h3>
                      
                      <table cellpadding="0" cellspacing="0" border="0" width="100%" style="font-size: 15px; line-height: 1.8;">
                        <tr>
                          <td style="color: #7A7A7A; padding: 8px 0;"><strong>Booking ID:</strong></td>
                          <td style="color: #0E2F2B; padding: 8px 0; text-align: right;">#${booking.bookingId.slice(0, 8).toUpperCase()}</td>
                        </tr>
                        <tr>
                          <td style="color: #7A7A7A; padding: 8px 0;"><strong>Room:</strong></td>
                          <td style="color: #0E2F2B; padding: 8px 0; text-align: right;">${booking.roomName}</td>
                        </tr>
                        <tr>
                          <td style="color: #7A7A7A; padding: 8px 0;"><strong>Check-in:</strong></td>
                          <td style="color: #0E2F2B; padding: 8px 0; text-align: right;">${booking.checkIn}</td>
                        </tr>
                        <tr>
                          <td style="color: #7A7A7A; padding: 8px 0;"><strong>Check-out:</strong></td>
                          <td style="color: #0E2F2B; padding: 8px 0; text-align: right;">${booking.checkOut}</td>
                        </tr>
                        <tr>
                          <td style="color: #7A7A7A; padding: 8px 0;"><strong>Guests:</strong></td>
                          <td style="color: #0E2F2B; padding: 8px 0; text-align: right;">${booking.guests}</td>
                        </tr>
                      </table>
                    </div>
                    
                    ${booking.paymentStatus === 'paid' ? `
                    <div style="margin: 24px 0 0 0; padding: 20px; background-color: #E8F5E9; border-left: 4px solid #4CAF50; border-radius: 8px;">
                      <p style="margin: 0; color: #2A2A2A; font-size: 14px; line-height: 1.6;">
                        <strong>💰 Refund Information</strong><br>
                        Since your cancellation qualifies for a refund, we'll process your refund of <strong>$${booking.totalAmount.toFixed(2)}</strong> within 5-7 business days.
                      </p>
                    </div>
                    ` : ''}
                    
                    <div style="margin: 32px 0 0 0; padding: 20px; background-color: #FEF3E2; border-left: 4px solid #C9A45C; border-radius: 8px;">
                      <p style="margin: 0; color: #2A2A2A; font-size: 14px; line-height: 1.6;">
                        <strong>Questions?</strong><br>
                        If you have any questions or would like to make a new reservation, please contact us at <a href="mailto:info@villaprince.co.zw" style="color: #C9A45C; text-decoration: none;">info@villaprince.co.zw</a> or WhatsApp <a href="https://wa.me/263771234567" style="color: #C9A45C; text-decoration: none;">+263 77 123 4567</a>.
                      </p>
                    </div>
                  </td>
                </tr>
                
                <!-- Footer -->
                <tr>
                  <td style="background-color: #FAF8F4; padding: 32px; text-align: center; border-top: 1px solid #E5E5E5;">
                    <p style="margin: 0 0 8px 0; color: #7A7A7A; font-size: 13px;">
                      We hope to welcome you at Villa Prince soon!
                    </p>
                    <p style="margin: 0; color: #7A7A7A; font-size: 13px;">
                      © ${new Date().getFullYear()} Villa Prince. All rights reserved.
                    </p>
                  </td>
                </tr>
                
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;

  return await sendEmail(config, booking.guestEmail, subject, html);
}

/**
 * Send cancellation notification email to admin
 */
export async function sendAdminCancellationEmail(
  booking: BookingEmailData
): Promise<{ success: boolean; error?: string }> {
  const config = getEmailConfig();
  if (!config) {
    return { success: false, error: 'Email not configured' };
  }

  const subject = `❌ Booking Cancelled: ${booking.roomName} - ${booking.guestName}`;
  
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Booking Cancelled</title>
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #FAF8F4;">
        <table cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color: #FAF8F4; padding: 40px 20px;">
          <tr>
            <td align="center">
              <table cellpadding="0" cellspacing="0" border="0" width="600" style="max-width: 600px; background-color: #ffffff; border-radius: 16px; box-shadow: 0 4px 24px rgba(0,0,0,0.08); overflow: hidden;">
                
                <!-- Header -->
                <tr>
                  <td style="background: linear-gradient(135deg, #8B0000 0%, #B22222 100%); padding: 40px 32px; text-align: center;">
                    <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 600;">❌ BOOKING CANCELLED</h1>
                    <p style="margin: 8px 0 0 0; color: rgba(255,255,255,0.9); font-size: 14px;">Admin Notification</p>
                  </td>
                </tr>
                
                <!-- Content -->
                <tr>
                  <td style="padding: 48px 32px;">
                    <p style="margin: 0 0 24px 0; color: #2A2A2A; font-size: 16px; line-height: 1.6;">
                      A booking has been cancelled by the guest.
                    </p>
                    
                    <!-- Booking Details -->
                    <div style="background: #FFF3F3; border-left: 4px solid #B22222; border-radius: 8px; padding: 24px; margin: 24px 0;">
                      <h3 style="margin: 0 0 16px 0; color: #0E2F2B; font-size: 18px; font-weight: 600;">Cancellation Details</h3>
                      
                      <table cellpadding="0" cellspacing="0" border="0" width="100%" style="font-size: 15px; line-height: 1.8;">
                        <tr>
                          <td style="color: #7A7A7A; padding: 8px 0;"><strong>Booking ID:</strong></td>
                          <td style="color: #0E2F2B; padding: 8px 0; text-align: right;">#${booking.bookingId.slice(0, 8).toUpperCase()}</td>
                        </tr>
                        <tr>
                          <td style="color: #7A7A7A; padding: 8px 0;"><strong>Guest:</strong></td>
                          <td style="color: #0E2F2B; padding: 8px 0; text-align: right;">${booking.guestName}</td>
                        </tr>
                        <tr>
                          <td style="color: #7A7A7A; padding: 8px 0;"><strong>Email:</strong></td>
                          <td style="color: #0E2F2B; padding: 8px 0; text-align: right;">${booking.guestEmail}</td>
                        </tr>
                        <tr>
                          <td style="color: #7A7A7A; padding: 8px 0;"><strong>Room:</strong></td>
                          <td style="color: #0E2F2B; padding: 8px 0; text-align: right;">${booking.roomName}</td>
                        </tr>
                        <tr>
                          <td style="color: #7A7A7A; padding: 8px 0;"><strong>Check-in:</strong></td>
                          <td style="color: #0E2F2B; padding: 8px 0; text-align: right;">${booking.checkIn}</td>
                        </tr>
                        <tr>
                          <td style="color: #7A7A7A; padding: 8px 0;"><strong>Check-out:</strong></td>
                          <td style="color: #0E2F2B; padding: 8px 0; text-align: right;">${booking.checkOut}</td>
                        </tr>
                        <tr>
                          <td style="color: #7A7A7A; padding: 8px 0;"><strong>Total Amount:</strong></td>
                          <td style="color: #0E2F2B; padding: 8px 0; text-align: right; font-weight: 600;">$${booking.totalAmount.toFixed(2)}</td>
                        </tr>
                        <tr>
                          <td style="color: #7A7A7A; padding: 8px 0;"><strong>Payment Status:</strong></td>
                          <td style="color: #0E2F2B; padding: 8px 0; text-align: right;">${booking.paymentStatus}</td>
                        </tr>
                      </table>
                    </div>
                    
                    ${booking.paymentStatus === 'paid' ? `
                    <div style="margin: 24px 0 0 0; padding: 20px; background-color: #FFF8E1; border-left: 4px solid #FFC107; border-radius: 8px;">
                      <p style="margin: 0; color: #2A2A2A; font-size: 14px; line-height: 1.6;">
                        <strong>⚠️ Action Required</strong><br>
                        This booking was paid. Please process refund of $${booking.totalAmount.toFixed(2)} within 5-7 business days.
                      </p>
                    </div>
                    ` : ''}
                    
                    <p style="margin: 32px 0 0 0; color: #7A7A7A; font-size: 14px;">
                      Room is now available for new bookings.
                    </p>
                  </td>
                </tr>
                
                <!-- Footer -->
                <tr>
                  <td style="background-color: #FAF8F4; padding: 32px; text-align: center; border-top: 1px solid #E5E5E5;">
                    <p style="margin: 0; color: #7A7A7A; font-size: 13px;">
                      Villa Prince Admin System
                    </p>
                  </td>
                </tr>
                
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;

  return await sendEmail(config, config.adminEmail, subject, html);
}

/**
 * Send cancellation emails (guest + admin notification)
 */
export async function sendCancellationEmails(
  booking: BookingEmailData
): Promise<{ guestEmail: { success: boolean; error?: string }; adminEmail: { success: boolean; error?: string } }> {
  const [guestResult, adminResult] = await Promise.all([
    sendCancellationEmail(booking),
    sendAdminCancellationEmail(booking),
  ]);

  return {
    guestEmail: guestResult,
    adminEmail: adminResult,
  };
}

/**
 * Generic email sender for simple use cases (OTP, etc.)
 * Public wrapper that doesn't require config parameter
 */
export async function sendSimpleEmail(
  to: string,
  subject: string,
  html: string
): Promise<{ success: boolean; error?: string; messageId?: string }> {
  const config = getEmailConfig();
  if (!config) {
    return { success: false, error: 'Email not configured' };
  }

  return await sendEmail(config, to, subject, html);
}

/**
 * Send contact form notification to admin
 */
export async function sendContactFormNotification(data: {
  contactId: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}): Promise<{ success: boolean; error?: string }> {
  const config = getEmailConfig();
  if (!config) {
    return { success: false, error: 'Email not configured' };
  }

  const emailSubject = `📬 New Contact Form: ${data.subject}`;
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <title>New Contact Form Submission</title>
      </head>
      <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #FAF8F4;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #FAF8F4; padding: 40px 20px;">
          <tr>
            <td align="center">
              <table width="600" cellpadding="0" cellspacing="0" style="max-width: 600px; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
                
                <tr>
                  <td style="background: linear-gradient(135deg, #0E2F2B 0%, #1a4a43 100%); padding: 32px; text-align: center;">
                    <h1 style="margin: 0; color: #C9A45C; font-size: 24px;">📬 New Contact Form</h1>
                    <p style="margin: 8px 0 0 0; color: rgba(255,255,255,0.8); font-size: 14px;">Villa Prince Admin</p>
                  </td>
                </tr>
                
                <tr>
                  <td style="padding: 32px;">
                    <div style="background-color: #FEF3E2; border-left: 4px solid #C9A45C; padding: 16px; border-radius: 8px; margin-bottom: 24px;">
                      <p style="margin: 0; color: #2A2A2A; font-size: 14px;">
                        <strong>Contact ID:</strong> #${data.contactId.slice(0, 8).toUpperCase()}
                      </p>
                    </div>
                    
                    <h2 style="margin: 0 0 16px 0; color: #0E2F2B; font-size: 20px;">Contact Details</h2>
                    
                    <table width="100%" cellpadding="8" cellspacing="0" style="font-size: 15px; margin-bottom: 24px;">
                      <tr>
                        <td style="color: #7A7A7A; width: 30%;"><strong>Name:</strong></td>
                        <td style="color: #0E2F2B;">${data.name}</td>
                      </tr>
                      <tr>
                        <td style="color: #7A7A7A;"><strong>Email:</strong></td>
                        <td style="color: #0E2F2B;"><a href="mailto:${data.email}" style="color: #C9A45C; text-decoration: none;">${data.email}</a></td>
                      </tr>
                      <tr>
                        <td style="color: #7A7A7A;"><strong>Phone:</strong></td>
                        <td style="color: #0E2F2B;">${data.phone}</td>
                      </tr>
                      <tr>
                        <td style="color: #7A7A7A;"><strong>Subject:</strong></td>
                        <td style="color: #0E2F2B;">${data.subject}</td>
                      </tr>
                    </table>
                    
                    <h2 style="margin: 24px 0 12px 0; color: #0E2F2B; font-size: 18px;">Message</h2>
                    <div style="background-color: #F5F5F5; padding: 20px; border-radius: 8px; border: 1px solid #E0E0E0;">
                      <p style="margin: 0; color: #2A2A2A; font-size: 15px; line-height: 1.6; white-space: pre-wrap;">${data.message}</p>
                    </div>
                    
                    <div style="margin-top: 32px; padding: 20px; background-color: #E8F5E9; border-left: 4px solid #4CAF50; border-radius: 8px;">
                      <p style="margin: 0; color: #2A2A2A; font-size: 14px; line-height: 1.6;">
                        <strong>⏰ Action Required</strong><br>
                        Please respond to this inquiry within 24 hours. Reply directly to <a href="mailto:${data.email}" style="color: #4CAF50;">${data.email}</a>
                      </p>
                    </div>
                  </td>
                </tr>
                
                <tr>
                  <td style="background-color: #FAF8F4; padding: 24px; text-align: center; border-top: 1px solid #E5E5E5;">
                    <p style="margin: 0; color: #7A7A7A; font-size: 13px;">Villa Prince Admin System</p>
                  </td>
                </tr>
                
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;

  return await sendEmail(config, config.adminEmail, emailSubject, html);
}

/**
 * Send contact form confirmation to guest
 */
export async function sendContactConfirmation(data: {
  guestName: string;
  guestEmail: string;
  subject: string;
}): Promise<{ success: boolean; error?: string }> {
  const config = getEmailConfig();
  if (!config) {
    return { success: false, error: 'Email not configured' };
  }

  const emailSubject = `Thank you for contacting Villa Prince`;
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <title>Contact Confirmation</title>
      </head>
      <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #FAF8F4;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #FAF8F4; padding: 40px 20px;">
          <tr>
            <td align="center">
              <table width="600" cellpadding="0" cellspacing="0" style="max-width: 600px; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
                
                <tr>
                  <td style="background: linear-gradient(135deg, #0E2F2B 0%, #1a4a43 100%); padding: 40px 32px; text-align: center;">
                    <h1 style="margin: 0; color: #C9A45C; font-size: 28px; font-weight: 300; letter-spacing: 2px;">VILLA PRINCE</h1>
                    <p style="margin: 8px 0 0 0; color: rgba(255,255,255,0.8); font-size: 14px;">Harare, Zimbabwe</p>
                  </td>
                </tr>
                
                <tr>
                  <td style="padding: 40px 32px;">
                    <h2 style="margin: 0 0 16px 0; color: #0E2F2B; font-size: 24px;">Thank You, ${data.guestName}!</h2>
                    
                    <p style="margin: 0 0 20px 0; color: #2A2A2A; font-size: 16px; line-height: 1.6;">
                      We've received your message about <strong>${data.subject}</strong> and appreciate you reaching out to Villa Prince.
                    </p>
                    
                    <div style="background-color: #E8F5E9; border-left: 4px solid #4CAF50; padding: 20px; border-radius: 8px; margin: 24px 0;">
                      <p style="margin: 0; color: #2A2A2A; font-size: 15px; line-height: 1.6;">
                        <strong>✓ Message Received</strong><br>
                        Our team will respond within 24 hours. We're excited to assist you!
                      </p>
                    </div>
                    
                    <p style="margin: 24px 0; color: #2A2A2A; font-size: 15px; line-height: 1.6;">
                      In the meantime, you can:
                    </p>
                    
                    <ul style="color: #2A2A2A; font-size: 15px; line-height: 1.8; padding-left: 20px;">
                      <li>Browse our <a href="https://villaprince.co.zw" style="color: #C9A45C; text-decoration: none;">rooms and amenities</a></li>
                      <li>Call us directly at <a href="tel:+263787718449" style="color: #C9A45C; text-decoration: none;">+263 78 771 8449</a></li>
                      <li>Message us on <a href="https://wa.me/263787718449" style="color: #C9A45C; text-decoration: none;">WhatsApp</a> for instant replies</li>
                    </ul>
                    
                    <div style="margin: 32px 0 0 0; padding: 20px; background-color: #FEF3E2; border-left: 4px solid #C9A45C; border-radius: 8px;">
                      <p style="margin: 0; color: #2A2A2A; font-size: 14px; line-height: 1.6;">
                        <strong>Questions?</strong><br>
                        If you need immediate assistance, please don't hesitate to call us or send a WhatsApp message. We're here 24/7!
                      </p>
                    </div>
                  </td>
                </tr>
                
                <tr>
                  <td style="background-color: #FAF8F4; padding: 32px; text-align: center; border-top: 1px solid #E5E5E5;">
                    <p style="margin: 0 0 8px 0; color: #7A7A7A; font-size: 13px;">
                      Questions? Contact us at <a href="mailto:info@villaprince.co.zw" style="color: #C9A45C; text-decoration: none;">info@villaprince.co.zw</a>
                    </p>
                    <p style="margin: 0; color: #7A7A7A; font-size: 13px;">
                      © ${new Date().getFullYear()} Villa Prince. All rights reserved.
                    </p>
                  </td>
                </tr>
                
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;

  return await sendEmail(config, data.guestEmail, emailSubject, html);
}