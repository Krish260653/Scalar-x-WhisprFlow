# Scalar-x-WhisprFlow
# JanSeva Voice

Voice-first civic and public-service request prototype for India. Citizens speak naturally in Hindi, Hinglish, or Indian English to file requests, verify details through spoken read-back, and receive an official tracking ID with a scannable QR receipt without typing or navigating multi-page forms.

---

## Core End-to-End Flow

1. **Speak (`1. Speak`)**: Tap the microphone button and describe any civic or everyday public-service issue. Common topic shortcuts and 1-tap voice samples are available alongside live microphone input and an optional text fallback.
2. **Extract and Clarify (`2. Details`)**: Real-time slot extraction populates service category, routed department, issue summary, location/landmark, duration, citizen name, and mobile number. Missing details are requested one at a time by voice, and inline voice corrections (for example, updating a ward or name) preserve earlier fields.
3. **Spoken Read-Back (`3. Confirm`)**: Reads the complete structured application aloud in the active language (`hi-IN` or `en-IN`) and accepts confirmation by voice or button tap.
4. **Official Receipt (`4. Receipt`)**: Persists the request to a file-backed store, assigns a tracking ID (`JSV-YYYY-XXXX`), routes to the matching department with SLA, speaks the tracking ID digit-by-digit, and generates a printable receipt with a scannable QR code and WhatsApp share text.

---

## Key Capabilities

- **Zero-Config Hybrid Voice Pipeline**: Runs out of the box using the browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`), `speechSynthesis`, and a deterministic bilingual Hindi/Devanagari/Hinglish/Indian English NLU engine. Automatically falls back to `MediaRecorder` audio capture when `SpeechRecognition` is unavailable or blocked.
- **Optional Cloud AI Upgrades**: Supports Google Gemini (`gemini-2.5-flash` multimodal audio and structured JSON), Sarvam AI (`saarika:v2.5` STT and `bulbul:v2` TTS), and OpenAI (`whisper-1`, `gpt-4o-mini`, `gpt-4o-mini-tts`) via `.env.local` or session-only Settings.
- **Broad Civic Coverage**: Supports `water`, `electricity`, `roads`, `sanitation`, `welfare`, `health`, `transport`, `education`, `safety`, and a universal `general` (*Jan Sunwai Citizen Helpdesk*) fallback so any spoken issue is accepted.
- **Language-Aware Speech Synthesis**: Respects `Auto`, `Hindi (hi-IN)`, and `English (en-IN)` across turn prompts, field re-speak, replay, receipt audio, and request status readouts.
- **Persistent Tracking**: Stores submitted records atomically in `.data/submissions.json` and exposes a `"Requests"` drawer plus voice status lookup.

---

## Tech Stack

- **Framework**: Next.js 15 (App Router), React 19, TypeScript
- **Styling**: Tailwind CSS v4
- **QR Generation**: `qrcode` (client-side `<canvas>` rendering)
- **Icons**: `lucide-react`
- **Testing**: Vitest

---

## Project Structure

```text
janseva-voice/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── submissions/route.ts         # GET (list/search) & POST (persist)
│   │   │   └── voice/
│   │   │       ├── capabilities/route.ts    # Reports active server-side provider
│   │   │       ├── interpret/route.ts       # Voice turn NLU & slot extraction
│   │   │       └── tts/route.ts             # Optional Sarvam/OpenAI TTS proxy
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx                         # Main 4-stage voice workflow UI
│   ├── components/
│   │   ├── AssistantPromptCard.tsx
│   │   ├── ConfirmReadbackBanner.tsx
│   │   ├── EngineSettingsModal.tsx
│   │   ├── HeaderBar.tsx
│   │   ├── LiveExtractedForm.tsx
│   │   ├── LiveVoiceOrb.tsx
│   │   ├── ReceiptCard.tsx
│   │   ├── SubmissionsDrawer.tsx
│   │   └── VoiceProgressStepper.tsx
│   ├── lib/
│   │   ├── catalog.ts                       # Service categories, SLAs & samples
│   │   ├── nlu/
│   │   │   ├── cloudProviders.ts            # Optional Gemini / Sarvam / OpenAI
│   │   │   └── offlineHinglishEngine.ts     # Bilingual Hindi/Hinglish/EN NLU
│   │   ├── store/
│   │   │   └── submissionsStore.ts          # Atomic JSON persistence
│   │   └── voice/
│   │       └── useVoiceController.ts        # Mic, MediaRecorder & TTS hook
│   ├── types/
│   │   └── grievance.ts
│   └── __tests__/
│       ├── offlineHinglishEngine.test.ts
│       └── submissionsApi.test.ts
├── .env.example
├── JanSeva_Voice_Pitch_Deck.pdf
├── next.config.ts
├── package.json
└── vitest.config.ts
```

---

## Getting Started

### Prerequisites

- Node.js 20+ (verified on Node.js 24)
- npm 10+

### Installation and Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in a modern browser (Chrome, Edge, or Safari recommended for live microphone speech recognition).

### Production Build

```bash
npm run build
npm start
```

---

## Environment Configuration (Optional)

The application works without any API keys. To enable cloud multimodal audio transcription or neural Indian voices, copy `.env.example` to `.env.local` and set one or more keys:

```bash
cp .env.example .env.local
```

| Variable | Provider | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Google Gemini | Multimodal audio transcription and structured extraction (`gemini-2.5-flash`) |
| `SARVAM_API_KEY` | Sarvam AI | Indian-language STT (`saarika:v2.5`) and TTS (`bulbul:v2`) |
| `OPENAI_API_KEY` | OpenAI | `whisper-1` STT, `gpt-4o-mini` extraction, and `gpt-4o-mini-tts` |

Keys can also be supplied per browser session in the in-app **Voice & AI Engine** settings modal.

---

## API Endpoints

- `POST /api/voice/interpret` — Accepts `{ transcript, audioBase64?, mimeType?, currentDraft, stage, pendingSlot, languageMode, providerConfig? }` and returns updated draft fields, next prompt, and stage.
- `GET /api/voice/capabilities` — Returns `{ serverProvider, hasServerAudioProvider }` without exposing secret keys.
- `POST /api/voice/tts` — Optional server-side TTS synthesis via Sarvam AI or OpenAI; returns `{ provider: "browser", fallback: true }` when unconfigured.
- `GET /api/submissions?q=<query>` — Lists persisted requests or filters by tracking ID, phone number, or citizen name.
- `POST /api/submissions` — Validates required fields (`summary`, `location`), assigns `JSV-YYYY-XXXX`, maps department/SLA, and persists the record.

---

## Verification

Run the automated test suite, linter, and production build:

```bash
npm test
npm run lint
npm run build
```

- `npm test` runs Vitest unit tests for bilingual slot extraction, voice corrections, spoken digits, unlisted issue handling, and API route persistence.
- `npm run lint` runs Next.js ESLint checks.
- `npm run build` compiles TypeScript and builds production bundles.
