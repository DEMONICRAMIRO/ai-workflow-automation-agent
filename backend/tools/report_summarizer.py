"""Report Summarizer tool.

Sends a summary email to a recipient via the SendGrid v3 Mail Send API.
Uses ``httpx.AsyncClient`` for the outbound HTTP call — never the
synchronous ``requests`` library.
"""

from __future__ import annotations

import os
from typing import Any

import httpx
from pydantic import BaseModel, Field


# ---------------------------------------------------------------------------
# Pydantic I/O models
# ---------------------------------------------------------------------------

class ReportSummarizerInput(BaseModel):
    """Input schema for the report_summarizer tool."""

    content: str = Field(
        ...,
        description="The body content / summary to send in the email.",
    )
    recipient: str = Field(
        ...,
        description="Recipient email address.",
    )
    subject: str | None = Field(
        default=None,
        description="Optional email subject line. Defaults to 'Workflow Report Summary'.",
    )


class ReportSummarizerOutput(BaseModel):
    """Output schema for the report_summarizer tool."""

    status: str
    message_id: str | None = None
    error: str | None = None


# ---------------------------------------------------------------------------
# SendGrid configuration
# ---------------------------------------------------------------------------

SENDGRID_API_URL: str = "https://api.sendgrid.com/v3/mail/send"
SENDGRID_API_KEY: str = os.getenv("SENDGRID_API_KEY", "")
SENDER_EMAIL: str = os.getenv("SENDER_EMAIL", "noreply@aiworkflowagent.com")
SENDER_NAME: str = os.getenv("SENDER_NAME", "AI Workflow Agent")


# ---------------------------------------------------------------------------
# Tool entry-point
# ---------------------------------------------------------------------------

async def report_summarizer(input: ReportSummarizerInput) -> dict[str, Any]:
    """Send an email summary via the SendGrid API.

    Returns a JSON-serialisable dict that always contains a ``status`` key.
    On failure the dict contains ``{"status": "failed", "error": "<message>"}``.
    """
    try:
        if not SENDGRID_API_KEY:
            raise ValueError(
                "SENDGRID_API_KEY environment variable is not set. "
                "Cannot send email without a valid API key."
            )

        subject = input.subject or "Workflow Report Summary"

        payload: dict[str, Any] = {
            "personalizations": [
                {
                    "to": [{"email": input.recipient}],
                    "subject": subject,
                }
            ],
            "from": {
                "email": SENDER_EMAIL,
                "name": SENDER_NAME,
            },
            "content": [
                {
                    "type": "text/plain",
                    "value": input.content,
                },
                {
                    "type": "text/html",
                    "value": (
                        f"<html><body>"
                        f"<h2>{subject}</h2>"
                        f"<div style='white-space:pre-wrap;'>{input.content}</div>"
                        f"</body></html>"
                    ),
                },
            ],
        }

        headers: dict[str, str] = {
            "Authorization": f"Bearer {SENDGRID_API_KEY}",
            "Content-Type": "application/json",
        }

        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.post(
                SENDGRID_API_URL,
                json=payload,
                headers=headers,
            )

        # SendGrid returns 202 Accepted on success
        if response.status_code not in (200, 201, 202):
            error_body = response.text
            raise httpx.HTTPStatusError(
                f"SendGrid returned {response.status_code}: {error_body}",
                request=response.request,
                response=response,
            )

        # Extract the message ID from the response header
        message_id = response.headers.get("X-Message-Id", None)

        result = ReportSummarizerOutput(
            status="success",
            message_id=message_id,
        )
        return result.model_dump()

    except Exception as e:
        return {"status": "failed", "error": str(e)}
