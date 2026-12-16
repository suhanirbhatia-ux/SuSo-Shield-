(() => {
  let tooltipSequence = 0;

  function translator(lang) {
    if (typeof lang === "function") return lang;
    if (lang && typeof lang.t === "function") return lang.t.bind(lang);
    if (globalThis.SuSoI18n?.t) return globalThis.SuSoI18n.t;
    return (key) => key;
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function truncateMiddle(value, limit = 180) {
    const text = String(value ?? "");
    const units = typeof Intl.Segmenter === "function"
      ? [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text)].map((part) => part.segment)
      : Array.from(text);
    if (units.length <= limit) return text;
    const side = Math.floor((limit - 1) / 2);
    return `${units.slice(0, side).join("")}…${units.slice(units.length - side).join("")}`;
  }

  function appendToggledValue(parent, value, t, threshold = 180) {
    const raw = String(value ?? "");
    const code = element("code", "anatomy-value", globalThis.SuSoUrlAnatomy.visibleText(raw.length > threshold ? truncateMiddle(raw, threshold) : raw));
    parent.append(code);
    if (raw.length > threshold) {
      const toggle = element("button", "anatomy-small-toggle", t("anatomyShowFull"));
      toggle.type = "button";
      toggle.setAttribute("aria-expanded", "false");
      toggle.addEventListener("click", () => {
        const full = toggle.getAttribute("aria-expanded") !== "true";
        toggle.setAttribute("aria-expanded", String(full));
        code.textContent = globalThis.SuSoUrlAnatomy.visibleText(full ? raw : truncateMiddle(raw, threshold));
        toggle.textContent = t(full ? "anatomyShowLess" : "anatomyShowFull");
      });
      parent.append(toggle);
    }
  }

  function renderUrlAnatomy(container, parsed, finding, lang) {
    const t = translator(lang);
    try {
      container.replaceChildren();
      const match = globalThis.SuSoUrlAnatomy.matchBackendDomain(parsed, finding || {});
      const root = element("div", "url-anatomy");
      const heading = element("h3", "anatomy-heading", t("linkAnatomyTitle"));
      root.append(heading);

      const rawRow = element("div", "anatomy-raw-row");
      const rawLabel = element("span", "anatomy-row-label", t("anatomyRaw"));
      const rawCode = element("code", "anatomy-raw");
      const raw = String(parsed?.raw ?? "");
      const rawTruncated = raw.length > 200;
      const rawShown = rawTruncated ? truncateMiddle(raw, 200) : raw;
      const evidenceRange = match.evidenceRange;
      const appendRawText = (value) => rawCode.append(document.createTextNode(globalThis.SuSoUrlAnatomy.visibleText(value)));
      if (evidenceRange && !rawTruncated) {
        appendRawText(raw.slice(0, evidenceRange.start));
        rawCode.append(element("span", "anatomy-evidence-range", globalThis.SuSoUrlAnatomy.visibleText(raw.slice(evidenceRange.start, evidenceRange.end))));
        appendRawText(raw.slice(evidenceRange.end));
      } else appendRawText(rawShown);
      rawRow.append(rawLabel, rawCode);
      if (rawTruncated) {
        const toggle = element("button", "anatomy-small-toggle", t("anatomyShowFull"));
        toggle.type = "button";
        toggle.setAttribute("aria-expanded", "false");
        toggle.addEventListener("click", () => {
          const full = toggle.getAttribute("aria-expanded") !== "true";
          toggle.setAttribute("aria-expanded", String(full));
          rawCode.replaceChildren();
          if (full && evidenceRange) {
            appendRawText(raw.slice(0, evidenceRange.start));
            rawCode.append(element("span", "anatomy-evidence-range", globalThis.SuSoUrlAnatomy.visibleText(raw.slice(evidenceRange.start, evidenceRange.end))));
            appendRawText(raw.slice(evidenceRange.end));
          } else appendRawText(full ? raw : truncateMiddle(raw, 200));
          toggle.textContent = t(full ? "anatomyShowLess" : "anatomyShowFull");
        });
        rawRow.append(toggle);
      }
      root.append(rawRow);

      const notes = [];
      if (parsed?.notes?.includes("non_web_scheme")) notes.push(t("anatomyNotWebLink"));
      if (parsed?.userinfo !== null && parsed?.userinfo !== undefined) notes.push(t("anatomyUserinfoNote"));
      if (["ipv4", "ipv6"].includes(parsed?.hostKind)) notes.push(t("anatomyIpNote"));
      if (parsed?.hostKind === "punycode") notes.push(t("anatomyPunycodeNote"));
      if (parsed?.notes?.includes("hidden_chars")) notes.push(t("anatomyHiddenNote"));
      if (parsed?.notes?.includes("unusual_chars")) notes.push(t("anatomyUnusualNote"));
      for (const noteText of notes) root.append(element("p", "anatomy-note", noteText));

      if (!parsed?.parseable) {
        if (!parsed?.notes?.includes("non_web_scheme")) root.append(element("p", "anatomy-note", t("anatomyNotWebLink")));
        container.append(root);
        return;
      }

      const segmentBar = element("div", "anatomy-segment-bar");
      const parts = [];
      const localeHost = parsed.scheme ? parsed.host : String(parsed.host || "").toLowerCase();
      const labels = parsed.hostKind === "ipv6" ? [localeHost] : (parsed.labels || []);
      const hostLabels = !parsed.scheme ? labels.map((label) => label.toLowerCase()) : labels;
      const appendChip = (captionKey, tipKey, value, extraClass = "") => {
        const chip = element("span", `anatomy-chip ${extraClass}`.trim());
        chip.tabIndex = 0;
        const caption = element("span", "anatomy-chip-caption", t(captionKey));
        const tooltip = element("span", "anatomy-tooltip", t(tipKey));
        const id = `suso-anatomy-tip-${++tooltipSequence}`;
        tooltip.id = id;
        tooltip.hidden = true;
        chip.setAttribute("aria-describedby", id);
        const reveal = () => { tooltip.hidden = false; };
        const hide = () => { if (!chip.matches(":focus")) tooltip.hidden = true; };
        chip.addEventListener("focus", reveal);
        chip.addEventListener("blur", () => { tooltip.hidden = true; });
        chip.addEventListener("pointerenter", reveal);
        chip.addEventListener("pointerleave", hide);
        chip.append(caption);
        appendToggledValue(chip, value, t, 120);
        chip.append(tooltip);
        segmentBar.append(chip);
        return chip;
      };
      const separator = () => segmentBar.append(element("span", "anatomy-separator", "|"));
      appendChip("anatomyScheme", "anatomySchemeTip", parsed.scheme || t("anatomyNoScheme"));
      if (parsed.userinfo !== null) { separator(); appendChip("anatomyUserinfo", "anatomyUserinfoTip", `${parsed.userinfo}@`); }
      separator();
      const hostGroup = element("span", "anatomy-host-group");
      hostLabels.forEach((label, index) => {
        const hostChip = appendChip("anatomyHost", "anatomyHostTip", label, match.highlightHost || match.highlightedLabels.includes(index) ? "anatomy-reported" : "");
        hostGroup.append(hostChip);
        if (index < hostLabels.length - 1 || parsed.hostTrailingDot) {
          hostGroup.append(element("span", "anatomy-host-dot", "."));
        }
        if ((match.highlightHost || match.highlightedLabels.includes(index)) && !hostGroup.querySelector(".anatomy-reported-tag")) {
          hostChip.append(element("span", "anatomy-reported-tag", t("anatomyReportedBy")));
        }
      });
      segmentBar.append(hostGroup);
      if (parsed.port !== null) { separator(); appendChip("anatomyPort", "anatomyPortTip", `:${parsed.port}`); }
      if (parsed.path) { separator(); appendChip("anatomyPath", "anatomyPathTip", parsed.path); }
      if (parsed.query.length) { separator(); appendChip("anatomyQuery", "anatomyQueryTip", `?${parsed.query.map((item) => item.name + (item.value ? `=${item.value}` : "")).join("&")}`); }
      if (parsed.fragment !== null) { separator(); appendChip("anatomyFragment", "anatomyFragmentTip", `#${parsed.fragment}`); }
      root.append(segmentBar);

      const partsList = element("div", "anatomy-parts");
      partsList.append(element("h4", "anatomy-parts-title", t("anatomyParts")));
      const addPart = (labelKey, value) => {
        const row = element("div", "anatomy-part-row");
        row.append(element("span", "anatomy-part-label", `${t(labelKey)}: `));
        appendToggledValue(row, value, t);
        partsList.append(row);
        parts.push(row);
      };
      addPart("anatomyScheme", parsed.scheme || t("anatomyNoScheme"));
      if (parsed.userinfo !== null) addPart("anatomyUserinfo", `${parsed.userinfo}@`);
      const hostRow = element("div", "anatomy-part-row");
      hostRow.append(element("span", "anatomy-part-label", `${t("anatomyHost")}: `));
      appendToggledValue(hostRow, localeHost + (parsed.hostTrailingDot ? "." : ""), t);
      if (match.noDomainReported) hostRow.append(element("span", "anatomy-domain-note", t("anatomyNoDomain")));
      else if (match.reportDomainFallback) {
        hostRow.append(element("span", "anatomy-domain-note", `${t("anatomyReportedDomain")}: `), element("code", "anatomy-value", globalThis.SuSoUrlAnatomy.visibleText(match.reportedDomain)));
      }
      partsList.append(hostRow);
      if (match.highlightHost || match.highlightedLabels.length) hostRow.append(element("span", "anatomy-reported-tag", t("anatomyReportedBy")));
      if (parsed.port !== null) addPart("anatomyPort", parsed.port);
      if (parsed.path) addPart("anatomyPath", parsed.path);
      for (const item of parsed.query) {
        const row = element("div", "anatomy-part-row anatomy-query-row");
        row.append(element("span", "anatomy-part-label", `${t("anatomyQuery")}: `), element("code", "anatomy-value", globalThis.SuSoUrlAnatomy.visibleText(item.name)), element("span", "anatomy-query-equals", "="));
        appendToggledValue(row, item.value, t, 100);
        partsList.append(row);
      }
      if (parsed.fragment !== null) addPart("anatomyFragment", parsed.fragment);
      if (parsed.pathDecoded !== parsed.path) {
        const row = element("div", "anatomy-part-row");
        row.append(element("span", "anatomy-part-label", `${t("anatomyDecodedPath")} (${t("anatomyDisplayOnly")}): `));
        appendToggledValue(row, parsed.pathDecoded, t);
        partsList.append(row);
      }
      root.append(partsList);

      if (match.evidenceRange) {
        root.append(element("span", "anatomy-evidence-tag", t("anatomyEvidence")));
      }
      container.append(root);
    } catch {
      try {
        container.replaceChildren();
        const fallback = element("code", "anatomy-fallback", globalThis.SuSoUrlAnatomy.visibleText(parsed?.raw ?? ""));
        container.append(fallback);
      } catch { /* Keep the host view usable if rendering fails. */ }
    }
  }

  globalThis.SuSoUrlAnatomyUi = { renderUrlAnatomy };
  if (typeof module !== "undefined" && module.exports) module.exports = globalThis.SuSoUrlAnatomyUi;
})();
