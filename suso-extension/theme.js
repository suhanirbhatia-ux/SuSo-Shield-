(() => {
  const VALID_MODES = new Set(["auto", "light", "dark"]);
  const hosts = new Set();
  let themeMode = "auto";
  let themeCssPromise = null;
  let pageObserver = null;
  let pageTimer = 0;
  let popupRoot = null;
  const media = globalThis.matchMedia?.("(prefers-color-scheme: dark)") || null;

  function luminanceFromColor(value) {
    if (typeof value !== "string") return null;
    const match = value.trim().match(/^rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)(?:\s*,\s*(\d*(?:\.\d+)?))?\s*\)$/i);
    if (!match) return null;
    const alpha = match[4] === undefined ? 1 : Number(match[4]);
    if (!Number.isFinite(alpha) || alpha <= 0) return null;
    const channels = match.slice(1, 4).map(Number);
    if (channels.some((channel) => !Number.isFinite(channel) || channel < 0 || channel > 255)) return null;
    const linear = channels.map((channel) => {
      const value = channel / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  }

  function detectPageTheme(doc = document) {
    try {
      const body = doc.body;
      const bodyColor = body ? getComputedStyle(body).backgroundColor : "";
      let luminance = luminanceFromColor(bodyColor);
      if (luminance === null) {
        const message = doc.querySelector('.a3s.aiL, .a3s, [data-message-id] .ii.gt, .ii.gt');
        if (message) luminance = luminanceFromColor(getComputedStyle(message).backgroundColor);
      }
      return luminance === null ? (media?.matches ? "dark" : "light") : luminance < 0.4 ? "dark" : "light";
    } catch {
      return media?.matches ? "dark" : "light";
    }
  }

  function themeForHost(host, pageAware = false) {
    if (themeMode !== "auto") return themeMode;
    return pageAware ? detectPageTheme() : (media?.matches ? "dark" : "light");
  }

  function applyHost(host, pageAware = false) {
    if (!host) return;
    const next = themeForHost(host, pageAware);
    if (host.getAttribute("data-theme") !== next) host.setAttribute("data-theme", next);
  }

  function cssText() {
    if (!themeCssPromise) {
      themeCssPromise = fetch(chrome.runtime.getURL("theme.css"))
        .then((response) => response.ok ? response.text() : "")
        .catch(() => "");
    }
    return themeCssPromise;
  }

  async function registerHost(host, shadowRoot, pageAware = false) {
    try {
      const css = await cssText();
      if (css && shadowRoot) {
        const style = document.createElement("style");
        style.dataset.susoThemeTokens = "";
        style.textContent = css;
        shadowRoot.prepend(style);
      } else if (shadowRoot) {
        const fallback = document.createElement("style");
        fallback.textContent = ":host{--bg:Canvas;--surface:Canvas;--text:CanvasText;--muted-text:CanvasText;--border:CanvasText;--focus:Highlight;--risk-low:CanvasText;--risk-medium:CanvasText;--risk-high:CanvasText;--risk-critical:CanvasText;--primary-text:Canvas}";
        shadowRoot.prepend(fallback);
      }
      hosts.add({ host, pageAware });
      applyHost(host, pageAware);
      if (pageAware) startPageDetection();
    } catch { /* Theme failure must not block the surface. */ }
  }

  function updateHosts() {
    for (const entry of hosts) {
      if (!entry.host?.isConnected) { hosts.delete(entry); continue; }
      applyHost(entry.host, entry.pageAware);
    }
  }

  function schedulePageDetection() {
    clearTimeout(pageTimer);
    pageTimer = setTimeout(updateHosts, 300);
  }

  function startPageDetection() {
    if (pageObserver || typeof MutationObserver === "undefined") return;
    try {
      pageObserver = new MutationObserver((records) => {
        if (records.some((record) => record.type === "childList" || ["class", "style"].includes(record.attributeName) || record.attributeName?.startsWith("data-"))) schedulePageDetection();
      });
      pageObserver.observe(document.documentElement, { subtree: true, childList: true, attributes: true });
    } catch { pageObserver = null; }
  }

  function setMode(mode) {
    themeMode = VALID_MODES.has(mode) ? mode : "auto";
    try { chrome.storage.local.set({ themeMode }); } catch { }
    if (popupRoot) popupRoot.setAttribute("data-theme", themeForHost(popupRoot, false));
    updateHosts();
    return themeMode;
  }

  async function initializePopup(root = document.documentElement) {
    try {
      popupRoot = root;
      const saved = await chrome.storage.local.get({ themeMode: "auto" });
      themeMode = VALID_MODES.has(saved.themeMode) ? saved.themeMode : "auto";
      root.setAttribute("data-theme", themeForHost(root, false));
      media?.addEventListener?.("change", () => {
        root.setAttribute("data-theme", themeForHost(root, false));
        updateHosts();
      });
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area !== "local" || !changes.themeMode) return;
        themeMode = VALID_MODES.has(changes.themeMode.newValue) ? changes.themeMode.newValue : "auto";
        root.setAttribute("data-theme", themeForHost(root, false));
      });
      return themeMode;
    } catch { return "auto"; }
  }

  media?.addEventListener?.("change", updateHosts);
  chrome.storage.onChanged?.addListener?.((changes, area) => {
    if (area !== "local" || !changes.themeMode) return;
    themeMode = VALID_MODES.has(changes.themeMode.newValue) ? changes.themeMode.newValue : "auto";
    updateHosts();
  });

  globalThis.SuSoTheme = { detectPageTheme, luminanceFromColor, registerHost, setMode, getMode: () => themeMode, initializePopup, cssText };
})();
