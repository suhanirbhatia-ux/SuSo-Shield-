import assert from 'node:assert/strict';
import test from 'node:test';
import { PLAIN, plainFor } from '../data/plainLanguage.js';
import { classifyResult } from './problems.js';

test('all four checks NOT_FOUND with empty arrays -> 0 problems, noResultCount 4', () => {
  const res = classifyResult({
    headers: {
      spf: { status: 'NOT_FOUND' },
      dkim: { status: 'NOT_FOUND' },
      dmarc: { status: 'NOT_FOUND' },
      routing: { status: 'NOT_FOUND', findings: [] },
    },
    urls: [],
    content_findings: [],
  });
  assert.equal(res.totalProblems, 0);
  assert.equal(res.noResultCount, 4);
});

test('spf FAIL is a header problem; PASS, NOT_VERIFIED, ERROR are not', () => {
  const failRes = classifyResult({
    headers: {
      spf: { status: 'FAIL' },
      dkim: { status: 'PASS' },
      dmarc: { status: 'NOT_VERIFIED' },
      routing: { status: 'ERROR' },
    },
  });
  assert.equal(failRes.headerProblems.length, 1);
  assert.equal(failRes.headerProblems[0].kind, 'AUTH_FAIL');
  assert.equal(failRes.headerProblems[0].protocol, 'SPF');
  assert.equal(failRes.noResultCount, 2); // dmarc NOT_VERIFIED + routing ERROR

  const passRes = classifyResult({
    headers: {
      spf: { status: 'PASS' },
      dkim: { status: 'PASS' },
      dmarc: { status: 'PASS' },
      routing: { status: 'NORMAL' },
    },
  });
  assert.equal(passRes.headerProblems.length, 0);
  assert.equal(passRes.noResultCount, 0);
});

test('routing REVIEW is a problem with its findings; NORMAL is not', () => {
  const res = classifyResult({
    headers: {
      spf: { status: 'PASS' },
      dkim: { status: 'PASS' },
      dmarc: { status: 'PASS' },
      routing: { status: 'REVIEW', findings: ['hop-1', 'hop-2'] },
    },
  });
  assert.equal(res.headerProblems.length, 1);
  assert.equal(res.headerProblems[0].kind, 'ROUTING_REVIEW');
  assert.deepEqual(res.headerProblems[0].findings, ['hop-1', 'hop-2']);
});

test('every url and content finding is a problem with order preserved', () => {
  const res = classifyResult({
    urls: [{ finding_id: 'u1' }, { finding_id: 'u2' }],
    content_findings: [{ finding_id: 'c1' }, { finding_id: 'c2' }],
  });
  assert.deepEqual(
    res.urlProblems.map((u) => u.finding_id),
    ['u1', 'u2']
  );
  assert.deepEqual(
    res.contentProblems.map((c) => c.finding_id),
    ['c1', 'c2']
  );
});

test('unknown status counts toward noResultCount', () => {
  const res = classifyResult({
    headers: {
      spf: { status: 'SOMETHING_NEW' },
      dkim: { status: 'PASS' },
      dmarc: { status: 'PASS' },
      routing: { status: 'NORMAL' },
    },
  });
  assert.equal(res.noResultCount, 1);
});

test('null, undefined, {} do not throw and input is not mutated', () => {
  for (const val of [null, undefined, {}]) {
    const res = classifyResult(val);
    assert.equal(res.totalProblems, 0);
  }
  const input = Object.freeze({
    headers: Object.freeze({
      spf: Object.freeze({ status: 'FAIL' }),
      routing: Object.freeze({ status: 'REVIEW', findings: Object.freeze(['a']) }),
    }),
    urls: Object.freeze([{ finding_id: 'u1' }]),
    content_findings: Object.freeze([{ finding_id: 'c1' }]),
  });
  const res = classifyResult(input);
  assert.equal(res.totalProblems, 4);
});

test('fuzz loop of 300 random objects never throws', () => {
  const statuses = ['PASS', 'FAIL', 'NOT_FOUND', 'NOT_VERIFIED', 'ERROR', 'NORMAL', 'REVIEW', 'UNKNOWN', null, undefined];
  for (let i = 0; i < 300; i++) {
    const pick = () => statuses[Math.floor(Math.random() * statuses.length)];
    const obj = {
      headers: {
        spf: { status: pick() },
        dkim: { status: pick() },
        dmarc: { status: pick() },
        routing: { status: pick(), findings: Math.random() > 0.5 ? ['x'] : null },
      },
      urls: Math.random() > 0.5 ? [{ finding_id: '1' }] : [],
      content_findings: Math.random() > 0.5 ? [{ finding_id: '2' }] : [],
    };
    const res = classifyResult(obj);
    assert.equal(typeof res.totalProblems, 'number');
  }
});

test('plainLanguage.js readability and banned-jargon check', () => {
  const banned = [
    'spf',
    'dkim',
    'dmarc',
    'header',
    'domain',
    'url',
    'ip address',
    'punycode',
    'homoglyph',
    'authentication',
    'spoof',
    'obfuscate',
    'redirect',
    'heuristic',
    'payload',
    'credentials',
    'mime',
    'phishing',
    'malicious',
    'attachment metadata',
  ];

  const entries = [
    ...Object.values(PLAIN.en.headerProblems),
    ...Object.values(PLAIN.en.findings),
    PLAIN.en.fallback,
    plainFor('UNKNOWN_TYPE'),
  ];

  for (const entry of entries) {
    for (const field of ['title', 'what', 'todo']) {
      const text = entry[field];
      assert.ok(typeof text === 'string' && text.length > 0);
      const lower = text.toLowerCase();
      for (const word of banned) {
        const regex = new RegExp(`\\b${word}\\b`, 'i');
        assert.equal(
          regex.test(lower),
          false,
          `Banned term "${word}" found in "${text}"`
        );
      }

      const sentences = text
        .split(/[.!?]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (field === 'what' || field === 'todo') {
        assert.ok(
          sentences.length <= 2,
          `"${field}" has ${sentences.length} sentences (max 2): "${text}"`
        );
      }
      for (const s of sentences) {
        const words = s.split(/\s+/).filter(Boolean);
        assert.ok(
          words.length <= 15,
          `Sentence has ${words.length} words (max 15): "${s}"`
        );
      }
    }
  }
});
