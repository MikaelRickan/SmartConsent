"use strict";

const tabStats = new Map();

function getHostnameFromUrl(url) {
  if (!url) return "";
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

const MAX_DEBUG_LOGS = 50;
const REMOTE_KEYWORDS_URL =
  "https://mikaelrickan.github.io/SmartConsent/Src/src/keywords.json";
const KEYWORDS_SYNC_ALARM = "sync-remote-keywords";
const MAX_KEYWORDS_BYTES = 200 * 1024;
const WHITELIST_GPC_RULE_ID = 1000;

async function getStorageData() {
  const data = await chrome.storage.local.get({
    whitelistedDomains: [],
    totalRejected: 0,
    debugLogs: [],
    debugLoggingEnabled: false,
    remoteKeywordsConfig: null,
  });
  return data;
}

async function syncWhitelistGpcRule(whitelistedDomains) {
  if (!chrome.declarativeNetRequest?.updateDynamicRules) return;
  try {
    const removeRuleIds = [WHITELIST_GPC_RULE_ID];
    const addRules =
      Array.isArray(whitelistedDomains) && whitelistedDomains.length > 0
        ? [
            {
              id: WHITELIST_GPC_RULE_ID,
              priority: 2,
              action: {
                type: "modifyHeaders",
                requestHeaders: [{ header: "Sec-GPC", operation: "remove" }],
              },
              condition: {
                requestDomains: whitelistedDomains,
                resourceTypes: [
                  "main_frame",
                  "sub_frame",
                  "xmlhttprequest",
                  "script",
                ],
              },
            },
          ]
        : [];
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds,
      addRules,
    });
  } catch {
    // Ignore if declarativeNetRequest dynamic rule update is unavailable
  }
}

function isValidRemoteKeywordsConfig(config) {
  if (!config || typeof config !== "object") return false;
  if (typeof config.version !== "number" || !Number.isFinite(config.version)) {
    return false;
  }
  if (!config.languages || typeof config.languages !== "object") return false;
  const langs = Object.keys(config.languages);
  if (langs.length === 0) return false;
  for (const lang of langs) {
    const block = config.languages[lang];
    if (!block || typeof block !== "object") return false;
    for (const cat of ["reject", "save", "navigate", "penalty"]) {
      if (!Array.isArray(block[cat])) return false;
      for (const item of block[cat]) {
        if (
          !item ||
          typeof item.phrase !== "string" ||
          !item.phrase.trim() ||
          typeof item.weight !== "number" ||
          !Number.isFinite(item.weight)
        ) {
          return false;
        }
      }
    }
  }
  return true;
}

async function syncRemoteKeywords() {
  if (!REMOTE_KEYWORDS_URL) {
    return { ok: false, skipped: true };
  }
  try {
    const res = await fetch(REMOTE_KEYWORDS_URL, { cache: "no-cache" });
    if (!res.ok) return { ok: false, status: res.status };
    const text = await res.text();
    if (text.length > MAX_KEYWORDS_BYTES) {
      return { ok: false, error: "Payload too large" };
    }
    const parsed = JSON.parse(text);
    if (!isValidRemoteKeywordsConfig(parsed)) {
      return { ok: false, error: "Invalid schema" };
    }
    await chrome.storage.local.set({
      remoteKeywordsConfig: parsed,
      remoteKeywordsSyncedAt: new Date().toISOString(),
    });
    return { ok: true, version: parsed.version };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

if (REMOTE_KEYWORDS_URL && chrome.alarms) {
  chrome.runtime.onInstalled.addListener(() => {
    chrome.alarms.create(KEYWORDS_SYNC_ALARM, { periodInMinutes: 1440 });
    syncRemoteKeywords();
  });
  chrome.runtime.onStartup.addListener(() => {
    syncRemoteKeywords();
  });
  chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm?.name === KEYWORDS_SYNC_ALARM) {
      syncRemoteKeywords();
    }
  });
}

async function updateBadge(tabId, text, color) {
  if (typeof tabId !== "number" || tabId < 0) return;
  try {
    await chrome.tabs.get(tabId);
    await chrome.action.setBadgeText({ tabId, text });
    if (color) {
      await chrome.action.setBadgeBackgroundColor({ tabId, color });
    }
  } catch {
    // Ignore closed, prerendered, or unavailable tabs
  }
}

chrome.tabs.onRemoved.addListener((tabId) => {
  tabStats.delete(tabId);
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === "loading" && tabStats.has(tabId)) {
    tabStats.delete(tabId);
    updateBadge(tabId, "", "#16a34a");
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || !message.type) return false;

  if (message.type === "CHECK_WHITELIST") {
    (async () => {
      const hostname =
        getHostnameFromUrl(sender.tab?.url) || message.hostname || "";
      const { whitelistedDomains, remoteKeywordsConfig } =
        await getStorageData();
      const whitelisted = Boolean(
        hostname && whitelistedDomains.includes(hostname)
      );
      if (whitelisted && sender.tab?.id !== undefined) {
        updateBadge(sender.tab.id, "OFF", "#64748b");
      }
      sendResponse({
        whitelisted,
        hostname,
        keywordsConfig: remoteKeywordsConfig || null,
      });
    })();
    return true;
  }

  if (message.type === "REPORT_REJECTION") {
    (async () => {
      const tabId = sender.tab?.id;
      const hostname = getHostnameFromUrl(sender.tab?.url);
      const { totalRejected } = await getStorageData();
      const nextTotal = totalRejected + 1;
      await chrome.storage.local.set({ totalRejected: nextTotal });

      if (typeof tabId === "number") {
        const prev = tabStats.get(tabId) || {
          rejectedCount: 0,
          togglesDisabled: 0,
          layer: message.layer,
          cmp: message.cmp,
          hostname,
        };
        const updated = {
          rejectedCount: prev.rejectedCount + 1,
          togglesDisabled:
            prev.togglesDisabled + (Number(message.togglesDisabled) || 0),
          layer: message.layer || prev.layer,
          cmp: message.cmp || prev.cmp,
          hostname: hostname || prev.hostname,
        };
        tabStats.set(tabId, updated);
        updateBadge(tabId, "OK", "#16a34a");
      }

      sendResponse({ ok: true, totalRejected: nextTotal });
    })();
    return true;
  }

  if (message.type === "GET_TAB_STATUS") {
    (async () => {
      const { whitelistedDomains, totalRejected } = await getStorageData();
      const hostname = message.hostname || "";
      const whitelisted = Boolean(
        hostname && whitelistedDomains.includes(hostname)
      );
      const tabStat =
        typeof message.tabId === "number" ? tabStats.get(message.tabId) : null;
      sendResponse({ whitelisted, tabStat, totalRejected });
    })();
    return true;
  }

  if (message.type === "TOGGLE_WHITELIST") {
    (async () => {
      const hostname = message.hostname;
      if (!hostname) {
        sendResponse({ whitelisted: false });
        return;
      }
      const { whitelistedDomains } = await getStorageData();
      const exists = whitelistedDomains.includes(hostname);
      const nextList = exists
        ? whitelistedDomains.filter((d) => d !== hostname)
        : [...whitelistedDomains, hostname];

      await chrome.storage.local.set({ whitelistedDomains: nextList });
      await syncWhitelistGpcRule(nextList);
      const whitelisted = !exists;

      if (typeof message.tabId === "number") {
        updateBadge(
          message.tabId,
          whitelisted ? "OFF" : "",
          whitelisted ? "#64748b" : "#16a34a"
        );
      }

      sendResponse({ whitelisted });
    })();
    return true;
  }

  if (message.type === "LOG_DISCOVERY") {
    (async () => {
      const { debugLogs, debugLoggingEnabled } = await getStorageData();
      if (!debugLoggingEnabled) {
        sendResponse({ ok: true, skipped: true, count: debugLogs.length });
        return;
      }
      const entry = {
        timestamp: new Date().toISOString(),
        hostname:
          getHostnameFromUrl(sender.tab?.url) || message.hostname || "",
        outcome: message.outcome || "unknown",
        cmp: message.cmp || null,
        togglesDisabled: Number(message.togglesDisabled) || 0,
        candidates: Array.isArray(message.candidates) ? message.candidates : [],
      };
      const nextLogs = [...debugLogs, entry].slice(-MAX_DEBUG_LOGS);
      await chrome.storage.local.set({ debugLogs: nextLogs });
      sendResponse({ ok: true, count: nextLogs.length });
    })();
    return true;
  }

  if (message.type === "GET_DEBUG_LOGS") {
    (async () => {
      const { debugLogs, debugLoggingEnabled } = await getStorageData();
      sendResponse({ debugLogs, debugLoggingEnabled });
    })();
    return true;
  }

  if (message.type === "SET_DEBUG_LOGGING") {
    (async () => {
      const enabled = Boolean(message.enabled);
      await chrome.storage.local.set({ debugLoggingEnabled: enabled });
      sendResponse({ debugLoggingEnabled: enabled });
    })();
    return true;
  }

  if (message.type === "CLEAR_DEBUG_LOGS") {
    (async () => {
      await chrome.storage.local.set({ debugLogs: [] });
      sendResponse({ ok: true });
    })();
    return true;
  }

  if (message.type === "CLEAR_SITE_DATA") {
    (async () => {
      const urlStr = message.url;
      const tabId = message.tabId;
      if (!urlStr) {
        sendResponse({ ok: false, error: "No URL" });
        return;
      }

      try {
        const parsed = new URL(urlStr);
        const parts = parsed.hostname.split(".");
        const rootHost =
          parts.length > 2 ? parts.slice(-2).join(".") : parsed.hostname;

        const origins = new Set([
          parsed.origin,
          `${parsed.protocol}//${rootHost}`,
          `${parsed.protocol}//cmp.${rootHost}`,
        ]);

        // 1. Clear localStorage/sessionStorage in all frames (works in Incognito too)
        if (typeof tabId === "number" && chrome.scripting?.executeScript) {
          try {
            await chrome.scripting.executeScript({
              target: { tabId, allFrames: true },
              func: () => {
                try {
                  localStorage.clear();
                  sessionStorage.clear();
                } catch {
                  // Ignore storage access errors in sandboxed frames
                }
              },
            });
          } catch {
            // Ignore if script cannot run on restricted frames
          }
        }

        // 2. Clear cookies for rootHost across matching cookie store (regular or Incognito)
        if (chrome.cookies?.getAll) {
          try {
            let storeId;
            if (typeof tabId === "number" && chrome.cookies.getAllCookieStores) {
              const stores = await chrome.cookies.getAllCookieStores();
              const match = stores.find((s) => s.tabIds.includes(tabId));
              if (match) storeId = match.id;
            }
            const cookies = await chrome.cookies.getAll({
              domain: rootHost,
              ...(storeId ? { storeId } : {}),
            });
            await Promise.all(
              cookies.map((c) => {
                const domain = c.domain.startsWith(".")
                  ? c.domain.slice(1)
                  : c.domain;
                const cookieUrl = `${c.secure ? "https" : "http"}://${domain}${c.path}`;
                return chrome.cookies.remove({
                  url: cookieUrl,
                  name: c.name,
                  storeId: c.storeId,
                });
              })
            );
          } catch {
            // Fallback to browsingData below
          }
        }

        // 3. Also clear browsingData for regular profile origins
        try {
          await chrome.browsingData.remove(
            { origins: Array.from(origins) },
            { cookies: true, localStorage: true }
          );
        } catch {
          // browsingData may be restricted in Incognito
        }

        if (typeof tabId === "number") {
          tabStats.delete(tabId);
          updateBadge(tabId, "", "#16a34a");
          await chrome.tabs.reload(tabId, { bypassCache: true });
        }

        sendResponse({ ok: true });
      } catch (err) {
        sendResponse({ ok: false, error: String(err) });
      }
    })();
    return true;
  }

  return false;
});
