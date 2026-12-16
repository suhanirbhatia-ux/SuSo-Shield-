(() => {
  let host = null;
  let shadow = null;
  let loading = null;
  let currentState = "";
  let currentResult = null;

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function ensureSurface() {
    if (host?.isConnected && shadow) return;
    host = document.createElement("div");
    host.setAttribute("data-suso-banner-host", "");
    shadow = host.attachShadow({ mode: "closed" });
    const style = element("style");
    style.textContent = `:host{all:initial;font-family:"Google Sans",Roboto,"Segoe UI",Arial,"Noto Sans Devanagari","Nirmala UI",Mangal,sans-serif;color:var(--text)}.banner{position:fixed;z-index:2147483646;inset-block-start:16px;inset-inline-end:16px;width:min(360px,calc(100vw - 32px));padding:12px 14px;border:1px solid var(--border);border-inline-start:4px solid var(--border);border-radius:10px;background:var(--surface);color:var(--text);box-shadow:var(--surface-shadow);overflow-wrap:anywhere}.banner.low{border-inline-start-color:var(--risk-low)}.banner.medium{border-inline-start-color:var(--risk-medium)}.banner.high{border-inline-start-color:var(--risk-high)}.banner.critical{border-inline-start-color:var(--risk-critical)}.banner-head{display:flex;align-items:center;justify-content:space-between;gap:8px}.banner-title{margin:0;color:var(--text);font-size:14px;font-weight:700}.dismiss{min-width:32px;min-height:32px;padding:4px 8px;border:1px solid var(--border);border-radius:7px;background:var(--bg);color:var(--text);font:inherit;font-size:12px;cursor:pointer}.dismiss:focus-visible{outline:2px solid var(--focus);outline-offset:2px}.compact-risk{display:flex;align-items:center;gap:8px;margin-top:8px;color:var(--text)}.compact-risk-score{font-size:20px;font-weight:750;font-variant-numeric:tabular-nums}.compact-risk strong{font-size:16px}.compact-risk small{color:var(--muted-text);font-size:12px}.risk-icon{width:22px;height:22px;flex:none;color:var(--muted-text)}.compact-risk.low .risk-icon,.risk-gauge.low .risk-icon,.risk-gauge-level.low .risk-icon{color:var(--risk-low)}.compact-risk.medium .risk-icon,.risk-gauge.medium .risk-icon,.risk-gauge-level.medium .risk-icon{color:var(--risk-medium)}.compact-risk.high .risk-icon,.risk-gauge.high .risk-icon,.risk-gauge-level.high .risk-icon{color:var(--risk-high)}.compact-risk.critical .risk-icon,.risk-gauge.critical .risk-icon,.risk-gauge-level.critical .risk-icon{color:var(--risk-critical)}.loading-state{display:flex;align-items:center;gap:9px;margin-top:8px;color:var(--text);font-size:14px}.loading-scan{position:relative;display:inline-block;width:28px;height:16px;overflow:hidden;border:1px solid var(--border);border-radius:4px;background:var(--bg)}.loading-scan:after{position:absolute;inset-block:2px;inset-inline-start:0;width:9px;border-radius:2px;background:var(--focus);content:"";animation:scan 1.2s ease-in-out infinite alternate}@keyframes scan{to{transform:translateX(17px)}}@media(prefers-reduced-motion:reduce){.loading-scan:after{animation:none;inset-inline-start:9px}}@media(forced-colors:active){.banner,.dismiss,.loading-scan{border:1px solid CanvasText}.banner{border-inline-start:4px solid Highlight;background:Canvas;color:CanvasText}.banner-title,.compact-risk,.compact-risk small,.loading-state,.dismiss{color:CanvasText}.dismiss{background:Canvas}.risk-icon{color:CanvasText!important}.loading-scan:after{background:Highlight}}`;
    style.textContent += ".banner-headline{margin:8px 0 5px;color:var(--text);font-size:13px;line-height:1.4}.banner-count{margin:0;color:var(--muted-text);font-size:12px;line-height:1.4}";
    shadow.append(style);
    document.documentElement.append(host);
    globalThis.SuSoTheme?.registerHost(host, shadow, true);
  }

  function closeBanner() {
    loading?.stop?.(); loading = null;
    host?.remove(); host = null; shadow = null; currentState = ""; currentResult = null;
  }

  function showLoading() {
    try {
      ensureSurface();
      currentState = "loading"; currentResult = null;
      loading?.stop?.(); shadow.querySelector(".banner")?.remove();
      const section = element("section", "banner"); section.setAttribute("role", "status"); section.setAttribute("aria-live", "polite");
      const anim = element("span", "loading-scan"); anim.setAttribute("aria-hidden", "true");
      const label = element("span", "loading-label", globalThis.SuSoI18n.t("analysing"));
      const row = element("div", "loading-state"); row.append(anim, label); section.append(row); shadow.append(section);
      loading = { stop: () => clearTimeout(timer) };
      const timer = setTimeout(() => { if (label.isConnected) label.textContent = globalThis.SuSoI18n.t("stillWorking"); }, 8000);
    } catch { closeBanner(); }
  }

  function showResult(result) {
    try {
      ensureSurface();
      currentState = "result"; currentResult = result;
      loading?.stop?.(); loading = null;
      shadow.querySelector(".banner")?.remove();
      const level = String(result?.risk_level ?? "");
      const section = element("section", `banner ${["LOW", "MEDIUM", "HIGH", "CRITICAL"].includes(level) ? level.toLowerCase() : ""}`);
      section.setAttribute("role", "status"); section.setAttribute("aria-live", "polite");
      const head = element("div", "banner-head");
      const title = element("h2", "banner-title", globalThis.SuSoI18n.t("scanResult"));
      const dismiss = element("button", "dismiss", globalThis.SuSoI18n.t("close")); dismiss.type = "button"; dismiss.addEventListener("click", closeBanner);
      dismiss.setAttribute("aria-label", globalThis.SuSoI18n.t("dismissBanner"));
      head.append(title, dismiss); section.append(head);
      const compact = element("div", "compact-level"); section.append(compact);
      const levels = { LOW: "levelLow", MEDIUM: "levelMedium", HIGH: "levelHigh", CRITICAL: "levelCritical" };
      const headlineKeys = { LOW: "levelHeadlineLow", MEDIUM: "levelHeadlineMedium", HIGH: "levelHeadlineHigh", CRITICAL: "levelHeadlineCritical" };
      const levelRow = element("div", `compact-risk ${levels[level] ? level.toLowerCase() : "unknown"}`);
      levelRow.append(globalThis.SuSoGauge.createLevelIcon(level));
      levelRow.append(element("strong", "", levels[level] ? globalThis.SuSoI18n.t(levels[level]) : level));
      compact.append(levelRow);
      if (headlineKeys[level]) section.append(element("p", "banner-headline", globalThis.SuSoI18n.t(headlineKeys[level])));
      const total = globalThis.SuSoProblems.classifyResult(result).totalProblems;
      section.append(element("p", "banner-count", total ? globalThis.SuSoI18n.t("bannerWarnings", { n: total }) : globalThis.SuSoI18n.t("bannerNone")));
      shadow.append(section);
    } catch { closeBanner(); }
  }

  chrome.runtime.onMessage.addListener((message) => {
    if (message?.type === "SUSO_SCAN_LOADING") showLoading();
    if (message?.type === "SUSO_SCAN_RESULT") showResult(message.result);
    if (message?.type === "SUSO_SCAN_FAILED") closeBanner();
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local" || !changes.lang || !host?.isConnected) return;
    if (currentState === "loading") showLoading();
    else if (currentState === "result" && currentResult) showResult(currentResult);
  });
  globalThis.SuSoBanner = { showLoading, showResult, close: closeBanner };
})();
