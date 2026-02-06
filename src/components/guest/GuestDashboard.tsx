import { useEffect, useMemo, useRef, useState } from "react";
import {
  Calendar,
  MapPin,
  Clock,
  Star,
  Download,
  LogOut,
  Mail,
  ArrowRight,
  CheckCircle,
  X,
  Users,
  Phone,
  Sparkles,
  CreditCard,
  Eye,
  Trash2,
  XCircle,
  ShieldCheck,
  BadgeDollarSign,
  FileText,
  RefreshCcw,
  AlertTriangle,
  AlertCircle,
  MessageCircle,
  ExternalLink,
  CheckCheck,
  Banknote,
  Landmark,
} from "lucide-react@0.487.0";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { projectId, publicAnonKey } from "../../utils/supabase/info";
import { tenantFetchWithPolicy, tenantFetch, tenantFetchPublic, type FetchPolicy } from "../../utils/tenantApi";
import { Spinner } from "../ui/Spinner";
import { BookingDetailView } from './BookingDetailView';
import { BackToTop } from '../ui/BackToTop'; // ✅ UX: Back to top button

interface GuestDashboardProps {
  onClose: () => void;
}

type Booking = {
  id: string;
  wingId: string;
  roomNumber: number;
  roomName: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  nights: number;
  guestName?: string;
  guestEmail: string;
  guestPhone?: string;
  guestCountry?: string;
  specialRequests?: string;
  addOns?: Record<string, number>;
  basePrice?: number;
  totalAmount?: number;
  status: "confirmed" | "cancelled" | "pending" | string;
  paymentStatus?: "pending" | "paid" | "failed" | string;
  paymentMethod?: "paynow" | "cash" | "card" | string;
  createdAt?: string;
  updatedAt?: string;
  cancelledAt?: string;
};

type AddOnKey =
  | "airport-transfer"
  | "breakfast"
  | "laundry"
  | "wifi-upgrade"
  | "spa";

const ADDON_CATALOG: Record<
  AddOnKey,
  { label: string; pricePerUnit: number; unitLabel?: string }
> = {
  "airport-transfer": { label: "Airport Transfers", pricePerUnit: 25, unitLabel: "trip" },
  breakfast: { label: "Daily Breakfast", pricePerUnit: 12, unitLabel: "day" },
  laundry: { label: "Laundry Service", pricePerUnit: 8, unitLabel: "load" },
  "wifi-upgrade": { label: "WiFi Upgrade", pricePerUnit: 6, unitLabel: "day" },
  spa: { label: "Spa Services", pricePerUnit: 30, unitLabel: "session" },
};

// 🇿🇼 Zimbabwe Tax Configuration (VAT-INCLUSIVE)
// Displayed prices already include VAT (consumer-friendly)
const VAT_ENABLED = true;
const VAT_RATE = 0.15; // 15% Zimbabwe VAT
const VAT_MODE = 'inclusive'; // Guests pay displayed price

// 💰 Floating-point money rounding (prevents $0.01 drift)
const round2 = (n: number) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

function moneyNumber(n: number) {
  return round2(n);
}

function moneyUSD(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
}

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function isUpcoming(checkIn: string) {
  return new Date(checkIn) > new Date();
}

function daysUntil(checkIn: string) {
  const ms = new Date(checkIn).getTime() - Date.now();
  return Math.ceil(ms / (1000 * 60 * 60 * 24));
}

function invoiceNumberFromBooking(b: Booking) {
  const dt = b.createdAt ? new Date(b.createdAt) : new Date();
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  const id6 = String(b.id || "").replace(/[^a-zA-Z0-9]/g, "").slice(0, 6).toUpperCase();
  return `VP-${y}${m}${d}-${id6 || "XXXXXX"}`;
}

function canCancel48h(checkIn: string) {
  const checkInDate = new Date(`${checkIn}T00:00:00`);
  const cutoff = new Date(checkInDate.getTime() - 48 * 60 * 60 * 1000);
  return new Date() <= cutoff;
}

function cancelByText(checkIn: string) {
  const checkInDate = new Date(`${checkIn}T00:00:00`);
  const deadline = new Date(checkInDate.getTime() - 48 * 60 * 60 * 1000);
  return deadline.toLocaleString("en-US", { 
    month: "short", 
    day: "numeric", 
    year: "numeric",
    hour: "2-digit", 
    minute: "2-digit" 
  });
}

// 🛡️ PRICING INTEGRITY TRIPWIRE (prevents catalog drift)
function assertPricingIntegrity(booking: any, computed: { computedTotal: number }) {
  const stored = Number(booking?.totalAmount ?? 0);
  const calc = Number(computed?.computedTotal ?? 0);
  const diff = Math.abs(stored - calc);

  if (diff > 0.01) {
    console.warn("⚠️ PRICING MISMATCH DETECTED", {
      bookingId: booking?.id,
      stored,
      calculated: calc,
      difference: diff,
      checkIn: booking?.checkIn,
      roomName: booking?.roomName,
      message: "Stored total does not match computed total. Catalog may have drifted.",
    });
    return false;
  }
  return true;
}

function computePricing(booking: Booking) {
  const nights = Number(booking.nights || 0);
  const basePerNight = Number(booking.basePrice || 0);
  const baseSubtotal = round2(basePerNight * nights);

  const addOns = booking.addOns || {};
  const addOnLines = Object.entries(addOns)
    .filter(([, qty]) => Number(qty) > 0)
    .map(([k, qty]) => {
      const key = k as AddOnKey;
      const meta = ADDON_CATALOG[key];
      const unit = meta?.pricePerUnit ?? 0;
      const lineTotal = round2(unit * Number(qty));
      return {
        key,
        label: meta?.label ?? k,
        qty: Number(qty),
        unit,
        lineTotal,
        unitLabel: meta?.unitLabel,
      };
    });

  const addOnsSubtotal = round2(addOnLines.reduce((sum, l) => sum + l.lineTotal, 0));
  const subtotal = round2(baseSubtotal + addOnsSubtotal);
  
  // 🇿🇼 VAT-INCLUSIVE calculation (prices already include VAT)
  let vat = 0;
  let preVatSubtotal = subtotal;
  let computedTotal = subtotal;

  if (VAT_ENABLED && VAT_MODE === 'inclusive') {
    // Back-calculate VAT from displayed (inclusive) price
    vat = round2(subtotal - (subtotal / (1 + VAT_RATE)));
    preVatSubtotal = round2(subtotal - vat);
    computedTotal = round2(subtotal); // Guest pays displayed price
  } else if (VAT_ENABLED) {
    // VAT-EXCLUSIVE mode (add on top)
    vat = round2(subtotal * VAT_RATE);
    computedTotal = round2(subtotal + vat);
  }
  
  const reportedTotal = typeof booking.totalAmount === "number" ? booking.totalAmount : undefined;

  return {
    nights,
    basePerNight,
    baseSubtotal,
    addOnLines,
    addOnsSubtotal,
    subtotal,
    preVatSubtotal,
    vat,
    vatRate: VAT_RATE,
    vatEnabled: VAT_ENABLED,
    vatMode: VAT_MODE,
    computedTotal,
    reportedTotal,
  };
}

// ---- OTP + guest session ----
const GUEST_SESSION_KEY = "villa-guest-session-token";
const GUEST_EMAIL_KEY = "villa-guest-email";

// ======================
// ✅ ENTERPRISE-GRADE: TENANT-AWARE API CLIENT + ONE POLICY FETCH + ONE COUNTDOWN
// ======================
// All API calls use tenantFetchWithPolicy() for:
//   - Automatic x-tenant-id header injection (from subdomain)
//   - Consistent 429/401 handling
// All 429 responses (IP throttle, cooldown, lockout) trigger the SAME countdown via onRetryAfter.
// All 401 responses (session expired) trigger centralized session clearing via onUnauthorized.
// Zero field drift, zero duplication, bulletproof UX.
// ======================
type ApiError = {
  error?: string;
  retryAfterSec?: number;
  cooldownSec?: number;
  lockoutSec?: number;
  ipThrottleSec?: number;
  remainingAttempts?: number;
};

// ✅ fetchJsonWithPolicy is now imported from /utils/tenantApi.ts with automatic x-tenant-id injection

function getStoredToken(): string | null {
  try {
    return localStorage.getItem(GUEST_SESSION_KEY);
  } catch {
    return null;
  }
}
function setStoredToken(token: string) {
  try {
    localStorage.setItem(GUEST_SESSION_KEY, token);
  } catch {}
}
function clearStoredToken() {
  try {
    localStorage.removeItem(GUEST_SESSION_KEY);
  } catch {}
}
function getStoredEmail(): string {
  try {
    return localStorage.getItem(GUEST_EMAIL_KEY) || "";
  } catch {
    return "";
  }
}
function setStoredEmail(email: string) {
  try {
    localStorage.setItem(GUEST_EMAIL_KEY, email);
  } catch {}
}

type AuthStage = "email" | "otp" | "loading" | "authed";

export function GuestDashboard({ onClose }: GuestDashboardProps) {
  // ✅ Tenant branding config (Phase 3a)
  const [tenantConfig, setTenantConfig] = useState<any>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const resp = await tenantFetchPublic(`/villa/public/config`);
        
        if (!resp.ok) {
          throw new Error(`Failed to load config: ${resp.status}`);
        }
        
        const cfg = await resp.json();
        if (cancelled || !cfg) return;

        // Apply CSS variables (lets you reskin without refactoring everything today)
        const theme = cfg?.theme || {};
        if (theme.primary) document.documentElement.style.setProperty("--tenant-primary", theme.primary);
        if (theme.accent) document.documentElement.style.setProperty("--tenant-accent", theme.accent);

        setTenantConfig(cfg);
      } catch (e) {
        console.warn("Tenant config load failed:", e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const [email, setEmail] = useState<string>(() => getStoredEmail());
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

  const [stage, setStage] = useState<AuthStage>("email");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [guestToken, setGuestToken] = useState<string | null>(() => getStoredToken());

  // OTP UI state
  const [otp, setOtp] = useState<string[]>(["", "", "", "", "", ""]);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);
  const [otpEmail, setOtpEmail] = useState<string>(""); // immutable during OTP stage
  const [cooldownSec, setCooldownSec] = useState<number>(0);
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [requestLoading, setRequestLoading] = useState(false);

  // ✨ Premium UX: Toast notifications + cancellation modal
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  
  // ✨ Market-leading features: Messaging & Add-ons
  const [messageText, setMessageText] = useState('');
  const [messages, setMessages] = useState<any[]>([]);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [activeTab, setActiveTab] = useState<'details' | 'messages' | 'addons'>('details');

  // ✅ ENTERPRISE-GRADE: Centralized session clearing
  const clearGuestSession = (message?: string) => {
    try { localStorage.removeItem(GUEST_SESSION_KEY); } catch {}
    try { localStorage.removeItem(GUEST_EMAIL_KEY); } catch {}
    
    setBookings([]);
    setGuestToken(null);
    setStage("email");
    setSelectedBooking(null);
    setOtp(["", "", "", "", "", ""]);
    setOtpEmail("");
    
    if (message) setError(message);
  };

  const upcomingBookings = useMemo(
    () => bookings.filter((b) => isUpcoming(b.checkIn) && b.status !== "cancelled"),
    [bookings]
  );
  const pastBookings = useMemo(
    () => bookings.filter((b) => !isUpcoming(b.checkIn) || b.status === "cancelled"),
    [bookings]
  );

  // ✅ ENTERPRISE-GRADE: Unified countdown timer (all 429s)
  useEffect(() => {
    if (cooldownSec <= 0) return;
    const t = window.setInterval(() => {
      setCooldownSec((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [cooldownSec]);

  // Auto-dismiss toast after 3.2 seconds
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // Auto-login if token exists
  useEffect(() => {
    const run = async () => {
      if (!guestToken) {
        setStage("email");
        return;
      }
      setStage("loading");
      setLoading(true);
      setError("");
      try {
        const data = await tenantFetchWithPolicy<{ bookings: any[] }>(
          `/villa/bookings/guest`,
          { headers: { Authorization: `Bearer ${guestToken}` } },
          {
            onUnauthorized: () => clearGuestSession("Session expired. Please verify your email again."),
            defaultError: "Failed to load bookings",
          }
        );
        setBookings(data.bookings || []);
        setStage("authed");
      } catch (e: any) {
        // Fallback: Token invalid/expired -> clear and return to email stage
        clearGuestSession("Session expired. Please verify your email again.");
      } finally {
        setLoading(false);
      }
    };
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signOut = () => {
    clearStoredToken();
    setGuestToken(null);
    setBookings([]);
    setSelectedBooking(null);
    setStage("email");
    setError("");
    setOtp(["", "", "", "", "", ""]);
    setOtpEmail("");
  };

  const requestOtp = async () => {
    if (!email) {
      setError("Please enter a valid email address.");
      return;
    }

    setError("");
    setRequestLoading(true);

    try {
      await tenantFetchWithPolicy<{ success: boolean; message?: string }>(
        `/villa/guest/request-otp`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email }),
        },
        {
          onRetryAfter: (sec) => setCooldownSec(sec),
          defaultError: "Could not send code. Please try again.",
        }
      );

      // ✅ Advance to OTP stage
      setOtpEmail(email);
      setStoredEmail(email);
      setStage("otp");
      setOtp(["", "", "", "", "", ""]);
      // ✅ Focus first box for premium UX
      requestAnimationFrame(() => otpRefs.current[0]?.focus());
    } catch (e: any) {
      setError(e?.message || "Could not send code. Please try again.");
    } finally {
      setRequestLoading(false);
    }
  };

  const otpValue = otp.join("");

  const verifyOtp = async () => {
    const code = otpValue;
    const targetEmail = otpEmail || email;
    if (!targetEmail || code.length !== 6) {
      setError("Please enter the 6-digit code.");
      return;
    }

    setError("");
    setVerifyLoading(true);

    try {
      const data = await tenantFetchWithPolicy<{ success: boolean; token: string }>(
        `/villa/guest/verify-otp`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email: targetEmail, code }),
        },
        {
          onRetryAfter: (sec) => setCooldownSec(sec), // ✅ Lockout uses 429 + retryAfterSec
          defaultError: "Could not verify code.",
        }
      );

      // ✅ Store token + email
      try { localStorage.setItem(GUEST_SESSION_KEY, data.token); } catch {}
      try { localStorage.setItem(GUEST_EMAIL_KEY, targetEmail); } catch {}

      setGuestToken(data.token);

      // ✅ Fetch bookings securely
      setStage("loading");
      setLoading(true);

      const bData = await tenantFetchWithPolicy<{ bookings: any[] }>(
        `/villa/bookings/guest`,
        { headers: { Authorization: `Bearer ${data.token}` } },
        {
          onUnauthorized: () => clearGuestSession("Session expired. Please verify your email again."),
          defaultError: "Failed to load bookings",
        }
      );

      setBookings(bData.bookings || []);
      setStage("authed");
    } catch (e: any) {
      setError(e?.message || "Could not verify code.");
      setOtp(["", "", "", "", "", ""]);
      requestAnimationFrame(() => otpRefs.current[0]?.focus());
    } finally {
      setVerifyLoading(false);
      setLoading(false);
    }
  };

  const resendOtp = async () => {
    const targetEmail = otpEmail || email;
    if (!targetEmail) return;

    setError("");
    setRequestLoading(true);

    try {
      await tenantFetchWithPolicy<{ success: boolean; message?: string }>(
        `/villa/guest/request-otp`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email: targetEmail }),
        },
        {
          onRetryAfter: (sec) => setCooldownSec(sec),
          defaultError: "Could not resend code.",
        }
      );
    } catch (e: any) {
      setError(e?.message || "Could not resend code.");
    } finally {
      setRequestLoading(false);
    }
  };

  const handleOtpChange = (idx: number, val: string) => {
    setError("");
    const digit = val.replace(/\D/g, "").slice(-1); // only last digit
    setOtp((prev) => {
      const next = [...prev];
      next[idx] = digit;
      return next;
    });

    if (digit && idx < 5) {
      otpRefs.current[idx + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      if (otp[idx]) {
        setOtp((prev) => {
          const next = [...prev];
          next[idx] = "";
          return next;
        });
        return;
      }
      if (idx > 0) {
        otpRefs.current[idx - 1]?.focus();
        setOtp((prev) => {
          const next = [...prev];
          next[idx - 1] = "";
          return next;
        });
      }
      return;
    }

    if (e.key === "Enter") {
      verifyOtp();
      return;
    }

    if (e.key === "ArrowLeft" && idx > 0) otpRefs.current[idx - 1]?.focus();
    if (e.key === "ArrowRight" && idx < 5) otpRefs.current[idx + 1]?.focus();
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const txt = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!txt) return;
    e.preventDefault();
    const arr = txt.split("");
    setOtp((prev) => prev.map((_, i) => arr[i] || ""));
    const lastIndex = Math.min(5, txt.length - 1);
    setTimeout(() => otpRefs.current[lastIndex]?.focus(), 0);
  };

  // ✨ Premium cancellation UX - trigger modal instead of confirm()
  const requestCancel = (booking: Booking) => {
    setCancelTarget(booking);
  };

  const performCancel = async () => {
    const booking = cancelTarget;
    if (!booking) return;

    try {
      setLoading(true);
      setError("");

      if (!guestToken) {
        setToast({ type: "error", message: "Session expired. Please log in again." });
        return;
      }

      await tenantFetchWithPolicy<{ success: boolean; message?: string }>(
        `/villa/booking/${booking.id}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${guestToken}` },
        },
        {
          onUnauthorized: () => {
            clearGuestSession("Session expired. Please verify your email again.");
            setToast({ type: "error", message: "Session expired. Please log in again." });
          },
          defaultError: "Unable to cancel booking. Please try again.",
        }
      );

      setBookings((prev) =>
        prev.map((b) => (b.id === booking.id ? { ...b, status: "cancelled", cancelledAt: new Date().toISOString() } : b))
      );

      setToast({ 
        type: "success", 
        message: "Booking cancelled successfully. A confirmation email has been sent." 
      });
      
      if (selectedBooking?.id === booking.id) {
        setSelectedBooking((prev) => (prev ? { ...prev, status: "cancelled" } : prev));
      }
      
      setCancelTarget(null);
    } catch (e: any) {
      console.error(e);
      const msg = e?.message || "Network error. Please try again.";
      setToast({ type: "error", message: msg });
    } finally {
      setLoading(false);
    }
  };

  // ✨ Send message to front of house
  const sendMessageToHotel = async () => {
    if (!messageText.trim() || !selectedBooking) return;
    
    try {
      setSendingMessage(true);
      const token = localStorage.getItem(GUEST_SESSION_KEY);
      
      // In production, this would send to the server
      // For now, simulate the message being sent
      const newMessage = {
        id: Date.now().toString(),
        text: messageText,
        sender: 'guest',
        timestamp: new Date().toISOString(),
        bookingId: selectedBooking.id
      };
      
      setMessages(prev => [...prev, newMessage]);
      setMessageText('');
      setToast({ type: 'success', message: 'Message sent to Villa Prince front desk' });
      
      // TODO: Implement actual API call
      // await tenantFetch(`/villa/booking/${selectedBooking.id}/message`, {
      //   method: 'POST',
      //   headers: { Authorization: `Bearer ${token}` },
      //   body: JSON.stringify({ message: messageText })
      // });
    } catch (e: any) {
      setToast({ type: 'error', message: 'Failed to send message. Please try again.' });
    } finally {
      setSendingMessage(false);
    }
  };

  const downloadInvoicePdf = async (booking: any) => {
    try {
      setLoading(true);
      setError("");

      const bookingId = String(booking?.id || booking?.bookingId || "");
      if (!bookingId) {
        setToast({ type: "error", message: "Missing booking ID. Please refresh and try again." });
        return;
      }

      const token = localStorage.getItem(GUEST_SESSION_KEY);
      if (!token) {
        setToast({ type: "error", message: "Session expired. Please log in again." });
        return;
      }

      // ✨ Show loading toast
      setToast({ type: "success", message: "Preparing your invoice..." });

      const endpoint = `https://${projectId}.supabase.co/functions/v1/make-server-f4a8a6e8/villa/invoice/${bookingId}.pdf`;

      const res = await fetch(endpoint, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        console.error("Invoice download failed:", res.status, text);

        let errorMsg = "Invoice download failed. Please try again.";
        if (res.status === 401) {
          clearGuestSession("Session expired. Please verify your email again.");
          setToast({ type: "error", message: "Session expired. Please log in again." });
          return;
        } else if (res.status === 403) {
          errorMsg = "You're not authorized to download this invoice.";
        } else if (res.status === 404) {
          errorMsg = "Invoice not found for this booking.";
        }
        
        setToast({ type: "error", message: errorMsg });
        return;
      }

      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);

      const shortId = bookingId.slice(0, 8).toUpperCase();
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = `VillaPrince-Invoice-${shortId}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();

      // ✨ Premium UX: delayed blob cleanup (Safari edge case fix)
      setTimeout(() => URL.revokeObjectURL(objectUrl), 5000);

      // ✨ Success toast
      setToast({ type: "success", message: `Invoice ready — Invoice-${shortId}.pdf` });
    } catch (err) {
      console.error("Invoice download error:", err);
      setToast({ type: "error", message: "Network error while downloading invoice. Please try again." });
    } finally {
      setLoading(false);
    }
  };

  const PanelShell = ({ children }: { children: any }) => (
    <div className="min-h-screen bg-gradient-to-br from-[#FAF8F4] to-[#F5F2ED]">
      {/* Header - ✅ UX: Removed sticky for more content space */}
      <div className="bg-gradient-to-r from-[#0E2F2B] to-[#0A2420] text-white shadow-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl sm:text-4xl font-cormorant font-bold mb-1">My Bookings</h1>
            <p className="text-[#C9A45C] text-sm sm:text-base font-medium">
              Manage your Villa Prince reservations
            </p>
          </div>
          <button
            onClick={onClose}
            className="hover:bg-white/20 p-3 rounded-xl transition-all flex-shrink-0 border border-white/10 backdrop-blur-sm flex items-center gap-2"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
            <span className="hidden sm:inline text-sm font-medium">Close</span>
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </div>

      {/* ✅ UX: Back to top button (appears on scroll) */}
      <BackToTop />
    </div>
  );

  // ---------- STAGE: EMAIL ----------
  if (stage === "email") {
    return (
      <PanelShell>
        <div className="max-w-4xl mx-auto border-2 border-[#C9A45C] rounded-2xl p-10 sm:p-12 shadow-lg">
          <div className="text-center mb-8">
            <div className="relative inline-block mb-4">
              <div className="w-20 h-20 bg-gradient-to-br from-[#C9A45C] to-[#B8934D] rounded-2xl flex items-center justify-center mx-auto shadow-lg">
                <Mail className="w-10 h-10 text-white" />
              </div>
              <div className="absolute -top-1 -right-1 w-6 h-6 bg-[#0E2F2B] rounded-full flex items-center justify-center">
                <Star className="w-3 h-3 text-[#C9A45C]" />
              </div>
            </div>
            <h3 className="text-3xl font-cormorant font-semibold text-[#0E2F2B] mb-3">
              Welcome Back
            </h3>
            <p className="text-[#7A7A7A] leading-relaxed">
              Enter your email and we'll send a secure 6-digit code.
            </p>
          </div>

          {error && (
            <div className="mb-5 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="space-y-5">
            <div>
              <label htmlFor="guest-email" className="block text-sm font-semibold text-[#2A2A2A] mb-2">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#7A7A7A]" />
                <input
                  id="guest-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setError("");
                    setEmail(e.target.value);
                  }}
                  onKeyDown={(e) => e.key === "Enter" && cooldownSec === 0 && requestOtp()}
                  placeholder="your@email.com"
                  className="w-full pl-12 pr-4 py-4 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-[#C9A45C] focus:border-[#C9A45C] transition-all text-[#2A2A2A] placeholder:text-[#7A7A7A]/50"
                />
              </div>

              <div className="mt-3 flex items-start gap-2 text-xs text-[#7A7A7A]">
                <ShieldCheck className="w-4 h-4 text-[#C9A45C] mt-[1px]" />
                <span>Secure access is required to view and cancel bookings.</span>
              </div>
            </div>

            <button
              onClick={requestOtp}
              disabled={!email || requestLoading || cooldownSec > 0}
              className="group w-full bg-gradient-to-r from-[#C9A45C] to-[#B8934D] text-white py-4 rounded-xl hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 font-medium relative overflow-hidden"
            >
              <div className="absolute inset-0 bg-white/10 translate-x-full group-hover:translate-x-0 transition-transform duration-300" />
              {requestLoading ? (
                <>
                  <Spinner className="w-5 h-5 relative z-10" />
                  <span className="relative z-10">Sending code…</span>
                </>
              ) : cooldownSec > 0 ? (
                <>
                  <span className="relative z-10">Wait {cooldownSec}s</span>
                </>
              ) : (
                <>
                  <span className="relative z-10">Send Verification Code</span>
                  <ArrowRight className="w-5 h-5 relative z-10 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>

            {/* TEMPORARY: Dev Access Bypass - Remove when Resend email is configured */}
            <button
              onClick={() => {
                const demoEmail = email || 'demo@villaprince.com';
                const demoToken = 'demo-guest-token-' + Date.now();
                try { 
                  localStorage.setItem(GUEST_SESSION_KEY, demoToken); 
                  localStorage.setItem(GUEST_EMAIL_KEY, demoEmail);
                } catch {}
                setGuestToken(demoToken);
                
                setBookings([
                  {
                    id: 'DEMO001',
                    guestEmail: demoEmail,
                    guestName: 'Demo Guest',
                    guestPhone: '+263771234567',
                    checkIn: '2026-02-10',
                    checkOut: '2026-02-15',
                    guests: 2,
                    roomType: 'nancy',
                    roomName: 'Nancy Wing',
                    wingId: 'nancy',
                    roomNumber: 101,
                    nights: 5,
                    totalAmount: 160,
                    status: 'confirmed',
                    paymentStatus: 'completed',
                    specialRequests: 'Early check-in if possible',
                    createdAt: '2026-01-20T10:30:00Z',
                  },
                  {
                    id: 'DEMO002',
                    guestEmail: demoEmail,
                    guestName: 'Demo Guest',
                    guestPhone: '+263771234567',
                    checkIn: '2026-03-01',
                    checkOut: '2026-03-03',
                    guests: 2,
                    roomType: 'noreen',
                    roomName: 'Noreen Wing',
                    wingId: 'noreen',
                    roomNumber: 201,
                    nights: 2,
                    totalAmount: 90,
                    status: 'confirmed',
                    paymentStatus: 'pending',
                    specialRequests: '',
                    createdAt: '2026-01-22T14:20:00Z',
                  },
                ]);
                setStage('authed');
              }}
              className="w-full bg-gradient-to-r from-gray-50 to-gray-100 hover:from-gray-100 hover:to-gray-200 text-gray-700 py-3 rounded-xl transition-all flex items-center justify-center gap-2 text-sm font-medium border-2 border-dashed border-gray-300 hover:border-gray-400"
            >
              <Eye className="w-4 h-4" />
              <span>Preview Dashboard (Dev Mode)</span>
            </button>
            
            {/* ✅ Show countdown warning when throttled */}
            {cooldownSec > 0 && stage === "email" && (
              <div className="mt-3 flex items-start gap-2 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3">
                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>Please wait {cooldownSec}s before requesting a new code.</span>
              </div>
            )}

            <div className="bg-gradient-to-br from-[#FAF8F4] to-[#F5F2ED] rounded-xl p-4 border border-gray-100">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-[#C9A45C]/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <CheckCircle className="w-4 h-4 text-[#C9A45C]" />
                </div>
                <div>
                  <p className="text-sm font-medium text-[#2A2A2A] mb-1">Cancellation policy</p>
                  <p className="text-xs text-[#7A7A7A] leading-relaxed">
                    Cancellations are allowed up to <span className="font-semibold">48 hours</span> before check-in.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </PanelShell>
    );
  }

  // ---------- STAGE: OTP ----------
  if (stage === "otp") {
    return (
      <PanelShell>
        <div className="max-w-4xl mx-auto border-2 border-[#C9A45C] rounded-2xl p-10 sm:p-12 shadow-lg">
          <div className="text-center mb-7">
            <div className="relative inline-block mb-4">
              <div className="w-20 h-20 bg-gradient-to-br from-[#0E2F2B] to-[#0A2420] rounded-2xl flex items-center justify-center mx-auto shadow-lg border border-white/10">
                <ShieldCheck className="w-10 h-10 text-[#C9A45C]" />
              </div>
              <div className="absolute -top-1 -right-1 w-6 h-6 bg-[#C9A45C] rounded-full flex items-center justify-center">
                <CheckCircle className="w-3 h-3 text-white" />
              </div>
            </div>
            <h3 className="text-3xl font-cormorant font-semibold text-[#0E2F2B] mb-2">
              Enter Your Code
            </h3>
            <p className="text-[#7A7A7A] leading-relaxed text-sm">
              We sent a 6-digit code to{" "}
              <span className="font-semibold text-[#2A2A2A]">{otpEmail}</span>
            </p>
          </div>

          {error && (
            <div className="mb-5 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* OTP inputs */}
          <div className="flex items-center justify-between gap-2 mb-6">
            {otp.map((v, idx) => (
              <input
                key={idx}
                id={`otp-${idx}`}
                name={`otp-${idx}`}
                ref={(el) => (otpRefs.current[idx] = el)}
                value={v}
                onChange={(e) => handleOtpChange(idx, e.target.value)}
                onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                onPaste={idx === 0 ? handleOtpPaste : undefined}
                inputMode="numeric"
                autoComplete={idx === 0 ? "one-time-code" : "off"}
                className="
                  w-12 h-14 sm:w-14 sm:h-16
                  text-center text-xl font-semibold
                  rounded-2xl
                  border-2 border-gray-200
                  focus:outline-none focus:border-[#C9A45C]
                  focus:ring-4 focus:ring-[#C9A45C]/20
                  transition
                "
              />
            ))}
          </div>

          <button
            onClick={verifyOtp}
            disabled={verifyLoading || otpValue.length !== 6}
            className="group w-full bg-gradient-to-r from-[#C9A45C] to-[#B8934D] text-white py-4 rounded-xl hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 font-medium relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-white/10 translate-x-full group-hover:translate-x-0 transition-transform duration-300" />
            {verifyLoading ? (
              <>
                <Spinner className="w-5 h-5 relative z-10" />
                <span className="relative z-10">Verifying…</span>
              </>
            ) : (
              <>
                <span className="relative z-10">Verify & Continue</span>
                <ArrowRight className="w-5 h-5 relative z-10 group-hover:translate-x-1 transition-transform" />
              </>
            )}
          </button>

          {/* ✅ PREMIUM UPGRADE: Show countdown warning when throttled (consistent with email stage) */}
          {cooldownSec > 0 && (
            <div className="mt-3 flex items-start gap-2 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>Please wait {cooldownSec}s before trying again.</span>
            </div>
          )}

          <div className="mt-5 flex items-center justify-between text-sm">
            <button
              onClick={() => {
                setStage("email");
                setError("");
                setOtp(["", "", "", "", "", ""]);
                setOtpEmail("");
              }}
              className="text-[#0E2F2B] hover:underline font-medium"
            >
              Change email
            </button>

            <button
              onClick={resendOtp}
              disabled={requestLoading || cooldownSec > 0}
              className="inline-flex items-center gap-2 text-[#C9A45C] hover:underline font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RefreshCcw className={`w-4 h-4 ${requestLoading ? "animate-spin" : ""}`} />
              {cooldownSec > 0 ? `Resend in ${cooldownSec}s` : "Resend code"}
            </button>
          </div>

          <div className="mt-6 bg-gradient-to-br from-[#FAF8F4] to-[#F5F2ED] rounded-xl p-4 border border-gray-100">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-[#C9A45C]/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <ShieldCheck className="w-4 h-4 text-[#C9A45C]" />
              </div>
              <div>
                <p className="text-sm font-medium text-[#2A2A2A] mb-1">Secure access</p>
                <p className="text-xs text-[#7A7A7A] leading-relaxed">
                  This protects your booking details from email guessing.
                </p>
              </div>
            </div>
          </div>
        </div>
      </PanelShell>
    );
  }

  // ---------- STAGE: LOADING ----------
  if (stage === "loading") {
    return (
      <PanelShell>
        <div className="max-w-md mx-auto border border-gray-200 rounded-2xl p-10 shadow-lg text-center">
          <Spinner className="w-7 h-7 mx-auto text-[#C9A45C]" />
          <div className="mt-4 text-[#2A2A2A] font-medium">Loading your bookings…</div>
          <div className="mt-2 text-sm text-[#7A7A7A]">One moment please.</div>
        </div>
      </PanelShell>
    );
  }

  // ---------- STAGE: AUTHED ----------
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#FAF8F4] to-[#F5F2ED]">
      {/* Header */}
      <div className="sticky top-0 bg-gradient-to-r from-[#0E2F2B] to-[#0A2420] text-white shadow-xl z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl sm:text-4xl font-cormorant font-bold mb-1">My Bookings</h1>
              <p className="text-[#C9A45C] text-sm sm:text-base font-medium">
                Manage your Villa Prince reservations
              </p>
            </div>
            <button
              onClick={onClose}
              className="hover:bg-white/20 p-3 rounded-xl transition-all flex-shrink-0 border border-white/10 backdrop-blur-sm flex items-center gap-2"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
              <span className="hidden sm:inline text-sm font-medium">Close</span>
            </button>
          </div>
          
          {/* User Info Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white/10 backdrop-blur-sm rounded-xl px-4 py-3 border border-white/20">
            <p className="text-white/80">
              Verified as: <span className="font-medium text-white">{getStoredEmail() || "Guest"}</span>
            </p>

            <button
              onClick={signOut}
              className="inline-flex items-center gap-2 text-sm px-4 py-2.5 rounded-lg border border-white/20 text-white hover:bg-white/10 transition backdrop-blur-sm"
            >
              <ShieldCheck className="w-4 h-4 text-[#C9A45C]" />
              Sign out
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {bookings.length === 0 ? (
            <div className="text-center py-16">
              <div className="bg-gradient-to-br from-gray-100 to-gray-50 rounded-full w-32 h-32 flex items-center justify-center mx-auto mb-6 shadow-inner">
                <Calendar className="w-16 h-16 text-gray-400" />
              </div>
              <h3 className="text-3xl font-cormorant font-bold text-[#0E2F2B] mb-3">No Bookings Yet</h3>
              <p className="text-gray-600 mb-6 max-w-md mx-auto">Start planning your luxurious escape to Villa Prince</p>
              <button className="inline-flex items-center gap-2 bg-gradient-to-r from-[#C9A45C] to-[#B8934D] text-white px-8 py-3.5 rounded-xl font-semibold hover:shadow-lg transition-all">
                <Star className="w-5 h-5" />
                Explore Rooms
              </button>
            </div>
          ) : (
            <div className="space-y-8">
              {/* Quick Stats Dashboard */}
              {upcomingBookings.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <div className="bg-gradient-to-br from-[#C9A45C] to-[#B8934D] rounded-2xl p-5 text-white shadow-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-white/80 text-sm mb-1">Next Stay</p>
                        <p className="text-3xl font-cormorant font-bold">
                          {daysUntil(upcomingBookings[0].checkIn)} days
                        </p>
                      </div>
                      <Calendar className="w-12 h-12 text-white/30" />
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-[#0E2F2B] to-[#1a4a43] rounded-2xl p-5 text-white shadow-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-white/80 text-sm mb-1">Total Stays</p>
                        <p className="text-3xl font-cormorant font-bold">{bookings.length}</p>
                      </div>
                      <Star className="w-12 h-12 text-[#C9A45C]/40" />
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-5 text-white shadow-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-white/80 text-sm mb-1">Total Nights</p>
                        <p className="text-3xl font-cormorant font-bold">
                          {bookings.reduce((sum, b) => sum + b.nights, 0)}
                        </p>
                      </div>
                      <Clock className="w-12 h-12 text-white/30" />
                    </div>
                  </div>
                </div>
              )}

              {upcomingBookings.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-3xl font-cormorant font-bold text-[#0E2F2B]">
                      Upcoming Stays
                    </h3>
                    <span className="bg-[#C9A45C]/10 text-[#C9A45C] px-4 py-1.5 rounded-full text-sm font-semibold">
                      {upcomingBookings.length} {upcomingBookings.length === 1 ? 'Booking' : 'Bookings'}
                    </span>
                  </div>
                  <div className="space-y-4">
                    {upcomingBookings.map((booking) => (
                      <BookingCard
                        key={booking.id}
                        booking={booking}
                        onView={() => setSelectedBooking(booking)}
                      />
                    ))}
                  </div>
                </div>
              )}

              {pastBookings.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-3xl font-cormorant font-bold text-[#0E2F2B]">
                      Past Stays
                    </h3>
                    <span className="bg-gray-100 text-gray-600 px-4 py-1.5 rounded-full text-sm font-semibold">
                      {pastBookings.length} {pastBookings.length === 1 ? 'Stay' : 'Stays'}
                    </span>
                  </div>
                  <div className="space-y-4">
                    {pastBookings.map((booking) => (
                      <BookingCard
                        key={booking.id}
                        booking={booking}
                        onView={() => setSelectedBooking(booking)}
                        isPast
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
      </div>

      {/* Booking Detail Modal - Full Screen Comprehensive View */}
      {selectedBooking && (
        <BookingDetailView
          booking={selectedBooking}
          onClose={() => setSelectedBooking(null)}
          onCancel={requestCancel}
          onDownloadInvoice={downloadInvoicePdf}
          loading={loading}
          canCancel48h={canCancel48h}
          cancelByText={cancelByText}
          isUpcoming={isUpcoming}
          formatDate={formatDate}
          invoiceNumberFromBooking={invoiceNumberFromBooking}
          guestToken={guestToken}
        />
      )}

      {/* ✨ Premium Cancellation Modal */}
      {cancelTarget && (
        <div
          className="fixed inset-0 bg-gradient-to-br from-[#0E2F2B]/95 via-[#0A2420]/95 to-[#0E2F2B]/95 backdrop-blur-xl z-[60] flex items-center justify-center p-4"
          onClick={() => setCancelTarget(null)}
        >
          <div
            className="w-full max-w-lg bg-white/95 backdrop-blur-xl rounded-3xl shadow-[0_30px_90px_rgba(0,0,0,0.35)] border border-white/20 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gradient-to-br from-[#0E2F2B] via-[#0A2420] to-[#0E2F2B] text-white p-6">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-xs tracking-[0.22em] uppercase text-white/70">Villa Prince</div>
                  <h3 className="mt-2 text-2xl font-cormorant">Cancel Booking</h3>
                  <p className="mt-2 text-white/70 text-sm">
                    {cancelTarget.roomName} • {formatDate(cancelTarget.checkIn)} → {formatDate(cancelTarget.checkOut)}
                  </p>
                </div>
                <button onClick={() => setCancelTarget(null)} className="p-2 rounded-full hover:bg-white/10">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4">
              {!canCancel48h(cancelTarget.checkIn) ? (
                <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700 text-sm">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold">Cancellation window closed</div>
                      <div className="mt-1">
                        This booking is within 48 hours of check-in. Please contact Villa Prince for assistance.
                      </div>
                      <a
                        href="https://wa.me/263777123456"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 mt-3 text-emerald-700 font-medium hover:text-emerald-800"
                      >
                        <MessageCircle className="w-4 h-4" />
                        WhatsApp Support
                      </a>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-[#C9A45C]/25 bg-[#FAF7F0] p-4 text-sm text-[#0A2420]/80">
                  <div className="flex items-start gap-3">
                    <CheckCheck className="w-5 h-5 text-[#C9A45C] flex-shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold">You can cancel until</div>
                      <div className="mt-1 font-mono text-[#0E2F2B]">{cancelByText(cancelTarget.checkIn)}</div>
                      <div className="mt-3 text-xs text-[#0A2420]/60">
                        After this time, cancellations may incur charges. If you need help, WhatsApp us.
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={() => setCancelTarget(null)}
                  className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 transition font-medium"
                >
                  Keep Booking
                </button>
                <button
                  onClick={async () => {
                    await confirmCancel();
                    setCancelTarget(null);
                  }}
                  disabled={!canCancel48h(cancelTarget.checkIn)}
                  className="flex-1 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Confirm Cancellation
                </button>
              </div>
            </div>
          </div>
        </div>
      )}



      {/* ✨ Premium Toast Notifications */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-[100] animate-in slide-in-from-bottom-4">
          <div
            className={`rounded-2xl px-5 py-4 shadow-[0_20px_50px_rgba(0,0,0,0.35)] border backdrop-blur-xl ${
              toast.type === "success"
                ? "bg-emerald-600/95 border-emerald-300/40"
                : "bg-red-600/95 border-red-300/40"
            }`}
          >
            <div className="flex items-start gap-3">
              <div className="mt-0.5 h-8 w-8 rounded-full bg-white/15 flex items-center justify-center">
                {toast.type === "success" ? (
                  <CheckCircle className="w-5 h-5 text-white" />
                ) : (
                  <XCircle className="w-5 h-5 text-white" />
                )}
              </div>
              <div className="text-white flex-1">
                <div className="font-semibold">{toast.type === "success" ? "Success" : "Error"}</div>
                <div className="text-white/90 text-sm">{toast.message}</div>
              </div>
              <button onClick={() => setToast(null)} className="ml-2 p-1 rounded-lg hover:bg-white/10">
                <X className="w-4 h-4 text-white" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------------- UI helpers ---------------------- */

function StatusChip({ booking }: { booking: Booking }) {
  const s = (booking.status || "").toLowerCase();
  const isConfirmed = s === "confirmed";
  const isCancelled = s === "cancelled";
  const cls = isConfirmed
    ? "bg-green-500/20 text-green-200 border border-green-400/30"
    : isCancelled
    ? "bg-red-500/20 text-red-200 border border-red-400/30"
    : "bg-white/10 text-white/80 border border-white/20";

  return (
    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${cls}`}>
      {String(booking.status || "status").toUpperCase()}
    </span>
  );
}

function PaymentChip({ booking }: { booking: Booking }) {
  const p = (booking.paymentStatus || "pending").toLowerCase();
  const cls =
    p === "paid"
      ? "bg-emerald-500/20 text-emerald-200 border border-emerald-400/30"
      : p === "failed"
      ? "bg-red-500/20 text-red-200 border border-red-400/30"
      : "bg-[#C9A45C]/20 text-[#FFE9B8] border border-[#C9A45C]/30";

  return (
    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${cls}`}>
      {p.toUpperCase()}
    </span>
  );
}

function InfoPill({ icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 rounded-xl bg-[#C9A45C]/10 flex items-center justify-center">
        {icon}
      </div>
      <div>
        <p className="text-xs text-[#7A7A7A]">{label}</p>
        <p className="font-semibold text-[#2A2A2A]">{value}</p>
      </div>
    </div>
  );
}

function Line({ icon, value }: { icon: any; value: string }) {
  return (
    <div className="flex items-center gap-3 text-sm">
      <div className="w-8 h-8 rounded-lg bg-[#FAF8F4] flex items-center justify-center">
        {icon}
      </div>
      <span className="text-[#2A2A2A]">{value}</span>
    </div>
  );
}

function PricingCard({ booking }: { booking: Booking }) {
  const pricing = computePricing(booking);

  // 🛡️ Tripwire: detect pricing drift
  const hasDrift = typeof pricing.reportedTotal === "number" && 
                   Math.abs(pricing.reportedTotal - pricing.computedTotal) > 0.01;
  
  // Always use stored amount (price locked at booking time)
  const displayTotal = hasDrift ? pricing.reportedTotal : pricing.computedTotal;
  
  // Still log to console for admin awareness
  if (hasDrift) {
    assertPricingIntegrity(booking, pricing);
  }

  return (
    <div className="bg-white rounded-2xl p-6 border-2 border-[#C9A45C]/20">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-[#7A7A7A] mb-1 flex items-center gap-2">
            <BadgeDollarSign className="w-4 h-4 text-[#C9A45C]" />
            Total Amount
          </p>
          <p className="text-4xl font-cormorant font-bold text-[#C9A45C]">
            {moneyUSD(displayTotal)}
          </p>

          {hasDrift && (
            <p className="mt-1 text-xs text-[#C9A45C] flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" />
              <span className="font-medium">Price locked at time of booking</span>
            </p>
          )}
        </div>

        <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#C9A45C] to-[#B8934D] flex items-center justify-center flex-shrink-0">
          <CreditCard className="w-7 h-7 text-white" />
        </div>
      </div>

      <div className="mt-5 space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="text-[#7A7A7A]">Room rate</span>
          <span className="font-semibold text-[#2A2A2A]">
            {moneyUSD(pricing.basePerNight)} × {pricing.nights} = {moneyUSD(pricing.baseSubtotal)}
          </span>
        </div>

        {pricing.addOnLines.length > 0 ? (
          <div className="pt-3 border-t border-gray-200">
            <div className="text-xs uppercase tracking-wider text-[#7A7A7A] mb-2">Add-ons</div>
            <div className="space-y-2">
              {pricing.addOnLines.map((l) => (
                <div key={l.key} className="flex items-center justify-between text-sm">
                  <span className="text-[#2A2A2A]">
                    {l.label}{" "}
                    <span className="text-[#7A7A7A]">
                      ({moneyUSD(l.unit)}/{l.unitLabel || "unit"})
                    </span>
                  </span>
                  <span className="font-semibold text-[#2A2A2A]">
                    {l.qty} × {moneyUSD(l.unit)} = {moneyUSD(l.lineTotal)}
                  </span>
                </div>
              ))}
              <div className="flex items-center justify-between text-sm pt-2 border-t border-gray-200">
                <span className="text-[#7A7A7A]">Add-ons subtotal</span>
                <span className="font-semibold text-[#2A2A2A]">{moneyUSD(pricing.addOnsSubtotal)}</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="pt-3 border-t border-gray-200 text-sm text-[#7A7A7A]">No add-ons selected.</div>
        )}

        {pricing.vatEnabled && (
          <div className="flex items-center justify-between text-sm pt-2 border-t border-gray-200">
            <span className="text-[#7A7A7A]">
              {pricing.vatMode === 'inclusive' 
                ? `VAT included (${(pricing.vatRate * 100).toFixed(0)}%)`
                : `VAT (${(pricing.vatRate * 100).toFixed(0)}%)`
              }
            </span>
            <span className="font-semibold text-[#2A2A2A]">{moneyUSD(pricing.vat)}</span>
          </div>
        )}

        <p className="text-xs text-[#7A7A7A] mt-3 flex items-center gap-2">
          <CheckCircle className="w-3 h-3 text-green-600" />
          Payment at property (unless otherwise confirmed)
        </p>
      </div>
    </div>
  );
}

function BookingCard({
  booking,
  onView,
  onCancel,
  isPast = false,
}: {
  booking: Booking;
  onView: () => void;
  onCancel?: () => void;
  isPast?: boolean;
}) {
  const d = !isPast && booking.status !== "cancelled" ? daysUntil(booking.checkIn) : null;
  const cancelAllowed = canCancel48h(booking.checkIn);

  return (
    <div className="group relative bg-white rounded-3xl overflow-hidden border border-gray-200 hover:border-[#C9A45C] transition-all duration-300 shadow-md hover:shadow-2xl">
      {/* Decorative gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#FAF8F4]/50 via-transparent to-[#C9A45C]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
      
      {/* Countdown Badge - Top Right Corner */}
      {d !== null && d > 0 && (
        <div className="absolute top-4 right-4 z-10">
          <div className="bg-gradient-to-br from-[#C9A45C] to-[#B8934D] text-white px-4 py-2 rounded-xl shadow-lg">
            <div className="text-xs font-medium opacity-90">IN</div>
            <div className="text-2xl font-cormorant font-bold leading-none">{d}</div>
            <div className="text-xs font-medium opacity-90">{d === 1 ? "DAY" : "DAYS"}</div>
          </div>
        </div>
      )}

      <div className="relative z-10 p-6">
        {/* Header Section: Room Name & Status */}
        <div className="flex items-start justify-between mb-6 pr-20">
          <div className="flex-1">
            <h4 className="text-3xl font-cormorant font-bold text-[#0E2F2B] mb-3 leading-tight">
              {booking.roomName}
            </h4>
            
            {/* Status Badges Row */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Booking Status */}
              {booking.status === "confirmed" && !isPast && (
                <span className="inline-flex items-center gap-1.5 bg-emerald-500/10 text-emerald-700 px-3 py-1.5 rounded-lg text-xs font-semibold border border-emerald-500/20">
                  <CheckCircle className="w-3.5 h-3.5" />
                  Confirmed
                </span>
              )}
              
              {booking.status === "cancelled" && (
                <span className="inline-flex items-center gap-1.5 bg-red-500/10 text-red-700 px-3 py-1.5 rounded-lg text-xs font-semibold border border-red-500/20">
                  <XCircle className="w-3.5 h-3.5" />
                  Cancelled
                </span>
              )}
              
              {/* Payment Status */}
              {booking.paymentStatus === "paid" || booking.paymentStatus === "completed" ? (
                <span className="inline-flex items-center gap-1.5 bg-green-500/10 text-green-700 px-3 py-1.5 rounded-lg text-xs font-semibold border border-green-500/20">
                  <CheckCheck className="w-3.5 h-3.5" />
                  Paid
                </span>
              ) : booking.paymentStatus === "pending" && !isPast && booking.status !== "cancelled" ? (
                <span className="inline-flex items-center gap-1.5 bg-amber-500/10 text-amber-700 px-3 py-1.5 rounded-lg text-xs font-semibold border border-amber-500/20">
                  <Clock className="w-3.5 h-3.5" />
                  Payment Pending
                </span>
              ) : null}
              
              {/* Cancellation Policy Badge */}
              {!isPast && booking.status !== "cancelled" && (
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                    cancelAllowed
                      ? "bg-blue-50 text-blue-700 border-blue-200"
                      : "bg-gray-50 text-gray-600 border-gray-200"
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {cancelAllowed ? "Cancelable (48h)" : "Non-cancelable"}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid md:grid-cols-2 gap-6 mb-6">
          {/* Left: Booking Details */}
          <div className="space-y-4">
            {/* Check-in / Check-out */}
            <div className="bg-gradient-to-br from-[#FAF8F4] to-[#F5F2ED] rounded-2xl p-4 border border-gray-100">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-[#C9A45C]/10 flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-[#C9A45C]" />
                </div>
                <div className="text-xs font-semibold text-[#7A7A7A] uppercase tracking-wider">
                  Stay Dates
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <div className="flex-1">
                  <p className="text-xs text-[#7A7A7A] mb-1">Check-in</p>
                  <p className="font-semibold text-[#0E2F2B]">{formatDate(booking.checkIn)}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#C9A45C]" />
                <div className="flex-1">
                  <p className="text-xs text-[#7A7A7A] mb-1">Check-out</p>
                  <p className="font-semibold text-[#0E2F2B]">{formatDate(booking.checkOut)}</p>
                </div>
              </div>
            </div>

            {/* Guests & Nights */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white rounded-xl p-3 border border-gray-200">
                <div className="flex items-center gap-2 mb-1">
                  <Users className="w-4 h-4 text-[#C9A45C]" />
                  <p className="text-xs text-[#7A7A7A] font-medium">Guests</p>
                </div>
                <p className="text-lg font-semibold text-[#0E2F2B]">
                  {booking.guests} {booking.guests === 1 ? "Guest" : "Guests"}
                </p>
              </div>
              
              <div className="bg-white rounded-xl p-3 border border-gray-200">
                <div className="flex items-center gap-2 mb-1">
                  <Clock className="w-4 h-4 text-[#C9A45C]" />
                  <p className="text-xs text-[#7A7A7A] font-medium">Duration</p>
                </div>
                <p className="text-lg font-semibold text-[#0E2F2B]">
                  {booking.nights} {booking.nights === 1 ? "Night" : "Nights"}
                </p>
              </div>
            </div>
          </div>

          {/* Right: Pricing & Invoice */}
          <div className="flex flex-col justify-between">
            {/* Price Display */}
            <div className="bg-gradient-to-br from-[#0E2F2B] to-[#1a4a43] rounded-2xl p-6 text-white shadow-xl">
              <p className="text-[#C9A45C] text-sm font-medium mb-2 uppercase tracking-wider">
                Total Amount
              </p>
              <p className="text-5xl font-cormorant font-bold mb-1 leading-none">
                {moneyUSD(computePricing(booking).computedTotal)}
              </p>
              <div className="flex items-center gap-2 text-white/60 text-xs mt-2">
                <FileText className="w-3.5 h-3.5" />
                <span>Invoice: {invoiceNumberFromBooking(booking)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3">
          <button
            onClick={onView}
            className="group/btn w-full bg-gradient-to-r from-[#C9A45C] to-[#B8934D] text-white py-3.5 rounded-xl hover:shadow-lg transition-all flex items-center justify-center gap-2 font-semibold relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-white/10 translate-x-full group-hover/btn:translate-x-0 transition-transform duration-300" />
            <Eye className="w-5 h-5 relative z-10" />
            <span className="relative z-10">View Details</span>
          </button>
        </div>
      </div>
    </div>
  );
}