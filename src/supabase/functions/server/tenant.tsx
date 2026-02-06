/**
 * ✅ PRODUCTION-SAFE MULTI-TENANT MIDDLEWARE (SUBDOMAIN TENANCY)
 * 
 * Tenancy model:
 *   - tenantId = subdomain of *.atyourservice.cloud
 *   - e.g. villaprince.atyourservice.cloud -> tenantId="villaprince"
 *   - Legacy "/villa/*" routes -> DEFAULT_TENANT_ID="villa-prince"
 *
 * Priority:
 *   1. x-tenant-id header (dev/testing)
 *   2. subdomain extraction (production)
 *   3. ?tenant= query param (fallback)
 *   4. DEFAULT_TENANT_ID (backward compat)
 */

import type { Context, Next } from "npm:hono";
import * as kv from "./kv_store.tsx";

// -----------------------------
// TENANT CONFIG
// -----------------------------
export const DEFAULT_TENANT_ID = "villa-prince"; // 👈 map legacy "villa:*" keys to this tenant
export const ROOT_DOMAIN = "atyourservice.cloud"; // 👈 your platform domain
export const TENANT_KEY_PREFIX = "t"; // keys: t:<tenantId>:<yourKey>

// If you host other vertical sites on other domains, add them here:
export const EXTRA_ROOT_DOMAINS: string[] = []; // e.g. ["atyourservice.co.zw"]

// -----------------------------
// TENANT HELPERS
// -----------------------------
function normalizeTenantId(raw: string): string {
  const t = String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return t || DEFAULT_TENANT_ID;
}

function getHost(c: Context): string {
  const xfHost = c.req.header("x-forwarded-host");
  const host = (xfHost || c.req.header("host") || "").split(",")[0].trim().toLowerCase();
  // strip port
  return host.replace(/:\d+$/, "");
}

function isRootDomain(host: string, root: string): boolean {
  return host === root || host.endsWith(`.${root}`);
}

/**
 * Subdomain tenancy:
 *  villaprince.atyourservice.cloud -> "villaprince"
 *  atyourservice.cloud -> DEFAULT
 */
function getTenantFromHost(host: string): string {
  if (!host) return DEFAULT_TENANT_ID;

  const roots = [ROOT_DOMAIN, ...EXTRA_ROOT_DOMAINS].filter(Boolean);
  const root = roots.find((r) => isRootDomain(host, r));
  if (!root) return DEFAULT_TENANT_ID;

  if (host === root) return DEFAULT_TENANT_ID;

  // remove root suffix: "<sub>.<root>"
  const sub = host.slice(0, -(root.length + 1));
  // take left-most label (if you ever have nested like a.b.root, pick a)
  const label = sub.split(".")[0];
  return normalizeTenantId(label);
}

export function getTenantId(c: Context): string {
  // 1) explicit header override (useful in dev or internal tools)
  const hdr = c.req.header("x-tenant-id");
  if (hdr) return normalizeTenantId(hdr);

  // 2) query param fallback (useful for figma sites or edge cases)
  try {
    const url = new URL(c.req.url);
    const qp = url.searchParams.get("tenant");
    if (qp) return normalizeTenantId(qp);
  } catch {}

  // 3) host-derived (primary)
  const host = getHost(c);
  return getTenantFromHost(host);
}

export function tenantPrefix(tenantId: string): string {
  return `${TENANT_KEY_PREFIX}:${tenantId}:`;
}

export function tkey(c: Context, key: string): string {
  const tid = (c.get("tenantId") as string) || DEFAULT_TENANT_ID;
  return `${tenantPrefix(tid)}${key}`;
}

// -----------------------------
// TENANT MIDDLEWARE
// -----------------------------
export async function tenantMiddleware(c: Context, next: Next) {
  const tid = getTenantId(c);
  c.set("tenantId", tid);

  // Optional response header for debugging/observability
  try {
    c.header("X-Tenant-Id", tid);
  } catch {}

  await next();
}

// -----------------------------
// TENANT-AWARE KV WRAPPER (PROD-SAFE)
// -----------------------------
/**
 * Legacy fallback behavior:
 * - For DEFAULT tenant only:
 *     reads: try tenant-scoped key first; if missing, fallback to legacy key
 *     writes: always write tenant-scoped key
 *
 * Recommendation:
 * - Keep fallback reads enabled during migration
 * - Disable after all legacy keys are migrated
 */
const LEGACY_READ_FALLBACK_ENABLED = true;
// Optional: only enable fallback for a limited time window (safer for long-lived systems)
const LEGACY_FALLBACK_UNTIL_ISO: string | null = null; // e.g. "2026-03-01T00:00:00.000Z"

function legacyFallbackAllowed(): boolean {
  if (!LEGACY_READ_FALLBACK_ENABLED) return false;
  if (!LEGACY_FALLBACK_UNTIL_ISO) return true;
  const until = Date.parse(LEGACY_FALLBACK_UNTIL_ISO);
  return Number.isFinite(until) ? Date.now() < until : true;
}

/** Map your legacy key -> tenant-scoped key */
function scopedKey(tenantId: string, legacyKey: string): string {
  return `${tenantPrefix(tenantId)}${legacyKey}`;
}

/** Tenant-aware KV access */
export const kvTenant = {
  /**
   * Write ONLY tenant-scoped key (recommended).
   */
  async set(c: Context, legacyKey: string, value: any) {
    const tid = (c.get("tenantId") as string) || DEFAULT_TENANT_ID;
    await kv.set(scopedKey(tid, legacyKey), value);
  },

  async get(c: Context, legacyKey: string) {
    const tid = (c.get("tenantId") as string) || DEFAULT_TENANT_ID;
    const primary = await kv.get(scopedKey(tid, legacyKey));
    if (primary !== null && primary !== undefined) return primary;

    // ✅ legacy-read fallback ONLY for default tenant
    if (tid === DEFAULT_TENANT_ID && legacyFallbackAllowed()) {
      return await kv.get(legacyKey);
    }
    return primary;
  },

  async del(c: Context, legacyKey: string) {
    const tid = (c.get("tenantId") as string) || DEFAULT_TENANT_ID;
    await kv.del(scopedKey(tid, legacyKey));
    if (tid === DEFAULT_TENANT_ID && legacyFallbackAllowed()) {
      // optional: clean legacy too (safe)
      try {
        await kv.del(legacyKey);
      } catch {}
    }
  },

  async getByPrefix(c: Context, legacyPrefix: string) {
    const tid = (c.get("tenantId") as string) || DEFAULT_TENANT_ID;
    const scopedPrefix = scopedKey(tid, legacyPrefix);
    const primary = await kv.getByPrefix(scopedPrefix);

    // If empty and default tenant, fallback to legacy prefix
    if (Array.isArray(primary) && primary.length > 0) return primary;

    if (tid === DEFAULT_TENANT_ID && legacyFallbackAllowed()) {
      const legacy = await kv.getByPrefix(legacyPrefix);
      return Array.isArray(legacy) ? legacy : [];
    }

    return Array.isArray(primary) ? primary : [];
  },

  async mget(c: Context, legacyKeys: string[]) {
    const tid = (c.get("tenantId") as string) || DEFAULT_TENANT_ID;
    const scopedKeys = legacyKeys.map((k) => scopedKey(tid, k));
    const primary = await kv.mget(scopedKeys);

    if (tid !== DEFAULT_TENANT_ID || !legacyFallbackAllowed()) return primary;

    // For default tenant, fill nulls from legacy
    const legacyVals = await kv.mget(legacyKeys);
    return primary.map((v, i) => (v === null || v === undefined ? legacyVals[i] : v));
  },

  async mset(c: Context, legacyKeys: string[], values: any[]) {
    const tid = (c.get("tenantId") as string) || DEFAULT_TENANT_ID;
    const scopedKeys = legacyKeys.map((k) => scopedKey(tid, k));
    await kv.mset(scopedKeys, values);
  },

  async mdel(c: Context, legacyKeys: string[]) {
    const tid = (c.get("tenantId") as string) || DEFAULT_TENANT_ID;
    const scopedKeys = legacyKeys.map((k) => scopedKey(tid, k));
    await kv.mdel(scopedKeys);
    if (tid === DEFAULT_TENANT_ID && legacyFallbackAllowed()) {
      try {
        await kv.mdel(legacyKeys);
      } catch {}
    }
  },
};

// ✅ HELPER: Get prefix results WITH KEYS (needed for atomic sync deletion)
export async function getByPrefixWithKeysTenant(
  c: Context,
  legacyPrefix: string
): Promise<Array<{ key: string; value: any }>> {
  const tid = (c.get("tenantId") as string) || DEFAULT_TENANT_ID;
  const scopedPrefix = scopedKey(tid, legacyPrefix);
  
  // Get all keys from kv_store that match this prefix
  const allKeys = await kv.getByPrefix(scopedPrefix);
  
  // For each value, reconstruct the full key
  // Note: kv.getByPrefix returns values only, so we need to fetch with keys
  // This is a limitation - ideally kv_store would have getByPrefixWithKeys
  
  // Workaround: Since we can't get keys directly, we'll use the pattern:
  // For atomic sync, we'll track UIDs in the value itself
  const results: Array<{ key: string; value: any }> = [];
  
  if (Array.isArray(allKeys)) {
    for (const value of allKeys) {
      // Extract UID from value to reconstruct key
      if (value && typeof value === 'object' && value.uid && value.source) {
        const uid = String(value.uid);
        const source = String(value.source);
        const roomId = legacyPrefix.replace('villa:external:ical:', '').replace(':', '');
        const fullKey = `t:${tid}:villa:external:ical:${roomId}:${source}:${uid}`;
        results.push({ key: fullKey, value });
      }
    }
  }
  
  return results;
}

// -----------------------------
// ✅ BOOTSTRAP TENANT CONFIG (ONE-TIME SETUP)
// -----------------------------
// Stores config per tenant (branding / vertical / admin email etc.)
export type TenantConfig = {
  tenantId: string;
  name: string;
  vertical: "hospitality" | "food" | "services" | string;
  currency: "USD" | "ZWL" | string;
  theme: {
    brandName: string;
    primary: string; // e.g. "#0E2F2B"
    accent: string; // e.g. "#C9A45C"
    logoUrl?: string;
  };
  createdAt: string;
  updatedAt: string;
};

export async function ensureTenantConfig(c: Context, cfg: TenantConfig) {
  await kvTenant.set(c, `platform:tenant:${cfg.tenantId}`, cfg);
}

export async function getTenantConfig(c: Context): Promise<TenantConfig | null> {
  const tid = (c.get("tenantId") as string) || DEFAULT_TENANT_ID;
  const cfg = await kvTenant.get(c, `platform:tenant:${tid}`);
  return cfg || null;
}
