const assert = require("node:assert/strict");
const { parseUrlAnatomy, matchBackendDomain, visibleText } = require("../url-anatomy.js");

const vectors = [
  ["https://login.paypa1-secure.example.test/verify?id=7#top", { scheme: "https", userinfo: null, host: "login.paypa1-secure.example.test", labels: ["login", "paypa1-secure", "example", "test"], port: null, path: "/verify", query: [{ name: "id", value: "7" }], fragment: "top" }],
  ["https://paypal.com@evil.example.test/login", { userinfo: "paypal.com", host: "evil.example.test", path: "/login" }],
  ["http://192.0.2.1:8080/login", { host: "192.0.2.1", hostKind: "ipv4", port: "8080" }],
  ["http://[2001:db8::1]/a", { host: "[2001:db8::1]", hostKind: "ipv6" }],
  ["https://xn--pple-43d.example.test/", { hostKind: "punycode" }],
  ["https://example.test/a%2Fb%20c?redirect=https%3A%2F%2Fother.example.test%2F&next=%2Fhome", { path: "/a%2Fb%20c", pathDecoded: "/a/b c", query: [{ name: "redirect", value: "https%3A%2F%2Fother.example.test%2F" }, { name: "next", value: "%2Fhome" }] }],
  ["EXAMPLE.TEST./x", { scheme: null, host: "EXAMPLE.TEST.", labels: ["EXAMPLE", "TEST"], path: "/x", hostTrailingDot: true }],
  ["https://example.test\\@evil.example.test/", { host: "evil.example.test", userinfo: "example.test\\" }],
  ["https://example.test/\u202Eevil.exe", { host: "example.test" }],
  ["https://example.test/path with spaces and \"quotes\"", { host: "example.test", path: "/path with spaces and \"quotes\"" }],
  ["mailto:user@example.test", { parseable: false }], ["javascript:alert(1)", { parseable: false }], ["data:text/plain,hi", { parseable: false }]
];
for (const [raw, expected] of vectors) {
  const parsed = parseUrlAnatomy(raw);
  assert.equal(parsed.parseable, expected.parseable ?? true, `${raw} should parse without throwing`);
  for (const [key, value] of Object.entries(expected)) assert.deepEqual(parsed[key], value, `${raw}: ${key}`);
}
for (const raw of ["mailto:user@example.test", "javascript:alert(1)", "data:text/plain,hi"]) assert.equal(parseUrlAnatomy(raw).parseable, false);
for (const raw of ["", null, undefined, "x".repeat(5000)]) assert.doesNotThrow(() => parseUrlAnatomy(raw));
assert.equal(parseUrlAnatomy("x".repeat(5000)).raw.length, 5000);
assert.equal(visibleText("a\u202Eb"), "a⟦U+202E⟧b");

const parsed = parseUrlAnatomy("https://login.example.test/a?x=1#f");
assert.equal(matchBackendDomain(parsed, { domain: null }).noDomainReported, true);
assert.equal(matchBackendDomain(parsed, { domain: "login.example.test" }).highlightHost, true);
assert.deepEqual(matchBackendDomain(parsed, { domain: "example.test" }).highlightedLabels, [1, 2]);
assert.deepEqual(matchBackendDomain(parsed, { domain: "login.example" }).highlightedLabels, [0, 1]);
assert.equal(matchBackendDomain(parsed, { domain: "elsewhere.test" }).reportDomainFallback, true);
assert.deepEqual(matchBackendDomain(parsed, { domain: null, evidence: "example.test/a" }).evidenceRange, { start: 14, end: 28 });
assert.equal(matchBackendDomain(parsed, { domain: null, evidence: "EXAMPLE.TEST" }).evidenceRange, null);

let seed = 0x5eed;
const alphabet = "abcXYZ0123:/?&=#@.\\% \"<>\u202E\u200B";
for (let run = 0; run < 500; run += 1) {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  const length = seed % 150;
  let raw = "";
  for (let index = 0; index < length; index += 1) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    raw += alphabet[seed % alphabet.length];
  }
  assert.doesNotThrow(() => parseUrlAnatomy(raw));
}
process.stdout.write(`PASS ${vectors.length} shared URL vectors, domain matching, evidence matching, sanitization, edge inputs, and 500 fuzz strings\n`);
