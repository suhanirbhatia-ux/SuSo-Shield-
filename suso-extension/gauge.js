(() => {
  const SVG_NS = "http://www.w3.org/2000/svg";
  const circumference = Math.PI * 45;
  const animatedKeys = new WeakMap();
  const activeArcs = new Set();
  const iconKinds = new Set(["LOW", "MEDIUM", "HIGH", "CRITICAL"]);
  const motionPreference = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)") || null;

  motionPreference?.addEventListener?.("change", (event) => {
    if (!event.matches) return;
    for (const arc of activeArcs) arc.setAttribute("stroke-dashoffset", arc.dataset.finalOffset || "0");
    activeArcs.clear();
  });

  function arcGeometry(score) {
    if (typeof score !== "number" || !Number.isFinite(score)) return { valid: false, endAngle: null, path: "", fraction: null };
    const bounded = Math.min(100, Math.max(0, score));
    const endAngle = 180 + bounded * 1.8;
    const path = "M 15 60 A 45 45 0 0 1 105 60";
    return { valid: true, endAngle, path, fraction: bounded / 100 };
  }

  function svgNode(name, attrs = {}) {
    const node = document.createElementNS(SVG_NS, name);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
    return node;
  }

  function createLevelIcon(level, label = "") {
    const icon = svgNode("svg", { class: `risk-icon ${iconKinds.has(level) ? level.toLowerCase() : "unknown"}`, viewBox: "0 0 24 24", "aria-hidden": "true", focusable: "false" });
    if (level === "LOW") {
      icon.append(svgNode("circle", { cx: 12, cy: 12, r: 9, fill: "none", stroke: "currentColor", "stroke-width": 2 }));
      icon.append(svgNode("path", { d: "m7.5 12.2 3 3 6-6.5", fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round" }));
    } else if (level === "MEDIUM") {
      icon.append(svgNode("circle", { cx: 12, cy: 12, r: 9, fill: "none", stroke: "currentColor", "stroke-width": 2 }));
      const mark = svgNode("text", { x: 12, y: 17, "text-anchor": "middle", "font-size": 15, "font-weight": 700, fill: "currentColor" }); mark.textContent = "i"; icon.append(mark);
    } else if (level === "HIGH") {
      icon.append(svgNode("path", { d: "M12 2.8 22 21H2L12 2.8Z", fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linejoin": "round" }));
      const mark = svgNode("text", { x: 12, y: 17, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "currentColor" }); mark.textContent = "!"; icon.append(mark);
    } else if (level === "CRITICAL") {
      icon.append(svgNode("path", { d: "M8 2.5h8l5.5 5.5v8L16 21.5H8L2.5 16V8L8 2.5Z", fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linejoin": "round" }));
      const mark = svgNode("text", { x: 12, y: 17, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "currentColor" }); mark.textContent = "!"; icon.append(mark);
    } else {
      icon.append(svgNode("circle", { cx: 12, cy: 12, r: 9, fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-dasharray": "2 2" }));
    }
    if (label) icon.setAttribute("aria-label", label);
    return icon;
  }

  function localizedLevel(level, i18n) {
    const keys = { LOW: "levelLow", MEDIUM: "levelMedium", HIGH: "levelHigh", CRITICAL: "levelCritical" };
    return keys[level] ? i18n.t(keys[level]) : String(level ?? "");
  }

  function renderCompactLevel(parent, result, i18n) {
    try {
      const level = String(result?.risk_level ?? "");
      const row = document.createElement("div"); row.className = `compact-risk ${iconKinds.has(level) ? level.toLowerCase() : "unknown"}`;
      const icon = createLevelIcon(level);
      const score = document.createElement("span"); score.className = "compact-risk-score";
      score.textContent = typeof result?.risk_score === "number" && Number.isFinite(result.risk_score) ? String(result.risk_score) : i18n.t("scoreUnavailable");
      const label = document.createElement("strong"); label.textContent = localizedLevel(level, i18n);
      row.append(score, icon, label); parent.replaceChildren(row); return row;
    } catch { return null; }
  }

  function renderRiskGauge(container, result, i18n) {
    try {
      const level = String(result?.risk_level ?? "");
      const geometry = arcGeometry(result?.risk_score);
      const key = String(result?.analysis_id ?? "");
      const shouldAnimate = key && animatedKeys.get(container) !== key && !motionPreference?.matches;
      if (key) animatedKeys.set(container, key);
      const wrapper = document.createElement("section"); wrapper.className = "risk-gauge-wrap";
      const visual = document.createElement("div"); visual.className = `risk-gauge ${iconKinds.has(level) ? level.toLowerCase() : "unknown"}`;
      if (geometry.valid) {
        const svg = svgNode("svg", { viewBox: "0 0 120 70", role: "img", "aria-label": i18n.t("gaugeAria", { score: String(result.risk_score), level: localizedLevel(level, i18n) }) });
        svg.append(svgNode("path", { class: "risk-arc-track", d: "M 15 60 A 45 45 0 0 1 105 60" }));
        const finalOffset = circumference * (1 - geometry.fraction);
        const path = svgNode("path", { class: "risk-arc", d: geometry.path, "stroke-dasharray": `${circumference} ${circumference}`, "stroke-dashoffset": shouldAnimate ? circumference : finalOffset });
        path.dataset.finalOffset = String(finalOffset);
        svg.append(path); visual.append(svg);
        if (shouldAnimate) {
          activeArcs.add(path);
          requestAnimationFrame(() => path.setAttribute("stroke-dashoffset", path.dataset.finalOffset));
          setTimeout(() => activeArcs.delete(path), 900);
        }
      } else {
        const unavailable = document.createElement("p"); unavailable.className = "score-unavailable"; unavailable.textContent = i18n.t("scoreUnavailable"); visual.append(unavailable);
      }
      const value = document.createElement("div"); value.className = "risk-gauge-value";
      if (geometry.valid) {
        const number = document.createElement("strong"); number.textContent = String(result.risk_score);
        const denominator = document.createElement("span"); denominator.textContent = "/100"; value.append(number, denominator);
      }
      const details = document.createElement("div"); details.className = `risk-gauge-level ${iconKinds.has(level) ? level.toLowerCase() : "unknown"}`;
      details.append(createLevelIcon(level));
      const text = document.createElement("div"); text.className = "risk-gauge-level-text";
      const label = document.createElement("strong"); label.textContent = localizedLevel(level, i18n);
      const raw = document.createElement("small"); raw.textContent = level;
      text.append(label, raw); details.append(text);
      wrapper.append(visual, value, details);
      container.replaceChildren(wrapper);
      return wrapper;
    } catch { return null; }
  }

  globalThis.SuSoGauge = { arcGeometry, createLevelIcon, renderRiskGauge, renderCompactLevel };
})();
