"use strict";

let overrideMessages = null;
let currentLang = "";
let lastTabState = null;

const SUPPORTED_LANGS = ["en", "sv", "da", "nb", "fi", "de", "fr", "es"];

async function loadLocaleOverride(lang) {
  if (!lang || !SUPPORTED_LANGS.includes(lang)) {
    overrideMessages = null;
    currentLang = "";
    return;
  }
  try {
    const url = chrome.runtime.getURL(`_locales/${lang}/messages.json`);
    const res = await fetch(url);
    if (res.ok) {
      overrideMessages = await res.json();
      currentLang = lang;
    }
  } catch {
    overrideMessages = null;
  }
}

function t(key, fallback, substitutions) {
  if (overrideMessages && overrideMessages[key]?.message) {
    let msg = overrideMessages[key].message;
    if (Array.isArray(substitutions)) {
      substitutions.forEach((val, idx) => {
        msg = msg.replace(`$${idx + 1}`, String(val));
      });
    }
    return msg;
  }
  try {
    const msg = chrome?.i18n?.getMessage?.(key, substitutions);
    if (msg) return msg;
  } catch {
    // Fallback outside extension context
  }
  return fallback;
}

function applyTranslations() {
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (key) {
      el.textContent = t(key, el.textContent);
    }
  });
}

async function getActiveTab() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0] || null;
}

function getHostname(url) {
  if (!url) return "";
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return "";
    return parsed.hostname;
  } catch {
    return "";
  }
}

function renderState({ hostname, whitelisted, tabStat, totalRejected }) {
  lastTabState = { hostname, whitelisted, tabStat, totalRejected };
  const domainEl = document.getElementById("domainName");
  const badgeEl = document.getElementById("statusBadge");
  const tabStatusEl = document.getElementById("tabStatus");
  const togglesEl = document.getElementById("togglesCount");
  const totalEl = document.getElementById("totalCount");
  const btnEl = document.getElementById("toggleWhitelistBtn");
  const clearSiteBtn = document.getElementById("clearSiteDataBtn");
  const missingSiteBtn = document.getElementById("missingSiteBtn");

  domainEl.textContent = hostname || t("pageNotWeb", "Ej webbplats");
  totalEl.textContent = String(totalRejected ?? 0);

  if (!hostname) {
    badgeEl.textContent = t("statusInactive", "Inaktiv");
    badgeEl.classList.add("paused");
    btnEl.disabled = true;
    if (clearSiteBtn) clearSiteBtn.disabled = true;
    if (missingSiteBtn) missingSiteBtn.disabled = true;
    return;
  }

  btnEl.disabled = false;
  if (clearSiteBtn) clearSiteBtn.disabled = false;
  if (missingSiteBtn) missingSiteBtn.disabled = false;

  if (whitelisted) {
    badgeEl.textContent = t("statusWhitelisted", "Vitlistad");
    badgeEl.classList.add("paused");
    btnEl.textContent = t("btnResume", "Aktivera på denna sajt");
    btnEl.classList.add("whitelisted");
    tabStatusEl.textContent = t("pagePaused", "Pausad");
  } else {
    badgeEl.textContent = t("statusActive", "Aktiv");
    badgeEl.classList.remove("paused");
    btnEl.textContent = t("btnPause", "Pausa på denna sajt");
    btnEl.classList.remove("whitelisted");
    if (tabStat) {
      const methodLabel =
        tabStat.layer === 2 && tabStat.cmp ? ` (${tabStat.cmp})` : "";
      tabStatusEl.textContent = `${t("pageRejected", "Cookies avvisade")}${methodLabel}`;
      togglesEl.textContent = String(tabStat.togglesDisabled ?? 0);
    } else {
      tabStatusEl.textContent = t("pageNoBanner", "Ingen cookie-ruta hittades");
      togglesEl.textContent = "0";
    }
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  const { uiLanguage } = await chrome.storage.local.get({ uiLanguage: "" });
  const rawUiLang = (chrome?.i18n?.getUILanguage?.() || "en").toLowerCase();
  const shortLang = rawUiLang.split("-")[0];
  const mappedLang = shortLang === "no" ? "nb" : shortLang;
  const browserLang = SUPPORTED_LANGS.includes(mappedLang) ? mappedLang : "en";
  const activeLang = SUPPORTED_LANGS.includes(uiLanguage)
    ? uiLanguage
    : browserLang;

  if (SUPPORTED_LANGS.includes(uiLanguage)) {
    await loadLocaleOverride(uiLanguage);
  } else {
    currentLang = browserLang;
  }

  applyTranslations();
  const langSelect = document.getElementById("langSelect");
  if (langSelect) {
    langSelect.value = activeLang;
  }
  const versionEl = document.getElementById("versionText");
  if (versionEl && chrome?.runtime?.getManifest) {
    versionEl.textContent = `v${chrome.runtime.getManifest().version}`;
  }

  const tab = await getActiveTab();
  const hostname = getHostname(tab?.url);
  const tabId = tab?.id;

  chrome.runtime.sendMessage(
    { type: "GET_TAB_STATUS", tabId, hostname },
    (response) => {
      renderState({
        hostname,
        whitelisted: Boolean(response?.whitelisted),
        tabStat: response?.tabStat || null,
        totalRejected: response?.totalRejected ?? 0,
      });
    }
  );

  const btnEl = document.getElementById("toggleWhitelistBtn");
  const hintEl = document.getElementById("reloadHint");

  btnEl.addEventListener("click", () => {
    if (!hostname) return;
    chrome.runtime.sendMessage(
      { type: "TOGGLE_WHITELIST", tabId, hostname },
      (response) => {
        const whitelisted = Boolean(response?.whitelisted);
        renderState({
          hostname,
          whitelisted,
          tabStat: null,
          totalRejected: Number(document.getElementById("totalCount").textContent),
        });
        hintEl.hidden = false;
      }
    );
  });

  const clearSiteBtn = document.getElementById("clearSiteDataBtn");
  clearSiteBtn.addEventListener("click", () => {
    if (!tab?.url || !hostname) return;
    clearSiteBtn.disabled = true;
    clearSiteBtn.textContent = t("btnClearing", "Rensar...");
    chrome.runtime.sendMessage(
      { type: "CLEAR_SITE_DATA", tabId, url: tab.url },
      () => {
        window.close();
      }
    );
  });

  const missingSiteBtn = document.getElementById("missingSiteBtn");
  missingSiteBtn.addEventListener("click", () => {
    if (!hostname) return;
    const issueUrl = new URL(
      "https://github.com/MikaelRickan/SmartConsent/issues/new"
    );
    issueUrl.searchParams.set("template", "cmp-report.yml");
    issueUrl.searchParams.set("labels", "cmp-report");
    issueUrl.searchParams.set("title", `Missing site: ${hostname}`);
    issueUrl.searchParams.set("site_url", `https://${hostname}`);
    chrome.tabs.create({ url: issueUrl.toString() });
  });

  const debugCountEl = document.getElementById("debugCount");
  const debugToggleEl = document.getElementById("debugToggle");
  const debugListEl = document.getElementById("debugList");
  const copyLogBtn = document.getElementById("copyLogBtn");
  const clearLogBtn = document.getElementById("clearLogBtn");

  function formatOutcome(entry) {
    switch (entry.outcome) {
      case "api-rejected":
        return entry.cmp
          ? `API (${entry.cmp})`
          : t("logApiRejected", "Avvisad (API)");
      case "direct-reject":
        return t("logDirectReject", "Avvisad direkt");
      case "toggle-and-save":
        return entry.togglesDisabled > 0
          ? t("logTogglesOff", `${entry.togglesDisabled} val avstängda`, [
              String(entry.togglesDisabled),
            ])
          : t("logSaved", "Sparade val");
      case "expand-settings":
        return t("logExpanded", "Öppnade inställningar");
      case "unhandled-dialog":
      case "unhandled-settings-view":
        return t("logUnhandled", "Ej hanterad");
      default:
        return entry.outcome || t("logUnknown", "Okänd");
    }
  }

  function renderDebugList(logs) {
    debugListEl.textContent = "";
    if (!logs || logs.length === 0) {
      debugListEl.hidden = true;
      return;
    }
    debugListEl.hidden = false;
    const recent = logs.slice(-20).reverse();
    for (const entry of recent) {
      const row = document.createElement("div");
      row.className = "debug-item";

      const hostEl = document.createElement("span");
      hostEl.className = "debug-host";
      hostEl.textContent = entry.hostname || "okänd";

      const outcomeEl = document.createElement("span");
      outcomeEl.className = "debug-outcome";
      outcomeEl.textContent = formatOutcome(entry);

      row.appendChild(hostEl);
      row.appendChild(outcomeEl);
      debugListEl.appendChild(row);
    }
  }

  function refreshDebugCount() {
    chrome.runtime.sendMessage({ type: "GET_DEBUG_LOGS" }, (response) => {
      const logs = Array.isArray(response?.debugLogs) ? response.debugLogs : [];
      const count = logs.length;
      const enabled = Boolean(response?.debugLoggingEnabled);
      debugToggleEl.checked = enabled;
      debugCountEl.textContent = t("eventsCount", `${count} händelser`, [String(count)]);
      copyLogBtn.disabled = count === 0;
      clearLogBtn.disabled = count === 0;
      renderDebugList(logs);
    });
  }

  debugToggleEl.addEventListener("change", () => {
    chrome.runtime.sendMessage({
      type: "SET_DEBUG_LOGGING",
      enabled: debugToggleEl.checked,
    });
  });

  copyLogBtn.addEventListener("click", () => {
    chrome.runtime.sendMessage({ type: "GET_DEBUG_LOGS" }, async (response) => {
      const logs = response?.debugLogs || [];
      try {
        await navigator.clipboard.writeText(JSON.stringify(logs, null, 2));
        const original = copyLogBtn.textContent;
        copyLogBtn.textContent = t("btnCopied", "Kopierad!");
        setTimeout(() => {
          copyLogBtn.textContent = original;
        }, 1500);
      } catch {
        copyLogBtn.textContent = "Kunde inte kopiera";
      }
    });
  });

  clearLogBtn.addEventListener("click", () => {
    chrome.runtime.sendMessage({ type: "CLEAR_DEBUG_LOGS" }, () => {
      refreshDebugCount();
    });
  });

  if (langSelect) {
    langSelect.addEventListener("change", async () => {
      const nextLang = langSelect.value;
      await chrome.storage.local.set({ uiLanguage: nextLang });
      await loadLocaleOverride(nextLang);
      applyTranslations();
      if (lastTabState) renderState(lastTabState);
      refreshDebugCount();
    });
  }

  refreshDebugCount();
});
