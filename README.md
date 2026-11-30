# JanConnect 🇮🇳
**Your Voice. Your Rights. Your Government.**

A voice-first civic complaint assistant for Indian citizens. Speak a problem (water, garbage, roads, streetlights, drainage, electricity) in Hindi, Tamil, English or mixed speech, hear it read back, get a ticket number, and get spoken updates when the ward officer acts.

Built for **Build for Bharat** (Scaler × Wispr Flow), Round 2.

## Run it (one command)
```bash
docker compose up --build
# citizen app:   http://localhost:3000/
# officer page:  http://localhost:3000/officer.html
```
Open in **Google Chrome** and allow microphone access. No secret keys are needed; the app shows "AI key not set" and uses offline understanding.

### Without Docker
```bash
docker compose up --build
# open http://localhost:3000 in Google Chrome
# officer dashboard: http://localhost:3000/officer.html
```
No secret keys needed. Without Docker: Serve the folder and open it in **Google Chrome** (Chrome's speech recognition supports Indian languages):

```bash
python3 -m http.server 8000
# citizen app:   http://localhost:8000/
# officer page:  http://localhost:8000/officer.html
```

Or deploy free on GitHub Pages: repo **Settings → Pages → Deploy from branch → main / root**.

## The voice flow
1. Pick a language (default Hindi) and tap the mic.
2. Speak: *"Teen din se paani nahi aaya, ward 12, Shiv mandir ke paas."*
3. JanConnect extracts the **category, ward, landmark and urgency**.
4. If something's missing it asks **one** short follow-up by voice (max two).
5. It reads back a summary: *"Water, Ward 12, Shiv mandir. Shall I file this?"* Say **haan / yes / ஆமா** or **nahi / no**.
6. It files the complaint and speaks the ticket number: *"J C 1."*
7. Ask *"Meri complaint ka kya hua?"* or tap **My complaints** to hear the status.
8. The ward officer changes the status on `officer.html`, and the citizen's app **speaks the update** right away.

## When things go wrong
| Situation | What JanConnect does |
|---|---|
| Silence or noise, nothing heard | "I couldn't hear clearly, please come closer and speak again." |
| Low recognition confidence (< 0.6) | Asks the user to repeat |
| Mixed language (Hinglish, Tanglish) | Keyword lexicon in Latin, Devanagari and Tamil script; optional LLM |
| Missing info | One targeted follow-up question per field, max two |
| Misheard input | Mandatory read-back; nothing is filed without a "yes" |
| Two failures in a row | Shows a big tap-to-choose category grid with icons |
| 8 seconds of silence | Stops listening automatically |

## Architecture
- `index.html` + `app.js`: citizen voice app (Web Speech API for speech-to-text and text-to-speech)
- `nlu.js`: understanding. Offline multilingual rules by default; paste a **Gemini API key** under *Settings* for LLM extraction
- `i18n.js`: short spoken replies in English, Hindi and Tamil
- `store.js`: complaint store (localStorage; syncs between the citizen and officer tabs)
- `officer.html`: ward officer dashboard with filters, ward clusters and status updates

**Production path:** swap localStorage for Supabase/Postgres, Web Speech for Sarvam AI / Bhashini, add voice notifications by IVR or WhatsApp, and integrate with CPGRAMS and municipal grievance portals.
