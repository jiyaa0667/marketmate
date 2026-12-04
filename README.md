# MarketMate AI – Your Personal AI Marketing Assistant

> **"Your Business. Your Strategy. Your AI Marketing Partner."**  
> *Plan smarter, market better, and grow faster with AI.*

MarketMate AI is a full-stack SaaS web application built for small business owners, startups, entrepreneurs, home businesses, and solo creators. Users enter their business profile, marketing goals, target audience, INR (`₹`) budget, preferred platforms, and daily time commitment to generate a structured, personalised marketing strategy and 7-day execution plan.

---

## Key Features

### 1. Landing Experience & Interactive Toolkit
- **Hero & Interactive Workspace Preview:** Live preview of a weekly content calendar, target segments, and INR budget split.
- **Problem, Solution & 4-Step Workflow:** Clearly frames small-business marketing challenges and how MarketMate AI solves them.
- **8-Tool Features Grid:** Quick-launch cards for Strategy Generation, 7-Day Plans, Target Audience Analysis, Caption Writing, Hashtags, INR Budget Planning, Campaign Ideas, and Performance Tracking.

### 2. AI Marketing Strategy Builder
- **Structured Intake Form:** Validated inputs for Business Information, Marketing Goals, Target Audience, Monthly Budget in INR (`₹0` to `₹10,000+` or custom), Platforms (`Instagram`, `WhatsApp`, `Facebook`, `YouTube`, `LinkedIn`, `Pinterest`), and Daily Time Commitment (`30 minutes` to `4+ hours`).
- **8-Part AI Output:**
  1. **Business Analysis:** Overview, key selling points, and growth opportunities.
  2. **Audience Targeting:** Three distinct buyer segments with age range, interests, best platform, and buying motivation.
  3. **Marketing Strategy:** Recommended channels, content strategy, customer acquisition loop, and promotional ideas.
  4. **7-Day Marketing Plan:** Interactive table with daily themes, platforms, content ideas, ready-to-post captions, hashtags, target audience, and KPIs.
  5. **Budget Allocation:** Interactive SVG donut chart and INR breakdown across ads, content, promotions, and creator seeding.
  6. **Daily Action Plan:** Realistic tasks sized to the user's daily available time.
  7. **Performance Tracking:** Measurable weekly/bi-weekly KPIs and measurement methods.
  8. **Additional Recommendations:** Practical category-specific tips.

### 3. Editing, Refinement & Exports
- **Section-Targeted AI Refinements:** Ask follow-up adjustments (e.g., *"Make Day 3 more engaging."*, *"Reduce my budget to ₹3,000."*) that update only the relevant sections.
- **Inline Editing:** Edit overview copy, content strategy, and individual 7-day plan rows directly in the UI.
- **One-Click Exports:** Copy individual captions or the full strategy to clipboard, or download a formatted multi-section PDF via `jsPDF`.

### 4. AI Marketing Chat Assistant
- Context-aware conversational assistant that references your business profile and generated strategy.
- Includes suggested prompts, session history, message copy buttons, and response regeneration.

### 5. Google Drive Integration
- **Sign in with Google** via Firebase Authentication (with in-memory OAuth access token caching).
- **Save Strategies to Drive:** Export any generated marketing plan directly as a formatted Google Doc.
- **Import Briefs:** Search and browse Drive files and import Google Docs, Sheets, or text files directly into your business description.
- **File Management:** Rename or delete Drive files with explicit confirmation dialogs.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide React
- **Backend:** Express (`server.ts`) serving both `/api/*` routes and Vite middleware in development / static `dist/` in production
- **AI SDK:** `@google/genai` (server-side Gemini integration using `gemini-4-hydrogen` with `ThinkingLevel.LOW`, structured JSON `responseSchema`, retry backoff, and `gemini-3.1-flash-lite` fallback)
- **Auth & Workspace API:** Firebase Auth + Google Drive REST API v3
- **PDF Export:** `jspdf`

---

## Project Structure

```text
├── server.ts                          # Express server, Vite dev middleware, and Gemini API routes
├── firebase-applet-config.json        # Firebase Auth & OAuth client configuration
├── index.html                         # HTML entry point and metadata
├── metadata.json                      # App manifest & server capabilities
├── package.json                       # Scripts and dependencies
└── src/
    ├── App.tsx                        # Main application shell & section navigation
    ├── index.css                      # Tailwind v4 theme tokens & Google Sign-In styles
    ├── types/marketing.ts             # TypeScript interfaces for inputs, strategy, and chat
    ├── data/demoStrategy.ts           # Example business preset & fallback demo generator
    ├── services/googleDrive.ts        # Firebase Google Sign-In & Drive v3 API helpers
    ├── utils/
    │   ├── apiClient.ts               # Safe JSON fetch helper with retry handling
    │   └── exportStrategy.ts          # Clipboard text formatter & jsPDF exporter
    └── components/
        ├── Navbar.tsx                 # Responsive 3-zone top navigation bar
        ├── HeroSection.tsx            # Hero banner & interactive dashboard preview
        ├── LandingSections.tsx        # Problem, Solution, 8-Tool Grid, and How It Works
        ├── AssistantWorkspace.tsx     # Strategy Builder form, Demo fallback, and workspace tabs
        ├── StrategyResults.tsx        # 8-part strategy renderer, SVG chart, editing & exports
        ├── MarketingChat.tsx          # Conversational AI marketing chat interface
        ├── GoogleDrivePanel.tsx       # Google Drive browser, brief importer & file manager
        ├── GoogleSignInButton.tsx     # Official Google Sign-In button component
        └── BenefitsAndFooter.tsx      # Benefits section, CTA banner, and footer
```

---

## API Endpoints

All AI calls run on the backend in `server.ts` so `GEMINI_API_KEY` is never exposed to the browser:

- `GET /api/health` — Returns `{ ok: true, aiConfigured: boolean }`.
- `POST /api/strategy/generate` — Generates the full 8-part structured marketing strategy JSON from form inputs.
- `POST /api/strategy/refine` — Updates only the requested sections of an existing strategy based on a user instruction.
- `POST /api/chat` — Context-aware marketing chat using the current business profile, strategy summary, and recent messages.

---

## Getting Started

### Prerequisites
- **Node.js** `v22+` (uses native TypeScript type stripping for `npm start`)
- A **Gemini API Key** configured as `GEMINI_API_KEY`

### Environment Variables
See `.env.example`:

```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
APP_URL="http://localhost:3000"
```

### Installation & Commands

```bash
# Install dependencies
npm install

# Run full-stack development server (Express + Vite on port 3000)
npm run dev

# Type-check with TypeScript
npm run lint

# Build client assets for production
npm run build

# Start production server (serves dist/ and /api/* on port 3000)
NODE_ENV=production npm start
```
