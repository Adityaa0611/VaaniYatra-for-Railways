from __future__ import annotations

import re
from typing import Literal, Optional

from pydantic import BaseModel, Field

from app.security import clamp_numeric_bounds, sanitize_untrusted_text

try:
    import dspy  # type: ignore

    HAS_DSPY = True
except ImportError:
    dspy = None
    HAS_DSPY = False

TravelWindow = Literal["any", "morning", "afternoon", "evening", "night"]
ClassPref = Literal["ALL", "SL", "3A", "2A", "1A", "CC", "2S"]
LangCode = Literal["en-IN", "hi-IN"]

STATIONS: dict[str, dict] = {
    "SBC": {
        "name": "KSR Bengaluru",
        "city": "Bengaluru",
        "lat": 12.978,
        "lng": 77.569,
        "aliases": [
            "ksr bengaluru", "bengaluru", "bangalore", "bengalore", "blr", "sbc",
            "बेंगलुरु", "बेंगलुरू", "बैंगलोर", "बंगलौर", "बेंगलूरु",
        ],
    },
    "SC": {
        "name": "Secunderabad Jn",
        "city": "Secunderabad",
        "metro": "HYD",
        "lat": 17.434,
        "lng": 78.501,
        "aliases": ["secunderabad", "sikandrabad", "sikandarabad", "secundrabad", "sc", "सिकंदराबाद", "सिकन्दराबाद"],
    },
    "HYB": {
        "name": "Hyderabad Deccan",
        "city": "Hyderabad",
        "metro": "HYD",
        "lat": 17.392,
        "lng": 78.467,
        "aliases": ["hyderabad", "hyd", "hyb", "haidarabad", "हैदराबाद"],
    },
    "NDLS": {
        "name": "New Delhi",
        "city": "New Delhi",
        "lat": 28.642,
        "lng": 77.219,
        "aliases": ["new delhi", "delhi", "dilli", "ndls", "del", "नई दिल्ली", "दिल्ली"],
    },
    "MAS": {
        "name": "Chennai Central",
        "city": "Chennai",
        "lat": 13.082,
        "lng": 80.275,
        "aliases": ["chennai", "madras", "mas", "maa", "चेन्नई", "चेन्नै"],
    },
    "CSMT": {
        "name": "Mumbai CSMT",
        "city": "Mumbai",
        "lat": 18.94,
        "lng": 72.835,
        "aliases": ["mumbai", "bombay", "csmt", "bom", "मुंबई", "मुम्बई"],
    },
    "HWH": {
        "name": "Howrah Jn",
        "city": "Kolkata",
        "lat": 22.583,
        "lng": 88.342,
        "aliases": ["kolkata", "calcutta", "howrah", "hwh", "ccu", "कोलकाता", "हावड़ा"],
    },
    "NGP": {
        "name": "Nagpur Jn",
        "city": "Nagpur",
        "lat": 21.152,
        "lng": 79.088,
        "aliases": ["nagpur", "ngp", "नागपुर"],
    },
    "BPL": {
        "name": "Bhopal Jn",
        "city": "Bhopal",
        "lat": 23.268,
        "lng": 77.413,
        "aliases": ["bhopal", "bpl", "भोपाल"],
    },
    "PUNE": {
        "name": "Pune Jn",
        "city": "Pune",
        "lat": 18.528,
        "lng": 73.874,
        "aliases": ["pune", "poona", "पुणे"],
    },
    "ADI": {
        "name": "Ahmedabad Jn",
        "city": "Ahmedabad",
        "lat": 23.025,
        "lng": 72.601,
        "aliases": ["ahmedabad", "ahmadabad", "adi", "अहमदाबाद"],
    },
    "JP": {
        "name": "Jaipur Jn",
        "city": "Jaipur",
        "lat": 26.92,
        "lng": 75.788,
        "aliases": ["jaipur", "jp", "जयपुर"],
    },
    "LKO": {
        "name": "Lucknow Charbagh",
        "city": "Lucknow",
        "lat": 26.832,
        "lng": 80.923,
        "aliases": ["lucknow", "lko", "लखनऊ"],
    },
    "BZA": {
        "name": "Vijayawada Jn",
        "city": "Vijayawada",
        "lat": 16.518,
        "lng": 80.62,
        "aliases": ["vijayawada", "bza", "विजयवाड़ा"],
    },
    "ERS": {
        "name": "Ernakulam Jn",
        "city": "Kochi",
        "lat": 9.969,
        "lng": 76.29,
        "aliases": ["ernakulam", "kochi", "cochin", "ers", "कोच्चि", "एर्नाकुलम"],
    },
    "GTL": {
        "name": "Guntakal Jn",
        "city": "Guntakal",
        "lat": 15.17,
        "lng": 77.37,
        "aliases": ["guntakal", "gtl", "गुंटकल"],
    },
    "KZJ": {
        "name": "Kazipet Jn",
        "city": "Kazipet",
        "lat": 17.97,
        "lng": 79.5,
        "aliases": ["kazipet", "kzj", "काजीपेट"],
    },
    "ET": {
        "name": "Itarsi Jn",
        "city": "Itarsi",
        "lat": 22.61,
        "lng": 77.76,
        "aliases": ["itarsi", "et", "इटारसी"],
    },
    "JHS": {
        "name": "VGL Jhansi Jn",
        "city": "Jhansi",
        "lat": 25.45,
        "lng": 78.57,
        "aliases": ["jhansi", "jhs", "झांसी"],
    },
    "AGC": {
        "name": "Agra Cantt",
        "city": "Agra",
        "lat": 27.16,
        "lng": 78.0,
        "aliases": ["agra", "agc", "आगरा"],
    },
}

STOPWORDS = {
    "to", "from", "se", "tak", "ko", "in", "at", "via", "halt", "under", "below",
    "budget", "train", "trains", "direct", "sleeper", "tomorrow", "today", "kal",
    "aaj", "rupees", "hazaar", "hazar", "sau", "buffer", "hour", "hours", "ghante",
    "with", "least", "atleast", "want", "travel", "going", "passenger", "passengers",
    "people", "for", "and", "or", "the", "my", "please", "book", "search", "find",
}


class LowConfidenceConfirmation(BaseModel):
    field: Literal["origin", "destination", "via"]
    heard: str
    candidate_code: str
    candidate_name: str
    confidence: float = Field(ge=0.0, le=1.0)


class RefinedQuery(BaseModel):
    origin: Optional[str] = None
    destination: Optional[str] = None
    via: Optional[str] = None
    travel_window: Optional[TravelWindow] = None
    journey_date: Optional[str] = None
    max_fare: Optional[int] = Field(default=None, ge=300, le=10000)
    class_pref: Optional[ClassPref] = None
    allow_hops: Optional[bool] = None
    max_halts: Optional[int] = Field(default=None, ge=0, le=3)
    min_buffer_mins: Optional[int] = Field(default=None, ge=0, le=600)
    passenger_count: Optional[int] = Field(default=None, ge=1, le=6)
    language: LangCode = "en-IN"
    low_confidence_confirmations: list[LowConfidenceConfirmation] = Field(default_factory=list)
    injection_detected: bool = False
    pii_redacted: bool = False
    booking_blocked: bool = False


class SessionState(BaseModel):
    origin: Optional[str] = None
    destination: Optional[str] = None
    via: Optional[str] = None
    travel_window: TravelWindow = "any"
    journey_date: Optional[str] = None
    max_fare: int = Field(default=5000, ge=300, le=10000)
    class_pref: ClassPref = "ALL"
    class_confirmed: bool = False
    allow_hops: bool = True
    max_halts: int = Field(default=3, ge=0, le=3)
    min_buffer_mins: int = Field(default=90, ge=0, le=600)
    passenger_count: Optional[int] = Field(default=None, ge=1, le=6)
    language: LangCode = "en-IN"
    low_confidence_confirmations: list[LowConfidenceConfirmation] = Field(default_factory=list)


if HAS_DSPY:

    class VaniYatraQuerySignature(dspy.Signature):  # pragma: no cover
        """Extract typed Indian Railways planning fields from untrusted Hinglish/Hindi/English speech."""

        transcript: str = dspy.InputField(desc="Sanitized user utterance")
        language: str = dspy.InputField(desc="en-IN or hi-IN")
        origin: str = dspy.OutputField(desc="3-4 letter station code or empty")
        destination: str = dspy.OutputField(desc="3-4 letter station code or empty")
        max_fare: int = dspy.OutputField(desc="Budget cap in INR")
        class_pref: str = dspy.OutputField(desc="ALL, SL, 3A, 2A, 1A, CC, or 2S")
        max_halts: int = dspy.OutputField(desc="0 to 3")
        min_buffer_mins: int = dspy.OutputField(desc="Buffer in minutes")


def _levenshtein(a: str, b: str) -> int:
    if a == b:
        return 0
    if len(a) < len(b):
        a, b = b, a
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, start=1):
        curr = [i]
        for j, cb in enumerate(b, start=1):
            cost = 0 if ca == cb else 1
            curr.append(min(curr[-1] + 1, prev[j] + 1, prev[j - 1] + cost))
        prev = curr
    return prev[-1]


def _find_station_mentions(text: str) -> list[dict]:
    mentions: list[dict] = []
    # 1. Exact alias matching
    for code, info in STATIONS.items():
        best: dict | None = None
        for alias in info["aliases"]:
            idx = -1
            if re.fullmatch(r"[a-z0-9 .]+", alias, re.I):
                m = re.search(rf"(^|[^a-z]){re.escape(alias)}(?![a-z])", text, re.I)
                if m:
                    idx = m.start() + len(m.group(1))
            else:
                idx = text.find(alias)
            if idx >= 0 and (best is None or idx < best["index"] or (idx == best["index"] and len(alias) > best["length"])):
                best = {"code": code, "index": idx, "length": len(alias), "heard": text[idx : idx + len(alias)], "confidence": 1.0}
        if best:
            mentions.append(best)

    # 2. Fuzzy token fallback for misheard Latin station names (e.g. "Bangalor", "Secundrabad")
    covered_ranges = [(m["index"], m["index"] + m["length"]) for m in mentions]
    for tok_match in re.finditer(r"\b[a-zA-Z]{5,15}\b", text):
        token = tok_match.group(0)
        low = token.lower()
        if low in STOPWORDS:
            continue
        start, end = tok_match.start(), tok_match.end()
        if any(not (end <= cs or start >= ce) for cs, ce in covered_ranges):
            continue

        best_fuzzy: dict | None = None
        for code, info in STATIONS.items():
            for alias in info["aliases"]:
                if len(alias) < 5 or " " in alias or not re.fullmatch(r"[a-z]+", alias):
                    continue
                dist = _levenshtein(low, alias)
                max_len = max(len(low), len(alias))
                sim = 1.0 - (dist / max_len)
                if dist <= 2 and sim >= 0.72:
                    if best_fuzzy is None or sim > best_fuzzy["confidence"]:
                        best_fuzzy = {
                            "code": code,
                            "index": start,
                            "length": len(token),
                            "heard": token,
                            "confidence": round(sim, 2),
                        }
        if best_fuzzy:
            mentions.append(best_fuzzy)

    return sorted(mentions, key=lambda x: x["index"])


HINGLISH_BUDGET_PHRASES: list[tuple[re.Pattern[str], int]] = [
    (re.compile(r"\b(?:ek|one)\s*(?:hazaar|hazar|thousand)\b|एक\s*हज़ार", re.I), 1000),
    (re.compile(r"\b(?:dedh|deed|1\.5)\s*(?:hazaar|hazar|thousand)\b|डेढ़\s*हज़ार", re.I), 1500),
    (re.compile(r"\b(?:pandra|pandrah)\s*sau\b|पंद्रह\s*सौ", re.I), 1500),
    (re.compile(r"\b(?:do|two)\s*(?:hazaar|hazar|thousand)\b|दो\s*हज़ार", re.I), 2000),
    (re.compile(r"\b(?:dhai|2\.5)\s*(?:hazaar|hazar|thousand)\b|ढाई\s*हज़ार", re.I), 2500),
    (re.compile(r"\b(?:teen|three)\s*(?:hazaar|hazar|thousand)\b|तीन\s*हज़ार", re.I), 3000),
    (re.compile(r"\b(?:char|chaar|four)\s*(?:hazaar|hazar|thousand)\b|चार\s*हज़ार", re.I), 4000),
    (re.compile(r"\b(?:paanch|panch|five)\s*(?:hazaar|hazar|thousand)\b|पांच\s*हज़ार", re.I), 5000),
]

HINGLISH_BUFFER_PHRASES: list[tuple[re.Pattern[str], int]] = [
    (re.compile(r"\b(?:aadha|half)\s*(?:ghant[ae]|hour)s?\b|आधा\s*घंटा", re.I), 30),
    (re.compile(r"\b(?:ek|one)\s*(?:ghant[ae]|hour)s?\b|एक\s*घंटा", re.I), 60),
    (re.compile(r"\b(?:dedh|1\.5)\s*(?:ghant[ae]|hour)s?\b|डेढ़\s*घंटे", re.I), 90),
    (re.compile(r"\b(?:do|two)\s*(?:ghant[ae]|hour)s?\b|दो\s*घंटे", re.I), 120),
    (re.compile(r"\b(?:teen|three)\s*(?:ghant[ae]|hour)s?\b|तीन\s*घंटे", re.I), 180),
]

WORD_PAX = {
    "one": 1, "single": 1, "solo": 1, "alone": 1, "ek": 1, "एक": 1,
    "two": 2, "couple": 2, "do": 2, "दो": 2,
    "three": 3, "teen": 3, "तीन": 3,
    "four": 4, "char": 4, "चार": 4,
    "five": 5, "panch": 5, "पांच": 5,
    "six": 6, "chhah": 6, "छह": 6,
}


def _parse_budget(text: str) -> int | None:
    m = re.search(r"(?:₹|rs\.?|inr|under|below|within|budget|upto|up\s+to|less\s+than|max)\s*₹?\s*(\d[\d,]{2,})", text, re.I)
    if not m:
        m = re.search(r"(\d[\d,]{2,})\s*(?:rupees|rs|₹|रुपये|रुपए|रु)", text, re.I)
    if m:
        val = int(m.group(1).replace(",", ""))
        if val >= 100:
            return val
    for pat, val in HINGLISH_BUDGET_PHRASES:
        if pat.search(text):
            return val
    return None


def _parse_duration_mins(text: str) -> int | None:
    m = re.search(r"(\d+(?:\.\d+)?)\s*(hours?|hrs?|h|ghant[ae]|घंटे|घंटा|mins?|minutes?|m|मिनट)(?![a-z])", text, re.I)
    if m:
        val = float(m.group(1))
        unit = m.group(2).lower()
        is_hours = bool(re.match(r"^(h|hr|hrs|hour|hours|ghant[ae]|घंटे|घंटा)$", unit))
        if is_hours and val > 10:
            return None
        return round(val * 60 if is_hours else val)
    for pat, mins in HINGLISH_BUFFER_PHRASES:
        if pat.search(text):
            return mins
    return None


class RefineQueryModule:
    """DSPy-style typed query refiner with dialect, code-mixing, and injection defense."""

    def __call__(
        self,
        raw_text: str,
        *,
        language: LangCode = "en-IN",
        current_state: SessionState | None = None,
        expected_slot: str | None = None,
    ) -> RefinedQuery:
        sanitized = sanitize_untrusted_text(raw_text)
        text = sanitized.cleaned_text
        if not text:
            return RefinedQuery(
                language=language,
                injection_detected=sanitized.injection_detected,
                pii_redacted=sanitized.pii_redacted,
                booking_blocked=sanitized.booking_blocked,
            )

        lower = text.lower()
        origin: str | None = None
        destination: str | None = None
        via: str | None = None
        low_confs: list[LowConfidenceConfirmation] = []

        halt_before = re.compile(r"(halt|halting|stop|stopping|via|break|layover|change|connect|transfer)\w*\s*(at|in|over|from)?\s*$", re.I)
        halt_after = re.compile(r"^[^,।]{0,14}(रुक|हॉल्ट|ब्रेक|होकर|ठहर)")
        from_before = re.compile(r"(from|depart(?:ing)?|origin|start(?:ing)?|leaving)\s*$", re.I)
        to_before = re.compile(r"(to|towards|dest(?:ination)?|going(?:\s+to)?|reach(?:ing)?|for)\s*$", re.I)
        from_after = re.compile(r"^\s*(?:से|se)\b", re.I)
        to_after = re.compile(r"^\s*(?:तक|को|जाना|tak|ko)\b", re.I)

        mentions = _find_station_mentions(text)
        unassigned: list[dict] = []

        def record_conf(field_name: Literal["origin", "destination", "via"], m: dict) -> None:
            if m["confidence"] < 0.9:
                low_confs.append(
                    LowConfidenceConfirmation(
                        field=field_name,
                        heard=m["heard"],
                        candidate_code=m["code"],
                        candidate_name=STATIONS[m["code"]]["name"],
                        confidence=m["confidence"],
                    )
                )

        for m in mentions:
            before = text[max(0, m["index"] - 28) : m["index"]]
            after = text[m["index"] + m["length"] : m["index"] + m["length"] + 22]
            is_halt = bool(halt_before.search(before)) or (
                bool(halt_after.search(after)) and (len(unassigned) >= 1 or bool(current_state and current_state.origin))
            )
            if is_halt:
                via = m["code"]
                record_conf("via", m)
            elif from_before.search(before) or from_after.search(after):
                origin = m["code"]
                record_conf("origin", m)
            elif to_before.search(before) or to_after.search(after):
                destination = m["code"]
                record_conf("destination", m)
            else:
                unassigned.append(m)

        if len(unassigned) >= 2:
            origin = unassigned[0]["code"]
            destination = unassigned[1]["code"]
            record_conf("origin", unassigned[0])
            record_conf("destination", unassigned[1])
        elif len(unassigned) == 1:
            m0 = unassigned[0]
            if expected_slot == "origin" or (not (current_state and current_state.origin) and not origin):
                origin = m0["code"]
                record_conf("origin", m0)
            elif expected_slot == "destination" or not (current_state and current_state.destination):
                if m0["code"] != (origin or (current_state.origin if current_state else None)):
                    destination = m0["code"]
                    record_conf("destination", m0)

        max_fare = _parse_budget(text)

        class_pref: ClassPref | None = None
        if re.search(r"\b(sleeper|sl)\b|स्लीपर", text, re.I):
            class_pref = "SL"
        elif re.search(r"\b(3a|3ac|3\s*ac|third\s*ac|three\s*tier|3\s*tier)\b|थर्ड एसी|3 एसी", text, re.I):
            class_pref = "3A"
        elif re.search(r"\b(2a|2ac|2\s*ac|second\s*ac|two\s*tier|2\s*tier)\b|सेकंड एसी|2 एसी", text, re.I):
            class_pref = "2A"
        elif re.search(r"\b(1a|1ac|1\s*ac|first\s*ac|first\s*class)\b|फर्स्ट एसी", text, re.I):
            class_pref = "1A"
        elif re.search(r"\b(cc|chair\s*car|ac\s*chair)\b|चेयर कार", text, re.I):
            class_pref = "CC"
        elif re.search(r"\b(2s|second\s*sitting|general)\b|सेकंड सिटिंग", text, re.I):
            class_pref = "2S"
        elif re.search(r"\b(any\s*class|any\s*coach|all\s*class|no\s*preference|koi\s*bhi)\b|कोई भी", text, re.I):
            class_pref = "ALL"

        allow_hops: bool | None = None
        max_halts: int | None = None
        if re.search(r"\b(direct\s*only|only\s*direct|no\s*halts?|non-?stop)\b|सिर्फ सीधी", text, re.I):
            allow_hops = False
            max_halts = 0
        elif re.search(r"\b(one|1|single)[ -]halt\b", text, re.I):
            allow_hops = True
            max_halts = 1
        elif re.search(r"\b(two|2)[ -]halts?\b", text, re.I):
            allow_hops = True
            max_halts = 2
        elif re.search(r"\b(multi|up\s*to\s*3|3\s*halts|three\s*halts)\b", text, re.I):
            allow_hops = True
            max_halts = 3
        elif via:
            allow_hops = True
            max_halts = 1

        min_buffer_mins: int | None = None
        if re.search(r"(buffer|layover|gap|connection|बफर|अंतर|रुककर|रुकना|ठहराव)", text, re.I) or via:
            mins = _parse_duration_mins(text)
            if mins is not None and mins >= 15:
                min_buffer_mins = mins

        journey_date: str | None = None
        if re.search(r"\b(day\s+after\s+tomorrow|overmorrow)\b|परसों", lower):
            journey_date = "day after tomorrow"
        elif re.search(r"\b(tomorrow|tmrw|kal)\b|कल", lower):
            journey_date = "tomorrow"
        elif re.search(r"\b(today|tonight|aaj)\b|आज", lower):
            journey_date = "today"
        else:
            iso = re.search(r"\b(20\d{2}-\d{2}-\d{2})\b", text)
            if iso:
                journey_date = iso.group(1)

        travel_window: TravelWindow | None = None
        if re.search(r"\b(morning|subah)\b|सुबह", lower):
            travel_window = "morning"
        elif re.search(r"\b(afternoon|dopahar)\b|दोपहर", lower):
            travel_window = "afternoon"
        elif re.search(r"\b(evening|shaam)\b|शाम", lower):
            travel_window = "evening"
        elif re.search(r"\b(night|overnight|raat)\b|रात", lower):
            travel_window = "night"

        passenger_count: int | None = None
        pax_m = re.search(
            r"(?:for|with|passengers?|people|persons|adults?|tickets?|seats?|यात्री|लोग)\s*(?:of|:|-)?\s*(\d+)",
            text,
            re.I,
        ) or re.search(r"(\d+)\s*(?:passengers?|people|persons|adults?|tickets?|seats?|pax|यात्री|लोग)", text, re.I)
        if pax_m:
            passenger_count = int(pax_m.group(1))
        else:
            for w, val in WORD_PAX.items():
                if re.search(rf"\b{re.escape(w)}\b\s+(?:passengers?|people|persons|tickets?|seats?|log|यात्री|लोग)", text, re.I):
                    passenger_count = val
                    break
            if passenger_count is None and expected_slot == "passenger_count":
                bare = re.fullmatch(r"\s*(\d+)\s*", text)
                if bare:
                    passenger_count = int(bare.group(1))

        bounded = clamp_numeric_bounds(
            max_fare=max_fare,
            max_halts=max_halts,
            min_buffer_mins=min_buffer_mins,
            passenger_count=passenger_count,
        )

        return RefinedQuery(
            origin=origin,
            destination=destination,
            via=via,
            travel_window=travel_window,
            journey_date=journey_date,
            max_fare=bounded["max_fare"],
            class_pref=class_pref,
            allow_hops=allow_hops,
            max_halts=bounded["max_halts"],
            min_buffer_mins=bounded["min_buffer_mins"],
            passenger_count=bounded["passenger_count"],
            language=language,
            low_confidence_confirmations=low_confs,
            injection_detected=sanitized.injection_detected,
            pii_redacted=sanitized.pii_redacted,
            booking_blocked=sanitized.booking_blocked,
        )


def merge_session_state(state: SessionState, refined: RefinedQuery) -> SessionState:
    """Merge non-null refined fields into persistent session_state without wiping prior fields."""
    data = state.model_dump()
    if refined.origin:
        data["origin"] = refined.origin
    if refined.destination:
        data["destination"] = refined.destination
    if refined.via:
        data["via"] = refined.via
    if refined.travel_window:
        data["travel_window"] = refined.travel_window
    if refined.journey_date:
        data["journey_date"] = refined.journey_date
    if refined.max_fare is not None:
        data["max_fare"] = refined.max_fare
    if refined.class_pref is not None:
        data["class_pref"] = refined.class_pref
        data["class_confirmed"] = True
    if refined.allow_hops is not None:
        data["allow_hops"] = refined.allow_hops
    if refined.max_halts is not None:
        data["max_halts"] = refined.max_halts
    if refined.min_buffer_mins is not None:
        data["min_buffer_mins"] = refined.min_buffer_mins
    if refined.passenger_count is not None:
        data["passenger_count"] = refined.passenger_count
    data["language"] = refined.language
    data["low_confidence_confirmations"] = [c.model_dump() for c in refined.low_confidence_confirmations]
    return SessionState(**data)


def apply_safe_defaults(state: SessionState) -> SessionState:
    """Apply safe defaults when user skips a follow-up or stays silent."""
    data = state.model_dump()
    data["allow_hops"] = True
    data["min_buffer_mins"] = 90 if data["min_buffer_mins"] is None else data["min_buffer_mins"]
    data["max_halts"] = min(2, data["max_halts"]) if data["max_halts"] == 3 else 2
    if not data["journey_date"]:
        data["journey_date"] = "tomorrow"
    if not data["class_confirmed"]:
        data["class_confirmed"] = True
        data["class_pref"] = "ALL"
    if not data["passenger_count"]:
        data["passenger_count"] = 1
    return SessionState(**data)
