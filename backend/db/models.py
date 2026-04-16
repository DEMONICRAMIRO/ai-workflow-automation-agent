"""SQLAlchemy ORM models.

All models use DeclarativeBase with ``mapped_column`` / ``Mapped[T]``
annotations (SQLAlchemy 2.0 style).  Primary keys are UUIDs with
``default=uuid4``.

Tables defined here
-------------------
- **sessions** — one row per agent conversation session.
- **action_logs** — one row per tool execution step in the ReAct loop.
"""

from __future__ import annotations

import uuid
from datetime import datetime

from sqlalchemy import ForeignKey, String, Text, func
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


# ---------------------------------------------------------------------------
# Base class
# ---------------------------------------------------------------------------

class Base(DeclarativeBase):
    """Shared declarative base for all ORM models."""


# ---------------------------------------------------------------------------
# Sessions
# ---------------------------------------------------------------------------

class Session(Base):
    """Represents a single agent conversation session."""

    __tablename__ = "sessions"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[str] = mapped_column(
        String(255), nullable=False, default="anonymous"
    )
    created_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), nullable=False
    )

    # Relationship — one session → many action logs
    action_logs: Mapped[list["ActionLog"]] = relationship(
        back_populates="session",
        cascade="all, delete-orphan",
        order_by="ActionLog.step_number",
    )

    def __repr__(self) -> str:
        return f"<Session id={self.id!s:.8} user={self.user_id}>"


# ---------------------------------------------------------------------------
# Action Logs
# ---------------------------------------------------------------------------

class ActionLog(Base):
    """A single tool-execution step inside a ReAct loop run."""

    __tablename__ = "action_logs"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    session_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("sessions.id", ondelete="CASCADE"),
        nullable=False,
    )
    step_number: Mapped[int] = mapped_column(nullable=False)
    intent: Mapped[str | None] = mapped_column(Text, nullable=True)
    tool_used: Mapped[str] = mapped_column(String(100), nullable=False)
    input: Mapped[dict] = mapped_column(JSONB, nullable=False)
    output: Mapped[dict] = mapped_column(JSONB, nullable=False)
    status: Mapped[str] = mapped_column(String(20), default="success")
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    duration_ms: Mapped[int] = mapped_column(nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), nullable=False
    )

    # Relationship back to session
    session: Mapped["Session"] = relationship(back_populates="action_logs")

    def __repr__(self) -> str:
        return (
            f"<ActionLog step={self.step_number} tool={self.tool_used} "
            f"status={self.status}>"
        )
