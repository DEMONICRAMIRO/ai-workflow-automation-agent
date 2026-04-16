"""Meeting Scheduler tool.

Creates a Google Calendar event using the Google Calendar API.
Accepts a title, datetime string, and list of attendees.
Returns the event ID and a direct link to the created event.
"""

from __future__ import annotations

import asyncio
import os
from datetime import datetime, timedelta
from typing import Any

from google.oauth2.service_account import Credentials
from googleapiclient.discovery import build
from pydantic import BaseModel, Field


# ---------------------------------------------------------------------------
# Pydantic I/O models
# ---------------------------------------------------------------------------

class MeetingSchedulerInput(BaseModel):
    """Input schema for the meeting_scheduler tool."""

    title: str = Field(..., description="Title / subject of the meeting.")
    datetime_str: str = Field(
        ...,
        alias="datetime",
        description="Start date-time of the meeting in ISO-8601 format (e.g. '2025-06-15T10:00:00').",
    )
    attendees: list[str] = Field(
        ...,
        description="List of attendee email addresses.",
    )
    duration_minutes: int = Field(
        default=30,
        description="Meeting duration in minutes. Defaults to 30.",
    )
    timezone: str = Field(
        default="Asia/Kolkata",
        description="IANA timezone for the event. Defaults to Asia/Kolkata.",
    )


class MeetingSchedulerOutput(BaseModel):
    """Output schema for the meeting_scheduler tool."""

    status: str
    event_id: str | None = None
    event_link: str | None = None
    error: str | None = None


# ---------------------------------------------------------------------------
# Google Calendar constants
# ---------------------------------------------------------------------------

SCOPES: list[str] = ["https://www.googleapis.com/auth/calendar"]
GOOGLE_CREDENTIALS_PATH: str = os.getenv(
    "GOOGLE_APPLICATION_CREDENTIALS", "credentials.json"
)
GOOGLE_CALENDAR_ID: str = os.getenv("GOOGLE_CALENDAR_ID", "primary")


# ---------------------------------------------------------------------------
# Internal helper
# ---------------------------------------------------------------------------

def _build_calendar_service() -> Any:
    """Build an authorised Google Calendar API v3 service using a service-account."""
    credentials = Credentials.from_service_account_file(
        GOOGLE_CREDENTIALS_PATH, scopes=SCOPES
    )
    service = build("calendar", "v3", credentials=credentials, cache_discovery=False)
    return service


def _create_event(
    service: Any,
    title: str,
    start_iso: str,
    end_iso: str,
    timezone: str,
    attendees: list[str],
) -> dict[str, Any]:
    """Synchronously insert a Calendar event and return the API response."""
    event_body: dict[str, Any] = {
        "summary": title,
        "start": {"dateTime": start_iso, "timeZone": timezone},
        "end": {"dateTime": end_iso, "timeZone": timezone},
        "attendees": [{"email": email} for email in attendees],
        "reminders": {"useDefault": True},
    }
    created = (
        service.events()
        .insert(calendarId=GOOGLE_CALENDAR_ID, body=event_body, sendUpdates="all")
        .execute()
    )
    return created


# ---------------------------------------------------------------------------
# Tool entry-point
# ---------------------------------------------------------------------------

async def meeting_scheduler(input: MeetingSchedulerInput) -> dict[str, Any]:
    """Create a Google Calendar event and return its link.

    The Google client library is synchronous, so the blocking call is
    delegated to a thread via ``asyncio.to_thread`` to avoid stalling
    the FastAPI event loop.

    Returns a JSON-serialisable dict that always contains a ``status`` key.
    On failure the dict contains ``{"status": "failed", "error": "<message>"}``.
    """
    try:
        # Parse the start time and compute the end time
        start_dt = datetime.fromisoformat(input.datetime_str)
        end_dt = start_dt + timedelta(minutes=input.duration_minutes)

        start_iso = start_dt.isoformat()
        end_iso = end_dt.isoformat()

        # Build the service (sync) — offload to a thread
        service = await asyncio.to_thread(_build_calendar_service)

        # Create the event (sync) — offload to a thread
        created_event = await asyncio.to_thread(
            _create_event,
            service,
            input.title,
            start_iso,
            end_iso,
            input.timezone,
            input.attendees,
        )

        result = MeetingSchedulerOutput(
            status="success",
            event_id=created_event.get("id"),
            event_link=created_event.get("htmlLink"),
        )
        return result.model_dump()

    except Exception as e:
        return {"status": "failed", "error": str(e)}
