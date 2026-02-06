import * as React from "react";
import { useState, useEffect } from "react"; // ✅ FIGMA-SAFE: Direct import

// Temporarily disabled motion to fix CSP issue
// import { motion, AnimatePresence } from 'motion/react';
import { Search, Filter, Download, ChevronDown, ChevronUp, Eye, Mail, Phone, MapPin, CreditCard, Calendar, Users, DollarSign, Clock, Check, X, AlertCircle, TrendingUp } from 'lucide-react';
import { projectId, publicAnonKey } from '../../utils/supabase/info';

interface Booking {
  id: string;
  wingId: string;
  roomNumber: number;
  roomName: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  guestCountry: string;
  specialRequests?: string;
  totalAmount: number;
  nights: number;
  paymentStatus: string;
  paymentMethod?: string;
  createdAt: string;
  status: 'pending' | 'confirmed' | 'cancelled';
}

export function BookingsManagement() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filteredBookings, setFilteredBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'confirmed' | 'cancelled'>('all');
  const [expandedBooking, setExpandedBooking] = useState<string | null>(null);
  const [stats, setStats] = useState({
    totalBookings: 0,
    totalRevenue: 0,
    upcomingBookings: 0,
    pendingPayments: 0,
  });

  useEffect(() => {
    loadBookings();
  }, []);

  useEffect(() => {
    filterBookings();
  }, [bookings, searchTerm, statusFilter]);

  const loadBookings = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-f4a8a6e8/villa/admin/bookings`,
        {
          headers: {
            'Authorization': 'Bearer villa-admin-authenticated',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        const bookingsList = data.bookings || [];
        setBookings(bookingsList);
        calculateStats(bookingsList);
      }
    } catch (error) {
      console.error('Error loading bookings:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (bookingsList: Booking[]) => {
    const now = new Date();
    const totalRevenue = bookingsList
      .filter(b => b.paymentStatus === 'completed')
      .reduce((sum, b) => sum + b.totalAmount, 0);
    
    const upcomingBookings = bookingsList
      .filter(b => new Date(b.checkIn) > now && b.status !== 'cancelled')
      .length;
    
    const pendingPayments = bookingsList
      .filter(b => b.paymentStatus === 'pending')
      .length;

    setStats({
      totalBookings: bookingsList.length,
      totalRevenue,
      upcomingBookings,
      pendingPayments,
    });
  };

  const filterBookings = () => {
    let filtered = [...bookings];

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(b => b.status === statusFilter);
    }

    // Search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(b =>
        b.guestName.toLowerCase().includes(term) ||
        b.guestEmail.toLowerCase().includes(term) ||
        b.roomName.toLowerCase().includes(term) ||
        b.id.toLowerCase().includes(term)
      );
    }

    // Sort by check-in date (newest first)
    filtered.sort((a, b) => new Date(b.checkIn).getTime() - new Date(a.checkIn).getTime());

    setFilteredBookings(filtered);
  };

  const exportToCSV = () => {
    const headers = ['Booking ID', 'Guest Name', 'Email', 'Phone', 'Country', 'Room', 'Check-in', 'Check-out', 'Nights', 'Guests', 'Total Amount', 'Payment Status', 'Payment Method', 'Status', 'Created At'];
    
    const rows = filteredBookings.map(b => [
      b.id,
      b.guestName,
      b.guestEmail,
      b.guestPhone,
      b.guestCountry,
      b.roomName,
      b.checkIn,
      b.checkOut,
      b.nights,
      b.guests,
      b.totalAmount,
      b.paymentStatus,
      b.paymentMethod || 'N/A',
      b.status,
      b.createdAt
    ]);

    const csv = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `villa-prince-bookings-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'cancelled':
        return 'bg-red-100 text-red-800 border-red-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getPaymentStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-emerald-100 text-emerald-800';
      case 'pending':
        return 'bg-amber-100 text-amber-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-luxury-lg p-12 border border-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-[#C9A45C] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-[#7A7A7A]">Loading bookings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-[#FAF8F4] to-[#F5F2ED] rounded-xl p-6 border-2 border-[#C9A45C]/30">
          <div className="flex items-center justify-between mb-2">
            <div className="w-12 h-12 bg-gradient-to-br from-[#C9A45C] to-[#B8934D] rounded-xl flex items-center justify-center shadow-md">
              <Calendar className="w-6 h-6 text-white" />
            </div>
            <TrendingUp className="w-5 h-5 text-[#C9A45C]" />
          </div>
          <p className="text-sm text-[#7A7A7A] font-medium mb-1">Total Bookings</p>
          <p className="text-3xl font-cormorant font-bold text-[#0E2F2B]">{stats.totalBookings}</p>
        </div>

        <div className="bg-gradient-to-br from-[#FAF8F4] to-[#F5F2ED] rounded-xl p-6 border-2 border-[#C9A45C]/30">
          <div className="flex items-center justify-between mb-2">
            <div className="w-12 h-12 bg-gradient-to-br from-[#0E2F2B] to-[#1a4a43] rounded-xl flex items-center justify-center shadow-md">
              <DollarSign className="w-6 h-6 text-white" />
            </div>
            <TrendingUp className="w-5 h-5 text-[#C9A45C]" />
          </div>
          <p className="text-sm text-[#7A7A7A] font-medium mb-1">Total Revenue</p>
          <p className="text-3xl font-cormorant font-bold text-[#0E2F2B]">${stats.totalRevenue.toLocaleString()}</p>
        </div>

        <div className="bg-gradient-to-br from-[#FAF8F4] to-[#F5F2ED] rounded-xl p-6 border-2 border-[#C9A45C]/30">
          <div className="flex items-center justify-between mb-2">
            <div className="w-12 h-12 bg-gradient-to-br from-[#C9A45C] to-[#B8934D] rounded-xl flex items-center justify-center shadow-md">
              <Clock className="w-6 h-6 text-white" />
            </div>
            <TrendingUp className="w-5 h-5 text-[#C9A45C]" />
          </div>
          <p className="text-sm text-[#7A7A7A] font-medium mb-1">Upcoming Bookings</p>
          <p className="text-3xl font-cormorant font-bold text-[#0E2F2B]">{stats.upcomingBookings}</p>
        </div>

        <div className="bg-gradient-to-br from-[#FAF8F4] to-[#F5F2ED] rounded-xl p-6 border-2 border-[#C9A45C]/30">
          <div className="flex items-center justify-between mb-2">
            <div className="w-12 h-12 bg-gradient-to-br from-[#0E2F2B] to-[#1a4a43] rounded-xl flex items-center justify-center shadow-md">
              <AlertCircle className="w-6 h-6 text-white" />
            </div>
            <TrendingUp className="w-5 h-5 text-[#C9A45C]" />
          </div>
          <p className="text-sm text-[#7A7A7A] font-medium mb-1">Pending Payments</p>
          <p className="text-3xl font-cormorant font-bold text-[#0E2F2B]">{stats.pendingPayments}</p>
        </div>
      </div>

      {/* Bookings Table */}
      <div className="bg-white rounded-2xl shadow-luxury-lg border border-gray-100 overflow-hidden">
        {/* Header with Search and Filters */}
        <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-[#FAF8F4] to-white">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
            <h2 className="text-2xl font-cormorant font-semibold text-[#2A2A2A] flex items-center gap-2">
              <div className="w-1 h-6 bg-[#C9A45C] rounded-full" />
              All Bookings
            </h2>
            <button
              onClick={exportToCSV}
              className="flex items-center gap-2 px-4 py-2 bg-[#0E2F2B] text-white rounded-xl hover:bg-[#1a4a43] transition-all"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            {/* Search */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search by guest name, email, room, or booking ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border-2 border-gray-200 rounded-xl focus:border-[#C9A45C] focus:ring-2 focus:ring-[#C9A45C]/20 outline-none transition-all"
              />
            </div>

            {/* Status Filter */}
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="pl-10 pr-8 py-2.5 border-2 border-gray-200 rounded-xl focus:border-[#C9A45C] focus:ring-2 focus:ring-[#C9A45C]/20 outline-none transition-all appearance-none bg-white"
              >
                <option value="all">All Status</option>
                <option value="confirmed">Confirmed</option>
                <option value="pending">Pending</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>
        </div>

        {/* Bookings List */}
        <div className="divide-y divide-gray-200">
          {filteredBookings.length === 0 ? (
            <div className="p-12 text-center text-gray-500">
              <Calendar className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p className="text-lg font-medium">No bookings found</p>
              <p className="text-sm">Try adjusting your search or filters</p>
            </div>
          ) : (
            filteredBookings.map((booking, index) => (
              <div
                key={booking.id}
                className="hover:bg-[#FAF8F4] transition-colors"
              >
                <div
                  className="p-6 cursor-pointer"
                  onClick={() => setExpandedBooking(expandedBooking === booking.id ? null : booking.id)}
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h3 className="font-semibold text-[#2A2A2A] text-lg mb-1">{booking.guestName}</h3>
                          <p className="text-sm text-[#7A7A7A] flex items-center gap-2">
                            <Mail className="w-3.5 h-3.5" />
                            {booking.guestEmail}
                          </p>
                        </div>
                        {expandedBooking === booking.id ? (
                          <ChevronUp className="w-5 h-5 text-[#7A7A7A]" />
                        ) : (
                          <ChevronDown className="w-5 h-5 text-[#7A7A7A]" />
                        )}
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                        <div>
                          <p className="text-[#7A7A7A] mb-1">Room</p>
                          <p className="font-medium text-[#2A2A2A]">{booking.roomName}</p>
                        </div>
                        <div>
                          <p className="text-[#7A7A7A] mb-1">Check-in</p>
                          <p className="font-medium text-[#2A2A2A]">{new Date(booking.checkIn).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                        </div>
                        <div>
                          <p className="text-[#7A7A7A] mb-1">Duration</p>
                          <p className="font-medium text-[#2A2A2A]">{booking.nights} night{booking.nights !== 1 ? 's' : ''}</p>
                        </div>
                        <div>
                          <p className="text-[#7A7A7A] mb-1">Total</p>
                          <p className="font-semibold text-[#C9A45C] text-lg">${booking.totalAmount}</p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2 mt-3">
                        <span className={`px-3 py-1 rounded-lg text-xs font-medium border ${getStatusColor(booking.status)}`}>
                          {booking.status.toUpperCase()}
                        </span>
                        <span className={`px-3 py-1 rounded-lg text-xs font-medium ${getPaymentStatusColor(booking.paymentStatus)}`}>
                          {booking.paymentStatus.toUpperCase()}
                        </span>
                        {booking.paymentMethod && (
                          <span className="px-3 py-1 rounded-lg text-xs font-medium bg-gray-100 text-gray-700">
                            {booking.paymentMethod.toUpperCase()}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Expanded Details */}
                  {expandedBooking === booking.id && (
                    <div className="mt-6 pt-6 border-t border-gray-200">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div className="space-y-4">
                          <h4 className="font-semibold text-[#2A2A2A] mb-3 flex items-center gap-2">
                            <Users className="w-4 h-4 text-[#C9A45C]" />
                            Guest Details
                          </h4>
                          <div className="space-y-2 text-sm">
                            <div className="flex items-center gap-2">
                              <Phone className="w-4 h-4 text-[#7A7A7A]" />
                              <span className="text-[#7A7A7A]">Phone:</span>
                              <span className="text-[#2A2A2A] font-medium">{booking.guestPhone}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <MapPin className="w-4 h-4 text-[#7A7A7A]" />
                              <span className="text-[#7A7A7A]">Country:</span>
                              <span className="text-[#2A2A2A] font-medium">{booking.guestCountry}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Users className="w-4 h-4 text-[#7A7A7A]" />
                              <span className="text-[#7A7A7A]">Guests:</span>
                              <span className="text-[#2A2A2A] font-medium">{booking.guests} {booking.guests === 1 ? 'guest' : 'guests'}</span>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-4">
                          <h4 className="font-semibold text-[#2A2A2A] mb-3 flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-[#C9A45C]" />
                            Booking Details
                          </h4>
                          <div className="space-y-2 text-sm">
                            <div className="flex items-center gap-2">
                              <span className="text-[#7A7A7A]">Booking ID:</span>
                              <span className="text-[#2A2A2A] font-mono text-xs">{booking.id}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-[#7A7A7A]">Check-out:</span>
                              <span className="text-[#2A2A2A] font-medium">{new Date(booking.checkOut).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-[#7A7A7A]">Created:</span>
                              <span className="text-[#2A2A2A] font-medium">{new Date(booking.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {booking.specialRequests && (
                        <div className="mt-6 p-4 bg-blue-50 rounded-xl border border-blue-200">
                          <h4 className="font-semibold text-blue-900 mb-2 text-sm">Special Requests</h4>
                          <p className="text-sm text-blue-800">{booking.specialRequests}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}