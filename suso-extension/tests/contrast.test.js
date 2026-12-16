const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
require("../gauge.js");

const css = fs.readFileSync(path.join(__dirname, "..", "theme.css"), "utf8");
const lightBlock = css.match(/:root,\s*:host\s*\{([^}]+)\}/)?.[1];
const darkBlock = css.match(/:root\[data-theme="dark"\],\s*:host\(\[data-theme="dark"\]\)\s*\{([^}]+)\}/)?.[1];
assert.ok(lightBlock, "light token block exists");
assert.ok(darkBlock, "dark token block exists");

function tokens(block) {
  return Object.fromEntries([...block.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((match) => [match[1].slice(2), match[2].trim()]));
}
function rgb(value) {
  const match = value.match(/^#([0-9a-f]{6})$/i);
  assert.ok(match, `expected a six-digit hex token, received ${value}`);
  const hex = match[1];
  return [0, 2, 4].map((offset) => Number.parseInt(hex.slice(offset, offset + 2), 16) / 255);
}
function luminance(value) {
  const [r, g, b] = rgb(value).map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (lighter + 0.05) / (darker + 0.05);
}

const themes = { light: tokens(lightBlock), dark: tokens(darkBlock) };
const pairs = [];
function checkPair(themeName, label, foreground, background, minimum) {
  const ratio = contrast(foreground, background);
  pairs.push({ theme: themeName, pair: label, ratio, minimum });
  assert.ok(ratio >= minimum, `${themeName} ${label}: ${ratio.toFixed(2)}:1 is below ${minimum}:1`);
}

for (const [themeName, values] of Object.entries(themes)) {
  checkPair(themeName, "text / bg", values.text, values.bg, 4.5);
  checkPair(themeName, "text / surface", values.text, values.surface, 4.5);
  checkPair(themeName, "chip text / chip background", values.text, values.surface, 4.5);
  checkPair(themeName, "muted-text / bg", values["muted-text"], values.bg, 4.5);
  checkPair(themeName, "muted-text / surface", values["muted-text"], values.surface, 4.5);
  checkPair(themeName, "focus / bg", values.focus, values.bg, 3);
  checkPair(themeName, "focus / surface", values.focus, values.surface, 3);
  checkPair(themeName, "border / bg", values.border, values.bg, 3);
  checkPair(themeName, "border / surface", values.border, values.surface, 3);
  checkPair(themeName, "primary text / focus", values["primary-text"], values.focus, 4.5);
  for (const level of ["low", "medium", "high", "critical"]) {
    checkPair(themeName, `${level} graphic / bg`, values[`risk-${level}`], values.bg, 3);
    checkPair(themeName, `${level} text / bg`, values[`risk-${level}`], values.bg, 4.5);
    checkPair(themeName, `${level} graphic / surface`, values[`risk-${level}`], values.surface, 3);
    checkPair(themeName, `${level} text / surface`, values[`risk-${level}`], values.surface, 4.5);
    checkPair(themeName, `${level} chip text / background`, values.text, values[`risk-${level}-chip`], 4.5);
    checkPair(themeName, `${level} color / chip background`, values[`risk-${level}`], values[`risk-${level}-chip`], 4.5);
  }
}

process.stdout.write("Theme   Pair                              Ratio   Minimum\n");
for (const row of pairs) process.stdout.write(`${row.theme.padEnd(7)} ${row.pair.padEnd(33)} ${row.ratio.toFixed(2).padStart(5)}:1  ${row.minimum}:1\n`);

const geometry = globalThis.SuSoGauge.arcGeometry;
for (const score of [0, 1, 50, 99, 100]) assert.equal(geometry(score).valid, true, `score ${score} is valid`);
assert.equal(geometry(0).endAngle, 180);
assert.equal(geometry(1).endAngle, 181.8);
assert.equal(geometry(50).endAngle, 270);
assert.ok(Math.abs(geometry(99).endAngle - 358.2) < 0.000001);
assert.equal(geometry(100).endAngle, 360);
assert.equal(geometry(-1).endAngle, 180);
assert.equal(geometry(101).endAngle, 360);
for (const score of [Number.NaN, null, "62"]) assert.equal(geometry(score).valid, false, `${String(score)} is invalid`);

const themeSource = fs.readFileSync(path.join(__dirname, "..", "theme.js"), "utf8");
const context = {
  chrome: { storage: { onChanged: { addListener() {} } } },
  matchMedia: () => ({ matches: false, addEventListener() {} }),
  getComputedStyle: (element) => ({ backgroundColor: element.backgroundColor }),
  setTimeout,
  clearTimeout,
  fetch,
  document: {},
  console
};
context.globalThis = context;
vm.runInNewContext(themeSource, context, { filename: "theme.js" });
const luminanceFromColor = context.SuSoTheme.luminanceFromColor;
assert.equal(luminanceFromColor("rgb(255, 255, 255)"), 1);
assert.equal(luminanceFromColor("rgb(0, 0, 0)"), 0);
assert.ok(Math.abs(luminanceFromColor("rgb(128, 128, 128)") - 0.21586) < 0.001);
assert.equal(luminanceFromColor("rgba(20, 30, 40, 0)"), null);
assert.equal(luminanceFromColor("not-a-colour"), null);
const pageTheme = context.SuSoTheme.detectPageTheme;
const docWith = (bodyColor, messageColor = "") => ({ body: { backgroundColor: bodyColor }, querySelector: () => messageColor ? { backgroundColor: messageColor } : null });
assert.equal(pageTheme(docWith("rgb(255, 255, 255)")), "light");
assert.equal(pageTheme(docWith("rgb(0, 0, 0)")), "dark");
assert.equal(pageTheme(docWith("rgb(128, 128, 128)")), "dark");
assert.equal(pageTheme(docWith("rgba(0, 0, 0, 0)", "rgb(255, 255, 255)")), "light");
assert.equal(pageTheme(docWith("malformed", "rgba(0, 0, 0, 0)")), "light");

process.stdout.write("\nPASS arcGeometry boundary and invalid-input cases\n");
process.stdout.write("PASS page-theme luminance parsing and fallback cases\n");
