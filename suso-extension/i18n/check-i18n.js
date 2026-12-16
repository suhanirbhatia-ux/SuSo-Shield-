const fs = require("node:fs");
const path = require("node:path");
require("../i18n.js");
const { STRINGS, EXPLANATIONS, GLOSSARY, LANGUAGES } = globalThis.SuSoI18n;
const inventory = fs.readFileSync(path.join(__dirname, "FINDING_TYPES.md"), "utf8");
const failures = [];
const perLanguage = {};
const requiredKeys = [
  "emailScan", "scanEmail", "clickGuard", "guardDescription", "enableGuard", "flaggedLinks", "severityLabel", "language", "preferences", "clickGuardSettings",
  "reading", "analyzing", "analysing", "stillWorking", "complete", "scanResult", "couldNotFindTab", "openWebmail", "openEmail", "couldNotRead", "analysisFailed", "couldNotScan",
  "warningTitle", "dialogLabel", "linkTextShows", "linkGoesTo", "goBack", "continueAnyway", "copyLink", "rememberSenders", "forgetSender", "clearSenderHistory", "confirmClear", "confirmClearYes", "cancel", "reportThis",
  "advancedDetails", "advancedOff", "advancedOn", "levelHeadlineLow", "levelHeadlineMedium", "levelHeadlineHigh", "levelHeadlineCritical",
  "noResultLine", "automatedCaveat", "fromEmail", "whatMeans", "whatTodo", "emptyProblems", "headerAuthFail", "headerRoutingReview", "reportIntro",
  "tabAll", "tabHeaders", "tabUrls", "tabContent", "problemGroups", "downloadPdf", "runAnother", "warningSign", "showInEmail", "couldNotHighlight", "pdfDownloaded", "pdfFailed", "bannerWarnings", "bannerNone", "linkTextShows", "linkGoesTo", "warningTitle", "dialogLabel",
  "rememberSendersNote", "senderHistory", "memoryFirst", "memoryEarlier", "memoryBreakdown", "memoryPriorHigh", "memoryLimit", "linkAnatomy", "linkAnatomyHide",
  "anatomyScheme", "anatomyUserinfo", "anatomyHost", "anatomyPort", "anatomyPath", "anatomyQuery", "anatomyFragment", "anatomySchemeTip", "anatomyUserinfoTip",
  "anatomyHostTip", "anatomyPortTip", "anatomyPathTip", "anatomyQueryTip", "anatomyFragmentTip", "anatomyNoScheme", "anatomyNoDomain", "anatomyReportedDomain",
  "anatomyReportedBy", "anatomyEvidence", "anatomyDisplayOnly", "anatomyDecodedPath", "anatomyShowFull", "anatomyShowLess", "anatomyNotWebLink", "anatomyRaw", "anatomyUserinfoNote", "anatomyIpNote",
  "anatomyPunycodeNote", "anatomyHiddenNote", "anatomyUnusualNote", "scanAgain", "scannedAutomatically", "autoScanLabel", "autoScanHelper", "autoNoticeLocal", "autoNoticeRemote"
];
const banned = ["SPF", "DKIM", "DMARC", "header", "domain", "URL", "IP address", "punycode", "homoglyph", "authentication", "spoof", "obfuscate", "redirect", "heuristic", "payload", "credentials", "MIME", "phishing", "malicious", "attachment metadata"];
const bannedPattern = new RegExp(`\\b(?:${banned.map((term) => term.replace(/[.*+?^${}()|[\\]\\]/g, "\\$&")).join("|")})\\b`, "i");

function sentences(text) { return String(text || "").split(/[.?!।॥]+/).map((part) => part.trim()).filter(Boolean); }
function wordCount(sentence) { return sentence.trim().split(/\s+/).filter(Boolean).length; }
function checkText(lang, label, value, field = "") {
  const text = String(value || "").trim();
  if (!text) { failures.push(`${lang} ${label}: empty`); return; }
  const parts = sentences(text);
  if (parts.some((sentence) => wordCount(sentence) > 15)) failures.push(`${lang} ${label}: sentence over 15 words`);
  if (["what", "todo"].includes(field) && parts.length > 2) failures.push(`${lang} ${label}: more than 2 sentences`);
  if (bannedPattern.test(text)) failures.push(`${lang} ${label}: banned jargon`);
}

for (const lang of LANGUAGES) {
  const strings = STRINGS[lang] || {};
  const countBefore = failures.length;
  for (const key of requiredKeys) if (!String(strings[key] || "").trim()) failures.push(`${lang} STRINGS.${key}: missing`);
  for (const key of requiredKeys) if (strings[key]) checkText(lang, `STRINGS.${key}`, strings[key]);
  for (const [type, explanation] of Object.entries(EXPLANATIONS[lang] || {})) {
    for (const field of ["title", "what", "todo"]) checkText(lang, `${type}.${field}`, explanation[field], field);
  }
  perLanguage[lang] = { checked: requiredKeys.length + Object.keys(EXPLANATIONS[lang] || {}).length * 3, failures: failures.length - countBefore };
}

const findingTypes = [...inventory.matchAll(/^\| ([A-Z][A-Z0-9_]*) \| `backend\/app\/modules\/(?:url_analyzer|content_analyzer)\.py` \|/gm)].map((match) => match[1]);
const explanationTypes = [...findingTypes, "AUTH_FAIL", "ROUTING_REVIEW", "FALLBACK"];
for (const lang of LANGUAGES) for (const type of explanationTypes) {
  if (!EXPLANATIONS[lang]?.[type]) failures.push(`${lang} missing finding type ${type}`);
  else for (const field of ["title", "what", "todo"]) if (!String(EXPLANATIONS[lang][type][field] || "").trim()) failures.push(`${lang} ${type}.${field}: missing`);
}
for (const type of explanationTypes) {
  if (EXPLANATIONS.hi?.[type] && EXPLANATIONS.mr?.[type]) {
    for (const field of ["title", "what", "todo"]) {
      if (EXPLANATIONS.hi[type][field] === EXPLANATIONS.mr[type][field]) failures.push(`mr ${type}.${field}: same as Hindi`);
    }
  }
}
const headlineKeys = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
for (const key of headlineKeys) {
  const expected = {
    LOW: "We did not find clear warning signs. This does not guarantee the email is safe.",
    MEDIUM: "We found some warning signs. Be careful.",
    HIGH: "We found serious warning signs. Do not click links, open files or reply.",
    CRITICAL: "We found strong warning signs. Do not click links, open files, reply or share any details."
  }[key];
  if (STRINGS.en[`levelHeadline${key[0]}${key.slice(1).toLowerCase()}`] !== expected) failures.push(`en levelHeadline${key}: wording mismatch`);
}

const glossaryGroups = {
  authStatus: ["PASS", "FAIL", "NOT_FOUND", "NOT_VERIFIED", "ERROR"],
  authSource: ["TRUSTED_RECEIVER", "UPLOADED_HEADER", "UNAVAILABLE"],
  routingStatus: ["NORMAL", "REVIEW", "NOT_FOUND", "ERROR"],
  severity: ["LOW", "MEDIUM", "HIGH"],
  riskLevel: ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
  redirectStatus: ["NOT_CHECKED_OFFLINE", "OFFLINE_FIXTURE", "UNVERIFIED"]
};
for (const [group, values] of Object.entries(glossaryGroups)) for (const value of values) {
  for (const lang of LANGUAGES) if (!GLOSSARY[group]?.[value]?.[lang]?.trim()) failures.push(`${lang} glossary missing ${group}.${value}`);
}

process.stdout.write("Language | checked strings | failures\n");
for (const lang of LANGUAGES) process.stdout.write(`${lang.padEnd(8)} | ${String(perLanguage[lang].checked).padStart(15)} | ${perLanguage[lang].failures}\n`);
if (failures.length) {
  process.stdout.write("\nFailures:\n" + failures.map((failure) => `- ${failure}`).join("\n") + "\n");
  process.exitCode = 1;
} else process.stdout.write("\nAll language checks passed.\n");
