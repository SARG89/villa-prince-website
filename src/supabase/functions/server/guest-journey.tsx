/**
 * Automated Guest Journey Email System
 * Sends personalized emails at key touchpoints throughout guest stay
 */

import * as emailService from './email-service.tsx';

export interface GuestJourneyConfig {
  bookingId: string;
  guestName: string;
  guestEmail: string;
  roomName: string;
  checkIn: string; // ISO date string
  checkOut: string;
  totalAmount: number;
  tenantId: string;
}

/**
 * Schedule all emails for a guest journey
 */
export async function scheduleGuestJourney(config: GuestJourneyConfig) {
  const {
    bookingId,
    guestName,
    guestEmail,
    roomName,
    checkIn,
    checkOut,
    totalAmount,
    tenantId
  } = config;
  
  const checkInDate = new Date(checkIn);
  const checkOutDate = new Date(checkOut);
  const now = new Date();
  
  // Calculate trigger dates
  const t7Days = new Date(checkInDate.getTime() - 7 * 24 * 60 * 60 * 1000);
  const t24Hours = new Date(checkInDate.getTime() - 24 * 60 * 60 * 1000);
  const midStay = new Date((checkInDate.getTime() + checkOutDate.getTime()) / 2);
  const t2DaysAfter = new Date(checkOutDate.getTime() + 2 * 24 * 60 * 60 * 1000);
  const t30DaysAfter = new Date(checkOutDate.getTime() + 30 * 24 * 60 * 60 * 1000);
  
  const journey = [];
  
  // T-7 Days: Pre-arrival welcome
  if (t7Days > now) {
    journey.push({
      trigger: 't-7-days',
      sendAt: t7Days,
      subject: `Excited for your stay at Villa Prince! 🎉`,
      template: 'preArrival',
      data: { guestName, roomName, checkIn, checkOut }
    });
  }
  
  // T-24 Hours: Check-in instructions
  if (t24Hours > now) {
    journey.push({
      trigger: 't-24-hours',
      sendAt: t24Hours,
      subject: `Tomorrow's the day! Check-in details for ${guestName}`,
      template: 'checkInInstructions',
      data: { guestName, roomName, checkIn }
    });
  }
  
  // Check-in day: Welcome message
  if (checkInDate > now) {
    journey.push({
      trigger: 'check-in-day',
      sendAt: checkInDate,
      subject: `Welcome to Villa Prince, ${guestName}! 🏨`,
      template: 'welcomeDay',
      data: { guestName, roomName }
    });
  }
  
  // Mid-stay check-in
  if (midStay > now && midStay < checkOutDate) {
    journey.push({
      trigger: 'mid-stay',
      sendAt: midStay,
      subject: `Hope you're enjoying your stay! 💫`,
      template: 'midStay',
      data: { guestName, roomName }
    });
  }
  
  // Check-out day: Thank you & instructions
  if (checkOutDate > now) {
    journey.push({
      trigger: 'check-out-day',
      sendAt: checkOutDate,
      subject: `Thank you for staying with us! Check-out info`,
      template: 'checkOutDay',
      data: { guestName }
    });
  }
  
  // T+2 Days: Review request
  journey.push({
    trigger: 't+2-days',
    sendAt: t2DaysAfter,
    subject: `How was your stay? We'd love your feedback! ⭐`,
    template: 'reviewRequest',
    data: { guestName, roomName }
  });
  
  // T+30 Days: Come back offer
  journey.push({
    trigger: 't+30-days',
    sendAt: t30DaysAfter,
    subject: `We miss you! Exclusive 10% off your next stay 💚`,
    template: 'comeBackOffer',
    data: { guestName, discountCode: `RETURN-${bookingId.slice(0, 6)}` }
  });
  
  console.log(`✅ Guest journey scheduled for ${guestEmail}:`, journey.length, 'emails');
  
  return journey;
}

/**
 * Send immediate pre-arrival email (T-7 days)
 */
export async function sendPreArrivalEmail(config: GuestJourneyConfig) {
  const { guestName, guestEmail, roomName, checkIn } = config;
  
  const subject = `Excited for your stay at Villa Prince! 🎉`;
  
  const html = `
    <div style="font-family: 'Helvetica Neue', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff;">
      <!-- Header -->
      <div style="background: linear-gradient(135deg, #0E2F2B 0%, #1a4a43 100%); padding: 40px 30px; text-align: center;">
        <h1 style="color: #C9A45C; font-size: 32px; margin: 0 0 10px 0; font-weight: 300;">Villa Prince</h1>
        <p style="color: #ffffff; margin: 0; font-size: 14px; letter-spacing: 2px;">HARARE, ZIMBABWE</p>
      </div>
      
      <!-- Content -->
      <div style="padding: 40px 30px;">
        <h2 style="color: #0E2F2B; font-size: 24px; margin: 0 0 20px 0;">Dear ${guestName},</h2>
        
        <p style="color: #333; line-height: 1.8; margin: 0 0 20px 0;">
          We're thrilled to welcome you to Villa Prince in just 7 days! Your <strong>${roomName}</strong> is being prepared with care.
        </p>
        
        <div style="background: #f8f6f3; border-left: 4px solid #C9A45C; padding: 20px; margin: 30px 0;">
          <h3 style="color: #0E2F2B; font-size: 18px; margin: 0 0 15px 0;">📅 Your Reservation</h3>
          <p style="color: #333; margin: 5px 0;"><strong>Check-in:</strong> ${new Date(checkIn).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} at 2:00 PM</p>
          <p style="color: #333; margin: 5px 0;"><strong>Room:</strong> ${roomName}</p>
        </div>
        
        <h3 style="color: #0E2F2B; font-size: 20px; margin: 30px 0 15px 0;">🇿🇼 Preparing for Harare</h3>
        
        <p style="color: #333; line-height: 1.8; margin: 0 0 15px 0;">
          <strong>Weather:</strong> Harare has a pleasant climate year-round. Pack light, comfortable clothing and sunscreen.
        </p>
        
        <p style="color: #333; line-height: 1.8; margin: 0 0 15px 0;">
          <strong>Currency:</strong> US Dollars are widely accepted. We also accept Visa, Mastercard, and Paynow.
        </p>
        
        <p style="color: #333; line-height: 1.8; margin: 0 0 15px 0;">
          <strong>Visa:</strong> Most nationalities can get a visa on arrival ($30-$50 USD). Ensure your passport is valid for 6 months.
        </p>
        
        <p style="color: #333; line-height: 1.8; margin: 0 0 20px 0;">
          <strong>Airport Transfer:</strong> Need a ride from the airport? We offer transfers for $25. Reply to this email to arrange.
        </p>
        
        <h3 style="color: #0E2F2B; font-size: 20px; margin: 30px 0 15px 0;">✨ What to Explore</h3>
        
        <ul style="color: #333; line-height: 1.8; padding-left: 20px;">
          <li><strong>Lion & Cheetah Park</strong> - Get up close with big cats (30 min drive)</li>
          <li><strong>National Gallery</strong> - Stunning Zimbabwean art (20 min)</li>
          <li><strong>Domboshawa Rocks</strong> - Ancient rock art & hiking (45 min)</li>
          <li><strong>Sam Levy's Village</strong> - Shopping & dining (10 min)</li>
        </ul>
        
        <p style="color: #333; line-height: 1.8; margin: 20px 0;">
          Our team can help arrange tours, restaurant reservations, and more!
        </p>
        
        <div style="background: #0E2F2B; color: white; padding: 25px; border-radius: 8px; margin: 30px 0; text-align: center;">
          <p style="margin: 0 0 15px 0; font-size: 16px;">Questions? We're here to help!</p>
          <p style="margin: 5px 0;">📱 WhatsApp: <a href="https://wa.me/263771234567" style="color: #C9A45C; text-decoration: none;">+263 77 123 4567</a></p>
          <p style="margin: 5px 0;">📧 Email: <a href="mailto:info@villaprince.co.zw" style="color: #C9A45C; text-decoration: none;">info@villaprince.co.zw</a></p>
        </div>
        
        <p style="color: #333; line-height: 1.8; margin: 20px 0 0 0;">
          See you soon!<br>
          <strong>The Villa Prince Team</strong>
        </p>
      </div>
      
      <!-- Footer -->
      <div style="background: #f8f6f3; padding: 20px 30px; text-align: center; border-top: 1px solid #e5e5e5;">
        <p style="color: #666; font-size: 12px; margin: 0;">
          Villa Prince • Luxury Bed & Breakfast • Harare, Zimbabwe
        </p>
      </div>
    </div>
  `;
  
  return emailService.sendSimpleEmail(guestEmail, subject, html);
}

/**
 * Send check-in instructions (T-24 hours)
 */
export async function sendCheckInInstructions(config: GuestJourneyConfig) {
  const { guestName, guestEmail, roomName, checkIn } = config;
  
  const subject = `Tomorrow's the day! Check-in details for ${guestName}`;
  
  const html = `
    <div style="font-family: 'Helvetica Neue', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff;">
      <div style="background: linear-gradient(135deg, #0E2F2B 0%, #1a4a43 100%); padding: 40px 30px; text-align: center;">
        <h1 style="color: #C9A45C; font-size: 32px; margin: 0 0 10px 0; font-weight: 300;">Villa Prince</h1>
        <p style="color: #ffffff; margin: 0; font-size: 18px;">Check-in Tomorrow!</p>
      </div>
      
      <div style="padding: 40px 30px;">
        <h2 style="color: #0E2F2B; font-size: 24px; margin: 0 0 20px 0;">Hi ${guestName}! 👋</h2>
        
        <p style="color: #333; line-height: 1.8; margin: 0 0 20px 0;">
          Your stay at Villa Prince begins tomorrow! Here's everything you need to know:
        </p>
        
        <div style="background: #0E2F2B; color: white; padding: 25px; border-radius: 12px; margin: 30px 0;">
          <h3 style="color: #C9A45C; font-size: 20px; margin: 0 0 20px 0;">📍 Arrival Information</h3>
          
          <p style="margin: 10px 0;"><strong>📅 Date:</strong> ${new Date(checkIn).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
          <p style="margin: 10px 0;"><strong>⏰ Check-in:</strong> 2:00 PM onwards</p>
          <p style="margin: 10px 0;"><strong>🛏️ Room:</strong> ${roomName}</p>
          <p style="margin: 10px 0;"><strong>🔑 Gate Code:</strong> #2468 (ring bell if gate doesn't open)</p>
        </div>
        
        <div style="background: #f8f6f3; border-left: 4px solid #C9A45C; padding: 20px; margin: 30px 0;">
          <h3 style="color: #0E2F2B; font-size: 18px; margin: 0 0 15px 0;">🚗 Getting Here</h3>
          <p style="color: #333; margin: 5px 0;"><strong>From Airport:</strong> 25 minutes via Borrowdale Road</p>
          <p style="color: #333; margin: 5px 0;"><strong>Parking:</strong> Free secure parking on-site</p>
          <p style="color: #333; margin: 5px 0;"><strong>Taxi:</strong> Ask for "Villa Prince, Harare"</p>
        </div>
        
        <h3 style="color: #0E2F2B; font-size: 20px; margin: 30px 0 15px 0;">✨ During Your Stay</h3>
        
        <ul style="color: #333; line-height: 1.8; padding-left: 20px;">
          <li><strong>WiFi:</strong> Password provided at check-in</li>
          <li><strong>Breakfast:</strong> 6:30 AM - 10:00 AM daily</li>
          <li><strong>Pool:</strong> Open 6:00 AM - 10:00 PM</li>
          <li><strong>24/7 Front Desk:</strong> Call extension 0 from room phone</li>
        </ul>
        
        <div style="background: #0E2F2B; color: white; padding: 25px; border-radius: 8px; margin: 30px 0; text-align: center;">
          <p style="margin: 0 0 15px 0; font-size: 16px;">Need anything before arrival?</p>
          <p style="margin: 5px 0;">📱 WhatsApp: <a href="https://wa.me/263771234567" style="color: #C9A45C; text-decoration: none;">+263 77 123 4567</a></p>
          <p style="margin: 5px 0;">📞 Call: <a href="tel:+263771234567" style="color: #C9A45C; text-decoration: none;">+263 77 123 4567</a></p>
        </div>
        
        <p style="color: #333; line-height: 1.8; margin: 30px 0 0 0; text-align: center; font-size: 18px;">
          <strong>See you tomorrow! 🎉</strong>
        </p>
      </div>
      
      <div style="background: #f8f6f3; padding: 20px 30px; text-align: center; border-top: 1px solid #e5e5e5;">
        <p style="color: #666; font-size: 12px; margin: 0;">
          Villa Prince • +263 77 123 4567 • info@villaprince.co.zw
        </p>
      </div>
    </div>
  `;
  
  return emailService.sendSimpleEmail(guestEmail, subject, html);
}

/**
 * Send review request (T+2 days after checkout)
 */
export async function sendReviewRequest(config: GuestJourneyConfig) {
  const { guestName, guestEmail, roomName, bookingId } = config;
  
  const subject = `How was your stay? We'd love your feedback! ⭐`;
  
  const reviewUrl = `https://villaprince.co.zw/#/review?booking=${bookingId}`;
  
  const html = `
    <div style="font-family: 'Helvetica Neue', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff;">
      <div style="background: linear-gradient(135deg, #0E2F2B 0%, #1a4a43 100%); padding: 40px 30px; text-align: center;">
        <h1 style="color: #C9A45C; font-size: 32px; margin: 0 0 10px 0; font-weight: 300;">Villa Prince</h1>
        <p style="color: #ffffff; margin: 0; font-size: 14px; letter-spacing: 2px;">Thank You!</p>
      </div>
      
      <div style="padding: 40px 30px; text-align: center;">
        <h2 style="color: #0E2F2B; font-size: 24px; margin: 0 0 20px 0;">Hi ${guestName}! 💚</h2>
        
        <p style="color: #333; line-height: 1.8; margin: 0 0 30px 0; font-size: 16px;">
          We hope you enjoyed your stay in our <strong>${roomName}</strong>!
        </p>
        
        <div style="background: #f8f6f3; padding: 30px; border-radius: 12px; margin: 30px 0;">
          <p style="color: #333; font-size: 18px; margin: 0 0 20px 0;">
            <strong>Would you share your experience?</strong>
          </p>
          
          <p style="color: #666; line-height: 1.6; margin: 0 0 30px 0;">
            Your feedback helps us improve and helps other travelers discover Villa Prince.
          </p>
          
          <a href="${reviewUrl}" style="display: inline-block; background: linear-gradient(135deg, #C9A45C 0%, #B8934D 100%); color: white; padding: 16px 40px; border-radius: 50px; text-decoration: none; font-weight: 600; font-size: 16px; margin: 10px;">
            Leave a Review ⭐
          </a>
          
          <p style="color: #999; font-size: 14px; margin: 20px 0 0 0;">
            Takes less than 2 minutes
          </p>
        </div>
        
        <div style="margin: 40px 0;">
          <p style="color: #333; margin: 0 0 15px 0;">Or review us on:</p>
          <div style="display: flex; justify-content: center; gap: 15px; flex-wrap: wrap;">
            <a href="https://www.google.com/search?q=villa+prince+harare" style="display: inline-block; padding: 10px 20px; background: #4285f4; color: white; text-decoration: none; border-radius: 8px; font-size: 14px;">Google</a>
            <a href="https://www.tripadvisor.com" style="display: inline-block; padding: 10px 20px; background: #00AA6C; color: white; text-decoration: none; border-radius: 8px; font-size: 14px;">TripAdvisor</a>
          </div>
        </div>
        
        <div style="background: #0E2F2B; color: white; padding: 25px; border-radius: 8px; margin: 40px 0;">
          <p style="margin: 0 0 10px 0; font-size: 18px; color: #C9A45C;"><strong>Come Back Soon!</strong></p>
          <p style="margin: 0; line-height: 1.6;">
            We'd love to host you again. Use code <strong style="color: #C9A45C;">RETURN10</strong> for 10% off your next booking.
          </p>
        </div>
      </div>
      
      <div style="background: #f8f6f3; padding: 20px 30px; text-align: center; border-top: 1px solid #e5e5e5;">
        <p style="color: #666; font-size: 12px; margin: 0;">
          Villa Prince • Harare, Zimbabwe • +263 77 123 4567
        </p>
      </div>
    </div>
  `;
  
  return emailService.sendSimpleEmail(guestEmail, subject, html);
}

/**
 * Send "come back" offer (T+30 days)
 */
export async function sendComeBackOffer(config: GuestJourneyConfig) {
  const { guestName, guestEmail, bookingId } = config;
  
  const discountCode = `RETURN-${bookingId.slice(0, 6)}`;
  const subject = `We miss you! Exclusive 10% off your next stay 💚`;
  
  const html = `
    <div style="font-family: 'Helvetica Neue', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff;">
      <div style="background: linear-gradient(135deg, #0E2F2B 0%, #1a4a43 100%); padding: 50px 30px; text-align: center;">
        <h1 style="color: #C9A45C; font-size: 36px; margin: 0 0 15px 0; font-weight: 300;">We Miss You!</h1>
        <p style="color: #ffffff; margin: 0; font-size: 16px; line-height: 1.6;">
          It's been a month since your stay at Villa Prince.<br>Time to plan your next visit?
        </p>
      </div>
      
      <div style="padding: 40px 30px; text-align: center;">
        <h2 style="color: #0E2F2B; font-size: 24px; margin: 0 0 20px 0;">Dear ${guestName},</h2>
        
        <p style="color: #333; line-height: 1.8; margin: 0 0 30px 0; font-size: 16px;">
          We hope you have wonderful memories from your time with us in Harare! 
        </p>
        
        <div style="background: linear-gradient(135deg, #C9A45C 0%, #B8934D 100%); padding: 40px 30px; border-radius: 16px; margin: 30px 0; color: white;">
          <p style="font-size: 14px; margin: 0 0 10px 0; letter-spacing: 2px; text-transform: uppercase; opacity: 0.9;">Exclusive Returning Guest Offer</p>
          <h3 style="font-size: 42px; margin: 0 0 10px 0; font-weight: 700;">10% OFF</h3>
          <p style="font-size: 18px; margin: 0 0 20px 0;">Your Next Stay</p>
          
          <div style="background: rgba(255,255,255,0.2); padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 0 0 5px 0; font-size: 12px; opacity: 0.9;">Your Discount Code:</p>
            <p style="margin: 0; font-size: 24px; font-weight: 700; letter-spacing: 2px;">${discountCode}</p>
          </div>
          
          <p style="font-size: 14px; margin: 20px 0 0 0; opacity: 0.9;">Valid for 60 days • Applies to all room types</p>
        </div>
        
        <a href="https://villaprince.co.zw/#/book" style="display: inline-block; background: #0E2F2B; color: white; padding: 18px 50px; border-radius: 50px; text-decoration: none; font-weight: 600; font-size: 16px; margin: 20px 0;">
          Book Your Return Stay
        </a>
        
        <div style="background: #f8f6f3; padding: 30px; border-radius: 12px; margin: 40px 0; text-align: left;">
          <h3 style="color: #0E2F2B; font-size: 18px; margin: 0 0 15px 0;">✨ What's New at Villa Prince</h3>
          <ul style="color: #333; line-height: 1.8; padding-left: 20px; margin: 0;">
            <li>Renovated pool area with new loungers</li>
            <li>Expanded breakfast menu with local delicacies</li>
            <li>New partnership with top Harare tour operators</li>
            <li>Upgraded WiFi for faster speeds</li>
          </ul>
        </div>
        
        <p style="color: #666; line-height: 1.8; margin: 30px 0; font-size: 14px;">
          Questions? Our team is ready to help you plan your next visit!<br>
          📱 WhatsApp: <a href="https://wa.me/263771234567" style="color: #C9A45C; text-decoration: none;">+263 77 123 4567</a>
        </p>
        
        <p style="color: #333; font-size: 16px; margin: 40px 0 0 0;">
          Looking forward to welcoming you back,<br>
          <strong>The Villa Prince Team</strong>
        </p>
      </div>
      
      <div style="background: #f8f6f3; padding: 20px 30px; text-align: center; border-top: 1px solid #e5e5e5;">
        <p style="color: #666; font-size: 12px; margin: 0 0 10px 0;">
          Villa Prince • Luxury Bed & Breakfast • Harare, Zimbabwe
        </p>
        <p style="color: #999; font-size: 11px; margin: 0;">
          Offer expires in 60 days • Cannot be combined with other discounts
        </p>
      </div>
    </div>
  `;
  
  return emailService.sendSimpleEmail(guestEmail, subject, html);
}
