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
    const retryDelay = (attempt) => attempt === 1 ? 2000 : attempt === 2 ? 6000 : Infinity;
    return {
      onCandidate(key, fingerprint) {
        if (scanned.has(key) || inFlight.has(key)) return "ignore";
        const failed = failures.get(key);
        if (failed && failed.count >= 3 && failed.fingerprint === fingerprint) return "ignore";
        if (failed && failed.fingerprint !== fingerprint) failures.delete(key);
        if (!candidate || candidate.key !== key || candidate.fingerprint !== fingerprint) candidate = { key, fingerprint, at: now(), stableAt: now(), token: ++token };
        if (failed && now() < failed.retryAt) return "wait";
        return this.ready() ? "scan" : "wait";
      },
      ready() { const f = candidate && failures.get(candidate.key); return !!candidate && (!f || now() >= f.retryAt) && now() - candidate.at >= debounceMs && now() - candidate.stableAt >= stableMs && now() - lastStart >= minGapMs && active < maxConcurrent; },
      current() { return candidate && { ...candidate }; },
      markStarted(key) { if (active >= maxConcurrent || inFlight.has(key)) return false; active++; inFlight.add(key); lastStart = now(); return true; },
      markDone(key, ok) { inFlight.delete(key); active = Math.max(0, active - 1); if (ok) { scanned.add(key); failures.delete(key); } else this.markFailed(key); },
      markFailed(key) { inFlight.delete(key); active = Math.max(0, active - 1); const prior = failures.get(key); const count = (prior?.count || 0) + 1; failures.set(key, { count, retryAt: now() + retryDelay(count), fingerprint: candidate?.key === key ? candidate.fingerprint : prior?.fingerprint }); },
      shouldRetry(key) { return (failures.get(key)?.count || 0) < 3; },
      retryDelay(key) { return retryDelay(failures.get(key)?.count || 0); },
      schedule,
      invalidate() { candidate = null; token++; },
      isLatest(value) { return value === token; },
      get token() { return token; },
    };
  }
  const api = { isMessageViewUrl, deriveMessageKey, makeCache, createScanController };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.SuSoAutoScanCore = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
