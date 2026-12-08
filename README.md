# Vaani Yatra for Railways

Vaani Yatra is a voice-first Indian Railways journey-planning demo. Travellers can describe a trip in natural language, answer follow-up questions for missing details, and compare generated direct or connecting route options by fare, travel class, departure window, and connection buffer. The interface supports typed input as well as microphone input, with multilingual prompts and optional AI-assisted speech/NLU.

> **Important:** This repository is a planning prototype, not a live railway timetable, availability, fare, booking, or payment service. Route times, fares, seat counts, and delays are generated from local demo data and heuristics. Verify all travel details with official railway services before making plans. The application is deliberately read-only and does not book tickets or process payments.

## Contents

- [Features](#features)
- [Architecture](#architecture)
- [Request and conversation flow](#request-and-conversation-flow)
- [Repository layout](#repository-layout)
- [Technology stack](#technology-stack)
- [Run locally](#run-locally)
- [Configuration](#configuration)
- [HTTP API](#http-api)
- [Tests](#tests)
- [Data, security, and limitations](#data-security-and-limitations)
- [Development notes](#development-notes)

## Features

- Natural-language trip entry, including station aliases and common English/Hindi/Hinglish expressions for dates, budgets, classes, passengers, halts, and connection buffers.
- Voice capture through browser speech recognition or microphone recording. When no cloud provider is configured, an optional browser-side Whisper model can transcribe recorded audio.
- Conversational slot filling for origin, destination, journey date, class, and passenger count, with quick replies and safe defaults when the traveller skips a follow-up.
- Route generation for direct and multi-leg options, including estimated fares, journey durations, delays, seats, and effective connection buffers.
- Filters and sorting for budget, class, number of halts, minimum buffer, departure time, fare, duration, and recommendation score; conflict suggestions offer one-tap filter adjustments.
- Multilingual language selection, language-aware follow-up prompts and speech, and optional AI translation of summaries.
- Optional local account features: search history, saved plans, and previous journeys.
- Read-only guardrails that sanitize untrusted text, redact detected personal data, clamp numeric inputs, and reject actions outside the planner allowlist.

## Architecture

This is a small monorepo with a Next.js application and a separate, optional FastAPI implementation of the planner. The default browser experience uses the Next.js API routes and TypeScript planner. A Python backend is also present and has its own tests; it should be treated as a parallel implementation rather than a drop-in replacement until its request and response contracts are aligned with the frontend.

### Frontend and Next.js API

- `project/app/page.tsx` mounts the client-side application in `project/src/App.jsx`.
- `project/src/App.jsx` owns UI state and orchestrates voice capture, conversational turns, route searches, filters, account actions, and result presentation.
- `project/lib/rail-engine.ts` is the primary TypeScript domain module. It defines station and route types, station aliases, deterministic query parsing, slot prompts, route generation, filtering, sorting, conflict diagnosis, and spoken/text summaries.
- `project/lib/ai-providers.ts` chooses among configured Gemini, OpenAI, or Groq providers and a local deterministic parser. It transcribes uploaded audio through cloud providers where configured, combines AI extraction with deterministic parsing and validation, and falls back to local parsing if a provider fails.
- `project/lib/browser-whisper.ts` loads the Transformers.js Whisper Tiny model in the browser for local transcription when the local provider is in use. The initial model load requires network access to the configured CDN/model source.
- `project/app/api/` contains the Next.js route handlers. These are the default server-side boundary for planning, voice processing, localization, health/provider status, authentication, and trip storage.
- `project/lib/auth-store.ts` implements the prototype account store and session tokens using a JSON file under `project/.data/` at runtime.

### Optional Python backend

- `backend/app/main.py` exposes FastAPI health, slot validation, and route-planning endpoints.
- `backend/app/refiner.py` parses and merges conversational trip details into a Pydantic `SessionState`, including aliases, fuzzy station matches, safe defaults, and security flags.
- `backend/app/planner.py` independently generates and filters candidate routes and diagnoses filter conflicts.
- `backend/app/security.py` implements the Python-side action allowlist, sanitization, PII redaction, and numeric bounds.
- `backend/app/schemas/travel_request.py` defines required-slot validation for the separate `/api/validate-slots` endpoint.

### Request and conversation flow

1. A traveller types a query or speaks into the microphone. The UI uses browser `SpeechRecognition` where available; otherwise it records audio. Depending on the selected/configured provider, audio can be transcribed in the browser or sent to the Next.js voice endpoint.
2. `POST /api/voice-agent` passes the transcript/audio and current trip state to `processVoiceTurn` in `project/lib/ai-providers.ts`. Provider output is validated and merged with `parseQuery` from `rail-engine.ts`; without a configured key, the deterministic local parser handles text.
3. `getMissingSlots` and `buildFollowUpPrompt` determine whether a required field is missing. The UI asks for one field at a time and carries prior trip details forward. A low-confidence station match is surfaced for confirmation rather than silently treated as certain.
4. Once the trip is ready, `App.jsx` calls `POST /api/plan`. The Next.js handler validates the action and numeric values, then calls the deterministic TypeScript `generateRoutes` function. If the planning API request fails or times out, the UI generates routes locally and marks the result source as `mock`.
5. The UI filters and sorts the returned routes, creates a summary and conflict suggestions, and can speak, copy, pin, or save the plan. Account-backed history and saved-trip actions use the `/api/user/trips` and `/api/auth/*` routes.

## Repository layout

```text
.
├── backend/
│   ├── app/
│   │   ├── main.py             FastAPI endpoints and request orchestration
│   │   ├── planner.py          Python route generation, filters, conflicts
│   │   ├── refiner.py          Query parsing and conversational session state
│   │   ├── security.py         Sanitization, PII handling, action allowlist
│   │   └── schemas/            Pydantic request schemas
│   └── requirements.txt       Python runtime dependencies
├── project/
│   ├── app/
│   │   ├── api/                Next.js API route handlers
│   │   ├── layout.tsx          Root layout, fonts, metadata, analytics
│   │   └── page.tsx            App Router entry page
│   ├── components/             UI component primitives
│   ├── lib/
│   │   ├── ai-providers.ts     AI providers, local fallback, localization
│   │   ├── auth-store.ts       File-backed demo account and trip storage
│   │   ├── browser-whisper.ts  Browser-side audio transcription
│   │   ├── indian-languages.ts Language metadata and localized prompts
│   │   ├── rail-engine.ts      TypeScript planner and route domain logic
│   │   └── security.ts         Input guardrails and bounds
│   ├── src/
│   │   ├── App.jsx             Main client app and workflow state
│   │   └── components.jsx      Main UI component collection
│   ├── .env.example            Optional AI and backend configuration
│   └── package.json            Next.js scripts and dependencies
└── tests/
    └── test_planner_and_security.py  Python planner/refiner/security tests
```

## Technology stack

- **Languages:** TypeScript/JavaScript for the web app; Python for the optional API and test suite; CSS for styling.
- **Web framework/runtime:** Next.js App Router 16, React 19, and Node.js; optional FastAPI with Uvicorn and Pydantic 2.
- **UI/styling:** Tailwind CSS 4, shadcn-oriented components, Base UI, Lucide icons, and custom CSS.
- **Speech/AI:** Browser SpeechRecognition and Web Audio APIs, optional Transformers.js/Whisper Tiny in-browser transcription, and optional Gemini, OpenAI, or Groq server-side integrations.
- **Storage:** JSON file-backed local prototype store; no database service is configured in the repository.

## Run locally

### Requirements

- Node.js compatible with the installed Next.js version.
- pnpm (the package manifest declares `pnpm@12.3.4`).
- Python 3.10+ recommended for the optional Python API and tests, plus `pip`.
- A modern browser for microphone features. Use `localhost` or HTTPS for microphone access, and grant the browser permission.

### Start the web application

```bash
cd project
pnpm install
pnpm dev
```

Open <http://localhost:3000>. Text planning works without AI credentials. For microphone recording in local mode, the application may download the Whisper Tiny model on its first use; browser speech recognition may also be available depending on the browser.

Production build and server:

```bash
cd project
pnpm build
pnpm start
```

### Start the optional Python API

```bash
cd backend
python -m venv .venv
# macOS/Linux:
source .venv/bin/activate
# Windows PowerShell:
# .venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

The Python service is available at <http://localhost:8000>; its health endpoint is <http://localhost:8000/health>. This service is useful for developing/testing the Python implementation, but it is not required by the default Next.js app.

## Configuration

Copy `project/.env.example` to `project/.env.local` to configure the Next.js app. All AI keys are optional; set one provider key to enable cloud-assisted voice processing and NLU:

```dotenv
GEMINI_API_KEY=...
# Or use one of:
# OPENAI_API_KEY=...
# GROQ_API_KEY=...
```

When multiple server keys are set, `getConfiguredProviders()` and `processVoiceTurn()` select Gemini first, then OpenAI, then Groq, otherwise the local parser. The settings UI can also accept a user-provided key, which is held in browser `sessionStorage` for that session and sent to the server route for use. Treat such keys as secrets and do not share screenshots or browser sessions containing them.

`project/.env.example` also documents `NEXT_PUBLIC_API_URL` for pointing planning requests at an external endpoint. The bundled FastAPI endpoint currently uses a different request/response model from the frontend TypeScript planner, so simply setting this variable to the bundled Python `/api/plan` endpoint is **not a verified working integration**. An adapter or contract alignment is needed before using the Python planner as the Next.js frontend's planning API.

The Python CORS middleware currently permits `http://localhost:3000` and `http://127.0.0.1:3000`. If you change the development host or deploy the service, update the CORS allowlist deliberately.

## HTTP API

The default UI calls these Next.js route handlers (all relative to the Next.js origin):

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Reports Next.js API health and which AI providers are configured. |
| `POST` | `/api/voice-agent` | Processes a transcript or multipart audio plus conversation state; returns extracted slots, follow-up prompt, and security flags. |
| `POST` | `/api/plan` | Validates a read-only planner action and returns generated route options and state. |
| `POST` | `/api/localize-summary` | Localizes a route summary where supported by a configured AI provider. |
| `POST` | `/api/auth/register` | Creates a local prototype account. |
| `POST` | `/api/auth/login` | Signs in and issues the session cookie. |
| `GET` | `/api/auth/me` | Returns the current session's public user, if any. |
| `POST` | `/api/auth/logout` | Clears the session. |
| `POST` | `/api/user/trips` | Adds/deletes history, saves/deletes plans, completes plans, and adds previous journeys. |

The optional Python API exposes `GET /health`, `POST /api/validate-slots`, and `POST /api/plan`. Its `/api/plan` accepts `action`, `query`, and `session_state`; unlike the Next.js handler, it returns both `routes` and `visible_routes` using Python Pydantic models.

## Tests

The repository's Python tests cover route generation and effective connection-buffer calculations, filter conflict suggestions, Hinglish/station parsing, session-state merging, safe defaults, sanitization, action allowlisting, and numeric bounds.

From the repository root:

```bash
python -m venv .venv
# Activate the environment, then:
pip install -r backend/requirements.txt
python -m unittest discover -s tests -v
```

There is no test script declared in `project/package.json`; the available package scripts are `dev`, `build`, and `start`.

## Data, security, and limitations

- **Not live railway data:** `rail-engine.ts` and `planner.py` use a curated station set, a small set of named train examples, geographic estimates, and deterministic pseudo-random values seeded from the route request. Many generated train labels, fares, times, seat counts, and delays are illustrative. They are not sourced from a live Indian Railways/IRCTC feed.
- **Read-only scope:** Actions are restricted to `SEARCH_ROUTES`, `REFINE_FILTERS`, `SKIP_FOLLOWUP`, `RESET_FILTERS`, and `EXPLAIN_CONFLICT`. Booking and payment requests are explicitly blocked; no booking integration is implemented.
- **Input handling:** The TypeScript and Python security modules cap input length, remove recognized injection patterns, redact patterns for sensitive values, flag booking/payment language, validate actions, and clamp planner numeric values. These are prototype safeguards, not a substitute for a full security review.
- **Demo storage:** `auth-store.ts` stores accounts, histories, and plans in `.data/db.json` beneath the Next.js working directory. This is suitable only for local/demo usage; it is not a concurrent, durable, or production-ready database. The source includes a seeded demo account (`demo@vaniyatra.in` / `Demo@1234`) and sample records. Change/remove this seed before any public deployment.
- **Session secret:** `auth-store.ts` falls back to a hard-coded local development `SESSION_SECRET` when the environment variable is absent. Configure a strong secret in the server environment and replace file-backed storage before deployment.
- **AI privacy and availability:** Cloud voice processing sends audio/transcripts to the selected external AI provider. Review that provider's data policies before use. Cloud calls may fail or be rate-limited; the voice flow falls back to local parsing where possible. Browser Whisper's first model download requires network connectivity.
- **Build checking:** `project/next.config.mjs` sets `typescript.ignoreBuildErrors: true`. A successful Next.js build therefore does not guarantee that all TypeScript errors are caught; run suitable type checks as part of development/CI.
- **Python integration:** The FastAPI planner and TypeScript planner duplicate domain logic and do not currently share a common schema contract. Keep both implementations' station data, bounds, and behavior aligned if developing an adapter.

## Development notes

- The TypeScript planner is the source used by the default web experience. When changing route logic, review `project/lib/rail-engine.ts` and the matching Python logic in `backend/app/planner.py` if parity is expected.
- Keep station codes consistent between planner, refiner, and UI. Station aliases and multilingual data live in `project/lib/rail-engine.ts`, `project/lib/indian-languages.ts`, and `backend/app/refiner.py`.
- Preserve the required-slot behavior when changing voice/NLU: origin, destination, date, travel class confirmation, and passenger count are required before the conversational flow marks a turn ready to search; budget is optional.
- Verify all displayed route details against a trusted live source before relying on them for an actual journey.
