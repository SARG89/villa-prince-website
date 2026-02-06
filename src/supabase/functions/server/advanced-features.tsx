/**
 * Advanced Features: AI Chatbot, Analytics, Abandonment Recovery
 */

import { Hono } from 'npm:hono';
import { createClient } from 'npm:@supabase/supabase-js@2';
import * as kvStore from './kv_store.tsx';
import * as emailService from './email-service.tsx';
import * as chatbot from './chatbot.tsx';
import * as guestJourney from './guest-journey.tsx';

export function registerAdvancedFeatures(app: Hono) {
  
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );

  /**
   * AI Chatbot endpoint
   * POST /make-server-f4a8a6e8/villa/chatbot
   */
  app.post('/make-server-f4a8a6e8/villa/chatbot', async (c) => {
    try {
      const body = await c.req.json();
      const { message, history } = body;

      if (!message || typeof message !== 'string') {
        return c.json({ error: 'Message required' }, 400);
      }

      const response = await chatbot.generateChatbotResponse(message, history || []);

      return c.json({
        response,
        timestamp: new Date().toISOString()
      });
    } catch (error: any) {
      console.error('Chatbot error:', error);
      return c.json({ error: 'Failed to process message' }, 500);
    }
  });

  /**
   * Analytics Dashboard endpoint
   * GET /make-server-f4a8a6e8/villa/admin/analytics
   */
  app.get('/make-server-f4a8a6e8/villa/admin/analytics', async (c) => {
    try {
      const tenantId = String(c.get('tenantId') || 'villa-prince');
      
      // Verify admin session
      const authHeader = c.req.header('Authorization');
      const token = authHeader?.replace('Bearer ', '');
      
      if (!token) {
        return c.json({ error: 'Unauthorized' }, 401);
      }

      const adminSessionKey = `t:${tenantId}:villa:admin-session:${token}`;
      const adminSession = await kvStore.get(adminSessionKey);
      
      if (!adminSession) {
        return c.json({ error: 'Unauthorized' }, 401);
      }

      const period = c.req.query('period') || '30d';
      const days = period === '7d' ? 7 : period === '90d' ? 90 : 30;
      
      // Calculate date range
      const endDate = new Date();
      const startDate = new Date(endDate.getTime() - days * 24 * 60 * 60 * 1000);
      const prevStartDate = new Date(startDate.getTime() - days * 24 * 60 * 60 * 1000);
      
      // Fetch all bookings
      const allBookingsPrefix = `t:${tenantId}:villa:booking:`;
      const { data: allBookingsData } = await supabase
        .from('kv_store_f4a8a6e8')
        .select('key, value')
        .like('key', `${allBookingsPrefix}%`);

      const allBookings = (allBookingsData || [])
        .map((item: any) => item.value)
        .filter((b: any) => b && b.bookingId);

      // Filter bookings for current period
      const currentBookings = allBookings.filter((b: any) => {
        const bookingDate = new Date(b.createdAt || b.checkIn);
        return bookingDate >= startDate && bookingDate <= endDate;
      });

      // Filter bookings for previous period (for trends)
      const previousBookings = allBookings.filter((b: any) => {
        const bookingDate = new Date(b.createdAt || b.checkIn);
        return bookingDate >= prevStartDate && bookingDate < startDate;
      });

      // Calculate metrics
      const totalBookings = currentBookings.length;
      const prevTotalBookings = previousBookings.length;
      
      const totalRevenue = currentBookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
      const prevTotalRevenue = previousBookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
      
      const totalNights = currentBookings.reduce((sum, b) => {
        const checkIn = new Date(b.checkIn);
        const checkOut = new Date(b.checkOut);
        const nights = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (24 * 60 * 60 * 1000));
        return sum + nights;
      }, 0);
      
      const avgStayLength = totalBookings > 0 ? totalNights / totalBookings : 0;
      
      // ADR (Average Daily Rate)
      const adr = totalNights > 0 ? totalRevenue / totalNights : 0;
      const prevTotalNights = previousBookings.reduce((sum, b) => {
        const checkIn = new Date(b.checkIn);
        const checkOut = new Date(b.checkOut);
        const nights = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (24 * 60 * 60 * 1000));
        return sum + nights;
      }, 0);
      const prevAdr = prevTotalNights > 0 ? prevTotalRevenue / prevTotalNights : 0;
      
      // Occupancy Rate (13 total rooms: 5 + 4 + 3 + 1)
      const totalRooms = 13;
      const totalAvailableRoomNights = totalRooms * days;
      const occupiedRoomNights = totalNights;
      const occupancyRate = (occupiedRoomNights / totalAvailableRoomNights) * 100;
      
      const prevOccupiedRoomNights = prevTotalNights;
      const prevOccupancyRate = (prevOccupiedRoomNights / totalAvailableRoomNights) * 100;
      
      // RevPAR (Revenue Per Available Room)
      const revPAR = totalRevenue / totalAvailableRoomNights;
      const prevRevPAR = prevTotalRevenue / totalAvailableRoomNights;
      
      // Calculate trends
      const occupancyTrend = prevOccupancyRate > 0 
        ? ((occupancyRate - prevOccupancyRate) / prevOccupancyRate) * 100 
        : 0;
      const adrTrend = prevAdr > 0 ? ((adr - prevAdr) / prevAdr) * 100 : 0;
      const revPARTrend = prevRevPAR > 0 ? ((revPAR - prevRevPAR) / prevRevPAR) * 100 : 0;
      const revenueTrend = prevTotalRevenue > 0 ? ((totalRevenue - prevTotalRevenue) / prevTotalRevenue) * 100 : 0;
      const bookingsTrend = prevTotalBookings > 0 ? ((totalBookings - prevTotalBookings) / prevTotalBookings) * 100 : 0;
      
      // Direct bookings (bookings without channelSource)
      const directBookings = currentBookings.filter(b => !b.channelSource || b.channelSource === 'direct');
      const directBookingsPercent = totalBookings > 0 ? (directBookings.length / totalBookings) * 100 : 100;
      
      // Top performing room
      const roomCounts: Record<string, number> = {};
      currentBookings.forEach(b => {
        const room = b.roomName || 'Unknown';
        roomCounts[room] = (roomCounts[room] || 0) + 1;
      });
      
      const topRoomEntry = Object.entries(roomCounts).sort((a, b) => b[1] - a[1])[0];
      const topRoom = topRoomEntry ? topRoomEntry[0] : 'No bookings';
      const topRoomBookings = topRoomEntry ? topRoomEntry[1] : 0;

      const analytics = {
        occupancyRate,
        occupancyTrend,
        adr,
        adrTrend,
        revPAR,
        revPARTrend,
        totalRevenue,
        revenueTrend,
        totalBookings,
        bookingsTrend,
        avgStayLength,
        directBookingsPercent,
        topRoom,
        topRoomBookings,
      };

      return c.json({ analytics });
    } catch (error: any) {
      console.error('Analytics error:', error);
      return c.json({ error: 'Failed to load analytics' }, 500);
    }
  });

  /**
   * Track abandoned bookings
   * POST /make-server-f4a8a6e8/villa/track-abandonment
   */
  app.post('/make-server-f4a8a6e8/villa/track-abandonment', async (c) => {
    try {
      const tenantId = String(c.get('tenantId') || 'villa-prince');
      const body = await c.req.json();
      const { step, email, roomName, checkIn, checkOut, guests } = body;

      if (!step || !email) {
        return c.json({ error: 'Step and email required' }, 400);
      }

      const abandonmentId = `abandon-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const abandonmentData = {
        id: abandonmentId,
        step, // 'search', 'room-select', 'checkout', 'payment'
        email,
        roomName,
        checkIn,
        checkOut,
        guests,
        timestamp: new Date().toISOString(),
        recovered: false,
      };

      const key = `t:${tenantId}:villa:abandonment:${abandonmentId}`;
      const emailKey = `t:${tenantId}:villa:abandonment:email:${email}:${abandonmentId}`;
      
      await kvStore.set(key, abandonmentData);
      await kvStore.set(emailKey, { abandonmentId });

      console.log(`📊 Abandonment tracked: ${step} - ${email}`);

      // Send recovery email after 2 hours for checkout/payment abandonment
      if (step === 'checkout' || step === 'payment') {
        setTimeout(async () => {
          await sendAbandonmentRecoveryEmail(email, roomName, checkIn, checkOut);
        }, 2 * 60 * 60 * 1000);
      }

      return c.json({ success: true, abandonmentId });
    } catch (error: any) {
      console.error('Abandonment tracking error:', error);
      return c.json({ error: 'Failed to track abandonment' }, 500);
    }
  });

  /**
   * Send abandonment recovery email
   */
  async function sendAbandonmentRecoveryEmail(email: string, roomName: string, checkIn: string, checkOut: string) {
    const subject = `You left something behind... 10% off at Villa Prince! 🎁`;
    
    const html = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #0E2F2B 0%, #1a4a43 100%); padding: 40px 30px; text-align: center;">
          <h1 style="color: #C9A45C; font-size: 32px; margin: 0;">Villa Prince</h1>
          <p style="color: #ffffff; margin: 10px 0 0 0;">You Almost Had It!</p>
        </div>
        
        <div style="padding: 40px 30px;">
          <p style="color: #333; font-size: 16px; line-height: 1.6;">
            We noticed you were booking a <strong>${roomName}</strong> for ${new Date(checkIn).toLocaleDateString()} - ${new Date(checkOut).toLocaleDateString()}, but didn't complete your reservation.
          </p>
          
          <div style="background: linear-gradient(135deg, #C9A45C 0%, #B8934D 100%); padding: 30px; border-radius: 12px; margin: 30px 0; text-align: center; color: white;">
            <h2 style="margin: 0 0 10px 0; font-size: 28px;">Get 10% OFF!</h2>
            <p style="margin: 0; font-size: 16px;">Complete your booking today</p>
            <p style="margin: 20px 0; font-size: 24px; font-weight: 700; letter-spacing: 2px;">COMEBACK10</p>
          </div>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="https://villaprince.co.zw/#/book" style="display: inline-block; background: #0E2F2B; color: white; padding: 16px 40px; border-radius: 50px; text-decoration: none; font-weight: 600;">
              Complete My Booking
            </a>
          </div>
          
          <p style="color: #666; font-size: 14px; text-align: center; margin-top: 30px;">
            Need help? Contact us at <a href="tel:+263771234567" style="color: #C9A45C;">+263 77 123 4567</a>
          </p>
        </div>
      </div>
    `;
    
    try {
      await emailService.sendSimpleEmail(email, subject, html);
      console.log(`✅ Recovery email sent to ${email}`);
    } catch (error) {
      console.error('Failed to send recovery email:', error);
    }
  }
}
