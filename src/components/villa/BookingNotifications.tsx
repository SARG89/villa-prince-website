import { useState, useEffect } from 'react';
// Removed motion to fix CSP issue
import { Bell, X, Check, MapPin } from 'lucide-react';
import { tenantFetchPublic } from '../../utils/tenantApi'; // ✅ Use tenant-aware fetch

interface Booking {
  guestName: string;
  location: string;
  roomName: string;
  createdAt: string;
}

export function BookingNotifications() {
  const [notifications, setNotifications] = useState<Booking[]>([]);
  const [currentNotification, setCurrentNotification] = useState<Booking | null>(null);
  const [showNotification, setShowNotification] = useState(false);

  useEffect(() => {
    // Fetch recent bookings
    fetchRecentBookings();
  }, []);

  useEffect(() => {
    if (notifications.length > 0 && !currentNotification) {
      showNextNotification();
    }
  }, [notifications]);

  const fetchRecentBookings = async () => {
    try {
      const response = await tenantFetchPublic('/villa/recent-bookings'); // ✅ Use tenantFetchPublic

      if (!response.ok) {
        // Silently skip - this is optional social proof feature
        return;
      }

      const data = await response.json();
      if (data.bookings && Array.isArray(data.bookings)) {
        setNotifications(data.bookings);
      }
    } catch (err) {
      // Silently fail - social proof is optional feature, no need to log errors
    }
  };

  const showNextNotification = () => {
    if (notifications.length === 0) return;

    // Pick a random notification
    const randomIndex = Math.floor(Math.random() * notifications.length);
    const notification = notifications[randomIndex];
    
    setCurrentNotification(notification);
    setShowNotification(true);

    // Hide after 5 seconds
    setTimeout(() => {
      setShowNotification(false);
      setTimeout(() => {
        setCurrentNotification(null);
        // Show next notification after 15-30 seconds
        const delay = 15000 + Math.random() * 15000;
        setTimeout(showNextNotification, delay);
      }, 500);
    }, 5000);
  };

  const getTimeAgo = (createdAt: string) => {
    const now = new Date().getTime();
    const created = new Date(createdAt).getTime();
    const diffMinutes = Math.floor((now - created) / (1000 * 60));

    if (diffMinutes < 60) {
      return `${diffMinutes} minute${diffMinutes !== 1 ? 's' : ''} ago`;
    } else if (diffMinutes < 1440) {
      const hours = Math.floor(diffMinutes / 60);
      return `${hours} hour${hours !== 1 ? 's' : ''} ago`;
    } else {
      const days = Math.floor(diffMinutes / 1440);
      return `${days} day${days !== 1 ? 's' : ''} ago`;
    }
  };

  return (
    <>
      {showNotification && currentNotification && (
        <div
          className={`fixed bottom-6 left-6 z-40 max-w-sm transition-all duration-300 ${
            showNotification ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-12 scale-90'
          }`}
        >
          <div className="bg-white rounded-xl shadow-2xl border border-gray-200 overflow-hidden">
            <div className="p-4">
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#C9A45C] to-[#0E2F2B] flex items-center justify-center text-white font-semibold">
                    {currentNotification.guestName.charAt(0)}
                  </div>
                  <div>
                    <p className="font-semibold text-[#2A2A2A] text-sm">
                      {currentNotification.guestName}
                    </p>
                    <p className="text-xs text-[#7A7A7A] flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {currentNotification.location}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowNotification(false)}
                  className="text-[#7A7A7A] hover:text-[#2A2A2A] transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              
              <p className="text-sm text-[#2A2A2A] mb-1">
                Just booked <span className="font-semibold text-[#C9A45C]">{currentNotification.roomName}</span>
              </p>
              
              <p className="text-xs text-[#7A7A7A]">
                {getTimeAgo(currentNotification.createdAt)}
              </p>
            </div>
            
            {/* Progress bar */}
            <div className="h-1 bg-[#C9A45C] animate-progress" />
          </div>
        </div>
      )}
    </>
  );
}