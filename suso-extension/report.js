(() => {
  function defangUrl(value) {
    try {
      const url = new URL(value);
      const lower = value.toLowerCase();
      const start = lower.indexOf(url.host.toLowerCase());
      const end = start + url.host.length;
      const prefix = value.slice(0, start).replace(/^http/i, "hxxp");
      return prefix + url.host.replace(/\./g, "[.]") + value.slice(end);
    } catch { return String(value).replace(/^http/i, "hxxp"); }
  }
  function buildSummary(result, options = {}) {
    const lines = ["SuSo Shield automated assessment", `Time: ${result.created_at || ""}`];
    if (options.analysisId !== false) lines.push(`Analysis ID: ${result.analysis_id || ""}`);
    lines.push(`Risk: ${result.risk_score} / 100 - ${result.risk_level}`, result.summary || "");
    const headers = result.headers || {};
    lines.push("", "Headers:", ...["spf", "dkim", "dmarc"].map((key) => `${key.toUpperCase()}: ${headers[key]?.status || ""} · ${headers[key]?.source || ""}`), `Routing: ${headers.routing?.status || ""}`);
    const urls = Array.isArray(result.urls) ? result.urls : [];
    const content = Array.isArray(result.content_findings) ? result.content_findings : [];
    lines.push("", "Findings:");
    for (const finding of [...urls, ...content]) lines.push(`- ${finding.finding_type || ""} · ${finding.severity || ""}: ${finding.description || ""}`);
    if (options.sender && result.email?.sender) lines.push("", `Sender: ${result.email.sender}`);
    if (options.subject && result.email?.subject) lines.push(`Subject: ${result.email.subject}`);
    if (options.urls && urls.length) lines.push("", "Flagged URLs:", ...urls.map((finding) => `- ${defangUrl(finding.url || "")}`));
    if (options.evidence) {
      const evidence = [...urls, ...content].filter((finding) => finding.evidence);
      if (evidence.length) lines.push("", "Evidence:", ...evidence.map((finding) => `- "${finding.evidence}"`));
    }
    lines.push("", "This is an automated indicator, not proof. Generated offline by SuSo Shield. Email body and headers are not included.");
    for (const limitation of (Array.isArray(result.limitations) ? result.limitations : []).slice(0, 2)) lines.push(`- ${limitation}`);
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
