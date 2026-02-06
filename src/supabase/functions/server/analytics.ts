/**
 * E1.3: ADVANCED ANALYTICS ENGINE
 * 
 * Enterprise-grade analytics system with:
 * - Revenue metrics (ADR, RevPAR, occupancy)
 * - Booking trends & forecasting
 * - Guest demographics & segmentation
 * - Channel performance analysis
 * - Time-series aggregation
 */

import * as kv from './kv_store.tsx';

// ================================
// TYPE DEFINITIONS
// ================================

export interface Booking {
  id: string;
  tenantId: string;
  guestName: string;
  guestEmail: string;
  guestPhone?: string;
  guestCountry?: string;
  wingId: string;
  wingName: string;
  roomNumber: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  totalPrice: number;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  paymentStatus?: 'pending' | 'paid' | 'refunded';
  channel?: 'direct' | 'booking.com' | 'airbnb' | 'whatsapp' | 'phone';
  createdAt: string;
  confirmedAt?: string;
  cancelledAt?: string;
  metadata?: Record<string, any>;
}

export interface RevenueMetrics {
  totalRevenue: number;
  confirmedRevenue: number;
  pendingRevenue: number;
  refundedRevenue: number;
  averageDailyRate: number; // ADR
  revenuePerAvailableRoom: number; // RevPAR
  occupancyRate: number;
  averageBookingValue: number;
  totalBookings: number;
  confirmedBookings: number;
  cancelledBookings: number;
  cancellationRate: number;
  averageStayLength: number;
  totalRoomNights: number;
  availableRoomNights: number;
}

export interface TrendData {
  date: string;
  revenue: number;
  bookings: number;
  occupancy: number;
  adr: number;
}

export interface ChannelPerformance {
  channel: string;
  bookings: number;
  revenue: number;
  averageValue: number;
  cancellationRate: number;
  percentage: number;
}

export interface GuestDemographics {
  country: string;
  count: number;
  revenue: number;
  percentage: number;
}

export interface TimeRange {
  startDate: string;
  endDate: string;
}

export interface AnalyticsReport {
  timeRange: TimeRange;
  metrics: RevenueMetrics;
  trends: TrendData[];
  channelPerformance: ChannelPerformance[];
  guestDemographics: GuestDemographics[];
  topPerformingRooms: Array<{
    wingId: string;
    wingName: string;
    bookings: number;
    revenue: number;
    occupancyRate: number;
  }>;
  forecast: {
    nextMonth: {
      predictedRevenue: number;
      predictedBookings: number;
      predictedOccupancy: number;
    };
  };
}

// ================================
// BOOKING RETRIEVAL
// ================================

export async function getAllBookings(tenantId: string): Promise<Booking[]> {
  const prefix = `booking:${tenantId}:`;
  const records = await kv.getByPrefix(prefix);
  
  const bookings = records
    .filter(record => record && typeof record === 'object' && 'id' in record)
    .map(record => record as Booking)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  
  return bookings;
}

export async function getBookingsInRange(
  tenantId: string,
  startDate: string,
  endDate: string
): Promise<Booking[]> {
  const allBookings = await getAllBookings(tenantId);
  
  const start = new Date(startDate);
  const end = new Date(endDate);
  
  return allBookings.filter(booking => {
    const checkIn = new Date(booking.checkIn);
    const checkOut = new Date(booking.checkOut);
    
    // Booking overlaps with the date range
    return checkIn <= end && checkOut >= start;
  });
}

// ================================
// REVENUE CALCULATIONS
// ================================

export function calculateRevenueMetrics(
  bookings: Booking[],
  totalRooms: number,
  timeRange: TimeRange
): RevenueMetrics {
  const confirmedBookings = bookings.filter(b => b.status === 'confirmed' || b.status === 'completed');
  const cancelledBookings = bookings.filter(b => b.status === 'cancelled');
  
  // Revenue calculations
  const totalRevenue = bookings.reduce((sum, b) => sum + (b.totalPrice || 0), 0);
  const confirmedRevenue = confirmedBookings.reduce((sum, b) => sum + (b.totalPrice || 0), 0);
  const pendingRevenue = bookings
    .filter(b => b.status === 'pending')
    .reduce((sum, b) => sum + (b.totalPrice || 0), 0);
  const refundedRevenue = bookings
    .filter(b => b.paymentStatus === 'refunded')
    .reduce((sum, b) => sum + (b.totalPrice || 0), 0);
  
  // Booking counts
  const totalBookings = bookings.length;
  const confirmedCount = confirmedBookings.length;
  const cancelledCount = cancelledBookings.length;
  const cancellationRate = totalBookings > 0 ? (cancelledCount / totalBookings) * 100 : 0;
  
  // Room night calculations
  const totalRoomNights = confirmedBookings.reduce((sum, b) => sum + b.nights, 0);
  const averageStayLength = confirmedCount > 0 ? totalRoomNights / confirmedCount : 0;
  
  // Calculate available room nights in the date range
  const start = new Date(timeRange.startDate);
  const end = new Date(timeRange.endDate);
  const daysInRange = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  const availableRoomNights = totalRooms * daysInRange;
  
  // Key metrics
  const occupancyRate = availableRoomNights > 0 ? (totalRoomNights / availableRoomNights) * 100 : 0;
  const averageDailyRate = totalRoomNights > 0 ? confirmedRevenue / totalRoomNights : 0; // ADR
  const revenuePerAvailableRoom = availableRoomNights > 0 ? confirmedRevenue / availableRoomNights : 0; // RevPAR
  const averageBookingValue = confirmedCount > 0 ? confirmedRevenue / confirmedCount : 0;
  
  return {
    totalRevenue,
    confirmedRevenue,
    pendingRevenue,
    refundedRevenue,
    averageDailyRate,
    revenuePerAvailableRoom,
    occupancyRate,
    averageBookingValue,
    totalBookings,
    confirmedBookings: confirmedCount,
    cancelledBookings: cancelledCount,
    cancellationRate,
    averageStayLength,
    totalRoomNights,
    availableRoomNights
  };
}

// ================================
// TREND ANALYSIS
// ================================

export function calculateTrends(
  bookings: Booking[],
  totalRooms: number,
  timeRange: TimeRange,
  granularity: 'day' | 'week' | 'month' = 'day'
): TrendData[] {
  const start = new Date(timeRange.startDate);
  const end = new Date(timeRange.endDate);
  
  // Group bookings by date
  const dailyData = new Map<string, { bookings: Booking[]; revenue: number; roomNights: number }>();
  
  // Initialize all dates in range
  const current = new Date(start);
  while (current <= end) {
    const dateKey = current.toISOString().split('T')[0];
    dailyData.set(dateKey, { bookings: [], revenue: 0, roomNights: 0 });
    current.setDate(current.getDate() + 1);
  }
  
  // Populate with booking data
  bookings.forEach(booking => {
    if (booking.status !== 'confirmed' && booking.status !== 'completed') return;
    
    const checkIn = new Date(booking.checkIn);
    const checkOut = new Date(booking.checkOut);
    
    // Add revenue and room nights for each night of the stay
    const stayDate = new Date(checkIn);
    while (stayDate < checkOut) {
      const dateKey = stayDate.toISOString().split('T')[0];
      const dayData = dailyData.get(dateKey);
      
      if (dayData) {
        dayData.bookings.push(booking);
        dayData.revenue += booking.totalPrice / booking.nights; // Pro-rate revenue per night
        dayData.roomNights += 1;
      }
      
      stayDate.setDate(stayDate.getDate() + 1);
    }
  });
  
  // Convert to trend data
  const trends: TrendData[] = [];
  
  dailyData.forEach((data, date) => {
    const occupancy = totalRooms > 0 ? (data.roomNights / totalRooms) * 100 : 0;
    const adr = data.roomNights > 0 ? data.revenue / data.roomNights : 0;
    
    trends.push({
      date,
      revenue: Math.round(data.revenue * 100) / 100,
      bookings: data.bookings.length,
      occupancy: Math.round(occupancy * 100) / 100,
      adr: Math.round(adr * 100) / 100
    });
  });
  
  // Sort by date
  trends.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  
  // Apply granularity aggregation if needed
  if (granularity === 'week' || granularity === 'month') {
    return aggregateTrends(trends, granularity);
  }
  
  return trends;
}

function aggregateTrends(dailyTrends: TrendData[], granularity: 'week' | 'month'): TrendData[] {
  if (dailyTrends.length === 0) return [];
  
  const aggregated: TrendData[] = [];
  let currentGroup: TrendData[] = [];
  let currentPeriodStart = new Date(dailyTrends[0].date);
  
  dailyTrends.forEach((trend, index) => {
    const trendDate = new Date(trend.date);
    const shouldAggregate = granularity === 'week' 
      ? Math.floor((trendDate.getTime() - currentPeriodStart.getTime()) / (7 * 24 * 60 * 60 * 1000)) >= 1
      : trendDate.getMonth() !== currentPeriodStart.getMonth() || trendDate.getFullYear() !== currentPeriodStart.getFullYear();
    
    if (shouldAggregate && currentGroup.length > 0) {
      // Aggregate current group
      const totalRevenue = currentGroup.reduce((sum, t) => sum + t.revenue, 0);
      const totalBookings = currentGroup.reduce((sum, t) => sum + t.bookings, 0);
      const avgOccupancy = currentGroup.reduce((sum, t) => sum + t.occupancy, 0) / currentGroup.length;
      const avgAdr = currentGroup.reduce((sum, t) => sum + t.adr, 0) / currentGroup.length;
      
      aggregated.push({
        date: currentGroup[0].date,
        revenue: Math.round(totalRevenue * 100) / 100,
        bookings: totalBookings,
        occupancy: Math.round(avgOccupancy * 100) / 100,
        adr: Math.round(avgAdr * 100) / 100
      });
      
      currentGroup = [trend];
      currentPeriodStart = trendDate;
    } else {
      currentGroup.push(trend);
    }
    
    // Handle last group
    if (index === dailyTrends.length - 1 && currentGroup.length > 0) {
      const totalRevenue = currentGroup.reduce((sum, t) => sum + t.revenue, 0);
      const totalBookings = currentGroup.reduce((sum, t) => sum + t.bookings, 0);
      const avgOccupancy = currentGroup.reduce((sum, t) => sum + t.occupancy, 0) / currentGroup.length;
      const avgAdr = currentGroup.reduce((sum, t) => sum + t.adr, 0) / currentGroup.length;
      
      aggregated.push({
        date: currentGroup[0].date,
        revenue: Math.round(totalRevenue * 100) / 100,
        bookings: totalBookings,
        occupancy: Math.round(avgOccupancy * 100) / 100,
        adr: Math.round(avgAdr * 100) / 100
      });
    }
  });
  
  return aggregated;
}

// ================================
// CHANNEL PERFORMANCE
// ================================

export function analyzeChannelPerformance(bookings: Booking[]): ChannelPerformance[] {
  const channelData = new Map<string, { bookings: Booking[]; revenue: number; cancelled: number }>();
  
  bookings.forEach(booking => {
    const channel = booking.channel || 'direct';
    
    if (!channelData.has(channel)) {
      channelData.set(channel, { bookings: [], revenue: 0, cancelled: 0 });
    }
    
    const data = channelData.get(channel)!;
    data.bookings.push(booking);
    
    if (booking.status === 'confirmed' || booking.status === 'completed') {
      data.revenue += booking.totalPrice || 0;
    }
    
    if (booking.status === 'cancelled') {
      data.cancelled += 1;
    }
  });
  
  const totalBookings = bookings.length;
  const performance: ChannelPerformance[] = [];
  
  channelData.forEach((data, channel) => {
    const bookingCount = data.bookings.length;
    const cancellationRate = bookingCount > 0 ? (data.cancelled / bookingCount) * 100 : 0;
    const averageValue = bookingCount > 0 ? data.revenue / bookingCount : 0;
    const percentage = totalBookings > 0 ? (bookingCount / totalBookings) * 100 : 0;
    
    performance.push({
      channel,
      bookings: bookingCount,
      revenue: Math.round(data.revenue * 100) / 100,
      averageValue: Math.round(averageValue * 100) / 100,
      cancellationRate: Math.round(cancellationRate * 100) / 100,
      percentage: Math.round(percentage * 100) / 100
    });
  });
  
  // Sort by revenue descending
  performance.sort((a, b) => b.revenue - a.revenue);
  
  return performance;
}

// ================================
// GUEST DEMOGRAPHICS
// ================================

export function analyzeGuestDemographics(bookings: Booking[]): GuestDemographics[] {
  const countryData = new Map<string, { count: number; revenue: number }>();
  
  bookings.forEach(booking => {
    if (booking.status !== 'confirmed' && booking.status !== 'completed') return;
    
    const country = booking.guestCountry || 'Unknown';
    
    if (!countryData.has(country)) {
      countryData.set(country, { count: 0, revenue: 0 });
    }
    
    const data = countryData.get(country)!;
    data.count += 1;
    data.revenue += booking.totalPrice || 0;
  });
  
  const totalBookings = bookings.filter(b => b.status === 'confirmed' || b.status === 'completed').length;
  const demographics: GuestDemographics[] = [];
  
  countryData.forEach((data, country) => {
    const percentage = totalBookings > 0 ? (data.count / totalBookings) * 100 : 0;
    
    demographics.push({
      country,
      count: data.count,
      revenue: Math.round(data.revenue * 100) / 100,
      percentage: Math.round(percentage * 100) / 100
    });
  });
  
  // Sort by revenue descending
  demographics.sort((a, b) => b.revenue - a.revenue);
  
  return demographics.slice(0, 10); // Top 10 countries
}

// ================================
// ROOM PERFORMANCE
// ================================

export function analyzeRoomPerformance(
  bookings: Booking[],
  totalRooms: number,
  timeRange: TimeRange
) {
  const roomData = new Map<string, { wingId: string; wingName: string; bookings: Booking[]; revenue: number; roomNights: number }>();
  
  bookings.forEach(booking => {
    if (booking.status !== 'confirmed' && booking.status !== 'completed') return;
    
    const key = booking.wingId;
    
    if (!roomData.has(key)) {
      roomData.set(key, {
        wingId: booking.wingId,
        wingName: booking.wingName,
        bookings: [],
        revenue: 0,
        roomNights: 0
      });
    }
    
    const data = roomData.get(key)!;
    data.bookings.push(booking);
    data.revenue += booking.totalPrice || 0;
    data.roomNights += booking.nights;
  });
  
  const start = new Date(timeRange.startDate);
  const end = new Date(timeRange.endDate);
  const daysInRange = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  const availableNightsPerRoom = daysInRange;
  
  const performance = Array.from(roomData.values()).map(data => {
    const occupancyRate = availableNightsPerRoom > 0 ? (data.roomNights / availableNightsPerRoom) * 100 : 0;
    
    return {
      wingId: data.wingId,
      wingName: data.wingName,
      bookings: data.bookings.length,
      revenue: Math.round(data.revenue * 100) / 100,
      occupancyRate: Math.round(occupancyRate * 100) / 100
    };
  });
  
  // Sort by revenue descending
  performance.sort((a, b) => b.revenue - a.revenue);
  
  return performance;
}

// ================================
// FORECASTING
// ================================

export function forecastNextMonth(historicalTrends: TrendData[], currentMetrics: RevenueMetrics) {
  if (historicalTrends.length === 0) {
    return {
      predictedRevenue: 0,
      predictedBookings: 0,
      predictedOccupancy: 0
    };
  }
  
  // Simple moving average forecast
  const recentTrends = historicalTrends.slice(-30); // Last 30 days
  
  const avgDailyRevenue = recentTrends.reduce((sum, t) => sum + t.revenue, 0) / recentTrends.length;
  const avgDailyBookings = recentTrends.reduce((sum, t) => sum + t.bookings, 0) / recentTrends.length;
  const avgOccupancy = recentTrends.reduce((sum, t) => sum + t.occupancy, 0) / recentTrends.length;
  
  // Project for 30 days
  const predictedRevenue = avgDailyRevenue * 30;
  const predictedBookings = Math.round(avgDailyBookings * 30);
  const predictedOccupancy = avgOccupancy;
  
  return {
    predictedRevenue: Math.round(predictedRevenue * 100) / 100,
    predictedBookings,
    predictedOccupancy: Math.round(predictedOccupancy * 100) / 100
  };
}

// ================================
// GENERATE FULL REPORT
// ================================

export async function generateAnalyticsReport(
  tenantId: string,
  timeRange: TimeRange,
  totalRooms: number = 20 // Default total rooms across all wings
): Promise<AnalyticsReport> {
  // Fetch bookings in range
  const bookings = await getBookingsInRange(tenantId, timeRange.startDate, timeRange.endDate);
  
  // Calculate all metrics
  const metrics = calculateRevenueMetrics(bookings, totalRooms, timeRange);
  const trends = calculateTrends(bookings, totalRooms, timeRange, 'day');
  const channelPerformance = analyzeChannelPerformance(bookings);
  const guestDemographics = analyzeGuestDemographics(bookings);
  const topPerformingRooms = analyzeRoomPerformance(bookings, totalRooms, timeRange);
  const forecast = forecastNextMonth(trends, metrics);
  
  return {
    timeRange,
    metrics,
    trends,
    channelPerformance,
    guestDemographics,
    topPerformingRooms,
    forecast: {
      nextMonth: forecast
    }
  };
}

// ================================
// EXPORT UTILITIES
// ================================

export function formatReportAsCSV(report: AnalyticsReport): string {
  let csv = '';
  
  // Header
  csv += `Villa Prince Analytics Report\n`;
  csv += `Period: ${report.timeRange.startDate} to ${report.timeRange.endDate}\n`;
  csv += `Generated: ${new Date().toISOString()}\n\n`;
  
  // Key Metrics
  csv += `KEY METRICS\n`;
  csv += `Metric,Value\n`;
  csv += `Total Revenue,$${report.metrics.totalRevenue.toFixed(2)}\n`;
  csv += `Confirmed Revenue,$${report.metrics.confirmedRevenue.toFixed(2)}\n`;
  csv += `Average Daily Rate (ADR),$${report.metrics.averageDailyRate.toFixed(2)}\n`;
  csv += `Revenue Per Available Room (RevPAR),$${report.metrics.revenuePerAvailableRoom.toFixed(2)}\n`;
  csv += `Occupancy Rate,${report.metrics.occupancyRate.toFixed(2)}%\n`;
  csv += `Total Bookings,${report.metrics.totalBookings}\n`;
  csv += `Confirmed Bookings,${report.metrics.confirmedBookings}\n`;
  csv += `Cancellation Rate,${report.metrics.cancellationRate.toFixed(2)}%\n`;
  csv += `Average Stay Length,${report.metrics.averageStayLength.toFixed(1)} nights\n\n`;
  
  // Channel Performance
  csv += `CHANNEL PERFORMANCE\n`;
  csv += `Channel,Bookings,Revenue,Average Value,Cancellation Rate\n`;
  report.channelPerformance.forEach(channel => {
    csv += `${channel.channel},${channel.bookings},$${channel.revenue.toFixed(2)},$${channel.averageValue.toFixed(2)},${channel.cancellationRate.toFixed(2)}%\n`;
  });
  csv += `\n`;
  
  // Guest Demographics
  csv += `GUEST DEMOGRAPHICS (Top 10)\n`;
  csv += `Country,Bookings,Revenue,Percentage\n`;
  report.guestDemographics.forEach(demo => {
    csv += `${demo.country},${demo.count},$${demo.revenue.toFixed(2)},${demo.percentage.toFixed(2)}%\n`;
  });
  csv += `\n`;
  
  // Daily Trends
  csv += `DAILY TRENDS\n`;
  csv += `Date,Revenue,Bookings,Occupancy %,ADR\n`;
  report.trends.forEach(trend => {
    csv += `${trend.date},$${trend.revenue.toFixed(2)},${trend.bookings},${trend.occupancy.toFixed(2)}%,$${trend.adr.toFixed(2)}\n`;
  });
  
  return csv;
}

export function formatReportAsJSON(report: AnalyticsReport): string {
  return JSON.stringify(report, null, 2);
}
