"""ReAct loop logic.

Implements the iterative **Reason → Act → Observe** loop that drives the
agent.  Key invariants enforced here:

- Hard iteration cap of ``MAX_REACT_ITERATIONS`` (default 5).
- Logs to PostgreSQL **after every tool execution**, not at the end.
- Passes the **full** conversation history to Gemini on each iteration.
- Parses Gemini's response for `function_call` parts.
"""

from __future__ import annotations

import os
import json
import time
import uuid
from typing import Any

import google.generativeai as genai
from google.generativeai.types import content_types
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel, Field
from dotenv import load_dotenv

# Force Python to read the .env file so the API key is caught
load_dotenv()

from config import MAX_REACT_ITERATIONS, MODEL_NAME
from db.models import ActionLog, Session
from functions.tool_definitions import get_tool_definitions
from tools.registry import TOOL_REGISTRY

# ---------------------------------------------------------------------------
# Gemini Configuration
# ---------------------------------------------------------------------------

genai.configure(api_key=os.getenv("GEMINI_API_KEY"))

# ---------------------------------------------------------------------------
# System prompt
# ---------------------------------------------------------------------------

SYSTEM_PROMPT: str = (
    "You are an AI workflow automation agent. The user gives you a natural "
    "language command and you execute it by calling the tools available to you. "
    "Think step-by-step. If a task requires multiple tools, chain them: pass "
    "the output of one tool as the input to the next. When you have completed "
    "the task, reply with a clear, concise summary of what was done and the "
    "results."
)

# Initialize the Gemini model with the system prompt and tools
# Note: Ensure MODEL_NAME in your config is set to 'gemini-1.5-flash' or similar
model = genai.GenerativeModel(
    model_name=MODEL_NAME,
    system_instruction=SYSTEM_PROMPT,
    tools=get_tool_definitions() 
)


# ---------------------------------------------------------------------------
# Pydantic response models (used by the /agent router)
# ---------------------------------------------------------------------------

class TraceStep(BaseModel):
    """One step in the agent's execution trace."""
    step_number: int
    tool_used: str
    input: dict[str, Any]
    output: dict[str, Any]
    status: str
    error_message: str | None = None
    duration_ms: int


class AgentResult(BaseModel):
    """Complete agent result returned to the caller."""
    session_id: str
    answer: str
    trace: list[TraceStep] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# Core ReAct loop
# ---------------------------------------------------------------------------

async def run_agent(
    user_command: str,
    db: AsyncSession,
    *,
    session_id: uuid.UUID | None = None,
    file_url: str | None = None,
) -> AgentResult:
    """Execute the ReAct loop for a single user command."""

    # --- 0. Session management -----------------------------------------------
    if session_id is None:
        session = Session()
        db.add(session)
        await db.commit()
        await db.refresh(session)
        session_id = session.id
    sid = str(session_id)

    # --- 1. Build initial messages -------------------------------------------
    user_content = user_command
    if file_url:
        user_content += f"\n\n[Attached file URL: {file_url}]"

    # Gemini uses 'user' and 'model' roles, with content inside 'parts'
    messages: list[dict[str, Any]] = [
        {"role": "user", "parts": [user_content]},
    ]

    trace: list[TraceStep] = []
    step = 0

    # --- 2. ReAct iterations --------------------------------------------------
    while step < MAX_REACT_ITERATIONS:
        # REASON — call Gemini with full conversation history
        response = await model.generate_content_async(messages)

        # Append the full model response to history so Gemini remembers it called a tool
        assistant_message = response.candidates[0].content
        messages.append(assistant_message)

        # Check if Gemini wants to use a tool
        function_calls = [
            part.function_call for part in assistant_message.parts if part.function_call
        ]

        # If no tool use → Gemini is done; extract final text answer
        if not function_calls:
            # Try to grab the text directly, fallback to parsing parts
            try:
                final_answer = response.text
            except ValueError:
                final_answer = "Task completed."
                
            return AgentResult(session_id=sid, answer=final_answer, trace=trace)

        # ACT + OBSERVE — execute each tool call and collect results
        tool_responses = []

        for fc in function_calls:
            step += 1
            tool_name: str = fc.name
            
            # Gemini's args come back as a Protobuf Map, convert to standard Python dict
            tool_input: dict[str, Any] = dict(fc.args)

            # Dispatch to registry
            result, duration_ms, status, error_msg = await _dispatch_tool(
                tool_name, tool_input
            )

            # Log to PostgreSQL immediately
            log = ActionLog(
                session_id=session_id,
                step_number=step,
                intent=user_command,
                tool_used=tool_name,
                input=tool_input,
                output=result,
                status=status,
                error_message=error_msg,
                duration_ms=duration_ms,
            )
            db.add(log)
            await db.commit()

            # Record in the in-memory trace
            trace.append(
                TraceStep(
                    step_number=step,
                    tool_used=tool_name,
                    input=tool_input,
                    output=result,
                    status=status,
                    error_message=error_msg,
                    duration_ms=duration_ms,
                )
            )

            # Build the tool_result part for Gemini
            # Gemini expects function responses to be structured specifically
            tool_responses.append(
                content_types.Part.from_function_response(
                    name=tool_name,
                    response=result
                )
            )

        # Feed tool results back to Gemini. Note: Gemini expects tool results to come from the "user"
        messages.append({"role": "user", "parts": tool_responses})

    # --- 3. Iteration cap exceeded -------------------------------------------
    raise RuntimeError(
        f"ReAct loop exceeded the maximum of {MAX_REACT_ITERATIONS} iterations "
        f"without reaching a final answer."
    )


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

async def _dispatch_tool(
    tool_name: str,
    tool_input: dict[str, Any],
) -> tuple[dict[str, Any], int, str, str | None]:
    """Look up a tool in the registry, validate input, and execute it."""
    entry = TOOL_REGISTRY.get(tool_name)
    if entry is None:
        return (
            {"status": "failed", "error": f"Unknown tool: {tool_name}"},
            0,
            "failed",
            f"Unknown tool: {tool_name}",
        )

    # Validate input through the Pydantic model
    try:
        validated_input = entry.input_model(**tool_input)
    except Exception as e:
        return (
            {"status": "failed", "error": f"Invalid input: {e}"},
            0,
            "failed",
            f"Invalid input: {e}",
        )

    # Execute the tool
    start = time.perf_counter()
    result = await entry.function(validated_input)
    duration_ms = int((time.perf_counter() - start) * 1000)

    status = result.get("status", "success")
    error_msg = result.get("error") if status == "failed" else None

    return result, duration_ms, status, error_msg