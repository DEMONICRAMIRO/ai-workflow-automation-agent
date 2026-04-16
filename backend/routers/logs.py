"""Logs router.

GET /logs              — Fetch paginated action logs (optionally filtered).
GET /logs/{session_id} — Fetch the full trace for a single session.
"""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from db.client import get_db
from db.models import ActionLog

router = APIRouter()


# ---------------------------------------------------------------------------
# Response schemas
# ---------------------------------------------------------------------------

class ActionLogResponse(BaseModel):
    """Serialised representation of a single action-log row."""

    id: str
    session_id: str
    step_number: int
    intent: str | None
    tool_used: str
    input: dict[str, Any]
    output: dict[str, Any]
    status: str
    error_message: str | None
    duration_ms: int
    created_at: datetime


class PaginatedLogsResponse(BaseModel):
    """Paginated list of action logs."""

    total: int
    page: int
    page_size: int
    items: list[ActionLogResponse]


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _row_to_response(row: ActionLog) -> ActionLogResponse:
    return ActionLogResponse(
        id=str(row.id),
        session_id=str(row.session_id),
        step_number=row.step_number,
        intent=row.intent,
        tool_used=row.tool_used,
        input=row.input,
        output=row.output,
        status=row.status,
        error_message=row.error_message,
        duration_ms=row.duration_ms,
        created_at=row.created_at,
    )


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@router.get("/logs", response_model=PaginatedLogsResponse)
async def get_logs(
    db: AsyncSession = Depends(get_db),
    page: int = Query(default=1, ge=1, description="Page number (1-indexed)."),
    page_size: int = Query(default=20, ge=1, le=100, description="Items per page."),
    tool: str | None = Query(default=None, description="Filter by tool name."),
    status: str | None = Query(default=None, description="Filter by status (success / failed)."),
) -> PaginatedLogsResponse:
    """Return paginated action logs with optional filters."""

    stmt = select(ActionLog).order_by(ActionLog.created_at.desc())

    if tool:
        stmt = stmt.where(ActionLog.tool_used == tool)
    if status:
        stmt = stmt.where(ActionLog.status == status)

    # Total count (unoptimised for simplicity — fine for v1)
    count_result = await db.execute(stmt)
    total = len(count_result.scalars().all())

    # Paginate
    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)
    result = await db.execute(stmt)
    rows = result.scalars().all()

    return PaginatedLogsResponse(
        total=total,
        page=page,
        page_size=page_size,
        items=[_row_to_response(r) for r in rows],
    )


@router.get("/logs/{session_id}", response_model=list[ActionLogResponse])
async def get_session_trace(
    session_id: str,
    db: AsyncSession = Depends(get_db),
) -> list[ActionLogResponse]:
    """Return the full ordered trace for a single session."""
    try:
        sid = uuid.UUID(session_id)
    except ValueError:
        raise HTTPException(status_code=422, detail="Invalid session_id format.")

    stmt = (
        select(ActionLog)
        .where(ActionLog.session_id == sid)
        .order_by(ActionLog.step_number)
    )
    result = await db.execute(stmt)
    rows = result.scalars().all()

    if not rows:
        raise HTTPException(
            status_code=404,
            detail=f"No logs found for session {session_id}.",
        )

    return [_row_to_response(r) for r in rows]
