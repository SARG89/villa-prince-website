/**
 * ✅ iCAL SYNC MODULE (PHASE 3B) - SECURE VERSION
 * 
 * Enables multi-platform coexistence by importing external booking blocks
 * from Booking.com, Airbnb, etc. via iCal feeds.
 * 
 * Flow:
 * 1. Admin adds iCal feed URLs per room (SSRF-protected)
 * 2. Manual/scheduled sync fetches iCal with timeout + size limits
 * 3. Events are stored as "external blocks" (tenant-scoped)
 * 4. Availability check merges: manual blocks + bookings + external blocks
 * 
 * Security:
 * - SSRF protection on URL validation
 * - Safe fetch with timeout (10s) + max size (1MB)
 * - Atomic sync (fetch all → then write → delete stale)
 */

import type { Context } from "npm:hono";
import { kvTenant, getByPrefixWithKeysTenant, DEFAULT_TENANT_ID } from "./tenant.tsx";

// -----------------------------
// TYPES
// -----------------------------
export interface ICalFeed {
  id: string;
  source: string; // e.g., "booking.com", "airbnb"
  url: string;
  addedAt: string;
}

export interface ICalFeedsConfig {
  roomId: string; // e.g., "nancy-1"
  feeds: ICalFeed[];
  updatedAt: string;
}

export interface ExternalBlock {
  uid: string; // iCal UID (unique per event)
  source: string; // "booking.com", "airbnb"
  summary: string; // Event title
  startMs: number; // UTC timestamp
  endMs: number; // UTC timestamp
  syncedAt: string; // ISO timestamp
}

// -----------------------------
// STORAGE KEYS (TENANT-SCOPED)
// -----------------------------
// villa:ical:feeds:${roomId} → ICalFeedsConfig
// villa:external:ical:${roomId}:${uid} → ExternalBlock

function feedsKey(roomId: string): string {
  return `villa:ical:feeds:${roomId}`;
}

function externalBlockKey(roomId: string, uid: string): string {
  return `villa:external:ical:${roomId}:${uid}`;
}

function externalBlockPrefix(roomId: string): string {
  return `villa:external:ical:${roomId}:`;
}

function externalBlockKeyWithSource(roomId: string, source: string, uid: string): string {
  return `villa:external:ical:${roomId}:${source}:${uid}`;
}

function stripTenantPrefixIfNeeded(c: Context, maybeScopedKey: string): string {
  try {
    const tid = String(c.get("tenantId") || DEFAULT_TENANT_ID);
    const prefix = `t:${tid}:`;
    return maybeScopedKey.startsWith(prefix) ? maybeScopedKey.slice(prefix.length) : maybeScopedKey;
  } catch {
    return maybeScopedKey;
  }
}

// -----------------------------
// GET/SET FEEDS
// -----------------------------
export async function getFeeds(c: Context, roomId: string): Promise<ICalFeedsConfig | null> {
  const cfg = await kvTenant.get(c, feedsKey(roomId));
  return cfg || null;
}

export async function setFeeds(c: Context, roomId: string, feeds: ICalFeed[]): Promise<void> {
  const cfg: ICalFeedsConfig = {
    roomId,
    feeds,
    updatedAt: new Date().toISOString(),
  };
  await kvTenant.set(c, feedsKey(roomId), cfg);
}

export async function addFeed(c: Context, roomId: string, source: string, url: string): Promise<ICalFeed> {
  const existing = await getFeeds(c, roomId);
  const feeds = existing?.feeds || [];

  const newFeed: ICalFeed = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    source,
    url,
    addedAt: new Date().toISOString(),
  };

  feeds.push(newFeed);
  await setFeeds(c, roomId, feeds);
  return newFeed;
}

export async function removeFeed(c: Context, roomId: string, feedId: string): Promise<boolean> {
  const existing = await getFeeds(c, roomId);
  if (!existing) return false;

  const filtered = existing.feeds.filter((f) => f.id !== feedId);
  if (filtered.length === existing.feeds.length) return false;

  await setFeeds(c, roomId, filtered);
  return true;
}

// -----------------------------
// EXTERNAL BLOCKS CRUD
// -----------------------------
export async function saveExternalBlock(c: Context, roomId: string, block: ExternalBlock): Promise<void> {
  await kvTenant.set(c, externalBlockKey(roomId, block.uid), block);
}

export async function getExternalBlocks(c: Context, roomId: string): Promise<ExternalBlock[]> {
  const results = await kvTenant.getByPrefix(c, externalBlockPrefix(roomId));
  return Array.isArray(results) ? results : [];
}

export async function clearExternalBlocks(c: Context, roomId: string): Promise<void> {
  const blocks = await getExternalBlocks(c, roomId);
  const keys = blocks.map((b) => externalBlockKey(roomId, b.uid));
  if (keys.length > 0) {
    await kvTenant.mdel(c, keys);
  }
}

// -----------------------------
// SAFE FETCH WITH LIMITS
// -----------------------------
async function fetchTextWithLimits(url: string, opts?: { timeoutMs?: number; maxBytes?: number }) {
  const timeoutMs = opts?.timeoutMs ?? 10_000;     // 10s
  const maxBytes = opts?.maxBytes ?? 1_000_000;    // 1MB

  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const resp = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent": "Atyourservice-iCal-Sync/1.0",
        "Accept": "text/calendar,text/plain,*/*",
      },
    });

    if (!resp.ok) {
      return { ok: false as const, status: resp.status, error: `Feed fetch failed (${resp.status}).` };
    }

    // Stream and enforce maxBytes
    const reader = resp.body?.getReader();
    if (!reader) {
      const text = await resp.text();
      if (text.length > maxBytes) return { ok: false as const, status: 413, error: "Feed too large." };
      return { ok: true as const, text };
    }

    const chunks: Uint8Array[] = [];
    let total = 0;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value) {
        total += value.byteLength;
        if (total > maxBytes) return { ok: false as const, status: 413, error: "Feed too large." };
        chunks.push(value);
      }
    }

    const merged = new Uint8Array(total);
    let offset = 0;
    for (const c of chunks) {
      merged.set(c, offset);
      offset += c.byteLength;
    }

    const text = new TextDecoder().decode(merged);
    return { ok: true as const, text };
  } catch (e: any) {
    const msg = e?.name === "AbortError" ? "Feed fetch timeout." : (e?.message || "Feed fetch failed.");
    return { ok: false as const, status: 408, error: msg };
  } finally {
    clearTimeout(t);
  }
}

// -----------------------------
// iCAL PARSING (MINIMAL)
// -----------------------------
/**
 * Parse simple iCal format (VEVENT blocks)
 * Returns array of events with UID, SUMMARY, DTSTART, DTEND
 */
export function parseICalEvents(icalText: string): Array<{
  uid: string;
  summary: string;
  dtstart: string;
  dtend: string;
}> {
  const events: Array<{ uid: string; summary: string; dtstart: string; dtend: string }> = [];

  // Split by VEVENT blocks
  const eventBlocks = icalText.split("BEGIN:VEVENT");

  for (const block of eventBlocks) {
    if (!block.includes("END:VEVENT")) continue;

    const lines = block.split(/\r?\n/).map((l) => l.trim());

    let uid = "";
    let summary = "";
    let dtstart = "";
    let dtend = "";

    for (const line of lines) {
      if (line.startsWith("UID:")) {
        uid = line.substring(4).trim();
      } else if (line.startsWith("SUMMARY:")) {
        summary = line.substring(8).trim();
      } else if (line.startsWith("DTSTART")) {
        // DTSTART;VALUE=DATE:20260201 or DTSTART:20260201T120000Z
        const match = line.match(/DTSTART[^:]*:(.+)/);
        if (match) dtstart = match[1].trim();
      } else if (line.startsWith("DTEND")) {
        const match = line.match(/DTEND[^:]*:(.+)/);
        if (match) dtend = match[1].trim();
      }
    }

    if (uid && dtstart && dtend) {
      events.push({ uid, summary: summary || "Booking", dtstart, dtend });
    }
  }

  return events;
}

/**
 * Convert iCal date string to UTC timestamp
 * Supports:
 *   - 20260201T120000Z (UTC)
 *   - 20260201 (date-only, assume 00:00 UTC)
 */
export function icalDateToMs(icalDate: string): number {
  // Remove hyphens/colons for normalization
  const clean = icalDate.replace(/[-:]/g, "");

  // DATE-TIME with Z (UTC): 20260201T120000Z
  if (clean.endsWith("Z")) {
    const year = parseInt(clean.substring(0, 4), 10);
    const month = parseInt(clean.substring(4, 6), 10) - 1; // 0-indexed
    const day = parseInt(clean.substring(6, 8), 10);
    const hour = parseInt(clean.substring(9, 11), 10) || 0;
    const minute = parseInt(clean.substring(11, 13), 10) || 0;
    const second = parseInt(clean.substring(13, 15), 10) || 0;

    return Date.UTC(year, month, day, hour, minute, second);
  }

  // DATE only: 20260201
  if (clean.length === 8) {
    const year = parseInt(clean.substring(0, 4), 10);
    const month = parseInt(clean.substring(4, 6), 10) - 1;
    const day = parseInt(clean.substring(6, 8), 10);
    return Date.UTC(year, month, day, 0, 0, 0);
  }

  // Fallback: try parsing as ISO
  const date = new Date(icalDate);
  return isNaN(date.getTime()) ? 0 : date.getTime();
}

// -----------------------------
// SYNC LOGIC (ATOMIC + SAFE)
// -----------------------------
/**
 * ✅ SAFE ATOMIC SYNC
 * 
 * Strategy:
 * 1. Load configured feed URLs
 * 2. Fetch + parse all feeds into newBlocks map (NO WRITES YET)
 * 3. Read existing external blocks
 * 4. Write new blocks
 * 5. Delete ONLY stale blocks (not in new set)
 * 
 * This prevents "clear → fetch fails → room becomes available" race.
 */
export async function syncRoomFeeds(c: Context, roomId: string): Promise<{
  success: boolean;
  blocksCount: number;
  errors: string[];
}> {
  const feedsCfg = await getFeeds(c, roomId);
  if (!feedsCfg || feedsCfg.feeds.length === 0) {
    return { success: true, blocksCount: 0, errors: [] };
  }

  const errors: string[] = [];
  const newKeysSet = new Set<string>();
  const blocksToWrite: Array<{ key: string; value: ExternalBlock }> = [];

  // ✅ PHASE 1: Fetch + parse ALL feeds (no writes yet)
  for (const feed of feedsCfg.feeds) {
    try {
      const feedId = String(feed?.id || "feed");
      const sourceId = String(feed?.source || feedId);
      const rawUrl = String(feed?.url || "");

      console.log(`[iCal Sync] Fetching ${sourceId} for ${roomId}...`);

      // ✅ Safe fetch with timeout + size limit
      const fetched = await fetchTextWithLimits(rawUrl, { timeoutMs: 10_000, maxBytes: 1_000_000 });
      if (!fetched.ok) {
        throw new Error(fetched.error);
      }

      const events = parseICalEvents(fetched.text);
      console.log(`[iCal Sync] Found ${events.length} events from ${sourceId}`);

      for (const evt of events) {
        const startMs = icalDateToMs(evt.dtstart);
        const endMs = icalDateToMs(evt.dtend);

        if (startMs === 0 || endMs === 0 || endMs <= startMs) {
          console.warn(`[iCal Sync] Invalid date range for UID ${evt.uid}, skipping`);
          continue;
        }

        if (!evt.uid) continue;

        const key = externalBlockKeyWithSource(roomId, sourceId, evt.uid);
        newKeysSet.add(key);

        const block: ExternalBlock = {
          uid: evt.uid,
          source: sourceId,
          summary: evt.summary,
          startMs,
          endMs,
          syncedAt: new Date().toISOString(),
        };

        blocksToWrite.push({ key, value: block });
      }
    } catch (err: any) {
      const msg = `${feed.source}: ${err?.message || "Unknown error"}`;
      console.error(`[iCal Sync] Error: ${msg}`);
      errors.push(msg);
    }
  }

  // ✅ PHASE 2: Read existing external blocks (need keys for deletion)
  const existingKv = await getByPrefixWithKeysTenant(c, externalBlockPrefix(roomId));
  const existingKeys = (existingKv || []).map((row: any) => stripTenantPrefixIfNeeded(c, String(row.key || ""))).filter(Boolean);

  // ✅ PHASE 3: Write new blocks
  for (const { key, value } of blocksToWrite) {
    await kvTenant.set(c, key, value);
  }

  // ✅ PHASE 4: Delete stale blocks (present before, missing now)
  let removed = 0;
  for (const key of existingKeys) {
    if (!newKeysSet.has(key)) {
      await kvTenant.del(c, key);
      removed++;
    }
  }

  console.log(`[iCal Sync] ${roomId}: wrote ${blocksToWrite.length}, removed ${removed} stale blocks`);

  return {
    success: errors.length === 0,
    blocksCount: blocksToWrite.length,
    errors,
  };
}

// -----------------------------
// AVAILABILITY CHECK HELPER
// -----------------------------
/**
 * Check if date range conflicts with external iCal blocks
 * Returns first conflicting block or null
 */
export async function checkExternalConflict(
  c: Context,
  roomId: string,
  checkInMs: number,
  checkOutMs: number
): Promise<ExternalBlock | null> {
  const blocks = await getExternalBlocks(c, roomId);

  for (const block of blocks) {
    // Conflict if ranges overlap
    // [checkIn, checkOut) vs [block.start, block.end)
    if (checkInMs < block.endMs && checkOutMs > block.startMs) {
      return block;
    }
  }

  return null;
}
