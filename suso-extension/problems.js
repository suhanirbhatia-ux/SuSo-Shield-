(() => {
  const AUTH_KEYS = ["spf", "dkim", "dmarc"];
  const CHECK_KEYS = [...AUTH_KEYS, "routing"];
  const NO_RESULT = new Set(["NOT_FOUND", "NOT_VERIFIED", "ERROR"]);
  const AUTH_KNOWN = new Set(["PASS", "FAIL", ...NO_RESULT]);
  const ROUTING_KNOWN = new Set(["NORMAL", "REVIEW", "NOT_FOUND", "ERROR"]);

  function classifyResult(result) {
    const value = result && typeof result === "object" ? result : {};
    const headers = value.headers && typeof value.headers === "object" ? value.headers : {};
    const headerProblems = [];
    const noResultKeys = [];

    for (const key of CHECK_KEYS) {
      const entry = headers[key] && typeof headers[key] === "object" ? headers[key] : {};
      const status = typeof entry.status === "string" ? entry.status : "";
      const noResult = NO_RESULT.has(status)
        || (key === "routing" ? !ROUTING_KNOWN.has(status) : !AUTH_KNOWN.has(status));
      if (noResult) noResultKeys.push(key);
      if ((key === "routing" && status === "REVIEW") || (key !== "routing" && status === "FAIL")) {
        headerProblems.push({
          key,
          status: entry.status,
          source: entry.source,
          details: entry.details,
          findings: Array.isArray(entry.findings) ? entry.findings : []
        });
      }
    }

    const urlProblems = Array.isArray(value.urls) ? value.urls.slice() : [];
    const contentProblems = Array.isArray(value.content_findings) ? value.content_findings.slice() : [];
    return {
      headerProblems,
      urlProblems,
      contentProblems,
      noResultCount: noResultKeys.length,
      noResultKeys,
      totalProblems: headerProblems.length + urlProblems.length + contentProblems.length
    };
  }

  const api = { classifyResult };
  globalThis.SuSoProblems = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
