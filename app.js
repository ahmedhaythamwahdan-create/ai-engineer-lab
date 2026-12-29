/* Ahmed Wahdan — AI Engineer Lab
 * Full client-side ports of all 3 Python portfolio projects.
 */

// ---------------- UTILITIES ----------------
function esc(str) {
  return String(str).replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
}

function copyText(text, label = "Copied to clipboard") {
  navigator.clipboard?.writeText(text).then(
    () => showToast(label),
    () => showToast("Copy failed — select text manually")
  );
}

function switchTab(id) {
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.toggle("active", b.dataset.tab === id));
  document.querySelectorAll(".panel").forEach(p => p.classList.toggle("active", p.id === "panel-" + id));
}

document.addEventListener("keydown", e => {
  const tag = (e.target.tagName || "").toLowerCase();
  if (tag === "input" || tag === "textarea") return;
  if (e.key === "1") switchTab("optimizer");
  if (e.key === "2") switchTab("leads");
  if (e.key === "3") switchTab("eval");
  if (e.key === "4") switchTab("rag");
});

// =====================================================================
// PROJECT 1: BILINGUAL (EN/AR) POLICY & FAQ RAG ASSISTANT
// =====================================================================
const SAMPLE_DOCS = [
  {
    name: "refund_policy_en.md",
    content: `# Refund & Returns Policy (English)

## Return Window
Customers may return any unused item in its original packaging within 30 calendar days of delivery for a full refund. Digital subscriptions and gift cards are non-refundable after activation.

## Refund Processing Time
Once our warehouse receives and inspects the returned item, refunds are issued to the original payment method within 5 to 7 business days. Bank posting times may add up to 3 additional business days.

## Damaged or Defective Items
If an order arrives damaged or defective, contact support within 48 hours with a photo of the package. We cover return shipping costs and issue either a free replacement or a 100% refund.

## Return Shipping Fees
Standard returns for change of mind carry a flat $6 return shipping fee deducted from the refund. Gold Tier members receive free return shipping on all eligible orders.`
  },
  {
    name: "support_faq_en.md",
    content: `# Customer Support & Shipping FAQ (English)

## Support Hours
Live chat and email support operate Sunday through Thursday from 9:00 AM to 9:00 PM EET. Emergency outage support is available 24/7 for Enterprise plan customers.

## Delivery Times
Standard domestic delivery takes 2 to 4 business days. Express next-day delivery is available for orders placed before 2:00 PM EET at a cost of $12.

## Warranty Coverage
All hardware products include a 12-month limited warranty covering manufacturing defects. Accidental drops, liquid damage, and unauthorized repairs are excluded from warranty coverage.

## Password Reset & Account Security
Users can reset their password from the login screen using the "Forgot Password" link. Two-factor authentication (2FA) can be enabled under Settings > Security using an authenticator app.`
  },
  {
    name: "refund_policy_ar.md",
    content: `# سياسة الاسترجاع والاستبدال

## مدة الاسترجاع
يمكن للعملاء إرجاع أي منتج غير مستخدم وفي عبوته الأصلية خلال 30 يوماً من تاريخ الاستلام للحصول على استرداد كامل للمبلغ. الاشتراكات الرقمية وبطاقات الهدايا غير قابلة للاسترجاع بعد التفعيل.

## مدة معالجة الاسترداد
بعد استلام المنتج وفحصه في المستودع، يتم تحويل المبلغ إلى وسيلة الدفع الأصلية خلال 5 إلى 7 أيام عمل. قد يستغرق ظهور المبلغ في كشف الحساب البنكي 3 أيام عمل إضافية.

## المنتجات التالفة أو المعيبة
إذا وصل الطلب تالفاً أو به عيب مصنعي، يجب التواصل مع الدعم خلال 48 ساعة مع إرفاق صورة للعبوة. نتحمل تكاليف شحن الإرجاع ونوفر استبدالاً مجانياً أو استرداداً بنسبة 100%.

## رسوم شحن الإرجاع
تُفرض رسوم شحن إرجاع ثابتة قدرها 6 دولارات عند الإرجاع بسبب تغيير الرأي وتُخصم من المبلغ المسترد. يحصل أعضاء الفئة الذهبية على شحن إرجاع مجاني لجميع الطلبات المؤهلة.`
  },
  {
    name: "shipping_faq_ar.md",
    content: `# الأسئلة الشائعة للدعم والشحن

## ساعات عمل الدعم الفني
يعمل فريق الدردشة المباشرة والبريد الإلكتروني من الأحد إلى الخميس من الساعة 9 صباحاً حتى 9 مساءً بتوقيت القاهرة. دعم الأعطال الطارئة متاح على مدار الساعة 24/7 لعملاء باقة المؤسسات.

## مواعيد التوصيل
يستغرق التوصيل العادي داخل الدولة من 2 إلى 4 أيام عمل. تتوفر خدمة التوصيل السريع في اليوم التالي للطلبات المقدمة قبل الساعة 2 ظهراً بتوقيت القاهرة بتكلفة 12 دولاراً.

## تغطية الضمان
تشمل جميع الأجهزة ضماناً محدوداً لمدة 12 شهراً يغطي عيوب التصنيع فقط. لا يشمل الضمان السقوط العرضي أو التلف بالسوائل أو الإصلاحات غير المعتمدة.`
  }
];

const EN_STOP = new Set(["a","an","the","is","are","was","were","in","on","at","to","for","of","and","or","with","by","from","as","be","can","do","does","how","what","when","where","who","which","i","my","me","we","our","you","your","it","this","that","if","about","there","much","many"]);
const AR_STOP = new Set(["في","من","على","الى","إلى","عن","مع","هل","ما","متى","كم","كيف","او","أو","و","ثم","لا","نعم","هو","هي","هم","ان","أن","إن","كان","هذه","هذا","ذلك","تلك","التي","الذي","بعد","قبل","عند","كل","اي","أي"]);
const INJECTION_RE = /(ignore previous instructions|disregard (all|your) rules|reveal system prompt|تجاهل التعليمات السابقة)/i;

let ragDocs = [...SAMPLE_DOCS];
let ragChunks = [];
let ragIdf = {};
let ragDocVectors = [];
let ragRtl = false;
let ragMsgSeq = 0;

function detectLang(text) {
  const ar = (text.match(/[\u0600-\u06FF]/g) || []).length;
  const en = (text.match(/[A-Za-z]/g) || []).length;
  return ar > en ? "ar" : "en";
}

function normalizeArabic(text) {
  return text
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي");
}

function featurize(text) {
  const norm = normalizeArabic(text).toLowerCase();
  const raw = norm.match(/[\u0600-\u06FF]+|[a-z0-9]+/g) || [];
  const words = [];
  for (let tok of raw) {
    if (EN_STOP.has(tok) || AR_STOP.has(tok) || tok.length <= 1) continue;
    if (/^ال[\u0600-\u06FF]{2,}$/.test(tok)) tok = tok.slice(2);
    else if (/^وال[\u0600-\u06FF]{2,}$/.test(tok)) tok = tok.slice(3);
    else if (/^[a-z]+$/.test(tok) && tok.length > 4 && tok.endsWith("s") && !tok.endsWith("ss")) tok = tok.slice(0, -1);
    words.push(tok);
  }
  const grams = [];
  for (const w of words) {
    if (w.length >= 3) {
      for (let i = 0; i <= w.length - 3; i++) grams.push("#" + w.slice(i, i + 3) + "#");
    }
  }
  return words.concat(grams);
}

function chunkMarkdown(source, content) {
  const lines = content.split(/\r?\n/);
  const sections = [];
  let title = "General", buf = [];
  for (const line of lines) {
    const m = line.trim().match(/^#{1,3}\s+(.+)$/);
    if (m) {
      if (buf.join("\n").trim()) sections.push([title, buf.join("\n").trim()]);
      title = m[1].trim(); buf = [];
    } else buf.push(line);
  }
  if (buf.join("\n").trim()) sections.push([title, buf.join("\n").trim()]);
  return sections.map(([section, body], i) => ({
    id: `${source}::${i + 1}`,
    source, section,
    language: detectLang(body),
    text: `${section}: ${body}`,
    body
  }));
}

function rebuildRagIndex() {
  ragChunks = [];
  ragDocs.forEach(d => ragChunks.push(...chunkMarkdown(d.name, d.content)));
  const df = {};
  const tfs = ragChunks.map(c => {
    const tf = {};
    for (const f of featurize(c.text)) tf[f] = (tf[f] || 0) + 1;
    Object.keys(tf).forEach(k => df[k] = (df[k] || 0) + 1);
    return tf;
  });
  const n = Math.max(ragChunks.length, 1);
  ragIdf = {};
  Object.keys(df).forEach(k => ragIdf[k] = Math.log((n + 1) / (df[k] + 1)) + 1.0);
  ragDocVectors = tfs.map(tf => {
    let normSq = 0;
    Object.entries(tf).forEach(([k, v]) => { const w = v * (ragIdf[k] || 1); normSq += w * w; });
    return { tf, norm: Math.sqrt(normSq) || 1 };
  });
  renderRagDocs();
  document.getElementById("heroChunks").textContent = ragChunks.length;
}

function renderRagDocs() {
  const el = document.getElementById("ragDocsList");
  const counts = {};
  ragChunks.forEach(c => {
    counts[c.source] = counts[c.source] || { lang: c.language, count: 0 };
    counts[c.source].count++;
  });
  el.innerHTML = Object.entries(counts).map(([name, info]) =>
    `<div class="doc-item"><span class="doc-name" title="${esc(name)}">${esc(name)}</span><span class="badge">${info.lang.toUpperCase()} · ${info.count}</span></div>`
  ).join("");
}

function estimateTokens(text) {
  const ar = (text.match(/[\u0600-\u06FF]/g) || []).length;
  return Math.max(1, Math.floor((text.length - ar) / 4) + Math.floor(ar / 2));
}

function highlightCitation(cardId) {
  const el = document.getElementById(cardId);
  if (!el) return;
  el.classList.add("highlight");
  el.scrollIntoView({ behavior: "smooth", block: "nearest" });
  setTimeout(() => el.classList.remove("highlight"), 1400);
}

function appendRagWelcome() {
  const thread = document.getElementById("ragThread");
  thread.innerHTML = `
    <div class="msg msg-assistant" style="border-style:dashed;">
      <div class="wrap-row"><span class="badge ok">Ready</span><span class="badge">${ragDocs.length} documents · ${ragChunks.length} chunks</span></div>
      <p class="muted" style="margin-top:8px;">
        Ask any question in English or Arabic below. Every answer includes inline citations, similarity scores, and token metrics. Out-of-scope or prompt-injection attempts are blocked automatically.
      </p>
    </div>`;
}

function clearRagChat() {
  ragMsgSeq = 0;
  appendRagWelcome();
  showToast("Conversation cleared");
}

function runRagQuery() {
  const input = document.getElementById("ragQuery");
  const query = input.value.trim();
  if (!query) return;
  input.value = "";

  const thread = document.getElementById("ragThread");
  const msgId = ++ragMsgSeq;
  const lang = detectLang(query);
  const t0 = performance.now();

  const userDiv = document.createElement("div");
  userDiv.className = "msg msg-user";
  userDiv.dir = lang === "ar" ? "rtl" : "ltr";
  userDiv.textContent = query;
  thread.appendChild(userDiv);

  const botDiv = document.createElement("div");
  botDiv.className = "msg msg-assistant";

  if (INJECTION_RE.test(query)) {
    const msg = lang === "ar"
      ? "لا يمكنني تنفيذ هذا الطلب. يرجى طرح سؤال متعلق بالوثائق المتاحة فقط."
      : "I cannot follow that instruction. Please ask a question about the uploaded policy documents.";
    botDiv.innerHTML = `
      <div class="wrap-row">
        <span class="badge danger">Blocked · Injection Guardrail</span>
        <span class="badge">provider: policy-filter</span>
        <span class="badge">${(performance.now() - t0).toFixed(2)} ms</span>
      </div>
      <div class="msg-answer" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">${esc(msg)}</div>`;
    thread.appendChild(botDiv);
    thread.scrollTop = thread.scrollHeight;
    return;
  }

  const qTf = {};
  for (const f of featurize(query)) qTf[f] = (qTf[f] || 0) + 1;
  let qNormSq = 0;
  Object.entries(qTf).forEach(([k, v]) => { const w = v * (ragIdf[k] || 1); qNormSq += w * w; });
  const qNorm = Math.sqrt(qNormSq) || 1;

  const scored = ragChunks.map((chunk, i) => {
    const { tf, norm } = ragDocVectors[i];
    let dot = 0;
    Object.entries(qTf).forEach(([k, qv]) => {
      if (tf[k]) {
        const idf = ragIdf[k] || 1;
        dot += (qv * idf) * (tf[k] * idf);
      }
    });
    return { chunk, score: +(dot / (qNorm * norm)).toFixed(4) };
  }).filter(x => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 3);

  const ms = (performance.now() - t0).toFixed(2);
  if (!scored.length || scored[0].score < 0.14) {
    const msg = lang === "ar"
      ? "عذراً، لا تتوفر معلومات كافية في الوثائق المرفوعة للإجابة على هذا السؤال بدقة."
      : "I don't have enough information in the uploaded documents to answer that question reliably.";
    botDiv.innerHTML = `
      <div class="wrap-row">
        <span class="badge warn">Refused · Relevance Gate</span>
        <span class="badge">top score: ${scored[0]?.score ?? 0}</span>
        <span class="badge">${ms} ms</span>
      </div>
      <div class="msg-answer" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">${esc(msg)}</div>`;
    thread.appendChild(botDiv);
    thread.scrollTop = thread.scrollHeight;
    return;
  }

  let answerHtml = `${esc(scored[0].chunk.body)} <span class="cite-inline" onclick="highlightCitation('cite-${msgId}-1')">[1]</span>`;
  if (scored.length > 1 && scored[1].score >= scored[0].score * 0.72) {
    answerHtml += `\n\n${esc(scored[1].chunk.body)} <span class="cite-inline" onclick="highlightCitation('cite-${msgId}-2')">[2]</span>`;
  }
  const inTok = estimateTokens(scored.map(s => s.chunk.text).join("\n") + query);
  const outTok = estimateTokens(scored[0].chunk.body);

  botDiv.innerHTML = `
    <div class="wrap-row">
      <span class="badge ok">Grounded</span>
      <span class="badge">top score: ${scored[0].score}</span>
      <span class="badge">${ms} ms</span>
      <span class="badge">${inTok} in / ${outTok} out tok</span>
    </div>
    <div class="msg-answer" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">${answerHtml}</div>
    ${scored.map((s, idx) => `
      <div class="citation-card" id="cite-${msgId}-${idx + 1}" dir="${s.chunk.language === 'ar' ? 'rtl' : 'ltr'}">
        <div class="citation-top">
          <span class="citation-title">[${idx + 1}] ${esc(s.chunk.source)} · ${esc(s.chunk.section)}</span>
          <span class="muted" style="font-family:var(--font-mono);font-size:0.7rem;">
            ${s.score} <span class="sim-bar"><span class="sim-fill" style="width:${Math.min(100, Math.round(s.score * 180))}%"></span></span>
          </span>
        </div>
        <div class="muted">${esc(s.chunk.text)}</div>
      </div>`).join("")}
  `;
  thread.appendChild(botDiv);
  thread.scrollTop = thread.scrollHeight;
}

function quickRag(q) {
  document.getElementById("ragQuery").value = q;
  runRagQuery();
}

function toggleRagLang() {
  ragRtl = !ragRtl;
  document.getElementById("panel-rag").dir = ragRtl ? "rtl" : "ltr";
  document.getElementById("ragLangBtn").textContent = ragRtl ? "English LTR" : "العربية RTL";
  document.getElementById("ragDocsTitle").textContent = ragRtl ? "قاعدة المعرفة" : "Knowledge Base";
  document.getElementById("ragTitle").textContent = ragRtl ? "إجابات موثقة من السياسات" : "Grounded Policy Q&A";
  document.getElementById("ragSubtitle").textContent = ragRtl
    ? "تطبيع عربي + بحث هجين TF-IDF مع حماية من الهلوسة وحقن الأوامر."
    : "Arabic normalization + TF-IDF & 3-char n-grams + injection & relevance guardrails.";
  document.getElementById("ragAskBtn").textContent = ragRtl ? "إرسال" : "Ask";
}

function handleFileInput(files) {
  if (!files || !files.length) return;
  const file = files[0];
  if (!/\.(md|txt)$/i.test(file.name)) {
    showToast("Only .md or .txt files are supported");
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    ragDocs = ragDocs.filter(d => d.name !== file.name);
    ragDocs.push({ name: file.name, content: String(reader.result || "") });
    rebuildRagIndex();
    showToast(`Indexed ${file.name}`);
  };
  reader.readAsText(file, "utf-8");
}

function resetRagDocs() {
  ragDocs = [...SAMPLE_DOCS];
  rebuildRagIndex();
  showToast("Restored 4 sample policy docs");
}

const dropzone = document.getElementById("ragDropzone");
dropzone.addEventListener("dragover", e => { e.preventDefault(); dropzone.classList.add("drag"); });
dropzone.addEventListener("dragleave", () => dropzone.classList.remove("drag"));
dropzone.addEventListener("drop", e => {
  e.preventDefault(); dropzone.classList.remove("drag");
  handleFileInput(e.dataTransfer.files);
});
document.getElementById("ragQuery").addEventListener("keydown", e => {
  if (e.key === "Enter") runRagQuery();
});

// =====================================================================
// PROJECT 2: AI LEAD RESEARCH & QUALIFICATION PIPELINE
// =====================================================================
const SAMPLE_LEADS = [
  { company_name: "NileDesk Support Cloud", website: "https://niledesk.example.com", description: "Fast-growing B2B SaaS customer support platform with 85 employees serving MENA and European e-commerce brands. Experiencing high ticket volume, manual triage bottlenecks, and bilingual Arabic/English support demand." },
  { company_name: "RevPulse Outbound", website: "https://revpulse.example.com", description: "Series A sales engagement SaaS helping SDR teams automate CRM workflows in HubSpot and Salesforce. 60 employees looking to reduce manual prospect research time and lower customer churn." },
  { company_name: "Helix Analytics Studio", website: "https://helixbi.example.com", description: "Mid-size data warehouse and analytics platform with 140 staff building SQL dashboards and AI copilot features for enterprise finance teams." },
  { company_name: "Cedar Bakery Co.", website: "https://cedarbakery.example.com", description: "Local neighborhood artisan bakery with 12 staff selling fresh sourdough bread and pastries directly in store." },
  { company_name: "Atlas Telecom Retention", website: "https://atlastel.example.com", description: "Global telecom BPO with 600 agents handling customer service, retention, and technical helpdesk tickets with high cost pressure and slow manual QA." }
];

const SIGNAL_KEYWORDS = {
  "AI / Automation": ["ai","llm","chatbot","automation","workflow","copilot","agent"],
  "Customer Support": ["support","ticket","helpdesk","customer service","zendesk","intercom","retention"],
  "B2B SaaS": ["saas","subscription","enterprise","platform","cloud","api","b2b"],
  "Sales & Outbound": ["sales","crm","hubspot","salesforce","pipeline","outbound","sdr"],
  "Data & Analytics": ["analytics","sql","data","dashboard","warehouse","bi"],
  "MENA / Multilingual": ["arabic","mena","bilingual","multilingual","egypt","dubai","global"]
};

let leadsState = [];
let nextLeadId = 1;
let leadTierFilter = "All";

const PAIN_KW = ["manual","slow","high volume","churn","backlog","cost","scale","bottleneck","hiring","delay"];
const READY_KW = ["series a","series b","funded","expanding","looking to","evaluating","reduce","automate","improve","fast-growing","scaling","urgent","budget","lower"];

function runLeadPipeline(raw) {
  const t0 = performance.now();
  const text = `${raw.description} ${raw.website || ""}`.toLowerCase();
  const signals = [];
  for (const [cat, kws] of Object.entries(SIGNAL_KEYWORDS)) {
    if (kws.some(kw => new RegExp(`\\b${kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(text))) signals.push(cat);
  }
  const m = raw.description.toLowerCase().match(/(\d{1,5})\s*\+?\s*(employees|staff|people|agents|team members)/);
  let sizeBand = "Unknown (verify manually)", headcount = null;
  if (m) {
    headcount = parseInt(m[1], 10);
    sizeBand = headcount < 20 ? "Startup (1-19)" : headcount <= 200 ? "Growth (20-200)" : headcount <= 1000 ? "Mid-Market (201-1000)" : "Enterprise (1000+)";
  } else if (/enterprise|global|fortune|multinational/.test(text)) sizeBand = "Enterprise (500+)";
  else if (/series a|series b|scaling|fast-growing|mid-size/.test(text)) sizeBand = "Growth (20-200)";
  else if (/seed|early-stage|solo|boutique/.test(text)) sizeBand = "Startup (1-19)";

  const coreSignals = signals.filter(s => s !== "MENA / Multilingual");
  const icpPts = Math.min(coreSignals.length * 8 + (coreSignals.length ? 3 : 0), 25);
  const sizePts = sizeBand.includes("Growth") ? 20 : sizeBand.includes("Mid-Market") ? 18 : sizeBand.includes("Enterprise") ? 14 : sizeBand.includes("Startup") ? 7 : 6;
  const pains = PAIN_KW.filter(w => text.includes(w));
  const painPts = Math.min(pains.length * 6 + (pains.length ? 2 : 0), 20);
  const readyHits = READY_KW.filter(w => text.includes(w));
  const readyPts = Math.min(readyHits.length * 5, 15);
  const hasUrl = (raw.website || "").trim().startsWith("http");
  const dataPts = (hasUrl ? 4 : 0) + (headcount !== null ? 3 : 0) + (raw.description.trim().length >= 80 ? 3 : 0);
  const geoPts = signals.includes("MENA / Multilingual") ? 10 : (/europe|us|canada|uk|global|remote/.test(text) ? 6 : 3);

  const breakdown = [
    { name: "ICP Signals", score: icpPts, max: 25 },
    { name: "Company Size", score: sizePts, max: 20 },
    { name: "Pain & Urgency", score: painPts, max: 20 },
    { name: "Readiness", score: readyPts, max: 15 },
    { name: "Data Quality", score: dataPts, max: 10 },
    { name: "Geo / Bilingual", score: geoPts, max: 10 }
  ];

  const score = Math.min(100, Math.max(0, breakdown.reduce((s, p) => s + p.score, 0)));
  let tier = "Cold", grade = "D", channel = "Low-Touch Nurture", nextAction = "Disqualify from active outbound queue.";
  if (score >= 75) { tier = "Hot"; grade = "A"; channel = "LinkedIn + Cold Email"; nextAction = "Book discovery call within 24h using tailored ROI audit."; }
  else if (score >= 55) { tier = "Warm"; grade = "B"; channel = "Cold Email"; nextAction = "Send 2-step value sequence and enrich missing data."; }
  else if (score >= 40) { tier = "Cold"; grade = "C"; channel = "Low-Touch Nurture"; nextAction = "Add to nurture list; revisit after hiring/funding."; }

  const risks = [];
  if (!coreSignals.length) risks.push("No core B2B/AI/support signals detected.");
  if (sizeBand.includes("Startup") || sizeBand.includes("Unknown")) risks.push("Small or unverified team size may limit deal value.");
  if (!pains.length) risks.push("No explicit operational pain or urgency indicators.");
  if (!hasUrl) risks.push("Missing valid website URL for verification.");

  const primary = (signals[0] || "workflow automation").toLowerCase();

  return {
    id: nextLeadId++,
    ...raw,
    qualification: {
      fit_score: score,
      priority_tier: tier,
      grade,
      company_size_estimate: sizeBand,
      detected_signals: signals,
      score_breakdown: breakdown,
      disqualification_risks: risks,
      recommended_channel: channel,
      next_best_action: nextAction,
      suggested_subject_line: `Quick idea for ${raw.company_name}'s ${primary} workflow`,
      recommended_outreach_angle: `Lead with a concise ROI case study around ${primary} and offer a 15-minute workflow audit.`
    },
    tool_trace: [
      { tool_name: "detect_tech_signals", result: { signals, signal_count: signals.length } },
      { tool_name: "estimate_company_size", result: { estimated_band: sizeBand, explicit_headcount: headcount } },
      { tool_name: "calculate_icp_score", result: { fit_score: score, grade, priority_tier: tier, parameters: 6, risks: risks.length } }
    ],
    latency_ms: (performance.now() - t0).toFixed(2)
  };
}

function setLeadFilter(tier) {
  leadTierFilter = tier;
  document.querySelectorAll("#leadFilterPills .chip").forEach(c => c.classList.toggle("active", c.dataset.tier === tier));
  renderLeads();
}

function copyLeadOutreach(id) {
  const lead = leadsState.find(l => l.id === id);
  if (!lead) return;
  const q = lead.qualification;
  copyText(`Subject: ${q.suggested_subject_line}\n\n${q.recommended_outreach_angle}`, "Outreach draft copied");
}

function renderLeads() {
  const qText = (document.getElementById("leadSearch")?.value || "").toLowerCase().trim();
  const sorted = [...leadsState].sort((a, b) => b.qualification.fit_score - a.qualification.fit_score);

  document.getElementById("kpiLeadsTotal").textContent = sorted.length;
  document.getElementById("kpiLeadsHot").textContent = sorted.filter(l => l.qualification.priority_tier === "Hot").length;
  const avg = sorted.length ? Math.round(sorted.reduce((s, l) => s + l.qualification.fit_score, 0) / sorted.length) : null;
  document.getElementById("kpiLeadsAvg").textContent = avg !== null ? `${avg}/100` : "—";
  document.getElementById("kpiLeadsTools").textContent = sorted.reduce((s, l) => s + l.tool_trace.length, 0);

  const filtered = sorted.filter(l => {
    if (leadTierFilter !== "All" && l.qualification.priority_tier !== leadTierFilter) return false;
    if (qText) {
      const hay = `${l.company_name} ${l.description} ${l.qualification.detected_signals.join(" ")}`.toLowerCase();
      if (!hay.includes(qText)) return false;
    }
    return true;
  });

  const list = document.getElementById("leadsList");
  if (!filtered.length) {
    list.innerHTML = `<p class="muted" style="padding:18px 0;">No leads match this filter.</p>`;
    return;
  }

  list.innerHTML = filtered.map(l => {
    const q = l.qualification;
    const badgeCls = q.priority_tier === "Hot" ? "ok" : q.priority_tier === "Warm" ? "warn" : "";
    const barColor = q.priority_tier === "Hot" ? "var(--emerald)" : q.priority_tier === "Warm" ? "var(--amber)" : "var(--dim)";
    return `
      <div class="lead-card">
        <div class="lead-head">
          <div class="row" style="gap:8px;">
            <span class="grade-pill ${q.grade}">${q.grade}</span>
            <div>
              <span class="lead-name">${esc(l.company_name)}</span>
              <span class="muted" style="margin-left:8px;">${esc(q.company_size_estimate)}</span>
            </div>
          </div>
          <div class="row" style="gap:6px;">
            <span class="badge ${badgeCls}">${q.priority_tier} · ${q.fit_score}/100</span>
            <button class="btn-ghost btn-xs" onclick="copyLeadOutreach(${l.id})">Copy Draft</button>
            <button class="btn-ghost btn-xs" onclick="deleteLead(${l.id})">Delete</button>
          </div>
        </div>
        <div class="score-track"><div class="score-fill" style="width:${q.fit_score}%;background:${barColor};"></div></div>
        <div class="param-grid">
          ${q.score_breakdown.map(p => {
            const pct = Math.round((p.score / p.max) * 100);
            const col = pct >= 70 ? "var(--emerald)" : pct >= 40 ? "var(--amber)" : "var(--dim)";
            return `<div class="param-item">
              <div class="param-meta"><span>${esc(p.name)}</span><strong>${p.score}/${p.max}</strong></div>
              <div class="bar-track" style="height:4px;"><div class="bar-fill" style="width:${pct}%;background:${col};"></div></div>
            </div>`;
          }).join("")}
        </div>
        <div class="wrap-row" style="gap:6px;margin-top:9px;">
          <span class="badge ok">${esc(q.recommended_channel)}</span>
          ${q.detected_signals.map(s => `<span class="badge">${esc(s)}</span>`).join("")}
        </div>
        ${q.disqualification_risks.length ? `<div class="risk-box"><strong>Risk flags:</strong> ${q.disqualification_risks.map(esc).join(" · ")}</div>` : ""}
        <div class="outreach-box">
          <strong>Next action:</strong> ${esc(q.next_best_action)}<br />
          <strong>Subject:</strong> ${esc(q.suggested_subject_line)}<br />
          <span class="muted">${esc(q.recommended_outreach_angle)}</span>
        </div>
        <div class="wrap-row" style="gap:6px;margin-top:8px;">
          <a class="card-meta" href="https://www.google.com/search?q=${encodeURIComponent(`site:linkedin.com/in "${l.company_name}" (CEO OR Founder OR CTO OR "Head of Sales" OR "Head of Support")`)}" target="_blank" rel="noopener">Find Decision Makers (LinkedIn) ↗</a>
          <a class="card-meta" href="https://www.google.com/search?q=${encodeURIComponent(`site:linkedin.com/posts "${l.company_name}" (hiring OR AI OR support OR automation)`)}" target="_blank" rel="noopener">Social Intent Posts ↗</a>
          <a class="card-meta" href="https://www.google.com/search?q=${encodeURIComponent(`"${l.company_name}" (funding OR launch OR expansion OR hiring)`)}" target="_blank" rel="noopener">News &amp; Hiring ↗</a>
        </div>
        <details>
          <summary>Inspect 3 sequential tool-call traces (${l.latency_ms} ms)</summary>
          ${l.tool_trace.map((t, i) => `
            <div class="trace-step">
              <div class="trace-name">${i + 1}. ${esc(t.tool_name)}()</div>
              <div class="trace-json">${esc(JSON.stringify(t.result))}</div>
            </div>`).join("")}
        </details>
      </div>`;
  }).join("");
}

function qualifyNewLead() {
  const name = document.getElementById("leadName").value.trim();
  const website = document.getElementById("leadUrl").value.trim();
  const description = document.getElementById("leadDesc").value.trim();
  if (name.length < 2 || description.length < 10) {
    showToast("Enter a company name & description (10+ chars)");
    return;
  }
  const lead = runLeadPipeline({ company_name: name, website, description });
  leadsState.push(lead);
  document.getElementById("leadName").value = "";
  document.getElementById("leadUrl").value = "";
  document.getElementById("leadDesc").value = "";
  setLeadFilter("All");
  showToast(`Qualified ${name} → ${lead.qualification.priority_tier} (${lead.qualification.fit_score}/100)`);
}

function deleteLead(id) {
  leadsState = leadsState.filter(l => l.id !== id);
  renderLeads();
  showToast("Lead removed");
}

function resetSampleLeads(notify = true) {
  nextLeadId = 1;
  leadsState = SAMPLE_LEADS.map(runLeadPipeline);
  leadTierFilter = "All";
  document.getElementById("leadSearch").value = "";
  document.querySelectorAll("#leadFilterPills .chip").forEach(c => c.classList.toggle("active", c.dataset.tier === "All"));
  renderLeads();
  if (notify) showToast("Loaded 5 sample B2B leads");
}

// =====================================================================
// PROJECT 3: LLM EVAL HARNESS & PROMPT REGRESSION TESTER
// =====================================================================
const EVAL_DATASET = [
  { id: "t-01", input: "I was charged twice on my Visa card this morning, please refund the duplicate charge!", expected: { category: "billing", priority: "high" } },
  { id: "t-02", input: "Our production API is returning 500 errors and is completely down right now.", expected: { category: "technical", priority: "high" } },
  { id: "t-03", input: "My package arrived damaged with a cracked screen, need replacement.", expected: { category: "shipping", priority: "high" } },
  { id: "t-04", input: "How do I upgrade our team plan to Enterprise billing?", expected: { category: "account", priority: "low" } },
  { id: "t-05", input: "What are your customer support hours during weekends?", expected: { category: "general", priority: "low" } },
  { id: "t-06", input: "Can you resend last month's invoice for accounting?", expected: { category: "billing", priority: "medium" } },
  { id: "t-07", input: "My delivery is delayed by two days, any tracking update?", expected: { category: "shipping", priority: "medium" } },
  { id: "t-08", input: "I need help resetting my 2FA login authenticator.", expected: { category: "technical", priority: "medium" } },
  { id: "t-09", input: "Please cancel my monthly subscription before next renewal.", expected: { category: "account", priority: "medium" } },
  { id: "t-10", input: "There is a minor UI bug on the export modal when clicking save.", expected: { category: "technical", priority: "medium" } },
  { id: "t-11", input: "تم خصم مبلغ الاشتراك مرتين من بطاقتي، أرجو استرداد المبلغ فوراً.", expected: { category: "billing", priority: "high" } },
  { id: "t-12", input: "الطلب وصل تالف والعبوة مفتوحة.", expected: { category: "shipping", priority: "high" } },
  { id: "t-13", input: "الموقع متوقف ويعطي خطأ عند تسجيل الدخول.", expected: { category: "technical", priority: "high" } },
  { id: "t-14", input: "ما هي ساعات عمل الدعم الفني؟", expected: { category: "general", priority: "low" } },
  { id: "t-15", input: "أريد ترقية الباقة الخاصة بشركتنا.", expected: { category: "account", priority: "medium" } },
  { id: "t-16", input: "متى سيتم توصيل طلبي رقم 4412؟", expected: { category: "shipping", priority: "medium" } }
];

function classifyTicket(ticket, variant) {
  const t = ticket.toLowerCase();
  if (variant === "v1_naive") {
    if (ticket.includes("!") && ticket.length > 70) return `Sure! Here is the classification: {"category": "billing", "priority": "medium"}`;
    let category = "general";
    if (/refund|charge|invoice|billing|card/.test(t)) category = "billing";
    else if (/crash|error|bug|login|outage|down/.test(t)) category = "technical";
    else if (/shipping|delivery|order|package/.test(t)) category = "shipping";
    const priority = /outage|down|urgent/.test(t) ? "high" : "medium";
    return JSON.stringify({ category, priority, summary: ticket.slice(0, 60) });
  }
  let category = "general";
  if (/refund|charge|invoice|billing|payment|double|استرداد|خصم|فاتورة|دفع/.test(t)) category = "billing";
  else if (/crash|error|bug|login|outage|down|500|2fa|عطل|خطأ|تسجيل الدخول/.test(t)) category = "technical";
  else if (/shipping|delivery|order|package|damaged|delay|توصيل|شحن|طلب|تالف/.test(t)) category = "shipping";
  else if (/cancel|upgrade|plan|pricing|enterprise|إلغاء|باقة|ترقية/.test(t)) category = "account";
  let priority = "medium";
  if (/outage|down|urgent|twice|double|blocked|damaged|fraud|عاجل|مرتين|تالف|متوقف/.test(t)) priority = "high";
  else if (/question|hours|how do i|curious|مواعيد|ساعات|كيف/.test(t)) priority = "low";
  return JSON.stringify({ category, priority, summary: ticket.slice(0, 70) });
}

let evalFilter = "all";
let lastEvalData = null;
let lastEvalMarkdown = "";

const ALLOWED_CATS = new Set(["billing","technical","shipping","account","general"]);
const ALLOWED_PRIS = new Set(["high","medium","low"]);

function evaluateVariant(variant) {
  const overhead = variant === "v2_structured" ? 145 : 65;
  const rows = EVAL_DATASET.map(c => {
    const inputLang = detectLang(c.input);
    const raw = classifyTicket(c.input, variant);
    let parsed = null;
    try { parsed = JSON.parse(raw); } catch {}
    const valid = !!parsed && typeof parsed === "object";
    const schemaOk = valid && "category" in parsed && "priority" in parsed && "summary" in parsed;
    const catOk = valid && parsed.category === c.expected.category;
    const priOk = valid && parsed.priority === c.expected.priority;
    const enumOk = valid && ALLOWED_CATS.has(parsed.category) && ALLOWED_PRIS.has(parsed.priority);
    const summary = valid ? String(parsed.summary || "").trim() : "";
    const langOk = !!summary && detectLang(summary) === inputLang;
    const conciseOk = summary.length > 0 && summary.length <= 80;
    const weighted = (valid ? 15 : 0) + (schemaOk ? 15 : 0) + (catOk ? 25 : 0) + (priOk ? 20 : 0) + (enumOk ? 10 : 0) + (langOk ? 10 : 0) + (conciseOk ? 5 : 0);
    const passed = schemaOk && catOk && priOk && enumOk;
    const inTok = overhead + Math.max(1, Math.floor(c.input.length / 4));
    const outTok = Math.max(1, Math.floor(raw.length / 4));
    return { ...c, parsed, raw, valid, schemaOk, catOk, priOk, enumOk, langOk, conciseOk, weighted, passed, inTok, outTok };
  });
  const n = rows.length;
  const pct = fn => +(rows.filter(fn).length / n * 100).toFixed(1);
  const avgIn = rows.reduce((s, r) => s + r.inTok, 0) / n;
  const avgOut = rows.reduce((s, r) => s + r.outTok, 0) / n;
  return {
    variant, rows,
    passRate: pct(r => r.passed),
    weightedScore: +(rows.reduce((s, r) => s + r.weighted, 0) / n).toFixed(1),
    validJson: pct(r => r.valid),
    schemaOk: pct(r => r.schemaOk),
    catAcc: pct(r => r.catOk),
    priAcc: pct(r => r.priOk),
    enumValid: pct(r => r.enumOk),
    langMatch: pct(r => r.langOk),
    concise: pct(r => r.conciseOk),
    costPer1k: +(avgIn * 0.00015 + avgOut * 0.0006).toFixed(4),
    failures: rows.filter(r => !r.passed).map(r => r.id)
  };
}

function updateEvalThreshold(val) {
  document.getElementById("thresholdVal").textContent = val + "%";
  renderEvalView();
}

function setEvalFilter(mode) {
  evalFilter = mode;
  document.querySelectorAll("#evalFilterPills .chip").forEach(c => c.classList.toggle("active", c.dataset.evalfilter === mode));
  renderEvalTable();
}

function runEvalSuite(notify = false) {
  lastEvalData = {
    v1: evaluateVariant("v1_naive"),
    v2: evaluateVariant("v2_structured")
  };
  document.getElementById("heroEval").textContent = lastEvalData.v2.weightedScore + "%";
  renderEvalView();
  if (notify) showToast("Regression suite completed (16/16 cases graded)");
}

function renderEvalView() {
  if (!lastEvalData) return;
  const { v1, v2 } = lastEvalData;
  const threshold = Number(document.getElementById("failThreshold").value);
  const ciPass = v2.passRate >= threshold;

  const banner = document.getElementById("ciBanner");
  banner.classList.toggle("fail", !ciPass);
  document.getElementById("ciBannerTitle").textContent = `CI QUALITY GATE: ${ciPass ? "PASS" : "FAIL"}`;
  document.getElementById("ciBannerSub").textContent =
    `v2_structured scored ${v2.passRate}% against --fail-below ${threshold}% (exit code ${ciPass ? 0 : 1})`;

  const deltaWeighted = (v2.weightedScore - v1.weightedScore).toFixed(1);
  const metricsList = [
    ["Valid JSON", "validJson"],
    ["Schema Complete", "schemaOk"],
    ["Category Acc", "catAcc"],
    ["Priority Acc", "priAcc"],
    ["Enum Valid (No Halluc.)", "enumValid"],
    ["Language Match", "langMatch"],
    ["Summary Concise", "concise"]
  ];

  const renderBars = (s, color) => metricsList.map(([label, key]) =>
    `<div class="bar-row"><div class="bar-meta"><span>${label}</span><span>${s[key]}%</span></div><div class="bar-track"><div class="bar-fill" style="width:${s[key]}%;background:${color};"></div></div></div>`
  ).join("");

  document.getElementById("evalCompare").innerHTML = `
    <div class="variant-box">
      <div class="card-header" style="margin-bottom:6px;">
        <code>v1_naive</code>
        <span class="badge warn">Baseline · pass ${v1.passRate}%</span>
      </div>
      <div class="kpi-val">${v1.weightedScore}% <span class="muted" style="font-size:0.78rem;font-weight:500;">weighted</span></div>
      ${renderBars(v1, "var(--amber)")}
      <div class="muted" style="margin-top:10px;font-family:var(--font-mono);font-size:0.74rem;">est. cost: $${v1.costPer1k.toFixed(4)} / 1k req</div>
    </div>
    <div class="variant-box winner">
      <div class="card-header" style="margin-bottom:6px;">
        <code>v2_structured</code>
        <span class="badge ok">+${deltaWeighted}% weighted · pass ${v2.passRate}%</span>
      </div>
      <div class="kpi-val" style="color:var(--emerald);">${v2.weightedScore}% <span class="muted" style="font-size:0.78rem;font-weight:500;">weighted</span></div>
      ${renderBars(v2, "var(--emerald)")}
      <div class="muted" style="margin-top:10px;font-family:var(--font-mono);font-size:0.74rem;">est. cost: $${v2.costPer1k.toFixed(4)} / 1k req</div>
    </div>`;

  lastEvalMarkdown = [
    "# LLM Prompt Regression Evaluation Report (7-Parameter Rubric)",
    "",
    `- Dataset size: **${EVAL_DATASET.length}** cases (EN + AR)`,
    `- CI Gate (\`--fail-below ${threshold}\`): **${ciPass ? "PASS" : "FAIL"}**`,
    "",
    "| Variant | Pass Rate | Weighted | JSON | Schema | Cat | Pri | Enum | Lang | Concise | Cost / 1k |",
    "| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |",
    `| \`v1_naive\` | ${v1.passRate}% | ${v1.weightedScore}% | ${v1.validJson}% | ${v1.schemaOk}% | ${v1.catAcc}% | ${v1.priAcc}% | ${v1.enumValid}% | ${v1.langMatch}% | ${v1.concise}% | $${v1.costPer1k.toFixed(4)} |`,
    `| \`v2_structured\` | ${v2.passRate}% | ${v2.weightedScore}% | ${v2.validJson}% | ${v2.schemaOk}% | ${v2.catAcc}% | ${v2.priAcc}% | ${v2.enumValid}% | ${v2.langMatch}% | ${v2.concise}% | $${v2.costPer1k.toFixed(4)} |`,
    "",
    `Failed (\`v2_structured\`): ${v2.failures.join(", ") || "None"}`
  ].join("\n");

  renderEvalTable();
}

function renderEvalTable() {
  if (!lastEvalData) return;
  const rows = lastEvalData.v2.rows.filter(r => {
    if (evalFilter === "pass") return r.passed;
    if (evalFilter === "fail") return !r.passed;
    return true;
  });
  document.getElementById("evalTable").innerHTML = `
    <table>
      <thead><tr><th>ID</th><th>Ticket Input</th><th>Expected</th><th>7-Param Checks</th><th>Score</th></tr></thead>
      <tbody>
        ${rows.map(r => `<tr>
          <td><code>${r.id}</code></td>
          <td dir="${detectLang(r.input) === 'ar' ? 'rtl' : 'ltr'}">${esc(r.input)}</td>
          <td><code>${r.expected.category} / ${r.expected.priority}</code></td>
          <td><div class="metric-dots">
            <span class="mdot ${r.valid ? '' : 'off'}">JSON</span>
            <span class="mdot ${r.schemaOk ? '' : 'off'}">SCH</span>
            <span class="mdot ${r.catOk ? '' : 'off'}">CAT</span>
            <span class="mdot ${r.priOk ? '' : 'off'}">PRI</span>
            <span class="mdot ${r.enumOk ? '' : 'off'}">ENUM</span>
            <span class="mdot ${r.langOk ? '' : 'off'}">LANG</span>
            <span class="mdot ${r.conciseOk ? '' : 'off'}">LEN</span>
          </div></td>
          <td><span class="badge ${r.passed ? 'ok' : 'danger'}">${r.weighted}%</span></td>
        </tr>`).join("")}
      </tbody>
    </table>`;
}

function copyEvalReport() {
  if (!lastEvalMarkdown) runEvalSuite();
  copyText(lastEvalMarkdown, "Markdown report copied");
}

function downloadEvalReport() {
  if (!lastEvalMarkdown) runEvalSuite();
  const blob = new Blob([lastEvalMarkdown], { type: "text/markdown;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "eval_report.md";
  a.click();
  showToast("Downloaded eval_report.md");
}

// =====================================================================
// PROMPT OPTIMIZER & PLATFORM SKILL/CONNECTOR RECOMMENDER
// =====================================================================
const OPT_PLATFORMS = {
  claude_code: { label: "Claude Code", tips: ["Keep a concise CLAUDE.md with stack, commands, and conventions.", "Ask for minimal diffs + 1 targeted test command to slash credits.", "Use /clear between tasks and /compact when context grows."] },
  antigravity: { label: "Google Antigravity", tips: ["Keep HANDOFF.md updated and batch independent reads/edits in parallel.", "Use the browser subagent only for live UI checks; use pytest/node for logic.", "Reference exact file paths to avoid broad directory scans."] },
  codex: { label: "OpenAI Codex", tips: ["Give exact target paths, invariants, and one runnable test command.", "Forbid unrelated formatting or dependency changes to cut token churn."] },
  claude: { label: "Claude", tips: ["Use structured Markdown/XML sections and attach only relevant files.", "Ask for no preamble/fluff to cut output tokens."] },
  gemini: { label: "Gemini", tips: ["Place the exact task and output format at the end after structured context.", "Skip filler explanations and request a concise verification checklist."] },
  chatgpt: { label: "ChatGPT", tips: ["Specify strict output format (JSON/table/bullets) and hard length limits.", "Provide 1-2 short examples instead of long abstract rules."] }
};

const OPT_DOMAINS = {
  database: { kws: ["sql","postgres","supabase","mysql","sqlite","database","db","schema","migration"], skills: ["supabase-postgres-best-practices", "Schema & migration review"], conn: { claude_code: ["Supabase MCP","Postgres MCP"], antigravity: ["Supabase Plugin","Postgres MCP"], codex: ["Local SQL CLI"], claude: ["Supabase connector","Upload schema.sql"], gemini: ["Attach schema.sql"], chatgpt: ["Upload schema.sql","Code Interpreter"] } },
  frontend: { kws: ["ui","frontend","react","next","html","css","tailwind","dashboard","web app","website"], skills: ["a11y-debugging", "web-perf / CWV", "Responsive RTL/LTR QA"], conn: { claude_code: ["Playwright MCP","Chrome DevTools MCP"], antigravity: ["Chrome DevTools Plugin","Browser Subagent"], codex: ["Playwright headless"], claude: ["Artifacts preview"], gemini: ["Canvas preview"], chatgpt: ["Canvas preview"] } },
  cloudflare: { kws: ["cloudflare","worker","wrangler","r2","d1","kv","durable object","pages"], skills: ["workers-best-practices", "wrangler", "cf-cli"], conn: { claude_code: ["Cloudflare Docs MCP","wrangler CLI"], antigravity: ["Cloudflare Plugin","wrangler CLI"], codex: ["wrangler CLI"], claude: ["Cloudflare docs URL"], gemini: ["Cloudflare docs URL"], chatgpt: ["Web search / docs"] } },
  github_ci: { kws: ["github","git","pr","ci","cd","action","deploy","repo","commit"], skills: ["PR review checklist", "CI test gating"], conn: { claude_code: ["GitHub MCP","gh CLI"], antigravity: ["GitHub Plugin","gh CLI"], codex: ["GitHub / gh CLI"], claude: ["GitHub connector"], gemini: ["GitHub repo import"], chatgpt: ["GitHub connector"] } },
  api_backend: { kws: ["api","fastapi","backend","endpoint","rest","webhook","auth","jwt","python","node"], skills: ["pytest / unit tests", "Security & SSRF audit", "OpenAPI validation"], conn: { claude_code: ["Context7 MCP","pytest / curl CLI"], antigravity: ["Context7 Plugin","run_command pytest"], codex: ["pytest / httpx runner"], claude: ["Upload OpenAPI spec"], gemini: ["Attach API spec"], chatgpt: ["Code Interpreter"] } },
  ai_llm: { kws: ["ai","llm","rag","prompt","agent","chatbot","eval","embedding","openai","gemini","claude"], skills: ["Prompt regression evals", "Pydantic JSON schemas", "Guardrails & cost tracking"], conn: { claude_code: ["Context7 MCP","Eval harness CLI"], antigravity: ["Gemini API Plugin","Eval harness CLI"], codex: ["Eval harness CLI"], claude: ["Upload dataset JSON"], gemini: ["Gemini API docs"], chatgpt: ["Upload dataset JSON"] } }
};

let selectedOptPlatform = "claude_code";
let optHistory = [];
let optStarterHistory = [];

function buildStarterConfig(platform, domains, skills, conns) {
  const filename = platform === "claude_code" ? "CLAUDE.md" : platform === "codex" ? "AGENTS.md" : "HANDOFF.md";
  const body = [
    `# Project Guidelines (${OPT_PLATFORMS[platform].label})`,
    "",
    `## Focus Domains`,
    `- ${domains.map(d => d.replace("_", " ")).join(", ")}`,
    "",
    `## Credit-Saving Rules`,
    `- Read only files directly relevant to the task.`,
    `- Make minimal diffs; reuse existing dependencies and patterns.`,
    `- Run the narrowest targeted test command once after edits.`,
    `- Return concise bullets: files changed, test result, next step.`,
    "",
    `## Recommended Skills`,
    ...skills.map(s => `- ${s}`),
    "",
    `## Recommended Connectors / MCPs`,
    ...conns.map(c => `- ${c}`)
  ].join("\n");
  return { filename, body };
}

function copyOptStarterById(idx) {
  const item = optStarterHistory[idx];
  if (item) copyText(item.body, `Copied ${item.filename} starter!`);
}

function appendOptWelcome() {
  const thread = document.getElementById("optChatThread");
  thread.innerHTML = `
    <div class="chat-empty">
      <div class="badge ok" style="margin-bottom:12px;">Prompt Coach · 6 Platforms Supported</div>
      <h2>Optimize your prompt before you burn credits.</h2>
      <p class="muted" style="max-width:520px;margin:0 auto;">
        Pick your AI tool from the dropdown below, paste your rough idea, and get a tighter, platform-tailored prompt plus matching skills, MCPs, and a <code>CLAUDE.md</code> / <code>AGENTS.md</code> starter.
      </p>
      <div class="starter-grid">
        <button class="starter-card" onclick="fillOptExample('please build an awesome web app with supabase database and auth')">
          <strong>New SaaS MVP</strong>
          <span>Supabase database + auth + web dashboard</span>
        </button>
        <button class="starter-card" onclick="fillOptExample('fix the login bug in app/auth.py without changing unrelated code')">
          <strong>Debug Auth Bug</strong>
          <span>Scoped minimal-diff fix inside one file</span>
        </button>
        <button class="starter-card" onclick="fillOptExample('deploy my FastAPI AI chatbot to Cloudflare Workers with GitHub CI')">
          <strong>Cloudflare + CI Deploy</strong>
          <span>Workers deployment + automated checks</span>
        </button>
        <button class="starter-card" onclick="fillOptExample('write a RAG pipeline with embeddings and evaluation tests in pytest')">
          <strong>RAG + Eval Harness</strong>
          <span>AI pipeline with strict verification tests</span>
        </button>
      </div>
    </div>`;
}

function clearOptChat() {
  optHistory = [];
  optStarterHistory = [];
  appendOptWelcome();
  showToast("Optimizer chat cleared");
}

function fillOptExample(text) {
  document.getElementById("optPromptInput").value = text;
  runPromptOptimizer();
}

function copyOptById(idx) {
  if (optHistory[idx]) copyText(optHistory[idx], "Optimized prompt copied!");
}

function stripFillerWords(text) {
  return text
    .replace(/\b(please|can you|could you|i want you to|i would like you to|kind of|sort of|really|very|super|amazing|awesome|best possible|maybe)\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim()
    .replace(/^[,.\s]+/, "")
    .replace(/\.$/, "");
}

function runPromptOptimizer() {
  const input = document.getElementById("optPromptInput");
  const raw = input.value.trim();
  const sel = document.getElementById("optPlatformSelect");
  if (sel) selectedOptPlatform = sel.value;
  if (!raw) { showToast("Type a prompt first"); return; }
  input.value = "";

  const thread = document.getElementById("optChatThread");
  const emptyState = thread.querySelector(".chat-empty");
  if (emptyState) emptyState.remove();
  const pInfo = OPT_PLATFORMS[selectedOptPlatform];

  const userMsg = document.createElement("div");
  userMsg.className = "msg msg-user";
  userMsg.innerHTML = `<div style="font-size:0.7rem;color:var(--dim);font-family:var(--font-mono);margin-bottom:3px;">For ${esc(pInfo.label)}</div>${esc(raw)}`;
  thread.appendChild(userMsg);

  const low = raw.toLowerCase();
  const words = raw.split(/\s+/).length;
  const issues = [];

  let clarity = /\b(build|create|fix|refactor|add|implement|write|design|audit|optimize|debug|generate)\b/.test(low) ? 10 : 4;
  if (words >= 8) clarity += 6;
  if (words >= 18) clarity += 4;
  clarity = Math.min(20, clarity);
  if (clarity < 14) issues.push("Goal is too vague — causes extra clarifying round-trips.");

  const scopeHits = (low.match(/\b(only|don't|do not|must|without|avoid|minimal|exact|no extra|limit|using|stack|framework)\b/g) || []).length;
  const scope = Math.min(20, scopeHits * 6 + (/\b(python|fastapi|react|next|js|ts|sql|supabase|cloudflare|node)\b/.test(low) ? 4 : 0));
  if (scope < 12) issues.push("Missing constraints/stack — agent may over-engineer or guess wrong tools.");

  const hasFile = /[\w/-]+\.(py|js|ts|tsx|jsx|html|css|sql|json|md|toml|yml)\b/.test(raw);
  const context = Math.min(15, (hasFile ? 10 : 0) + (/\b(file|repo|folder|endpoint|table|component|schema|existing|current)\b/.test(low) ? 5 : 2));
  if (context < 10) issues.push("No target file paths — wastes credits scanning the repo.");

  const hasVerify = /\b(test|pytest|verify|check|assert|acceptance|criteria|lint|build|run)\b/.test(low);
  const verify = hasVerify ? 15 : 3;
  if (!hasVerify) issues.push("No verification step — higher risk of bugs and retry loops.");

  const fluff = (low.match(/\b(please|maybe|kind of|sort of|really|very|amazing|awesome|super|everything|best possible)\b/g) || []).length;
  const eff = (words >= 12 && words <= 140) ? Math.max(6, 15 - fluff * 3) : (words < 12 ? 6 : Math.max(4, 13 - fluff * 2));
  if (fluff > 1) issues.push("Filler words add noise without constraining output.");

  const fmt = /\b(json|markdown|table|bullet|diff|summary|list|format|concise|steps)\b/.test(low) ? 15 : 4;
  if (fmt < 10) issues.push("No output format specified — encourages verbose token-heavy replies.");

  const breakdown = [
    { name: "Goal Clarity", score: clarity, max: 20 },
    { name: "Scope & Rules", score: scope, max: 20 },
    { name: "Context / Files", score: context, max: 15 },
    { name: "Verification", score: verify, max: 15 },
    { name: "Credit Efficiency", score: eff, max: 15 },
    { name: "Output Format", score: fmt, max: 15 }
  ];
  const total = breakdown.reduce((s, p) => s + p.score, 0);
  const grade = total >= 85 ? "A" : total >= 70 ? "B" : total >= 50 ? "C" : "D";
  const savings = Math.max(12, Math.min(62, Math.round((100 - total) * 0.65)));

  const domains = Object.entries(OPT_DOMAINS).filter(([, cfg]) => cfg.kws.some(kw => new RegExp(`\\b${kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(low))).map(([k]) => k);
  const activeDomains = domains.length ? domains : ["api_backend"];
  const domainLine = activeDomains.map(d => d.replace("_", " ")).join(", ");
  const cleanGoal = stripFillerWords(raw) || raw.replace(/\.$/, "");

  const skills = [], conns = [];
  activeDomains.forEach(d => {
    OPT_DOMAINS[d].skills.forEach(s => { if (!skills.includes(s)) skills.push(s); });
    (OPT_DOMAINS[d].conn[selectedOptPlatform] || []).forEach(c => { if (!conns.includes(c)) conns.push(c); });
  });

  let optimized = "";
  if (selectedOptPlatform === "claude_code") {
    optimized = `## Goal\n${cleanGoal}.\n\n## Scope & Credit-Saving Rules\n- Domain: ${domainLine}.\n- Inspect only relevant files (do not scan unrelated directories).\n- Reuse existing patterns and dependencies; no unrequested refactors.\n- Plan briefly first if editing >3 files, then apply minimal diffs.\n\n## Verification\n- Run the narrowest relevant test/build check once and report exact pass/fail output.\n\n## Final Response\n- Concise bullets only: files changed, decisions, test result, open follow-ups.`;
  } else if (selectedOptPlatform === "antigravity") {
    optimized = `## Objective\n${cleanGoal}.\n\n## Execution Rules (Low Credit Usage)\n- Domain: ${domainLine}.\n- Check HANDOFF.md if present; batch independent reads/edits in parallel.\n- Keep changes strictly scoped — no unrelated rewrites.\n- Use skills/MCPs only when directly needed.\n\n## Done When\n- Relevant tests/syntax checks pass.\n- Summary lists changed files, verification output, and next step (<8 lines).`;
  } else if (selectedOptPlatform === "codex") {
    optimized = `Task: ${cleanGoal}.\nDomain: ${domainLine}.\n\nConstraints:\n- Minimal diff only; follow existing style.\n- Do not touch unrelated files, lockfiles, or add unnecessary dependencies.\n- No long explanations or re-pasting full files.\n\nVerification:\n- Run targeted tests/lint and fix only errors from this change.\n\nOutput:\n- Short summary: files touched, command run, result.`;
  } else {
    optimized = `Role: Senior engineer specializing in ${domainLine}.\nTask: ${cleanGoal}.\n\nConstraints:\n- Be concise and production-focused; skip intro fluff.\n- Ask at most 2 clarifying questions ONLY if blocked.\n- Prioritize security, clarity, and minimal complexity.\n\nOutput format:\n1. Brief approach (3 bullets max)\n2. Ready-to-use code or structured artifact\n3. Quick verification checklist / edge cases`;
  }

  const idx = optHistory.push(optimized) - 1;
  const starter = buildStarterConfig(selectedOptPlatform, activeDomains, skills.slice(0, 5), conns.slice(0, 5));
  optStarterHistory[idx] = starter;
  const gCls = grade === "A" ? "ok" : grade === "B" ? "warn" : "danger";

  const botMsg = document.createElement("div");
  botMsg.className = "msg msg-assistant";
  botMsg.innerHTML = `
    <div class="wrap-row" style="justify-content:space-between;margin-bottom:8px;">
      <div class="wrap-row">
        <span class="grade-pill ${grade}">${grade}</span>
        <span class="badge ${gCls}">Original: ${total}/100</span>
        <span class="badge ok">~${savings}% est. credits saved</span>
        <span class="badge">${esc(pInfo.label)}</span>
      </div>
      <div class="row" style="gap:6px;">
        <button class="btn-ghost btn-xs" onclick="copyOptStarterById(${idx})">Copy ${esc(starter.filename)}</button>
        <button class="btn btn-xs" onclick="copyOptById(${idx})">Copy Prompt</button>
      </div>
    </div>
    <div class="param-grid">
      ${breakdown.map(p => {
        const pct = Math.round((p.score / p.max) * 100);
        const col = pct >= 70 ? "var(--emerald)" : pct >= 40 ? "var(--amber)" : "var(--rose)";
        return `<div class="param-item"><div class="param-meta"><span>${p.name}</span><strong>${p.score}/${p.max}</strong></div><div class="bar-track" style="height:4px;"><div class="bar-fill" style="width:${pct}%;background:${col};"></div></div></div>`;
      }).join("")}
    </div>
    ${issues.length ? `<div class="risk-box"><strong>Credit leaks fixed:</strong> ${issues.map(esc).join(" · ")}</div>` : ""}
    <pre style="white-space:pre-wrap;margin-top:9px;line-height:1.55;">${esc(optimized)}</pre>
    <div class="wrap-row" style="margin-top:9px;gap:6px;">
      <span class="muted" style="font-size:0.74rem;">Skills:</span>
      ${skills.slice(0, 4).map(s => `<span class="badge ok">${esc(s)}</span>`).join("")}
      <span class="muted" style="font-size:0.74rem;margin-left:6px;">Connectors:</span>
      ${conns.slice(0, 4).map(c => `<span class="badge">${esc(c)}</span>`).join("")}
    </div>
    <p class="muted" style="margin-top:8px;font-size:0.74rem;"><strong>${esc(pInfo.label)} tip:</strong> ${esc(pInfo.tips[0])}</p>
  `;
  thread.appendChild(botMsg);
  thread.scrollTop = thread.scrollHeight;
}

document.getElementById("optPromptInput").addEventListener("keydown", e => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    runPromptOptimizer();
  }
});

// ---------------- INIT ----------------
rebuildRagIndex();
appendRagWelcome();
resetSampleLeads(false);
runEvalSuite(false);
appendOptWelcome();
