const assert = require("node:assert/strict");
const report = require("../report.js");

const result = {
  created_at: "2026-12-16T10:00:00Z", analysis_id: "abc123", risk_score: 62, risk_level: "HIGH",
  summary: "Automated summary", email: { sender: "user@example.test", subject: "Example subject", recipient: "PRIVATE_RECIPIENT", body: "PRIVATE_BODY", headers: "PRIVATE_HEADERS" },
  headers: { spf: { status: "NOT_FOUND", source: "UNAVAILABLE" }, dkim: { status: "PASS", source: "TRUSTED_RECEIVER" }, dmarc: { status: "FAIL", source: "UPLOADED_HEADER" }, routing: { status: "REVIEW" } },
  urls: [{ finding_type: "URL_TYPE", severity: "HIGH", description: "Description", url: "https://sub.example.test/path", evidence: "URL_EVIDENCE" }],
  content_findings: [{ finding_type: "CONTENT_TYPE", severity: "MEDIUM", description: "Content description", evidence: "CONTENT_EVIDENCE" }],
  limitations: ["Limitation one", "Limitation two", "Limitation three"]
};
assert.equal(report.defangUrl("https://sub.example.test/path"), "hxxps://sub[.]example[.]test/path");
const full = report.buildSummary(result, { sender: true, subject: true, urls: true, evidence: true, analysisId: true });
assert.match(full, /62 \/ 100 - HIGH/);
assert.match(full, /URL_TYPE · HIGH/);
assert.match(full, /hxxps:\/\/sub\[\.\]example\[\.\]test/);
assert.match(full, /"URL_EVIDENCE"/);
assert.match(full, /user@example\.test/);
assert.match(full, /Example subject/);
assert.doesNotMatch(full, /PRIVATE_RECIPIENT|PRIVATE_BODY|PRIVATE_HEADERS|Limitation three/);
const minimal = report.buildSummary(result, { sender: false, subject: false, urls: false, evidence: false, analysisId: false });
assert.doesNotMatch(minimal, /Analysis ID|Sender:|Subject:|Flagged URLs|Evidence:|URL_EVIDENCE/);
assert.match(minimal, /This is an automated indicator, not proof/);
for (const [key, pattern] of [["sender", /Sender:/], ["subject", /Subject:/], ["urls", /Flagged URLs:/], ["evidence", /URL_EVIDENCE|CONTENT_EVIDENCE/], ["analysisId", /Analysis ID:/]]) {
  const options = { sender: true, subject: true, urls: true, evidence: true, analysisId: true, [key]: false };
  assert.doesNotMatch(report.buildSummary(result, options), pattern);
}
const draft = report.buildMailto("it@example.test", "x".repeat(3000), 1800);
assert.equal(draft.truncated, true);
assert.match(decodeURIComponent(draft.url), /truncated - use Copy summary/);
assert.ok(draft.body.length < 1800);
process.stdout.write("PASS report options, privacy exclusions, URL defanging, and mailto truncation\n");
