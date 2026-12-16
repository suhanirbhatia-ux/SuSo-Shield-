const assert = require("node:assert/strict");
const { classifyResult } = require("../problems.js");

const allMissing = { headers: Object.fromEntries(["spf", "dkim", "dmarc", "routing"].map((key) => [key, { status: "NOT_FOUND" }])), urls: [], content_findings: [] };
let classified = classifyResult(allMissing);
assert.equal(classified.totalProblems, 0);
assert.equal(classified.noResultCount, 4);

classified = classifyResult({ headers: { spf: { status: "FAIL", source: "X", details: "D", findings: [] } } });
assert.equal(classified.headerProblems[0].key, "spf");
for (const status of ["PASS", "NOT_VERIFIED", "ERROR"]) {
  classified = classifyResult({ headers: { spf: { status } } });
  assert.equal(classified.headerProblems.length, 0);
}
classified = classifyResult({ headers: { routing: { status: "REVIEW", findings: ["hop"] } } });
assert.equal(classified.headerProblems[0].findings[0], "hop");
assert.equal(classifyResult({ headers: { routing: { status: "NORMAL" } } }).headerProblems.length, 0);

const firstUrl = { finding_type: "A" }, secondUrl = { finding_type: "B" }, finding = { finding_type: "C" };
classified = classifyResult({ urls: [firstUrl, secondUrl], content_findings: [finding] });
assert.deepEqual(classified.urlProblems, [firstUrl, secondUrl]);
assert.deepEqual(classified.contentProblems, [finding]);
assert.equal(classified.totalProblems, 3);
assert.equal(classifyResult({ headers: { spf: { status: "FUTURE" } } }).noResultCount, 4);
for (const input of [null, undefined, {}]) assert.doesNotThrow(() => classifyResult(input));

let seed = 0x12345678;
function random() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 0x100000000; }
const statuses = ["PASS", "FAIL", "NOT_FOUND", "NOT_VERIFIED", "ERROR", "NORMAL", "REVIEW", "FUTURE", null];
for (let i = 0; i < 300; i++) {
  const input = random() < 0.12 ? null : {
    headers: Object.fromEntries(["spf", "dkim", "dmarc", "routing"].map((key) => [key, random() < 0.2 ? null : { status: statuses[Math.floor(random() * statuses.length)], findings: random() < 0.5 ? [] : [random()] } ])),
    urls: random() < 0.5 ? [] : [random()], content_findings: random() < 0.5 ? [] : [random()]
  };
  assert.doesNotThrow(() => classifyResult(input));
}
const immutable = { headers: { spf: { status: "FAIL", findings: ["x"] } }, urls: [{ url: "x" }], content_findings: [] };
const snapshot = structuredClone(immutable);
classifyResult(immutable);
assert.deepEqual(immutable, snapshot);
process.stdout.write("PASS problems classifier: status rules, order, edge inputs, fuzz loop, immutability\n");
