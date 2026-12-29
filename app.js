/* Prompt Coach — Clean ChatGPT/Claude-style optimizer with real token/cost math & 3-tier routing */

// Approximate API pricing in USD per 1M tokens (input / output)
const PLATFORMS = {
  claude_code: {
    label: "Claude Code",
    defaultModelKey: "complex",
    models: {
      simple:  { name: "Claude Haiku 5.5",  tag: "fast & lowest cost", inPrice: 1.0,  outPrice: 5.0 },
      medium:  { name: "Claude Sonnet 5.6", tag: "best coding balance", inPrice: 3.0,  outPrice: 15.0 },
      complex: { name: "Claude Opus 5.6",   tag: "deep agentic coding", inPrice: 15.0, outPrice: 75.0 }
    }
  },
  antigravity: {
    label: "Google Antigravity",
    defaultModelKey: "complex",
    models: {
      simple:  { name: "Gemini 3.5 Flash-Lite", tag: "ultra-fast & cheapest", inPrice: 0.15, outPrice: 0.6 },
      medium:  { name: "Gemini 4 Hydrogen",     tag: "balanced workhorse",    inPrice: 1.25, outPrice: 5.0 },
      complex: { name: "Gemini 4 Carbon",       tag: "frontier coding",       inPrice: 3.5,  outPrice: 14.0 }
    }
  },
  codex: {
    label: "OpenAI Codex",
    defaultModelKey: "complex",
    models: {
      simple:  { name: "GPT-6 Luna",      tag: "fast & low cost",        inPrice: 0.4,  outPrice: 1.6 },
      medium:  { name: "GPT-6.2 Sol",     tag: "best coding balance",    inPrice: 2.0,  outPrice: 10.0 },
      complex: { name: "GPT-6.3 Astra",   tag: "frontier agentic coding", inPrice: 10.0, outPrice: 40.0 }
    }
  },
  claude: {
    label: "Claude",
    defaultModelKey: "medium",
    models: {
      simple:  { name: "Claude Haiku 5.5",  tag: "quick & cheap",   inPrice: 1.0,  outPrice: 5.0 },
      medium:  { name: "Claude Sonnet 5.6", tag: "best default",    inPrice: 3.0,  outPrice: 15.0 },
      complex: { name: "Claude Opus 5.6",   tag: "deep reasoning",  inPrice: 15.0, outPrice: 75.0 }
    }
  },
  gemini: {
    label: "Gemini",
    defaultModelKey: "medium",
    models: {
      simple:  { name: "Gemini 3.5 Flash-Lite", tag: "ultra-fast",        inPrice: 0.15, outPrice: 0.6 },
      medium:  { name: "Gemini 4 Hydrogen",     tag: "balanced default",  inPrice: 1.25, outPrice: 5.0 },
      complex: { name: "Gemini 4 Carbon",       tag: "deep reasoning",    inPrice: 3.5,  outPrice: 14.0 }
    }
  },
  chatgpt: {
    label: "ChatGPT",
    defaultModelKey: "medium",
    models: {
      simple:  { name: "GPT-6 Luna",    tag: "fast & low cost",   inPrice: 0.4,  outPrice: 1.6 },
      medium:  { name: "GPT-6.2 Sol",   tag: "best everyday",     inPrice: 2.0,  outPrice: 10.0 },
      complex: { name: "GPT-6.3 Astra", tag: "complex reasoning", inPrice: 10.0, outPrice: 40.0 }
    }
  }
};

const DOMAINS = [
  { name: "database", kws: ["sql","postgres","supabase","mysql","sqlite","database","db","schema","migration","index"], skills: ["Postgres / Supabase best practices"], conn: { claude_code: "Supabase MCP", antigravity: "Supabase Plugin", codex: "Local SQL CLI", claude: "Supabase connector", gemini: "Attach schema.sql", chatgpt: "Upload schema.sql" } },
  { name: "frontend", kws: ["ui","frontend","react","next","html","css","tailwind","dashboard","web app","website","page","navbar","button"], skills: ["Accessibility & Web Perf"], conn: { claude_code: "Playwright MCP", antigravity: "Browser Subagent", codex: "Playwright CLI", claude: "Artifacts", gemini: "Canvas", chatgpt: "Canvas" } },
  { name: "cloudflare", kws: ["cloudflare","worker","wrangler","r2","d1","kv","durable object","pages"], skills: ["Cloudflare Workers best practices"], conn: { claude_code: "Cloudflare MCP", antigravity: "Cloudflare Plugin", codex: "wrangler CLI", claude: "Workers docs URL", gemini: "Workers docs URL", chatgpt: "Docs upload" } },
  { name: "github", kws: ["github","git","pr","ci","cd","action","deploy","repo","commit"], skills: ["CI gating & PR review"], conn: { claude_code: "GitHub MCP", antigravity: "GitHub Plugin", codex: "gh CLI", claude: "GitHub connector", gemini: "GitHub import", chatgpt: "GitHub connector" } },
  { name: "ai", kws: ["ai","llm","rag","prompt","agent","chatbot","eval","embedding","openai","gemini","claude"], skills: ["Prompt evals & Pydantic schemas"], conn: { claude_code: "Context7 MCP", antigravity: "Gemini API Plugin", codex: "Eval harness CLI", claude: "Upload dataset JSON", gemini: "Gemini API docs", chatgpt: "Upload dataset JSON" } },
  { name: "backend", kws: ["api","fastapi","backend","endpoint","rest","webhook","auth","jwt","python","node"], skills: ["pytest & security audit"], conn: { claude_code: "Context7 MCP", antigravity: "Context7 Plugin", codex: "pytest runner", claude: "Upload OpenAPI spec", gemini: "Attach API spec", chatgpt: "Code Interpreter" } }
];

const STARTERS = [
  "fix a typo in the navbar button label and explain the diff",
  "add a REST endpoint in app/users.py with pytest unit tests",
  "optimize this SQL query in schema.sql by adding missing indexes",
  "architect a multi-tenant SaaS dashboard with Supabase auth, billing, and CI"
];

let selectedPlatform = "claude_code";
let isThinking = false;
let copiedPrompts = [];
let recentPrompts = [];
let toastTimer = null;

function esc(s) {
  return String(s).replace(/[&<>"']/g, m => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[m]));
}

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 1800);
}

function toggleSidebar() {
  document.getElementById("sidebar").classList.toggle("open");
}

function toggleDropdown(e) {
  e.stopPropagation();
  const dd = document.getElementById("platformDropdown");
  const open = dd.classList.toggle("open");
  document.getElementById("dropdownTrigger").setAttribute("aria-expanded", String(open));
}

function choosePlatform(key) {
  selectedPlatform = key;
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
  if (e.key === "Escape") {
    const dd = document.getElementById("platformDropdown");
    if (dd) dd.classList.remove("open");
  }
});

function estTokens(text) {
  return Math.max(1, Math.ceil(text.length / 4));
}

function cleanGoalText(raw) {
  return raw
    .replace(/\b(please|can you|could you|i want you to|i would like you to|kind of|sort of|really|very|super|amazing|awesome|best possible|maybe)\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\ban\s+([bcdfghjklmnpqrstvwxyz])/gi, "a $1")
    .trim()
    .replace(/^[,.\s]+/, "")
    .replace(/\.$/, "") || raw.trim();
}

// Multi-factor complexity router (0-100) so simple/medium/complex genuinely select different models
function scoreComplexity(raw, domainCount) {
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

// Transparent token & USD cost comparison (unoptimized multi-turn baseline vs optimized single-pass)
function computeRealCostComparison(raw, optimized, platform, tier) {
  const isAgent = ["claude_code", "antigravity", "codex"].includes(platform.key);
  const rawPromptTok = estTokens(raw);
  const optPromptTok = estTokens(optimized);

  // Baseline assumptions (visible to user in tooltip/note):
  // Coding agents scan broader context & retry when vague; chat tools do extra back-and-forth turns.
  const hasFile = /[\w/-]+\.(py|js|ts|tsx|jsx|html|css|sql|json|md|yml)\b/.test(raw);
  const hasConstraints = /\b(only|minimal|without|avoid|don't|do not|no extra)\b/i.test(raw);
  const hasVerify = /\b(test|pytest|verify|check|lint|build)\b/i.test(raw);

  const baselineTurns = 1 + (hasFile ? 0 : 0.8) + (hasConstraints ? 0 : 0.6) + (hasVerify ? 0 : 0.6);
  const optTurns = isAgent ? 1.15 : 1.0;

  const baseContextPerTurn = isAgent ? (hasFile ? 2400 : 5200) : 900;
  const optContextPerTurn  = isAgent ? (hasFile ? 1800 : 2800) : 550;

  const baseOutPerTurn = isAgent ? 950 : 750;
  const optOutPerTurn  = isAgent ? 480 : 420;

  const baseInTok  = Math.round((rawPromptTok + baseContextPerTurn) * baselineTurns);
  const baseOutTok = Math.round(baseOutPerTurn * baselineTurns);
  const optInTok   = Math.round((optPromptTok + optContextPerTurn) * optTurns);
  const optOutTok  = Math.round(optOutPerTurn * optTurns);

  const baseModel = platform.models[platform.defaultModelKey];
  const optModel  = platform.models[tier];

  const baseCost = (baseInTok / 1e6) * baseModel.inPrice + (baseOutTok / 1e6) * baseModel.outPrice;
  const optCost  = (optInTok  / 1e6) * optModel.inPrice  + (optOutTok  / 1e6) * optModel.outPrice;

  const savedUsd = Math.max(0, baseCost - optCost);
  const savedPct = baseCost > 0 ? Math.max(0, Math.round((savedUsd / baseCost) * 100)) : 0;

  return {
    baseModelName: baseModel.name,
    optModelName: optModel.name,
    baseInTok, baseOutTok, optInTok, optOutTok,
    baseCost, optCost, savedUsd, savedPct,
    baselineTurns: +baselineTurns.toFixed(1),
    optTurns
  };
}

function fmtUsd(v) {
  if (v >= 0.01) return `$${v.toFixed(3)}`;
  if (v >= 0.001) return `$${v.toFixed(4)}`;
  return `$${v.toFixed(5)}`;
}

function buildOptimized(raw, platformKey, domainNames) {
  const goal = cleanGoalText(raw);
  const domains = domainNames.join(", ");

  if (platformKey === "claude_code") {
    return `## Goal\n${goal}.\n\n## Rules (Save Credits)\n- Scope: ${domains}. Read only directly relevant files.\n- Reuse existing patterns; minimal diff, no extra refactors.\n- Run the single most relevant test/check once after editing.\n- Reply in concise bullets: files changed, test result, next step.`;
  }
  if (platformKey === "antigravity") {
    return `## Objective\n${goal}.\n\n## Rules (Save Credits)\n- Scope: ${domains}. Batch independent file reads/edits in parallel.\n- Keep changes strictly scoped; no unrelated rewrites.\n- Verify with targeted tests/checks once and summarize in <6 lines.`;
  }
  if (platformKey === "codex") {
    return `Task: ${goal}.\nScope: ${domains}.\n\nConstraints:\n- Minimal diff only; follow existing style.\n- Do not touch unrelated files or add unnecessary packages.\n- Run targeted tests once and report only the result.`;
  }
  return `Role: Senior engineer (${domains}).\nTask: ${goal}.\n\nRules:\n- Be concise; skip intro fluff.\n- Output: (1) brief approach, (2) ready-to-use solution, (3) quick test checklist.`;
}

function renderWelcome() {
  const inner = document.getElementById("threadInner");
  inner.innerHTML = `
    <div class="welcome">
      <h1>What are you building today?</h1>
      <p>Paste your prompt, pick your platform below, and get the right model tier, real token/cost estimates, and a tighter prompt.</p>
      <div class="starters">
        ${STARTERS.map((s, i) => `<button class="starter-chip" onclick="useStarter(${i})">${esc(s)}</button>`).join("")}
      </div>
    </div>`;
}

function useStarter(idx) {
  document.getElementById("promptInput").value = STARTERS[idx];
  handleSend();
}

function newChat() {
  copiedPrompts = [];
  renderWelcome();
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("promptInput").focus();
}

function copyPrompt(idx) {
  const text = copiedPrompts[idx];
  if (!text) return;
  navigator.clipboard?.writeText(text).then(
    () => showToast("Prompt copied"),
    () => showToast("Select text to copy")
  );
}

function addRecent(text) {
  const label = text.length > 32 ? text.slice(0, 32) + "…" : text;
  recentPrompts.unshift({ label, full: text });
  recentPrompts = recentPrompts.slice(0, 6);
  document.getElementById("recentList").innerHTML = recentPrompts.map((r, i) =>
    `<button class="nav-item" onclick="rerunRecent(${i})">${esc(r.label)}</button>`
  ).join("");
}

function rerunRecent(idx) {
  const item = recentPrompts[idx];
  if (!item) return;
  document.getElementById("promptInput").value = item.full;
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("promptInput").focus();
}

function handleSend() {
  if (isThinking) return;
  const input = document.getElementById("promptInput");
  const raw = input.value.trim();
  if (!raw) return;

  const platformKey = selectedPlatform;
  const platform = { ...PLATFORMS[platformKey], key: platformKey };
  const low = raw.toLowerCase();

  input.value = "";
  input.style.height = "44px";

  const inner = document.getElementById("threadInner");
  const welcome = inner.querySelector(".welcome");
  if (welcome) welcome.remove();

  const userEl = document.createElement("div");
  userEl.className = "msg-user";
  userEl.innerHTML = `<div class="msg-user-meta">${esc(platform.label)}</div>${esc(raw)}`;
  inner.appendChild(userEl);

  isThinking = true;
  const sendBtn = document.getElementById("sendBtn");
  sendBtn.disabled = true;
  sendBtn.style.opacity = "0.45";

  const thinkingEl = document.createElement("div");
  thinkingEl.className = "thinking-row";
  thinkingEl.innerHTML = `<div class="thinking-dots"><span></span><span></span><span></span></div><span class="thinking-label">Scoring complexity &amp; estimating token cost…</span>`;
  inner.appendChild(thinkingEl);

  const thread = document.getElementById("thread");
  thread.scrollTop = thread.scrollHeight;

  const stepTimer = setTimeout(() => {
    const lbl = thinkingEl.querySelector(".thinking-label");
    if (lbl) lbl.textContent = `Optimizing prompt for ${platform.label}…`;
  }, 340);

  setTimeout(() => {
    clearTimeout(stepTimer);
    thinkingEl.remove();

    const matched = DOMAINS.filter(d => d.kws.some(kw => new RegExp(`\\b${kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(low)));
    const active = matched.length ? matched : [DOMAINS[5]];
    const domainNames = active.map(d => d.name);

    const { score: complexityScore, tier } = scoreComplexity(raw, active.length);
    const chosenModel = platform.models[tier];
    const optimized = buildOptimized(raw, platformKey, domainNames);
    const cost = computeRealCostComparison(raw, optimized, platform, tier);
    const skills = [...new Set(active.flatMap(d => d.skills))].slice(0, 3);
    const conns = [...new Set(active.map(d => d.conn[platformKey]))].slice(0, 3);

    const idx = copiedPrompts.push(optimized) - 1;
    const per100 = cost.savedUsd * 100;

    const botEl = document.createElement("div");
    botEl.className = "msg-bot msg-reveal";
    botEl.innerHTML = `
      <div class="bot-pills">
        <span class="pill accent">${esc(chosenModel.name)} · ${esc(chosenModel.tag)}</span>
        <span class="pill">Est. ${fmtUsd(cost.optCost)} vs ${fmtUsd(cost.baseCost)} (${cost.savedPct}% less)</span>
        <span class="pill muted">${tier} (${complexityScore}/100)</span>
      </div>
      <div class="prompt-card">
        <div class="prompt-card-head">
          <span>Optimized for ${esc(platform.label)}</span>
          <button class="copy-btn" onclick="copyPrompt(${idx})">Copy</button>
        </div>
        <pre>${esc(optimized)}</pre>
      </div>
      <div class="bot-meta-line">
        <strong>Est. math:</strong> ${cost.optInTok.toLocaleString()} in / ${cost.optOutTok.toLocaleString()} out tok (~${cost.optTurns} turn) vs. ${cost.baseInTok.toLocaleString()} in / ${cost.baseOutTok.toLocaleString()} out tok (~${cost.baselineTurns} turns on ${esc(cost.baseModelName)}) · saves ~<strong>$${per100.toFixed(2)}</strong> per 100 runs.<br />
        <strong>Skills:</strong> ${esc(skills.join(", "))} &nbsp;·&nbsp;
        <strong>Connectors:</strong> ${esc(conns.join(", "))}
      </div>
    `;
    inner.appendChild(botEl);
    addRecent(raw);
    thread.scrollTop = thread.scrollHeight;

    isThinking = false;
    sendBtn.disabled = false;
    sendBtn.style.opacity = "1";
  }, 700);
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

renderWelcome();
