const assert = require("node:assert/strict");
globalThis.SuSoProblems = require("../problems.js");
const { buildDefaultViewModel, buildAdvancedViewModel } = require("../view-model.js");

const result = {
  risk_level: "HIGH", risk_score: 91, summary: "BACKEND_SUMMARY", reasons: ["BACKEND_REASON"], limitations: ["BACKEND_LIMIT"],
  headers: { spf: { status: "PASS" }, dkim: { status: "FAIL" }, dmarc: { status: "NOT_FOUND" }, routing: { status: "NORMAL" } },
  urls: [{ finding_type: "URL", severity: "HIGH", description: "BACKEND_DESC", evidence: "quote" }], content_findings: []
};
const simple = JSON.stringify(buildDefaultViewModel(result));
for (const hidden of ["BACKEND_SUMMARY", "BACKEND_REASON", "BACKEND_LIMIT", '"spf"', '"dkim"', '"dmarc"', '"PASS"', '"FAIL"', '"REVIEW"', '"NORMAL"']) assert.equal(simple.includes(hidden), false);
for (const hidden of ["BACKEND_DESC", '"source"', '"details"', '"findings"']) assert.equal(simple.includes(hidden), false);
const advanced = JSON.stringify(buildAdvancedViewModel(result));
for (const visible of ["BACKEND_SUMMARY", "BACKEND_REASON", "BACKEND_LIMIT", '"spf"', '"PASS"', '"NORMAL"']) assert.equal(advanced.includes(visible), true);
process.stdout.write("PASS default and Advanced view models keep their intended data boundaries\n");
