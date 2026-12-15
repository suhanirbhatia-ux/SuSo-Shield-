const DEFAULT_API_BASE_URL = "http://localhost:8000";
importScripts("i18n.js");

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "SUSO_ANALYZE_EMAIL") return false;

  (async () => {
    try {
      const i18n = globalThis.SuSoI18n;
      await i18n.ready;
      const { apiBaseUrl = DEFAULT_API_BASE_URL } = await chrome.storage.local.get({
        apiBaseUrl: DEFAULT_API_BASE_URL,
      });
      const baseUrl = apiBaseUrl.trim().replace(/\/+$/, "");
      const rawEmail = `Subject: ${String(message.email?.subject || "").replace(/[\r\n]/g, " ")}\nFrom: ${String(message.email?.sender || "").replace(/[\r\n]/g, " ")}\n\n${String(message.email?.body || "")}`;
      const response = await fetch(`${baseUrl}/api/analyze/text`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ raw_email: rawEmail }),
      });
      let data;
      try {
        data = await response.json();
      } catch {
        throw new Error(`${i18n.t("backendUnreadable")} (HTTP ${response.status}).`);
      }
      if (!response.ok) {
        const detail = data?.error?.message || `${i18n.t("backendRequestFailed")} with HTTP ${response.status}.`;
        throw new Error(data?.error?.code ? `${data.error.code}: ${detail}` : detail);
      }
      if (typeof data?.analysis_id !== "string" || typeof data?.risk_score !== "number") {
        throw new Error(i18n.t("invalidResponse"));
      }
      sendResponse({ ok: true, result: data });
    } catch (error) {
      const i18n = globalThis.SuSoI18n;
      await i18n.ready;
      sendResponse({ ok: false, error: error?.message || i18n.t("backendUnavailable") });
    }
  })();
  return true;
});
