(function (root) {
  "use strict";
  function isMessageViewUrl(value, provider) {
    try {
      const u = new URL(value);
      if (provider === "gmail") {
        if (u.hostname !== "mail.google.com") return "unknown";
        const h = decodeURIComponent(u.hash || "");
        if (/^#(?:inbox|sent|drafts|important|starred|spam|trash|all|category\/[^/]+|settings(?:\/.*)?|label\/[^/]+|search\/[^/]+)$/i.test(h)) return false;
        return /^#(?:inbox|sent|drafts|important|starred|spam|trash|all|label\/[^/]+|search\/[^/]+)\/[A-Za-z0-9_-]{8,}\/?$/i.test(h);
      }
      if (provider === "outlook") {
        if (!/^(outlook\.live\.com|outlook\.office\.com|outlook\.office365\.com)$/.test(u.hostname)) return "unknown";
        if (/\/mail\//i.test(u.pathname) && /\/id\/[^/]+/i.test(u.pathname)) return true;
        if (/[?&#]ItemID=[^&#]+/i.test(u.search + u.hash)) return true;
        if (/\/mail\/(inbox|sentitems|drafts|archive)(?:\/|$)/i.test(u.pathname)) return false;
        return "unknown";
      }
      return "unknown";
    } catch { return "unknown"; }
  }
  function deriveMessageKey({ provider, url, bodyHash } = {}) {
    let id = "";
    try {
      const u = new URL(url);
      id = provider === "gmail" ? (u.hash.match(/\/([A-Za-z0-9_-]{8,})\/?$/)?.[1] || "") : (u.pathname.match(/\/id\/([^/]+)/i)?.[1] || u.search.match(/[?&]ItemID=([^&]+)/i)?.[1] || "");
    } catch { }
    return `${String(provider || "unknown")}|${id || String(bodyHash || "")}`;
  }
  function makeCache(maxEntries = 50, ttlMs = 1800000, now = Date.now) {
    const entries = new Map();
    function prune() { for (const [k, v] of entries) if (now() - v.time >= ttlMs) entries.delete(k); }
    return { get(key) { prune(); const v = entries.get(key); if (!v) return undefined; entries.delete(key); entries.set(key, v); return v.value; }, set(key, value) { prune(); entries.delete(key); entries.set(key, { value, time: now() }); while (entries.size > maxEntries) entries.delete(entries.keys().next().value); }, has(key) { return this.get(key) !== undefined; }, delete(key) { entries.delete(key); }, clear() { entries.clear(); }, get size() { prune(); return entries.size; } };
  }
  function createScanController({ debounceMs = 900, stableMs = 600, maxConcurrent = 1, minGapMs = 1500, now = Date.now, schedule = setTimeout } = {}) {
    let candidate = null, active = 0, lastStart = -Infinity, token = 0;
    const scanned = new Set(), inFlight = new Set(), failures = new Map();
    return {
      onCandidate(key, fingerprint) { if (scanned.has(key) || inFlight.has(key)) return "ignore"; candidate = { key, fingerprint, at: now(), token: ++token }; return "wait"; },
      ready() { return !!candidate && now() - candidate.at >= Math.max(debounceMs, stableMs) && now() - lastStart >= minGapMs && active < maxConcurrent; },
      current() { return candidate && { ...candidate }; },
      markStarted(key) { if (active >= maxConcurrent || inFlight.has(key)) return false; active++; inFlight.add(key); lastStart = now(); return true; },
      markDone(key, ok) { inFlight.delete(key); active = Math.max(0, active - 1); if (ok) { scanned.add(key); failures.delete(key); } else this.markFailed(key); },
      markFailed(key) { inFlight.delete(key); active = Math.max(0, active - 1); failures.set(key, (failures.get(key) || 0) + 1); },
      shouldRetry(key) { return (failures.get(key) || 0) < 2; },
      invalidate() { candidate = null; token++; },
      isLatest(value) { return value === token; },
      get token() { return token; },
    };
  }
  const api = { isMessageViewUrl, deriveMessageKey, makeCache, createScanController };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.SuSoAutoScanCore = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
