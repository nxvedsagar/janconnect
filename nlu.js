// Understanding layer: rule-based (works offline, any key-free demo) with an optional
// Gemini LLM upgrade when the user pastes an API key in Settings.

const KEYWORDS = {
  water: ["water", "paani", "pani", "tanni", "thanni", "tap", "supply", "पानी", "नल", "पाणी",
    "தண்ணீர்", "தண்ணி", "குடிநீர்", "నీళ్ళు", "నీరు", "నీళ్లు", "ನೀರು", "জল", "পানি", "വെള്ളം"],
  garbage: ["garbage", "kachra", "kooda", "kuppai", "trash", "waste", "dustbin", "कचरा", "कूड़ा", "गंदगी",
    "குப்பை", "చెత్త", "ಕಸ", "ময়লা", "আবর্জনা", "മാലിന്യം"],
  roads: ["road", "pothole", "sadak", "gaddha", "salai", "सड़क", "गड्ढा", "रस्ता", "खड्डा",
    "சாலை", "ரோடு", "குழி", "రోడ్డు", "గుంత", "ರಸ್ತೆ", "ಗುಂಡಿ", "রাস্তা", "গর্ত", "റോഡ്", "കുഴി"],
  streetlight: ["streetlight", "street light", "light", "batti", "lamp", "बत्ती", "लाइट", "दिवा",
    "விளக்கு", "லைட்", "లైట్", "దీపం", "ಲೈಟ್", "ದೀಪ", "আলো", "লাইট", "ലൈറ്റ്", "വിളക്ക്"],
  drainage: ["drain", "drainage", "sewage", "gutter", "naali", "नाली", "सीवर", "गटार",
    "சாக்கடை", "கழிவுநீர்", "డ్రైనేజ్", "మురుగు", "ಚರಂಡಿ", "নর্দমা", "ড্রেন", "ഓട"],
  electricity: ["electricity", "power", "current", "bijli", "power cut", "बिजली", "करंट", "वीज",
    "மின்சாரம்", "கரண்ட்", "కరెంట్", "ಕರೆಂಟ್", "বিদ্যুৎ", "কারেন্ট", "കറന്റ്"],
};

const YES = ["yes", "yeah", "yep", "ok", "okay", "haan", "han", "ha", "ji", "sahi", "हाँ", "हां", "हा", "जी", "सही", "ठीक",
  "हो", "ஆமா", "ஆம்", "சரி", "aama", "sari", "అవును", "సరే", "ಹೌದು", "ಸರಿ", "হ্যাঁ", "হ্যা", "ঠিক", "അതെ", "ശരി", "file"];
const NO = ["no", "nope", "nahi", "nahin", "galat", "wrong", "नहीं", "गलत", "नही", "ना", "नाही",
  "இல்லை", "இல்ல", "தவறு", "illa", "కాదు", "వద్దు", "ಇಲ್ಲ", "ಬೇಡ", "না", "ভুল", "ഇല്ല", "വേണ്ട"];
const STATUS_Q = ["status", "what happened", "kya hua", "update", "क्या हुआ", "स्थिति", "काय झालं",
  "என்ன ஆச்சு", "நிலை", "enna aachu", "ఏమైంది", "ಏನಾಯ್ತು", "কী হল", "എന്തായി"];
const URGENT = ["days", "din", "दिन", "நாள", "urgent", "danger", "accident", "खतरा", "ஆபத்து", "week", "हफ्ते",
  "రోజు", "ದಿನ", "দিন", "ദിവസം"];
const STOP = new Set(["है", "हैं", "रहा", "रही", "नहीं", "आ", "आया", "था", "में", "का", "की", "से", "पर", "ये", "वो", "और",
  "the", "is", "a", "of", "and", "not", "coming"]);

const has = (t, words) => words.some((w) => t.includes(w.toLowerCase()));
const DIGITS = "०१२३४५६७८९০১২৩৪৫৬৭৮৯௦௧௨௩௪௫௬௭௮௯";
const asciiDigits = (s) => s.replace(/[०-९০-৯௦-௯]/g, (d) => String(DIGITS.indexOf(d) % 10));
const WARD_RE = /(?:ward|वार्ड|वॉर्ड|வார்டு|వార్డ్|ವಾರ್ಡ್|ওয়ার্ড|വാർഡ്)\s*(?:no\.?|number|नंबर|नं\.?|எண்)?\s*([0-9०-९০-৯௦-௯]{1,3})/i;

function isYes(t) { t = t.toLowerCase(); return has(t, YES) && !has(t, NO); }
function isNo(t) { return has(t.toLowerCase(), NO); }
function isStatusQuery(t) { return has(t.toLowerCase(), STATUS_Q); }

function ruleExtract(text) {
  const t = text.toLowerCase();
  let category = null;
  for (const [cat, words] of Object.entries(KEYWORDS)) {
    if (has(t, words)) { category = cat; break; }
  }
  const wardM = text.match(WARD_RE);
  const ward = wardM ? asciiDigits(wardM[1]) : null;
  // Remove the ward phrase so it isn't picked up again as the landmark.
  const rest = text.replace(WARD_RE, " ");
  let landmark = null;
  const en = rest.match(/(?:near|opposite|behind|next to|beside)\s+((?:the\s+)?\S+(?:\s+\S+)?(?:\s+\S+)?)/i);
  const local = rest.match(/((?:\S+\s+)?\S+)\s+(?:ke paas|ke saamne|के पास|के सामने|के पीछे|जवळ|அருகில்|பக்கத்துல|பக்கத்தில்|దగ్గర|ಹತ್ತಿರ|কাছে|সামনে|അടുത്ത്)/i);
  if (en) landmark = en[1].replace(/[,.।]+$/, "");
  else if (local) landmark = local[1].split(/\s+/).filter((w) => !STOP.has(w.toLowerCase())).join(" ");
  if (landmark) landmark = landmark.replace(/^[\s,.।]+|[\s,.।]+$/g, "") || null;
  const severity = has(t, URGENT) ? "high" : "medium";
  return { category, ward, landmark, severity, summary: text.trim() };
}

async function llmExtract(text, lang) {
  let key = null;
  try { key = localStorage.getItem("jc_gemini_key"); } catch {}
  if (!key) return null;
  const prompt = `You extract civic complaints from Indian citizens' speech (may be Hindi, Tamil, English or mixed).
Return ONLY JSON: {"category": one of water|garbage|roads|streetlight|drainage|electricity|other|null,
"ward": digits string|null, "landmark": short place name|null, "severity": "low"|"medium"|"high",
"summary": a one-line summary under 15 words in the same language the citizen spoke}. Use null when not mentioned.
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
    draft.landmark = r.landmark || draft.landmark || (r.ward ? null : text.trim());
  }
  return draft;
}
