// /components/guest/BookingMessages.tsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Send } from "lucide-react";
import { tenantFetchJson } from "../../utils/tenantApi";

type Msg = {
  id: string;
  role: "guest" | "admin";
  text: string;
  createdAtMs: number;
};

export function BookingMessages(props: {
  projectId: string;
  guestToken: string;
  bookingId: string;
}) {
  const { projectId, guestToken, bookingId } = props;
  const api = useMemo(
    () => `https://${projectId}.supabase.co/functions/v1/make-server-f4a8a6e8/villa`,
    [projectId]
  );

  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const bottomRef = useRef<HTMLDivElement | null>(null);

  async function load() {
    setErr("");
    setLoading(true);
    try {
      const data = await tenantFetchJson<{ messages: Msg[] }>(
        `/villa/guest/messages/${encodeURIComponent(bookingId)}`,
        { headers: { Authorization: `Bearer ${guestToken}` } }
      );
      setItems(Array.isArray(data.messages) ? data.messages : []);
      requestAnimationFrame(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }));
    } catch (e: any) {
      setErr(e?.message || "Failed to load messages.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [bookingId]);

  async function send() {
    const t = text.trim();
    if (!t) return;
    setErr("");
    setLoading(true);
    try {
      await tenantFetchJson(
        `/villa/guest/messages/${encodeURIComponent(bookingId)}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${guestToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ text: t }),
        }
      );
      setText("");
      await load();
    } catch (e: any) {
      setErr(e?.message || "Failed to send.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="text-sm font-semibold text-[#0E2F2B]">Message front desk</div>
      <div className="mt-2 text-xs text-gray-600">
        Ask about late check-in, airport pickup, towels, WiFi, etc.
      </div>

      {err && <div className="mt-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-2">{err}</div>}

      <div className="mt-3 h-64 overflow-auto rounded-xl border border-gray-100 bg-gray-50 p-3 space-y-2">
        {items.length === 0 ? (
          <div className="flex items-center justify-center h-full text-sm text-gray-500">
            No messages yet. Start a conversation!
          </div>
        ) : (
          items.map((m) => (
            <div
              key={m.id}
              className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${
                m.role === "guest"
                  ? "ml-auto bg-[#C9A45C] text-white"
                  : "mr-auto bg-white border border-gray-200 text-gray-900"
              }`}
            >
              <div className="whitespace-pre-wrap">{m.text}</div>
              <div className={`mt-1 text-[10px] ${m.role === "guest" ? "text-white/80" : "text-gray-500"}`}>
                {new Date(m.createdAtMs).toLocaleString()}
              </div>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      <div className="mt-3 flex gap-2">
        <input
          id="guest-message-input"
          name="guestMessage"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), send())}
          className="flex-1 rounded-xl border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-[#C9A45C] focus:border-[#C9A45C]"
          placeholder="Type a message…"
        />
        <button
          onClick={send}
          disabled={loading || !text.trim()}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0E2F2B] px-4 py-2 text-white disabled:opacity-50 hover:bg-[#0E2F2B]/90 transition-colors"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          Send
        </button>
      </div>
    </div>
  );
}
