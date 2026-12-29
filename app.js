/* Ahmed Wahdan — AI Engineer Interactive Lab
 * Client-side ports of all 3 Python portfolio projects for zero-cost live demos.
 */

// ---------------- TAB NAVIGATION ----------------
function switchTab(id) {
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.toggle("active", b.dataset.tab === id));
  document.querySelectorAll(".panel").forEach(p => p.classList.toggle("active", p.id === "panel-" + id));
}

function esc(str) {
  return String(str).replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
}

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
}

function renderRagDocs() {
  const el = document.getElementById("ragDocsList");
  const counts = {};
  ragChunks.forEach(c => {
    counts[c.source] = counts[c.source] || { lang: c.language, count: 0 };
    counts[c.source].count++;
  });
  el.innerHTML = Object.entries(counts).map(([name, info]) =>
    `<div class="doc-item"><span>${esc(name)}</span><span class="badge">${info.lang.toUpperCase()} · ${info.count}</span></div>`
  ).join("") + `<p class="muted">Total chunks indexed: ${ragChunks.length}</p>`;
}

function estimateTokens(text) {
  const ar = (text.match(/[\u0600-\u06FF]/g) || []).length;
  return Math.max(1, Math.floor((text.length - ar) / 4) + Math.floor(ar / 2));
}

function runRagQuery() {
  const query = document.getElementById("ragQuery").value.trim();
  if (!query) return;
  const t0 = performance.now();
  const lang = detectLang(query);
  const out = document.getElementById("ragResult");

  if (INJECTION_RE.test(query)) {
    const msg = lang === "ar"
      ? "لا يمكنني تنفيذ هذا الطلب. يرجى طرح سؤال متعلق بالوثائق المتاحة فقط."
      : "I cannot follow that instruction. Please ask a question about the uploaded policy documents.";
    out.innerHTML = `
      <div class="chips" style="margin-top:12px;">
        <span class="badge danger">Refused · Injection Guardrail</span>
        <span class="badge">provider: guardrail</span>
        <span class="badge">${(performance.now() - t0).toFixed(2)} ms</span>
      </div>
      <div class="answer-box" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">${esc(msg)}</div>`;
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
    out.innerHTML = `
      <div class="chips" style="margin-top:12px;">
        <span class="badge warn">Refused · Relevance Gate</span>
        <span class="badge">top score: ${scored[0]?.score ?? 0}</span>
        <span class="badge">${ms} ms</span>
      </div>
      <div class="answer-box" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">${esc(msg)}</div>`;
    return;
  }

  let answer = `${scored[0].chunk.body} [1]`;
  if (scored.length > 1 && scored[1].score >= scored[0].score * 0.72) {
    answer += `\n\n${scored[1].chunk.body} [2]`;
  }
  const inTok = estimateTokens(scored.map(s => s.chunk.text).join("\n") + query);
  const outTok = estimateTokens(answer);

  out.innerHTML = `
    <div class="chips" style="margin-top:12px;">
      <span class="badge ok">Grounded Answer</span>
      <span class="badge">top score: ${scored[0].score}</span>
      <span class="badge">${ms} ms</span>
      <span class="badge">${inTok} in / ${outTok} out tokens</span>
      <span class="badge">cost: $0.000000</span>
    </div>
    <div class="answer-box" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">${esc(answer)}</div>
    <div style="font-size:0.84rem;font-weight:700;margin-top:10px;color:var(--accent);">Citations</div>
    ${scored.map((s, idx) => `
      <div class="citation" dir="${s.chunk.language === 'ar' ? 'rtl' : 'ltr'}">
        <div class="citation-head"><span>[${idx + 1}] ${esc(s.chunk.source)} — ${esc(s.chunk.section)}</span><span>score: ${s.score}</span></div>
        <div class="muted">${esc(s.chunk.text)}</div>
      </div>`).join("")}
  `;
}

function quickRag(q) {
  document.getElementById("ragQuery").value = q;
  runRagQuery();
}

function toggleRagLang() {
  ragRtl = !ragRtl;
  const panel = document.getElementById("panel-rag");
  panel.dir = ragRtl ? "rtl" : "ltr";
  document.getElementById("ragLangBtn").textContent = ragRtl ? "English LTR" : "العربية RTL";
  document.getElementById("ragHeading").textContent = ragRtl
    ? "اطرح سؤالاً من الوثائق (عربي / إنجليزي)"
    : "Ask a Policy Question (EN / AR)";
}

function uploadRagDoc() {
  const input = document.getElementById("ragFile");
  const msg = document.getElementById("ragUploadMsg");
  if (!input.files.length) { msg.textContent = "Choose a .md or .txt file first."; return; }
  const file = input.files[0];
  const reader = new FileReader();
  reader.onload = () => {
    ragDocs = ragDocs.filter(d => d.name !== file.name);
    ragDocs.push({ name: file.name, content: String(reader.result || "") });
    rebuildRagIndex();
    msg.textContent = `Added & indexed ${file.name}.`;
  };
  reader.readAsText(file, "utf-8");
}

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

  let score = 30 + Math.min(signals.length * 12, 48);
  if (sizeBand.includes("Growth") || sizeBand.includes("Mid-Market")) score += 18;
  else if (sizeBand.includes("Enterprise")) score += 12;
  else if (sizeBand.includes("Startup")) score += 6;
  const pains = ["manual","slow","high volume","churn","backlog","cost","scale","bottleneck","hiring"].filter(w => text.includes(w));
  score = Math.min(100, Math.max(0, score + Math.min(pains.length * 4, 12)));
  const tier = score >= 75 ? "Hot" : score >= 50 ? "Warm" : "Cold";
  const primary = (signals[0] || "workflow automation").toLowerCase();

  return {
    id: nextLeadId++,
    ...raw,
    qualification: {
      fit_score: score,
      priority_tier: tier,
      company_size_estimate: sizeBand,
      detected_signals: signals,
      suggested_subject_line: `Quick idea for ${raw.company_name}'s ${primary} workflow`,
      recommended_outreach_angle: `Lead with a concise ROI case study around ${primary} and offer a 15-minute workflow audit.`
    },
    tool_trace: [
      { tool_name: "detect_tech_signals", result: { signals, signal_count: signals.length } },
      { tool_name: "estimate_company_size", result: { estimated_band: sizeBand, explicit_headcount: headcount } },
      { tool_name: "calculate_icp_score", result: { fit_score: score, priority_tier: tier, pain_keywords_found: pains } }
    ],
    latency_ms: (performance.now() - t0).toFixed(2)
  };
}

function renderLeads() {
  const sorted = [...leadsState].sort((a, b) => b.qualification.fit_score - a.qualification.fit_score);
  document.getElementById("kpiLeadsTotal").textContent = sorted.length;
  document.getElementById("kpiLeadsHot").textContent = sorted.filter(l => l.qualification.priority_tier === "Hot").length;
  const avg = sorted.length ? Math.round(sorted.reduce((s, l) => s + l.qualification.fit_score, 0) / sorted.length) : null;
  document.getElementById("kpiLeadsAvg").textContent = avg !== null ? `${avg}/100` : "—";
  document.getElementById("kpiLeadsTools").textContent = sorted.reduce((s, l) => s + l.tool_trace.length, 0);

  const list = document.getElementById("leadsList");
  if (!sorted.length) {
    list.innerHTML = `<p class="muted">No leads in pipeline. Submit a company on the left or click <strong>Reset 5 Sample Leads</strong>.</p>`;
    return;
  }
  list.innerHTML = sorted.map(l => {
    const q = l.qualification;
    const badgeCls = q.priority_tier === "Hot" ? "danger" : q.priority_tier === "Warm" ? "warn" : "";
    return `
      <div class="lead-card">
        <div class="lead-top">
          <div><strong>${esc(l.company_name)}</strong> <span class="muted">· ${esc(q.company_size_estimate)}</span></div>
          <div class="row" style="gap:6px;">
            <span class="badge ${badgeCls}">${q.priority_tier} · ${q.fit_score}/100</span>
            <button class="btn-ghost btn-xs" onclick="deleteLead(${l.id})">Delete</button>
          </div>
        </div>
        <div class="tags">${q.detected_signals.map(s => `<span class="tag">${esc(s)}</span>`).join("")}</div>
        <p class="muted"><strong>Subject:</strong> ${esc(q.suggested_subject_line)}</p>
        <p class="muted" style="margin-top:3px;"><strong>Angle:</strong> ${esc(q.recommended_outreach_angle)}</p>
        <details>
          <summary>Inspect 3 tool-call traces (${l.latency_ms} ms)</summary>
          <pre>${esc(JSON.stringify(l.tool_trace, null, 2))}</pre>
        </details>
      </div>`;
  }).join("");
}

function qualifyNewLead() {
  const name = document.getElementById("leadName").value.trim();
  const website = document.getElementById("leadUrl").value.trim();
  const description = document.getElementById("leadDesc").value.trim();
  const msg = document.getElementById("leadFormMsg");
  if (name.length < 2 || description.length < 10) {
    msg.textContent = "Please enter a company name and description (10+ characters).";
    return;
  }
  leadsState.push(runLeadPipeline({ company_name: name, website, description }));
  document.getElementById("leadName").value = "";
  document.getElementById("leadUrl").value = "";
  document.getElementById("leadDesc").value = "";
  msg.textContent = `Qualified "${name}" and added to pipeline.`;
  renderLeads();
}

function deleteLead(id) {
  leadsState = leadsState.filter(l => l.id !== id);
  renderLeads();
}

function resetSampleLeads() {
  nextLeadId = 1;
  leadsState = SAMPLE_LEADS.map(runLeadPipeline);
  document.getElementById("leadFormMsg").textContent = "Loaded 5 sample B2B leads.";
  renderLeads();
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

let lastEvalMarkdown = "";

function evaluateVariant(variant) {
  const overhead = variant === "v2_structured" ? 145 : 65;
  const rows = EVAL_DATASET.map(c => {
    const t0 = performance.now();
    const raw = classifyTicket(c.input, variant);
    const ms = performance.now() - t0;
    let parsed = null;
    try { parsed = JSON.parse(raw); } catch {}
    const valid = !!parsed && typeof parsed === "object";
    const catOk = valid && parsed.category === c.expected.category;
    const priOk = valid && parsed.priority === c.expected.priority;
    const passed = valid && catOk && priOk;
    const inTok = overhead + Math.max(1, Math.floor(c.input.length / 4));
    const outTok = Math.max(1, Math.floor(raw.length / 4));
    return { ...c, parsed, raw, valid, catOk, priOk, passed, ms, inTok, outTok };
  });
  const n = rows.length;
  const avgIn = rows.reduce((s, r) => s + r.inTok, 0) / n;
  const avgOut = rows.reduce((s, r) => s + r.outTok, 0) / n;
  return {
    variant,
    rows,
    passRate: +(rows.filter(r => r.passed).length / n * 100).toFixed(1),
    validJson: +(rows.filter(r => r.valid).length / n * 100).toFixed(1),
    catAcc: +(rows.filter(r => r.catOk).length / n * 100).toFixed(1),
    priAcc: +(rows.filter(r => r.priOk).length / n * 100).toFixed(1),
    avgMs: +(rows.reduce((s, r) => s + r.ms, 0) / n).toFixed(3),
    costPer1k: +(avgIn * 0.00015 + avgOut * 0.0006).toFixed(4),
    failures: rows.filter(r => !r.passed).map(r => r.id)
  };
}

function runEvalSuite() {
  const threshold = Number(document.getElementById("failThreshold").value);
  const v1 = evaluateVariant("v1_naive");
  const v2 = evaluateVariant("v2_structured");
  const ciPass = v2.passRate >= threshold;

  document.getElementById("evalSummary").innerHTML = `
    <div class="card">
      <div class="card-head">
        <span class="card-title">Comparison Summary</span>
        <span class="badge ${ciPass ? 'ok' : 'danger'}">CI Gate (${threshold}%): ${ciPass ? 'PASS' : 'FAIL'}</span>
      </div>
      <div class="bar-row">
        <div class="bar-label"><span><code>v1_naive</code> Pass Rate</span><strong>${v1.passRate}%</strong></div>
        <div class="bar-track"><div class="bar-fill" style="width:${v1.passRate}%;background:var(--warn);"></div></div>
      </div>
      <div class="bar-row">
        <div class="bar-label"><span><code>v2_structured</code> Pass Rate</span><strong>${v2.passRate}%</strong></div>
        <div class="bar-track"><div class="bar-fill" style="width:${v2.passRate}%;background:var(--success);"></div></div>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Variant</th><th>Pass Rate</th><th>Valid JSON</th><th>Category Acc</th><th>Priority Acc</th><th>Est. Cost / 1k req</th></tr></thead>
          <tbody>
            ${[v1, v2].map(s => `<tr>
              <td><code>${s.variant}</code></td><td>${s.passRate}%</td><td>${s.validJson}%</td>
              <td>${s.catAcc}%</td><td>${s.priAcc}%</td><td>$${s.costPer1k.toFixed(4)}</td>
            </tr>`).join("")}
          </tbody>
        </table>
      </div>
    </div>`;

  document.getElementById("evalTable").innerHTML = `
    <table>
      <thead><tr><th>ID</th><th>Ticket Input</th><th>Expected</th><th>Actual (v2)</th><th>Status</th></tr></thead>
      <tbody>
        ${v2.rows.map(r => `<tr>
          <td><code>${r.id}</code></td>
          <td dir="${detectLang(r.input) === 'ar' ? 'rtl' : 'ltr'}">${esc(r.input)}</td>
          <td><code>${r.expected.category} / ${r.expected.priority}</code></td>
          <td><code>${r.parsed ? r.parsed.category + ' / ' + r.parsed.priority : 'INVALID'}</code></td>
          <td><span class="badge ${r.passed ? 'ok' : 'danger'}">${r.passed ? 'PASS' : 'FAIL'}</span></td>
        </tr>`).join("")}
      </tbody>
    </table>`;

  lastEvalMarkdown = [
    "# LLM Prompt Regression Evaluation Report",
    "",
    `- Dataset size: **${EVAL_DATASET.length}** cases (EN + AR)`,
    `- CI Gate (\`--fail-below ${threshold}\`): **${ciPass ? "PASS" : "FAIL"}**`,
    "",
    "| Variant | Pass Rate | Valid JSON | Category Acc | Priority Acc | Est. Cost / 1k req |",
    "| :--- | :---: | :---: | :---: | :---: | :---: |",
    `| \`v1_naive\` | ${v1.passRate}% | ${v1.validJson}% | ${v1.catAcc}% | ${v1.priAcc}% | $${v1.costPer1k.toFixed(4)} |`,
    `| \`v2_structured\` | ${v2.passRate}% | ${v2.validJson}% | ${v2.catAcc}% | ${v2.priAcc}% | $${v2.costPer1k.toFixed(4)} |`,
    "",
    `Failed (\`v2_structured\`): ${v2.failures.join(", ") || "None"}`
  ].join("\n");
}

function downloadEvalReport() {
  if (!lastEvalMarkdown) runEvalSuite();
  const blob = new Blob([lastEvalMarkdown], { type: "text/markdown;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "eval_report.md";
  a.click();
}

// ---------------- INIT ----------------
rebuildRagIndex();
resetSampleLeads();
runEvalSuite();
