const AUTH_KEYS = ['spf', 'dkim', 'dmarc'];
const KNOWN_NO_RESULT_STATUSES = new Set([
  'NOT_FOUND',
  'NOT_VERIFIED',
  'ERROR',
]);

/**
 * Classifies a backend AnalysisResponse into problems-only vs non-problems.
 * Pure grouping only; never mutates input and never computes scores or levels.
 */
export function classifyResult(result) {
  if (!result || typeof result !== 'object') {
    return {
      headerProblems: [],
      urlProblems: [],
      contentProblems: [],
      totalProblems: 0,
      noResultCount: 0,
    };
  }

  const headers = result.headers && typeof result.headers === 'object'
    ? result.headers
    : {};

  const headerProblems = [];
  let noResultCount = 0;

  for (const key of AUTH_KEYS) {
    const check = headers[key];
    const status = check?.status;
    if (status === 'FAIL') {
      headerProblems.push({
        kind: 'AUTH_FAIL',
        protocol: key.toUpperCase(),
        status,
      });
    } else if (status !== 'PASS') {
      if (KNOWN_NO_RESULT_STATUSES.has(status) || status !== undefined) {
        noResultCount += 1;
      } else {
        noResultCount += 1;
      }
    }
  }

  const routing = headers.routing;
  const routingStatus = routing?.status;
  if (routingStatus === 'REVIEW') {
    headerProblems.push({
      kind: 'ROUTING_REVIEW',
      protocol: 'ROUTING',
      status: routingStatus,
      findings: Array.isArray(routing.findings) ? [...routing.findings] : [],
    });
  } else if (routingStatus !== 'NORMAL') {
    noResultCount += 1;
  }

  const urlProblems = Array.isArray(result.urls) ? [...result.urls] : [];
  const contentProblems = Array.isArray(result.content_findings)
    ? [...result.content_findings]
    : [];

  return {
    headerProblems,
    urlProblems,
    contentProblems,
    totalProblems:
      headerProblems.length + urlProblems.length + contentProblems.length,
    noResultCount,
  };
}
