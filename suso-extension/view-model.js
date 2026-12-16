(() => {
  function buildDefaultViewModel(result, classification = globalThis.SuSoProblems.classifyResult(result)) {
    const value = result && typeof result === "object" ? result : {};
    const cleanFinding = (finding) => ({
      finding_type: finding?.finding_type,
      severity: finding?.severity,
      evidence: finding?.evidence,
      url: finding?.url,
      domain: finding?.domain
    });
    return {
      risk_level: value.risk_level,
      problems: {
        headerProblems: classification.headerProblems.map(({ key }) => ({ problemKind: key === "routing" ? "routing" : "auth" })),
        urlProblems: classification.urlProblems.map(cleanFinding),
        contentProblems: classification.contentProblems.map(cleanFinding),
        noResultCount: classification.noResultCount,
        totalProblems: classification.totalProblems
      },
      headlineLevel: value.risk_level
    };
  }

  function buildAdvancedViewModel(result) {
    return result && typeof result === "object" ? { ...result } : {};
  }

  const api = { buildDefaultViewModel, buildAdvancedViewModel };
  globalThis.SuSoViewModel = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
