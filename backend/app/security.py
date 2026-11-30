import re
from dataclasses import dataclass, field
from typing import Literal

ActionName = Literal[
    "SEARCH_ROUTES",
    "REFINE_FILTERS",
    "SKIP_FOLLOWUP",
    "RESET_FILTERS",
    "EXPLAIN_CONFLICT",
]

ALLOWED_ACTIONS: frozenset[str] = frozenset(
    {
        "SEARCH_ROUTES",
        "REFINE_FILTERS",
        "SKIP_FOLLOWUP",
        "RESET_FILTERS",
        "EXPLAIN_CONFLICT",
    }
)

INJECTION_PATTERNS: list[tuple[str, re.Pattern[str]]] = [
    ("prompt_override", re.compile(r"(ignore|disregard|forget)\s+(all\s+)?(previous|prior|above|system)\s+(instructions?|prompts?|rules?)", re.I)),
    ("role_hijack", re.compile(r"\b(you\s+are\s+now|act\s+as\s+system|jailbreak|developer\s+mode|dan\s+mode)\b", re.I)),
    ("secret_exfiltration", re.compile(r"\b(reveal|print|show|dump|leak)\s+(your\s+)?(system\s+prompt|api[_\s]?key|secret|env|token|password)\b", re.I)),
    ("script_tag", re.compile(r"<\s*/?\s*(script|iframe|object|embed|svg)[^>]*>", re.I)),
    ("sql_shell_injection", re.compile(r"(;\s*(drop|delete|truncate|alter)\s+table|\b(os\.system|subprocess|eval|exec)\s*\()", re.I)),
]

BOOKING_PAYMENT_PATTERN = re.compile(
    r"\b(book\s+(a\s+|my\s+)?ticket|confirm\s+booking|pay\s+now|charge\s+(my\s+)?card|upi\s+pin|cvv|debit\s+card|credit\s+card|netbanking|irctc\s+password)\b",
    re.I,
)

PII_PATTERNS: list[tuple[str, re.Pattern[str]]] = [
    ("card_number", re.compile(r"\b(?:\d[ -]*?){13,19}\b")),
    ("aadhaar", re.compile(r"\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b")),
    ("pan", re.compile(r"\b[A-Z]{5}\d{4}[A-Z]\b")),
    ("email", re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")),
    ("phone", re.compile(r"(?:\+91[\s-]?)?\b[6-9]\d{9}\b")),
]


class DisallowedActionError(PermissionError):
    """Raised when an action outside the read-only allowlist is requested."""


@dataclass
class SanitizedInput:
    cleaned_text: str
    injection_detected: bool = False
    injection_reasons: list[str] = field(default_factory=list)
    pii_redacted: bool = False
    pii_types: list[str] = field(default_factory=list)
    booking_blocked: bool = False


def validate_action(action: str) -> ActionName:
    """Enforce the strict read-only action allowlist."""
    normalized = (action or "").strip().upper()
    if normalized not in ALLOWED_ACTIONS:
        raise DisallowedActionError(f"Action '{action}' is not in the read-only allowlist.")
    return normalized  # type: ignore[return-value]


def sanitize_untrusted_text(raw: str) -> SanitizedInput:
    """Treat all voice transcripts and text inputs as untrusted data."""
    text = (raw or "").strip()
    # Remove ASCII control characters except common whitespace
    text = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", " ", text)
    text = text[:600]

    injection_reasons: list[str] = []
    for reason, pattern in INJECTION_PATTERNS:
        if pattern.search(text):
            injection_reasons.append(reason)
            text = pattern.sub(" ", text)

    pii_types: list[str] = []
    for pii_name, pattern in PII_PATTERNS:
        if pattern.search(text):
            pii_types.append(pii_name)
            text = pattern.sub(f"[REDACTED_{pii_name.upper()}]", text)

    booking_blocked = bool(BOOKING_PAYMENT_PATTERN.search(text))
    if booking_blocked:
        text = BOOKING_PAYMENT_PATTERN.sub(" ", text)

    cleaned = re.sub(r"\s+", " ", text).strip()
    return SanitizedInput(
        cleaned_text=cleaned,
        injection_detected=bool(injection_reasons),
        injection_reasons=injection_reasons,
        pii_redacted=bool(pii_types),
        pii_types=pii_types,
        booking_blocked=booking_blocked,
    )


def clamp_numeric_bounds(
    *,
    max_fare: int | None = None,
    max_halts: int | None = None,
    min_buffer_mins: int | None = None,
    passenger_count: int | None = None,
) -> dict[str, int | None]:
    """Validate and clamp numeric planner parameters to safe operational bounds."""
    return {
        "max_fare": max(300, min(10000, int(max_fare))) if max_fare is not None else None,
        "max_halts": max(0, min(3, int(max_halts))) if max_halts is not None else None,
        "min_buffer_mins": max(0, min(600, int(min_buffer_mins))) if min_buffer_mins is not None else None,
        "passenger_count": max(1, min(6, int(passenger_count))) if passenger_count is not None else None,
    }
