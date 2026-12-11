(() => {
  "use strict";

  const Keywords = globalThis.AutoRejectKeywords;
  if (!Keywords) return;

  const STATES = {
    INIT: "INIT",
    DIALOG_DETECTED: "DIALOG_DETECTED",
    EXPAND_SETTINGS: "EXPAND_SETTINGS",
    TOGGLE_AND_SAVE: "TOGGLE_AND_SAVE",
    DONE: "DONE",
  };

  const DEBOUNCE_MS = 150;
  const VERIFY_CLOSE_MS = 450;
  const DONE_DISCONNECT_MS = 10000;
  const IDLE_DISCONNECT_MS = 15000;
  const MAX_CLICKS = 4;
  const EVENT_REJECTED = "auto-reject-cmp:rejected";
  const EVENT_WHITELIST = "auto-reject-cmp:whitelist";

  let state = STATES.INIT;
  let observer = null;
  let debounceTimer = null;
  let verifyCloseTimer = null;
  let disconnectTimer = null;
  let idleTimer = null;
  let isWhitelisted = false;
  let togglesDisabledCount = 0;
  let loggedUnhandled = false;
  let clickCount = 0;
  const clickedElements = new WeakSet();

  function formatCandidatesForLog(candidates) {
    return candidates
      .map((c) => {
        const score = Keywords.scoreButtonText(c.text);
        return {
          text: c.text.trim().replace(/\s+/g, " ").slice(0, 80),
          total: score.total,
        };
      })
      .sort((a, b) => Math.abs(b.total) - Math.abs(a.total))
      .slice(0, 15);
  }

  function reportDiscovery(outcome, candidates = [], extra = {}) {
    safeSendMessage({
      type: "LOG_DISCOVERY",
      hostname: location.hostname,
      outcome,
      togglesDisabled: togglesDisabledCount,
      candidates: formatCandidatesForLog(candidates),
      ...extra,
    });
  }

  function safeSendMessage(message, callback) {
    try {
      if (!chrome?.runtime?.id) return;
      chrome.runtime.sendMessage(message, (response) => {
        if (chrome.runtime.lastError) return;
        if (callback) callback(response);
      });
    } catch {
      // Ignore extension context invalidated errors
    }
  }

  function markWhitelisted() {
    isWhitelisted = true;
    if (document.documentElement) {
      document.documentElement.dataset.autoRejectWhitelisted = "true";
    }
    window.dispatchEvent(
      new CustomEvent(EVENT_WHITELIST, { detail: { whitelisted: true } })
    );
    transitionToDone("whitelisted");
  }

  function isElementVisible(el) {
    if (!el || !(el instanceof Element)) return false;
    const style = window.getComputedStyle(el);
    if (
      style.display === "none" ||
      style.visibility === "hidden" ||
      parseFloat(style.opacity) === 0
    ) {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function isScrollLocked() {
    const htmlOverflow = document.documentElement
      ? window.getComputedStyle(document.documentElement).overflow
      : "";
    const bodyOverflow = document.body
      ? window.getComputedStyle(document.body).overflow
      : "";
    return htmlOverflow === "hidden" || bodyOverflow === "hidden";
  }

  const CONSENT_CONTEXT_RE =
    /(?:cookie|cookies|kaka|kakor|samtycke|integritet|personuppgifter|consent|privacy|gdpr|berättigat intresse|legitimate interest|leverantörer|partners)/i;

  /**
   * Queries elements across light DOM and open Shadow DOM roots.
   */
  function queryAllDeep(root, selector) {
    const results = [];
    if (!root || typeof root.querySelectorAll !== "function") return results;

    for (const el of root.querySelectorAll(selector)) {
      results.push(el);
    }

    const allNodes = root.querySelectorAll("*");
    for (const node of allNodes) {
      if (node.shadowRoot) {
        for (const nested of queryAllDeep(node.shadowRoot, selector)) {
          results.push(nested);
        }
      }
    }

    return results;
  }

  function hasConsentContext(container) {
    const text = container?.textContent || "";
    return CONSENT_CONTEXT_RE.test(text);
  }

  /**
   * Locate consent dialog containers using ARIA roles, <dialog>, Shadow DOM, or high z-index overlays.
   */
  function findConsentDialogs() {
    const seen = new Set();
    const dialogs = [];

    const semanticMatches = queryAllDeep(
      document,
      '[role="dialog"], [aria-modal="true"], dialog'
    );
    for (const el of semanticMatches) {
      if (!seen.has(el) && isElementVisible(el) && hasConsentContext(el)) {
        seen.add(el);
        dialogs.push(el);
      }
    }

    if (dialogs.length === 0) {
      const regionMatches = queryAllDeep(
        document,
        '[role="region"], [role="group"]'
      );
      for (const el of regionMatches) {
        if (
          !seen.has(el) &&
          isElementVisible(el) &&
          hasConsentContext(el) &&
          collectButtonCandidates(el).length > 0
        ) {
          seen.add(el);
          dialogs.push(el);
        }
      }
    }

    if (dialogs.length === 0 && isScrollLocked()) {
      const candidates = document.querySelectorAll("div, section, aside");
      for (const el of candidates) {
        if (seen.has(el) || !isElementVisible(el)) continue;
        const style = window.getComputedStyle(el);
        const zIndex = parseInt(style.zIndex, 10);
        if (
          (style.position === "fixed" || style.position === "absolute") &&
          !Number.isNaN(zIndex) &&
          zIndex >= 1000 &&
          el.querySelector("button, [role='button'], a") &&
          hasConsentContext(el)
        ) {
          seen.add(el);
          dialogs.push(el);
        }
      }
    }

    // Inside an iframe (e.g. Sourcepoint), role="dialog" is often on the outer parent container.
    if (
      dialogs.length === 0 &&
      window.self !== window.top &&
      document.body &&
      hasConsentContext(document.body)
    ) {
      const bodyCandidates = collectButtonCandidates(document.body);
      const hasConsentAction = bodyCandidates.some((c) => {
        const score = Keywords.scoreButtonText(c.text);
        return (
          score.total > 0 &&
          (score.rejectScore > 0 || score.navigateScore > 0 || score.saveScore > 0)
        );
      });
      if (hasConsentAction) {
        dialogs.push(document.body);
      }
    }

    return dialogs;
  }

  function collectButtonCandidates(container) {
    const elements = queryAllDeep(
      container,
      'button, summary, [role="button"], a[href], a:not([href=""])'
    );
    const candidates = [];

    for (const el of elements) {
      if (clickedElements.has(el)) continue;
      if (!isElementVisible(el)) continue;
      if (el.disabled || el.getAttribute("aria-disabled") === "true") continue;

      const text =
        el.getAttribute("aria-label") ||
        el.innerText ||
        el.textContent ||
        "";
      if (!text.trim()) continue;

      candidates.push({ element: el, text });
    }

    return candidates;
  }

  const REJECT_TOGGLE_RE = /^(?:avvisa|neka|reject|decline|deny)(?:\s|$)/i;

  /**
   * Uncheck all active consent and Legitimate Interest toggles while preserving disabled (necessary) ones.
   */
  function disableActiveToggles(container) {
    let disabledCount = 0;
    const toggles = queryAllDeep(
      container,
      'input[type="checkbox"]:checked, [role="switch"][aria-checked="true"], [role="checkbox"][aria-checked="true"]'
    );

    for (const toggle of toggles) {
      if (
        toggle.disabled ||
        toggle.getAttribute("aria-disabled") === "true" ||
        toggle.closest('[aria-disabled="true"]')
      ) {
        continue;
      }

      try {
        toggle.click();
        toggle.dispatchEvent(new Event("input", { bubbles: true }));
        toggle.dispatchEvent(new Event("change", { bubbles: true }));
        disabledCount += 1;
      } catch {
        // Ignore individual toggle failures
      }
    }

    // Handle per-purpose "Avvisa" / "Neka" buttons (e.g. Sourcepoint / Didomi radio buttons)
    const actionButtons = queryAllDeep(container, 'button, [role="radio"]');
    for (const btn of actionButtons) {
      if (clickedElements.has(btn) || !isElementVisible(btn)) continue;
      if (
        btn.disabled ||
        btn.getAttribute("aria-disabled") === "true" ||
        btn.getAttribute("aria-pressed") === "true" ||
        btn.getAttribute("aria-checked") === "true"
      ) {
        continue;
      }

      const label = (
        btn.getAttribute("aria-label") ||
        btn.innerText ||
        btn.textContent ||
        ""
      )
        .trim()
        .replace(/\s+/g, " ");
      if (!label || /personanpassad reklam/i.test(label)) continue;

      if (REJECT_TOGGLE_RE.test(label) && label.length <= 40) {
        try {
          clickedElements.add(btn);
          btn.click();
          disabledCount += 1;
        } catch {
          // Ignore individual button failures
        }
      }
    }

    return disabledCount;
  }

  function scheduleObserverDisconnect(delayMs) {
    if (disconnectTimer !== null) return;
    disconnectTimer = setTimeout(() => {
      if (observer) {
        observer.disconnect();
        observer = null;
      }
      if (debounceTimer !== null) {
        clearTimeout(debounceTimer);
        debounceTimer = null;
      }
    }, delayMs);
  }

  function transitionToDone(reason, details = {}) {
    if (state === STATES.DONE) return;
    state = STATES.DONE;

    if (idleTimer !== null) {
      clearTimeout(idleTimer);
      idleTimer = null;
    }

    if (reason !== "whitelisted") {
      safeSendMessage({
        type: "REPORT_REJECTION",
        layer: details.layer || 3,
        cmp: details.cmp || reason,
        togglesDisabled: togglesDisabledCount,
      });
    }

    scheduleObserverDisconnect(DONE_DISCONNECT_MS);
  }

  function clickAndVerifyClose(element, doneReason) {
    clickedElements.add(element);
    clickCount += 1;
    element.click();

    if (verifyCloseTimer !== null) {
      clearTimeout(verifyCloseTimer);
    }
    verifyCloseTimer = setTimeout(() => {
      verifyCloseTimer = null;
      if (isWhitelisted || state === STATES.DONE) return;
      if (findConsentDialogs().length === 0 || clickCount >= MAX_CLICKS) {
        transitionToDone(doneReason, { layer: 3 });
      } else {
        state = STATES.TOGGLE_AND_SAVE;
        processDom();
      }
    }, VERIFY_CLOSE_MS);
  }

  function processDom() {
    if (isWhitelisted || state === STATES.DONE) return;

    const dialogs = findConsentDialogs();
    if (dialogs.length === 0) return;

    if (state === STATES.INIT) {
      state = STATES.DIALOG_DETECTED;
    }

    for (const dialog of dialogs) {
      const candidates = collectButtonCandidates(dialog);
      if (candidates.length === 0) continue;

      if (state === STATES.DIALOG_DETECTED) {
        const directReject = Keywords.pickBestCandidate(candidates, "reject");
        if (directReject) {
          togglesDisabledCount += disableActiveToggles(dialog);
          reportDiscovery("direct-reject", candidates);
          clickAndVerifyClose(directReject.element, "ui-direct-reject");
          return;
        }

        const expandBtn = Keywords.pickBestCandidate(candidates, "navigate");
        if (expandBtn) {
          state = STATES.EXPAND_SETTINGS;
          reportDiscovery("expand-settings", candidates);
          clickedElements.add(expandBtn.element);
          clickCount += 1;
          expandBtn.element.click();
          // Next DOM mutation will advance to TOGGLE_AND_SAVE
          state = STATES.TOGGLE_AND_SAVE;
          return;
        }

        // Fallback: if toggles are already visible on the first view with a Save button
        const saveBtn = Keywords.pickBestCandidate(candidates, "save");
        if (saveBtn) {
          togglesDisabledCount += disableActiveToggles(dialog);
          reportDiscovery("toggle-and-save", candidates);
          clickAndVerifyClose(saveBtn.element, "ui-toggle-and-save");
          return;
        }

        if (!loggedUnhandled) {
          loggedUnhandled = true;
          reportDiscovery("unhandled-dialog", candidates);
        }
      } else if (
        state === STATES.EXPAND_SETTINGS ||
        state === STATES.TOGGLE_AND_SAVE
      ) {
        togglesDisabledCount += disableActiveToggles(dialog);
        const nextBtn =
          Keywords.pickBestCandidate(candidates, "save") ||
          Keywords.pickBestCandidate(candidates, "reject");
        if (nextBtn) {
          reportDiscovery("toggle-and-save", candidates);
          clickAndVerifyClose(nextBtn.element, "ui-toggle-and-save");
          return;
        }

        if (!loggedUnhandled) {
          loggedUnhandled = true;
          reportDiscovery("unhandled-settings-view", candidates);
        }
      }
    }
  }

  function onMutation() {
    if (isWhitelisted || state === STATES.DONE) return;
    if (debounceTimer !== null) {
      clearTimeout(debounceTimer);
    }
    debounceTimer = setTimeout(() => {
      debounceTimer = null;
      processDom();
    }, DEBOUNCE_MS);
  }

  function startObserver() {
    if (isWhitelisted || state === STATES.DONE || observer) return;
    const target = document.documentElement || document;
    observer = new MutationObserver(onMutation);
    observer.observe(target, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["style", "class", "open", "aria-hidden", "aria-modal"],
    });

    idleTimer = setTimeout(() => {
      if (state === STATES.INIT) {
        scheduleObserverDisconnect(0);
      }
    }, IDLE_DISCONNECT_MS);

    processDom();
  }

  window.addEventListener(EVENT_REJECTED, (event) => {
    const detail = event?.detail || {};
    reportDiscovery("api-rejected", [], { cmp: detail.cmp || "api" });
    transitionToDone(detail.cmp || "api", { layer: detail.layer || 2, cmp: detail.cmp });
  });

  // Check whitelist and optional cached keywords config before starting UI engine
  safeSendMessage(
    { type: "CHECK_WHITELIST", hostname: location.hostname },
    (response) => {
      if (response?.keywordsConfig && Keywords.setKeywordsConfig) {
        Keywords.setKeywordsConfig(response.keywordsConfig);
      }
      if (response?.whitelisted) {
        markWhitelisted();
      } else {
        startObserver();
      }
    }
  );

  // If background response is delayed or unavailable (e.g. non-extension test), start on DOMContentLoaded
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      if (!isWhitelisted && state !== STATES.DONE && !observer) {
        startObserver();
      }
    });
  } else {
    startObserver();
  }
})();
