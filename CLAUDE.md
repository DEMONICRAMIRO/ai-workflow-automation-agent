# CLAUDE.md — AI Coding Instructions

> This file tells Claude Code (and any AI coding assistant) exactly how to write code for this project.
> Read this before generating any file. Follow every rule below without exception.

---

## Project Context

- This is an AI Workflow Automation Agent
- Backend: Python 3.11 + FastAPI (async)
- Frontend: React (Vite) + Tailwind CSS, scaffolded via Google Stitch MCP
- Database: PostgreSQL via SQLAlchemy (async)
- Agent: Anthropic Claude API with ReAct loop + tool use

---

## Backend Rules (Python / FastAPI)

### General

- Use **Python 3.11+** syntax only
- Use **type hints on every function** — parameters and return types, no exceptions
- Use **Pydantic v2** for all request bodies, response models, and tool input/output schemas
- Use **`async def`** for every route handler and every function that touches the DB or an external API
- Never use `time.sleep()` — use `await asyncio.sleep()` if a delay is needed
- Never use `requests` library — use `httpx.AsyncClient` for all HTTP calls
- All files must have a module-level docstring describing what the file does

### FastAPI Specifics

- Register all routes using **APIRouter**, never directly on the `app` instance except in `main.py`
- Use **dependency injection** (`Depends`) for DB sessions and auth — never instantiate them inside route functions
- Return explicit **Pydantic response models** on every route (`response_model=...`)
- Use **HTTPException** with appropriate status codes for all error cases — never return error strings in 200 responses
- Enable **CORS** in `main.py` for the frontend origin only

```python
# Correct pattern — always do this
@router.post("/agent", response_model=AgentResponse)
async def run_agent(
    body: AgentRequest,
    db: AsyncSession = Depends(get_db),
) -> AgentResponse:
    ...
```

### Database (SQLAlchemy)

- Use **SQLAlchemy 2.0 async** engine and `AsyncSession` — never use the sync engine
- Define all models in `backend/db/models.py` using **DeclarativeBase**
- Use **`mapped_column`** and **`Mapped[T]`** type annotations (SQLAlchemy 2.0 style)
- Run all queries with `await session.execute(...)` — never use `.query()` (SQLAlchemy 1.x style)
- Always **commit and refresh** after an insert — never assume auto-commit
- Use **`UUID`** primary keys with `default=uuid4`

```python
# Correct model pattern
class ActionLog(Base):
    __tablename__ = "action_logs"
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid4)
    tool_used: Mapped[str] = mapped_column(String(100))
    input: Mapped[dict] = mapped_column(JSONB)
    status: Mapped[str] = mapped_column(String(20), default="success")
    created_at: Mapped[datetime] = mapped_column(default=func.now())
```

### Tools

- Every tool lives in its own file under `backend/tools/`
- Every tool is an **async function** with a Pydantic input model and typed return dict
- Every tool must handle its own exceptions internally and return `{"status": "failed", "error": str(e)}` — never let exceptions propagate to the agent loop uncaught
- Register every tool in `backend/tools/registry.py` — the agent loop reads from this registry, never imports tools directly

```python
# Correct tool pattern
async def csv_analyzer(input: CsvAnalyzerInput) -> dict:
    try:
        # ... logic
        return {"status": "success", "stats": {...}, "trends": [...]}
    except Exception as e:
        return {"status": "failed", "error": str(e)}
```

### Agent / ReAct Loop

- The ReAct loop must have a **hard iteration cap of 5** — raise an error if exceeded
- Log to PostgreSQL **after every tool execution**, not at the end of the loop
- Pass the **full conversation history** to Claude on each iteration — never truncate it
- Parse Claude's response for `tool_use` content blocks — use `content[i].type == "tool_use"` check
- Use `claude-sonnet-4-20250514` as the model — hardcode this as a constant in `backend/config.py`

---

## Frontend Rules (React)

### General

- Use **functional components only** — no class components anywhere
- Use **TypeScript** for all new files (`.tsx` / `.ts`)
- Use **React hooks** for all state and side effects (`useState`, `useEffect`, `useCallback`, `useMemo`)
- Never use `any` type in TypeScript — always define proper interfaces
- Co-locate component styles using **Tailwind utility classes** — no separate CSS files for components

### Component Structure

- One component per file
- File name matches the component name exactly (`ChatInput.tsx` exports `ChatInput`)
- Props must have a named interface defined above the component

```tsx
// Correct component pattern
interface ChatInputProps {
  onSubmit: (command: string, file?: File) => void;
  isLoading: boolean;
}

export function ChatInput({ onSubmit, isLoading }: ChatInputProps) {
  // ...
}
```

### Data Fetching

- Use **`fetch`** with `async/await` inside `useEffect` or event handlers — no class-based lifecycle methods
- Always handle loading, error, and empty states explicitly in every component that fetches data
- Define all API base URLs in a single `src/config.ts` file — never hardcode URLs in components

### UI Components

- **Do not hand-write component boilerplate** — use **Google Stitch MCP** to generate new components
- After Stitch generates a component, only modify it to wire up real data and handlers — do not redesign it
- All icons must use **lucide-react** — no other icon libraries

---

## File Structure

```
ai-workflow-agent/
├── backend/
│   ├── main.py                  # FastAPI app init, CORS, router registration
│   ├── config.py                # Constants: MODEL_NAME, DB_URL, etc.
│   ├── db/
│   │   ├── client.py            # Async engine + session factory
│   │   ├── models.py            # SQLAlchemy models
│   │   └── migrations/          # Alembic migration files
│   ├── functions/
│   │   ├── agent.py             # ReAct loop logic
│   │   └── tool_definitions.py  # Claude tool schema array
│   ├── tools/
│   │   ├── registry.py          # Tool registry dict
│   │   ├── csv_analyzer.py
│   │   ├── meeting_scheduler.py
│   │   └── report_summarizer.py
│   └── routers/
│       ├── agent.py             # POST /agent
│       ├── logs.py              # GET /logs
│       └── upload.py            # POST /upload
├── frontend/
│   ├── src/
│   │   ├── config.ts
│   │   ├── App.tsx              # Router shell + layout
│   │   ├── main.tsx             # Entry point with BrowserRouter
│   │   ├── index.css            # Veridian Logic design tokens
│   │   ├── components/
│   │   │   ├── Sidebar.tsx      # Glassmorphic sidebar nav
│   │   │   ├── ChatInput.tsx    # Text input + CSV file upload
│   │   │   ├── ResultFeed.tsx
│   │   │   ├── TracePanel.tsx
│   │   │   ├── LogDrawer.tsx
│   │   │   ├── ToolBadge.tsx
│   │   │   └── StatusIndicator.tsx
│   │   ├── views/
│   │   │   ├── DashboardHome.tsx  # / — live stats + activity
│   │   │   ├── ChatView.tsx       # /chat — chat + trace panel
│   │   │   ├── AnalyzeView.tsx    # /analyze — CSV analysis
│   │   │   └── LogsView.tsx       # /logs — full log history
│   │   └── types/
│   │       └── index.ts         # Shared TypeScript interfaces
│   └── public/
│       ├── manifest.json
│       └── sw.js
├── PRD.md
└── CLAUDE.md
```

---

## Do's and Don'ts

| Do | Don't |
|---|---|
| Use `async def` for every FastAPI route | Use synchronous DB drivers |
| Use Pydantic models for all I/O | Use raw dicts for request/response bodies |
| Use `Depends()` for DB sessions | Instantiate DB sessions inside route functions |
| Use `httpx.AsyncClient` for HTTP | Use `requests` library |
| Define TypeScript interfaces for all props | Use `any` or skip type annotations |
| Use Google Stitch MCP for UI generation | Hand-write component scaffolding |
| Log every tool call to PostgreSQL | Skip logging for "simple" tools |
| Cap the ReAct loop at 5 iterations | Allow unbounded agent loops |
| Store secrets in environment variables | Hardcode keys in any source file |
| Handle errors inside each tool function | Let tool exceptions bubble to the agent |