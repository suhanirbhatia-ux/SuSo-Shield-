const assert = require("node:assert/strict");
const memory = require("../sender-memory.js");

assert.equal(memory.normalizeSender("Display Name <User@Example.com>"), "user@example.com");
assert.equal(memory.normalizeSender("User@Example.com"), "user@example.com");
assert.equal(memory.normalizeSender(null), null);
assert.equal(memory.normalizeSender("invalid"), null);
assert.equal(memory.normalizeSender("a@@example.com"), null);

const translate = (key, values = {}) => ({
  memoryFirst: "first",
  memoryEarlier: `earlier ${values.n}`,
  memoryBreakdown: `breakdown ${values.levels}`,
  memoryPriorHigh: `prior ${values.levels}`,
  memoryLimit: "limitation",
  levelLow: "Low", levelMedium: "Medium", levelHigh: "High", levelCritical: "Critical", warningSign: "Warning sign"
}[key]);
assert.deepEqual(memory.buildMemoryNote([], translate).lines, ["first", "limitation"]);
const mixedNote = memory.buildMemoryNote([{ level: "HIGH" }, { level: "LOW" }], translate).lines.join("\n");
assert.match(mixedNote, /earlier 2/);
assert.match(mixedNote, /1 High, 1 Low/);
assert.match(mixedNote, /prior 1 High/);
const lowNote = memory.buildMemoryNote([{ level: "LOW" }], translate).lines.join(" ");
assert.doesNotMatch(lowNote, /safe|trusted/i);
assert.match(lowNote, /limitation/);

let data = { version: 1, senders: {} };
const scan = (n) => ({ t: new Date(1700000000000 + n * 1000).toISOString(), level: "LOW", score: 5, msgKey: `m${n}` });
data = memory.updateMemory(data, "person@example.test", scan(1));
const afterDuplicate = memory.updateMemory(data, "person@example.test", scan(1));
assert.equal(afterDuplicate.senders["person@example.test"].scans.length, 1);
for (let n = 2; n <= 25; n++) data = memory.updateMemory(data, "person@example.test", scan(n));
assert.equal(data.senders["person@example.test"].scans.length, 20);
for (let n = 0; n < 501; n++) {
  const sender = `sender${n}@example.test`;
  data = memory.updateMemory(data, sender, { ...scan(n), msgKey: sender });
}
assert.equal(Object.keys(data.senders).length, 500);
assert.equal(Object.hasOwn(data.senders, "sender0@example.test"), false);

(async () => {
  const store = { rememberSenders: true };
  globalThis.chrome = { storage: { local: {
    async get(key) { if (typeof key === "string") return { [key]: store[key] }; return Object.fromEntries(Object.keys(key).map((name) => [name, store[name] ?? key[name]])); },
    async set(values) { Object.assign(store, values); }
  } } };
  globalThis.SuSoI18n = { t: translate };
  const mockResult = { email: { sender: "Person <person@example.test>", subject: "not stored", date: "2026-12-16" }, created_at: "2026-12-16T10:00:00Z", risk_level: "LOW", risk_score: 5 };
  const first = await memory.recordResult(mockResult, { messageId: "message-1", body: "never stored" });
  const repeated = await memory.recordResult(mockResult, { messageId: "message-1" });
  assert.equal(first.note.earlierCount, 0);
  assert.equal(repeated.note.earlierCount, 0);
  assert.equal(store.senderMemory.senders["person@example.test"].scans.length, 1);
  assert.deepEqual(Object.keys(store.senderMemory.senders["person@example.test"].scans[0]).sort(), ["level", "msgKey", "score", "t"]);
  store.rememberSenders = false;
  await memory.recordResult({ ...mockResult, risk_level: "HIGH" }, { messageId: "message-2" });
  assert.equal(store.senderMemory.senders["person@example.test"].scans.length, 1);
  await memory.forgetSender("person@example.test");
  assert.equal(Object.hasOwn(store.senderMemory.senders, "person@example.test"), false);
  process.stdout.write("PASS sender normalization, notes, deduplication, caps, and mocked local storage\n");
})().catch((error) => { process.stderr.write(`${error.stack}\n`); process.exitCode = 1; });
