const assert = require("node:assert/strict");
const report = require("../report.js");

const result = {
  analysis_id: "abc123", created_at: "2026-12-16T09:00:00Z", risk_score: 77, risk_level: "CRITICAL", summary: "Returned summary",
  email: { sender: "user@example.test", subject: "Example subject", recipient: "PRIVATE_RECIPIENT", body: "PRIVATE_BODY", headers: "PRIVATE_HEADERS" },
  headers: {
    spf: { status: "NOT_FOUND", source: "UNAVAILABLE", details: "SPF detail" },
    dkim: { status: "PASS", source: "TRUSTED_RECEIVER", details: "DKIM detail" },
    dmarc: { status: "NOT_VERIFIED", source: "UPLOADED_HEADER", details: "DMARC detail" },
    routing: { status: "REVIEW", details: "Routing detail", findings: ["Hop one", "Hop two"] }
  },
  urls: [{ finding_type: "URL_TYPE", severity: "HIGH", description: "URL description", url: "https://sub.example.test/path", evidence: "URL_EVIDENCE", redirect_status: "UNVERIFIED" }],
  content_findings: [{ finding_type: "CONTENT_TYPE", severity: "MEDIUM", description: "Content description", evidence: "CONTENT_EVIDENCE" }],
  reasons: ["Reason one", "Reason two"], limitations: ["Limitation one", "Limitation two", "Limitation three"]
};
const full = report.buildSummary(result, { sender: true, subject: true, urls: true, evidence: true, analysisId: true });
for (const text of ["SuSo Shield full technical report", "Risk score: 77", "Risk level: CRITICAL", "Returned summary", "Analysis ID: abc123", "SPF:\n  Status: NOT_FOUND", "DKIM:\n  Status: PASS", "DMARC:\n  Status: NOT_VERIFIED", "Routing:\n  Status: REVIEW", "Hop one", "Hop two", "URL_TYPE", "HIGH", "URL description", "hxxps://sub[.]example[.]test/path", "UNVERIFIED", "URL_EVIDENCE", "CONTENT_TYPE", "CONTENT_EVIDENCE", "Reason two", "Limitation three", "automated indicator, not proof", "Sender: user@example.test", "Subject: Example subject"]) assert.ok(full.includes(text), `expected report to include ${text}`);
for (const privateValue of ["PRIVATE_RECIPIENT", "PRIVATE_BODY", "PRIVATE_HEADERS"]) assert.equal(full.includes(privateValue), false);
assert.ok(full.includes("- Limitation one\n- Limitation two\n- Limitation three"));
const withoutEvidence = report.buildSummary(result, { sender: false, subject: false, urls: false, evidence: false, analysisId: false });
for (const [key, pattern] of [["sender", /Sender:/], ["subject", /Subject:/], ["urls", /Defanged URLs/], ["evidence", /URL_EVIDENCE|CONTENT_EVIDENCE/], ["analysisId", /Analysis ID:/]]) {
  const options = { sender: true, subject: true, urls: true, evidence: true, analysisId: true, [key]: false };
  const text = report.buildSummary(result, options);
  if (key === "evidence") assert.doesNotMatch(text, pattern); else assert.doesNotMatch(text, pattern);
}
assert.doesNotMatch(withoutEvidence, /URL_EVIDENCE|CONTENT_EVIDENCE|Recipient:|Body:|Raw headers:/);
const draft = report.buildMailto("it@example.test", "x".repeat(1900));
assert.equal(draft.truncated, true);
assert.ok(draft.body.length <= 1800);
assert.match(decodeURIComponent(draft.url), /truncated - use Copy summary/);
assert.throws(() => report.buildMailto("invalid", "summary"));
process.stdout.write("PASS full report, privacy options, defanged URLs, and mailto length handling\n");
