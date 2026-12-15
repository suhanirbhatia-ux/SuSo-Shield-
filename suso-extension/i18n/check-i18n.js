const fs = require("node:fs");
const path = require("node:path");
require("../i18n.js");
const { STRINGS, EXPLANATIONS, GLOSSARY } = globalThis.SuSoI18n;
const inventory = fs.readFileSync(path.join(__dirname, "FINDING_TYPES.md"), "utf8");
const failures = [];
const checks = [];

function check(name, condition, detail = "") {
  checks.push({ name, passed: Boolean(condition), detail });
  if (!condition) failures.push(name);
}

const englishStrings = Object.keys(STRINGS.en);
const languages = ["en", "hi", "mr"];
check("STRINGS has matching keys in English, Hindi, and Marathi",
  languages.every((lang) => Object.keys(STRINGS[lang] || {}).length === englishStrings.length && englishStrings.every((key) => Object.hasOwn(STRINGS[lang] || {}, key))),
  languages.map((lang) => `${lang}=${Object.keys(STRINGS[lang] || {}).length}`).join(", "));
const requiredFeatureKeys = ["rememberSenders", "rememberSendersNote", "senderHistory", "memoryFirst", "memoryEarlier", "memoryBreakdown", "memoryPriorHigh", "memoryLimit", "forgetSender", "clearSenderHistory", "reportThis", "reportTitle", "includeSender", "includeSubject", "includeUrls", "includeEvidence", "includeAnalysisId", "copySummary", "emailIT", "officialChannels", "safetyTip"];
check("Sender Memory and Report This strings exist for all three languages",
  languages.every((lang) => requiredFeatureKeys.every((key) => typeof STRINGS[lang]?.[key] === "string" && STRINGS[lang][key].trim())),
  requiredFeatureKeys.filter((key) => languages.some((lang) => !STRINGS[lang]?.[key]?.trim())).join(", "));

const englishFindingTypes = Object.keys(EXPLANATIONS.en);
const missingHindiFindingTypes = englishFindingTypes.filter((key) => !EXPLANATIONS.hi[key]
  || !["title", "what", "todo"].every((field) => typeof EXPLANATIONS.hi[key][field] === "string" && EXPLANATIONS.hi[key][field].trim()));
check("Each English explanation has non-empty Hindi title/what/todo", missingHindiFindingTypes.length === 0,
  missingHindiFindingTypes.join(", "));
const missingEnglishFindingTypes = Object.keys(EXPLANATIONS.hi).filter((key) => !EXPLANATIONS.en[key]
  || !["title", "what", "todo"].every((field) => typeof EXPLANATIONS.en[key][field] === "string" && EXPLANATIONS.en[key][field].trim()));
check("Each Hindi explanation has non-empty English title/what/todo", missingEnglishFindingTypes.length === 0,
  missingEnglishFindingTypes.join(", "));

const listedFindingTypes = [...inventory.matchAll(/^\| ([A-Z][A-Z0-9_]*) \| `backend\/app\/modules\/(?:url_analyzer|content_analyzer)\.py` \|/gm)].map((match) => match[1]);
const missingExplanation = listedFindingTypes.filter((findingType) => !EXPLANATIONS.en[findingType] || !EXPLANATIONS.hi[findingType]);
check("Every inventory finding_type has English and Hindi explanations", listedFindingTypes.length > 0 && missingExplanation.length === 0,
  missingExplanation.join(", "));

const fixedVocabulary = {
  authStatus: ["PASS", "FAIL", "NOT_FOUND", "NOT_VERIFIED", "ERROR"],
  authSource: ["TRUSTED_RECEIVER", "UPLOADED_HEADER", "UNAVAILABLE"],
  routingStatus: ["NORMAL", "REVIEW", "NOT_FOUND", "ERROR"],
  severity: ["LOW", "MEDIUM", "HIGH"],
  riskLevel: ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
  redirectStatus: ["NOT_CHECKED_OFFLINE", "OFFLINE_FIXTURE", "UNVERIFIED"]
};
for (const [group, values] of Object.entries(fixedVocabulary)) {
  const missing = values.filter((value) => !GLOSSARY[group]?.[value]?.en?.trim() || !GLOSSARY[group]?.[value]?.hi?.trim());
  check(`Glossary ${group} covers all fixed values`, missing.length === 0, missing.join(", "));
}

for (const result of checks) {
  process.stdout.write(`${result.passed ? "PASS" : "FAIL"} ${result.name}${result.detail ? ` (${result.detail})` : ""}\n`);
}
process.stdout.write(failures.length ? `\n${failures.length} check(s) failed.\n` : `\nAll ${checks.length} checks passed.\n`);
process.exitCode = failures.length ? 1 : 0;
