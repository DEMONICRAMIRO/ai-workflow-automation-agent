"""FastAPI application entrypoint.

Initializes the FastAPI app, configures CORS middleware for the frontend
origin, registers all API routers, and serves uploaded files as static assets.
"""

from contextlib import asynccontextmanager
from collections.abc import AsyncGenerator
from typing import Any

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from config import FRONTEND_ORIGIN
from db.client import engine
from db.models import Base
from routers import agent, logs, upload


# ---------------------------------------------------------------------------
# Lifespan — create DB tables on startup
# ---------------------------------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    """Create database tables (if they don't exist) on startup."""
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield


# ---------------------------------------------------------------------------
# App instance
# ---------------------------------------------------------------------------

app = FastAPI(
    title="AI Workflow Automation Agent",
    version="1.0.0",
    description="Conversational AI agent that translates natural language commands into multi-step workflow executions.",
    lifespan=lifespan,
)

# ---------------------------------------------------------------------------
# CORS — allow requests from the frontend origin only
# ---------------------------------------------------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_ORIGIN],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Router registration
# ---------------------------------------------------------------------------
app.include_router(agent.router, tags=["Agent"])
app.include_router(logs.router, tags=["Logs"])
app.include_router(upload.router, tags=["Upload"])

# ---------------------------------------------------------------------------
# Serve uploaded files as static assets
# ---------------------------------------------------------------------------
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")


# ---------------------------------------------------------------------------
# Health check
# ---------------------------------------------------------------------------

@app.get("/health", tags=["Health"])
async def health_check() -> dict[str, str]:
    """Health-check endpoint."""
    return {"status": "ok"}


@app.get("/tools", tags=["Tools"])
async def list_tools():
    """Return metadata for all registered tools."""
    from tools.registry import TOOL_REGISTRY
    from fastapi.responses import JSONResponse

    data = [
        {"name": entry.name, "description": entry.description}
        for entry in TOOL_REGISTRY.values()
    ]
    return JSONResponse(content=data)
