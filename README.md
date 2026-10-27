# DealScope — M&A Intelligence Workspace

An AI-powered M&A due diligence and competitive intelligence platform for financial analysts.

## Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, Vite, TypeScript, Recharts, Lucide |
| Backend | Node.js, Express, TypeScript |
| Database | MongoDB + Mongoose |
| Auth | JWT (Bearer tokens) |
| AI | OpenAI API (optional) |
| Styling | Vanilla CSS — warm editorial design system |

## Quick Start

### Prerequisites
- Node.js 18+
- MongoDB running locally (or MongoDB Atlas URI)

### 1. Install dependencies
```bash
npm run install:all
```

### 2. Configure the server
```bash
cp server/.env.example server/.env
# Edit server/.env:
#   MONGODB_URI=mongodb://localhost:27017/dealscope
#   JWT_SECRET=<generate a strong random secret>
#   OPENAI_API_KEY=<your key — optional, AI features only>
```

### 3. Seed the database (optional demo data)
```bash
npm run seed
```
Creates a demo user and a fictional sample acquisition deal:
- **Email:** `demo@dealscope.io`  
- **Password:** `DemoPass123!`  
- ⚠️ All seed data is illustrative and fictional — no real company data.

### 4. Start development servers
```bash
npm run dev
```
- Frontend: http://localhost:5173
- Backend API: http://localhost:5000/api

---

## Features

### M&A Due Diligence
- **Deal Workspaces** — Structured acquisition analysis per deal
- **Financial Analysis** — Upload CSV/Excel, auto-calculate margins, growth, leverage
- **Red Flag Engine** — Rule-based detection of financial warning signs
- **AI Commentary** — GPT-powered narrative interpretation of financial trends
- **Valuation Scenarios** — Base/downside/upside EV/EBITDA models with synergy modelling
- **EV Sensitivity Table** — EBITDA × multiple sensitivity matrix
- **Due Diligence Questions** — AI-generated question sets for management sessions
- **Document Management** — Upload, track, and manage deal documents
- **Report Generation** — Structured due diligence report export

### Competitive Intelligence
- **Competitor Profiles** — Strengths, weaknesses, differentiators, business model
- **Comparison Matrix** — Side-by-side competitive landscape view

### Risk Management
- **Risk Register** — Categorized risk items with severity, likelihood, ownership
- **Auto-detection** — Financial red flags automatically populate the risk register

### AI Workspace
- **Contextual Chat** — Ask questions about any deal in natural language
- **Structured Outputs** — All AI responses use Zod-validated JSON schemas
- **Graceful Fallback** — Core features work without an API key

---

## Architecture

```
dealscope/
├── client/                  # React + Vite frontend
│   ├── src/
│   │   ├── components/      # Sidebar, Modal, Charts, Badges, FileUpload
│   │   ├── contexts/        # AuthContext, ToastContext
│   │   ├── lib/             # api.ts (Axios), format.ts (utilities)
│   │   └── pages/           # All page components
│   └── vite.config.ts       # Proxy: /api → localhost:5000
│
└── server/                  # Express + TypeScript backend
    └── src/
        ├── models/          # Mongoose models (10 schemas)
        ├── routes/          # REST endpoints (versioned /api/v1)
        ├── services/
        │   ├── financialEngine.ts   # Deterministic calculations + red flags
        │   └── aiService.ts         # OpenAI structured output adapter
        ├── middleware/      # JWT auth, error handler
        └── seed.ts          # Demo data seeder
```

## API Endpoints

```
POST   /api/auth/register
POST   /api/auth/login
GET    /api/auth/me

GET    /api/deals
POST   /api/deals
GET    /api/deals/:id
PATCH  /api/deals/:id
DELETE /api/deals/:id

GET    /api/deals/:id/financials
POST   /api/deals/:id/financials/analyze

POST   /api/deals/:id/documents
GET    /api/deals/:id/documents
DELETE /api/documents/:id

GET    /api/deals/:id/findings
PATCH  /api/deals/:id/findings/:id

GET    /api/deals/:id/scenarios
POST   /api/deals/:id/scenarios
DELETE /api/deals/:id/scenarios/:id

GET    /api/deals/:id/competitors
POST   /api/deals/:id/competitors
PATCH  /api/deals/:id/competitors/:id
DELETE /api/deals/:id/competitors/:id

GET    /api/deals/:id/risks
POST   /api/deals/:id/risks
PATCH  /api/deals/:id/risks/:id
DELETE /api/deals/:id/risks/:id

POST   /api/deals/:id/reports
GET    /api/deals/:id/reports

POST   /api/deals/:id/ai/commentary     # Requires OPENAI_API_KEY
POST   /api/deals/:id/ai/questions      # Requires OPENAI_API_KEY
POST   /api/deals/:id/ai/assessment     # Requires OPENAI_API_KEY
GET    /api/deals/:id/ai/chat
POST   /api/deals/:id/ai/chat           # Requires OPENAI_API_KEY
```

## Disclaimers

- All sample/demo data is entirely fictional and illustrative.
- AI-generated content is labelled and does not constitute investment advice.
- Valuation scenarios are based solely on user-entered assumptions.
- This tool does not replace professional due diligence by qualified advisors.
