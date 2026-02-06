/**
 * Email Templates for Villa Prince
 * Beautiful HTML email templates with brand colors
 */

const brandColors = {
  emerald: '#0E2F2B',
  gold: '#C9A45C',
  ivory: '#FAF8F4',
  charcoal: '#2A2A2A',
  warmGrey: '#7A7A7A',
};

interface BookingData {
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
 * Format date for emails
 */
function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

/**
 * Base email template with Villa Prince branding
 */
function getEmailBase(content: string): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Villa Prince</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      background-color: #f5f5f5;
    }
    .email-container {
      max-width: 600px;
      margin: 0 auto;
      background-color: #ffffff;
    }
    .header {
      background: linear-gradient(135deg, ${brandColors.emerald} 0%, #1a4540 100%);
      padding: 40px 20px;
      text-align: center;
    }
    .logo {
      font-family: 'Georgia', serif;
      font-size: 32px;
      font-weight: bold;
      color: ${brandColors.gold};
      margin: 0;
      text-shadow: 0 2px 4px rgba(0,0,0,0.2);
    }
    .subtitle {
      color: ${brandColors.ivory};
      font-size: 14px;
      margin-top: 8px;
    }
    .content {
      padding: 40px 30px;
      color: ${brandColors.charcoal};
    }
    .section {
      margin-bottom: 30px;
    }
    .section-title {
      font-size: 18px;
      font-weight: bold;
      color: ${brandColors.emerald};
      margin-bottom: 15px;
      padding-bottom: 10px;
      border-bottom: 2px solid ${brandColors.gold};
    }
    .info-row {
      display: flex;
      justify-content: space-between;
      padding: 12px 0;
      border-bottom: 1px solid #eee;
    }
    .info-label {
      color: ${brandColors.warmGrey};
      font-size: 14px;
    }
    .info-value {
      color: ${brandColors.charcoal};
      font-weight: 600;
      font-size: 14px;
    }
    .total-row {
      background-color: ${brandColors.ivory};
      padding: 20px;
      border-radius: 8px;
      margin-top: 20px;
    }
    .total-label {
      font-size: 18px;
      color: ${brandColors.charcoal};
      font-weight: bold;
    }
    .total-amount {
      font-size: 32px;
      color: ${brandColors.gold};
      font-weight: bold;
    }
    .button {
      display: inline-block;
      background-color: ${brandColors.gold};
      color: white;
      padding: 15px 40px;
      text-decoration: none;
      border-radius: 8px;
      font-weight: bold;
      margin: 20px 0;
    }
    .footer {
      background-color: ${brandColors.emerald};
      color: ${brandColors.ivory};
      padding: 30px 20px;
      text-align: center;
      font-size: 13px;
    }
    .footer a {
      color: ${brandColors.gold};
      text-decoration: none;
    }
    .badge {
      display: inline-block;
      padding: 6px 12px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: bold;
    }
    .badge-success {
      background-color: #10b981;
      color: white;
    }
    .badge-warning {
      background-color: #f59e0b;
      color: white;
    }
    .badge-info {
      background-color: #3b82f6;
      color: white;
    }
  </style>
</head>
<body>
  <div class="email-container">
    <div class="header">
      <h1 class="logo">Villa Prince</h1>
      <p class="subtitle">Luxury Bed & Breakfast • Harare, Zimbabwe</p>
    </div>
    <div class="content">
      ${content}
    </div>
    <div class="footer">
      <p><strong>Villa Prince Bed & Breakfast</strong></p>
      <p>Harare, Zimbabwe</p>
      <p>
        <a href="https://wa.me/263123456789">WhatsApp: +263 123 456 789</a><br>
        <a href="mailto:info@villaprince.co.zw">info@villaprince.co.zw</a>
      </p>
      <p style="margin-top: 20px; color: ${brandColors.warmGrey}; font-size: 11px;">
        This is an automated message from Villa Prince. Please do not reply directly to this email.
      </p>
    </div>
  </div>
</body>
</html>
  `;
}

/**
 * Guest Booking Confirmation Email
 */
export function getGuestConfirmationEmail(booking: BookingData): string {
  const paymentBadge = booking.paymentStatus === 'paid'
    ? '<span class="badge badge-success">✓ PAID</span>'
    : '<span class="badge badge-warning">Payment Pending</span>';

  const paymentInfo = booking.paymentStatus === 'paid'
    ? `<p style="color: #10b981; font-weight: bold;">✓ Payment Confirmed</p>`
    : `<p style="color: #f59e0b;">Payment will be collected at the property upon check-in.</p>`;

  const addOnsHtml = booking.addOns && Object.keys(booking.addOns).length > 0
    ? `
      <div class="section">
        <div class="section-title">Selected Add-Ons</div>
        ${Object.entries(booking.addOns).map(([id, qty]) => {
          const names: Record<string, string> = {
            breakfast: 'Full Breakfast',
            shuttle: 'Airport Shuttle',
            bbq: 'BBQ Setup & Service',
            laundry: 'Laundry Service',
            grocery: 'Grocery Pre-Stocking',
          };
          return `<div class="info-row">
            <span class="info-label">${names[id] || id}</span>
            <span class="info-value">× ${qty}</span>
          </div>`;
        }).join('')}
      </div>
    `
    : '';

  const specialRequestsHtml = booking.specialRequests
    ? `
      <div class="section">
        <div class="section-title">Special Requests</div>
        <p style="color: ${brandColors.charcoal};">${booking.specialRequests}</p>
      </div>
    `
    : '';

  const content = `
    <h2 style="color: ${brandColors.emerald}; margin-top: 0;">Booking Confirmed! 🎉</h2>
    <p style="font-size: 16px; color: ${brandColors.charcoal};">
      Dear ${booking.guestName},
    </p>
    <p style="font-size: 16px; color: ${brandColors.charcoal};">
      Thank you for choosing Villa Prince! We're delighted to confirm your reservation.
    </p>

    <div class="section">
      <div class="section-title">Booking Details</div>
      <div class="info-row">
        <span class="info-label">Booking Reference</span>
        <span class="info-value">#${booking.bookingId.slice(0, 8).toUpperCase()}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Room</span>
        <span class="info-value">${booking.roomName}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Check-in</span>
        <span class="info-value">${formatDate(booking.checkIn)}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Check-out</span>
        <span class="info-value">${formatDate(booking.checkOut)}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Guests</span>
        <span class="info-value">${booking.guests} ${booking.guests === 1 ? 'guest' : 'guests'}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Duration</span>
        <span class="info-value">${booking.nights} ${booking.nights === 1 ? 'night' : 'nights'}</span>
      </div>
    </div>

    ${addOnsHtml}
    ${specialRequestsHtml}

    <div class="total-row">
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <div>
          <div class="total-label">Total Amount</div>
          <div>${paymentBadge}</div>
        </div>
        <div class="total-amount">$${booking.totalAmount.toFixed(2)}</div>
      </div>
      <div style="margin-top: 15px;">
        ${paymentInfo}
      </div>
    </div>

    <div class="section" style="background-color: ${brandColors.ivory}; padding: 20px; border-radius: 8px; margin-top: 30px;">
      <h3 style="color: ${brandColors.emerald}; margin-top: 0;">Check-in Information</h3>
      <p><strong>Check-in Time:</strong> From 2:00 PM</p>
      <p><strong>Check-out Time:</strong> Before 11:00 AM</p>
      <p><strong>Location:</strong> Harare, Zimbabwe</p>
      <p style="margin-top: 15px;">
        <a href="https://wa.me/263123456789" class="button">Contact Us on WhatsApp</a>
      </p>
    </div>

    <div class="section">
      <h3 style="color: ${brandColors.emerald};">What to Bring</h3>
      <ul style="color: ${brandColors.charcoal};">
        <li>Valid ID or passport</li>
        <li>Booking reference number</li>
        <li>Payment (if not paid online)</li>
      </ul>
    </div>

    <p style="color: ${brandColors.charcoal};">
      We look forward to welcoming you to Villa Prince! If you have any questions, please don't hesitate to contact us.
    </p>

    <p style="color: ${brandColors.warmGrey}; font-size: 13px; margin-top: 30px;">
      <strong>Cancellation Policy:</strong> Free cancellation up to 24 hours before check-in.
    </p>
  `;

  return getEmailBase(content);
}

/**
 * Admin Booking Notification Email
 */
export function getAdminNotificationEmail(booking: BookingData): string {
  const paymentBadge = booking.paymentStatus === 'paid'
    ? '<span class="badge badge-success">PAID</span>'
    : '<span class="badge badge-warning">PENDING</span>';

  const addOnsHtml = booking.addOns && Object.keys(booking.addOns).length > 0
    ? `
      <div class="section">
        <div class="section-title">Add-Ons Requested</div>
        ${Object.entries(booking.addOns).map(([id, qty]) => {
          const names: Record<string, string> = {
            breakfast: 'Full Breakfast',
            shuttle: 'Airport Shuttle',
            bbq: 'BBQ Setup & Service',
            laundry: 'Laundry Service',
            grocery: 'Grocery Pre-Stocking',
          };
          return `<div class="info-row">
            <span class="info-label">${names[id] || id}</span>
            <span class="info-value">× ${qty}</span>
          </div>`;
        }).join('')}
      </div>
    `
    : '';

  const specialRequestsHtml = booking.specialRequests
    ? `
      <div class="section">
        <div class="section-title">Special Requests</div>
        <p style="color: ${brandColors.charcoal}; background-color: ${brandColors.ivory}; padding: 15px; border-radius: 8px;">
          ${booking.specialRequests}
        </p>
      </div>
    `
    : '';

  const content = `
    <h2 style="color: ${brandColors.emerald}; margin-top: 0;">🔔 New Booking Received</h2>
    
    <div class="section">
      <div class="section-title">Booking Information</div>
      <div class="info-row">
        <span class="info-label">Booking ID</span>
        <span class="info-value">${booking.bookingId}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Guest Name</span>
        <span class="info-value">${booking.guestName}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Guest Email</span>
        <span class="info-value">${booking.guestEmail}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Room</span>
        <span class="info-value">${booking.roomName}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Check-in</span>
        <span class="info-value">${formatDate(booking.checkIn)}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Check-out</span>
        <span class="info-value">${formatDate(booking.checkOut)}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Guests</span>
        <span class="info-value">${booking.guests} ${booking.guests === 1 ? 'guest' : 'guests'}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Nights</span>
        <span class="info-value">${booking.nights}</span>
      </div>
    </div>

    ${addOnsHtml}
    ${specialRequestsHtml}

    <div class="total-row">
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <div>
          <div class="total-label">Total Amount</div>
          <div style="margin-top: 5px;">${paymentBadge}</div>
          ${booking.paymentMethod ? `<div style="margin-top: 5px; font-size: 13px; color: ${brandColors.warmGrey};">via ${booking.paymentMethod}</div>` : ''}
        </div>
        <div class="total-amount">$${booking.totalAmount.toFixed(2)}</div>
      </div>
    </div>

    <div style="text-align: center; margin-top: 30px;">
      <a href="${Deno.env.get('SUPABASE_URL')?.replace('/supabase', '')}/#/villa-admin" class="button">
        View in Admin Panel
      </a>
    </div>

    <p style="color: ${brandColors.warmGrey}; font-size: 13px; margin-top: 30px;">
      This is an automated notification. Please prepare the room and any requested add-ons for the guest's arrival.
    </p>
  `;

  return getEmailBase(content);
}

/**
 * Payment Receipt Email
 */
export function getPaymentReceiptEmail(booking: BookingData): string {
  const content = `
    <h2 style="color: ${brandColors.emerald}; margin-top: 0;">Payment Receipt 💳</h2>
    <p style="font-size: 16px; color: ${brandColors.charcoal};">
      Dear ${booking.guestName},
    </p>
    <p style="font-size: 16px; color: ${brandColors.charcoal};">
      Thank you for your payment! This email confirms your successful transaction.
    </p>

    <div class="section">
      <div class="section-title">Payment Details</div>
      <div class="info-row">
        <span class="info-label">Transaction Date</span>
        <span class="info-value">${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Booking Reference</span>
        <span class="info-value">#${booking.bookingId.slice(0, 8).toUpperCase()}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Payment Method</span>
        <span class="info-value">${booking.paymentMethod || 'N/A'}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Status</span>
        <span class="info-value"><span class="badge badge-success">✓ PAID</span></span>
      </div>
    </div>

    <div class="section">
      <div class="section-title">Booking Summary</div>
      <div class="info-row">
        <span class="info-label">Room</span>
        <span class="info-value">${booking.roomName}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Check-in</span>
        <span class="info-value">${formatDate(booking.checkIn)}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Check-out</span>
        <span class="info-value">${formatDate(booking.checkOut)}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Duration</span>
        <span class="info-value">${booking.nights} ${booking.nights === 1 ? 'night' : 'nights'}</span>
      </div>
    </div>

    <div class="total-row">
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <div class="total-label">Amount Paid</div>
        <div class="total-amount">$${booking.totalAmount.toFixed(2)}</div>
      </div>
    </div>

    <p style="color: ${brandColors.charcoal}; margin-top: 30px;">
      Please keep this receipt for your records. We look forward to welcoming you at Villa Prince!
    </p>

    <p style="color: ${brandColors.warmGrey}; font-size: 13px; margin-top: 30px;">
      If you have any questions about this transaction, please contact us.
    </p>
  `;

  return getEmailBase(content);
}

/**
 * Pre-Check-in Reminder Email (sent 48 hours before)
 */
export function getCheckInReminderEmail(booking: BookingData): string {
  const content = `
    <h2 style="color: ${brandColors.emerald}; margin-top: 0;">Your Stay is Coming Up! 🎉</h2>
    <p style="font-size: 16px; color: ${brandColors.charcoal};">
      Dear ${booking.guestName},
    </p>
    <p style="font-size: 16px; color: ${brandColors.charcoal};">
      We're excited to welcome you to Villa Prince in just 2 days! Here's everything you need to know for a smooth check-in.
    </p>

    <div class="section" style="background-color: ${brandColors.ivory}; padding: 20px; border-radius: 8px;">
      <h3 style="color: ${brandColors.emerald}; margin-top: 0;">Quick Reminder</h3>
      <div class="info-row" style="border: none;">
        <span class="info-label">Check-in Date</span>
        <span class="info-value">${formatDate(booking.checkIn)}</span>
      </div>
      <div class="info-row" style="border: none;">
        <span class="info-label">Check-in Time</span>
        <span class="info-value">From 2:00 PM</span>
      </div>
      <div class="info-row" style="border: none;">
        <span class="info-label">Room</span>
        <span class="info-value">${booking.roomName}</span>
      </div>
      <div class="info-row" style="border: none;">
        <span class="info-label">Booking Reference</span>
        <span class="info-value">#${booking.bookingId.slice(0, 8).toUpperCase()}</span>
      </div>
    </div>

    <div class="section">
      <h3 style="color: ${brandColors.emerald};">Before You Arrive</h3>
      <ul style="color: ${brandColors.charcoal};">
        <li>Have your booking reference ready</li>
        <li>Bring valid ID or passport</li>
        ${booking.paymentStatus !== 'paid' ? '<li><strong>Payment:</strong> $' + booking.totalAmount.toFixed(2) + ' due at check-in (USD or ZWL accepted)</li>' : ''}
        <li>Estimated travel time from airport: 30 minutes</li>
      </ul>
    </div>

    <div class="section">
      <h3 style="color: ${brandColors.emerald};">Need Anything?</h3>
      <p style="color: ${brandColors.charcoal};">
        Feel free to contact us if you have any questions or need assistance:
      </p>
      <div style="text-align: center; margin: 20px 0;">
        <a href="https://wa.me/263123456789" class="button">Contact Us on WhatsApp</a>
      </div>
    </div>

    <p style="color: ${brandColors.charcoal}; font-size: 16px; margin-top: 30px;">
      We can't wait to host you at Villa Prince!
    </p>
  `;

  return getEmailBase(content);
}
