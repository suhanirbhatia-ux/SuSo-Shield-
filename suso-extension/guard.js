(() => {
  const INTERCEPT_SEVERITIES = ["HIGH", "MEDIUM"];
  const ALLOW_CONTINUE = true;
  const ANATOMY_DEFAULT_OPEN = false;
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
    s.textContent = '.suso-guard-mark[data-suso-severity="HIGH"]{outline:3px double Highlight!important;outline-offset:2px!important}.suso-guard-mark[data-suso-severity="MEDIUM"]{outline:2px dashed Highlight!important;outline-offset:2px!important}.suso-guard-mark[data-suso-severity="LOW"]{outline:2px dotted Highlight!important;outline-offset:2px!important}';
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
        a.classList.add("suso-guard-mark"); a.dataset.susoSeverity = severity;
        a.title = `SuSo Shield: ${globalThis.SuSoI18n.explain(matched[0]?.finding_type).title}`;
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
    css.textContent = `:host{all:initial;font-family:Google Sans,Roboto,Segoe UI,Arial,Noto Sans Devanagari,Nirmala UI,Mangal,sans-serif;color:var(--text)}.scrim{position:fixed;inset:0;z-index:2147483647;background:var(--scrim);display:grid;place-items:center;padding:16px}.dialog{width:min(520px,100%);max-height:82vh;overflow:auto;padding:18px;border:1px solid var(--border);border-radius:12px;background:var(--surface);box-shadow:var(--surface-shadow);color:var(--text);overflow-wrap:anywhere}.heading{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:14px}.title{margin:0;color:var(--text);font-size:17px;line-height:1.35}.badge,.severity-chip{display:inline-flex;align-items:center;gap:5px;padding:4px 8px;border:1px solid var(--border);border-radius:999px;background:var(--bg);color:var(--text);font-size:12px;font-weight:700}.badge.high,.severity-chip.high{border-style:double;border-width:3px}.badge.medium,.severity-chip.medium{border-style:dashed}.risk-icon{width:18px;height:18px;flex:none}.findings{display:grid;gap:9px}.finding,.link-box{padding:11px;border:1px solid var(--border);border-radius:9px;background:var(--bg);min-width:0}.finding p{margin:0;color:var(--text);font-size:14px;line-height:1.5;overflow-wrap:anywhere;white-space:pre-wrap}.finding p+p{margin-top:7px}.evidence-tag{display:block;max-height:5.5em;margin-bottom:8px;padding:8px;overflow:hidden;border-inline-start:3px solid var(--focus);background:var(--surface);color:var(--text);font:12px/1.5 ui-monospace,Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere}.evidence-tag.expanded{max-height:none}.evidence-toggle{min-height:28px;margin-bottom:8px;padding:4px 7px;border:1px solid var(--border);border-radius:7px;background:var(--surface);color:var(--focus);font:inherit;font-size:12px;cursor:pointer}.finding-heading{display:flex;flex-wrap:wrap;align-items:center;gap:7px;margin-bottom:7px}.finding-type{color:var(--text);font-size:14px;font-weight:700}.finding-type-raw{color:var(--muted-text);font:12px/1.4 ui-monospace,Consolas,monospace;overflow-wrap:anywhere}.plain-note{margin-top:8px;padding:9px;border-inline-start:3px solid var(--focus);background:var(--surface);color:var(--text);font-size:14px;line-height:1.5;overflow-wrap:anywhere}.plain-note strong{display:block}.plain-note p{margin-top:5px}.link-box{margin-top:12px}.link-row+.link-row{margin-top:11px}.link-label{display:block;margin-bottom:4px;color:var(--muted-text);font-size:12px;font-weight:650}.link-value{display:block;color:var(--text);font-size:14px;line-height:1.5;overflow-wrap:anywhere;white-space:pre-wrap}.actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}.actions button{min-height:36px;padding:7px 12px;border:1px solid var(--border);border-radius:8px;background:var(--bg);color:var(--text);font:inherit;font-size:14px;cursor:pointer}.actions .back{border-color:var(--focus);background:var(--focus);color:var(--primary-text)}button:focus-visible,summary:focus-visible{outline:2px solid var(--focus);outline-offset:2px}.url-anatomy{margin-top:8px;padding:9px;border:1px solid var(--border);border-radius:8px;background:var(--surface);color:var(--text);overflow-wrap:anywhere}.anatomy-heading,.anatomy-parts-title{margin:0 0 7px;color:var(--text);font-size:14px}.anatomy-raw-row,.anatomy-part-row{display:flex;align-items:baseline;flex-wrap:wrap;gap:5px;margin-top:5px;line-height:1.5}.anatomy-row-label,.anatomy-part-label,.anatomy-chip-caption,.anatomy-note,.anatomy-domain-note,.anatomy-domain-fallback,.anatomy-tooltip{color:var(--muted-text);font-size:12px}.anatomy-raw,.anatomy-value,.anatomy-chip-value{color:var(--text);font:12px/1.5 ui-monospace,Consolas,monospace;overflow-wrap:anywhere;white-space:pre-wrap;unicode-bidi:isolate;direction:ltr}.anatomy-evidence-range{border-bottom:2px dotted var(--focus)}.anatomy-small-toggle{min-height:28px;padding:4px 7px;border:1px solid var(--border);border-radius:6px;background:var(--surface);color:var(--focus);font:inherit;font-size:12px;cursor:pointer}.anatomy-disclosure{margin-top:8px}.anatomy-disclosure>summary{color:var(--focus);font-size:14px;cursor:pointer}.anatomy-segment-bar{display:flex;flex-wrap:wrap;gap:4px;margin-top:8px}.anatomy-chip{display:inline-flex;flex-direction:column;gap:3px;max-width:100%;padding:5px;border:1px solid var(--border);border-radius:6px;background:var(--bg);overflow-wrap:anywhere}.anatomy-host-group{display:inline-flex;flex-wrap:wrap;gap:3px}.anatomy-host-dot,.anatomy-separator{color:var(--muted-text)}.anatomy-reported{text-decoration:underline 3px var(--focus);text-underline-offset:3px}.anatomy-reported-tag,.anatomy-evidence-tag{display:inline-block;margin-inline-start:4px;padding:2px 4px;border:1px solid var(--focus);color:var(--text);font-size:12px}.anatomy-evidence-tag{border-style:dotted;border-color:var(--focus)}.anatomy-tooltip[hidden]{display:none}.anatomy-parts{margin-top:8px;padding-top:6px;border-top:1px solid var(--border)}.anatomy-query-row{padding-inline-start:8px}.anatomy-fallback{overflow-wrap:anywhere;white-space:pre-wrap;unicode-bidi:isolate;direction:ltr}@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}@media(forced-colors:active){.scrim{background:Canvas}.dialog,.finding,.link-box,.url-anatomy,.anatomy-chip,.actions button{border:1px solid ButtonText;background:ButtonFace;color:ButtonText}.title,.badge,.finding p,.finding-type,.plain-note,.link-value,.anatomy-heading,.anatomy-parts-title,.anatomy-raw,.anatomy-value,.anatomy-chip-value{color:CanvasText}.actions .back{border-color:Highlight;background:Highlight;color:HighlightText}}`;
    const anatomyStyle = document.createElement("style");
    anatomyStyle.textContent = `.anatomy-fallback{overflow-wrap:anywhere;white-space:pre-wrap;unicode-bidi:isolate;direction:ltr}`;
    const box = document.createElement("section"); box.className = "scrim";
    const card = document.createElement("div"); card.className = "dialog"; card.setAttribute("role", "dialog"); card.setAttribute("aria-modal", "true"); card.setAttribute("aria-label", "SuSo Shield link warning");
    const heading = document.createElement("header"); heading.className = "heading";
    const title = document.createElement("h2"); title.className = "title"; title.textContent = i18n.t("warningTitle");
    const badge = document.createElement("span"); badge.className = `badge ${String(mark.severity).toLowerCase()}`;
    badge.append(globalThis.SuSoGauge.createLevelIcon(mark.severity));
    const badgeLevels = { LOW: "levelLow", MEDIUM: "levelMedium", HIGH: "levelHigh" };
    const badgeText = document.createElement("span"); badgeText.textContent = badgeLevels[mark.severity] ? i18n.t(badgeLevels[mark.severity]) : mark.severity; badge.append(badgeText);
    heading.append(title, badge); card.append(css, anatomyStyle, heading);
    const findings = document.createElement("div"); findings.className = "findings";
    function anatomyDisclosure(summaryText, url, finding, openByDefault) {
      const disclosure = document.createElement("details");
      disclosure.className = "anatomy-disclosure";
      disclosure.open = openByDefault;
      const summary = document.createElement("summary"); summary.textContent = summaryText;
      const view = document.createElement("div");
      disclosure.append(summary, view);
      try {
        const parsed = globalThis.SuSoUrlAnatomy.parseUrlAnatomy(url);
        globalThis.SuSoUrlAnatomyUi.renderUrlAnatomy(view, parsed, finding, i18n);
      } catch {
        const raw = document.createElement("code"); raw.className = "anatomy-fallback";
        raw.textContent = globalThis.SuSoUrlAnatomy.visibleText(url);
        view.append(raw);
      }
      return disclosure;
    }
    for (const f of mark.findings) {
      const item = document.createElement("article"); item.className = "finding";
      const fullEvidence = String(f.evidence ?? "");
      const evidence = document.createElement("code"); evidence.className = "evidence-tag";
      const evidenceLabel = document.createElement("span"); evidenceLabel.className = "link-label"; evidenceLabel.textContent = i18n.t("fromEmail"); item.append(evidenceLabel);
      const expanded = fullEvidence.length <= 240;
      evidence.textContent = expanded ? fullEvidence : `${fullEvidence.slice(0, 240)}…`;
      item.append(evidence);
      if (!expanded) {
        let isExpanded = false;
        const toggle = document.createElement("button"); toggle.className = "evidence-toggle"; toggle.type = "button"; toggle.textContent = i18n.t("showFull");
        toggle.setAttribute("aria-expanded", "false");
        toggle.addEventListener("click", () => {
          isExpanded = !isExpanded; evidence.textContent = isExpanded ? fullEvidence : `${fullEvidence.slice(0, 240)}…`;
          evidence.classList.toggle("expanded", isExpanded); toggle.textContent = i18n.t(isExpanded ? "showLess" : "showFull");
          toggle.setAttribute("aria-expanded", String(isExpanded));
        });
        item.append(toggle);
      }
      const findingHeading = document.createElement("div"); findingHeading.className = "finding-heading";
      const severity = String(f.severity ?? "");
      const severityLabels = { LOW: "levelLow", MEDIUM: "levelMedium", HIGH: "levelHigh" };
      const severityChip = document.createElement("span"); severityChip.className = `severity-chip ${severity.toLowerCase()}`;
      severityChip.append(globalThis.SuSoGauge.createLevelIcon(severity));
      const severityText = document.createElement("span"); severityText.textContent = severityLabels[severity] ? i18n.t(severityLabels[severity]) : severity; severityChip.append(severityText);
      const findingType = String(f.finding_type ?? "");
      const typeText = document.createElement("span"); typeText.className = "finding-type";
      const explanation = i18n.explain(findingType);
      const localizedType = explanation.title;
      typeText.textContent = localizedType;
      findingHeading.append(severityChip, typeText);
      if (i18n.getAdvancedView()) {
        const rawType = document.createElement("code"); rawType.className = "finding-type-raw"; rawType.textContent = findingType; findingHeading.append(rawType);
      }
      item.append(findingHeading);
      if (i18n.getAdvancedView()) {
        const desc = document.createElement("p"); desc.textContent = String(f.description ?? ""); item.append(desc);
        const redirect = document.createElement("p"); redirect.textContent = `${i18n.t("redirectStatus")}: ${String(f.redirect_status ?? "")}`; item.append(redirect);
      }
      const note = document.createElement("div"); note.className = "plain-note";
      const what = document.createElement("p"); what.textContent = `${i18n.t("whatMeans")}: ${explanation.what}`;
      const todo = document.createElement("p"); todo.textContent = `${i18n.t("whatTodo")}: ${explanation.todo}`;
      note.append(what, todo); item.append(note);
      item.append(anatomyDisclosure(i18n.t("linkAnatomyTitle"), mark.href, f, ANATOMY_DEFAULT_OPEN));
      const visibleText = a.innerText || a.textContent || "";
      const textAnatomy = globalThis.SuSoUrlAnatomy.parseUrlAnatomy(visibleText);
      if (textAnatomy.parseable) item.append(anatomyDisclosure(i18n.t("anatomyTextLabel"), visibleText, null, false));
      findings.append(item);
    }
    card.append(findings);
    const details = document.createElement("div"); details.className = "link-box";
    for (const [labelText, value] of [[i18n.t("linkTextShows"), (a.innerText || a.textContent || "").slice(0, 300)], [i18n.t("linkGoesTo"), mark.href.slice(0, 500)]]) { const row = document.createElement("div"); row.className = "link-row"; const label = document.createElement("span"); label.className = "link-label"; label.textContent = labelText; const text = document.createElement("span"); text.className = "link-value"; text.textContent = value; row.append(label, text); details.append(row); }
    card.append(details);
    const actions = document.createElement("div"); actions.className = "actions";
    const back = document.createElement("button"); back.className = "back"; back.textContent = i18n.t("goBack"); back.addEventListener("click", closeModal); actions.append(back);
    if (ALLOW_CONTINUE) { const go = document.createElement("button"); go.textContent = i18n.t("continueAnyway"); go.addEventListener("click", () => { allowedLinks.add(a); closeModal(); window.open(mark.href, "_blank", "noopener,noreferrer"); }); actions.append(go); }
    const copy = document.createElement("button"); copy.textContent = i18n.t("copyLink"); copy.addEventListener("click", () => navigator.clipboard?.writeText(mark.href).catch(() => {})); actions.append(copy); card.append(actions);
    const key = (e) => {
      if (e.key === "Escape") { e.preventDefault(); closeModal(); }
      else if (e.key === "Tab") {
        const focusable = [...card.querySelectorAll('button:not([disabled]), summary, [tabindex="0"]')]
          .filter((node) => node.getClientRects().length > 0);
        if (!focusable.length) { e.preventDefault(); back.focus(); return; }
        const active = root.activeElement;
        const index = focusable.indexOf(active);
        const next = e.shiftKey
          ? (index <= 0 ? focusable[focusable.length - 1] : focusable[index - 1])
          : (index < 0 || index === focusable.length - 1 ? focusable[0] : focusable[index + 1]);
        e.preventDefault(); next.focus();
      }
    };
    const langRoot = document.createElement("html"); langRoot.lang = i18n.getLang(); langRoot.append(box);
    root.addEventListener("keydown", key); root.append(css, langRoot); document.documentElement.append(host);
    globalThis.SuSoTheme?.registerHost(host, root, true);
    activeWarning = { anchor: a, mark }; back.focus();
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
    if (changes.lang || changes.plainMode || changes.advancedView) {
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
