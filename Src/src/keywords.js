((root) => {
  "use strict";

  const CATEGORIES = ["reject", "save", "navigate", "penalty"];

  const DEFAULT_CONFIG = {
    version: 1,
    updatedAt: "2026-12-11",
    languages: {
      sv: {
        reject: [
          { phrase: "neka alla", weight: 10 },
          { phrase: "neka allt", weight: 10 },
          { phrase: "avvisa alla", weight: 10 },
          { phrase: "avvisa allt", weight: 10 },
          { phrase: "avböj alla", weight: 10 },
          { phrase: "endast nödvändiga", weight: 10 },
          { phrase: "endast nödvändiga cookies", weight: 10 },
          { phrase: "bara nödvändiga", weight: 10 },
          { phrase: "bara nödvändiga cookies", weight: 10 },
          { phrase: "neka valfria", weight: 10 },
          { phrase: "fortsätt utan att acceptera", weight: 10 },
          { phrase: "tillåt nödvändiga", weight: 10 },
          { phrase: "tillåt endast nödvändiga", weight: 10 },
          { phrase: "acceptera nödvändiga", weight: 10 },
          { phrase: "acceptera endast nödvändiga", weight: 10 },
          { phrase: "godkänn nödvändiga", weight: 10 },
          { phrase: "godkänn endast nödvändiga", weight: 10 },
          { phrase: "samtycker inte", weight: 10 },
        ],
        save: [
          { phrase: "spara val", weight: 10 },
          { phrase: "spara mina val", weight: 10 },
          { phrase: "spara valda", weight: 10 },
          { phrase: "spara och fortsätt", weight: 10 },
          { phrase: "bekräfta val", weight: 10 },
          { phrase: "bekräfta mina val", weight: 10 },
          { phrase: "spara och stäng", weight: 10 },
          { phrase: "spara inställningar", weight: 10 },
        ],
        navigate: [
          { phrase: "hantera alternativ", weight: 5 },
          { phrase: "hantera inställningar", weight: 5 },
          { phrase: "hantera", weight: 5 },
          { phrase: "cookie-inställningar", weight: 5 },
          { phrase: "cookieinställningar", weight: 5 },
          { phrase: "inställningar", weight: 5 },
          { phrase: "anpassa val", weight: 5 },
          { phrase: "anpassa", weight: 5 },
          { phrase: "visa syften", weight: 5 },
          { phrase: "fler alternativ", weight: 5 },
        ],
        penalty: [
          { phrase: "acceptera", weight: -50 },
          { phrase: "accepterar", weight: -50 },
          { phrase: "godkänn", weight: -50 },
          { phrase: "godkänner", weight: -50 },
          { phrase: "tillåt", weight: -50 },
          { phrase: "tillåter", weight: -50 },
          { phrase: "jag förstår", weight: -50 },
          { phrase: "samtycker", weight: -50 },
          { phrase: "okej", weight: -50 },
          { phrase: "fortsätt till betalning", weight: -50 },
        ],
      },
      en: {
        reject: [
          { phrase: "reject all", weight: 10 },
          { phrase: "reject non-essential", weight: 10 },
          { phrase: "reject optional", weight: 10 },
          { phrase: "decline all", weight: 10 },
          { phrase: "deny all", weight: 10 },
          { phrase: "refuse all", weight: 10 },
          { phrase: "continue without accepting", weight: 10 },
          { phrase: "only necessary", weight: 10 },
          { phrase: "only essential", weight: 10 },
          { phrase: "essential only", weight: 10 },
          { phrase: "necessary only", weight: 10 },
          { phrase: "use necessary cookies only", weight: 10 },
          { phrase: "allow necessary", weight: 10 },
          { phrase: "allow only necessary", weight: 10 },
          { phrase: "accept necessary", weight: 10 },
          { phrase: "accept only necessary", weight: 10 },
          { phrase: "do not consent", weight: 10 },
        ],
        save: [
          { phrase: "save preferences", weight: 10 },
          { phrase: "save my preferences", weight: 10 },
          { phrase: "save settings", weight: 10 },
          { phrase: "apply settings", weight: 10 },
          { phrase: "confirm choices", weight: 10 },
          { phrase: "confirm my choices", weight: 10 },
          { phrase: "save choices", weight: 10 },
          { phrase: "save & exit", weight: 10 },
          { phrase: "save & close", weight: 10 },
          { phrase: "save and close", weight: 10 },
        ],
        navigate: [
          { phrase: "manage options", weight: 5 },
          { phrase: "manage preferences", weight: 5 },
          { phrase: "manage", weight: 5 },
          { phrase: "cookie settings", weight: 5 },
          { phrase: "privacy preferences", weight: 5 },
          { phrase: "options", weight: 5 },
          { phrase: "settings", weight: 5 },
          { phrase: "preferences", weight: 5 },
          { phrase: "customize", weight: 5 },
          { phrase: "customise", weight: 5 },
        ],
        penalty: [
          { phrase: "agree", weight: -50 },
          { phrase: "accept all", weight: -50 },
          { phrase: "allow all", weight: -50 },
          { phrase: "i agree", weight: -50 },
          { phrase: "consent", weight: -50 },
          { phrase: "consent and continue", weight: -50 },
        ],
      },
    },
  };

  /**
   * Validates a multi-language keywords.json configuration object.
   */
  function validateKeywordsConfig(config) {
    if (!config || typeof config !== "object") {
      return { valid: false, error: "Config must be an object" };
    }
    if (typeof config.version !== "number" || !Number.isFinite(config.version)) {
      return { valid: false, error: "Config version must be a number" };
    }
    if (!config.languages || typeof config.languages !== "object") {
      return { valid: false, error: "Config languages must be an object" };
    }

    const langKeys = Object.keys(config.languages);
    if (langKeys.length === 0) {
      return { valid: false, error: "Config must define at least one language" };
    }

    for (const lang of langKeys) {
      const langBlock = config.languages[lang];
      if (!langBlock || typeof langBlock !== "object") {
        return { valid: false, error: `Language '${lang}' must be an object` };
      }
      for (const category of CATEGORIES) {
        const list = langBlock[category];
        if (!Array.isArray(list)) {
          return {
            valid: false,
            error: `Language '${lang}.${category}' must be an array`,
          };
        }
        for (const item of list) {
          if (
            !item ||
            typeof item.phrase !== "string" ||
            item.phrase.trim().length === 0 ||
            typeof item.weight !== "number" ||
            !Number.isFinite(item.weight)
          ) {
            return {
              valid: false,
              error: `Invalid entry in '${lang}.${category}'`,
            };
          }
        }
      }
    }

    return { valid: true };
  }

  /**
   * Merges keyword rules for the requested language codes (or all languages if omitted).
   */
  function mergeLanguageRules(config, langCodes) {
    const merged = { reject: [], save: [], navigate: [], penalty: [] };
    const available = config?.languages || {};
    const selected =
      Array.isArray(langCodes) && langCodes.length > 0
        ? langCodes.filter((code) => Boolean(available[code]))
        : Object.keys(available);

    const targets = selected.length > 0 ? selected : Object.keys(available);
    const seen = {
      reject: new Set(),
      save: new Set(),
      navigate: new Set(),
      penalty: new Set(),
    };

    for (const lang of targets) {
      const block = available[lang];
      if (!block) continue;
      for (const category of CATEGORIES) {
        for (const entry of block[category] || []) {
          const phrase = normalizeText(entry.phrase);
          if (!phrase || seen[category].has(phrase)) continue;
          seen[category].add(phrase);
          merged[category].push({ phrase, weight: entry.weight });
        }
      }
    }

    return merged;
  }

  let activeKeywords = mergeLanguageRules(DEFAULT_CONFIG);

  function setKeywordsConfig(config, langCodes) {
    const check = validateKeywordsConfig(config);
    if (!check.valid) return false;
    activeKeywords = mergeLanguageRules(config, langCodes);
    return true;
  }

  function resetKeywordsConfig(langCodes) {
    activeKeywords = mergeLanguageRules(DEFAULT_CONFIG, langCodes);
  }

  function normalizeText(text) {
    if (!text) return "";
    return String(text).toLowerCase().replace(/\s+/g, " ").trim();
  }

  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function matchesWholePhrase(normalized, phrase) {
    const pattern = new RegExp(
      `(?<![\\p{L}\\p{N}])${escapeRegex(phrase)}(?![\\p{L}\\p{N}])`,
      "u"
    );
    return pattern.test(normalized);
  }

  const PENALTY_EXCEPTIONS = {
    samtycker: ["samtycker inte"],
    consent: ["do not consent"],
    acceptera: [
      "acceptera nödvändiga",
      "acceptera endast nödvändiga",
      "fortsätt utan att acceptera",
    ],
    tillåt: ["tillåt nödvändiga", "tillåt endast nödvändiga"],
    godkänn: ["godkänn nödvändiga", "godkänn endast nödvändiga"],
  };

  function sumMatchingWeights(normalized, entries) {
    let score = 0;
    for (const entry of entries) {
      const exceptions = PENALTY_EXCEPTIONS[entry.phrase];
      if (
        exceptions &&
        exceptions.some((ex) => matchesWholePhrase(normalized, ex))
      ) {
        continue;
      }
      if (matchesWholePhrase(normalized, entry.phrase)) {
        score += entry.weight;
      }
    }
    return score;
  }

  /**
   * Scores a button/link label across reject, save, navigate, and penalty categories.
   * @param {string} rawText
   */
  function scoreButtonText(rawText) {
    const normalized = normalizeText(rawText);
    if (!normalized) {
      return {
        normalized: "",
        rejectScore: 0,
        saveScore: 0,
        navigateScore: 0,
        penaltyScore: 0,
        total: 0,
      };
    }

    const rejectScore = sumMatchingWeights(normalized, activeKeywords.reject);
    const saveScore = sumMatchingWeights(normalized, activeKeywords.save);
    const navigateScore = sumMatchingWeights(normalized, activeKeywords.navigate);
    const penaltyScore = sumMatchingWeights(normalized, activeKeywords.penalty);
    const total = rejectScore + saveScore + navigateScore + penaltyScore;

    return {
      normalized,
      rejectScore,
      saveScore,
      navigateScore,
      penaltyScore,
      total,
    };
  }

  /**
   * Picks the best candidate from `{ element, text }` items for a given mode:
   * - "reject": direct reject button (rejectScore > 0 and total > 0)
   * - "navigate": settings/manage button (navigateScore > 0 and total > 0)
   * - "save": save/confirm/reject button after toggling (rejectScore + saveScore > 0 and total > 0)
   */
  function pickBestCandidate(candidates, mode = "reject", minThreshold = 1) {
    let best = null;
    let bestScore = -Infinity;

    for (const candidate of candidates) {
      const result = scoreButtonText(candidate.text);
      if (result.total < minThreshold) continue;

      let relevant = false;
      if (mode === "reject") {
        relevant = result.rejectScore > 0;
      } else if (mode === "navigate") {
        relevant = result.navigateScore > 0 && result.rejectScore === 0;
      } else if (mode === "save") {
        relevant = result.saveScore > 0 || result.rejectScore > 0;
      }

      if (!relevant) continue;

      if (result.total > bestScore) {
        bestScore = result.total;
        best = { ...candidate, score: result };
      }
    }

    return best;
  }

  const api = {
    DEFAULT_CONFIG,
    get KEYWORDS() {
      return activeKeywords;
    },
    validateKeywordsConfig,
    mergeLanguageRules,
    setKeywordsConfig,
    resetKeywordsConfig,
    normalizeText,
    scoreButtonText,
    pickBestCandidate,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  root.AutoRejectKeywords = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
