// JanConnect citizen app — voice flow state machine.
const $ = (id) => document.getElementById(id);
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

let lang = "hi-IN";
try { lang = localStorage.getItem("jc_lang") || "hi-IN"; } catch {}
let mode = "complaint";   // complaint | followup | confirm
let draft = null;
let followField = null;
let followCount = 0;
let failCount = 0;
let myTickets = [];
try { myTickets = JSON.parse(localStorage.getItem("jc_mine")) || []; } catch {}

// ---------- language picker ----------
for (const [code, name] of Object.entries(LANGS)) {
  const o = document.createElement("option");
  o.value = code; o.textContent = name; $("lang").appendChild(o);
}
$("lang").value = lang;
$("lang").onchange = () => {
  lang = $("lang").value;
  try { localStorage.setItem("jc_lang", lang); } catch {}
  say(tr(lang).greet);
};

// ---------- speech out ----------
// Prefer the most natural voice available: Chrome's Google voices first, then the
// OS's enhanced/premium voices, then anything in the right language.
function bestVoice(l) {
  const all = speechSynthesis.getVoices();
  const same = all.filter((v) => v.lang.replace("_", "-").toLowerCase() === l.toLowerCase());
  const pool = same.length ? same : all.filter((v) => v.lang.toLowerCase().startsWith(l.slice(0, 2)));
  const score = (v) => (/google/i.test(v.name) ? 3 : 0) + (/premium|enhanced|natural|neural/i.test(v.name) ? 2 : 0) + (v.localService ? 0 : 1);
  return pool.sort((a, b) => score(b) - score(a))[0] || null;
}

function say(text) {
  $("bubble").textContent = text;
  if (!window.speechSynthesis) return Promise.resolve();
  speechSynthesis.cancel();
  return new Promise((res) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    const v = bestVoice(lang);
    if (v) u.voice = v;
    u.rate = 1.0;
    u.onend = res; u.onerror = res;
    speechSynthesis.speak(u);
    setTimeout(res, 12000);
  });
}

// ---------- speech in ----------
let rec = null;
function listen() {
  if (!SR) { say("Voice input needs Google Chrome. Please open this page in Chrome."); return; }
  if (rec) { rec.abort(); }
  speechSynthesis && speechSynthesis.cancel();
  rec = new SR();
  rec.lang = lang;
  rec.interimResults = true;
  rec.maxAlternatives = 1;
  let final = "", conf = 1, gotAny = false;
  const silence = setTimeout(() => rec && rec.stop(), 8000);

  $("mic").classList.add("on");
  $("state").textContent = tr(lang).listening;
  $("heard").textContent = "";

  rec.onresult = (e) => {
    gotAny = true;
    let interim = "";
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i];
      if (r.isFinal) { final += r[0].transcript; conf = r[0].confidence; }
      else interim += r[0].transcript;
    }
    $("heard").textContent = "“" + (final + interim).trim() + "”";
  };
  rec.onerror = (e) => console.warn("speech error", e.error);
  rec.onend = () => {
    clearTimeout(silence);
    $("mic").classList.remove("on");
    $("state").textContent = "";
    rec = null;
    if (!gotAny || !final.trim()) return onFail(tr(lang).noHear);
    // Chrome reports 0 when it has no confidence score; treat that as unknown, not low.
    if (conf > 0 && conf < 0.6 && mode === "complaint") return onFail(tr(lang).unsure);
    handle(final.trim());
  };
  rec.start();
}

function onFail(msg) {
  failCount++;
  if (failCount >= 2 && mode !== "confirm") { showGrid(); say(msg + " " + tr(lang).grid); }
  else say(msg);
}

// ---------- the flow ----------
async function handle(text) {
  failCount = 0;
  if (mode === "confirm") {
    if (isYes(text)) return fileIt();
    if (isNo(text)) return restart();
    return say(tr(lang).yesno);
  }
  if (mode === "followup") {
    draft = mergeAnswer(draft, followField, text);
    return nextStep();
  }
  if (isStatusQuery(text)) return readStatus();

  $("state").textContent = tr(lang).thinking;
  draft = await extract(text, lang);
  draft.lang = lang;
  draft.transcript = text;
  $("state").textContent = "";
  followCount = 0;
  nextStep();
}

function nextStep() {
  if (!draft.category && followCount < 2) return ask("category", tr(lang).askCategory);
  if (!draft.ward && !draft.landmark && followCount < 2) return ask("location", tr(lang).askLocation);
  draft.category = draft.category || "other";
  showConfirm();
}

function ask(field, q) {
  mode = "followup"; followField = field; followCount++;
  say(q).then(listen);
}

function locText(d) {
  return [d.ward ? wardWord(lang) + " " + d.ward : null, d.landmark].filter(Boolean).join(", ") || "—";
}

function showConfirm() {
  mode = "confirm";
  const c = CATEGORIES[draft.category];
  $("confirmCard").innerHTML = `
    <div class="cat">${c.icon} ${catName(draft.category, lang)}</div>
    <div>📍 ${esc(locText(draft))}</div>
    <div class="sev ${draft.severity}">${draft.severity === "high" ? "⚠️ Urgent" : "Normal"}</div>
    <div class="sum">${esc(draft.summary)}</div>`;
  $("confirmBox").classList.remove("hidden");
  $("grid").classList.add("hidden");
  say(tr(lang).confirm({ catName: catName(draft.category, lang), loc: locText(draft) })).then(listen);
}

function fileIt() {
  const item = Store.add({
    category: draft.category, ward: draft.ward, landmark: draft.landmark,
    severity: draft.severity, summary: draft.summary, transcript: draft.transcript, lang,
  });
  myTickets.push(item.ticket);
  try { localStorage.setItem("jc_mine", JSON.stringify(myTickets)); } catch {}
  $("confirmBox").classList.add("hidden");
  mode = "complaint"; draft = null;
  $("heard").textContent = "";
  say(tr(lang).filed(spokenTicket(item.ticket)));
  $("bubble").innerHTML = `<div class="ticket">${item.ticket}</div><small>${esc(tr(lang).filed(item.ticket))}</small>`;
  renderList();
}

function restart() {
  $("confirmBox").classList.add("hidden");
  mode = "complaint"; draft = null;
  say(tr(lang).cancelled).then(listen);
}

// ---------- fallback grid ----------
function showGrid() {
  $("grid").innerHTML = "";
  for (const [k, c] of Object.entries(CATEGORIES)) {
    const b = document.createElement("button");
    b.className = "tile"; b.innerHTML = `<span>${c.icon}</span>${catName(k, lang)}`;
    b.onclick = () => {
      draft = draft || { severity: "medium", summary: c.en + " problem", transcript: "(tapped)" };
      draft.category = k; followCount = 0; failCount = 0;
      $("grid").classList.add("hidden");
      nextStep();
    };
    $("grid").appendChild(b);
  }
  $("grid").classList.remove("hidden");
}

// ---------- tracking ----------
function mine() { return Store.all().filter((c) => myTickets.includes(c.ticket)); }

function statusArgs(c) {
  const s = short(lang);
  return { ...c, catName: catName(c.category, lang), statusL: STATUS_L[s][c.status] };
}

async function readStatus() {
  renderList();
  const open = mine().reverse();
  if (!open.length) return say(tr(lang).none);
  for (const c of open.slice(0, 3)) {
    await say(tr(lang).status({ ...statusArgs(c), ticket: spokenTicket(c.ticket) }));
  }
}

function renderList() {
  const items = mine().reverse();
  $("list").innerHTML = items.map((c) => `
    <div class="item">
      <div class="top"><b>${CATEGORIES[c.category].icon} ${c.ticket}</b>
        <span class="badge s-${c.status.replace(" ", "")}">${STATUS_L[short(lang)][c.status]}</span></div>
      <div>📍 ${esc(locText(c))}</div>
      ${c.note ? `<div class="note">🗒️ ${esc(c.note)}</div>` : ""}
    </div>`).join("");
}

// Officer changed a status in another tab → speak the update here.
let known = Object.fromEntries(Store.all().map((c) => [c.ticket, c.status + c.note]));
window.addEventListener("storage", (e) => {
  if (e.key !== "janconnect_complaints") return;
  for (const c of mine()) {
    const sig = c.status + c.note;
    if (known[c.ticket] !== undefined && known[c.ticket] !== sig) {
      say("🔔 " + tr(lang).update({ ...statusArgs(c), ticket: spokenTicket(c.ticket) }));
    }
    known[c.ticket] = sig;
  }
  renderList();
});

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]));

// ---------- wire up ----------
$("mic").onclick = () => (rec ? rec.stop() : listen());
$("yesBtn").onclick = fileIt;
$("noBtn").onclick = restart;
$("mine").onclick = readStatus;
$("settings").onclick = (e) => {
  e.preventDefault();
  let cur = ""; try { cur = localStorage.getItem("jc_gemini_key") || ""; } catch {}
  const k = prompt("Optional: Gemini API key for smarter understanding (leave blank for offline rules).", cur);
  if (k !== null) { try { localStorage.setItem("jc_gemini_key", k.trim()); } catch {} }
};
function aiLabel() {
  let k = ""; try { k = localStorage.getItem("jc_gemini_key") || ""; } catch {}
  $("ai").textContent = k ? "AI: Gemini on" : "AI key not set, using offline understanding";
}
const _s = $("settings").onclick;
$("settings").onclick = (e) => { _s(e); aiLabel(); };
aiLabel();
window.speechSynthesis && speechSynthesis.getVoices();
$("bubble").textContent = tr(lang).greet;
renderList();
try { if (!localStorage.getItem("jc_gemini_key")) $("state").textContent = "AI key not set: using offline understanding"; } catch {}
