# ✦ ARIA — Riko-Style Anime AI Companion

Snarky anime AI companion with a VRM avatar, natural voice, and global cursor tracking.
Inspired by JustRayen's Riko Project — built with Groq (free LLM) + ElevenLabs (natural voice).

---

## ⚡ Setup (5 minutes)

### Step 1 — Get your Groq key (the AI brain)
1. https://console.groq.com → sign up free
2. API Keys → Create Key
3. Paste into `.env` → `GROQ_API_KEY=gsk_...`

### Step 2 — Get your ElevenLabs key (the natural voice)
1. https://elevenlabs.io → sign up free (10k characters/month free tier)
2. Profile icon → API Keys → Create Key
3. Paste into `.env` → `ELEVENLABS_API_KEY=...`

**Picking a voice:** Go to https://elevenlabs.io/app/voice-library, browse for a
young/energetic female voice, click it, copy the Voice ID, paste into
`.env` → `ELEVENLABS_VOICE_ID=...`

(No ElevenLabs key? ARIA still works — it just falls back to browser voice.)

### Step 3 — Launch
Double-click `start.bat`

---

## 🎭 Personality
ARIA now has a snarky, Riko-inspired personality — calls you "senpai," teases you,
but genuinely helps. Want to tweak the personality? Edit the `SYSTEM_PROMPT`
in `server.js` (search for `SYSTEM_PROMPT`).

## 🎨 Avatar
A free, CC0-licensed anime VRoid model is bundled in (`avatar.vrm`).
Want a different one? Drop your own `.vrm` file in this folder (same name),
or use the "📦 VRM" button in the app to load one on the fly.
Find more free models at https://hub.vroid.com

## 🔊 Voice Quality
- **With ElevenLabs key**: natural, expressive anime-style voice, real-time
  amplitude-driven lip sync
- **Without**: falls back to your browser's built-in voices (less natural,
  but free and instant)

## 🖱 Global Cursor Tracking
ARIA's eyes/head follow your mouse anywhere on screen — not just inside the
app window. This uses a background PowerShell process (Windows only) that
streams cursor position over a local WebSocket.

## 📁 Files
```
aria-desktop/
├── public/index.html   ← The full app
├── server.js            ← Server: Groq chat + ElevenLabs TTS proxy + cursor WS
├── avatar.vrm            ← Bundled anime avatar (swap anytime)
├── .env                  ← Your API keys (keep private!)
├── start.bat              ← Double-click to launch
└── README.md
```
