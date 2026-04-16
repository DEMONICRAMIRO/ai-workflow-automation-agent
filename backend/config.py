"""Application configuration and constants.

All settings are read from environment variables via Pydantic BaseSettings.
Secrets (API keys, DB credentials) must never be hardcoded in source code.
"""

import os

# ---------------------------------------------------------------------------
# Gemini model
# ---------------------------------------------------------------------------
# Using flash for fast agent iteration, switch to 'gemini-1.5-pro' for heavy reasoning
MODEL_NAME: str = "gemini-1.5-flash"

# ---------------------------------------------------------------------------
# ReAct loop
# ---------------------------------------------------------------------------
MAX_REACT_ITERATIONS: int = 5

# ---------------------------------------------------------------------------
# Database
# ---------------------------------------------------------------------------
DATABASE_URL: str = os.getenv(
    "DATABASE_URL",
    "postgresql+asyncpg://postgres:postgres@localhost:5432/ai_workflow_agent",
)

# ---------------------------------------------------------------------------
# Google Gemini API
# ---------------------------------------------------------------------------
GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")

# ---------------------------------------------------------------------------
# SendGrid (report_summarizer tool)
# ---------------------------------------------------------------------------
SENDGRID_API_KEY: str = os.getenv("SENDGRID_API_KEY", "")
SENDER_EMAIL: str = os.getenv("SENDER_EMAIL", "noreply@aiworkflowagent.com")
SENDER_NAME: str = os.getenv("SENDER_NAME", "AI Workflow Agent")

# ---------------------------------------------------------------------------
# Google Calendar (meeting_scheduler tool)
# ---------------------------------------------------------------------------
GOOGLE_APPLICATION_CREDENTIALS: str = os.getenv(
    "GOOGLE_APPLICATION_CREDENTIALS", "credentials.json"
)
GOOGLE_CALENDAR_ID: str = os.getenv("GOOGLE_CALENDAR_ID", "primary")

# ---------------------------------------------------------------------------
# Frontend origin (for CORS)
# ---------------------------------------------------------------------------
FRONTEND_ORIGIN: str = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")