// Shared data layer (localStorage). Citizen and officer pages run on the same origin,
// so a status change in the officer tab fires a `storage` event in the citizen tab.
const KEY = "janconnect_complaints";

const Store = {
  all() {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
  },
  save(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch {}
  },
  add(c) {
    const list = Store.all();
    const n = list.length + 1;
    const ticket = "JC-2026-" + String(n).padStart(5, "0");
    const item = {
      ticket, ...c, status: "Filed", note: "",
      created: new Date().toISOString(), updated: new Date().toISOString(),
      history: [{ status: "Filed", at: new Date().toISOString(), note: "" }],
    };
    list.push(item);
    Store.save(list);
    return item;
  },
  update(ticket, status, note) {
    const list = Store.all();
    const c = list.find((x) => x.ticket === ticket);
    if (!c) return;
    c.status = status; c.note = note; c.updated = new Date().toISOString();
    c.history.push({ status, at: c.updated, note });
    Store.save(list);
  },
  reset() { try { localStorage.removeItem(KEY); } catch {} },
};

const STATUSES = ["Filed", "Assigned", "In Progress", "Resolved"];
const CATEGORIES = {
  water: { icon: "💧", en: "Water", hi: "पानी", ta: "தண்ணீர்" },
  garbage: { icon: "🗑️", en: "Garbage", hi: "कचरा", ta: "குப்பை" },
  roads: { icon: "🛣️", en: "Roads", hi: "सड़क", ta: "சாலை" },
  streetlight: { icon: "💡", en: "Streetlight", hi: "स्ट्रीट लाइट", ta: "தெரு விளக்கு" },
  drainage: { icon: "🚰", en: "Drainage", hi: "नाली", ta: "சாக்கடை" },
  electricity: { icon: "⚡", en: "Electricity", hi: "बिजली", ta: "மின்சாரம்" },
  other: { icon: "📋", en: "Other", hi: "अन्य", ta: "மற்றவை" },
};
