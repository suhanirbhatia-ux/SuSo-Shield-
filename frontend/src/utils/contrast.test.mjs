import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function relativeLuminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hex1, hex2) {
  const l1 = relativeLuminance(hex1);
  const l2 = relativeLuminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function parseBlockTokens(cssBlock) {
  const tokens = {};
  const regex = /--color-([a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;/g;
  let match;
  while ((match = regex.exec(cssBlock)) !== null) {
    tokens[match[1]] = match[2].toLowerCase();
  }
  return tokens;
}

function arcGeometry(score) {
  const radius = 56;
  const circumference = Math.PI * radius;
  const isFiniteNum = typeof score === 'number' && Number.isFinite(score);
  if (!isFiniteNum) {
    return { valid: false, clamped: 0, radius, circumference, dashOffset: circumference };
  }
  const clamped = Math.max(0, Math.min(100, score));
  const dashOffset = circumference * (1 - clamped / 100);
  return { valid: true, clamped, radius, circumference, dashOffset };
}

test('WCAG 2.1 AA contrast ratios in light and dark themes', () => {
  const cssPath = path.resolve(import.meta.dirname, '../index.css');
  const css = fs.readFileSync(cssPath, 'utf8');

  const lightMatch = css.match(/:root\[data-theme="light"\]\s*\{([\s\S]*?)\}/);
  const darkMatch = css.match(/:root\[data-theme="dark"\]\s*\{([\s\S]*?)\}/);
  assert.ok(lightMatch, 'Light theme block must exist in index.css');
  assert.ok(darkMatch, 'Dark theme block must exist in index.css');

  const themes = {
    light: parseBlockTokens(lightMatch[1]),
    dark: parseBlockTokens(darkMatch[1]),
  };

  const results = [];

  for (const [themeName, t] of Object.entries(themes)) {
    const checks = [
      ['text / bg', t.text, t.bg, 4.5],
      ['muted / surface', t.muted, t.surface, 4.5],
      ['focus / bg', t.focus, t.bg, 3.0],
      ['level-low / bg', t['level-low'], t.bg, 4.5],
      ['level-low / surface', t['level-low'], t.surface, 4.5],
      ['level-medium / bg', t['level-medium'], t.bg, 4.5],
      ['level-medium / surface', t['level-medium'], t.surface, 4.5],
      ['level-high / bg', t['level-high'], t.bg, 4.5],
      ['level-high / surface', t['level-high'], t.surface, 4.5],
      ['level-critical / bg', t['level-critical'], t.bg, 4.5],
      ['level-critical / surface', t['level-critical'], t.surface, 4.5],
      ['chip-low', t['level-low'], t['chip-low-bg'], 4.5],
      ['chip-medium', t['level-medium'], t['chip-medium-bg'], 4.5],
      ['chip-high', t['level-high'], t['chip-high-bg'], 4.5],
      ['chip-critical', t['level-critical'], t['chip-critical-bg'], 4.5],
    ];

    for (const [label, fg, bg, min] of checks) {
      assert.ok(fg && bg, `Missing token for ${themeName} ${label}`);
      const ratio = contrastRatio(fg, bg);
      results.push({
        theme: themeName,
        pair: label,
        fg,
        bg,
        ratio: ratio.toFixed(2),
        min,
        pass: ratio >= min,
      });
      assert.ok(
        ratio >= min,
        `${themeName} ${label} (${fg} on ${bg}) ratio ${ratio.toFixed(2)} < ${min}`
      );
    }
  }

  console.table(results);
});

test('arcGeometry clamps and handles invalid inputs', () => {
  assert.equal(arcGeometry(0).clamped, 0);
  assert.equal(arcGeometry(0).valid, true);
  assert.equal(arcGeometry(1).clamped, 1);
  assert.equal(arcGeometry(50).clamped, 50);
  assert.equal(arcGeometry(99).clamped, 99);
  assert.equal(arcGeometry(100).clamped, 100);
  assert.equal(arcGeometry(-5).clamped, 0);
  assert.equal(arcGeometry(101).clamped, 100);
  assert.equal(arcGeometry(NaN).valid, false);
  assert.equal(arcGeometry(null).valid, false);
  assert.equal(arcGeometry('62').valid, false);
});
