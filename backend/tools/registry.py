"""Tool registry.

Central dict mapping tool names to their async handler functions.
The agent loop reads from this registry — it never imports tools directly.
Adding a new tool requires only one new entry here.
"""

from __future__ import annotations

from typing import Any, Callable, Coroutine

from pydantic import BaseModel

from tools.csv_analyzer import (
    CsvAnalyzerInput,
    csv_analyzer,
)
from tools.meeting_scheduler import (
    MeetingSchedulerInput,
    meeting_scheduler,
)
from tools.report_summarizer import (
    ReportSummarizerInput,
    report_summarizer,
)


# ---------------------------------------------------------------------------
# Registry type
# ---------------------------------------------------------------------------

ToolFunction = Callable[..., Coroutine[Any, Any, dict[str, Any]]]


class ToolEntry(BaseModel):
    """Metadata for a single registered tool."""

    name: str
    description: str
    input_model: type[BaseModel]
    function: ToolFunction  # type: ignore[type-arg]

    model_config = {"arbitrary_types_allowed": True}


# ---------------------------------------------------------------------------
# The registry — add new tools here
# ---------------------------------------------------------------------------

TOOL_REGISTRY: dict[str, ToolEntry] = {
    "csv_analyzer": ToolEntry(
        name="csv_analyzer",
        description=(
            "Analyse a CSV file. Fetches the file from a URL, computes "
            "column statistics, detects trends, and flags anomalies."
        ),
        input_model=CsvAnalyzerInput,
        function=csv_analyzer,
    ),
    "meeting_scheduler": ToolEntry(
        name="meeting_scheduler",
        description=(
            "Schedule a Google Calendar meeting. Creates an event with "
            "a title, date-time, and attendee list, then returns the event link."
        ),
        input_model=MeetingSchedulerInput,
        function=meeting_scheduler,
    ),
    "report_summarizer": ToolEntry(
        name="report_summarizer",
        description=(
            "Send a summary email via SendGrid. Accepts content, a "
            "recipient email, and an optional subject line."
        ),
        input_model=ReportSummarizerInput,
        function=report_summarizer,
    ),
}
