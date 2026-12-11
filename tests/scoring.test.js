"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  DEFAULT_CONFIG,
  validateKeywordsConfig,
  mergeLanguageRules,
  setKeywordsConfig,
  resetKeywordsConfig,
  normalizeText,
  scoreButtonText,
  pickBestCandidate,
} = require("../Src/src/keywords.js");
const keywordsJson = require("../Src/src/keywords.json");

describe("AutoRejectKeywords", () => {
  it("normalizes whitespace and casing", () => {
    assert.equal(normalizeText("  Neka   ALLA \n "), "neka alla");
  });

  it("scores direct reject phrases positively", () => {
    const res = scoreButtonText("Neka alla");
    assert.equal(res.rejectScore, 10);
    assert.equal(res.total, 10);
  });

  it("penalizes dark-pattern accept phrases heavily", () => {
    const res = scoreButtonText("Godkänn och stäng");
    assert.equal(res.penaltyScore, -50);
    assert.ok(res.total < 0);
  });

  it("picks 'Neka alla' over 'Hantera alternativ' and 'Samtycker' in reject mode", () => {
    const candidates = [
      { element: "accept", text: "Samtycker" },
      { element: "manage", text: "Hantera alternativ" },
      { element: "reject", text: "Neka alla" },
    ];
    const best = pickBestCandidate(candidates, "reject");
    assert.equal(best.element, "reject");
  });

  it("picks 'Hantera alternativ' in navigate mode when no direct reject exists", () => {
    const candidates = [
      { element: "accept", text: "Samtycker" },
      { element: "manage", text: "Hantera alternativ" },
    ];
    assert.equal(pickBestCandidate(candidates, "reject"), null);
    const nav = pickBestCandidate(candidates, "navigate");
    assert.equal(nav.element, "manage");
  });

  it("picks 'Bekräfta val' in save mode and ignores 'Acceptera alla'", () => {
    const candidates = [
      { element: "accept", text: "Acceptera alla" },
      { element: "save", text: "Bekräfta val" },
    ];
    const save = pickBestCandidate(candidates, "save");
    assert.equal(save.element, "save");
  });

  it("handles Didomi Swedish labels (Neka allt / Inställningar / Okej)", () => {
    const step1 = [
      { element: "manage", text: "Inställningar" },
      { element: "accept", text: "Okej" },
    ];
    assert.equal(pickBestCandidate(step1, "reject"), null);
    assert.equal(pickBestCandidate(step1, "navigate").element, "manage");

    const step2 = [
      { element: "reject", text: "Neka allt" },
      { element: "accept", text: "Godkänn allt" },
    ];
    assert.equal(pickBestCandidate(step2, "reject").element, "reject");
  });

  it("does not treat Schibsted pay-or-consent 'Avvisa personanpassad reklam' as a free reject", () => {
    const candidates = [
      { element: "manage", text: "Hantera cookies" },
      { element: "paywall", text: "Avvisa personanpassad reklam" },
      { element: "accept", text: "Godkänn alla" },
    ];
    assert.equal(pickBestCandidate(candidates, "reject"), null);
    assert.equal(pickBestCandidate(candidates, "navigate").element, "manage");
  });

  it("avoids false positives on substrings like 'Hanterare' and 'Personanpassad'", () => {
    assert.equal(scoreButtonText("Hanterare för Företagsprofil").total, 0);
    assert.equal(scoreButtonText("Personanpassad reklam och innehåll").total, 0);
  });

  it("penalizes Swedish present-tense accept verbs like 'Jag godkänner'", () => {
    const res = scoreButtonText("Jag godkänner");
    assert.equal(res.penaltyScore, -50);
    assert.ok(res.total < 0);
  });

  it("picks 'Samtycker inte' over 'Jag samtycker' and 'Hantera alternativ'", () => {
    const candidates = [
      { element: "accept", text: "Jag samtycker" },
      { element: "reject", text: "Samtycker inte" },
      { element: "manage", text: "Hantera alternativ" },
    ];
    assert.equal(scoreButtonText("Samtycker inte").total, 10);
    assert.equal(scoreButtonText("Jag samtycker").total, -50);
    assert.equal(pickBestCandidate(candidates, "reject").element, "reject");
  });

  it("validates keywords.json and matches DEFAULT_CONFIG", () => {
    assert.deepEqual(validateKeywordsConfig(keywordsJson), { valid: true });
    assert.deepEqual(keywordsJson, DEFAULT_CONFIG);
  });

  it("rejects malformed keywords config and supports multi-language overrides", () => {
    assert.equal(validateKeywordsConfig(null).valid, false);
    assert.equal(validateKeywordsConfig({ version: 1, languages: {} }).valid, false);
    assert.equal(setKeywordsConfig({ invalid: true }), false);

    const multiConfig = {
      version: 2,
      languages: {
        ...keywordsJson.languages,
        de: {
          reject: [{ phrase: "alle ablehnen", weight: 10 }],
          save: [{ phrase: "einstellungen speichern", weight: 10 }],
          navigate: [{ phrase: "einstellungen", weight: 5 }],
          penalty: [{ phrase: "alle akzeptieren", weight: -50 }],
        },
      },
    };
    assert.equal(setKeywordsConfig(multiConfig), true);
    assert.equal(scoreButtonText("Alle ablehnen").total, 10);
    assert.equal(scoreButtonText("Alle akzeptieren").total, -50);
    assert.equal(mergeLanguageRules(multiConfig, ["de"]).reject.length, 1);

    resetKeywordsConfig();
  });

  it("handles SVT, Apotea, Webhallen, IKEA, and Elgiganten essential-only & save labels", () => {
    assert.equal(scoreButtonText("TILLÅT NÖDVÄNDIGA").total, 10);
    assert.equal(scoreButtonText("Tillåt endast nödvändiga").total, 20);
    assert.equal(scoreButtonText("Acceptera nödvändiga").total, 10);
    assert.equal(scoreButtonText("SPARA MINA VAL").total, 10);
    assert.equal(scoreButtonText("Spara valda").total, 10);

    const svtCandidates = [
      { element: "reject", text: "TILLÅT NÖDVÄNDIGA" },
      { element: "manage", text: "ANPASSA" },
      { element: "accept", text: "TILLÅT ALLA" },
    ];
    assert.equal(pickBestCandidate(svtCandidates, "reject").element, "reject");
  });

  it("handles international labels like Spiegel ('Preferences', 'Apply settings', 'Consent and continue')", () => {
    assert.equal(scoreButtonText("Preferences").navigateScore, 5);
    assert.equal(scoreButtonText("Apply settings").saveScore, 10);
    assert.ok(scoreButtonText("Consent and continue").total < 0);
    assert.equal(scoreButtonText("Do not consent").total, 10);
  });

  it("handles common CookieYes/Complianz/Klaro EN & SV patterns", () => {
    assert.equal(scoreButtonText("Continue without accepting").rejectScore, 10);
    assert.equal(scoreButtonText("Reject non-essential").rejectScore, 10);
    assert.equal(scoreButtonText("Confirm my choices").saveScore, 10);
    assert.equal(scoreButtonText("Fortsätt utan att acceptera").total, 10);
    assert.equal(scoreButtonText("Customise").navigateScore, 5);
  });
});
