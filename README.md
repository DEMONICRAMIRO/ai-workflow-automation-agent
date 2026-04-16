# 🌿 AI Workflow Automation Agent

> A conversational AI agent that translates natural-language commands into multi-step workflow executions — powered by Google Gemini, FastAPI, and a dark-themed React dashboard.

![Python](https://img.shields.io/badge/Python-3.11+-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Gemini](https://img.shields.io/badge/Google_Gemini-1.5-4285F4?logo=google&logoColor=white)

---

## ✨ Features

| Feature | Description |
|---|---|
| **ReAct Agent Loop** | Iterative Reason → Act → Observe loop with a hard 5-iteration cap |
| **Tool Chaining** | Automatically chains CSV analysis → report summarization → email delivery |
| **CSV Analyzer** | Upload CSV files, get column statistics, trend detection, and anomaly flagging |
| **Meeting Scheduler** | Create Google Calendar events with attendees via natural language |
| **Report Summarizer** | Send formatted email summaries via SendGrid |
| **Multi-View Dashboard** | Glassmorphic dark-themed UI with 4 navigable views |
| **Real-Time Trace** | Watch the agent's step-by-step execution in a vertical timeline |
| **Execution Logs** | Paginated, filterable history of all tool executions |

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    React Frontend (Vite)                     │
│  Sidebar │ Dashboard │ Chat + Trace │ Analyze │ Logs        │
└────────────────────────┬────────────────────────────────────┘
                         │ REST API
┌────────────────────────▼────────────────────────────────────┐
│                   FastAPI Backend                            │
│  POST /agent  │  POST /upload  │  GET /logs  │  GET /tools  │
└────────┬───────────────┬───────────────┬────────────────────┘
         │               │               │
    ┌────▼────┐    ┌─────▼─────┐   ┌─────▼─────┐
    │  Gemini │    │  Tool     │   │ PostgreSQL│
    │  1.5    │◄──►│  Registry │   │  (Logs)   │
    │  Flash  │    └───────────┘   └───────────┘
    └─────────┘
```

---

## 📁 Project Structure

```
ai-workflow-agent/
├── backend/
│   ├── main.py                    # FastAPI app, CORS, router registration
│   ├── config.py                  # Constants: MODEL_NAME, DB_URL, etc.
│   ├── db/
│   │   ├── client.py              # Async SQLAlchemy engine + session
│   │   └── models.py              # Session & ActionLog ORM models
│   ├── functions/
│   │   ├── agent.py               # ReAct loop (Gemini integration)
│   │   └── tool_definitions.py    # Auto-generated Gemini tool schemas
│   ├── tools/
│   │   ├── registry.py            # Central tool registry
│   │   ├── csv_analyzer.py        # CSV statistics, trends, anomalies
│   │   ├── meeting_scheduler.py   # Google Calendar event creation
│   │   └── report_summarizer.py   # SendGrid email delivery
│   └── routers/
│       ├── agent.py               # POST /agent
│       ├── logs.py                # GET /logs
│       └── upload.py              # POST /upload
├── frontend/
│   ├── src/
│   │   ├── App.tsx                # Router shell + sidebar layout
│   │   ├── main.tsx               # Entry point with BrowserRouter
│   │   ├── index.css              # Veridian Logic design tokens
│   │   ├── config.ts              # API base URL
│   │   ├── components/
│   │   │   ├── Sidebar.tsx        # Glassmorphic sidebar navigation
│   │   │   ├── ChatInput.tsx      # Text input + CSV file upload
│   │   │   ├── ResultFeed.tsx     # Conversation feed
│   │   │   ├── TracePanel.tsx     # Vertical execution timeline
│   │   │   ├── LogDrawer.tsx      # Slide-in log overlay
│   │   │   ├── ToolBadge.tsx      # Colored tool pills
│   │   │   └── StatusIndicator.tsx # Success/failure dot
│   │   ├── views/
│   │   │   ├── DashboardHome.tsx  # / — live stats + recent activity
│   │   │   ├── ChatView.tsx       # /chat — chat feed + trace panel
│   │   │   ├── AnalyzeView.tsx    # /analyze — CSV analysis results
│   │   │   └── LogsView.tsx       # /logs — full log history
│   │   └── types/
│   │       └── index.ts           # Shared TypeScript interfaces
│   └── public/
│       ├── manifest.json
│       └── sw.js
├── CLAUDE.md                      # AI coding instructions
├── PRD.md                         # Product requirements document
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- **Python 3.11+**
- **Node.js 18+** and **npm**
- **PostgreSQL** (local or cloud — e.g. Supabase, Neon)
- **Google Gemini API key**
- **Google Calendar service account** (for meeting scheduler)
- **SendGrid API key** (for report summarizer)

### 1. Clone the repository

```bash
git clone https://github.com/DEMONICRAMIRO/ai-workflow-automation-agent.git
cd ai-workflow-automation-agent
```

### 2. Backend setup

```bash
cd backend

# Create a virtual environment
python -m venv venv
venv\Scripts\activate      # Windows
# source venv/bin/activate  # macOS/Linux

# Install dependencies
pip install -r requirements.txt

# Create .env file
cp .env.example .env       # Then edit with your actual keys
```

**`.env` file contents:**

```env
GEMINI_API_KEY=your-gemini-api-key
DATABASE_URL=postgresql+asyncpg://user:pass@host:5432/dbname
GOOGLE_APPLICATION_CREDENTIALS=credentials.json
GOOGLE_CALENDAR_ID=primary
SENDGRID_API_KEY=your-sendgrid-key
SENDER_EMAIL=noreply@yourdomain.com
FRONTEND_ORIGIN=http://localhost:5173
```

**Start the backend:**

```bash
uvicorn main:app --reload
# → http://127.0.0.1:8000
# → Swagger docs at http://127.0.0.1:8000/docs
```

### 3. Frontend setup

```bash
cd frontend

# Install dependencies
npm install

# Start the dev server
npm run dev
# → http://localhost:5173
```

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/agent` | Run the ReAct agent with a natural-language command |
| `POST` | `/upload` | Upload a CSV file, returns `file_url` |
| `GET` | `/logs` | Paginated action log history (filterable by tool/status) |
| `GET` | `/tools` | List all registered tools |
| `GET` | `/health` | Health check |

### Example: Run agent

```bash
curl -X POST http://localhost:8000/agent \
  -H "Content-Type: application/json" \
  -d '{"command": "Analyze the sales data", "user_id": "user-1", "file_url": "/uploads/sales.csv"}'
```

---

## 🎨 Design System — Botanical Observatory

The frontend uses the **Veridian Logic** design system (generated via Google Stitch MCP):

| Token | Value |
|-------|-------|
| Background | `#001718` (Deep Jungle) |
| Primary | `#A9D2B6` (Mint Green) |
| Surface Container | `#092324` |
| Glassmorphism | `rgba(11, 43, 38, 0.75)` + `backdrop-filter: blur(16px)` |
| Headlines | Space Grotesk |
| Body text | Manrope |

**Design principles:** No-line rule (structure via tonal layering, not borders), floating glassmorphic panels, dark atmospheric backgrounds.

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| **LLM** | Google Gemini 1.5 Flash |
| **Backend** | Python 3.11 + FastAPI (async) |
| **Database** | PostgreSQL via SQLAlchemy 2.0 (async) |
| **Frontend** | React 19 + TypeScript + Vite |
| **Styling** | Tailwind CSS 4 + custom Veridian Logic theme |
| **Icons** | lucide-react |
| **Routing** | react-router-dom |
| **UI Design** | Google Stitch MCP |

---

## 📄 License

This project is for educational and demonstration purposes.

---

<p align="center">
  Built with 🌿 by <strong>Arjun</strong> — Botanical Observatory v1.0
</p>
