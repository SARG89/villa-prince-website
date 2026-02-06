import { useState, useEffect } from "react";
import { Calendar, ExternalLink, Trash2, RefreshCw, Plus, CheckCircle, AlertCircle, Wifi, Loader2 } from "lucide-react";
import { projectId, publicAnonKey } from "../../utils/supabase/info";
import { useMemo } from "react";
import { safeFirstOr } from "../../utils/safeArrayAccess"; // ✅ Safe array access
import { adminGet, adminPost, adminDelete } from "../../utils/adminApi"; // ✅ FIX: Use admin API helpers with auto-refresh

const baseUrl = (projectId: string) =>
  `https://${projectId}.supabase.co/functions/v1/make-server-f4a8a6e8`;

const DEFAULT_ROOMS = ["nancy-1", "john-1", "oliver-1", "charlotte-1"];

export interface Feed {
  id: string;
  url: string;
  name: string;
  provider: "booking" | "airbnb" | "other";
  lastSync?: number;
  nextSync?: number;
}

interface AdminICalFeedsProps {
  roomIds?: string[];
}

export function AdminICalFeeds({ roomIds }: AdminICalFeedsProps) {
  const rooms = roomIds?.length ? roomIds : DEFAULT_ROOMS;
  const api = useMemo(() => baseUrl(projectId), [projectId]);

  // ✅ FIXED: Use safeFirstOr to prevent undefined[0] access during Figma hydration
  const [roomId, setRoomId] = useState<string>(() => 
    safeFirstOr(rooms, "nancy-1")
  );
  const [feeds, setFeeds] = useState<Feed[]>([]);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const [newUrl, setNewUrl] = useState("");
  const [newSource, setNewSource] = useState("booking");
  const [newLabel, setNewLabel] = useState("");
  const [error, setError] = useState("");

  async function loadFeeds() {
    setError("");
    setLoading(true);
    try {
      const data = await adminGet<{ feeds: Feed[] }>(
        `/villa/admin/ical/feeds/${encodeURIComponent(roomId)}`,
      );
      setFeeds(Array.isArray(data.feeds) ? data.feeds : []);
    } catch (e: any) {
      setError(e?.message || "Failed to load feeds.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadFeeds(); }, [roomId]);

  async function addFeed() {
    setError("");
    if (!newUrl.trim()) return setError("Please paste an iCal URL.");
    setLoading(true);
    try {
      await adminPost(
        `/villa/admin/ical/feeds/${encodeURIComponent(roomId)}`,
        {
          url: newUrl.trim(),
          source: newSource.trim(),   // booking, airbnb, etc
          label: newLabel.trim(),     // optional
        }
      );
      setNewUrl("");
      setNewLabel("");
      await loadFeeds();
    } catch (e: any) {
      setError(e?.message || "Failed to add feed.");
    } finally {
      setLoading(false);
    }
  }

  async function removeFeed(feedId: string) {
    setError("");
    setLoading(true);
    try {
      await adminDelete(
        `/villa/admin/ical/feeds/${encodeURIComponent(roomId)}/${encodeURIComponent(feedId)}`,
      );
      await loadFeeds();
    } catch (e: any) {
      setError(e?.message || "Failed to remove feed.");
    } finally {
      setLoading(false);
    }
  }

  async function syncRoom() {
    setError("");
    setSyncing(true);
    try {
      await adminPost(
        `/villa/admin/ical/sync/${encodeURIComponent(roomId)}`,
      );
      await loadFeeds();
    } catch (e: any) {
      setError(e?.message || "Sync failed.");
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto p-6">
      <h2 className="text-2xl font-cormorant font-semibold text-[#0E2F2B] mb-6">Channel Manager (iCal)</h2>

      {error && (
        <div className="mt-4 flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 p-3 text-amber-800">
          <AlertCircle className="w-4 h-4 mt-0.5" />
          <div className="text-sm">{error}</div>
        </div>
      )}

      <div className="mt-6 rounded-xl border border-gray-200 p-4 bg-white shadow-sm">
        <div className="flex flex-wrap gap-3 items-end justify-between">
          <div>
            <label className="block text-sm font-medium text-gray-700">Room</label>
            <select
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              className="mt-1 border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#C9A45C] focus:border-[#C9A45C]"
            >
              {rooms.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>

          <button
            onClick={syncRoom}
            disabled={syncing}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C9A45C] text-white disabled:opacity-50 hover:bg-[#C9A45C]/90 transition-colors"
          >
            {syncing ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            Sync this room
          </button>
        </div>

        <div className="mt-5">
          <div className="text-sm font-semibold text-gray-800">Connected feeds</div>

          {loading ? (
            <div className="mt-3 flex items-center gap-2 text-sm text-gray-600">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading…
            </div>
          ) : feeds.length === 0 ? (
            <div className="mt-3 text-sm text-gray-600">No feeds connected yet.</div>
          ) : (
            <div className="mt-3 space-y-2">
              {feeds.map((f) => (
                <div key={f.id} className="flex items-start justify-between gap-3 rounded-lg border border-gray-200 p-3 bg-gray-50">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-gray-900">
                      {f.label || `${(f.source || "source").toUpperCase()} feed`}
                    </div>
                    <div className="text-xs text-gray-600 break-all">{f.url}</div>
                    <div className="mt-1 text-xs text-gray-500">
                      Last sync: {f.lastSyncAt ? new Date(f.lastSyncAt).toLocaleString() : "never"}
                      {f.lastError ? <span className="text-red-600"> • Error: {f.lastError}</span> : null}
                    </div>
                  </div>

                  <button
                    onClick={() => removeFeed(f.id)}
                    className="inline-flex items-center gap-2 text-sm text-red-700 hover:underline"
                  >
                    <Trash2 className="w-4 h-4" />
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-6 border-t pt-5">
          <div className="text-sm font-semibold text-gray-800">Add a new iCal feed</div>

          <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700">Source</label>
              <select
                value={newSource}
                onChange={(e) => setNewSource(e.target.value)}
                className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#C9A45C] focus:border-[#C9A45C]"
              >
                <option value="booking">Booking.com</option>
                <option value="airbnb">Airbnb</option>
                <option value="vrbo">VRBO</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-gray-700">Label (optional)</label>
              <input
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#C9A45C] focus:border-[#C9A45C]"
                placeholder="e.g. Booking.com Nancy Room 1"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-gray-700">iCal URL</label>
              <input
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#C9A45C] focus:border-[#C9A45C]"
                placeholder="Paste .ics URL from Booking.com / Airbnb"
              />
            </div>
          </div>

          <button
            onClick={addFeed}
            disabled={loading}
            className="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0E2F2B] text-white disabled:opacity-50 hover:bg-[#0E2F2B]/90 transition-colors"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Add feed
          </button>
        </div>
      </div>
    </div>
  );
}