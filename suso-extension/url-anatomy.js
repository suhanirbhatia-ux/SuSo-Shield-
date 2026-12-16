(() => {
  const EMPTY = {
    parseable: false, raw: "", scheme: null, userinfo: null, host: "", hostKind: "unknown",
    labels: [], port: null, path: "", pathDecoded: "", query: [], fragment: null, notes: []
  };
  const HIDDEN = /[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/u;

  function toRaw(input) {
    if (input == null) return "";
    try { return typeof input === "string" ? input : String(input); }
    catch { return ""; }
  }

  function visibleText(value) {
    return toRaw(value).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/gu, (character) => {
      const point = character.codePointAt(0) || 0;
      return `⟦U+${point.toString(16).toUpperCase().padStart(4, "0")}⟧`;
    });
  }

  function parseQuery(value) {
    if (!value) return [];
    return value.split("&").map((part) => {
      const equals = part.indexOf("=");
      return equals < 0 ? { name: part, value: "" } : { name: part.slice(0, equals), value: part.slice(equals + 1) };
    });
  }

  function isIpv4(host) {
    const octets = host.split(".");
    return octets.length === 4 && octets.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255);
  }

  function isIpv6(host) {
    try { return new URL(`http://${host}/`).hostname.toLowerCase() === host.toLowerCase(); }
    catch { return false; }
  }

  function parseUrlAnatomy(input) {
    const raw = toRaw(input);
    const notes = [];
    const addNote = (note) => { if (!notes.includes(note)) notes.push(note); };
    const result = { ...EMPTY, raw, notes };
    if (HIDDEN.test(raw)) addNote("hidden_chars");
    if (/[\\\s"<>]/u.test(raw)) addNote("unusual_chars");

    const schemeMatch = raw.match(/^([A-Za-z][A-Za-z0-9+.-]*):/);
    const scheme = schemeMatch ? schemeMatch[1] : null;
    result.scheme = scheme;
    if (scheme && !/^https?$/i.test(scheme)) {
      addNote("non_web_scheme");
      return result;
    }
    if (typeof input !== "string" || !raw.trim()) return result;

    const hasScheme = Boolean(scheme);
    const authorityStart = hasScheme ? schemeMatch[0].length : 0;
    if (hasScheme && raw.slice(authorityStart, authorityStart + 2) !== "//") return result;
    const start = authorityStart + (hasScheme ? 2 : 0);
    let end = raw.length;
    for (const delimiter of ["/", "?", "#"]) {
      const index = raw.indexOf(delimiter, start);
      if (index >= 0 && index < end) end = index;
    }
    const authority = raw.slice(start, end);
    const at = authority.lastIndexOf("@");
    const authorityHost = at >= 0 ? authority.slice(at + 1) : authority;
    result.userinfo = at >= 0 ? authority.slice(0, at) : null;
    if (!authorityHost) return result;

    let hostPort = authorityHost;
    if (hostPort.startsWith("[")) {
      const closing = hostPort.indexOf("]");
      if (closing < 0) {
        result.host = hostPort;
        result.hostKind = "unknown";
        return result;
      }
      result.host = hostPort.slice(0, closing + 1);
      const tail = hostPort.slice(closing + 1);
      if (tail.startsWith(":")) result.port = tail.slice(1) || null;
      else if (tail) { result.host += tail; result.hostKind = "unknown"; }
      else result.hostKind = isIpv6(result.host) ? "ipv6" : "unknown";
    } else {
      const colon = hostPort.lastIndexOf(":");
      if (colon >= 0 && hostPort.indexOf(":") === colon) {
        result.host = hostPort.slice(0, colon);
        result.port = hostPort.slice(colon + 1) || null;
      } else {
        result.host = hostPort;
      }
      const labels = result.host.split(".");
      if (isIpv4(result.host)) result.hostKind = "ipv4";
      else if (labels.some((label) => /^xn--/i.test(label))) result.hostKind = "punycode";
      else if (result.host && /^[\p{L}\p{N}_.-]+$/u.test(result.host)) result.hostKind = "domain";
    }

    const trailingDot = result.host.endsWith(".");
    result.labels = result.host.startsWith("[") ? [result.host] : result.host.split(".").filter((label, index, labels) => !(trailingDot && index === labels.length - 1));
    result.hostTrailingDot = trailingDot;

    let cursor = end;
    let tail = raw.slice(cursor);
    if (tail.startsWith("/")) {
      const pathEnd = [tail.indexOf("?"), tail.indexOf("#")].filter((index) => index >= 0).sort((a, b) => a - b)[0];
      const length = pathEnd === undefined ? tail.length : pathEnd;
      result.path = tail.slice(0, length);
      tail = tail.slice(length);
      cursor += length;
    }
    if (tail.startsWith("?")) {
      const queryEnd = tail.indexOf("#");
      const queryText = queryEnd < 0 ? tail.slice(1) : tail.slice(1, queryEnd);
      result.query = parseQuery(queryText);
      tail = queryEnd < 0 ? "" : tail.slice(queryEnd);
    }
    if (tail.startsWith("#")) result.fragment = tail.slice(1);

    try { result.pathDecoded = decodeURIComponent(result.path); }
    catch { result.pathDecoded = result.path; }
    if (HIDDEN.test(result.pathDecoded)) addNote("hidden_chars");
    result.parseable = Boolean(result.host);
    if (!hasScheme && result.host && !result.host.includes(".") && result.host !== "localhost" && result.hostKind !== "ipv4" && result.hostKind !== "ipv6") {
      result.parseable = false;
    }
    return result;
  }

  function matchBackendDomain(parsed, finding) {
    const host = String(parsed?.host || "");
    const rawDomain = finding?.domain == null ? "" : String(finding.domain).trim();
    const evidence = typeof finding?.evidence === "string" ? finding.evidence : "";
    const index = evidence ? String(parsed?.raw || "").indexOf(evidence) : -1;
    const output = {
      highlightedLabels: [], highlightHost: false, reportedDomain: rawDomain || null,
      noDomainReported: !rawDomain, reportDomainFallback: false,
      evidenceRange: index < 0 ? null : { start: index, end: index + evidence.length }
    };
    if (!rawDomain || !host) return output;

    const normalizedHost = host.replace(/\.$/, "").toLowerCase();
    const normalizedDomain = rawDomain.replace(/\.$/, "").toLowerCase();
    if (!normalizedDomain) { output.noDomainReported = true; output.reportedDomain = null; return output; }
    if (normalizedHost === normalizedDomain) {
      output.highlightHost = true;
      output.highlightedLabels = (parsed.labels || []).map((_, labelIndex) => labelIndex);
      output.reportedDomain = null;
      return output;
    }
    const hostLabels = (parsed.labels || []).map((label) => label.toLowerCase());
    const domainLabels = normalizedDomain.split(".").filter(Boolean);
    if (domainLabels.length && domainLabels.length <= hostLabels.length) {
      for (let offset = 0; offset <= hostLabels.length - domainLabels.length; offset += 1) {
        if (domainLabels.every((label, index) => hostLabels[offset + index] === label)) {
          output.highlightedLabels = domainLabels.map((_, index) => offset + index);
          output.reportedDomain = null;
          return output;
        }
      }
    }
    output.reportDomainFallback = true;
    return output;
  }

  globalThis.SuSoUrlAnatomy = { parseUrlAnatomy, matchBackendDomain, visibleText };
  if (typeof module !== "undefined" && module.exports) module.exports = globalThis.SuSoUrlAnatomy;
})();
