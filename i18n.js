// Spoken/shown replies. Short (<20 words), everyday words.
const LANGS = {
  "en-IN": "English", "hi-IN": "हिन्दी", "ta-IN": "தமிழ்",
  "te-IN": "తెలుగు", "kn-IN": "ಕನ್ನಡ", "bn-IN": "বাংলা", "mr-IN": "मराठी", "ml-IN": "മലയാളം",
};

const T = {
  en: {
    greet: "Tap the mic and tell me your problem.",
    listening: "Listening…",
    thinking: "Understanding…",
    noHear: "I couldn't hear clearly. Please come closer and speak again.",
    unsure: "I'm not sure I heard right. Please say it once more.",
    askCategory: "What is the problem? Water, garbage, road, streetlight, drainage or electricity?",
    askLocation: "Which area or ward is this in? Tell me a nearby landmark.",
    confirm: (c) => `${c.catName}, ${c.loc}. Shall I file this?`,
    filed: (t) => `Done. Your complaint is filed. Your number is ${t}.`,
    cancelled: "Okay, what should I change? Tell me the problem again.",
    grid: "Or tap the problem below.",
    none: "You have no complaints yet.",
    status: (c) => `Complaint ${c.ticket}, ${c.catName}: ${c.status}.${c.note ? " Note: " + c.note : ""}`,
    update: (c) => `Update! Your ${c.catName} complaint ${c.ticket} is now ${c.status}.${c.note ? " " + c.note : ""}`,
    yesno: "Please say yes or no.",
  },
  hi: {
    greet: "माइक दबाइए और अपनी समस्या बताइए।",
    listening: "सुन रहा हूँ…",
    thinking: "समझ रहा हूँ…",
    noHear: "साफ़ सुनाई नहीं दिया। फ़ोन के पास आकर फिर से बोलिए।",
    unsure: "शायद मैंने ठीक नहीं सुना। एक बार फिर बोलिए।",
    askCategory: "समस्या क्या है? पानी, कचरा, सड़क, बत्ती, नाली या बिजली?",
    askLocation: "यह किस इलाके या वार्ड में है? पास की कोई जगह बताइए।",
    confirm: (c) => `${c.catName}, ${c.loc}. क्या मैं शिकायत दर्ज करूँ?`,
    filed: (t) => `हो गया। आपकी शिकायत दर्ज हो गई। आपका नंबर है ${t}।`,
    cancelled: "ठीक है, क्या बदलना है? समस्या फिर से बताइए।",
    grid: "या नीचे समस्या चुनिए।",
    none: "अभी आपकी कोई शिकायत नहीं है।",
    status: (c) => `शिकायत ${c.ticket}, ${c.catName}: ${c.statusL}.${c.note ? " नोट: " + c.note : ""}`,
    update: (c) => `खबर! आपकी ${c.catName} शिकायत ${c.ticket} अब ${c.statusL} है।${c.note ? " " + c.note : ""}`,
    yesno: "कृपया हाँ या नहीं बोलिए।",
  },
  ta: {
    greet: "மைக்கை அழுத்தி உங்கள் பிரச்சனையைச் சொல்லுங்கள்.",
    listening: "கேட்கிறேன்…",
    thinking: "புரிந்துகொள்கிறேன்…",
    noHear: "தெளிவாகக் கேட்கவில்லை. அருகில் வந்து மீண்டும் சொல்லுங்கள்.",
    unsure: "சரியாகக் கேட்டேனா தெரியவில்லை. மீண்டும் சொல்லுங்கள்.",
    askCategory: "என்ன பிரச்சனை? தண்ணீர், குப்பை, சாலை, விளக்கு, சாக்கடை அல்லது மின்சாரம்?",
    askLocation: "இது எந்த பகுதி அல்லது வார்டு? அருகிலுள்ள இடத்தைச் சொல்லுங்கள்.",
    confirm: (c) => `${c.catName}, ${c.loc}. புகாரைப் பதிவு செய்யட்டுமா?`,
    filed: (t) => `முடிந்தது. உங்கள் புகார் பதிவானது. உங்கள் எண் ${t}.`,
    cancelled: "சரி, என்ன மாற்ற வேண்டும்? பிரச்சனையை மீண்டும் சொல்லுங்கள்.",
    grid: "அல்லது கீழே பிரச்சனையைத் தொடுங்கள்.",
    none: "இதுவரை உங்கள் புகார் எதுவும் இல்லை.",
    status: (c) => `புகார் ${c.ticket}, ${c.catName}: ${c.statusL}.${c.note ? " குறிப்பு: " + c.note : ""}`,
    update: (c) => `புதிய தகவல்! உங்கள் ${c.catName} புகார் ${c.ticket} இப்போது ${c.statusL}.${c.note ? " " + c.note : ""}`,
    yesno: "ஆம் அல்லது இல்லை என்று சொல்லுங்கள்.",
  },
};

const STATUS_L = {
  en: { Filed: "Filed", Assigned: "Assigned", "In Progress": "In Progress", Resolved: "Resolved" },
  hi: { Filed: "दर्ज", Assigned: "अधिकारी को सौंपी गई", "In Progress": "काम चालू", Resolved: "हल हो गई" },
  ta: { Filed: "பதிவானது", Assigned: "அதிகாரியிடம் ஒப்படைக்கப்பட்டது", "In Progress": "வேலை நடக்கிறது", Resolved: "தீர்க்கப்பட்டது" },
};

const short = (lang) => (lang.startsWith("hi") || lang.startsWith("mr") ? "hi" : lang.startsWith("ta") ? "ta" : "en");
const tr = (lang) => T[short(lang)];
const catName = (cat, lang) => (CATEGORIES[cat] || CATEGORIES.other)[short(lang)];
// Read ticket out digit by digit: "J C 1 2 3"
const spokenTicket = (t) => "J C " + String(parseInt(t.split("-").pop(), 10)).split("").join(" ");
