# IntHunt

**[Live demo → inthunt-app.vercel.app](https://inthunt-app.vercel.app)**

A resume-aware internship search for university students. Upload a PDF resume once, search live
postings across ten countries, and get a fit score, a cover-letter draft and interview questions
generated from your own projects — without leaving the app.

Built as a full-stack project: a FastAPI backend that parses resumes and talks to the Adzuna and
Groq APIs, and a React 19 frontend with its own design system. Both halves deploy to Vercel from
this repository — the API runs as a Python serverless function.

[![Deployed on Vercel](https://img.shields.io/badge/deployed-vercel-000?logo=vercel)](https://inthunt-app.vercel.app)
![React 19](https://img.shields.io/badge/react-19-087ea4?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/typescript-5-3178c6?logo=typescript&logoColor=white)
![FastAPI](https://img.shields.io/badge/fastapi-009688?logo=fastapi&logoColor=white)

![IntHunt landing page](docs/screenshots/landing.png)

> Searching works without an account. Resume upload, fit scoring and the coaches need a free
> sign-up, since they are tied to your own resume.

---

## Contents

- [What it does](#what-it-does)
- [Screenshots](#screenshots)
- [Two-tier matching](#two-tier-matching)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [API reference](#api-reference)
- [Project structure](#project-structure)
- [Design system](#design-system)
- [Deployment](#deployment)
- [Testing](#testing)
- [Known limitations](#known-limitations)

---

## What it does

| | |
|---|---|
| **Search ten countries** | Live postings from the Adzuna API across the US, UK, Canada, Australia, India, Germany, France, Netherlands, New Zealand and Singapore, de-duplicated and ranked |
| **Match estimates while you browse** | Every result is scored against your resume as it loads, by weighted keyword overlap computed in the browser — no API call, no wait |
| **Full resume analysis** | Open a role for an AI fit score, the skills that already line up, the gaps, and the specific edits to make before applying |
| **Cover letters from evidence** | Drafts are written from your parsed resume text, so they cite real projects. Copy, download or rewrite |
| **Application tracker** | A drag-and-drop board: shortlisted → applied → interviewing → offer → closed, with notes and dates on every card |
| **Two coaches** | One for resume wording, one for interview answers. Both read your uploaded resume before replying |
| **Interview practice** | Generate questions from your own resume, then answer them against a timer with word-count feedback |

---

## Screenshots

### Find roles

Live results with filters, sorting, and skill tags matched against your resume.

![Internship search results](docs/screenshots/search.png)

### Role detail

Fit score, skill overlap, eligibility signals parsed from the posting, and a cover-letter draft.

![Role detail panel](docs/screenshots/job-detail.png)

### Overview

Charts built from your own activity — fit scores per analysed role, recurring gaps, pipeline.

![Dashboard](docs/screenshots/dashboard.png)

### Application tracker

![Application tracker board](docs/screenshots/tracker.png)

### Resume

Detected skills grouped by area, recurring gaps across analysed roles, and the resume coach.

![Resume page](docs/screenshots/resume.png)

### Interview

![Interview preparation](docs/screenshots/interview.png)

### Dark theme

Light and dark are separately tuned palettes, not inversions of each other.

![Dashboard in dark theme](docs/screenshots/dashboard-dark.png)

---

## Two-tier matching

Scoring 50 search results with an LLM would mean 50 API calls per search. Matching runs in two
tiers instead:

**Tier 1 — Quick Match.** Your resume's skills are extracted once at upload against a fixed
vocabulary of 80+ technical and business terms (`src/lib/skills.ts`). Each posting is then scored
by weighted keyword overlap, with word-boundary matching so `intel` never matches `intelligent`.
Runs in the browser in a few milliseconds at zero cost, and is shown on each card as an estimate.

**Tier 2 — Full analysis.** The existing Groq call, run on demand from the role detail panel.
Results are stored locally and feed the dashboard charts.

A 50-result search therefore costs **one** API call, not fifty.

> Adzuna truncates job descriptions at 500 characters, so some listings carry too little text to
> estimate from. Those show no score rather than a fabricated one, and the results header says how
> many were scored.

---

## Tech stack

**Frontend** — React 19, TypeScript, Vite, Tailwind CSS, Radix UI primitives, Framer Motion,
Recharts, dnd-kit, Lucide icons

**Backend** — FastAPI, PyMuPDF (PDF parsing), httpx, OpenAI SDK pointed at Groq

**Services** — Adzuna (job listings), Groq (analysis and writing), Supabase (authentication)

---

## Getting started

### Prerequisites

- Node.js 20+
- Python 3.11+
- An [Adzuna API](https://developer.adzuna.com/) app ID and key — free
- A [Groq API](https://console.groq.com/) key — free tier available
- *(Optional)* A [Supabase](https://supabase.com/) project for authentication

### Clone

```bash
git clone https://github.com/vimarshkhattar/IntHunt.git
cd IntHunt
```

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Add your keys to `backend/.env`, then run:

```bash
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Open `http://127.0.0.1:8000/` to confirm the keys are detected:

```json
{ "status": "ok", "groq_configured": true, "adzuna_configured": true, "resume_loaded": false }
```

Interactive API docs are at `http://127.0.0.1:8000/docs`.

### Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open `http://127.0.0.1:5173`.

Both servers need to be running at once — the backend on `8000`, the frontend on `5173` — so
use two terminal tabs. In development the frontend calls `http://127.0.0.1:8000`; in a production
build it calls `/api` on its own origin, so no extra configuration is needed either way.

---

## Configuration

### `backend/.env`

| Variable | Required | Notes |
|---|---|---|
| `GROQ_API_KEY` | yes | From the Groq console |
| `ADZUNA_APP_ID` | yes | From the Adzuna developer portal |
| `ADZUNA_APP_KEY` | yes | |
| `GROQ_MODEL` | no | Defaults to `openai/gpt-oss-120b`. Groq retires model IDs periodically — override here rather than editing code |

### `frontend/.env`

| Variable | Required | Notes |
|---|---|---|
| `VITE_SUPABASE_URL` | no | Leave blank to run in open mode |
| `VITE_SUPABASE_ANON_KEY` | no | |
| `VITE_API_BASE_URL` | no | Defaults to `http://127.0.0.1:8000` |

**Open mode.** With both Supabase variables blank, every feature works without an account. When
they are set, searching and browsing stay open to guests while resume upload, matching, cover
letters and the coaches require a login.

Any email address works for sign-up — a personal address is expected, since that is what most
students apply from.

To find the Supabase values: open your project, go to **Project Settings → API**, and copy
`Project URL` and the `anon public` key.

---

## API reference

Every endpoint is stateless. Nothing is stored between requests, so the four analysis endpoints
take `resume_text` in the body.

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/` | Health check; reports whether each API key is configured |
| `GET` | `/search-jobs` | Searches Adzuna. Query params: `query`, `location`, `country`, `max_results` (10–100). Pages are fetched concurrently |
| `POST` | `/upload-resume` | Parses a PDF and returns its text, 5 MB maximum. Nothing is written to disk |
| `POST` | `/match-job` | Scores `resume_text` against a job description |
| `POST` | `/generate-cover-letter` | Generates a cover letter under 250 words from `resume_text` |
| `POST` | `/interview-questions` | Generates eight practice questions from `resume_text` |
| `POST` | `/chat` | Answers questions about internships, resumes and interviews; `resume_text` is optional |

Deployed, the same routes live under `/api` — for example `/api/search-jobs`.

```bash
# Local
curl "http://127.0.0.1:8000/search-jobs?query=data%20science&location=Toronto&country=ca&max_results=50"

# Deployed
curl "https://inthunt-app.vercel.app/api/"
```

---

## Project structure

```text
IntHunt/
├── backend/
│   ├── main.py                 # FastAPI app: parsing, Adzuna, Groq
│   ├── requirements.txt
│   └── uploads/                # Parsed resume cache (gitignored)
├── docs/screenshots/
└── frontend/
    └── src/
        ├── App.tsx             # Shell, hash router, lazy routes, providers
        ├── index.css           # Design tokens for light and dark
        ├── lib/
        │   ├── api.ts          # Typed API client
        │   ├── store.tsx       # App state and persistence
        │   ├── skills.ts       # Skill vocabulary and Quick Match
        │   ├── jobInsights.ts  # Eligibility and description parsing
        │   ├── applications.ts # Tracker model
        │   └── …               # motion, theme, toasts, types
        ├── components/
        │   ├── ui/             # Button, Layout, DataViz, Overlays, Skeleton
        │   ├── charts/         # Recharts wrappers, lazy loaded
        │   └── …               # Sidebar, TopBar, JobCard, JobDetail, AICoach
        └── pages/              # landing, overview, roles, tracker,
                                # resume, interview, playbook
```

Routes are code-split, so the first load ships the shell rather than every page's dependencies.
Recharts (~134 kB gzipped) loads only when there is data to chart.

---

## Design system

The UI runs on semantic CSS variables defined once in `src/index.css` — `--bg`, `--surface-1/2/3`,
three text roles (`--fg`, `--fg-2`, `--fg-3`), one accent, and two semantic colours. Tailwind maps
them to utility classes, so no component hardcodes a colour.

- **Warm neutral ramp** with a single ink-blue accent, reserved for the primary action, the current
  selection, and the leading bar in a chart
- **Light and dark are tuned separately.** All sixteen foreground/background pairs clear WCAG AA
  (4.5:1) in both themes
- **Type** — Instrument Sans for the interface, Newsreader for large headlines only, JetBrains Mono
  for every figure, with tabular numerals
- **Signature detail** — sections open with a hairline and a small mono number set in the margin,
  the way a marked-up page is annotated
- **Motion** — one easing curve, one entrance per view. No looping animation, no `transition-all`,
  and `prefers-reduced-motion` is respected

Reusable primitives live in `src/components/ui`.

---

## Deployment

The whole app runs on Vercel from this repository. `vercel.json` builds the React frontend to
`frontend/dist` and registers `api/index.py` as a Python serverless function, so one deploy
covers both halves and the frontend calls the API same-origin at `/api`.

The API is stateless by design — see [Two-tier matching](#two-tier-matching) and the note on the
resume below — which is what makes serverless viable.

To deploy your own copy:

1. Fork this repository and import it at [vercel.com/new](https://vercel.com/new)
2. **Root Directory must stay `./`.** There is no `package.json` at the repo root, so Vercel will
   suggest `frontend` — accepting that makes it ignore `vercel.json`, `api/` and `requirements.txt`,
   and you get a frontend with no backend
3. Set **Application Preset** to `Other`
4. Leave Build and Output Settings empty; `vercel.json` supplies them
5. Add the environment variables from the [Configuration](#configuration) table
6. Deploy, then add your deployment URL to Supabase under
   **Authentication → URL Configuration** as both Site URL and a Redirect URL

Check `https://your-deployment.vercel.app/api/` afterwards. It should return the health JSON with
both keys reported as configured.

`ALLOWED_ORIGINS` is not needed on Vercel: the frontend and API share an origin, so no CORS
preflight happens. It only matters if you host the backend separately.

## Testing

Verified with Playwright across seven routes in light and dark at 1440px, plus 390px mobile:

- 16/16 contrast pairs pass WCAG AA in both themes
- Zero horizontal overflow at every breakpoint; exactly one `<h1>` per route
- Keyboard navigation, visible focus rings, and 44px touch targets on coarse pointers
- End-to-end: live search, role detail, tracker save and drag, resume upload and skill detection

---

## Known limitations

- **The resume lives in your browser.** Upload parses the PDF and returns the text; the API stores
  nothing. That keeps it stateless and multi-user safe, but the resume is per-device and is sent
  with each request that needs it.
- **Backend endpoints are unauthenticated.** Supabase gates the UI only; the API itself is open to
  anyone who can reach it, which on a public deployment means anyone can spend your Groq quota.
  Verifying the Supabase JWT in a FastAPI dependency is the next step.
- **No rate limiting.** Running the full analysis on many roles makes one Groq call each.
- **Local persistence.** The tracker, match history, coach transcripts and saved interview answers
  live in browser local storage, so they are per-device.
- **Company logos are monograms.** Adzuna returns no logo URLs or company domains, so there is
  nothing to look one up with.
- **Eligibility signals are heuristics** over free-form posting text and are labelled as
  auto-detected rather than authoritative.

---

## Notes

API keys are read only from environment variables and are never bundled into the frontend. Model
responses are generated live; nothing is mocked or hardcoded. Always read a posting yourself before
applying.
