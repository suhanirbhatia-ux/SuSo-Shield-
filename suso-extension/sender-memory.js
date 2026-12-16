(() => {
  const DEFAULT_REMEMBER_SENDERS = true;
  const MAX_SCANS = 20;
  const MAX_SENDERS = 500;
  function normalizeSender(value) {
    if (typeof value !== "string") return null;
    const angle = value.match(/<([^<>]+)>/);
    const address = (angle ? angle[1] : value).trim().toLowerCase();
    if (!/^[^\s@<>]+@[^\s@<>]+$/.test(address) || (address.match(/@/g) || []).length !== 1) return null;
    const [local, domain] = address.split("@");
    return local && domain.includes(".") && !domain.startsWith(".") && !domain.endsWith(".") ? address : null;
  }
  function readMemory(raw) { return raw?.version === 1 && raw.senders && typeof raw.senders === "object" ? raw : { version: 1, senders: {} }; }
  function buildMemoryNote(history, t) {
    const scans = Array.isArray(history) ? history : [];
    if (!scans.length) return { lines: [t("memoryFirst"), t("memoryLimit")], earlierCount: 0 };
    const counts = {};
    for (const scan of scans) counts[scan.level] = (counts[scan.level] || 0) + 1;
    const levelKeys = { LOW: "levelLow", MEDIUM: "levelMedium", HIGH: "levelHigh", CRITICAL: "levelCritical" };
    const label = (level) => levelKeys[level] ? t(levelKeys[level]) : t("warningSign");
    const levels = Object.entries(counts).map(([level, count]) => `${count} ${label(level)}`).join(", ");
    const lines = [t("memoryEarlier", { n: scans.length }), t("memoryBreakdown", { levels }), t("memoryLimit")];
    if ((counts.HIGH || 0) + (counts.CRITICAL || 0) > 0) {
      const prior = [counts.HIGH ? `${counts.HIGH} ${label("HIGH")}` : "", counts.CRITICAL ? `${counts.CRITICAL} ${label("CRITICAL")}` : ""].filter(Boolean).join(" / ");
      lines.splice(2, 0, t("memoryPriorHigh", { levels: prior }));
    }
    return { lines, earlierCount: scans.length };
  }
  function updateMemory(raw, sender, scan) {
    const memory = readMemory(raw);
    const existing = memory.senders[sender] || { firstSeen: scan.t, lastSeen: scan.t, scans: [] };
    if (!existing.scans.some((entry) => entry.msgKey === scan.msgKey)) {
      existing.scans = [...existing.scans, scan].slice(-MAX_SCANS);
      existing.lastSeen = scan.t;
    }
    memory.senders[sender] = existing;
    const keys = Object.keys(memory.senders);
    if (keys.length > MAX_SENDERS) {
      keys.sort((a, b) => String(memory.senders[a]?.lastSeen || "").localeCompare(String(memory.senders[b]?.lastSeen || "")));
      for (const key of keys.slice(0, keys.length - MAX_SENDERS)) delete memory.senders[key];
    }
    return memory;
  }
  async function messageKeyFor(result, extracted, sender) {
    const direct = extracted?.messageId || extracted?.msgKey;
    if (direct) return String(direct);
    const raw = `${sender}|${result?.email?.date || ""}|${result?.email?.subject || ""}`;
    try {
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
      return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
    } catch { return null; }
  }
  async function recordResult(result, extracted) {
    try {
      const sender = normalizeSender(result?.email?.sender);
      if (!sender) return null;
      const prefs = await chrome.storage.local.get({ rememberSenders: DEFAULT_REMEMBER_SENDERS });
      if (prefs.rememberSenders === false) return null;
      const stored = await chrome.storage.local.get("senderMemory");
      const memory = readMemory(stored.senderMemory);
      const scan = { t: result.created_at || new Date().toISOString(), level: result.risk_level, score: result.risk_score, msgKey: await messageKeyFor(result, extracted, sender) };
      if (!scan.msgKey) return null;
      const earlier = (memory.senders[sender]?.scans || []).filter((entry) => entry.msgKey !== scan.msgKey);
      const note = buildMemoryNote(earlier, (key, values = {}) => globalThis.SuSoI18n.t(key, values));
      await chrome.storage.local.set({ senderMemory: updateMemory(memory, sender, scan) });
      return { sender, note, history: earlier };
    } catch { return null; }
  }
  async function forgetSender(sender) {
    try {
      const stored = await chrome.storage.local.get("senderMemory");
      const memory = readMemory(stored.senderMemory); delete memory.senders[sender];
      await chrome.storage.local.set({ senderMemory: memory });
      return true;
    } catch { return false; }
  }
  const api = { DEFAULT_REMEMBER_SENDERS, MAX_SCANS, MAX_SENDERS, normalizeSender, readMemory, buildMemoryNote, updateMemory, messageKeyFor, recordResult, forgetSender };
  globalThis.SuSoSenderMemory = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
