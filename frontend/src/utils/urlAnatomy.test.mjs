import assert from 'node:assert/strict';
import test from 'node:test';
import { matchBackendDomain, parseUrlAnatomy } from './urlAnatomy.js';

test('Vector 1: standard https URL with labels, query, fragment', () => {
  const res = parseUrlAnatomy(
    'https://login.paypa1-secure.example.test/verify?id=7#top'
  );
  assert.equal(res.parseable, true);
  assert.equal(res.scheme, 'https');
  assert.equal(res.userinfo, null);
  assert.deepEqual(res.labels, ['login', 'paypa1-secure', 'example', 'test']);
  assert.equal(res.port, null);
  assert.equal(res.path, '/verify');
  assert.deepEqual(res.query, [{ name: 'id', value: '7' }]);
  assert.equal(res.fragment, 'top');
});

test('Vector 2: userinfo before @', () => {
  const res = parseUrlAnatomy('https://paypal.com@evil.example.test/login');
  assert.equal(res.parseable, true);
  assert.equal(res.userinfo, 'paypal.com');
  assert.equal(res.host, 'evil.example.test');
  assert.equal(res.path, '/login');
  assert.ok(res.notes.includes('USERINFO_PRESENT'));
});

test('Vector 3: IPv4 with port', () => {
  const res = parseUrlAnatomy('http://192.0.2.1:8080/login');
  assert.equal(res.host, '192.0.2.1');
  assert.equal(res.hostKind, 'ipv4');
  assert.equal(res.port, '8080');
  assert.ok(res.notes.includes('IP_ADDRESS'));
});

test('Vector 4: IPv6 host', () => {
  const res = parseUrlAnatomy('http://[2001:db8::1]/a');
  assert.equal(res.host, '[2001:db8::1]');
  assert.equal(res.hostKind, 'ipv6');
  assert.equal(res.path, '/a');
});

test('Vector 5: Punycode host', () => {
  const res = parseUrlAnatomy('https://xn--pple-43d.example.test/');
  assert.equal(res.hostKind, 'punycode');
  assert.equal(res.labels[0], 'xn--pple-43d');
});

test('Vector 6: Encoded path and query params', () => {
  const res = parseUrlAnatomy(
    'https://example.test/a%2Fb%20c?redirect=https%3A%2F%2Fother.example.test%2F&next=%2Fhome'
  );
  assert.equal(res.path, '/a%2Fb%20c');
  assert.equal(res.pathDecoded, '/a/b c');
  assert.equal(res.query.length, 2);
  assert.equal(res.query[0].name, 'redirect');
  assert.equal(res.query[1].name, 'next');
});

test('Vector 7: No scheme, uppercase, trailing dot', () => {
  const res = parseUrlAnatomy('EXAMPLE.TEST./x');
  assert.equal(res.parseable, true);
  assert.equal(res.scheme, null);
  assert.equal(res.host, 'example.test.');
  assert.equal(res.path, '/x');
});

test('Vector 8: Backslash and @ handled without throwing', () => {
  const res = parseUrlAnatomy('https://example.test\\@evil.example.test/');
  assert.equal(res.parseable, true);
  assert.ok(res.notes.includes('UNUSUAL_CHARS'));
});

test('Vector 9: Hidden bidi character U+202E replaced with visible marker', () => {
  const res = parseUrlAnatomy('https://example.test/\u202Eevil.exe');
  assert.ok(res.raw.includes('⟦U+202E⟧'));
  assert.ok(res.notes.includes('HIDDEN_CHARS'));
});

test('Vector 10: Spaces and quotes in path', () => {
  const res = parseUrlAnatomy('https://example.test/path with spaces and "quotes"');
  assert.equal(res.parseable, true);
  assert.ok(res.path.includes('path with spaces'));
});

test('Vector 11: Non-web schemes return parseable: false', () => {
  for (const url of [
    'mailto:user@example.test',
    'javascript:alert(1)',
    'data:text/plain,hi',
  ]) {
    const res = parseUrlAnatomy(url);
    assert.equal(res.parseable, false);
    assert.ok(res.notes.includes('NOT_A_WEB_LINK'));
  }
});

test('Vector 12: Empty, null, undefined, and 5000-char URL never throw', () => {
  for (const val of ['', null, undefined]) {
    const res = parseUrlAnatomy(val);
    assert.equal(res.parseable, false);
  }
  const longUrl = `https://example.test/${'a'.repeat(5000)}`;
  const longRes = parseUrlAnatomy(longUrl);
  assert.equal(longRes.parseable, true);
  assert.ok(longRes.raw.length > 5000);
});

test('Vector 13: Multi-label subdomain lists all labels', () => {
  const res = parseUrlAnatomy('https://a.b.c.d.example.test/');
  assert.deepEqual(res.labels, ['a', 'b', 'c', 'd', 'example', 'test']);
});

test('matchBackendDomain cases and evidence matching', () => {
  const parsed = parseUrlAnatomy(
    'https://login.sub.example.test/verify?id=7'
  );

  const nullDomain = matchBackendDomain(parsed, { domain: null });
  assert.equal(nullDomain.matched, false);
  assert.equal(
    nullDomain.message,
    'The analysis did not report a domain for this link.'
  );

  const exact = matchBackendDomain(parsed, {
    domain: 'login.sub.example.test',
  });
  assert.equal(exact.matched, true);
  assert.deepEqual(exact.highlightedIndices, [0, 1, 2, 3]);

  const suffix = matchBackendDomain(parsed, { domain: 'example.test' });
  assert.equal(suffix.matched, true);
  assert.deepEqual(suffix.highlightedIndices, [2, 3]);

  const wholeLabel = matchBackendDomain(parsed, { domain: 'sub.example' });
  assert.equal(wholeLabel.matched, true);
  assert.deepEqual(wholeLabel.highlightedIndices, [1, 2]);

  const noMatch = matchBackendDomain(parsed, { domain: 'other.org' });
  assert.equal(noMatch.matched, false);
  assert.equal(noMatch.message, 'Reported domain: other.org');

  const withEvidence = matchBackendDomain(parsed, {
    domain: 'example.test',
    evidence: 'verify?id=7',
  });
  assert.ok(withEvidence.evidenceRange);

  const withoutEvidence = matchBackendDomain(parsed, {
    domain: 'example.test',
    evidence: 'not-present',
  });
  assert.equal(withoutEvidence.evidenceRange, null);
});

test('Fuzz loop: 500 random strings never throw', () => {
  const chars =
    'abcdefghijklmnopqrstuvwxyz0123456789:/?#[]@!$&\'()*+,;=.\\-\u202E\u200B ';
  for (let i = 0; i < 500; i++) {
    const len = Math.floor(Math.random() * 80);
    let str = '';
    for (let j = 0; j < len; j++) {
      str += chars[Math.floor(Math.random() * chars.length)];
    }
    const res = parseUrlAnatomy(str);
    assert.equal(typeof res.parseable, 'boolean');
    matchBackendDomain(res, { domain: 'example.test', evidence: 'test' });
  }
});
