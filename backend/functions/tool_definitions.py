"""Gemini tool schema definitions.

Contains the tool definition array passed to the Gemini API on every
agent call. Schemas are **auto-generated** from the tool registry so
that adding a new tool never requires editing this file.
"""

from __future__ import annotations

from typing import Any

from tools.registry import TOOL_REGISTRY


# JSON Schema type → Gemini protobuf Type enum name
_TYPE_MAP: dict[str, str] = {
    "string": "STRING",
    "number": "NUMBER",
    "integer": "INTEGER",
    "boolean": "BOOLEAN",
    "array": "ARRAY",
    "object": "OBJECT",
}


def _convert_schema(schema: dict[str, Any]) -> dict[str, Any]:
    """Recursively convert a JSON Schema dict into Gemini-compatible format.

    Gemini's protobuf Schema requires:
      - ``type`` as an uppercase enum string (``STRING``, ``OBJECT``, etc.)
      - No ``title``, ``default``, ``$defs``, ``definitions``, ``anyOf``,
        ``allOf``, or ``$ref`` keys.
      - Nested ``properties`` and ``items`` must also be converted.
    """
    # First resolve anyOf (e.g. Optional[str] → {"anyOf":[{"type":"string"},{"type":"null"}]})
    if "anyOf" in schema:
        for variant in schema["anyOf"]:
            if variant.get("type") != "null":
                schema.update(variant)
                break
        schema.pop("anyOf", None)

    result: dict[str, Any] = {}

    # Convert type to uppercase enum
    if "type" in schema:
        raw_type = schema["type"]
        result["type"] = _TYPE_MAP.get(raw_type, raw_type.upper())

    # Copy description
    if "description" in schema:
        result["description"] = schema["description"]

    # Copy enum values
    if "enum" in schema:
        result["enum"] = schema["enum"]

    # Copy required (filter out optional-only fields that Gemini wouldn't know)
    if "required" in schema:
        result["required"] = schema["required"]

    # Recursively convert properties
    if "properties" in schema:
        result["properties"] = {
            k: _convert_schema(v) for k, v in schema["properties"].items()
        }

    # Recursively convert array items
    if "items" in schema:
        result["items"] = _convert_schema(schema["items"])

    return result


def _pydantic_schema_to_gemini_parameters(model_class: type) -> dict[str, Any]:
    """Convert a Pydantic v2 model's JSON Schema into Gemini's ``parameters``.

    Gemini expects a top-level OpenAPI-style schema for parameters:
    ``{"type": "OBJECT", "properties": {...}, "required": [...]}``.
    Pydantic's ``model_json_schema()`` produces the raw JSON Schema — we
    recursively convert type strings and strip unsupported keys.
    """
    schema = model_class.model_json_schema()

    # Remove top-level keys Gemini doesn't use
    for key in ("title", "$defs", "definitions"):
        schema.pop(key, None)

    # Handle anyOf at the property level (e.g. Optional fields):
    # Replace  {"anyOf": [{"type":"string"}, {"type":"null"}]}  →  {"type":"string"}
    if "properties" in schema:
        for prop_name, prop_details in schema["properties"].items():
            if "anyOf" in prop_details:
                # Pick the first non-null type
                for variant in prop_details["anyOf"]:
                    if variant.get("type") != "null":
                        prop_details.update(variant)
                        break
                prop_details.pop("anyOf", None)

    return _convert_schema(schema)


def get_tool_definitions() -> list[dict[str, Any]]:
    """Build the tool-definition list consumed by ``genai.GenerativeModel(tools=...)``.

    Each entry has the shape::

        {
            "name": "csv_analyzer",
            "description": "...",
            "parameters": { "type": "OBJECT", "properties": {...}, ... }
        }

    Returns
    -------
    list[dict[str, Any]]
        Ready-to-use function declarations for the Google Gemini API.
    """
    definitions: list[dict[str, Any]] = []

    for entry in TOOL_REGISTRY.values():
        definitions.append(
            {
                "name": entry.name,
                "description": entry.description,
                "parameters": _pydantic_schema_to_gemini_parameters(entry.input_model),
            }
        )

    return definitions