"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function createMockElement(tagName, attrs = {}, text = "") {
  const listeners = new Map();
  const children = [];
  const el = {
    tagName: tagName.toUpperCase(),
    attributes: { ...attrs },
    textContent: text,
    innerText: text,
    disabled: Boolean(attrs.disabled),
    checked: Boolean(attrs.checked),
    children,
    shadowRoot: null,
    dataset: {},
    style: {},
    getAttribute(name) {
      return Object.prototype.hasOwnProperty.call(this.attributes, name)
        ? this.attributes[name]
        : null;
    },
    setAttribute(name, val) {
      this.attributes[name] = String(val);
    },
    getBoundingClientRect() {
      return { width: 200, height: 40 };
    },
    closest() {
      return null;
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    dispatchEvent(evt) {
      for (const fn of listeners.get(evt.type) || []) {
        fn(evt);
      }
      return true;
    },
    click() {
      this.clicked = (this.clicked || 0) + 1;
      if (this.attributes.role === "switch") {
        const next = this.attributes["aria-checked"] !== "true";
        this.attributes["aria-checked"] = String(next);
      }
      if (this.tagName === "INPUT") {
        this.checked = !this.checked;
      }
      this.dispatchEvent({ type: "click" });
    },
    querySelectorAll() {
      return [];
    },
    querySelector() {
      return null;
    },
  };
  return el;
}

function runUiEngineWithDom({ dialogs, nodesBySelector, messages }) {
  const ElementCtor = function () {};
  for (const d of dialogs) {
    Object.setPrototypeOf(d, ElementCtor.prototype);
  }

  let mutationCallback = null;
  const docListeners = new Map();
  const winListeners = new Map();

  const sandbox = {
    Element: ElementCtor,
    Event: class Event {
      constructor(type, opts = {}) {
        this.type = type;
        this.bubbles = Boolean(opts.bubbles);
      }
    },
    CustomEvent: class CustomEvent {
      constructor(type, opts = {}) {
        this.type = type;
        this.detail = opts.detail;
      }
    },
    MutationObserver: class MutationObserver {
      constructor(cb) {
        mutationCallback = cb;
      }
      observe() {}
      disconnect() {}
    },
    location: { hostname: "example.se" },
    setTimeout,
    clearTimeout,
    chrome: {
      runtime: {
        id: "test-ext",
        lastError: null,
        sendMessage(msg, cb) {
          messages.push(msg);
          if (msg.type === "CHECK_WHITELIST" && cb) {
            cb({ whitelisted: false });
          }
        },
      },
    },
    document: {
      readyState: "complete",
      documentElement: createMockElement("html"),
      body: createMockElement("body"),
      querySelectorAll(sel) {
        return nodesBySelector(sel) || [];
      },
      addEventListener(type, fn) {
        if (!docListeners.has(type)) docListeners.set(type, []);
        docListeners.get(type).push(fn);
      },
    },
    window: null,
    globalThis: null,
  };

  sandbox.window = {
    self: null,
    top: null,
    getComputedStyle() {
      return {
        display: "block",
        visibility: "visible",
        opacity: "1",
        overflow: "visible",
        position: "static",
        zIndex: "0",
      };
    },
    addEventListener(type, fn) {
      if (!winListeners.has(type)) winListeners.set(type, []);
      winListeners.get(type).push(fn);
    },
    dispatchEvent() {},
  };
  sandbox.window.self = sandbox.window;
  sandbox.window.top = sandbox.window;
  sandbox.globalThis = sandbox;

  const keywordsSrc = fs.readFileSync(
    path.join(__dirname, "../Src/src/keywords.js"),
    "utf8"
  );
  const uiSrc = fs.readFileSync(
    path.join(__dirname, "../Src/src/ui_engine.js"),
    "utf8"
  );

  vm.runInNewContext(keywordsSrc, sandbox);
  vm.runInNewContext(uiSrc, sandbox);

  return {
    triggerMutation: () => {
      if (mutationCallback) mutationCallback();
    },
    ElementCtor,
  };
}

describe("ui_engine state machine", () => {
  it("completes a two-step dialog: expands settings, disables active toggles, and saves", async () => {
    let step = 1;
    let dialogOpen = true;
    const messages = [];

    const manageBtn = createMockElement("button", {}, "Hantera alternativ");
    const acceptBtn = createMockElement("button", {}, "Samtycker");
    const necessaryToggle = createMockElement("input", {
      type: "checkbox",
      checked: true,
      disabled: true,
      "aria-disabled": "true",
    });
    const legitimateSwitch = createMockElement("button", {
      role: "switch",
      "aria-checked": "true",
    });
    const confirmBtn = createMockElement("button", {}, "Bekräfta val");

    manageBtn.addEventListener("click", () => {
      step = 2;
    });
    confirmBtn.addEventListener("click", () => {
      dialogOpen = false;
    });

    const dialog = createMockElement(
      "div",
      { role: "dialog", "aria-modal": "true" },
      "Hantera dina uppgifter och cookies samt Berättigat intresse"
    );

    dialog.querySelectorAll = (sel) => {
      if (sel.includes("button")) {
        return step === 1 ? [manageBtn, acceptBtn] : [confirmBtn];
      }
      if (sel.includes("aria-checked")) {
        return step === 2 ? [necessaryToggle, legitimateSwitch] : [];
      }
      return [];
    };

    const { triggerMutation, ElementCtor } = runUiEngineWithDom({
      dialogs: [dialog, manageBtn, acceptBtn, necessaryToggle, legitimateSwitch, confirmBtn],
      nodesBySelector: (sel) => {
        if (!dialogOpen) return [];
        if (sel.includes('[role="dialog"]')) return [dialog];
        return [];
      },
      messages,
    });

    // Step 1 clicked "Hantera alternativ"
    assert.equal(manageBtn.clicked, 1);
    assert.equal(acceptBtn.clicked, undefined);
    assert.equal(step, 2);

    // Ensure elements inside dialog also pass instanceof Element
    Object.setPrototypeOf(confirmBtn, ElementCtor.prototype);
    Object.setPrototypeOf(legitimateSwitch, ElementCtor.prototype);

    // Trigger Step 2 mutation and wait for 150ms debounce + 450ms close verification
    triggerMutation();
    await new Promise((r) => setTimeout(r, 700));

    assert.equal(necessaryToggle.checked, true);
    assert.equal(legitimateSwitch.getAttribute("aria-checked"), "false");
    assert.equal(confirmBtn.clicked, 1);
    assert.equal(dialogOpen, false);

    const report = messages.find((m) => m.type === "REPORT_REJECTION");
    assert.ok(report);
    assert.equal(report.togglesDisabled, 1);
  });

  it("ignores non-consent dialogs without cookie/privacy context", () => {
    const messages = [];
    const openBtn = createMockElement("button", {}, "Hantera");
    const nonConsentDialog = createMockElement(
      "div",
      { role: "dialog" },
      "Välj din profilbild och tema"
    );
    nonConsentDialog.querySelectorAll = () => [openBtn];

    runUiEngineWithDom({
      dialogs: [nonConsentDialog, openBtn],
      nodesBySelector: (sel) =>
        sel.includes('[role="dialog"]') ? [nonConsentDialog] : [],
      messages,
    });

    assert.equal(openBtn.clicked, undefined);
  });
});
