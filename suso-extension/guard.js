(() => {
  const INTERCEPT_SEVERITIES = ["HIGH", "MEDIUM"];
  const ALLOW_CONTINUE = true;
  const STYLE_ID = "suso-click-guard-style";
  let enabled = true;
  let urls = [];
  let container = null;
  let observer = null;
  let timer = 0;
  let messageKey = "";
  let allowedLinks = new WeakSet();
  let modalHost = null;
  let activeWarning = null;
  const marks = new Map();
  const severityRank = { LOW: 1, MEDIUM: 2, HIGH: 3 };

  function activeMessage() {
    const main = document.querySelector('[role="main"]') || document;
    const body = [...main.querySelectorAll('.a3s.aiL, .a3s, [data-message-id] .ii.gt, .ii.gt')]
      .filter((el) => el.getClientRects().length).at(-1);
    if (!body) return { body: null, key: "" };
    const msg = body.closest('.adn, .gs, [data-message-id]') || body;
    return { body, key: msg.getAttribute('data-message-id') || msg.getAttribute('data-legacy-message-id') || `${location.href}|${body.textContent?.slice(0, 120)}` };
  }
  function normalized(raw, anchor) {
    try {
      let value = raw || "";
      if (anchor?.dataset?.saferedirecturl) value = anchor.dataset.saferedirecturl;
      let u = new URL(value, location.href);
      if (u.hostname.toLowerCase() === "www.google.com" && u.pathname === "/url" && u.searchParams.has("q")) u = new URL(u.searchParams.get("q"));
      if (!["http:", "https:"].includes(u.protocol)) return null;
      u.hash = ""; u.hostname = u.hostname.toLowerCase();
      let result = u.href;
      if (result.endsWith("/")) result = result.slice(0, -1);
      return { value: result, hostname: u.hostname };
    } catch { return null; }
  }
  function clearMarks() {
    for (const [a, old] of marks) { a.classList.remove("suso-guard-mark"); a.removeAttribute("title"); }
    marks.clear();
  }
  function style() {
    if (document.getElementById(STYLE_ID)) return;
    const s = document.createElement("style"); s.id = STYLE_ID;
    s.textContent = '.suso-guard-mark[data-suso-severity="HIGH"]{outline:2px solid #c62828!important;outline-offset:2px!important}.suso-guard-mark[data-suso-severity="MEDIUM"]{outline:2px solid #ef6c00!important;outline-offset:2px!important}.suso-guard-mark[data-suso-severity="LOW"]{outline:2px solid #f9a825!important;outline-offset:2px!important}';
    (document.head || document.documentElement).append(s);
  }
  function apply() {
    try {
      const found = activeMessage();
      if (found.key !== messageKey) { clearMarks(); allowedLinks = new WeakSet(); messageKey = found.key; }
      if (!enabled || !found.body || !urls.length) { clearMarks(); return; }
      container = found.body; style();
      for (const a of container.querySelectorAll("a[href]")) {
        const raw = a.getAttribute("href") || "";
        if (/^(mailto:|tel:|javascript:)/i.test(raw)) continue;
        const link = normalized(raw, a); if (!link) continue;
        const matched = urls.filter((f) => { const n = normalized(f.url); return n?.value === link.value || (f.domain && link.hostname === String(f.domain).toLowerCase()); });
        if (!matched.length) continue;
        const severity = matched.reduce((best, f) => severityRank[String(f.severity).toUpperCase()] > severityRank[best] ? String(f.severity).toUpperCase() : best, "LOW");
        const description = matched.find((f) => String(f.severity).toUpperCase() === severity)?.description || "";
        a.classList.add("suso-guard-mark"); a.dataset.susoSeverity = severity;
        a.title = `SuSo Shield: ${severity} - ${description}`;
        marks.set(a, { findings: matched, severity, href: link.value });
      }
    } catch { /* Fail open so Gmail remains usable. */ }
  }
  function schedule() { clearTimeout(timer); timer = setTimeout(apply, 300); }
  function closeModal() { modalHost?.remove(); modalHost = null; activeWarning = null; }
  function warn(a, mark) {
    if (allowedLinks.has(a)) return;
    closeModal();
    const i18n = globalThis.SuSoI18n;
    const host = document.createElement("div"); modalHost = host;
    host.setAttribute("lang", i18n.getLang());
    const root = host.attachShadow({ mode: "closed" });
    const css = document.createElement("style");
    css.textContent = `:host{all:initial;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI","Noto Sans Devanagari","Nirmala UI",Mangal,sans-serif;color:#e2e8f0}.scrim{position:fixed;inset:0;z-index:2147483647;background:rgba(2,6,23,.76);backdrop-filter:blur(3px);display:grid;place-items:center;padding:20px}.dialog{width:min(520px,100%);max-height:min(82vh,680px);overflow:auto;padding:22px;border:1px solid #334155;border-radius:16px;background:#0b1220;box-shadow:0 24px 80px rgba(0,0,0,.55);overflow-wrap:anywhere}.heading{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;margin-bottom:16px}.title{margin:0;color:#f8fafc;font-size:17px;line-height:1.35;font-weight:700}.badge{flex:none;padding:5px 9px;border:1px solid;border-radius:999px;font-size:10px;font-weight:750;letter-spacing:.06em}.high{color:#fda4af;border-color:#7f1d1d;background:#451a22}.medium{color:#fdba74;border-color:#7c2d12;background:#3b2118}.low{color:#fde68a;border-color:#713f12;background:#332711}.findings{display:grid;gap:9px}.finding,.link-box{padding:12px;border:1px solid #243247;border-radius:10px;background:#111b2c;min-width:0}.finding p{margin:0;color:#cbd5e1;font-size:12px;line-height:1.55;overflow-wrap:anywhere;white-space:pre-wrap}.finding p+p{margin-top:7px}.plain-note{margin-top:8px;padding:9px;border-left:2px solid #a855f7;background:rgb(126 34 206 / 10%);color:#ddd6fe;font-size:12px;line-height:1.55;overflow-wrap:anywhere}.plain-note strong{display:block;color:#e9d5ff}.plain-note p{margin-top:5px}.link-box{margin-top:12px}.link-row+.link-row{margin-top:11px}.link-label{display:block;margin-bottom:4px;color:#94a3b8;font-size:10px;font-weight:650}.link-value{display:block;color:#e2e8f0;font-size:12px;line-height:1.5;overflow-wrap:anywhere;white-space:pre-wrap}.actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px}.actions button{min-height:36px;padding:7px 13px;border:1px solid #475569;border-radius:8px;background:#172235;color:#e2e8f0;font:inherit;font-size:12px;font-weight:600;cursor:pointer;white-space:normal}.actions .back{border-color:#9333ea;background:#7e22ce;color:#fff}.actions button:hover{filter:brightness(1.15)}.actions button:focus-visible{outline:2px solid #c084fc;outline-offset:2px}`;
    const box = document.createElement("section"); box.className = "scrim";
    const card = document.createElement("div"); card.className = "dialog"; card.setAttribute("role", "dialog"); card.setAttribute("aria-modal", "true"); card.setAttribute("aria-label", "SuSo Shield link warning");
    const heading = document.createElement("header"); heading.className = "heading";
    const title = document.createElement("h2"); title.className = "title"; title.textContent = i18n.t("warningTitle");
    const badge = document.createElement("span"); badge.className = `badge ${mark.severity.toLowerCase()}`; badge.textContent = mark.severity; heading.append(title, badge); card.append(css, heading);
    const findings = document.createElement("div"); findings.className = "findings";
    for (const f of mark.findings) { const item = document.createElement("article"); item.className = "finding"; const desc = document.createElement("p"); desc.textContent = f.description || ""; const evidence = document.createElement("p"); evidence.textContent = `${i18n.t("evidence")}: ${f.evidence || ""}`; const redirect = document.createElement("p"); redirect.textContent = `${i18n.t("redirectStatus")}: ${f.redirect_status || "UNVERIFIED"}`; item.append(desc, evidence, redirect); if (i18n.getPlainMode()) { const explanation = i18n.explain(f.finding_type); const note = document.createElement("div"); note.className = "plain-note"; const simple = document.createElement("strong"); simple.textContent = i18n.t("simpleWords"); const friendlyTitle = document.createElement("p"); friendlyTitle.textContent = explanation.title; const what = document.createElement("p"); what.textContent = `${i18n.t("what")}: ${explanation.what}`; const todo = document.createElement("p"); todo.textContent = `${i18n.t("todo")}: ${explanation.todo}`; note.append(simple, friendlyTitle, what, todo); item.append(note); } findings.append(item); }
    card.append(findings);
    const details = document.createElement("div"); details.className = "link-box";
    for (const [labelText, value] of [[i18n.t("linkTextShows"), (a.innerText || a.textContent || "").slice(0, 300)], [i18n.t("linkGoesTo"), mark.href.slice(0, 500)]]) { const row = document.createElement("div"); row.className = "link-row"; const label = document.createElement("span"); label.className = "link-label"; label.textContent = labelText; const text = document.createElement("span"); text.className = "link-value"; text.textContent = value; row.append(label, text); details.append(row); }
    card.append(details);
    const actions = document.createElement("div"); actions.className = "actions";
    const back = document.createElement("button"); back.className = "back"; back.textContent = i18n.t("goBack"); back.addEventListener("click", closeModal); actions.append(back);
    if (ALLOW_CONTINUE) { const go = document.createElement("button"); go.textContent = i18n.t("continueAnyway"); go.addEventListener("click", () => { allowedLinks.add(a); closeModal(); window.open(mark.href, "_blank", "noopener,noreferrer"); }); actions.append(go); }
    const copy = document.createElement("button"); copy.textContent = i18n.t("copyLink"); copy.addEventListener("click", () => navigator.clipboard?.writeText(mark.href).catch(() => {})); actions.append(copy); card.append(actions);
    const key = (e) => { if (e.key === "Escape") { e.preventDefault(); closeModal(); } else if (e.key === "Tab") { e.preventDefault(); (document.activeElement === back ? card.querySelectorAll("button").item(1) : back).focus(); } };
    const langRoot = document.createElement("html"); langRoot.lang = i18n.getLang(); langRoot.append(box);
    root.addEventListener("keydown", key); root.append(css, langRoot); document.documentElement.append(host); activeWarning = { anchor: a, mark }; back.focus();
  }
  function intercept(e) {
    try { const a = e.target?.closest?.("a[href]"); const mark = marks.get(a); if (!mark || !INTERCEPT_SEVERITIES.includes(mark.severity) || allowedLinks.has(a)) return; e.preventDefault(); e.stopImmediatePropagation(); warn(a, mark); } catch { }
  }
  function setState(state) {
    enabled = state.enabled !== false; if (Array.isArray(state.urls)) urls = state.urls;
    const now = activeMessage(); if (now.key !== messageKey) { clearMarks(); allowedLinks = new WeakSet(); messageKey = now.key; }
    apply();
  }
  chrome.runtime.onMessage.addListener((m) => { if (m?.type === "APPLY_GUARD") setState({ urls: m.urls, enabled }); if (m?.type === "SET_GUARD") setState(m); });
  chrome.storage.local.get({ clickGuardEnabled: true }, (v) => { enabled = v.clickGuardEnabled !== false; apply(); });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes.clickGuardEnabled) enabled = changes.clickGuardEnabled.newValue !== false;
    if (changes.lang || changes.plainMode) {
      const warning = activeWarning;
      if (warning) { closeModal(); warn(warning.anchor, warning.mark); }
      apply();
    }
  });
  globalThis.SuSoI18n?.ready.then(() => {
    const warning = activeWarning;
    if (warning) { closeModal(); warn(warning.anchor, warning.mark); }
  });
  document.addEventListener("click", intercept, true); document.addEventListener("auxclick", intercept, true);
  observer = new MutationObserver(schedule); observer.observe(document.documentElement, { childList: true, subtree: true });
})();
