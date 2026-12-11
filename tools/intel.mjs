#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const SUPPORTED_LAYER2_CMPS = [
  "didomi",
  "onetrust",
  "cookiebot",
  "usercentrics",
  "complianz",
  "klaro",
];

function getHeaders() {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "SmartConsent-Intel-Tool/1.0",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: getHeaders() });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} from ${url}`);
  }
  return res.json();
}

function runSyncCheck() {
  const keywordsPath = path.join(ROOT, "Src", "src", "keywords.json");
  const manifestPath = path.join(ROOT, "Src", "manifest.json");
  const gpcPath = path.join(ROOT, "Src", "rules", "gpc_headers.json");

  const keywordsJson = JSON.parse(fs.readFileSync(keywordsPath, "utf8"));
  JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  JSON.parse(fs.readFileSync(gpcPath, "utf8"));

  const keywordsMod = require(path.join(ROOT, "Src", "src", "keywords.js"));
  const validation = keywordsMod.validateKeywordsConfig(keywordsJson);
  if (!validation.valid) {
    console.error(`Schema error in keywords.json: ${validation.error}`);
    process.exit(1);
  }

  const jsonStr = JSON.stringify(keywordsJson);
  const defaultStr = JSON.stringify(keywordsMod.DEFAULT_CONFIG);
  if (jsonStr !== defaultStr) {
    console.error(
      "Mismatch between Src/src/keywords.json and DEFAULT_CONFIG in Src/src/keywords.js"
    );
    process.exit(1);
  }

  console.log("sync-check OK: keywords.json, keywords.js, manifest.json, and gpc_headers.json are valid and synced.");
}

async function runRulesIntel() {
  const sources = [
    {
      name: "DuckDuckGo Autoconsent",
      url: "https://api.github.com/repos/duckduckgo/autoconsent/contents/rules/autoconsent",
    },
    {
      name: "Consent-O-Matic",
      url: "https://api.github.com/repos/cavi-au/Consent-O-Matic/contents/rules",
    },
  ];

  const lines = [
    "# SmartConsent Intel Report",
    "",
    `Generated: ${new Date().toISOString()}`,
    "",
    "## Open-Source CMP Rulebases",
    "",
  ];

  for (const src of sources) {
    try {
      const entries = await fetchJson(src.url);
      const files = Array.isArray(entries)
        ? entries
            .filter((e) => e.type === "file" && e.name.endsWith(".json"))
            .map((e) => e.name.replace(/\.json$/i, ""))
        : [];
      const uncovered = files.filter(
        (name) =>
          !SUPPORTED_LAYER2_CMPS.some((cmp) =>
            name.toLowerCase().includes(cmp)
          )
      );

      lines.push(`### ${src.name}`);
      lines.push(`- Total rule files: **${files.length}**`);
      lines.push(
        `- Not yet in Layer 2 (${SUPPORTED_LAYER2_CMPS.join(", ")}): **${uncovered.length}**`
      );
      lines.push(
        `- Sample candidates: ${uncovered.slice(0, 25).map((n) => `\`${n}\``).join(", ")}`
      );
      lines.push("");
      console.log(`${src.name}: ${files.length} rules (${uncovered.length} not in Layer 2)`);
    } catch (err) {
      lines.push(`### ${src.name}`);
      lines.push(`- Error fetching rules: ${err.message}`);
      lines.push("");
      console.warn(`${src.name}: failed (${err.message})`);
    }
  }

  const reportPath = path.join(ROOT, "Docs", "INTEL_REPORT.md");
  fs.writeFileSync(reportPath, lines.join("\n"), "utf8");
  console.log(`Report written to ${reportPath}`);
}

async function runIssuesIntel(args) {
  const repoIdx = args.indexOf("--repo");
  const repo = repoIdx !== -1 ? args[repoIdx + 1] : "";
  if (!repo || !repo.includes("/")) {
    console.error("Usage: node tools/intel.mjs issues --repo <owner/repo> [--label <label>]");
    process.exit(1);
  }
  const labelIdx = args.indexOf("--label");
  const label = labelIdx !== -1 ? args[labelIdx + 1] : "";
  const query = new URLSearchParams({ state: "open", per_page: "30" });
  if (label) query.set("labels", label);

  const url = `https://api.github.com/repos/${repo}/issues?${query.toString()}`;
  const issues = await fetchJson(url);

  const lines = [
    "# GitHub Issue Feedback",
    "",
    `Repository: \`${repo}\` | Generated: ${new Date().toISOString()}`,
    "",
  ];

  const pureIssues = issues.filter((i) => !i.pull_request);
  if (pureIssues.length === 0) {
    lines.push("No open issues found.");
  } else {
    for (const issue of pureIssues) {
      lines.push(`- **#${issue.number}** [${issue.title}](${issue.html_url})`);
    }
  }

  const reportPath = path.join(ROOT, "Docs", "INTEL_REPORT.md");
  fs.writeFileSync(reportPath, lines.join("\n") + "\n", "utf8");
  console.log(`Fetched ${pureIssues.length} open issues to ${reportPath}`);
}

const [cmd, ...rest] = process.argv.slice(2);

if (cmd === "sync-check") {
  runSyncCheck();
} else if (cmd === "rules") {
  await runRulesIntel();
} else if (cmd === "issues") {
  await runIssuesIntel(rest);
} else {
  console.log("Usage:");
  console.log("  node tools/intel.mjs sync-check");
  console.log("  node tools/intel.mjs rules");
  console.log("  node tools/intel.mjs issues --repo <owner/repo> [--label <label>]");
  process.exit(cmd ? 1 : 0);
}
