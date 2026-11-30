# KaamDiary

Voice-first work diary for daily-wage workers. Speak in Hindi, Hinglish or Gujarati to log work hours, overtime, advances and payments; the app keeps the hisaab (balance owed) automatically. Offline-first: entries are stored on the device (localStorage), no login.

Plain HTML, CSS and JavaScript, with no framework and no build step. Speech-to-text is by [Wispr Flow](https://wisprflow.ai).

## Run

Needs Node.js 18 or newer.

```
cp .env.example .env      # then put your Wispr Flow API key in .env
npm start                 # or: node server.js
```

Open http://localhost:8765 in Chrome or Edge and allow the microphone.

Without a Wispr key the app still works. It uses the browser's built-in speech recognition (Chrome/Edge), and there is always the **Demo Voice** button, which plays scripted sentences with no microphone at all.

## How speech-to-text works

```
mic -> record one sentence (stops after 1.3 s of silence)
    -> convert to 16 kHz mono WAV, base64
    -> POST /api/transcribe   (our server.js adds the secret Wispr key)
    -> Wispr Flow REST API    https://platform-api.wisprflow.ai/api/v1/dash/api
    -> transcript -> parser.js -> reply is spoken back
```

- **Language:** taken from the switcher. Hindi sends `["hi"]`, Gujarati sends `["gu"]`, Hinglish sends `["hi","en"]`.
- **Dictionary:** words like *advance*, *hisaab* and *mazdoori* are sent as `dictionary_context` so Wispr spells them the way the parser expects.
- **API key:** stays on the server. The browser never sees it.
- **Fallback:** if Wispr fails (bad key, no internet), the app says so and switches to browser speech recognition.

The Wispr Flow API is invite-only. Request access from Wispr, then create a key at https://platform.wisprflow.ai under API Keys.

## Files

| File | What it does |
|---|---|
| `server.js` | Serves `public/`, plus `/api/status` and `/api/transcribe` (Wispr proxy) |
| `public/index.html` | Page shell |
| `public/styles.css` | All styles (orange on white, minimum 18px text, buttons at least 60px tall) |
| `public/js/app.js` | Screens (Home, Record, Hisaab, History), conversation logic, mic handling |
| `public/js/parser.js` | Understands Hindi/Hinglish/Gujarati sentences: times, amounts, advance vs wages, corrections |
| `public/js/voice.js` | Recording, WAV encoding, Wispr call, spoken replies |
| `public/js/data.js` | Text in 3 languages, data model, wage maths (₹600/day, ₹75/hour overtime) |
| `whisper-version/` | Earlier version that ran OpenAI Whisper on-device (React) |

## Try these sentences

- "Aaj subah 9 baje se shaam 6 baje tak kaam kiya, 1 ghanta overtime"
- "Mujhe 500 rupaye advance mile hain"
- "Is mahine meri total kamai kitni hui?"
- "Kal wala galat hai, 8 baje aaya tha"
- "Aaje 9 thi 6 kaam karyu, 200 upad lidho" (Gujarati)

From the browser console you can also run `KaamDiary.say("Aaj 9 se 6 kaam kiya")`.
