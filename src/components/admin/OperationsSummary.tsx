import * as React from "react";
import { useState, useEffect } from "react"; // ✅ FIGMA-SAFE: Direct import
import { Calendar, Users, MessageSquare, TrendingUp } from "lucide-react";
import { projectId, publicAnonKey } from "../../utils/supabase/info";

interface Booking {
  bookingId: string;
  checkInDate: string;
  checkOutDate: string;
  guestName: string;
  status: string;
}

export function OperationsSummary() {
  const [stats, setStats] = useState({
    nextCheckIn: null as { date: string; guestName: string } | null,
    occupancyRate: 0,
    messagesPending: 0,
    bookingsThisWeek: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const token = localStorage.getItem("villa-admin-token");
      if (!token) return;

      // Fetch all bookings
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-f4a8a6e8/villa/bookings/all`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) return;

      const data = await response.json();
      const bookings: Booking[] = data.bookings || [];

      // Calculate next check-in
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const upcomingCheckIns = bookings
        .filter((b) => b.status === "confirmed")
        .map((b) => ({
          date: b.checkInDate,
          guestName: b.guestName,
          dateObj: new Date(b.checkInDate),
        }))
        .filter((b) => b.dateObj >= today)
        .sort((a, b) => a.dateObj.getTime() - b.dateObj.getTime());

      const nextCheckIn = upcomingCheckIns[0] || null;

      // Calculate occupancy this week
      const weekStart = new Date(today);
      weekStart.setDate(today.getDate() - today.getDay());
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 7);

      const occupiedDays = bookings.filter((b) => {
        if (b.status !== "confirmed") return false;
        const checkIn = new Date(b.checkInDate);
        const checkOut = new Date(b.checkOutDate);
        return checkIn <= weekEnd && checkOut >= weekStart;
      }).length;

      // Total possible room-days this week (9 rooms × 7 days = 63)
      const totalRoomDays = 63;
      const occupancyRate = Math.round((occupiedDays / totalRoomDays) * 100);

      // Count bookings this week (created this week)
      const bookingsThisWeek = bookings.filter((b) => {
        const createdAt = new Date(b.bookingId.split("-")[0]); // bookingId starts with timestamp
        return createdAt >= weekStart && createdAt <= weekEnd;
      }).length;

      setStats({
        nextCheckIn: nextCheckIn
          ? {
              date: nextCheckIn.date,
              guestName: nextCheckIn.guestName,
            }
          : null,
        occupancyRate,
        messagesPending: 0, // Placeholder for future messaging system
        bookingsThisWeek,
      });
    } catch (err) {
      console.error("Error loading stats:", err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="rounded-2xl border border-black/5 bg-white p-6 animate-pulse"
          >
            <div className="h-4 bg-gray-200 rounded w-20 mb-3" />
            <div className="h-8 bg-gray-200 rounded w-full mb-2" />
            <div className="h-3 bg-gray-200 rounded w-32" />
          </div>
        ))}
      </div>
    );
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    if (date.toDateString() === today.toDateString()) {
      return "Today";
    } else if (date.toDateString() === tomorrow.toDateString()) {
      return "Tomorrow";
    } else {
      return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Next Check-in */}
      <StatCard
        icon={<Calendar className="w-5 h-5" />}
        label="Next Check-in"
        value={
          stats.nextCheckIn
            ? formatDate(stats.nextCheckIn.date)
            : "None scheduled"
        }
        subtext={stats.nextCheckIn?.guestName || "No upcoming arrivals"}
        color="emerald"
      />

      {/* Occupancy This Week */}
      <StatCard
        icon={<TrendingUp className="w-5 h-5" />}
        label="Occupancy This Week"
        value={`${stats.occupancyRate}%`}
        subtext={
          stats.occupancyRate >= 80
            ? "High occupancy"
            : stats.occupancyRate >= 50
            ? "Moderate occupancy"
            : "Low occupancy"
        }
        color="blue"
      />

      {/* Bookings This Week */}
      <StatCard
        icon={<Users className="w-5 h-5" />}
        label="Bookings This Week"
        value={stats.bookingsThisWeek.toString()}
        subtext={
          stats.bookingsThisWeek > 0
            ? `${stats.bookingsThisWeek} new reservation${stats.bookingsThisWeek > 1 ? "s" : ""}`
            : "No new bookings"
        }
        color="gold"
      />

      {/* Messages Pending */}
      <StatCard
        icon={<MessageSquare className="w-5 h-5" />}
        label="Messages Pending"
        value={stats.messagesPending.toString()}
        subtext={
          stats.messagesPending > 0 ? "Requires attention" : "All clear"
        }
        color="purple"
      />
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  subtext,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  subtext: string;
  color: "emerald" | "blue" | "gold" | "purple";
}) {
  const colorClasses = {
    emerald: {
      bg: "bg-emerald-100",
      text: "text-emerald-700",
      border: "border-emerald-200",
    },
    blue: {
      bg: "bg-blue-100",
      text: "text-blue-700",
      border: "border-blue-200",
    },
    gold: {
      bg: "bg-[#C9A45C]/15",
      text: "text-[#8b6b2f]",
      border: "border-[#C9A45C]/30",
    },
    purple: {
      bg: "bg-purple-100",
      text: "text-purple-700",
      border: "border-purple-200",
    },
  };

  const colors = colorClasses[color];

  return (
    <div className="rounded-2xl border border-black/5 bg-white p-6 shadow-[0_10px_30px_rgba(16,24,40,0.06)] hover:shadow-[0_14px_40px_rgba(16,24,40,0.1)] transition-shadow">
      <div className="flex items-center gap-3 mb-3">
        <div
          className={`h-10 w-10 rounded-xl ${colors.bg} ${colors.text} border ${colors.border} flex items-center justify-center`}
        >
          {icon}
        </div>
        <div className="text-[11px] tracking-[0.14em] uppercase text-[#102a26]/60">
          {label}
        </div>
      </div>

      <div className="text-[32px] font-semibold text-[#102a26] leading-none mb-2">
        {value}
      </div>

      <div className="text-sm text-[#102a26]/60">{subtext}</div>
    </div>
  );
}