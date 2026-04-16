"""CSV Analyzer tool.

Fetches a CSV file from a URL, parses it with pandas, and returns
column-level statistics, top trends, and detected anomalies as JSON.
"""

from __future__ import annotations

from typing import Any

import httpx
import pandas as pd
from io import StringIO
from pydantic import BaseModel, Field


# ---------------------------------------------------------------------------
# Pydantic I/O models
# ---------------------------------------------------------------------------

class CsvAnalyzerInput(BaseModel):
    """Input schema for the csv_analyzer tool."""

    file_url: str = Field(..., description="Public URL of the CSV file to analyse.")
    columns: list[str] | None = Field(
        default=None,
        description="Optional subset of column names to analyse. Analyses all columns when omitted.",
    )


class ColumnStats(BaseModel):
    """Descriptive statistics for a single numeric column."""

    column: str
    count: int
    mean: float
    std: float
    min: float
    max: float
    median: float


class Trend(BaseModel):
    """A detected trend in the dataset."""

    column: str
    direction: str  # "increasing" | "decreasing" | "stable"
    change_percent: float
    description: str


class Anomaly(BaseModel):
    """A detected anomaly (outlier) in the dataset."""

    column: str
    row_index: int
    value: float
    z_score: float
    description: str


class CsvAnalyzerOutput(BaseModel):
    """Output schema for the csv_analyzer tool."""

    status: str
    row_count: int = 0
    column_count: int = 0
    stats: list[ColumnStats] = Field(default_factory=list)
    trends: list[Trend] = Field(default_factory=list)
    anomalies: list[Anomaly] = Field(default_factory=list)
    error: str | None = None


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

def _compute_stats(df: pd.DataFrame, columns: list[str]) -> list[ColumnStats]:
    """Compute descriptive statistics for each numeric column."""
    stats: list[ColumnStats] = []
    for col in columns:
        if col not in df.columns or not pd.api.types.is_numeric_dtype(df[col]):
            continue
        s = df[col].dropna()
        if s.empty:
            continue
        stats.append(
            ColumnStats(
                column=col,
                count=int(s.count()),
                mean=float(s.mean()),
                std=float(s.std()) if len(s) > 1 else 0.0,
                min=float(s.min()),
                max=float(s.max()),
                median=float(s.median()),
            )
        )
    return stats


def _detect_trends(df: pd.DataFrame, columns: list[str]) -> list[Trend]:
    """Detect simple linear trends by comparing the first and last quarters."""
    trends: list[Trend] = []
    for col in columns:
        if col not in df.columns or not pd.api.types.is_numeric_dtype(df[col]):
            continue
        s = df[col].dropna()
        if len(s) < 4:
            continue
        q = len(s) // 4
        first_quarter_mean = float(s.iloc[:q].mean())
        last_quarter_mean = float(s.iloc[-q:].mean())

        if first_quarter_mean == 0:
            continue

        change_pct = ((last_quarter_mean - first_quarter_mean) / abs(first_quarter_mean)) * 100

        if change_pct > 5:
            direction = "increasing"
        elif change_pct < -5:
            direction = "decreasing"
        else:
            direction = "stable"

        trends.append(
            Trend(
                column=col,
                direction=direction,
                change_percent=round(change_pct, 2),
                description=f"'{col}' is {direction} — first-quarter avg {first_quarter_mean:.2f} → last-quarter avg {last_quarter_mean:.2f} ({change_pct:+.1f}%).",
            )
        )
    return trends


def _detect_anomalies(
    df: pd.DataFrame,
    columns: list[str],
    z_threshold: float = 3.0,
    max_anomalies: int = 20,
) -> list[Anomaly]:
    """Flag rows whose z-score exceeds *z_threshold* for any numeric column."""
    anomalies: list[Anomaly] = []
    for col in columns:
        if col not in df.columns or not pd.api.types.is_numeric_dtype(df[col]):
            continue
        s = df[col].dropna()
        if len(s) < 3:
            continue
        mean = float(s.mean())
        std = float(s.std())
        if std == 0:
            continue
        for idx, val in s.items():
            z = (float(val) - mean) / std
            if abs(z) >= z_threshold:
                anomalies.append(
                    Anomaly(
                        column=col,
                        row_index=int(idx),  # type: ignore[arg-type]
                        value=float(val),
                        z_score=round(z, 2),
                        description=f"Row {idx} in '{col}' has value {val} (z-score {z:.2f}), which is an outlier.",
                    )
                )
                if len(anomalies) >= max_anomalies:
                    return anomalies
    return anomalies


# ---------------------------------------------------------------------------
# Tool entry-point
# ---------------------------------------------------------------------------

async def csv_analyzer(input: CsvAnalyzerInput) -> dict[str, Any]:
    """Fetch a remote CSV, parse it, and return stats / trends / anomalies.

    Returns a JSON-serialisable dict that always contains a ``status`` key.
    On failure the dict contains ``{"status": "failed", "error": "<message>"}``.
    """
    try:
        # 1. Fetch the CSV over HTTP (async, no `requests` library)
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.get(input.file_url)
            response.raise_for_status()

        # 2. Parse into a DataFrame
        df = pd.read_csv(StringIO(response.text))

        # 3. Determine which columns to analyse
        target_columns = input.columns if input.columns else list(df.columns)

        # 4. Compute results
        stats = _compute_stats(df, target_columns)
        trends = _detect_trends(df, target_columns)
        anomalies = _detect_anomalies(df, target_columns)

        result = CsvAnalyzerOutput(
            status="success",
            row_count=len(df),
            column_count=len(df.columns),
            stats=stats,
            trends=trends,
            anomalies=anomalies,
        )
        return result.model_dump()

    except Exception as e:
        return {"status": "failed", "error": str(e)}
