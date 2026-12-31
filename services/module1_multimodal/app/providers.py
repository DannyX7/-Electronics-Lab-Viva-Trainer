"""Gemini API multimodal adapter with strict Pydantic JSON validation and retry."""

import json
import os
from typing import Type, TypeVar

from fastapi import HTTPException
from pydantic import BaseModel, ValidationError

T = TypeVar("T", bound=BaseModel)


def _get_api_key() -> str:
    key = os.getenv("GEMINI_API_KEY", "").strip()
    if not key or key == "your-gemini-api-key-here":
        raise HTTPException(
            status_code=503,
            detail=(
                "GEMINI_API_KEY is not configured. Set a valid Google AI Studio key in .env "
                "and restart module1-service to call live multimodal models."
            ),
        )
    return key


def _get_client():
    from google import genai

    return genai.Client(api_key=_get_api_key())


def _extract_json_text(raw: str) -> str:
    text = (raw or "").strip()
    if text.startswith("```"):
        lines = text.splitlines()
        if lines and lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].strip().startswith("```"):
            lines = lines[:-1]
        text = "\n".join(lines).strip()
    return text


def call_structured_gemini(
    *,
    contents: list,
    response_model: Type[T],
    model_env: str = "GEMINI_MODEL_MULTIMODAL",
    max_attempts: int = 2,
) -> T:
    from google.genai import types

    client = _get_client()
    model_name = os.getenv(model_env, "gemini-3.5-flash-lite")
    last_error: str | None = None

    for attempt in range(max_attempts):
        prompt_contents = list(contents)
        if attempt > 0 and last_error:
            prompt_contents.append(
                f"Previous output failed strict JSON schema validation: {last_error}. "
                "Return ONLY a valid JSON object matching the schema exactly."
            )

        try:
            response = client.models.generate_content(
                model=model_name,
                contents=prompt_contents,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=response_model,
                    temperature=0.2,
                ),
            )
            cleaned = _extract_json_text(response.text or "")
            return response_model.model_validate_json(cleaned)
        except ValidationError as exc:
            last_error = str(exc)
        except json.JSONDecodeError as exc:
            last_error = str(exc)
        except HTTPException:
            raise
        except Exception as exc:
            raise HTTPException(
                status_code=502,
                detail=f"Upstream multimodal AI call failed: {exc}",
            )

    raise HTTPException(
        status_code=502,
        detail=f"AI model response failed Pydantic schema validation after {max_attempts} attempts: {last_error}",
    )


def analyze_text_question(question: str, experiment_title: str | None, response_model: Type[T]) -> T:
    ctx = f"Experiment context: {experiment_title}\n" if experiment_title else ""
    prompt = (
        "You are an experienced Electronics Lab professor helping a student prepare for a practical viva.\n"
        f"{ctx}"
        f"Student question: {question}\n\n"
        "Respond strictly with JSON containing:\n"
        "- explanation: clear, technically accurate conceptual explanation (3-5 sentences).\n"
        "- formula: the key governing formula with units/symbols.\n"
        "- example: a short worked numerical electronics example."
    )
    return call_structured_gemini(
        contents=[prompt],
        response_model=response_model,
        model_env="GEMINI_MODEL_TEXT",
    )


def analyze_audio_answer(
    audio_bytes: bytes,
    mime_type: str,
    question: str,
    expected_answer: str | None,
    response_model: Type[T],
) -> T:
    from google.genai import types

    rubric = f"Reference answer notes: {expected_answer}\n" if expected_answer else ""
    prompt = (
        "Transcribe this student's spoken electronics lab viva answer and evaluate it rigorously.\n"
        f"Viva question asked: {question}\n"
        f"{rubric}"
        "Respond strictly with JSON containing:\n"
        "- transcript: verbatim transcript of the spoken audio.\n"
        "- accuracy_score: numeric score from 0 to 100.\n"
        "- gaps: list of concise missing concepts, formula mistakes, or unit errors (empty list if complete)."
    )
    part = types.Part.from_bytes(data=audio_bytes, mime_type=mime_type)
    return call_structured_gemini(contents=[part, prompt], response_model=response_model)


def analyze_video_demo(
    video_bytes: bytes,
    mime_type: str,
    experiment_title: str | None,
    response_model: Type[T],
) -> T:
    from google.genai import types

    ctx = f"Lab experiment title: {experiment_title}\n" if experiment_title else ""
    prompt = (
        "Analyze this electronics lab demonstration video for viva preparation.\n"
        f"{ctx}"
        "Respond strictly with JSON containing:\n"
        "- summary: concise summary of the procedure and measurements shown.\n"
        "- steps: ordered list of clear lab procedure steps observed.\n"
        "- mcqs: 3 to 5 multiple-choice viva questions with question, options (4 choices), and exact answer."
    )
    part = types.Part.from_bytes(data=video_bytes, mime_type=mime_type)
    return call_structured_gemini(contents=[part, prompt], response_model=response_model)


def analyze_circuit_image(
    image_bytes: bytes,
    mime_type: str,
    experiment_title: str | None,
    response_model: Type[T],
) -> T:
    from google.genai import types

    ctx = f"Expected circuit / experiment: {experiment_title}\n" if experiment_title else ""
    prompt = (
        "Inspect this breadboard or circuit diagram photo carefully as an electronics lab instructor.\n"
        f"{ctx}"
        "Identify visible electronic components, inspect polarity/wiring/power rails/short-circuits, "
        "and provide a clear verdict.\n"
        "Respond strictly with JSON containing:\n"
        "- components: list of identified components (e.g., '1N4007 Diode', '330 ohm Resistor').\n"
        "- wiring_issues: list of observed wiring, polarity, or floating-node issues (or note uncertainty if blurry).\n"
        "- verdict: concise overall check verdict (e.g., 'Needs Inspection', 'Correct', or 'Wiring Issue Detected') with brief reason."
    )
    part = types.Part.from_bytes(data=image_bytes, mime_type=mime_type)
    return call_structured_gemini(contents=[part, prompt], response_model=response_model)
