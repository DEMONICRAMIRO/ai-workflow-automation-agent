"""Upload router.

POST /upload — Upload a CSV file, save it to a temporary location, and
              return a URL that other tools (e.g. csv_analyzer) can fetch.
"""

from __future__ import annotations

import os
import uuid
from typing import Any

import aiofiles
from fastapi import APIRouter, HTTPException, UploadFile
from pydantic import BaseModel

router = APIRouter()

# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------

UPLOAD_DIR: str = os.getenv("UPLOAD_DIR", "uploads")
# Ensure the directory exists at import time
os.makedirs(UPLOAD_DIR, exist_ok=True)

# Base URL the frontend / tools can use to fetch uploaded files.
# In production this would be an object-storage URL or CDN.
UPLOAD_BASE_URL: str = os.getenv("UPLOAD_BASE_URL", "http://localhost:8000/uploads")


# ---------------------------------------------------------------------------
# Response schema
# ---------------------------------------------------------------------------

class UploadResponse(BaseModel):
    """Returned after a successful file upload."""

    status: str
    filename: str
    file_url: str


# ---------------------------------------------------------------------------
# Route
# ---------------------------------------------------------------------------

MAX_FILE_SIZE_BYTES: int = 10 * 1024 * 1024  # 10 MB


@router.post("/upload", response_model=UploadResponse)
async def upload_file(file: UploadFile) -> UploadResponse:
    """Accept a CSV upload and return a temporary URL.

    The file is persisted to ``UPLOAD_DIR`` with a UUID-prefixed filename
    so that collisions are impossible.
    """
    if file.content_type not in (
        "text/csv",
        "application/vnd.ms-excel",
        "application/octet-stream",
    ):
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type: {file.content_type}. Only CSV files are accepted.",
        )

    contents = await file.read()

    if len(contents) > MAX_FILE_SIZE_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds the {MAX_FILE_SIZE_BYTES // (1024 * 1024)} MB limit.",
        )

    # Generate a collision-proof filename
    unique_name = f"{uuid.uuid4().hex}_{file.filename}"
    dest_path = os.path.join(UPLOAD_DIR, unique_name)

    async with aiofiles.open(dest_path, "wb") as f:
        await f.write(contents)

    file_url = f"{UPLOAD_BASE_URL}/{unique_name}"

    return UploadResponse(
        status="success",
        filename=file.filename or "unknown.csv",
        file_url=file_url,
    )
