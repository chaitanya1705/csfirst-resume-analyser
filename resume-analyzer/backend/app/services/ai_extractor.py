from __future__ import annotations

import json

import openai
from tenacity import (
    retry,
    retry_if_exception,
    stop_after_attempt,
    wait_exponential,
    before_sleep_log,
)

from ..config import get_settings
from ..utils.exceptions import AIExtractionError
from ..utils.logging import get_logger

logger = get_logger(__name__)

_SYSTEM_PROMPT = """\
You are an expert resume parser and talent analyst.

Your task has two parts:
1. Extract structured fields from the resume text.
2. Write a concise 2-3 sentence professional summary of the candidate.

Return ONLY a single valid JSON object — no markdown fences, no explanation.

Required schema (use null for missing strings, [] for missing arrays):
{
  "name":    string | null,
  "email":   string | null,
  "phone":   string | null,
  "summary": "2-3 sentence summary highlighting the candidate's background, \
key skills, and career level.",
  "skills":  string[],
  "experience": [
    {
      "company":     string | null,
      "title":       string | null,
      "duration":    string | null,
      "description": string | null
    }
  ],
  "education": [
    {
      "institution": string | null,
      "degree":      string | null,
      "field":       string | null,
      "year":        string | null
    }
  ]
}

Rules:
- skills must be individual technologies, tools, or competencies (e.g. "Python", "AWS").
- Never invent information not present in the resume.
- summary must be written in third-person present tense.
"""


def _is_retryable(exc: BaseException) -> bool:
    """
    Return True only for transient OpenAI errors worth retrying.

    RateLimitError with code='insufficient_quota' is a permanent billing
    error — retrying it wastes time and produces the same failure, so we
    exclude it explicitly.
    """
    if isinstance(exc, openai.RateLimitError):
        return getattr(exc, "code", None) != "insufficient_quota"
    return isinstance(exc, (
        openai.APITimeoutError,
        openai.APIConnectionError,
        openai.InternalServerError,
    ))


@retry(
    retry=retry_if_exception(_is_retryable),
    wait=wait_exponential(multiplier=1, min=2, max=30),
    stop=stop_after_attempt(3),
    before_sleep=before_sleep_log(logger, 20),
    reraise=True,
)
def _call_openai(client: openai.OpenAI, text: str) -> str:
    settings = get_settings()
    # response_format=json_object is an OpenAI-Plus feature not available on
    # all providers (e.g. llm7.io free tier returns 402 for it).  We rely on
    # prompt instructions instead and strip any markdown fences in _parse_json.
    response = client.chat.completions.create(
        model=settings.openai_model,
        temperature=0,
        messages=[
            {"role": "system", "content": _SYSTEM_PROMPT},
            {"role": "user",   "content": f"Resume text:\n\n{text}"},
        ],
    )
    return response.choices[0].message.content


def extract_resume_data(text: str) -> dict:
    """
    Extract structured resume fields + AI summary in one OpenAI call.
    Raises AIExtractionError with a user-facing message on any failure.
    """
    settings = get_settings()
    client = openai.OpenAI(
        api_key=settings.openai_api_key,
        base_url=settings.openai_base_url,
        timeout=settings.openai_timeout,
    )

    try:
        raw = _call_openai(client, text)

    except openai.AuthenticationError as exc:
        logger.error("OpenAI authentication failed: %s", exc)
        raise AIExtractionError(
            "Invalid OpenAI API key. Check the OPENAI_API_KEY in your .env file."
        ) from exc

    except openai.RateLimitError as exc:
        # After _is_retryable excluded insufficient_quota, this path is reached
        # either for billing issues (no retry) or exhausted transient retries.
        if getattr(exc, "code", None) == "insufficient_quota":
            logger.error("OpenAI quota exceeded (billing): %s", exc)
            raise AIExtractionError(
                "OpenAI account quota exceeded. "
                "Add credits at platform.openai.com/settings/billing."
            ) from exc
        logger.error("OpenAI rate limit hit after retries: %s", exc)
        raise AIExtractionError(
            "OpenAI rate limit reached. Please wait a moment and try again."
        ) from exc

    except openai.APITimeoutError as exc:
        logger.error("OpenAI request timed out after retries: %s", exc)
        raise AIExtractionError("OpenAI request timed out. Try again shortly.") from exc

    except openai.APIConnectionError as exc:
        logger.error("OpenAI connection error after retries: %s", exc)
        raise AIExtractionError("Could not reach OpenAI. Check your network.") from exc

    except openai.BadRequestError as exc:
        logger.error("OpenAI bad request: %s", exc)
        raise AIExtractionError(f"OpenAI rejected the request: {exc}") from exc

    except openai.APIStatusError as exc:
        # Catches provider-specific HTTP errors (402 plan limits, 403 forbidden, etc.)
        logger.error("OpenAI API error %s: %s", exc.status_code, exc)
        raise AIExtractionError(
            f"API error {exc.status_code}: {_extract_detail(exc)}"
        ) from exc

    except Exception as exc:
        logger.exception("Unexpected error calling OpenAI")
        raise AIExtractionError(f"AI extraction failed: {exc}") from exc

    data = _parse_json(raw)
    return _normalise(data)


# ── JSON parsing ───────────────────────────────────────────────────────────────

def _parse_json(raw: str) -> dict:
    """
    Parse JSON from a model response, tolerating markdown code fences.

    Models without json_object mode often wrap their output like:
        ```json
        { ... }
        ```
    This strips those fences before parsing.
    """
    text = raw.strip()

    # Strip ```json ... ``` or ``` ... ``` fences
    if text.startswith("```"):
        lines = text.splitlines()
        # drop opening fence line and closing fence line
        inner = lines[1:] if lines[0].startswith("```") else lines
        if inner and inner[-1].strip() == "```":
            inner = inner[:-1]
        text = "\n".join(inner).strip()

    try:
        return json.loads(text)
    except json.JSONDecodeError:
        # Last-ditch: find the first { ... } block in the response
        start = text.find("{")
        end   = text.rfind("}")
        if start != -1 and end > start:
            try:
                return json.loads(text[start : end + 1])
            except json.JSONDecodeError:
                pass
        logger.error("Could not parse JSON from model response: %r", raw[:300])
        raise AIExtractionError("AI returned a response that could not be parsed as JSON.")


def _extract_detail(exc: openai.APIStatusError) -> str:
    """Pull a readable message from an APIStatusError response body."""
    try:
        body = exc.response.json()
        return body.get("detail") or body.get("message") or str(exc)
    except Exception:
        return str(exc)


# ── Normalisation ──────────────────────────────────────────────────────────────

def _normalise(data: dict) -> dict:
    return {
        "name":       _str_or_none(data.get("name")),
        "email":      _str_or_none(data.get("email")),
        "phone":      _str_or_none(data.get("phone")),
        "summary":    _str_or_none(data.get("summary")),
        "skills":     _as_str_list(data.get("skills")),
        "experience": _as_list(data.get("experience")),
        "education":  _as_list(data.get("education")),
    }


def _str_or_none(value) -> str | None:
    if value is None:
        return None
    s = str(value).strip()
    return s if s else None


def _as_str_list(value) -> list[str]:
    if not isinstance(value, list):
        return []
    return [str(s).strip() for s in value if s and str(s).strip()]


def _as_list(value) -> list:
    return value if isinstance(value, list) else []
