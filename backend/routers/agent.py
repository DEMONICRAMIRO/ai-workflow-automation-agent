"""Agent router.

POST /agent  — Submit a natural language command.
               Returns the final answer and full execution trace.
GET  /tools  — List all registered tools and their schemas.
"""

from __future__ import annotations

import uuid
from typing import Any

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from db.client import get_db
from functions.agent import AgentResult, run_agent
from functions.tool_definitions import get_tool_definitions

router = APIRouter()


# ---------------------------------------------------------------------------
# Request / response schemas
# ---------------------------------------------------------------------------

class AgentRequest(BaseModel):
    """Body for ``POST /agent``."""

    command: str = Field(..., description="Natural language command to execute.")
    session_id: str | None = Field(
        default=None,
        description="Optional session ID to continue a previous conversation.",
    )
    file_url: str | None = Field(
        default=None,
        description="Optional URL of an uploaded file to include in the command.",
    )


class ToolInfoResponse(BaseModel):
    """Single entry returned by ``GET /tools``."""

    name: str
    description: str
    input_schema: dict[str, Any]


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@router.post("/agent", response_model=AgentResult)
async def agent_endpoint(
    body: AgentRequest,
    db: AsyncSession = Depends(get_db),
) -> AgentResult:
    """Run the ReAct agent loop for a user command."""
    try:
        session_uuid = uuid.UUID(body.session_id) if body.session_id else None
    except ValueError:
        raise HTTPException(
            status_code=422,
            detail=f"Invalid session_id format: {body.session_id}",
        )

    try:
        result = await run_agent(
            user_command=body.command,
            db=db,
            session_id=session_uuid,
            file_url=body.file_url,
        )
        return result
    except RuntimeError as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/tools", response_model=list[ToolInfoResponse])
async def list_tools() -> list[dict[str, Any]]:
    """Return the list of registered tools and their input schemas."""
    return get_tool_definitions()
