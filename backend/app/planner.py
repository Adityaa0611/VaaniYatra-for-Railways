from __future__ import annotations

import math
from typing import Any

from pydantic import BaseModel

from app.refiner import ClassPref, STATIONS, SessionState, TravelWindow

FARE_RATE = {"2S": 0.28, "SL": 0.38, "CC": 0.85, "3A": 1.0, "2A": 1.45, "1A": 2.35}
RESERVATION = {"2S": 15, "SL": 20, "CC": 40, "3A": 40, "2A": 50, "1A": 60}
SUPERFAST = {"2S": 15, "SL": 30, "CC": 45, "3A": 45, "2A": 45, "1A": 75}
DELAYS = [0, 0, 5, 10, 15, 20, 25, 30, 35, 45]

KNOWN_DIRECT: dict[str, list[dict[str, Any]]] = {
    "SBC-NDLS": [
        {"no": "12627", "name": "Karnataka Express", "classes": ["SL", "3A", "2A", "1A"], "speed": 54, "dep": 19 * 60 + 20, "seats": {"SL": 18, "3A": 12, "2A": 6, "1A": 2}},
        {"no": "22691", "name": "KSR Bengaluru Rajdhani", "classes": ["3A", "2A", "1A"], "speed": 70, "dep": 20 * 60, "premium": 1.3, "seats": {"3A": 9, "2A": 4, "1A": 2}},
    ]
}

KNOWN_LEGS: dict[str, tuple[str, str]] = {
    "SBC-SC": ("12785", "Bengaluru–Secunderabad SF Express"),
    "SC-NDLS": ("12723", "Telangana Express"),
    "SC-NGP": ("12721", "Dakshin Express"),
    "NGP-NDLS": ("12615", "Grand Trunk Express"),
    "NGP-BPL": ("12615", "Grand Trunk Express"),
    "BPL-NDLS": ("12155", "Bhopal Express"),
    "SBC-GTL": ("16591", "Hampi Express"),
}


class LegModel(BaseModel):
    trainNo: str
    trainName: str
    from_station: str
    to_station: str
    fromName: str
    toName: str
    dep: int
    arr: int
    delay_mins: int
    km: int
    seats_available: int


class BufferModel(BaseModel):
    station: str
    stationName: str
    scheduled_mins: int
    effective_mins: int
    incoming_delay_mins: int


class RoutePlan(BaseModel):
    id: str
    legs: list[LegModel]
    halts: int
    travelClass: str
    farePerPerson: int
    fare: int
    passengerCount: int
    dep: int
    arr: int
    effectiveArr: int
    arrivalDelay: int
    duration: int
    buffers: list[BufferModel]
    minBuffer: int | float
    via: list[str]
    minSeats: int


def _seeded_rng(seed_text: str):
    h = 1779033703 ^ len(seed_text)
    for ch in seed_text:
        h = ((h ^ ord(ch)) * 3432918353) & 0xFFFFFFFF
        h = ((h << 13) | (h >> 19)) & 0xFFFFFFFF

    def next_rand() -> float:
        nonlocal h
        h = ((h ^ (h >> 16)) * 2246822507) & 0xFFFFFFFF
        h = ((h ^ (h >> 13)) * 3266489909) & 0xFFFFFFFF
        h ^= h >> 16
        return (h & 0xFFFFFFFF) / 4294967296.0

    return next_rand


def rail_km(a: str, b: str) -> int:
    A = STATIONS[a]
    B = STATIONS[b]
    dlat = math.radians(B["lat"] - A["lat"])
    dlng = math.radians(B["lng"] - A["lng"])
    x = math.sin(dlat / 2) ** 2 + math.cos(math.radians(A["lat"])) * math.cos(math.radians(B["lat"])) * math.sin(dlng / 2) ** 2
    return round(6371 * 2 * math.atan2(math.sqrt(x), math.sqrt(1 - x)) * 1.28)


def _pick_hubs(origin: str, destination: str, via: str | None, count: int) -> list[str]:
    total = rail_km(origin, destination)
    excluded = {origin, destination}
    excluded_metros = {STATIONS[origin].get("metro"), STATIONS[destination].get("metro")} - {None}

    candidates = []
    for code, info in STATIONS.items():
        if code in excluded or (info.get("metro") and info.get("metro") in excluded_metros):
            continue
        a = rail_km(origin, code)
        b = rail_km(code, destination)
        detour = (a + b) / total if total else 9.9
        frac = a / (a + b) if (a + b) else 0.5
        if detour < 1.2 and 0.12 < frac < 0.88:
            candidates.append({"code": code, "frac": frac})

    chosen: list[dict] = []
    if via and via in STATIONS and via not in excluded:
        a = rail_km(origin, via)
        b = rail_km(via, destination)
        chosen.append({"code": via, "frac": a / (a + b) if (a + b) else 0.5})

    targets = [(i + 1) / (count + 1) for i in range(count)]
    for target in targets:
        if len(chosen) >= count:
            break
        opts = [
            c
            for c in candidates
            if not any(
                h["code"] == c["code"]
                or (STATIONS[h["code"]].get("metro") and STATIONS[h["code"]].get("metro") == STATIONS[c["code"]].get("metro"))
                or abs(h["frac"] - c["frac"]) < 0.12
                for h in chosen
            )
        ]
        opts.sort(key=lambda c: abs(c["frac"] - target))
        if opts:
            chosen.append(opts[0])

    return [c["code"] for c in sorted(chosen, key=lambda c: c["frac"])]


def _build_legs(stops: list[str], first_dep: int, buffers: list[int], speed: int, rand) -> list[LegModel]:
    legs: list[LegModel] = []
    t = first_dep
    for i in range(len(stops) - 1):
        frm, to = stops[i], stops[i + 1]
        km = rail_km(frm, to)
        dur = max(60, round(((km / speed) * 60) / 5) * 5)
        known = KNOWN_LEGS.get(f"{frm}-{to}")
        delay_mins = DELAYS[int(rand() * len(DELAYS))]
        seats = 4 + int(rand() * 45)
        t_no = known[0] if known else f"1{int(1000 + rand() * 8999)}"
        t_name = known[1] if known else f"{STATIONS[frm]['city']}–{STATIONS[to]['city']} {'SF Express' if rand() > 0.5 else 'Express'}"
        legs.append(
            LegModel(
                trainNo=t_no,
                trainName=t_name,
                from_station=frm,
                to_station=to,
                fromName=STATIONS[frm]["name"],
                toName=STATIONS[to]["name"],
                dep=t,
                arr=t + dur,
                delay_mins=delay_mins,
                km=km,
                seats_available=seats,
            )
        )
        t = t + dur + (buffers[i] if i < len(buffers) else 0)
    return legs


def _finalize_route(
    route_id: str,
    legs: list[LegModel],
    travel_class: str,
    premium: float,
    rate_jitter: float,
    passenger_count: int,
    override_seats: int | None = None,
) -> RoutePlan:
    fare_per_person = 0
    for leg in legs:
        raw = leg.km * FARE_RATE[travel_class] * premium * rate_jitter + RESERVATION[travel_class] + SUPERFAST[travel_class]
        fare_per_person += round(raw / 5) * 5

    buffers: list[BufferModel] = []
    for i in range(len(legs) - 1):
        leg = legs[i]
        nxt = legs[i + 1]
        scheduled = nxt.dep - leg.arr
        effective = scheduled - leg.delay_mins
        buffers.append(
            BufferModel(
                station=leg.to_station,
                stationName=leg.toName,
                scheduled_mins=scheduled,
                effective_mins=effective,
                incoming_delay_mins=leg.delay_mins,
            )
        )

    last = legs[-1]
    effective_arr = last.arr + last.delay_mins
    min_buf: int | float = min((b.effective_mins for b in buffers), default=math.inf)
    min_seats = override_seats if override_seats is not None else min(leg.seats_available for leg in legs)

    return RoutePlan(
        id=f"{route_id}-{travel_class}",
        legs=legs,
        halts=len(legs) - 1,
        travelClass=travel_class,
        farePerPerson=fare_per_person,
        fare=fare_per_person * passenger_count,
        passengerCount=passenger_count,
        dep=legs[0].dep,
        arr=last.arr,
        effectiveArr=effective_arr,
        arrivalDelay=last.delay_mins,
        duration=effective_arr - legs[0].dep,
        buffers=buffers,
        minBuffer=min_buf,
        via=[b.station for b in buffers],
        minSeats=min_seats,
    )


def generate_candidate_routes(
    origin: str,
    destination: str,
    *,
    via: str | None = None,
    journey_date: str | None = None,
    passenger_count: int = 1,
) -> list[RoutePlan]:
    if not origin or not destination or origin == destination or origin not in STATIONS or destination not in STATIONS:
        return []

    pax = max(1, min(6, passenger_count))
    rand = _seeded_rng(f"{origin}-{destination}-{via or ''}-{journey_date or ''}")
    total = rail_km(origin, destination)
    routes: list[RoutePlan] = []

    short_classes = ["2S", "CC", "SL", "3A", "2A"] if total <= 700 else ["SL", "3A", "2A", "1A"]
    directs = KNOWN_DIRECT.get(f"{origin}-{destination}") or [
        {"no": f"1{int(1000 + rand() * 8999)}", "name": f"{STATIONS[origin]['city']}–{STATIONS[destination]['city']} Express", "classes": short_classes, "speed": 55, "dep": 20 * 60 + 15},
        {
            "no": f"1{int(1000 + rand() * 8999)}",
            "name": f"{STATIONS[destination]['city']} Rajdhani" if total > 900 else f"{STATIONS[origin]['city']}–{STATIONS[destination]['city']} Vande Bharat",
            "classes": ["3A", "2A", "1A"] if total > 900 else (["CC", "3A", "2A"] if total <= 700 else ["3A", "2A"]),
            "speed": 72 if total > 900 else 78,
            "dep": 19 * 60 + 40 if total > 900 else 22 * 60 + 30,
            "premium": 1.3 if total > 900 else 1.2,
        },
    ]

    for idx, d in enumerate(directs):
        legs = _build_legs([origin, destination], d["dep"], [], d["speed"], rand)
        legs[0].trainNo = d["no"]
        legs[0].trainName = d["name"]
        for cls in d["classes"]:
            seats = d.get("seats", {}).get(cls)
            routes.append(_finalize_route(f"direct-{idx}", legs, cls, d.get("premium", 1.0), 1.0, pax, seats))

    if total > 450:
        one_hub = _pick_hubs(origin, destination, via, 1)
        if one_hub:
            stops = [origin, *one_hub, destination]
            safe = _build_legs(stops, 6 * 60 + 10, [150], 60, rand)
            tight = _build_legs(stops, 9 * 60 + 45, [65], 57, rand)
            for cls in ("SL", "3A", "2A"):
                routes.append(_finalize_route("halt1-safe", safe, cls, 1.0, 0.97, pax))
                routes.append(_finalize_route("halt1-tight", tight, cls, 1.0, 0.92, pax))

    if total > 1200:
        two_hubs = _pick_hubs(origin, destination, via, 2)
        if len(two_hubs) == 2:
            legs = _build_legs([origin, *two_hubs, destination], 7 * 60 + 30, [115, 95], 61, rand)
            for cls in ("SL", "3A", "2A"):
                routes.append(_finalize_route("halt2", legs, cls, 1.0, 0.90, pax))

    if total > 1600:
        three_hubs = _pick_hubs(origin, destination, via, 3)
        if len(three_hubs) == 3:
            legs = _build_legs([origin, *three_hubs, destination], 5 * 60 + 40, [130, 100, 80], 62, rand)
            for cls in ("SL", "3A"):
                routes.append(_finalize_route("halt3", legs, cls, 1.0, 0.86, pax))

    return routes


def matches_window(dep_mins: int, window: TravelWindow) -> bool:
    if window == "any":
        return True
    hh = (dep_mins % 1440) // 60
    if window == "morning":
        return 5 <= hh < 12
    if window == "afternoon":
        return 12 <= hh < 17
    if window == "evening":
        return 17 <= hh < 21
    if window == "night":
        return hh >= 21 or hh < 5
    return True


def filter_routes(
    routes: list[RoutePlan],
    state: SessionState,
    *,
    ignore_budget: bool = False,
    ignore_buffer: bool = False,
    ignore_class: bool = False,
    ignore_halts: bool = False,
    ignore_window: bool = False,
) -> list[RoutePlan]:
    out: list[RoutePlan] = []
    max_allowed_halts = 0 if not state.allow_hops else state.max_halts
    for r in routes:
        if r.minSeats < (state.passenger_count or 1):
            continue
        if not ignore_budget and r.fare > state.max_fare:
            continue
        if not ignore_class and state.class_pref != "ALL" and r.travelClass != state.class_pref:
            continue
        if not ignore_halts and r.halts > max_allowed_halts:
            continue
        if not ignore_buffer and r.halts > 0 and r.minBuffer < state.min_buffer_mins:
            continue
        if not ignore_window and not matches_window(r.dep, state.travel_window):
            continue
        out.append(r)
    return out


def diagnose_conflict(routes: list[RoutePlan], state: SessionState) -> dict[str, Any]:
    actions: list[dict[str, Any]] = []

    relaxed_budget = filter_routes(routes, state, ignore_budget=True)
    if relaxed_budget:
        needed = int(math.ceil(min(r.fare for r in relaxed_budget) / 50) * 50)
        if needed > state.max_fare and needed <= 10000:
            actions.append({
                "id": "budget",
                "action": "REFINE_FILTERS",
                "label": f"Raise budget from ₹{state.max_fare:,} to ₹{needed:,}",
                "patch": {"max_fare": needed},
            })

    if state.allow_hops and state.max_halts > 0:
        relaxed_buffer = [r for r in filter_routes(routes, state, ignore_buffer=True) if r.halts > 0]
        if relaxed_buffer:
            best_buf = int(math.floor(max(int(r.minBuffer) for r in relaxed_buffer) / 5) * 5)
            if best_buf < state.min_buffer_mins and best_buf >= 15:
                actions.append({
                    "id": "buffer",
                    "action": "REFINE_FILTERS",
                    "label": f"Lower buffer from {state.min_buffer_mins} to {best_buf} mins",
                    "patch": {"min_buffer_mins": best_buf},
                })

    if state.class_pref != "ALL" and filter_routes(routes, state, ignore_class=True):
        actions.append({
            "id": "class",
            "action": "REFINE_FILTERS",
            "label": "Allow any coach class",
            "patch": {"class_pref": "ALL"},
        })

    if (not state.allow_hops or state.max_halts < 3) and filter_routes(
        routes,
        SessionState(**{**state.model_dump(), "allow_hops": True, "max_halts": 3}),
    ):
        actions.append({
            "id": "halts",
            "action": "REFINE_FILTERS",
            "label": "Allow up to 3 halts",
            "patch": {"allow_hops": True, "max_halts": 3},
        })

    if state.travel_window != "any" and filter_routes(routes, state, ignore_window=True):
        actions.append({
            "id": "window",
            "action": "REFINE_FILTERS",
            "label": "Allow any departure window",
            "patch": {"travel_window": "any"},
        })

    if not actions:
        actions.append({
            "id": "reset",
            "action": "RESET_FILTERS",
            "label": "Reset all filters",
            "patch": {},
        })

    return {
        "title": f"No trains match ₹{state.max_fare:,} budget with {state.min_buffer_mins}m buffer",
        "detail": f"Searched {len(routes)} deterministic options. Pick a one-tap fix to re-run.",
        "actions": actions,
    }
