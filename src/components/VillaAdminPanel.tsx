import * as React from "react";
import { useState, useEffect, useRef, useMemo, useCallback } from "react"; // ✅ FIGMA-SAFE: Direct import
import { safeFirstOr, safeFind } from "../utils/safe"; // ✅ Safe array access
import { Lock, LogOut, ChevronLeft, ChevronRight, Check, X, MessageCircle, Wifi } from "lucide-react";
import { rooms } from "../utils/roomsData";
import { tenantFetch, tenantFetchPublic } from "../utils/tenantApi";
import { projectId } from "../utils/supabase/info";
import { adminTokenManager } from "../utils/adminTokenManager";
import { OperationsSummary } from "./admin/OperationsSummary";
import { SystemStatus } from "./admin/SystemStatus";
import { AnalyticsDashboard } from "./admin/AnalyticsDashboard";
import { ChannelManager } from "./admin/ChannelManager";
import { BookingsManagement } from "./admin/BookingsManagement";
import { HousekeepingDashboard } from "./admin/HousekeepingDashboard";
import { AdminNotificationSettings } from "./admin/AdminNotificationSettings";
import { AuditLogViewer } from "./admin/AuditLogViewer";
import { UserManagement } from "./admin/UserManagement";
import { AdvancedAnalyticsDashboard } from "./admin/AdvancedAnalyticsDashboard";
import { BackupManager } from "./admin/BackupManager";
import { MonitoringDashboard } from "./admin/MonitoringDashboard";
import { BackToTop } from './ui/BackToTop'; // ✅ UX: Back to top button
import { SystemVerificationDashboard } from "./admin/SystemVerificationDashboard";
import { IntegrationsManager } from "./admin/IntegrationsManager";
import { UltimateDashboard } from "./admin/UltimateDashboard";
import { WhatsAppWidget } from "./admin/WhatsAppWidget";
import { AdminMessagesInbox } from "./admin/AdminMessagesInbox";
import { AdminLayout, withSectionId } from "./admin/AdminLayout"; // ✅ UX: Enterprise layout wrapper
import { AdminErrorBoundary } from "./admin/AdminErrorBoundary"; // ✅ Production: Error boundaries

interface BlockedRooms {
  [date: string]: {
    [roomNumber: string]: boolean;
  };
}

const DEBUG = false; // ✅ DEBUG off - production ready

function ensureAdminHash() {
  // Figma Sites hash routing safety:
  // If you're rendering admin but hash is empty or not admin, force it.
  const h = window.location.hash || "";
  const isAdminHash =
    h === "#/villa-admin" || h.startsWith("#/villa-admin/");

  if (!isAdminHash) {
    window.location.hash = "#/villa-admin";
  }
}

function formatISO(date: Date) {
  // ✅ SAFE: Split always returns array, but use optional chaining for safety
  return date.toISOString().split("T")?.[0] ?? "";
}

function isPastDate(date: Date) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return date < today;
}

export function VillaAdminPanel() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [authToken, setAuthToken] = useState<string | null>(null);

  // ✅ Ref to avoid stale closure issues
  const authTokenRef = useRef<string | null>(null);

  // ✅ Track if token hydration is complete
  const [tokenReady, setTokenReady] = useState(false);

  const [blockedRooms, setBlockedRooms] = useState<{
    [wingId: string]: BlockedRooms;
  }>({});

  const [loading, setLoading] = useState(false);
  // ✅ FIXED: Use safeFirstOr to prevent undefined[0] access during Figma hydration
  const [selectedWing, setSelectedWing] = useState(() => 
    safeFirstOr(rooms, { id: "nancy" }).id
  );
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
    title?: string;
  } | null>(null);

  const [lastSync, setLastSync] = useState<Date | null>(null);
  
  // ✅ Message Center state
  const [showMessageCenter, setShowMessageCenter] = useState(false);

  // ✅ FIXED: Use safeFind to prevent undefined.find() crash during Figma hydration
  const selectedWingData = useMemo(
    () => safeFind(rooms, (r) => r.id === selectedWing),
    [selectedWing]
  );
  const totalRoomsInWing = selectedWingData?.individualRooms || 1;

  // ✅ Single source of truth for token at the moment of use
  const getToken = useCallback(() => {
    return authTokenRef.current || localStorage.getItem("villa-admin-token") || null;
  }, []);

  // ✅ Clean logout that clears everything
  const hardLogout = useCallback((message?: string) => {
    // 1) Clear auth + UI state
    setIsAuthenticated(false);
    setAuthToken(null);
    authTokenRef.current = null;

    setPassword("");
    setError("");
    setBlockedRooms({});
    setLoading(false);

    // 2) Clear persisted session using token manager
    adminTokenManager.clearToken();

    // ✅ IMPORTANT: do NOT touch tokenReady here.
    // tokenReady is a hydration flag and should remain true after initial boot.

    // 3) Optional toast
    if (message) {
      setToast({ type: "error", title: "Session expired", message });
    }

    // 4) ✅ Let App.tsx routing stay in control.
    // Do NOT set window.location.hash here — it can fight sticky admin logic / cause loops.
  }, []);

  // ======== ADMIN BUNDLE DIAGNOSTIC ========
  if (DEBUG) {
    console.log("🔧 ADMIN BUNDLE LOADED:", new Date().toISOString());
    console.log("🔧 React hooks available:", {
      useState: typeof useState,
      useEffect: typeof useEffect,
    });
  }
  // ========================================

  // ✅ Lock the hash route to admin whenever this component is rendered
  useEffect(() => {
    ensureAdminHash();
    const onHashChange = () => ensureAdminHash();
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  // ✅ Boot: read token synchronously from localStorage and mark tokenReady
  useEffect(() => {
    const token = localStorage.getItem("villa-admin-token");
    if (token) {
      setAuthToken(token);
      authTokenRef.current = token;
      setIsAuthenticated(true);
      
      // Start auto-refresh if we have a token on boot
      const expiry = localStorage.getItem("villa-admin-token-expiry");
      if (expiry) {
        adminTokenManager.setToken(token, parseInt(expiry, 10));
      }
    }
    setTokenReady(true);

    // Set up session expiry listener
    const handleSessionExpired = () => {
      setIsAuthenticated(false);
      setAuthToken(null);
      authTokenRef.current = null;
      setToast({
        type: "error",
        title: "Session Expired",
        message: "Please log in again.",
      });
    };

    const handleTokenRefreshed = () => {
      console.log('[Admin] Token auto-refreshed');
      setToast({
        type: "success",
        title: "Session Extended",
        message: "Your admin session has been automatically extended.",
      });
    };

    window.addEventListener('admin-session-expired', handleSessionExpired);
    window.addEventListener('admin-token-refreshed', handleTokenRefreshed as EventListener);

    return () => {
      window.removeEventListener('admin-session-expired', handleSessionExpired);
      window.removeEventListener('admin-token-refreshed', handleTokenRefreshed as EventListener);
    };
  }, []);

  // ✅ Keep ref in sync with state (prevents stale closure issues)
  useEffect(() => {
    authTokenRef.current = authToken;
  }, [authToken]);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  // ✅ Load availability with bulletproof token resolution
  const loadAllAvailability = useCallback(async () => {
    const tokenToUse = getToken();
    console.log('[Admin] loadAllAvailability called, token exists:', !!tokenToUse);
    
    // ✅ IMPORTANT: Availability endpoint is PUBLIC - doesn't need admin token!
    // We were incorrectly sending admin token and checking for 401, which caused logout loops.
    // Just fetch availability without auth checks.

    const allBlocked: { [wingId: string]: BlockedRooms } = {};

    for (const room of (rooms || [])) { // ✅ SAFETY: Default to empty array if rooms is undefined
      try {
        console.log(`[Admin] Loading availability for ${room.id}...`);
        
        // ✅ Call public availability endpoint (no auth required)
        const response = await tenantFetchPublic(`/villa/availability/${room.id}`);

        console.log(`[Admin] Response for ${room.id}:`, response.status, response.statusText);

        if (!response.ok) {
          const text = await response.text();
          console.error(
            `Availability fetch failed for ${room.id}:`,
            response.status,
            text
          );
          continue;
        }

        const data = await response.json();
        console.log(`[Admin] Data for ${room.id}:`, data);
        
        const structured: BlockedRooms = {};

        if (data?.availability?.length) {
          data.availability.forEach((item: any) => {
            const parts = String(item.key ?? "").split(":");
            const dateKey = parts[3];
            const roomNumber = parts[4];
            if (!dateKey || !roomNumber) return;

            if (!structured[dateKey]) structured[dateKey] = {};
            structured[dateKey][roomNumber] = Boolean(item.blocked);
          });
        }

        allBlocked[room.id] = structured;
      } catch (err) {
        console.error(`Error loading availability for ${room.id}:`, err);
      }
    }

    setBlockedRooms(allBlocked);
    setLastSync(new Date());
  }, [getToken, hardLogout]);

  // ✅ Once authenticated + tokenReady, load availability.
  useEffect(() => {
    if (!tokenReady) return;
    if (!isAuthenticated) return;
    // No race: token is pulled from localStorage/ref inside loadAllAvailability
    loadAllAvailability();
  }, [tokenReady, isAuthenticated, loadAllAvailability]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // ✅ Use tenantFetchPublic for login - no auth token required yet!
      const response = await tenantFetchPublic('/villa/admin/login', {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          // ✅ publicAnonKey is automatically added by tenantFetchPublic
        },
        body: JSON.stringify({ password }),
      });

      const data = await response.json();

      if (data?.success && data?.token) {
        // ✅ Write token FIRST using token manager (handles expiry tracking)
        const expiresAtMs = data.expiresAtMs || (Date.now() + 24 * 60 * 60 * 1000);
        adminTokenManager.setToken(data.token, expiresAtMs);

        setAuthToken(data.token);
        authTokenRef.current = data.token;

        setIsAuthenticated(true);
        setToast({
          type: "success",
          title: "Welcome back",
          message: "Admin access granted.",
        });

        // ✅ Load immediately using new token (no reliance on state timing)
        await loadAllAvailability();
      } else {
        setError("Invalid password");
        setToast({
          type: "error",
          title: "Login failed",
          message: data?.error || "Invalid password.",
        });
      }
    } catch (err: any) {
      console.error("Login error:", err);
      setError(err?.message || "Login failed. Please try again.");
      setToast({
        type: "error",
        title: "Network error",
        message: err?.message || "Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    // Call logout endpoint to invalidate session
    const token = getToken();
    if (token) {
      try {
        // ✅ Use tenantFetch to automatically inject x-tenant-id header
        await tenantFetch('/villa/admin/logout', {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        });
      } catch (error) {
        console.error("Error logging out:", error);
      }
    }

    hardLogout("Logged out.");
  };

  const toggleRoomDate = async (date: string, roomNumber: number) => {
    const tokenToUse = getToken();

    // ✅ If user clicks while state is still settling, we still have localStorage
    if (!tokenToUse) {
      hardLogout("Session expired. Please log in again.");
      return;
    }

    const wingId = selectedWing;
    const roomKey = roomNumber.toString();
    const currentBlocked = blockedRooms[wingId]?.[date]?.[roomKey] === true;

    setLoading(true);
    setError("");

    try {
      const endpoint = currentBlocked ? "unblock" : "block";

      // ✅ Use tenantFetch to automatically inject x-tenant-id header
      const response = await tenantFetch(`/villa/availability/${wingId}/${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${tokenToUse}`,
        },
        body: JSON.stringify({ date, roomNumber: roomKey }),
      });

      if (response.status === 401 || response.status === 403) {
        hardLogout("Session expired. Please log in again.");
        return;
      }

      if (!response.ok) {
        const text = await response.text();
        console.error("Toggle failed:", response.status, text);
        setToast({
          type: "error",
          title: "Update failed",
          message: "Failed to update availability.",
        });
        return;
      }

      // ✅ Update local state (optimistic, consistent)
      setBlockedRooms((prev) => {
        const updated = { ...prev };
        if (!updated[wingId]) updated[wingId] = {};
        if (!updated[wingId][date]) updated[wingId][date] = {};
        updated[wingId][date][roomKey] = !currentBlocked;
        return updated;
      });

      setToast({
        type: "success",
        title: currentBlocked ? "Room unblocked" : "Room blocked",
        message: `Room ${roomNumber} • ${date}`,
      });
    } catch (err) {
      console.error("Error toggling room:", err);
      setToast({
        type: "error",
        title: "Network error",
        message: "Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();
    return { daysInMonth, startingDayOfWeek };
  };

  const getAvailableRoomsForDate = (date: string): number => {
    const dateRooms = blockedRooms[selectedWing]?.[date] || {};
    const blockedCount = Object.values(dateRooms).filter(Boolean).length;
    return totalRoomsInWing - blockedCount;
  };

  const previousMonth = () => {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1)
    );
  };
  const nextMonth = () => {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1)
    );
  };
  const jumpToToday = () => {
    setCurrentMonth(new Date());
  };

  const blockAllRoomsForDate = async (dateString: string) => {
    const token = getToken();
    if (!token) {
      hardLogout("Session expired. Please log in again.");
      return;
    }
    setLoading(true);

    try {
      for (let roomNum = 1; roomNum <= totalRoomsInWing; roomNum++) {
        const isBlocked =
          blockedRooms[selectedWing]?.[dateString]?.[roomNum.toString()] === true;
        if (!isBlocked) {
          await toggleRoomDate(dateString, roomNum);
        }
      }

      setToast({
        type: "success",
        title: "All rooms blocked",
        message: `${totalRoomsInWing} rooms blocked for ${dateString}`,
      });
    } catch (err) {
      console.error("Error blocking all rooms:", err);
      setToast({
        type: "error",
        title: "Bulk operation failed",
        message: "Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const unblockAllRoomsForDate = async (dateString: string) => {
    const token = getToken();
    if (!token) {
      hardLogout("Session expired. Please log in again.");
      return;
    }
    setLoading(true);

    try {
      for (let roomNum = 1; roomNum <= totalRoomsInWing; roomNum++) {
        const isBlocked =
          blockedRooms[selectedWing]?.[dateString]?.[roomNum.toString()] === true;
        if (isBlocked) {
          await toggleRoomDate(dateString, roomNum);
        }
      }

      setToast({
        type: "success",
        title: "All rooms unblocked",
        message: `${totalRoomsInWing} rooms unblocked for ${dateString}`,
      });
    } catch (err) {
      console.error("Error unblocking all rooms:", err);
      setToast({
        type: "error",
        title: "Bulk operation failed",
        message: "Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const renderCalendar = () => {
    const { daysInMonth, startingDayOfWeek } = getDaysInMonth(currentMonth);
    const days: React.ReactNode[] = [];
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(<div key={`empty-${i}`} className="aspect-square" />);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      const dateString = formatISO(date);
      const availableRooms = getAvailableRoomsForDate(dateString);
      const isPast = isPastDate(date);

      days.push(
        <div
          key={day}
          className={`
            rounded-2xl border
            ${isPast ? "bg-white/50 border-black/5 opacity-70" : "bg-white border-black/5"}
            ${date.toDateString() === new Date().toDateString() ? "ring-2 ring-[#C9A45C] ring-offset-2" : ""}
            shadow-[0_10px_30px_rgba(16,24,40,0.06)]
            p-2
          `}
        >
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-1">
              <div className="text-[12px] font-semibold text-[#1a2b28]">
                {day}
              </div>
              {date.toDateString() === new Date().toDateString() && (
                <div className="w-1.5 h-1.5 rounded-full bg-[#C9A45C] animate-pulse" />
              )}
            </div>
            {!isPast && (
              <div className="text-[11px] text-gray-500">
                {availableRooms}/{totalRoomsInWing} free
              </div>
            )}
          </div>

          {!isPast && (
            <div className="mt-2 space-y-1">
              {/* Bulk operation buttons */}
              <div className="flex gap-1 mb-1">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    blockAllRoomsForDate(dateString);
                  }}
                  disabled={loading || availableRooms === 0}
                  className="flex-1 px-1.5 py-1 rounded text-[9px] font-medium bg-black/5 hover:bg-black/10 text-gray-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Block all rooms for this date"
                >
                  Block All
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    unblockAllRoomsForDate(dateString);
                  }}
                  disabled={loading || availableRooms === totalRoomsInWing}
                  className="flex-1 px-1.5 py-1 rounded text-[9px] font-medium bg-black/5 hover:bg-black/10 text-gray-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Unblock all rooms for this date"
                >
                  Free All
                </button>
              </div>
              
              {/* Individual room buttons */}
              {Array.from({ length: totalRoomsInWing }, (_, i) => i + 1).map(
                (roomNum) => {
                  const isBlocked =
                    blockedRooms[selectedWing]?.[dateString]?.[
                      roomNum.toString()
                    ] === true;

                  return (
                    <button
                      key={roomNum}
                      onClick={() => toggleRoomDate(dateString, roomNum)}
                      disabled={loading}
                      className={`
                        w-full rounded-lg px-2 py-1.5 text-[11px] font-semibold
                        transition-all duration-200
                        active:scale-[0.99]
                        ${loading ? "opacity-70 cursor-not-allowed" : "hover:-translate-y-[1px]"}
                        ${
                          isBlocked
                            ? "bg-[#a84b4b] text-white shadow-[0_10px_24px_rgba(168,75,75,0.16)] hover:bg-[#943f3f]"
                            : "bg-emerald-100 text-emerald-900 shadow-[0_10px_24px_rgba(16,185,129,0.12)] hover:bg-emerald-200"
                        }
                      `}
                    >
                      Room {roomNum}
                    </button>
                  );
                }
              )}
            </div>
          )}
        </div>
      );
    }

    return days;
  };

  // ===== LOGIN UI =====
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen relative overflow-hidden" style={{ zoom: 1.33333 }}>
        <div className="absolute inset-0 bg-[radial-gradient(1200px_circle_at_50%_-220px,#1b4a43_0%,#0a2420_55%,#050b0a_100%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(900px_circle_at_50%_40%,rgba(255,255,255,0.06)_0%,rgba(0,0,0,0.35)_65%,rgba(0,0,0,0.55)_100%)]" />
        <div className="absolute inset-0 opacity-[0.08] [background-image:linear-gradient(rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:22px_22px]" />

        <div className="relative z-10 flex min-h-screen items-center justify-center px-6 py-16">
          <div className="w-full max-w-[800px]">
            <div
              className="
                rounded-[28px]
                bg-white/92 backdrop-blur-xl
                border border-white/45
                shadow-[0_30px_90px_rgba(0,0,0,0.28)]
                overflow-hidden
              "
              style={{ zoom: 0.55 }}
            >
              <div className="px-10 pt-10 pb-7 text-center">
                <div
                  className="mx-auto mb-6 inline-flex h-14 w-14 items-center justify-center rounded-2xl
                  bg-[#C9A45C] shadow-[0_18px_45px_rgba(201,164,92,0.35)]"
                >
                  <Lock className="w-6 h-6 text-white" strokeWidth={2} />
                </div>

                <div className="text-[11px] tracking-[0.22em] uppercase text-[#0A2420]/55">
                  Villa Prince • Private Access
                </div>

                <h1 className="mt-3 text-[48px] leading-[1.05] font-[500] text-[#0A2420]">
                  Villa Prince
                  <div className="mt-2">Admin</div>
                </h1>

                <p className="mt-5 text-[16px] text-[#0A2420]/70">
                  Manage room availability, bookings and guest communications.
                </p>
              </div>

              <div className="px-10 pb-10">
                <form onSubmit={handleLogin} className="space-y-5">
                  <div className="text-left">
                    <label className="block text-[13px] font-semibold tracking-[0.08em] uppercase text-[#0A2420]/70">
                      Admin Password
                    </label>

                    <div className="mt-3">
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter admin password"
                        className="
                          w-full h-14 px-5
                          rounded-2xl
                          bg-white
                          border border-[#D7D7D7]
                          text-[#0A2420]
                          placeholder:text-[#0A2420]/35
                          shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]
                          focus:outline-none
                          focus:border-[#C9A45C]/70
                          focus:ring-4 focus:ring-[#C9A45C]/20
                          transition
                        "
                      />
                    </div>

                    {error && (
                      <div className="mt-3 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                        {error}
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="
                      w-full h-14 rounded-full
                      text-white text-[16px] font-semibold
                      bg-gradient-to-b from-[#12393A] to-[#0A2420]
                      border border-white/10
                      shadow-[0_14px_30px_rgba(6,28,25,0.35)]
                      transition-all
                      hover:-translate-y-[1px] hover:shadow-[0_18px_38px_rgba(6,28,25,0.45)]
                      active:translate-y-0 active:shadow-[0_10px_22px_rgba(6,28,25,0.35)]
                      disabled:opacity-70
                    "
                  >
                    {loading ? "Signing in…" : "Login to Admin Panel"}
                  </button>

                  <div className="mt-4 rounded-2xl bg-[#FAF7F0] border border-[#C9A45C]/25 px-5 py-4 text-sm text-[#0A2420]/70">
                    <div className="flex items-start gap-3">
                      <div className="mt-[2px] h-8 w-8 rounded-xl bg-[#C9A45C]/20 flex items-center justify-center">
                        <Lock className="w-4 h-4 text-[#0A2420]" />
                      </div>
                      <div>
                        <div className="font-semibold text-[#0A2420]/80">
                          Restricted Access
                        </div>
                        <div className="mt-1">
                          This area is for authorized staff only.
                        </div>
                      </div>
                    </div>
                  </div>
                </form>
              </div>
            </div>

            <div className="mt-6 text-center text-[12px] text-white/55">
              Tip: Bookmark{" "}
              <button
                onClick={() => {
                  const url = `${window.location.origin}${window.location.pathname}?admin=1#/villa-admin`;
                  navigator.clipboard.writeText(url);
                  setToast({
                    type: "success",
                    title: "URL Copied",
                    message: "Admin URL copied to clipboard",
                  });
                }}
                className="font-semibold text-white/80 hover:text-white underline cursor-pointer"
              >
                ?admin=1#/villa-admin
              </button>{" "}
              for reliable access.
            </div>
          </div>
        </div>

        {/* toast on login page */}
        {toast && (
          <Toast toast={toast} onClose={() => setToast(null)} />
        )}
      </div>
    );
  }

  // ===== ADMIN DASHBOARD =====
  return (
    <AdminLayout>
      <div className="min-h-screen bg-gradient-to-br from-[#0E2F2B] via-[#0A2420] to-[#0E2F2B] text-gray-900">
        {/* Top Bar - ✅ UX: Removed sticky for more content space */}
        <div className="border-b border-white/10 bg-[#0E2F2B]/95 backdrop-blur-xl shadow-xl">
          <div className="mx-auto max-w-6xl px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-[#C9A45C] to-[#A67C40] shadow-[0_18px_45px_rgba(201,164,92,0.35)] flex items-center justify-center">
                <span className="text-white font-bold text-sm">VP</span>
              </div>
              <div>
                <div className="text-white font-bold leading-tight text-lg">
                  Villa Prince Admin
                </div>
                <div className="text-[#C9A45C] text-[12px] tracking-[0.16em] uppercase font-medium">
                  Operations • Availability • Bookings
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Message Center Button */}
              <button
                onClick={() => setShowMessageCenter(true)}
                className="px-4 py-2 rounded-full bg-gradient-to-r from-[#25D366] to-[#128C7E] text-white hover:shadow-lg hover:scale-105 transition-all flex items-center gap-2 font-medium"
                title="Open Message Center"
              >
                <MessageCircle className="w-4 h-4" />
                <span className="hidden sm:inline">Messages</span>
              </button>

              <button
                onClick={handleLogout}
                className="px-4 py-2 rounded-full bg-white/10 border border-white/20 text-white
                         hover:bg-white/20 transition-all flex items-center gap-2 backdrop-blur-sm"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </div>
          </div>
        </div>

        {/* Main */}
        <div className="mx-auto max-w-6xl px-6 py-8 space-y-6">
          {/* Keep your green debug banners if you want, but gate them */}
          {DEBUG && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm">
              DEBUG: Admin Panel is rendering • Hash: {window.location.hash}
            </div>
          )}

          {/* Operations Summary */}
          <OperationsSummary />

          {/* System Status */}
          <SystemStatus />

          {/* Analytics Dashboard */}
          <AdminErrorBoundary section="Revenue Analytics">
            <LuxuryCard
              title="Revenue Analytics"
              subtitle="Occupancy rate, ADR, RevPAR, and booking trends"
              right={
                <div className="h-10 px-4 rounded-full bg-purple-50 border border-purple-200 text-purple-700 flex items-center text-sm gap-2">
                  📊 Performance Metrics
                </div>
              }
            >
              <AnalyticsDashboard />
            </LuxuryCard>
          </AdminErrorBoundary>

          {/* Channel Manager - Phase 3c */}
          <AdminErrorBoundary section="Channel Manager">
            <LuxuryCard
              title="Channel Manager"
              subtitle="Manage Booking.com, Airbnb iCal feeds to prevent double bookings"
              right={
                <div className="h-10 px-4 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center text-sm gap-2">
                  <Wifi className="w-4 h-4" />
                  Multi-Platform Sync
                </div>
              }
            >
              <ChannelManager />
            </LuxuryCard>
          </AdminErrorBoundary>

          {/* Bookings */}
          <AdminErrorBoundary section="Bookings Management">
            <LuxuryCard
              title="Bookings Management"
              subtitle="View, confirm, cancel and manage reservations."
              right={
                <div className="h-10 px-4 rounded-full bg-[#C9A45C]/15 border border-[#C9A45C]/30 text-[#6f5a2a] flex items-center text-sm">
                  Staff Mode
                </div>
              }
            >
              <BookingsManagement />
            </LuxuryCard>
          </AdminErrorBoundary>

          {/* Housekeeping Dashboard */}
          <LuxuryCard
            title="Housekeeping Operations"
            subtitle="Track room cleaning status and assign staff members"
            right={
              <div className="h-10 px-4 rounded-full bg-blue-50 border border-blue-200 text-blue-700 flex items-center text-sm gap-2">
                🧹 Room Status
              </div>
            }
          >
            <HousekeepingDashboard />
          </LuxuryCard>

          {/* BIT 2: Multi-Channel Notifications */}
          <LuxuryCard
            title="Notification Settings"
            subtitle="Manage multi-channel notifications (Email, SMS, WhatsApp)"
            right={
              <div className="h-10 px-4 rounded-full bg-[#25D366]/10 border border-[#25D366]/30 text-[#25D366] flex items-center text-sm gap-2 font-medium">
                📲 Multi-Channel
              </div>
            }
          >
            <AdminNotificationSettings />
          </LuxuryCard>

          {/* E1.1: Audit Logs - Governance & Compliance */}
          <LuxuryCard
            title="Audit Logs"
            subtitle="Comprehensive governance trail for all system operations"
            right={
              <div className="h-10 px-4 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 flex items-center text-sm gap-2 font-medium">
                🔒 Compliance
              </div>
            }
          >
            <AuditLogViewer 
              tenantId="villa-prince"
              apiUrl={`https://${projectId}.supabase.co/functions/v1/make-server-f4a8a6e8`}
              authToken={authToken || ''}
            />
          </LuxuryCard>

          {/* E1.2: User Management - RBAC */}
          <LuxuryCard
            title="User Management"
            subtitle="Manage admin users and their roles"
            right={
              <div className="h-10 px-4 rounded-full bg-[#C9A45C]/10 border border-[#C9A45C]/30 text-[#6f5a2a] flex items-center text-sm font-medium">
                🔐 Roles & Permissions
              </div>
            }
          >
            <UserManagement 
              apiUrl={`https://${projectId}.supabase.co/functions/v1/make-server-f4a8a6e8`}
              authToken={authToken || ''}
            />
          </LuxuryCard>

          {/* E1.3: Advanced Analytics - Enterprise-grade insights */}
          <LuxuryCard
            title="Advanced Analytics"
            subtitle="Deep insights and predictive analytics for better decision-making"
            right={
              <div className="h-10 px-4 rounded-full bg-[#C9A45C]/10 border border-[#C9A45C]/30 text-[#6f5a2a] flex items-center text-sm font-medium">
                📈 Data Insights
              </div>
            }
          >
            <AdvancedAnalyticsDashboard 
              apiUrl={`https://${projectId}.supabase.co/functions/v1/make-server-f4a8a6e8`}
              authToken={authToken || ''}
            />
          </LuxuryCard>

          {/* E2.1: Backup & Restore */}
          <LuxuryCard
            title="Backup & Restore"
            subtitle="Manage data backups and restore operations"
            right={
              <div className="h-10 px-4 rounded-full bg-[#C9A45C]/10 border border-[#C9A45C]/30 text-[#6f5a2a] flex items-center text-sm font-medium">
                📦 Data Management
              </div>
            }
          >
            <BackupManager 
              apiUrl={`https://${projectId}.supabase.co/functions/v1/make-server-f4a8a6e8`}
              authToken={authToken || ''}
            />
          </LuxuryCard>

          {/* E3.1: Real-time Monitoring */}
          <LuxuryCard
            title="Real-time Monitoring"
            subtitle="Monitor system performance and key metrics in real-time"
            right={
              <div className="h-10 px-4 rounded-full bg-[#C9A45C]/10 border border-[#C9A45C]/30 text-[#6f5a2a] flex items-center text-sm font-medium">
                📈 Live Metrics
              </div>
            }
          >
            <MonitoringDashboard 
              apiUrl={`https://${projectId}.supabase.co/functions/v1/make-server-f4a8a6e8`}
              authToken={authToken || ''}
            />
          </LuxuryCard>

          {/* F: System Verification */}
          <LuxuryCard
            title="System Verification"
            subtitle="Verify system integrity and security"
            right={
              <div className="h-10 px-4 rounded-full bg-[#C9A45C]/10 border border-[#C9A45C]/30 text-[#6f5a2a] flex items-center text-sm font-medium">
                🔒 Security
              </div>
            }
          >
            <SystemVerificationDashboard 
              apiUrl={`https://${projectId}.supabase.co/functions/v1/make-server-f4a8a6e8`}
              authToken={authToken || ''}
            />
          </LuxuryCard>

          {/* F: Integrations Manager */}
          <LuxuryCard
            title="Integrations Manager"
            subtitle="Manage third-party integrations"
            right={
              <div className="h-10 px-4 rounded-full bg-[#C9A45C]/10 border border-[#C9A45C]/30 text-[#6f5a2a] flex items-center text-sm font-medium">
                🔗 Integrations
              </div>
            }
          >
            <IntegrationsManager 
              apiUrl={`https://${projectId}.supabase.co/functions/v1/make-server-f4a8a6e8`}
              authToken={authToken || ''}
            />
          </LuxuryCard>

          {/* F: Ultimate Dashboard */}
          <LuxuryCard
            title="Ultimate Dashboard"
            subtitle="Comprehensive overview of all key metrics"
            right={
              <div className="h-10 px-4 rounded-full bg-[#C9A45C]/10 border border-[#C9A45C]/30 text-[#6f5a2a] flex items-center text-sm font-medium">
                📈 Metrics
              </div>
            }
          >
            <UltimateDashboard 
              apiUrl={`https://${projectId}.supabase.co/functions/v1/make-server-f4a8a6e8`}
              authToken={authToken || ''}
            />
          </LuxuryCard>

          {/* Availability */}
          <LuxuryCard
            title="Room Availability"
            subtitle="Block/unblock individual rooms per wing."
            right={
              <div className="flex items-center gap-3">
                {lastSync && (
                  <div className="text-xs text-gray-500 mr-2">
                    Last synced: {lastSync.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                  </div>
                )}
                
                <button
                  onClick={jumpToToday}
                  className="px-3 py-2 rounded-xl border border-black/10 hover:bg-gray-50 transition text-sm font-medium text-[#102a26]"
                >
                  Today
                </button>
                
                <button
                  onClick={previousMonth}
                  className="p-2 rounded-xl border border-black/10 hover:bg-gray-50 transition"
                >
                  <ChevronLeft className="w-4 h-4 text-[#102a26]" />
                </button>

                <div className="min-w-[170px] text-center font-semibold text-[#102a26]">
                  {currentMonth.toLocaleDateString("en-US", {
                    month: "long",
                    year: "numeric",
                  })}
                </div>

                <button
                  onClick={nextMonth}
                  className="p-2 rounded-xl border border-black/10 hover:bg-gray-50 transition"
                >
                  <ChevronRight className="w-4 h-4 text-[#102a26]" />
                </button>
              </div>
            }
          >
            {/* Wing Selector */}
            <div className="mb-6">
              <div className="text-[#102a26]/60 text-[11px] tracking-[0.18em] uppercase mb-3">
                Select Wing
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {(rooms || []).map((room) => { // ✅ SAFETY: Default to empty array if rooms is undefined
                  const wingBlocked = blockedRooms[room.id] || {};
                  const totalBlocked = Object.values(wingBlocked).reduce(
                    (sum, dateRooms) =>
                      sum +
                      Object.values(dateRooms).filter((blocked) => blocked).length,
                    0
                  );

                  const active = selectedWing === room.id;

                  return (
                    <button
                      key={room.id}
                      onClick={() => setSelectedWing(room.id)}
                      className={`
                        p-4 rounded-2xl border transition-all text-left relative
                        ${active ? "border-[#C9A45C] bg-[#fbf7ee]" : "border-black/10 bg-white hover:bg-gray-50"}
                      `}
                    >
                      {active && (
                        <div className="absolute top-3 right-3 w-6 h-6 bg-[#C9A45C] rounded-full flex items-center justify-center">
                          <Check className="w-4 h-4 text-white" strokeWidth={3} />
                        </div>
                      )}

                      <div className="font-semibold text-[#102a26] mb-1">
                        {room.shortName}
                      </div>
                      <div className="text-xs text-[#8b6b2f] mb-2">
                        {room.priceDisplay}/night
                      </div>

                      <div className="flex items-center gap-2 text-xs text-[#102a26]/70">
                        <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
                        {room.individualRooms} room
                        {room.individualRooms > 1 ? "s" : ""}
                      </div>

                      {totalBlocked > 0 && (
                        <div className="flex items-center gap-2 text-xs text-[#a84b4b] mt-1">
                          <span className="inline-block h-2 w-2 rounded-full bg-[#a84b4b]" />
                          {totalBlocked} blocked
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Legend */}
            <div className="flex flex-wrap gap-4 mb-4">
              <LegendDot colorClass="bg-emerald-200 border border-emerald-300" label="Available" />
              <LegendDot colorClass="bg-[#f3d6d6] border border-[#e8bcbc]" label="Blocked" />
              <LegendDot colorClass="bg-white/50 border border-black/5" label="Past dates" />
            </div>

            {/* Day headers */}
            <div className="grid grid-cols-7 gap-2 mb-2">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <div
                  key={d}
                  className="text-center text-xs font-semibold text-[#102a26]/45 py-2"
                >
                  {d}
                </div>
              ))}
            </div>

            {/* Calendar */}
            <div className="grid grid-cols-7 gap-2">{renderCalendar()}</div>

            <div className="mt-6 rounded-2xl border border-black/5 bg-[#fbfaf7] px-6 py-4 text-sm text-[#102a26]/70">
              💡 Click room buttons to block/unblock. Changes save automatically.
            </div>
          </LuxuryCard>

          {/* Toast */}
          {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
        </div>
        
        {/* WhatsApp Widget - Floating */}
        <WhatsAppWidget phoneNumber="+263771234567" businessName="Villa Prince" />
        
        {/* Message Center Modal - Comprehensive Inbox */}
        {showMessageCenter && authToken && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <div className="w-full max-w-7xl max-h-[90vh] overflow-hidden rounded-3xl shadow-2xl">
              <div className="bg-white rounded-3xl">
                <div className="flex items-center justify-between p-6 border-b border-gray-200">
                  <h2 className="text-2xl font-cormorant font-bold text-[#0E2F2B]">Guest Messages</h2>
                  <button
                    onClick={() => setShowMessageCenter(false)}
                    className="p-2 hover:bg-gray-100 rounded-xl transition-all"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="overflow-auto">
                  <AdminMessagesInbox />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ✅ UX: Back to top button (appears on scroll) */}
        <BackToTop />
      </div>
    </AdminLayout>
  );
}

/** Luxe Card wrapper */
function LuxuryCard({
  title,
  subtitle,
  right,
  children,
}: {
  title?: string;
  subtitle?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-[26px] border border-white/20 bg-white/95 backdrop-blur-xl shadow-[0_20px_60px_rgba(0,0,0,0.25)]">
      {title ? (
        <div className="flex items-start justify-between gap-4 px-8 pt-7 border-b border-black/5 pb-6">
          <div>
            <div className="flex items-center gap-3">
              <div className="h-6 w-1 rounded-full bg-gradient-to-b from-[#C9A45C] to-[#A67C40]" />
              <h2 className="font-serif text-3xl text-[#0E2F2B] font-bold">{title}</h2>
            </div>
            {subtitle ? (
              <div className="mt-2 text-sm text-[#0E2F2B]/70">{subtitle}</div>
            ) : null}
          </div>
          {right}
        </div>
      ) : null}
      <div className={title ? "px-8 pb-8 pt-6" : "p-8"}>{children}</div>
    </div>
  );
}

function LegendDot({ colorClass, label }: { colorClass: string; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className={`w-5 h-5 rounded-lg ${colorClass}`} />
      <span className="text-sm text-[#102a26]/80">{label}</span>
    </div>
  );
}

function Toast({
  toast,
  onClose,
}: {
  toast: { message: string; type: "success" | "error"; title?: string };
  onClose: () => void;
}) {
  const isSuccess = toast.type === "success";

  return (
    <div className="fixed bottom-6 right-6 z-[100]">
      <div
        className={`
          rounded-2xl px-6 py-4 shadow-[0_20px_50px_rgba(0,0,0,0.18)]
          border backdrop-blur-xl bg-white/90
          ${isSuccess ? "border-emerald-200" : "border-red-200"}
        `}
      >
        <div className="flex items-center gap-3">
          <div
            className={`
              h-9 w-9 rounded-2xl flex items-center justify-center
              ${isSuccess ? "bg-emerald-100" : "bg-red-100"}
            `}
          >
            {isSuccess ? (
              <Check className="w-5 h-5 text-emerald-700" strokeWidth={3} />
            ) : (
              <X className="w-5 h-5 text-red-700" strokeWidth={3} />
            )}
          </div>
          <div>
            <div className="text-[#102a26] font-semibold text-sm">
              {toast.title || (isSuccess ? "Saved" : "Error")}
            </div>
            <div className="text-[#102a26]/70 text-sm">{toast.message}</div>
          </div>
          <button
            onClick={onClose}
            className="ml-2 p-1 hover:bg-black/5 rounded-lg transition"
          >
            <X className="w-4 h-4 text-[#102a26]/70" />
          </button>
        </div>
      </div>
    </div>
  );
}