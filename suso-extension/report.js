(() => {
  function defangUrl(value) {
    const source = String(value ?? "");
    try {
      const url = new URL(source);
      const lower = source.toLowerCase();
      const start = lower.indexOf(url.host.toLowerCase());
      const end = start + url.host.length;
      const prefix = source.slice(0, start).replace(/^http/i, "hxxp");
      return prefix + url.host.replace(/\./g, "[.]" ) + source.slice(end);
    } catch { return source.replace(/^http/i, "hxxp"); }
  }
  function value(item, key) { return item && item[key] != null ? String(item[key]) : ""; }
  function buildSummary(result = {}, options = {}) {
    const email = result.email && typeof result.email === "object" ? result.email : {};
    const headers = result.headers && typeof result.headers === "object" ? result.headers : {};
    const urls = Array.isArray(result.urls) ? result.urls : [];
    const content = Array.isArray(result.content_findings) ? result.content_findings : [];
    const lines = ["SuSo Shield full technical report", `Time: ${value(result, "created_at")}`];
    if (options.analysisId !== false) lines.push(`Analysis ID: ${value(result, "analysis_id")}`);
    lines.push(`Risk score: ${value(result, "risk_score")}`, `Risk level: ${value(result, "risk_level")}`, `Summary: ${value(result, "summary")}`);
    if (options.sender && email.sender) lines.push(`Sender: ${String(email.sender)}`);
    if (options.subject && email.subject) lines.push(`Subject: ${String(email.subject)}`);

    lines.push("", "Authentication and routing (full):");
    for (const key of ["spf", "dkim", "dmarc"]) {
      const item = headers[key] && typeof headers[key] === "object" ? headers[key] : {};
      lines.push(`${key.toUpperCase()}:`, `  Status: ${value(item, "status")}`, `  Source: ${value(item, "source")}`, `  Details: ${value(item, "details")}`);
    }
    const routing = headers.routing && typeof headers.routing === "object" ? headers.routing : {};
    lines.push("Routing:", `  Status: ${value(routing, "status")}`, `  Details: ${value(routing, "details")}`, "  Findings:");
    for (const finding of Array.isArray(routing.findings) ? routing.findings : []) lines.push(`  - ${String(finding)}`);

    lines.push("", "URL findings (full):");
    if (!urls.length) lines.push("(none)");
    for (const finding of urls) {
      lines.push(`- Finding type: ${value(finding, "finding_type")}`, `  Severity: ${value(finding, "severity")}`, `  Description: ${value(finding, "description")}`);
      if (options.urls) lines.push(`  URL: ${defangUrl(finding?.url)}`);
      lines.push(`  Redirect status: ${value(finding, "redirect_status")}`);
      if (options.evidence && finding?.evidence) lines.push(`  Evidence: "${String(finding.evidence)}"`);
    }
    if (options.urls && urls.length) lines.push("", "Defanged URLs (full):", ...urls.map((finding) => `- ${defangUrl(finding?.url)}`));

    lines.push("", "Content findings (full):");
    if (!content.length) lines.push("(none)");
    for (const finding of content) {
      lines.push(`- Finding type: ${value(finding, "finding_type")}`, `  Severity: ${value(finding, "severity")}`, `  Description: ${value(finding, "description")}`);
      if (options.evidence && finding?.evidence) lines.push(`  Evidence: "${String(finding.evidence)}"`);
    }
    lines.push("", "Scoring reasons:");
    for (const reason of Array.isArray(result.reasons) ? result.reasons : []) lines.push(`- ${String(reason)}`);
    lines.push("", "Limitations:");
    for (const limitation of Array.isArray(result.limitations) ? result.limitations : []) lines.push(`- ${String(limitation)}`);
    lines.push("", "This is an automated indicator, not proof. Generated offline by SuSo Shield. Email body and headers are not included.");
    return lines.join("\n");
  }
  function buildMailto(email, summary, maxLength = 1800) {
    if (!/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(email)) throw new Error("Invalid recipient address");
    const truncated = summary.length > maxLength;
    const body = truncated ? `${summary.slice(0, maxLength - 55)}\n\n(truncated - use Copy summary for the full text)` : summary;
    return { url: `mailto:${email}?subject=${encodeURIComponent("SuSo Shield automated assessment")}&body=${encodeURIComponent(body)}`, truncated, body };
  }
  const api = { defangUrl, buildSummary, buildMailto };
  globalThis.SuSoReport = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
