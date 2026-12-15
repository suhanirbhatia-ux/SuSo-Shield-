// verified 2026-12-16 - re-verify before demo; do not add other contacts
(() => {
  const OFFICIAL_CHANNELS = [
    { id: "cybercrime", name: "National Cyber Crime Reporting Portal", url: "https://cybercrime.gov.in" },
    { id: "helpline", name: "National Cyber Crime Helpline", phone: "1930", note: "For financial fraud / if money was lost" },
    { id: "certin", name: "CERT-In", email: "incident@cert-in.org.in", phone: "1800-11-4949", url: "https://www.cert-in.org.in" }
  ];
  globalThis.SuSoReportConfig = { OFFICIAL_CHANNELS };
  if (typeof module !== "undefined" && module.exports) module.exports = { OFFICIAL_CHANNELS };
})();
