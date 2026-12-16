(() => {
  function start(container, i18n) {
    let timer = 0;
    let label = null;
    try {
      container.replaceChildren();
      container.classList.add("is-loading");
      container.setAttribute("role", "status");
      container.setAttribute("aria-live", "polite");
      const animation = document.createElement("span");
      animation.className = "loading-scan";
      animation.setAttribute("aria-hidden", "true");
      label = document.createElement("span");
      label.className = "loading-label";
      label.textContent = i18n.t("analysing");
      container.append(animation, label);
      timer = setTimeout(() => { if (label?.isConnected) label.textContent = i18n.t("stillWorking"); }, 8000);
      return {
        stop() { clearTimeout(timer); container.classList.remove("is-loading"); },
        fallback() { clearTimeout(timer); container.classList.remove("is-loading"); container.textContent = i18n.t("analyzing"); }
      };
    } catch {
      clearTimeout(timer);
      try { container.classList.remove("is-loading"); container.textContent = i18n.t("analyzing"); } catch { }
      return { stop() {}, fallback() {} };
    }
  }

  globalThis.SuSoLoading = { start };
})();
