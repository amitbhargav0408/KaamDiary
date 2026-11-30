# KaamDiary

Voice-first work diary for daily-wage workers. Speak in Hindi, Hinglish or Gujarati to log work hours, overtime, advances and payments; the app keeps the hisaab (balance owed) automatically. Offline-first: everything is stored on the device (localStorage), no login.

## Run locally

```
python serve.py
```

Then open http://localhost:8765 in Chrome or Edge and allow the microphone.

The first mic tap downloads the Whisper speech-to-text model (`onnx-community/whisper-small`, about 250 MB, once). After that it runs fully on-device. For low-end phones, change `WHISPER_MODEL` in `index.html` to `onnx-community/whisper-base` (about 75 MB, faster, less accurate in Hindi).

`serve.py` serves the folder with cross-origin isolation headers so Whisper can use multiple threads.

## Files

- `index.html` – the app (React + Tailwind via CDN, Whisper via transformers.js)
- `kaamdiary.artifact.html` – same app without the HTML wrapper (Claude artifact version)
- `serve.py` – local server
