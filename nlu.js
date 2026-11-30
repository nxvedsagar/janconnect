// Understanding layer: rule-based (works offline, any key-free demo) with an optional
// Gemini LLM upgrade when the user pastes an API key in Settings.

const KEYWORDS = {
  water: ["water", "paani", "pani", "tanni", "thanni", "tap", "supply", "पानी", "नल", "தண்ணீர்", "தண்ணி", "குடிநீர்"],
  garbage: ["garbage", "kachra", "kooda", "kuppai", "trash", "waste", "dustbin", "कचरा", "कूड़ा", "गंदगी", "குப்பை"],
  roads: ["road", "pothole", "sadak", "gaddha", "salai", "सड़क", "गड्ढा", "சாலை", "ரோடு", "குழி"],
  streetlight: ["streetlight", "street light", "light", "batti", "lamp", "बत्ती", "लाइट", "விளக்கு", "லைட்"],
  drainage: ["drain", "drainage", "sewage", "gutter", "naali", "नाली", "सीवर", "சாக்கடை", "கழிவுநீர்"],
  electricity: ["electricity", "power", "current", "bijli", "power cut", "बिजली", "करंट", "மின்சாரம்", "கரண்ட்"],
};

const YES = ["yes", "yeah", "yep", "ok", "okay", "haan", "han", "ha", "ji", "sahi", "हाँ", "हां", "हा", "जी", "सही", "ठीक", "ஆமா", "ஆம்", "சரி", "aama", "sari", "file"];
const NO = ["no", "nope", "nahi", "nahin", "galat", "wrong", "नहीं", "गलत", "नही", "இல்லை", "இல்ல", "தவறு", "illa"];
const STATUS_Q = ["status", "what happened", "kya hua", "update", "क्या हुआ", "स्थिति", "என்ன ஆச்சு", "நிலை", "enna aachu"];
const URGENT = ["days", "din", "दिन", "நாள", "urgent", "danger", "accident", "खतरा", "ஆபத்து", "week", "हफ्ते"];

const has = (t, words) => words.some((w) => t.includes(w.toLowerCase()));

function isYes(t) { t = t.toLowerCase(); return has(t, YES) && !has(t, NO); }
function isNo(t) { return has(t.toLowerCase(), NO); }
function isStatusQuery(t) { return has(t.toLowerCase(), STATUS_Q); }

function ruleExtract(text) {
  const t = text.toLowerCase();
  let category = null;
  for (const [cat, words] of Object.entries(KEYWORDS)) {
    if (has(t, words)) { category = cat; break; }
  }
  const wardM = t.match(/(?:ward|वार्ड|வார்டு)\s*(?:no\.?|number|नंबर|எண்)?\s*(\d{1,3})/i);
  const ward = wardM ? wardM[1] : null;
  const lmM = text.match(/(?:near|opposite|behind|next to)\s+([^,.।]+)/i)
    || text.match(/([^,.।]+?)\s+(?:ke paas|के पास|के सामने|அருகில்|பக்கத்துல|பக்கத்தில்)/i);
  const landmark = lmM ? lmM[1].trim() : null;
  const severity = has(t, URGENT) ? "high" : "medium";
  return { category, ward, landmark, severity, summary: text.trim() };
}

async function llmExtract(text, lang) {
  let key = null;
  try { key = localStorage.getItem("jc_gemini_key"); } catch {}
  if (!key) return null;
  const prompt = `You extract civic complaints from Indian citizens' speech (may be Hindi, Tamil, English or mixed).
Return ONLY JSON: {"category": one of water|garbage|roads|streetlight|drainage|electricity|other|null,
"ward": string|null, "landmark": string|null, "severity": "low"|"medium"|"high",
"summary": a one-line English summary under 15 words}. Use null when not mentioned.
Speech (${lang}): """${text}"""`;
  try {
    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(key)}`,
      { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json", temperature: 0 } }) });
    const j = await r.json();
    return JSON.parse(j.candidates[0].content.parts[0].text);
  } catch (e) { console.warn("LLM failed, using rules", e); return null; }
}

async function extract(text, lang) {
  const rules = ruleExtract(text);
  const llm = await llmExtract(text, lang);
  if (!llm) return rules;
  return {
    category: llm.category || rules.category,
    ward: llm.ward || rules.ward,
    landmark: llm.landmark || rules.landmark,
    severity: llm.severity || rules.severity,
    summary: llm.summary || rules.summary,
  };
}

// Merge a follow-up answer into an existing draft.
function mergeAnswer(draft, field, text) {
  const r = ruleExtract(text);
  if (field === "category") draft.category = r.category || draft.category;
  if (field === "location") {
    draft.ward = r.ward || draft.ward;
    draft.landmark = r.landmark || draft.landmark || text.trim();
  }
  return draft;
}
