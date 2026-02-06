// /components/admin/AdminAnalytics.tsx
import React, { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { tenantFetchJson } from "../../utils/tenantApi";

type Booking = {
  id: string;
  roomId: string;
  status?: string;
  checkInDate: string;  // ISO or yyyy-mm-dd
  checkOutDate: string;
  total?: number;
  source?: "direct" | "external" | string; // optional
  createdAt?: string;
};

type Props = {
  projectId: string;
  adminToken: string;
  roomIds?: string[];
};

const DEFAULT_ROOMS = [
  "nancy-1","nancy-2","nancy-3",
  "nicole-1","nicole-2","nicole-3",
  "natalie-1",
  "noreen-1","noreen-2",
];

function baseUrl(projectId: string) {
  return `https://${projectId}.supabase.co/functions/v1/make-server-f4a8a6e8/villa`;
}

function toDayStartMs(d = new Date()) {
  const x = new Date(d);
  x.setHours(0,0,0,0);
  return x.getTime();
}

function parseDateMs(s: string) {
  // supports yyyy-mm-dd or ISO
  const ms = Date.parse(s);
  if (Number.isFinite(ms)) return ms;
  // fallback for yyyy-mm-dd
  const parts = s.split("-");
  if (parts.length === 3) {
    const y = Number(parts[0]), m = Number(parts[1]) - 1, dd = Number(parts[2]);
    const dt = new Date(y, m, dd, 0, 0, 0, 0);
    return dt.getTime();
  }
  return NaN;
}

function overlaps(dayStart: number, dayEnd: number, inMs: number, outMs: number) {
  return inMs < dayEnd && outMs > dayStart;
}

export function AdminAnalytics({ projectId, adminToken, roomIds }: Props) {
  const rooms = roomIds?.length ? roomIds : DEFAULT_ROOMS;
  const api = useMemo(() => baseUrl(projectId), [projectId]);

  const [loading, setLoading] = useState(false);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [error, setError] = useState("");

  async function load() {
    setError("");
    setLoading(true);
    try {
      const data = await tenantFetchJson<{ bookings: Booking[] }>(
        `/villa/admin/bookings`,
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );
      setBookings(Array.isArray(data.bookings) ? data.bookings : []);
    } catch (e: any) {
      setError(e?.message || "Failed to load bookings.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const metrics = useMemo(() => {
    const now = new Date();
    const todayStart = toDayStartMs(now);
    const todayEnd = todayStart + 24 * 60 * 60 * 1000;
    const weekEnd = todayStart + 7 * 24 * 60 * 60 * 1000;

    const active = bookings.filter(b => (b.status || "confirmed") !== "cancelled");

    const todayCheckIns = active.filter(b => parseDateMs(b.checkInDate) >= todayStart && parseDateMs(b.checkInDate) < todayEnd);
    const todayCheckOuts = active.filter(b => parseDateMs(b.checkOutDate) > todayStart && parseDateMs(b.checkOutDate) <= todayEnd);

    const bookedTodayRooms = new Set<string>();
    for (const b of active) {
      const inMs = parseDateMs(b.checkInDate);
      const outMs = parseDateMs(b.checkOutDate);
      if (!Number.isFinite(inMs) || !Number.isFinite(outMs)) continue;
      if (overlaps(todayStart, todayEnd, inMs, outMs)) bookedTodayRooms.add(b.roomId);
    }

    const occupancyToday = rooms.length ? Math.round((bookedTodayRooms.size / rooms.length) * 100) : 0;

    // Next 7 days occupancy (simple: any day booked counts)
    const bookedWeekRooms = new Set<string>();
    for (const b of active) {
      const inMs = parseDateMs(b.checkInDate);
      const outMs = parseDateMs(b.checkOutDate);
      if (!Number.isFinite(inMs) || !Number.isFinite(outMs)) continue;
      if (overlaps(todayStart, weekEnd, inMs, outMs)) bookedWeekRooms.add(b.roomId);
    }
    const occupancyWeek = rooms.length ? Math.round((bookedWeekRooms.size / rooms.length) * 100) : 0;

    // Month revenue (based on createdAt)
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const monthRevenue = active.reduce((sum, b) => {
      const cMs = b.createdAt ? Date.parse(b.createdAt) : NaN;
      if (!Number.isFinite(cMs) || cMs < monthStart) return sum;
      return sum + (Number(b.total || 0) || 0);
    }, 0);

    const directCount = active.filter(b => (b.source || "direct") === "direct").length;
    const externalCount = active.filter(b => (b.source || "") && (b.source !== "direct")).length;

    return {
      occupancyToday,
      occupancyWeek,
      todayCheckIns: todayCheckIns.length,
      todayCheckOuts: todayCheckOuts.length,
      roomsBookedToday: bookedTodayRooms.size,
      totalRooms: rooms.length,
      monthRevenue,
      directCount,
      externalCount,
    };
  }, [bookings, rooms]);

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-cormorant font-semibold text-[#0E2F2B]">Dashboard Analytics</h2>
        <button
          onClick={load}
          className="px-4 py-2 rounded-lg bg-[#C9A45C] text-white hover:bg-[#C9A45C]/90 transition-colors disabled:opacity-50"
          disabled={loading}
        >
          {loading ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      {error && <div className="mt-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">{error}</div>}

      {loading ? (
        <div className="mt-6 flex items-center gap-2 text-gray-700">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading analytics…
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card label="Occupancy today" value={`${metrics.occupancyToday}%`} sub={`${metrics.roomsBookedToday}/${metrics.totalRooms} rooms`} />
          <Card label="Occupancy next 7 days" value={`${metrics.occupancyWeek}%`} sub="Any overlap counts" />
          <Card label="Check-ins today" value={`${metrics.todayCheckIns}`} sub="Expected arrivals" />
          <Card label="Check-outs today" value={`${metrics.todayCheckOuts}`} sub="Departures" />

          <Card label="Direct bookings" value={`${metrics.directCount}`} sub="Website bookings" />
          <Card label="External bookings" value={`${metrics.externalCount}`} sub="iCal channels" />
          <Card label="Revenue (month)" value={`$${metrics.monthRevenue.toFixed(2)}`} sub="From createdAt" />
          <Card label="Total bookings" value={`${bookings.length}`} sub="All bookings loaded" />
        </div>
      )}
    </div>
  );
}

function Card({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm hover:shadow-md transition-shadow">
      <div className="text-xs text-gray-600 uppercase tracking-wide">{label}</div>
      <div className="mt-2 text-2xl font-semibold text-[#0E2F2B]">{value}</div>
      {sub ? <div className="mt-1 text-xs text-gray-500">{sub}</div> : null}
    </div>
  );
}
