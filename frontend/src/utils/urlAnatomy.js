const HIDDEN_CHAR_REGEX =
  /[\u0000-\u001F\u007F-\u009F\u200B-\u200D\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/g;

export function sanitizeVisibleText(str) {
  if (typeof str !== 'string') {
    return { text: '', hadHidden: false };
  }
  let hadHidden = false;
  const text = str.replace(HIDDEN_CHAR_REGEX, (ch) => {
    hadHidden = true;
    const hex = ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0');
    return `⟦U+${hex}⟧`;
  });
  return { text, hadHidden };
}

function classifyHost(host) {
  if (!host) return 'unknown';
  const clean = host.endsWith('.') ? host.slice(0, -1) : host;
  if (clean.startsWith('[') && clean.endsWith(']')) {
    return 'ipv6';
  }
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(clean)) {
    return 'ipv4';
  }
  const labels = clean.split('.');
  if (labels.some((l) => l.toLowerCase().startsWith('xn--'))) {
    return 'punycode';
  }
  return 'domain';
}

function parseQueryString(queryStr) {
  if (!queryStr) return [];
  const raw = queryStr.startsWith('?') ? queryStr.slice(1) : queryStr;
  if (!raw) return [];
  return raw.split('&').map((pair) => {
    const eqIdx = pair.indexOf('=');
    if (eqIdx === -1) {
      return { name: pair, value: '' };
    }
    return {
      name: pair.slice(0, eqIdx),
      value: pair.slice(eqIdx + 1),
    };
  });
}

export function parseUrlAnatomy(input) {
  try {
    if (typeof input !== 'string' || !input.trim()) {
      return {
        parseable: false,
        raw: '',
        scheme: null,
        userinfo: null,
        host: null,
        hostKind: 'unknown',
        labels: [],
        port: null,
        path: null,
        pathDecoded: null,
        query: [],
        fragment: null,
        notes: ['EMPTY_OR_INVALID'],
      };
    }

    const { text: raw, hadHidden } = sanitizeVisibleText(input);
    const notes = [];
    if (hadHidden) {
      notes.push('HIDDEN_CHARS');
    }
    if (raw.includes('\\')) {
      notes.push('UNUSUAL_CHARS');
    }

    const schemeMatch = raw.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):(.*)$/);
    let scheme = null;
    let rest = raw;

    if (schemeMatch) {
      scheme = schemeMatch[1].toLowerCase();
      rest = schemeMatch[2];
      if (scheme !== 'http' && scheme !== 'https') {
        notes.push('NOT_A_WEB_LINK');
        return {
          parseable: false,
          raw,
          scheme,
          userinfo: null,
          host: null,
          hostKind: 'unknown',
          labels: [],
          port: null,
          path: null,
          pathDecoded: null,
          query: [],
          fragment: null,
          notes,
        };
      }
      if (rest.startsWith('//')) {
        rest = rest.slice(2);
      }
    }

    // Split fragment
    let fragment = null;
    const hashIdx = rest.indexOf('#');
    if (hashIdx !== -1) {
      fragment = rest.slice(hashIdx + 1);
      rest = rest.slice(0, hashIdx);
    }

    // Split query
    let queryStr = '';
    const qIdx = rest.indexOf('?');
    if (qIdx !== -1) {
      queryStr = rest.slice(qIdx);
      rest = rest.slice(0, qIdx);
    }

    // Split authority and path (handle / or \ as path delimiter)
    let authority = rest;
    let path = '';
    const slashIdx = rest.search(/[\/\\]/);
    if (slashIdx !== -1) {
      authority = rest.slice(0, slashIdx);
      path = rest.slice(slashIdx);
    }

    // Split userinfo@host
    let userinfo = null;
    const atIdx = authority.lastIndexOf('@');
    let hostPort = authority;
    if (atIdx !== -1) {
      userinfo = authority.slice(0, atIdx);
      hostPort = authority.slice(atIdx + 1);
      notes.push('USERINFO_PRESENT');
    }

    // Split host and port (IPv6 aware)
    let host = hostPort;
    let port = null;
    if (hostPort.startsWith('[')) {
      const closeBracket = hostPort.indexOf(']');
      if (closeBracket !== -1) {
        host = hostPort.slice(0, closeBracket + 1);
        const afterBracket = hostPort.slice(closeBracket + 1);
        if (afterBracket.startsWith(':')) {
          port = afterBracket.slice(1) || null;
        }
      }
    } else {
      const colonIdx = hostPort.lastIndexOf(':');
      if (colonIdx !== -1) {
        const possiblePort = hostPort.slice(colonIdx + 1);
        if (/^\d+$/.test(possiblePort)) {
          port = possiblePort;
          host = hostPort.slice(0, colonIdx);
        }
      }
    }

    const normalizedHost = host ? host.toLowerCase() : null;
    const hostKind = classifyHost(normalizedHost);
    if (hostKind === 'ipv4' || hostKind === 'ipv6') {
      notes.push('IP_ADDRESS');
    }

    let labels = [];
    if (normalizedHost) {
      if (hostKind === 'ipv6') {
        labels = [normalizedHost];
      } else {
        const hostNoDot = normalizedHost.endsWith('.')
          ? normalizedHost.slice(0, -1)
          : normalizedHost;
        labels = hostNoDot ? hostNoDot.split('.') : [];
      }
    }

    let pathDecoded = null;
    if (path) {
      try {
        const decoded = decodeURIComponent(path);
        if (decoded !== path) {
          pathDecoded = decoded;
        }
      } catch {
        pathDecoded = null;
      }
    }

    return {
      parseable: true,
      raw,
      scheme,
      userinfo,
      host: normalizedHost,
      hostKind,
      labels,
      port,
      path: path || null,
      pathDecoded,
      query: parseQueryString(queryStr),
      fragment,
      notes,
    };
  } catch {
    return {
      parseable: false,
      raw: typeof input === 'string' ? input : '',
      scheme: null,
      userinfo: null,
      host: null,
      hostKind: 'unknown',
      labels: [],
      port: null,
      path: null,
      pathDecoded: null,
      query: [],
      fragment: null,
      notes: ['PARSE_ERROR'],
    };
  }
}

export function matchBackendDomain(parsed, finding) {
  const raw = parsed?.raw || '';
  const evidence = finding?.evidence;
  let evidenceRange = null;
  if (typeof evidence === 'string' && evidence.length > 0) {
    const idx = raw.indexOf(evidence);
    if (idx !== -1) {
      evidenceRange = { start: idx, end: idx + evidence.length };
    }
  }

  const rawDomain = finding?.domain;
  if (typeof rawDomain !== 'string' || !rawDomain.trim()) {
    return {
      matched: false,
      highlightedIndices: [],
      message: 'The analysis did not report a domain for this link.',
      evidenceRange,
    };
  }

  const domain = rawDomain.trim().toLowerCase().replace(/\.$/, '');
  const labels = Array.isArray(parsed?.labels) ? parsed.labels : [];
  const hostNoDot = (parsed?.host || '').toLowerCase().replace(/\.$/, '');

  if (!hostNoDot || labels.length === 0) {
    return {
      matched: false,
      highlightedIndices: [],
      message: `Reported domain: ${rawDomain}`,
      evidenceRange,
    };
  }

  // 1. Exact full host match
  if (hostNoDot === domain) {
    return {
      matched: true,
      highlightedIndices: labels.map((_, i) => i),
      message: null,
      evidenceRange,
    };
  }

  // 2. Host ends with "." + domain
  const domainLabels = domain.split('.');
  if (hostNoDot.endsWith(`.${domain}`) && labels.length >= domainLabels.length) {
    const startIdx = labels.length - domainLabels.length;
    return {
      matched: true,
      highlightedIndices: domainLabels.map((_, i) => startIdx + i),
      message: null,
      evidenceRange,
    };
  }

  // 3. Whole-label sequence inside the host
  for (let i = 0; i <= labels.length - domainLabels.length; i++) {
    let allMatch = true;
    for (let j = 0; j < domainLabels.length; j++) {
      if (labels[i + j].toLowerCase() !== domainLabels[j]) {
        allMatch = false;
        break;
      }
    }
    if (allMatch) {
      return {
        matched: true,
        highlightedIndices: domainLabels.map((_, j) => i + j),
        message: null,
        evidenceRange,
      };
    }
  }

  return {
    matched: false,
    highlightedIndices: [],
    message: `Reported domain: ${rawDomain}`,
    evidenceRange,
  };
}
