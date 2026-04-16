# PRD.md — AI Workflow Automation Agent

---

## 1. Project Overview

- **Product Name:** AI Workflow Automation Agent
- **Version:** 1.0.0
- **Status:** In Development
- **Owner:** Arjun

### Goal

- Build a conversational AI agent that translates natural language commands into multi-step, real-world workflow executions
- The agent must handle the full lifecycle: intent recognition → tool selection → execution → result synthesis → logging
- All actions must be traceable, auditable, and surfaced live in the frontend dashboard

### Core Capabilities

| Capability | Description |
|---|---|
| Intent Recognition | Parse free-text commands and identify the user's goal |
| Dynamic Tool Selection | Choose the correct tool(s) from the Tool Registry at runtime |
| Multi-Step Execution | Chain multiple tools in sequence, passing outputs as inputs |
| Action Logging | Persist every step — tool called, input, output, duration, status — to PostgreSQL |
| ReAct Loop | Iteratively reason, act, observe, and re-reason until the task is complete |

### Out of Scope (v1.0)

- Voice input
- Multi-user collaboration / shared sessions
- Custom tool creation by end users
- Mobile native app (PWA only)

---

## 2. User Stories

### Primary User: Knowledge Worker / Developer

#### Chat Interface

- As a user, I can type a natural language command (e.g., "Analyze this CSV and send a summary to my manager") into a chat input box and submit it
- As a user, I can attach a file (CSV) directly in the chat input before submitting
- As a user, I receive a final synthesized answer in the chat thread after the agent completes execution
- As a user, I can submit a follow-up command that builds on the previous result without losing context
- As a user, I see a loading indicator while the agent is processing

#### Live Execution Trace

- As a user, I can see a real-time trace panel that updates step-by-step as the agent reasons and acts
- As a user, each trace entry shows: step number, tool invoked, input summary, output summary, and duration in ms
- As a user, I can expand any trace entry to see the full raw input and output JSON
- As a user, failed steps are highlighted in red with an error message and the agent's recovery attempt

#### History & Audit Log

- As a user, I can open a log drawer that lists all past workflow runs for my session
- As a user, each log entry links to the full trace of that run
- As a user, I can filter logs by tool used, status (success / failed), and date

---

## 3. Technical Requirements

### 3.1 Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React (Vite) + Tailwind CSS | Dashboard UI, chat interface, trace panel |
| UI Generation | Google Stitch MCP | Generate all UI components and layout from this PRD |
| Backend | Python 3.11 + FastAPI | Agent logic, API endpoints, tool dispatch |
| Agent Loop | ReAct pattern via Anthropic Claude API | Reasoning and acting loop |
| Database | PostgreSQL (Supabase) | Action logs, session history, user data |
| ORM | SQLAlchemy (async) | Database models and queries |
| Tool Runtime | Plain Python async functions | Each tool is an isolated async coroutine |
| Deployment | Firebase Cloud Functions (backend) + Firebase Hosting (frontend) | Hosting and serverless execution |
| Secrets | Firebase Secrets Manager | API keys, DB credentials |

### 3.2 Architecture — ReAct Loop

```
User Command
     │
     ▼
FastAPI POST /agent
     │
     ▼
┌─────────────────────────────────┐
│           ReAct Loop            │
│                                 │
│  1. REASON — send command +     │
│     tool definitions to Claude  │
│                                 │
│  2. ACT — Claude returns        │
│     tool_use block              │
│                                 │
│  3. EXECUTE — dispatch to       │
│     Tool Registry               │
│                                 │
│  4. OBSERVE — send tool result  │
│     back to Claude              │
│                                 │
│  5. REPEAT or FINISH            │
└─────────────────────────────────┘
     │
     ▼
Log full trace to PostgreSQL
     │
     ▼
Return final answer to frontend
```

### 3.3 Tool Registry

| Tool Name | Trigger Keywords | Input | Output |
|---|---|---|---|
| `csv_analyzer` | "analyze", "CSV", "trends", "data" | `file_url: str`, `columns?: list[str]` | `{stats, trends, anomalies}` JSON |
| `meeting_scheduler` | "schedule", "meeting", "calendar", "book" | `title: str`, `datetime: str`, `attendees: list[str]` | `{event_id, event_link}` |
| `report_summarizer` | "summarize", "report", "send", "email" | `content: str`, `recipient: str`, `subject?: str` | `{message_id, status}` |

- Every tool is a standalone async Python function in `backend/tools/`
- Every tool has a Pydantic input model and a typed output model
- Tools are registered in `backend/tools/registry.py` as a dict — adding a new tool requires only one new entry
- Tool definitions (name, description, input_schema) are auto-generated from the registry and passed to Claude on every agent call

### 3.4 Database Schema

**Table: `sessions`**

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | Auto-generated |
| `user_id` | TEXT | From auth or anonymous session |
| `created_at` | TIMESTAMPTZ | Auto |

**Table: `action_logs`**

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | Auto-generated |
| `session_id` | UUID FK → sessions | Links to session |
| `step_number` | INT | Position in the ReAct loop |
| `intent` | TEXT | Claude's interpreted goal |
| `tool_used` | TEXT | Name from Tool Registry |
| `input` | JSONB | Full tool input payload |
| `output` | JSONB | Full tool output payload |
| `status` | TEXT | `success` or `failed` |
| `error_message` | TEXT | Null if success |
| `duration_ms` | INT | Execution time |
| `created_at` | TIMESTAMPTZ | Auto |

### 3.5 API Endpoints

| Method | Path | Description |
|---|---|---|
| `POST` | `/agent` | Submit a command; returns final answer + full trace |
| `GET` | `/logs` | Fetch paginated action logs for a session |
| `GET` | `/logs/{session_id}` | Fetch full trace for one session |
| `POST` | `/upload` | Upload a CSV file; returns a temporary file URL |
| `GET` | `/tools` | List all registered tools and their schemas |
| `GET` | `/health` | Health check |

### 3.6 Frontend Components

| Component | Purpose |
|---|---|
| `ChatInput` | Text field + file upload, fixed to bottom, POST to /agent |
| `ResultFeed` | Scrollable list of user commands and agent responses |
| `TracePanel` | Live step-by-step execution trace, expandable rows |
| `LogDrawer` | Collapsible sidebar showing historical run list |
| `ToolBadge` | Coloured pill showing which tool was invoked |
| `StatusIndicator` | Green/red dot for success/failed steps |

> **UI Generation Note:** All components above must be generated using the **Google Stitch MCP** tool, using this PRD as the design source. Stitch is responsible for layout, component structure, and visual styling. Do not hand-write component boilerplate — invoke Stitch for every new component.

---

## 4. Acceptance Criteria

### Workflow Execution

| # | Criterion | Test Method |
|---|---|---|
| AC-01 | Agent correctly identifies intent from a free-text command with no tool hint | Submit "What are the trends in my data?" with a CSV attached — assert `csv_analyzer` is called |
| AC-02 | Agent chains CSV → Email tools in a single command | Submit "Analyze this CSV and email the summary to test@test.com" — assert both tools fire in sequence and `output` of tool 1 is present in `input` of tool 2 |
| AC-03 | Agent successfully passes data from CSV tool to Email tool | Inspect `action_logs` — the `input.content` of `report_summarizer` must contain fields extracted from `csv_analyzer` output |
| AC-04 | Agent schedules a calendar event from natural language date | Submit "Schedule a team standup tomorrow at 10am" — assert Google Calendar event is created and event link is returned |
| AC-05 | Every tool execution writes a complete row to `action_logs` | After any workflow, query DB — assert row exists with non-null `tool_used`, `input`, `output`, `duration_ms` |
| AC-06 | Failed tool execution is caught, logged with `status=failed`, and agent attempts recovery | Force a bad CSV URL — assert `status=failed` row is written and Claude returns a user-facing error message |
| AC-07 | ReAct loop terminates within 5 iterations for any supported command | Instrument loop counter — assert no run exceeds 5 tool calls |
| AC-08 | API responds within 30 seconds for a 3-tool chained workflow | Load test with k6 — p95 latency < 30s |
| AC-09 | Frontend trace panel updates in real time as each step completes | Observe UI during execution — each step must appear before the final answer |
| AC-10 | PWA installs correctly on Android and iOS Chrome | Manual test — "Add to Home Screen" prompt appears on HTTPS URL |

---

## 5. Constraints

### Hard Constraints (Non-Negotiable)

- **UI generation must use Google Stitch MCP** — the frontend layout, component scaffolding, and visual design are entirely Stitch's responsibility based on this PRD. No hand-written component HTML/JSX boilerplate
- **Database is PostgreSQL only** — no Firestore, SQLite, or in-memory stores for persistent data
- **All backend routes must be async** — no synchronous blocking I/O anywhere in FastAPI
- **All secrets via environment variables** — no API keys in source code or version control
- **The ReAct loop must have a hard iteration cap of 5** — prevent infinite loops at the agent level
- **Every tool execution must be logged** — partial traces are a failure condition

### Technical Constraints

| Constraint | Reason |
|---|---|
| Python 3.11+ | Required for `asyncio` improvements used in FastAPI async patterns |
| SQLAlchemy async engine only | Synchronous DB calls block the event loop in FastAPI |
| Pydantic v2 for all models | FastAPI native, enforces type safety on tool inputs/outputs |
| Claude `claude-sonnet-4-20250514` model only | Sufficient capability, cost-efficient for tool use |
| Tool inputs must be serializable to JSON | Required for PostgreSQL JSONB logging |

### Design Constraints

- Mobile-first responsive layout
- The trace panel must be visible alongside the chat on desktop (side-by-side), and collapsible on mobile
- Dark mode support is required from day one
- No third-party UI component libraries (Stitch generates the components)

---

## 6. Milestones

| Phase | Deliverable | Target |
|---|---|---|
| 1 | Project scaffold, DB schema, env setup | Day 1 |
| 2 | All 3 tools built and tested in isolation | Day 1–2 |
| 3 | FastAPI agent endpoint with ReAct loop | Day 2 |
| 4 | PostgreSQL logging wired end-to-end | Day 2 |
| 5 | React frontend via Google Stitch MCP | Day 3 |
| 6 | Full integration test + deployment | Day 3–4 |