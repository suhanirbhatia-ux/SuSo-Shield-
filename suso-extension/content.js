(() => {
  const unique = (items) => [...new Set(items.filter(Boolean))];

  function firstText(selectors, root = document) {
    for (const selector of selectors) {
      const element = root.querySelector(selector);
      const value = element?.innerText?.trim() || element?.textContent?.trim();
      if (value) return value;
    }
    return "";
  }

  function lastVisible(selectors, root = document) {
    const matches = selectors.flatMap((selector) => [...root.querySelectorAll(selector)]);
    return matches.filter((element) => element.getClientRects().length > 0).at(-1) || matches.at(-1) || null;
  }

  function findEmail(elements) {
    for (const element of elements) {
      const direct = element.getAttribute("email") || element.getAttribute("data-email");
      if (direct && direct.includes("@")) return direct.trim();
      const text = element.innerText?.trim() || element.textContent?.trim() || "";
      const match = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
      if (match) return match[0];
    }
    return "";
  }

  function linksFrom(root) {
    if (!root) return [];
    return unique(
      [...root.querySelectorAll("a[href]")]
        .map((anchor) => anchor.href || anchor.getAttribute("href"))
        .filter((href) => /^https?:\/\//i.test(href || ""))
    );
  }

  function extractGmailEmail() {
    const main = document.querySelector('[role="main"]') || document;
    const bodySelectors = [
      '[role="main"] .a3s.aiL',
      '[role="main"] .a3s',
      '[role="main"] [data-message-id] .ii.gt',
      '[role="main"] .ii.gt',
    ];
    const bodyElement = lastVisible(bodySelectors, main);
    if (!bodyElement) return null;

    const subject = firstText(['h2.hP', '[role="main"] h2', 'h2[data-legacy-thread-id]'], main);
    const message = bodyElement.closest('.adn, .gs, [data-message-id]') || main;
    const routeId = location.hash.match(/\/(?:inbox|all|sent|drafts|important|starred|spam|trash|label\/[^/]+)\/([^/?#]+)/)?.[1] || "";
    const senderNodes = [
      ...message.querySelectorAll('.gD[email], [email].gD, [data-hovercard-id*="@"][email]'),
    ];
    const sender = findEmail(senderNodes) || findEmail([...message.querySelectorAll('[email]')]);
    return {
      subject,
      sender,
      messageId: message.getAttribute("data-message-id") || message.getAttribute("data-legacy-message-id") || routeId,
      body: bodyElement.innerText?.trim() || bodyElement.textContent?.trim() || "",
      links: linksFrom(bodyElement),
      headers: undefined,
    };
  }

  // Kept separate so Outlook selector changes do not affect Gmail extraction.
  function extractOutlookEmail() {
    const main = document.querySelector('[role="main"]') || document;
    const bodySelectors = [
      '[data-testid="message-body"]',
      '[aria-label="Message body"]',
      '[role="document"] .allowTextSelection',
      '.ReadingPaneContainer [role="document"]',
      '[role="main"] [data-automation-id="ReadingPaneContent"]',
    ];
    const bodyElement = bodySelectors.map((selector) => main.querySelector(selector)).find(Boolean);
    if (!bodyElement) return null;

    const subject = firstText([
      '[role="main"] [role="heading"][aria-level="2"]',
      '[role="main"] h1',
      '[role="main"] h2',
    ], main);
    const senderNodes = [
      ...main.querySelectorAll('[email], [data-hovercard-id*="@"], button[title*="@"]'),
    ];
    const sender = findEmail(senderNodes);
    return {
      subject,
      sender,
      messageId: bodyElement.getAttribute("data-message-id") || "",
      body: bodyElement.innerText?.trim() || bodyElement.textContent?.trim() || "",
      links: linksFrom(bodyElement),
      headers: undefined,
    };
  }

  function extractOpenEmail() {
    if (location.hostname === "mail.google.com") return extractGmailEmail();
    if (["outlook.live.com", "outlook.office.com"].includes(location.hostname)) {
      return extractOutlookEmail();
    }
    return null;
  }

  function highlightEvidence(quote) {
    if (typeof quote !== "string" || !quote) return false;
    const roots = [
      ...document.querySelectorAll("[role='main'] .a3s.aiL, [role='main'] .a3s, [data-testid='message-body'], [aria-label='Message body'], [role='document'] .allowTextSelection")
    ];
    const root = roots.filter((node) => node.getClientRects().length).at(-1) || roots.at(-1);
    if (!root) return false;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) { return node.parentElement?.closest("script, style, [data-suso-banner-host]") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; }
    });
    const nodes = [];
    let combined = "";
    while (walker.nextNode()) { const node = walker.currentNode; nodes.push({ node, start: combined.length }); combined += node.data; }
    const index = combined.indexOf(quote);
    if (index < 0) return false;
    const startNode = nodes.find(({ node, start }) => index >= start && index < start + node.data.length);
    const endIndex = index + quote.length;
    const endNode = nodes.find(({ node, start }) => endIndex > start && endIndex <= start + node.data.length);
    if (!startNode || !endNode) return false;
    const range = document.createRange();
    range.setStart(startNode.node, index - startNode.start);
    range.setEnd(endNode.node, endIndex - endNode.start);
    const target = startNode.node.parentElement;
    const reducedMotion = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
    target?.scrollIntoView({ block: "center", behavior: reducedMotion ? "auto" : "smooth" });
    if (globalThis.CSS?.highlights && typeof globalThis.Highlight === "function") {
      let style = document.getElementById("suso-evidence-highlight-style");
      if (!style) { style = document.createElement("style"); style.id = "suso-evidence-highlight-style"; style.textContent = "::highlight(suso-email-evidence){background:#ffe36e;color:#111;text-decoration:underline 2px}"; document.documentElement.append(style); }
      CSS.highlights.set("suso-email-evidence", new Highlight(range));
      setTimeout(() => CSS.highlights.delete("suso-email-evidence"), 5000);
      return true;
    }
    const selection = window.getSelection(); selection?.removeAllRanges(); selection?.addRange(range);
    return Boolean(selection?.rangeCount);
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type === "SUSO_SHOW_EVIDENCE") {
      try { sendResponse({ ok: highlightEvidence(message.evidence) }); } catch { sendResponse({ ok: false }); }
      return false;
    }
    if (message?.type !== "SUSO_EXTRACT_OPEN_EMAIL") return false;
    try {
      const email = extractOpenEmail();
      if (!email || !email.body) {
        sendResponse({ ok: false, error: globalThis.SuSoI18n.t("openEmail") });
      } else {
        sendResponse({ ok: true, email });
      }
    } catch {
      sendResponse({ ok: false, error: globalThis.SuSoI18n.t("couldNotRead") });
    }
    return false;
  });
})();
