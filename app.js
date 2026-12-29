/* Prompt Coach — Clean, bug-free ChatGPT/Claude-style optimizer */

const PLATFORMS = {
  claude_code: { label: "Claude Code", models: { simple: "Claude Haiku 5.5 (fast & lowest cost)", medium: "Claude Sonnet 5.6 (best coding balance)", complex: "Claude Opus 5.6 (deep agentic coding)" } },
  antigravity: { label: "Google Antigravity", models: { simple: "Gemini 3.5 Flash-Lite (fast & cheapest)", medium: "Gemini 4 Hydrogen / 3.8 Flash (balanced)", complex: "Gemini 4 Carbon / Neon (frontier coding)" } },
  codex:       { label: "OpenAI Codex", models: { simple: "GPT-6 Luna (fast & low cost)", medium: "GPT-6.2 Sol (best coding balance)", complex: "GPT-6.3 Astra (frontier agentic coding)" } },
  claude:      { label: "Claude", models: { simple: "Claude Haiku 5.5 (quick & cheap)", medium: "Claude Sonnet 5.6 (best default)", complex: "Claude Opus 5.6 (deep reasoning)" } },
  gemini:      { label: "Gemini", models: { simple: "Gemini 3.5 Flash-Lite (ultra-fast)", medium: "Gemini 4 Hydrogen (balanced default)", complex: "Gemini 4 Carbon (deep reasoning)" } },
  chatgpt:     { label: "ChatGPT", models: { simple: "GPT-6 Luna (fast & low cost)", medium: "GPT-6.2 Sol (best everyday model)", complex: "GPT-6.3 Astra (complex reasoning)" } }
};

let selectedPlatform = "claude_code";
let isThinking = false;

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

const DOMAINS = [
  { name: "database", kws: ["sql","postgres","supabase","mysql","sqlite","database","db","schema","migration"], skills: ["Postgres / Supabase best practices"], conn: { claude_code: "Supabase MCP", antigravity: "Supabase Plugin", codex: "Local SQL CLI", claude: "Supabase connector", gemini: "Attach schema.sql", chatgpt: "Upload schema.sql" } },
  { name: "frontend", kws: ["ui","frontend","react","next","html","css","tailwind","dashboard","web app","website","page"], skills: ["Accessibility & Web Perf"], conn: { claude_code: "Playwright MCP", antigravity: "Browser Subagent", codex: "Playwright CLI", claude: "Artifacts", gemini: "Canvas", chatgpt: "Canvas" } },
  { name: "cloudflare", kws: ["cloudflare","worker","wrangler","r2","d1","kv","durable object","pages"], skills: ["Cloudflare Workers best practices"], conn: { claude_code: "Cloudflare MCP", antigravity: "Cloudflare Plugin", codex: "wrangler CLI", claude: "Workers docs URL", gemini: "Workers docs URL", chatgpt: "Docs upload" } },
  { name: "github", kws: ["github","git","pr","ci","cd","action","deploy","repo","commit"], skills: ["CI gating & PR review"], conn: { claude_code: "GitHub MCP", antigravity: "GitHub Plugin", codex: "gh CLI", claude: "GitHub connector", gemini: "GitHub import", chatgpt: "GitHub connector" } },
  { name: "ai", kws: ["ai","llm","rag","prompt","agent","chatbot","eval","embedding","openai","gemini","claude"], skills: ["Prompt evals & Pydantic schemas"], conn: { claude_code: "Context7 MCP", antigravity: "Gemini API Plugin", codex: "Eval harness CLI", claude: "Upload dataset JSON", gemini: "Gemini API docs", chatgpt: "Upload dataset JSON" } },
  { name: "backend", kws: ["api","fastapi","backend","endpoint","rest","webhook","auth","jwt","python","node"], skills: ["pytest & security audit"], conn: { claude_code: "Context7 MCP", antigravity: "Context7 Plugin", codex: "pytest runner", claude: "Upload OpenAPI spec", gemini: "Attach API spec", chatgpt: "Code Interpreter" } }
];

const STARTERS = [
  "please build an awesome SaaS dashboard with Supabase database and auth",
  "fix the login bug in app/auth.py without changing unrelated code",
  "deploy my FastAPI AI chatbot to Cloudflare Workers with GitHub CI",
  "write a RAG pipeline with evaluation tests in pytest"
];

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

function cleanGoalText(raw) {
  return raw
    .replace(/\b(please|can you|could you|i want you to|i would like you to|kind of|sort of|really|very|super|amazing|awesome|best possible|maybe)\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\ban\s+([bcdfghjklmnpqrstvwxyz])/gi, "a $1")
    .trim()
    .replace(/^[,.\s]+/, "")
    .replace(/\.$/, "") || raw.trim();
}

function detectComplexity(raw) {
  const low = raw.toLowerCase();
  const words = raw.split(/\s+/).length;
  const complexCue = /\b(architecture|refactor|migration|security|multi-tenant|distributed|full-stack|auth|saas|system|pipeline)\b/.test(low);
  const simpleCue = /\b(typo|rename|color|text|comment|small|quick|explain|summarize|format|fix bug|one line)\b/.test(low);
  if (simpleCue && !complexCue && words < 20) return "simple";
  if (complexCue || words > 35) return "complex";
  return "medium";
}

function estimateSavings(raw) {
  const low = raw.toLowerCase();
  let missing = 0;
  if (!/[\w/-]+\.(py|js|ts|tsx|jsx|html|css|sql|json|md|yml)\b/.test(raw)) missing++;
  if (!/\b(only|minimal|without|avoid|don't|do not|no extra)\b/.test(low)) missing++;
  if (!/\b(test|pytest|verify|check|lint|build)\b/.test(low)) missing++;
  if (!/\b(json|markdown|bullet|table|concise|summary|diff)\b/.test(low)) missing++;
  if (/\b(please|awesome|amazing|super|really|very|maybe)\b/.test(low)) missing++;
  return 18 + missing * 8;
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
      <p>Paste your prompt, pick your platform below, and get the best model, a credit-saving rewrite, and recommended tools.</p>
      <div class="starters">
        ${STARTERS.map((s, i) => `<button class="starter-chip" onclick="useStarter(${i})">${esc(s)}</button>`).join("")}
      </div>
    </div>`;
}

function useStarter(idx) {
  const input = document.getElementById("promptInput");
  input.value = STARTERS[idx];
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
  const el = document.getElementById("recentList");
  el.innerHTML = recentPrompts.map((r, i) =>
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
  const platform = PLATFORMS[platformKey];
  const low = raw.toLowerCase();

  input.value = "";
  input.style.height = "44px";

  const inner = document.getElementById("threadInner");
  const welcome = inner.querySelector(".welcome");
  if (welcome) welcome.remove();

  // User message
  const userEl = document.createElement("div");
  userEl.className = "msg-user";
  userEl.innerHTML = `<div class="msg-user-meta">${esc(platform.label)}</div>${esc(raw)}`;
  inner.appendChild(userEl);

  // Thinking indicator
  isThinking = true;
  const sendBtn = document.getElementById("sendBtn");
  sendBtn.disabled = true;
  sendBtn.style.opacity = "0.45";

  const thinkingEl = document.createElement("div");
  thinkingEl.className = "thinking-row";
  thinkingEl.innerHTML = `<div class="thinking-dots"><span></span><span></span><span></span></div><span class="thinking-label">Analyzing task &amp; picking best model…</span>`;
  inner.appendChild(thinkingEl);

  const thread = document.getElementById("thread");
  thread.scrollTop = thread.scrollHeight;

  const stepTimer = setTimeout(() => {
    const lbl = thinkingEl.querySelector(".thinking-label");
    if (lbl) lbl.textContent = `Optimizing prompt for ${platform.label}…`;
  }, 360);

  setTimeout(() => {
    clearTimeout(stepTimer);
    thinkingEl.remove();

    const matched = DOMAINS.filter(d => d.kws.some(kw => new RegExp(`\\b${kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(low)));
    const active = matched.length ? matched : [DOMAINS[5]];
    const domainNames = active.map(d => d.name);
    const complexity = detectComplexity(raw);
    const bestModel = platform.models[complexity];
    const savings = estimateSavings(raw);
    const optimized = buildOptimized(raw, platformKey, domainNames);
    const skills = [...new Set(active.flatMap(d => d.skills))].slice(0, 3);
    const conns = [...new Set(active.map(d => d.conn[platformKey]))].slice(0, 3);

    const idx = copiedPrompts.push(optimized) - 1;

    const botEl = document.createElement("div");
    botEl.className = "msg-bot msg-reveal";
    botEl.innerHTML = `
      <div class="bot-pills">
        <span class="pill accent">Best model: ${esc(bestModel)}</span>
        <span class="pill">~${savings}% credits saved</span>
        <span class="pill muted">${esc(complexity)} task</span>
      </div>
      <div class="prompt-card">
        <div class="prompt-card-head">
          <span>Optimized for ${esc(platform.label)}</span>
          <button class="copy-btn" onclick="copyPrompt(${idx})">Copy</button>
        </div>
        <pre>${esc(optimized)}</pre>
      </div>
      <div class="bot-meta-line">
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
  }, 780);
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
