(() => {
  "use strict";

  const EVENT_REJECTED = "auto-reject-cmp:rejected";
  const EVENT_WHITELIST = "auto-reject-cmp:whitelist";
  const POLL_INTERVAL_MS = 200;
  const MAX_POLL_DURATION_MS = 10000;

  let isWhitelisted =
    document.documentElement?.dataset?.autoRejectWhitelisted === "true";
  let hasRejected = false;
  let tcfHooked = false;
  let pollTimer = null;

  /**
   * Checks if the current page has been marked as whitelisted by the isolated world.
   */
  function checkWhitelisted() {
    if (document.documentElement?.dataset?.autoRejectWhitelisted === "true") {
      isWhitelisted = true;
    }
    return isWhitelisted;
  }

  window.addEventListener(EVENT_WHITELIST, (event) => {
    if (event?.detail?.whitelisted) {
      isWhitelisted = true;
      stopPolling();
    }
  });

  /**
   * Layer 1: Inject navigator.globalPrivacyControl = true in MAIN world.
   */
  function enableGlobalPrivacyControl() {
    if (checkWhitelisted()) return;
    try {
      if (navigator.globalPrivacyControl === true) return;
      Object.defineProperty(Navigator.prototype, "globalPrivacyControl", {
        get: () => true,
        configurable: true,
      });
    } catch {
      try {
        Object.defineProperty(navigator, "globalPrivacyControl", {
          get: () => true,
          configurable: true,
        });
      } catch {
        // Ignore if browser/site locked the property.
      }
    }
  }

  function notifyRejected(cmp, details = {}) {
    if (hasRejected) return;
    hasRejected = true;
    stopPolling();
    window.dispatchEvent(
      new CustomEvent(EVENT_REJECTED, {
        detail: { layer: 2, cmp, ...details },
      })
    );
  }

  /**
   * Layer 2: Attempt direct rejection via known CMP JavaScript APIs.
   */
  function tryKnownCmpApis() {
    if (hasRejected || checkWhitelisted()) return false;

    try {
      if (typeof window.Didomi?.setUserDisagreeToAll === "function") {
        window.Didomi.setUserDisagreeToAll();
        notifyRejected("Didomi");
        return true;
      }
    } catch {
      // Continue trying other APIs
    }

    try {
      if (typeof window.OneTrust?.RejectAll === "function") {
        window.OneTrust.RejectAll();
        notifyRejected("OneTrust");
        return true;
      }
    } catch {
      // Continue
    }

    try {
      if (typeof window.Cookiebot?.decline === "function") {
        window.Cookiebot.decline();
        notifyRejected("Cookiebot");
        return true;
      }
    } catch {
      // Continue
    }

    try {
      if (typeof window.UC_UI?.denyAllConsents === "function") {
        const result = window.UC_UI.denyAllConsents();
        if (result && typeof result.then === "function") {
          result.then(() => notifyRejected("Usercentrics")).catch(() => {});
        } else {
          notifyRejected("Usercentrics");
        }
        return true;
      }
    } catch {
      // Continue
    }

    try {
      if (typeof window.cmplz_deny_all === "function") {
        window.cmplz_deny_all();
        notifyRejected("Complianz");
        return true;
      }
    } catch {
      // Continue
    }

    try {
      if (typeof window.klaro?.getManager === "function") {
        const manager = window.klaro.getManager();
        const services = manager?.config?.services || manager?.config?.apps;
        if (
          Array.isArray(services) &&
          typeof manager.updateConsent === "function" &&
          typeof manager.saveAndApplyConsents === "function"
        ) {
          for (const service of services) {
            if (!service.required && service.name) {
              manager.updateConsent(service.name, false);
            }
          }
          manager.saveAndApplyConsents();
          notifyRejected("Klaro");
          return true;
        }
      }
    } catch {
      // Continue
    }

    return false;
  }

  /**
   * Hook IAB TCF v2 __tcfapi to detect when a CMP finishes loading.
   */
  function tryHookTcfApi() {
    if (tcfHooked || hasRejected || checkWhitelisted()) return;
    if (typeof window.__tcfapi !== "function") return;

    tcfHooked = true;
    try {
      window.__tcfapi("addEventListener", 2, (tcData, success) => {
        if (!success || hasRejected || checkWhitelisted()) return;
        if (
          tcData?.eventStatus === "cmpuishown" ||
          tcData?.eventStatus === "tcloaded"
        ) {
          tryKnownCmpApis();
        }
      });
    } catch {
      // Some CMP stubs throw before full initialization; polling will retry.
      tcfHooked = false;
    }
  }

  function stopPolling() {
    if (pollTimer !== null) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  function startLayer2Monitor() {
    const startedAt = Date.now();
    tryHookTcfApi();
    if (tryKnownCmpApis()) return;

    pollTimer = setInterval(() => {
      if (
        hasRejected ||
        checkWhitelisted() ||
        Date.now() - startedAt >= MAX_POLL_DURATION_MS
      ) {
        stopPolling();
        return;
      }
      tryHookTcfApi();
      tryKnownCmpApis();
    }, POLL_INTERVAL_MS);
  }

  enableGlobalPrivacyControl();
  startLayer2Monitor();
})();
