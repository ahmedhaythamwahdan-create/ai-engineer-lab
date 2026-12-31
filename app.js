/* Prompt Coach: rule-based prompt rewriter with per-model price estimates.
 * Runs entirely in the browser. Optional AI rewrite with the visitor's own key.
 */

const STORAGE_KEY = "prompt_coach_state_v14";
const LEGACY_KEY = "prompt_coach_state_v13";

const PLATFORMS = {
  claude_code: {
    label: "Claude Code",
    defaultModelKey: "complex",
    models: {
      simple:  { name: "Claude Haiku 5.5",  tag: "fast & lowest cost", badge: "⚡ Instant", inPrice: 0.1,  outPrice: 0.5 },
      medium:  { name: "Claude Sonnet 5.6", tag: "best coding balance", badge: "⚖ Balanced", inPrice: 2,  outPrice: 10 },
      complex: { name: "Claude Opus 5.6",   tag: "deep agentic coding", badge: "🧠 Frontier", inPrice: 4, outPrice: 20 }
    }
  },
  antigravity: {
    label: "Google Antigravity",
    defaultModelKey: "complex",
    models: {
      simple:  { name: "Gemini 3.5 Flash-Lite", tag: "ultra-fast & cheapest", badge: "⚡ Instant", inPrice: 0.3, outPrice: 2.5 },
      medium:  { name: "Gemini 4 Hydrogen",     tag: "balanced workhorse",    badge: "⚖ Balanced", inPrice: 1.5, outPrice: 7.5 },
      complex: { name: "Gemini 4 Carbon",       tag: "frontier coding",       badge: "🧠 Frontier", inPrice: 4,  outPrice: 20 }
    }
  },
  codex: {
    label: "OpenAI Codex",
    defaultModelKey: "complex",
    models: {
      simple:  { name: "GPT-6 Luna",    tag: "fast & low cost",         badge: "⚡ Instant", inPrice: 0.1,  outPrice: 0.5 },
      medium:  { name: "GPT-6.2 Sol",   tag: "best coding balance",     badge: "⚖ Balanced", inPrice: 2,  outPrice: 10 },
      complex: { name: "GPT-6.3 Astra", tag: "frontier agentic coding", badge: "🧠 Frontier", inPrice: 8, outPrice: 40 }
    }
  },
  claude: {
    label: "Claude",
    defaultModelKey: "medium",
    models: {
      simple:  { name: "Claude Haiku 5.5",  tag: "quick & cheap",  badge: "⚡ Instant", inPrice: 0.1,  outPrice: 0.5 },
      medium:  { name: "Claude Sonnet 5.6", tag: "best default",   badge: "⚖ Balanced", inPrice: 2,  outPrice: 10 },
      complex: { name: "Claude Opus 5.6",   tag: "deep reasoning", badge: "🧠 Frontier", inPrice: 4, outPrice: 20 }
    }
  },
  gemini: {
    label: "Gemini",
    defaultModelKey: "medium",
    models: {
      simple:  { name: "Gemini 3.5 Flash-Lite", tag: "ultra-fast",       badge: "⚡ Instant", inPrice: 0.3, outPrice: 2.5 },
      medium:  { name: "Gemini 4 Hydrogen",     tag: "balanced default", badge: "⚖ Balanced", inPrice: 1.5, outPrice: 7.5 },
      complex: { name: "Gemini 4 Carbon",       tag: "deep reasoning",   badge: "🧠 Frontier", inPrice: 4,  outPrice: 20 }
    }
  },
  chatgpt: {
    label: "ChatGPT",
    defaultModelKey: "medium",
    models: {
      simple:  { name: "GPT-6 Luna",    tag: "fast & low cost",   badge: "⚡ Instant", inPrice: 0.1,  outPrice: 0.5 },
      medium:  { name: "GPT-6.2 Sol",   tag: "best everyday",     badge: "⚖ Balanced", inPrice: 2,  outPrice: 10 },
      complex: { name: "GPT-6.3 Astra", tag: "complex reasoning", badge: "🧠 Frontier", inPrice: 8, outPrice: 40 }
    }
  }
};

const DOMAINS = [
  { name: "database", kws: ["sql","postgres","supabase","mysql","sqlite","database","db","schema","migration","index","prisma","drizzle"], skills: ["Postgres / Supabase best practices"], conn: { claude_code: "Supabase MCP", antigravity: "Supabase Plugin", codex: "Local SQL CLI", claude: "Supabase connector", gemini: "Attach schema.sql", chatgpt: "Upload schema.sql" } },
  { name: "frontend", kws: ["ui","frontend","react","next","html","css","tailwind","dashboard","web app","website","page","navbar","button","vite"], skills: ["Accessibility & Web Perf"], conn: { claude_code: "Playwright MCP", antigravity: "Browser Subagent", codex: "Playwright CLI", claude: "Artifacts", gemini: "Canvas", chatgpt: "Canvas" } },
  { name: "cloudflare", kws: ["cloudflare","worker","wrangler","r2","d1","kv","durable object","pages"], skills: ["Cloudflare Workers best practices"], conn: { claude_code: "Cloudflare MCP", antigravity: "Cloudflare Plugin", codex: "wrangler CLI", claude: "Workers docs URL", gemini: "Workers docs URL", chatgpt: "Docs upload" } },
  { name: "github", kws: ["github","git","pr","ci","cd","action","deploy","repo","commit"], skills: ["CI gating & PR review"], conn: { claude_code: "GitHub MCP", antigravity: "GitHub Plugin", codex: "gh CLI", claude: "GitHub connector", gemini: "GitHub import", chatgpt: "GitHub connector" } },
  { name: "ai", kws: ["ai","llm","rag","prompt","agent","chatbot","eval","embedding","openai","gemini","claude","langchain"], skills: ["Prompt evals & Pydantic schemas"], conn: { claude_code: "Context7 MCP", antigravity: "Gemini API Plugin", codex: "Eval harness CLI", claude: "Upload dataset JSON", gemini: "Gemini API docs", chatgpt: "Upload dataset JSON" } },
  { name: "backend", kws: ["api","fastapi","backend","endpoint","rest","webhook","auth","jwt","python","node","express","pytest"], skills: ["pytest & security audit"], conn: { claude_code: "Context7 MCP", antigravity: "Context7 Plugin", codex: "pytest runner", claude: "Upload OpenAPI spec", gemini: "Attach API spec", chatgpt: "Code Interpreter" } }
];

// List prices checked on this date. Claude and OpenAI from their pricing pages, Gemini from a third-party summary.
const PRICES_AS_OF = "31 December 2026";
const ASSUMED_REPLY_TOKENS = 800;

const FILLER_REGEX = /\b(please|can you|could you|i want you to|i would like you to|kind of|sort of|really|very|super|amazing|awesome|best possible|maybe|just|basically)\b/gi;

function defaultState() {
  return {
    selectedPlatform: "claude_code",
    mode: "optimize",
    memoryDomains: [],
    memoryFiles: [],
    lastTask: "",
    recentPrompts: [],
    promptCount: 0,
    byokProvider: "local",
    byokKey: ""
  };
}

let state = loadState();
let isThinking = false;
let replyStore = [];
let toastTimer = null;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_KEY);
    if (!raw) return defaultState();
    return { ...defaultState(), ...JSON.parse(raw) };
  } catch {
    return defaultState();
  }
}

function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
  renderChrome();
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, m => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[m]));
}

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2000);
}

function copyRawText(text, toastMsg) {
  navigator.clipboard?.writeText(text).then(
    () => showToast(toastMsg),
    () => showToast("Select text to copy")
  );
}

function toggleSidebar() {
  document.getElementById("sidebar").classList.toggle("open");
}

// URL-safe base64 share links (?p=...)
function encodeSharePayload(obj) {
  const json = JSON.stringify(obj);
  const b64 = btoa(unescape(encodeURIComponent(json)));
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeSharePayload(token) {
  try {
    let b64 = token.replace(/-/g, "+").replace(/_/g, "/");
    while (b64.length % 4) b64 += "=";
    const json = decodeURIComponent(escape(atob(b64)));
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function buildAppBaseUrl() {
  return window.location.origin + window.location.pathname;
}

// Mode Switcher (Optimize vs Rescue Loop)
function setMode(mode) {
  state.mode = mode === "rescue" ? "rescue" : "optimize";
  document.querySelectorAll(".mode-btn").forEach(b => b.classList.toggle("active", b.dataset.mode === state.mode));
  const isRescue = state.mode === "rescue";
  document.getElementById("composerBox").classList.toggle("rescue-mode", isRescue);
  document.getElementById("mainPane").classList.toggle("rescue-theme", isRescue);
  const badge = document.getElementById("modeHeaderBadge");
  badge.textContent = isRescue ? "🛟 Loop Rescue Mode" : "Optimize Mode";
  badge.style.color = isRescue ? "var(--amber)" : "var(--muted)";
  badge.style.borderColor = isRescue ? "var(--amber-border)" : "var(--border)";
  document.getElementById("promptInput").placeholder = isRescue
    ? "Paste the stuck prompt, failing error loop, or messy session summary to generate a /clear reset…"
    : "Type your prompt… e.g. build a SaaS dashboard with Supabase auth";
}

// Modals
function openModal(id) {
  if (id === "memoryModal") renderMemoryModal();
  if (id === "companionModal") populateCompanionModal();
  if (id === "byokModal") {
    document.getElementById("byokProvider").value = state.byokProvider;
    document.getElementById("byokKey").value = state.byokKey;
  }
  document.getElementById(id).classList.add("open");
}
function closeModal(id) { document.getElementById(id).classList.remove("open"); }
function backdropClose(e, id) { if (e.target.id === id) closeModal(id); }

// Quick-Launch Companion Hub (Bookmarklet + VS Code Task + CLI Alias)
function getBookmarkletHref() {
  const base = buildAppBaseUrl();
  const code = `(function(){var s=String(window.getSelection?window.getSelection():"").trim();if(!s){s=prompt("Prompt to optimize:")||"";}if(!s)return;var p=btoa(unescape(encodeURIComponent(JSON.stringify({p:"${state.selectedPlatform}",m:"optimize",q:s})))).replace(/\\+/g,"-").replace(/\\//g,"_").replace(/=+$/,"");window.open("${base}?p="+p,"_blank");})();`;
  return "javascript:" + code;
}

function populateCompanionModal() {
  const bm = getBookmarkletHref();
  document.getElementById("bookmarkletLink").setAttribute("href", bm);
  const base = buildAppBaseUrl();
  const vscodeTask = JSON.stringify({
    label: "Prompt Coach: Optimize Selection",
    type: "shell",
    command: `python3 -c 'import json,base64,webbrowser,sys; t=sys.argv[1]; p=base64.urlsafe_b64encode(json.dumps({"p":"${state.selectedPlatform}","m":"optimize","q":t}).encode()).decode().rstrip("="); webbrowser.open("${base}?p="+p)' "\${selectedText}"`
  });
  document.getElementById("vscodeSnippetInput").value = vscodeTask;

  const cliAlias = `pcoach() { python3 -c 'import json,base64,webbrowser,sys; p=base64.urlsafe_b64encode(json.dumps({"p":"${state.selectedPlatform}","m":"optimize","q":" ".join(sys.argv[1:])}).encode()).decode().rstrip("="); webbrowser.open("${base}?p="+p)' "$@"; }`;
  document.getElementById("cliAliasInput").value = cliAlias;
}

function copyBookmarklet() { copyRawText(getBookmarkletHref(), "Bookmarklet URL copied"); }
function copyVsCodeTask() { copyRawText(document.getElementById("vscodeSnippetInput").value, "VS Code task JSON copied"); }
function copyCliAlias() { copyRawText(document.getElementById("cliAliasInput").value, "Shell alias copied"); }

// Dropdown
function toggleDropdown(e) {
  e.stopPropagation();
  const dd = document.getElementById("platformDropdown");
  const open = dd.classList.toggle("open");
  document.getElementById("dropdownTrigger").setAttribute("aria-expanded", String(open));
}

function choosePlatform(key) {
  state.selectedPlatform = key;
  saveState();
  document.getElementById("dropdownLabel").textContent = PLATFORMS[key].label;
  document.querySelectorAll(".dropdown-option").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.value === key);
  });
  document.getElementById("platformDropdown").classList.remove("open");
  document.getElementById("dropdownTrigger").setAttribute("aria-expanded", "false");
}

document.addEventListener("click", e => {
  const dd = document.getElementById("platformDropdown");
  if (dd && !dd.contains(e.target)) {
    dd.classList.remove("open");
    document.getElementById("dropdownTrigger").setAttribute("aria-expanded", "false");
  }
});
document.addEventListener("keydown", e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    newChat();
    return;
  }
  if (e.key === "Escape") {
    document.getElementById("platformDropdown")?.classList.remove("open");
    document.querySelectorAll(".modal-backdrop.open").forEach(m => m.classList.remove("open"));
  }
});

// UI Chrome
function renderChrome() {
  document.getElementById("promptCount").textContent = state.promptCount;
  const memCount = state.memoryDomains.length + (state.memoryFiles.length ? 1 : 0);
  const memBtn = document.getElementById("memoryBtn");
  memBtn.textContent = `Memory: ${memCount}`;
  memBtn.classList.toggle("active", memCount > 0);

  const aiBtn = document.getElementById("aiModeBtn");
  const isByok = state.byokProvider !== "local" && state.byokKey.trim();
  aiBtn.textContent = isByok ? `AI: ${state.byokProvider === "gemini" ? "Gemini" : "OpenAI"}` : "Instant Mode";
  aiBtn.classList.toggle("active", !!isByok);

  document.getElementById("dropdownLabel").textContent = PLATFORMS[state.selectedPlatform]?.label || "Claude Code";
  document.querySelectorAll(".dropdown-option").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.value === state.selectedPlatform);
  });

  document.getElementById("recentList").innerHTML = state.recentPrompts.map((r, i) =>
    `<button class="nav-item" onclick="rerunRecent(${i})" title="${esc(r.full)}"><span>${esc(r.label)}</span></button>`
  ).join("");
}

function renderMemoryModal() {
  const domEl = document.getElementById("memoryDomains");
  const chips = [...state.memoryDomains.map(d => `<span class="pill accent">${esc(d)}</span>`)];
  if (state.memoryFiles.length) chips.push(`<span class="pill">${state.memoryFiles.length} file(s) noted</span>`);
  domEl.innerHTML = chips.length ? chips.join("") : `<span style="font-size:0.78rem;color:var(--dim);">No stack remembered yet — send a prompt or add Repo Context.</span>`;
  document.getElementById("memoryLastTask").textContent = state.lastTask || "None yet";
}

function clearAllMemory() {
  state = { ...defaultState(), selectedPlatform: state.selectedPlatform };
  saveState();
  closeModal("memoryModal");
  showToast("Memory cleared");
}

function saveByok() {
  state.byokProvider = document.getElementById("byokProvider").value;
  state.byokKey = document.getElementById("byokKey").value.trim();
  saveState();
  closeModal("byokModal");
  showToast(state.byokProvider !== "local" && state.byokKey ? "BYOK AI rewrite enabled" : "Using Instant Mode (Free)");
}
function clearByok() {
  state.byokProvider = "local";
  state.byokKey = "";
  saveState();
  closeModal("byokModal");
  showToast("Reset to Instant Mode (Free)");
}

// Repo Context
function extractDomains(text) {
  const low = text.toLowerCase();
  return DOMAINS.filter(d => d.kws.some(kw => new RegExp(`\\b${kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(low)));
}

function extractFiles(text) {
  return [...new Set(text.match(/[\w./-]+\.(py|js|ts|tsx|jsx|html|css|sql|json|md|toml|yml|yaml)\b/g) || [])].slice(0, 8);
}

function saveRepoContext() {
  const raw = document.getElementById("repoInput").value.trim();
  if (!raw) { showToast("Paste a file list or manifest first"); return; }
  const foundDomains = extractDomains(raw).map(d => d.name);
  const foundFiles = extractFiles(raw);
  state.memoryDomains = [...new Set([...state.memoryDomains, ...foundDomains])].slice(0, 8);
  state.memoryFiles = [...new Set([...state.memoryFiles, ...foundFiles])].slice(0, 10);
  saveState();
  closeModal("repoModal");
  showToast(`Saved ${foundDomains.length || 0} domain(s) & ${foundFiles.length} file(s) to memory`);
}

function copyGeneratedConfig() {
  const raw = document.getElementById("repoInput").value.trim();
  const domains = [...new Set([...state.memoryDomains, ...extractDomains(raw).map(d => d.name)])];
  const files = [...new Set([...state.memoryFiles, ...extractFiles(raw)])];
  const platformKey = state.selectedPlatform;
  const filename = platformKey === "claude_code" ? "CLAUDE.md" : platformKey === "codex" ? "AGENTS.md" : "HANDOFF.md";
  const matchedObjs = DOMAINS.filter(d => domains.includes(d.name));
  const skills = [...new Set(matchedObjs.flatMap(d => d.skills))];
  const conns = [...new Set(matchedObjs.map(d => d.conn[platformKey]))];
  const md = [
    `# Project Guidelines (${PLATFORMS[platformKey].label})`,
    "",
    `## Detected Stack`,
    `- Domains: ${domains.join(", ") || "general software"}`,
    files.length ? `- Key files: ${files.join(", ")}` : "",
    "",
    `## Credit-Saving Rules`,
    `- Read only files directly relevant to the task.`,
    `- Make minimal diffs; reuse existing patterns and dependencies.`,
    `- Run the single narrowest test command once after editing.`,
    `- Summarize in short bullets: files changed, test result, next step.`,
    "",
    skills.length ? `## Recommended Skills\n${skills.map(s => `- ${s}`).join("\n")}` : "",
    conns.length ? `\n## Recommended Connectors\n${conns.map(c => `- ${c}`).join("\n")}` : ""
  ].filter(Boolean).join("\n");

  copyRawText(md, `Copied ${filename}`);
}

// Optimizer, Diff X-Ray, Loop Rescue, Slash Exporter
function estTokens(text) {
  return Math.max(1, Math.ceil(text.length / 4));
}

function cleanGoalText(raw) {
  return raw
    .replace(FILLER_REGEX, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\ban\s+([bcdfghjklmnpqrstvwxyz])/gi, "a $1")
    .trim()
    .replace(/^[,.\s]+/, "")
    .replace(/\.$/, "") || raw.trim();
}

function buildXRayDiff(raw, mode) {
  let strippedCount = 0;
  const highlightedHtml = esc(raw).replace(FILLER_REGEX, m => { strippedCount++; return `<span class="diff-del">${m}</span>`; });

  const checks = [
    ["Names a file", /[\w/-]+\.(py|js|ts|tsx|jsx|html|css|sql|json|md|yml)\b/.test(raw)],
    ["Says how to check the result", /\b(test|pytest|verify|check|lint)\b/i.test(raw)],
    ["Sets a limit", /\b(only|minimal|without|avoid|don't|do not|no extra)\b/i.test(raw)]
  ];
  const addedGuards = mode === "rescue"
    ? ["+ context reset", "+ frozen file list", "+ root cause before edit", "+ one repro check", "+ stop after one failure"]
    : ["+ scope limit", "+ minimal-change rule", "+ one test run", "+ short reply format"];

  return { highlightedHtml, strippedCount, checks, addedGuards };
}

function diagnoseLoopTraps(raw) {
  const low = raw.toLowerCase();
  const traps = [];
  if (!/[\w/-]+\.(py|js|ts|tsx|jsx|html|css|sql|json|md|yml)\b/.test(raw)) traps.push("Unbounded File Scope");
  if (/\b(\d+\s*times|again|still|loop|stuck|keeps|repeatedly|tried)\b/.test(low)) traps.push("Context Window Rot");
  if (/\b(unrelated|other files|broke|regression|everywhere)\b/.test(low)) traps.push("Collateral Diff Drift");
  if (!/\b(pytest|npm test|vitest|jest|curl|repro|command)\b/.test(low)) traps.push("Missing Repro Command");
  traps.push("No Hard-Stop Gate");
  return [...new Set(traps)].slice(0, 4);
}

function buildRescuePrompt(raw, platformKey, domainNames) {
  const coreIssue = cleanGoalText(raw);
  const files = state.memoryFiles.length ? state.memoryFiles.slice(0, 4).join(", ") : "<list exact 1-2 files>";
  const resetCmd = platformKey === "claude_code" ? "Run `/clear` first, then paste:" : "Start a fresh session/chat, then paste:";

  return [
    `# ${resetCmd}`,
    "",
    `## Clean-Slate Recovery Brief`,
    `- Stuck issue: ${coreIssue}.`,
    `- Stack scope: ${domainNames.join(", ")}.`,
    `- Allowed files to edit: ${files} (DO NOT touch any other files).`,
    "",
    `## Mandatory Recovery Protocol`,
    `1. Read ONLY the allowed file(s) and state the exact root cause in <=3 lines before editing.`,
    `2. Apply the smallest possible fix (no refactoring, no dependency changes).`,
    `3. Run one targeted verification check and paste the exact output.`,
    `4. HARD STOP: If the check fails once after your edit, stop immediately and report the exact error instead of guessing in a loop.`
  ].join("\n");
}

function buildSlashOrSkillExport(goalText, optimized, platformKey, domainNames) {
  const slug = (goalText.toLowerCase().match(/[a-z0-9]+/g) || ["task"]).slice(0, 3).join("-") || "custom-task";
  if (platformKey === "claude_code") {
    return {
      filepath: `.claude/commands/${slug}.md`,
      filename: `${slug}.md`,
      content: [
        `---`,
        `description: Scoped ${domainNames.join("/")} task (${slug})`,
        `---`,
        ``,
        `## Task`,
        `$ARGUMENTS`,
        `Fallback context: ${goalText}.`,
        ``,
        `## Credit-Saving Guardrails`,
        `- Inspect only files directly tied to $ARGUMENTS.`,
        `- Apply minimal diffs; do not refactor unrelated code.`,
        `- Run one targeted test/check and report concise bullets.`
      ].join("\n")
    };
  }
  if (platformKey === "antigravity") {
    return {
      filepath: `.agent/skills/${slug}/SKILL.md`,
      filename: `SKILL.md`,
      content: [
        `---`,
        `name: ${slug}`,
        `description: Reusable ${domainNames.join(", ")} workflow generated by Prompt Coach.`,
        `---`,
        ``,
        `# ${slug} Workflow`,
        `1. Check \`HANDOFF.md\` and batch independent file reads in parallel.`,
        `2. Execute strictly within scope: ${goalText}.`,
        `3. Run targeted verification once and log a <=5-line summary.`
      ].join("\n")
    };
  }
  if (platformKey === "codex") {
    return {
      filepath: `AGENTS.md`,
      filename: `AGENTS.md`,
      content: [
        `# AGENTS.md — ${slug}`,
        ``,
        `- Scope: ${domainNames.join(", ")}`,
        `- Default task pattern: ${goalText}`,
        `- Invariants: minimal diff, zero lockfile churn, run targeted test once.`
      ].join("\n")
    };
  }
  return {
    filepath: `system-prompt-${slug}.md`,
    filename: `system-prompt-${slug}.md`,
    content: optimized
  };
}

function isFollowUpPrompt(raw) {
  const low = raw.toLowerCase().trim();
  const words = low.split(/\s+/).length;
  return words <= 14 && /^(now|also|then|next|and|add|write tests for|refactor|fix|update|optimize)\b/.test(low) && /\b(it|that|this|them|same|above)\b/.test(low);
}

function scoreComplexity(raw, domainCount, mode) {
  if (mode === "rescue") return { score: 62, tier: "medium" };
  const low = raw.toLowerCase();
  const words = raw.split(/\s+/).length;
  let score = 20;

  if (/\b(typo|rename|label|text|copy|color|margin|padding|comment|format|explain|summarize|readme|one[- ]line|small|quick|tiny)\b/.test(low)) score -= 18;
  if (/\b(add|create|write|update|fix|optimize|endpoint|query|index|test|pytest|unit test|component|bug|function|script)\b/.test(low)) score += 16;
  if (/\b(architect|multi-tenant|distributed|migration|security audit|full[- ]stack|billing|payments|saas|platform|from scratch|rewrite|redesign|entire)\b/.test(low)) score += 38;
  if (/\b(auth|oauth|rbac|ci\/cd|docker|kubernetes|pipeline)\b/.test(low)) score += 14;
  if (/\b(cheap|fast|lowest cost|haiku|flash|luna)\b/.test(low)) score -= 22;
  if (/\b(deep|opus|carbon|astra|hardest|complex)\b/.test(low)) score += 25;

  score += Math.max(0, (domainCount - 1) * 14);
  if (words > 30) score += 12;
  else if (words > 18) score += 6;

  score = Math.max(0, Math.min(100, score));
  const tier = score <= 32 ? "simple" : score <= 64 ? "medium" : "complex";
  return { score, tier };
}

// Price of one request: this prompt plus an assumed reply. Real agent sessions read files and cost more.
function estimateCosts(optimized, platform) {
  const inTok = estTokens(optimized);
  const outTok = ASSUMED_REPLY_TOKENS;
  const allTiers = ["simple", "medium", "complex"].map(tierKey => {
    const m = platform.models[tierKey];
    return { tierKey, ...m, cost: (inTok * m.inPrice + outTok * m.outPrice) / 1e6 };
  });
  return { inTok, outTok, allTiers };
}

function fmtUsd(v) {
  if (v >= 0.01) return `$${v.toFixed(3)}`;
  if (v >= 0.001) return `$${v.toFixed(4)}`;
  return `$${v.toFixed(5)}`;
}

function buildOptimized(raw, platformKey, domainNames, contextNote) {
  const goal = cleanGoalText(raw);
  const domains = domainNames.join(", ");
  const ctxLine = contextNote ? `\n- Active context: ${contextNote}` : "";
  const fileLine = state.memoryFiles.length ? `\n- Known files: ${state.memoryFiles.slice(0, 4).join(", ")}` : "";

  if (platformKey === "claude_code") {
    return `## Goal\n${goal}.\n\n## Rules (Save Credits)\n- Scope: ${domains}. Read only directly relevant files.${ctxLine}${fileLine}\n- Reuse existing patterns; minimal diff, no extra refactors.\n- Run the single most relevant test/check once after editing.\n- Reply in concise bullets: files changed, test result, next step.`;
  }
  if (platformKey === "antigravity") {
    return `## Objective\n${goal}.\n\n## Rules (Save Credits)\n- Scope: ${domains}. Batch independent file reads/edits in parallel.${ctxLine}${fileLine}\n- Keep changes strictly scoped; no unrelated rewrites.\n- Verify with targeted tests/checks once and summarize in <6 lines.`;
  }
  if (platformKey === "codex") {
    return `Task: ${goal}.\nScope: ${domains}.${ctxLine}${fileLine}\n\nConstraints:\n- Minimal diff only; follow existing style.\n- Do not touch unrelated files or add unnecessary packages.\n- Run targeted tests once and report only the result.`;
  }
  return `Role: Senior engineer (${domains}).\nTask: ${goal}.${ctxLine}\n\nRules:\n- Be concise; skip intro fluff.\n- Output: (1) brief approach, (2) ready-to-use solution, (3) quick test checklist.`;
}

async function maybeByokRewrite(raw, platformLabel, domainNames, contextNote, mode) {
  if (state.byokProvider === "local" || !state.byokKey.trim()) return null;
  const sys = mode === "rescue"
    ? `Create a concise clean-slate /clear recovery handoff prompt for ${platformLabel} to break an agent retry loop (domains: ${domainNames.join(", ")}). Return ONLY the prompt.`
    : `Rewrite the user prompt into a concise, credit-saving prompt for ${platformLabel} (domains: ${domainNames.join(", ")}${contextNote ? "; context: " + contextNote : ""}). Return ONLY the rewritten prompt text, no intro.`;
  try {
    if (state.byokProvider === "gemini") {
      const url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";
      const r = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": state.byokKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: sys }] },
          contents: [{ parts: [{ text: raw }] }],
          generationConfig: { temperature: 0.2 }
        })
      });
      if (!r.ok) return null;
      const d = await r.json();
      return d.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
    }
    if (state.byokProvider === "openai") {
      const r = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${state.byokKey}` },
        body: JSON.stringify({
          model: "gpt-6-luna",
          messages: [{ role: "system", content: sys }, { role: "user", content: raw }]
        })
      });
      if (!r.ok) return null;
      const d = await r.json();
      return d.choices?.[0]?.message?.content?.trim() || null;
    }
  } catch {
    return null;
  }
  return null;
}

// Clean Welcome Screen (No pre-filled test data)
function renderWelcome() {
  document.getElementById("threadInner").innerHTML = `
    <div class="welcome">
      <div class="welcome-head" style="margin-bottom:0;">
        <div class="welcome-pill">✦ Interactive Prompt Studio · 6 AI Platforms</div>
        <h1>Turn a rough request into a clear prompt.</h1>
        <p>Free, no sign-up. Type what you want below, or switch to <strong>🛟 Rescue Loop</strong> when a coding agent keeps failing. You get a tighter prompt, a model suggestion with its price, and a reusable command file.</p>
      </div>
    </div>`;
}

function newChat() {
  replyStore = [];
  if (window.history.replaceState) {
    window.history.replaceState(null, "", buildAppBaseUrl());
  }
  renderWelcome();
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("promptInput").focus();
}

// Interactive Card Workbench Controls
function switchCardPane(idx, paneName, btnEl) {
  const card = document.getElementById(`reply-card-${idx}`);
  if (!card) return;
  card.querySelectorAll(".card-tab").forEach(b => b.classList.toggle("active", b === btnEl));
  card.querySelectorAll(".card-pane").forEach(p => p.classList.toggle("active", p.dataset.pane === paneName));
}

function selectSimulatedTier(idx, tierKey) {
  const item = replyStore[idx];
  if (!item) return;
  const chosen = item.cost.allTiers.find(t => t.tierKey === tierKey);
  if (!chosen) return;
  document.getElementById(`model-pill-${idx}`).textContent = `${chosen.name} · ${chosen.tag}`;
  document.getElementById(`cost-pill-${idx}`).textContent = `About ${fmtUsd(chosen.cost)} per run`;
  const card = document.getElementById(`reply-card-${idx}`);
  card?.querySelectorAll(".tier-row").forEach(r => r.classList.toggle("selected", r.dataset.tier === tierKey));
  showToast(`Switched estimate to ${chosen.name}`);
}

function copyPrompt(idx) {
  const item = replyStore[idx];
  if (item) copyRawText(item.optimized, "Prompt copied");
}

function sharePromptLink(idx) {
  const item = replyStore[idx];
  if (!item) return;
  const token = encodeSharePayload({ p: item.platformKey, m: item.mode, q: item.raw });
  const url = `${buildAppBaseUrl()}?p=${token}`;
  if (window.history.replaceState) window.history.replaceState(null, "", `?p=${token}`);
  copyRawText(url, "Shareable prompt link copied!");
}

function copySlashExport(idx) {
  const item = replyStore[idx];
  if (item) copyRawText(item.cmdExport.content, `Copied ${item.cmdExport.filepath}`);
}

function downloadSlashExport(idx) {
  const item = replyStore[idx];
  if (!item) return;
  const blob = new Blob([item.cmdExport.content], { type: "text/markdown;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = item.cmdExport.filename;
  a.click();
  showToast(`Downloaded ${item.cmdExport.filename}`);
}

function addRecent(text) {
  const label = text.length > 29 ? text.slice(0, 29) + "…" : text;
  state.recentPrompts = state.recentPrompts.filter(r => r.full !== text);
  state.recentPrompts.unshift({ label, full: text });
  state.recentPrompts = state.recentPrompts.slice(0, 6);
}

function rerunRecent(idx) {
  const item = state.recentPrompts[idx];
  if (!item) return;
  document.getElementById("promptInput").value = item.full;
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("promptInput").focus();
}

async function handleSend(fromSharedLink = false) {
  if (isThinking) return;
  const input = document.getElementById("promptInput");
  const raw = input.value.trim();
  if (!raw) return;

  const platformKey = state.selectedPlatform;
  const mode = state.mode;
  const platform = { ...PLATFORMS[platformKey], key: platformKey };
  input.value = "";
  input.style.height = "44px";

  const inner = document.getElementById("threadInner");
  inner.querySelector(".welcome")?.remove();

  const userEl = document.createElement("div");
  userEl.className = "msg-user";
  userEl.innerHTML = `<div class="msg-user-meta"><span>${esc(platform.label)}</span>${mode === "rescue" ? `<span style="color:var(--amber);">· 🛟 Loop Rescue</span>` : ""}</div>${esc(raw)}`;
  inner.appendChild(userEl);

  isThinking = true;
  const sendBtn = document.getElementById("sendBtn");
  sendBtn.disabled = true;
  sendBtn.style.opacity = "0.45";

  const thinkingEl = document.createElement("div");
  thinkingEl.className = "thinking-row";
  thinkingEl.innerHTML = `<div class="thinking-dots"><span></span><span></span><span></span></div><span class="thinking-label">${mode === "rescue" ? "Building a clean restart…" : "Rewriting…"}</span>`;
  inner.appendChild(thinkingEl);

  const thread = document.getElementById("thread");
  thread.scrollTop = thread.scrollHeight;

  const followUp = mode === "optimize" && isFollowUpPrompt(raw) && !!state.lastTask;
  const contextNote = followUp ? `Follow-up to "${state.lastTask.slice(0, 72)}"` : "";
  const directDomains = extractDomains(raw);
  const directFiles = extractFiles(raw);
  const mergedDomainNames = directDomains.length
    ? directDomains.map(d => d.name)
    : (state.memoryDomains.length ? state.memoryDomains.slice(0, 3) : ["backend"]);

  state.memoryDomains = [...new Set([...state.memoryDomains, ...directDomains.map(d => d.name)])].slice(0, 8);
  state.memoryFiles = [...new Set([...state.memoryFiles, ...directFiles])].slice(0, 10);
  if (!followUp) state.lastTask = raw;

  const activeDomainObjs = DOMAINS.filter(d => mergedDomainNames.includes(d.name));
  const { score: complexityScore, tier } = scoreComplexity(raw, activeDomainObjs.length, mode);
  const chosenModel = platform.models[tier];

  const minWait = new Promise(r => setTimeout(r, 560));
  // A shared link must not spend the visitor's own API key.
  const aiRewritePromise = fromSharedLink ? null : maybeByokRewrite(raw, platform.label, mergedDomainNames, contextNote, mode);
  const [, aiText] = await Promise.all([minWait, aiRewritePromise]);

  thinkingEl.remove();
  if (!aiText && !fromSharedLink && state.byokProvider !== "local" && state.byokKey.trim()) {
    showToast("AI rewrite failed, used the free rules");
  }

  const optimized = aiText || (mode === "rescue"
    ? buildRescuePrompt(raw, platformKey, mergedDomainNames)
    : buildOptimized(raw, platformKey, mergedDomainNames, contextNote));

  const cost = estimateCosts(optimized, platform);
  const xray = buildXRayDiff(raw, mode);
  const traps = mode === "rescue" ? diagnoseLoopTraps(raw) : [];
  const cmdExport = buildSlashOrSkillExport(cleanGoalText(raw), optimized, platformKey, mergedDomainNames);
  const skills = [...new Set(activeDomainObjs.flatMap(d => d.skills))].slice(0, 3);
  const conns = [...new Set(activeDomainObjs.map(d => d.conn[platformKey]))].slice(0, 3);

  state.promptCount += 1;
  addRecent(raw);
  saveState();

  const idx = replyStore.push({ raw, optimized, platformKey, mode, cost, cmdExport }) - 1;
  const claudeUrl = `https://claude.ai/new?q=${encodeURIComponent(optimized)}`;
  const chatgptUrl = `https://chatgpt.com/?q=${encodeURIComponent(optimized)}`;
  const maxTierCost = Math.max(...cost.allTiers.map(t => t.cost), 0.00001);

  const botEl = document.createElement("div");
  botEl.className = "msg-bot msg-reveal";
  botEl.innerHTML = `
    <div class="bot-pills">
      <span class="pill ${mode === 'rescue' ? 'amber' : 'accent'}" id="model-pill-${idx}">${esc(chosenModel.name)} · ${esc(chosenModel.tag)}</span>
      <span class="pill" id="cost-pill-${idx}">About ${fmtUsd(cost.allTiers.find(t => t.tierKey === tier).cost)} per run</span>
      <span class="pill muted">${mode === "rescue" ? "loop reset" : `${tier} (${complexityScore}/100)`}</span>
      ${followUp ? `<span class="pill muted">context reused</span>` : ""}
      ${aiText ? `<span class="pill accent">BYOK AI</span>` : ""}
    </div>

    <div class="prompt-card ${mode === 'rescue' ? 'rescue' : ''}" id="reply-card-${idx}">
      ${traps.length ? `
        <div class="autopsy-bar">
          <strong>Loop autopsy:</strong>
          ${traps.map(t => `<span class="trap-chip">${esc(t)}</span>`).join("")}
        </div>` : ""}

      <div class="prompt-card-head">
        <div class="card-tabs" role="tablist">
          <button type="button" class="card-tab active" onclick="switchCardPane(${idx},'prompt',this)">Prompt</button>
          <button type="button" class="card-tab" onclick="switchCardPane(${idx},'xray',this)">Changes</button>
          <button type="button" class="card-tab" onclick="switchCardPane(${idx},'tiers',this)">Model prices</button>
          <button type="button" class="card-tab" onclick="switchCardPane(${idx},'cmd',this)">Slash / Skill</button>
        </div>
        <div class="card-actions">
          <button type="button" class="action-btn" onclick="sharePromptLink(${idx})" title="Copy shareable link">Share 🔗</button>
          <a class="action-btn" href="${claudeUrl}" target="_blank" rel="noopener">Claude ↗</a>
          <a class="action-btn" href="${chatgptUrl}" target="_blank" rel="noopener">ChatGPT ↗</a>
          <button type="button" class="copy-btn" onclick="copyPrompt(${idx})">Copy</button>
        </div>
      </div>

      <!-- Pane 1: Optimized Prompt -->
      <div class="card-pane active" data-pane="prompt">
        <pre>${esc(optimized)}</pre>
      </div>

      <!-- Pane 2: Token X-Ray Diff -->
      <div class="card-pane" data-pane="xray">
        <div class="xray-wrap">
          <div class="snr-row">
            <span>${xray.checks.map(([label, ok]) => `${ok ? "✓" : "✗"} ${label}`).join(" · ")} · ${xray.strippedCount} filler word${xray.strippedCount === 1 ? "" : "s"} removed</span>
          </div>
          <div class="diff-box">${xray.highlightedHtml}</div>
          <div class="diff-add-list">
            ${xray.addedGuards.map(g => `<span class="diff-add">${esc(g)}</span>`).join("")}
          </div>
        </div>
      </div>

      <!-- Pane 3: Live 3-Tier Cost Simulator -->
      <div class="card-pane" data-pane="tiers">
        <div class="tier-matrix">
          <div class="tier-hint">List prices as of ${PRICES_AS_OF}. Assumes this prompt (~${cost.inTok} tokens) and a ${cost.outTok}-token reply.</div>
          ${cost.allTiers.map(t => {
            const barPct = Math.max(6, Math.round((t.cost / maxTierCost) * 100));
            return `
              <button type="button" class="tier-row ${t.tierKey === tier ? 'selected' : ''}" data-tier="${t.tierKey}" onclick="selectSimulatedTier(${idx},'${t.tierKey}')">
                <div>
                  <div class="tier-name"><span>${esc(t.name)}</span><span style="font-size:0.7rem;color:var(--muted);font-weight:400;">${esc(t.badge)}</span></div>
                  <div class="tier-sub">${esc(t.tag)} · $${t.inPrice}/$${t.outPrice} per 1M tok</div>
                </div>
                <div class="tier-bar-wrap">
                  <div class="tier-bar"><div class="tier-bar-fill" style="width:${barPct}%;"></div></div>
                </div>
                <div class="tier-cost">
                  ${fmtUsd(t.cost)}
                </div>
              </button>`;
          }).join("")}
        </div>
      </div>

      <!-- Pane 4: Reusable Slash Command / Skill Exporter -->
      <div class="card-pane" data-pane="cmd">
        <div class="cmd-pane">
          <div class="cmd-bar">
            <span class="cmd-path">${esc(cmdExport.filepath)}</span>
            <div class="card-actions">
              <button type="button" class="action-btn" onclick="downloadSlashExport(${idx})">Download .md ⬇</button>
              <button type="button" class="copy-btn" onclick="copySlashExport(${idx})">Copy File</button>
            </div>
          </div>
          <pre>${esc(cmdExport.content)}</pre>
        </div>
      </div>
    </div>

    <div class="bot-meta-line">
      <strong>Skills:</strong> ${esc(skills.join(", "))} &nbsp;·&nbsp;
      <strong>Connectors:</strong> ${esc(conns.join(", "))}
    </div>
  `;
  inner.appendChild(botEl);
  thread.scrollTop = thread.scrollHeight;

  isThinking = false;
  sendBtn.disabled = false;
  sendBtn.style.opacity = "1";
}

const promptInput = document.getElementById("promptInput");
promptInput.addEventListener("input", () => {
  promptInput.style.height = "44px";
  promptInput.style.height = Math.min(promptInput.scrollHeight, 160) + "px";
});
promptInput.addEventListener("keydown", e => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    handleSend();
  }
});

// Boot & Auto-Run Shareable ?p=... Link if present
renderChrome();
setMode(state.mode || "optimize");
renderWelcome();

(function checkSharedUrl() {
  const params = new URLSearchParams(window.location.search);
  const token = params.get("p");
  if (!token) return;
  const payload = decodeSharePayload(token);
  if (!payload || !payload.q) return;
  if (payload.p && PLATFORMS[payload.p]) choosePlatform(payload.p);
  if (payload.m) setMode(payload.m);
  document.getElementById("promptInput").value = String(payload.q).slice(0, 1500);
  setTimeout(() => {
    handleSend(true);
    showToast("Loaded shared prompt");
  }, 120);
})();
