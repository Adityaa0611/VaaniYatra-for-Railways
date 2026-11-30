from datetime import date, timedelta
from typing import Any, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from app.planner import diagnose_conflict, filter_routes, generate_candidate_routes
from app.refiner import RefineQueryModule, SessionState, apply_safe_defaults, merge_session_state
from app.schemas.travel_request import TravelRequest, next_question
from app.security import DisallowedActionError, validate_action

app = FastAPI(title="Vani Yatra Railway Voice Agent API", version="0.2.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

refiner = RefineQueryModule()


class SlotCheckRequest(BaseModel):
    source_station: Optional[str] = None
    destination_station: Optional[str] = None
    journey_date: Optional[str] = None
    travel_class: Optional[str] = None
    budget_inr: Optional[int] = None
    passenger_count: Optional[int] = None


class PlanApiRequest(BaseModel):
    action: str = "SEARCH_ROUTES"
    query: str = ""
    session_state: Optional[SessionState] = None


def _resolve_date(raw: Optional[str]) -> Optional[date]:
    if not raw:
        return None
    low = raw.strip().lower()
    if low == "today":
        return date.today()
    if low == "tomorrow":
        return date.today() + timedelta(days=1)
    if low == "day after tomorrow":
        return date.today() + timedelta(days=2)
    try:
        return date.fromisoformat(low)
    except ValueError:
        return None


@app.get("/health")
def health() -> dict[str, Any]:
    return {"ok": True, "service": "vani-yatra-python-backend"}


@app.post("/api/validate-slots")
def validate_slots(payload: SlotCheckRequest) -> dict[str, Any]:
    resolved_date = _resolve_date(payload.journey_date)
    travel_cls = payload.travel_class if payload.travel_class in {"SL", "3A", "2A", "1A", "CC", "2S"} else None
    req = TravelRequest(
        source_station=payload.source_station,
        destination_station=payload.destination_station,
        journey_date=resolved_date,
        travel_class=travel_cls,
        budget_inr=payload.budget_inr,
        passenger_count=payload.passenger_count,
    )
    return {
        "complete": req.is_complete(),
        "missing_fields": req.missing_fields(),
        "next_question": next_question(req),
    }


@app.post("/api/plan")
def plan_routes(payload: PlanApiRequest) -> dict[str, Any]:
    try:
        action = validate_action(payload.action)
    except DisallowedActionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc

    state = payload.session_state or SessionState()
    if payload.query:
        refined = refiner(payload.query, language=state.language, current_state=state)
        state = merge_session_state(state, refined)

    if action == "SKIP_FOLLOWUP":
        state = apply_safe_defaults(state)
    elif action == "RESET_FILTERS":
        state = SessionState(
            origin=state.origin,
            destination=state.destination,
            journey_date=state.journey_date,
            passenger_count=state.passenger_count,
            language=state.language,
        )

    if not state.origin or not state.destination:
        return {"routes": [], "visible_routes": [], "session_state": state.model_dump(), "conflict": None, "source": "api"}

    raw_routes = generate_candidate_routes(
        state.origin,
        state.destination,
        via=state.via,
        journey_date=state.journey_date,
        passenger_count=state.passenger_count or 1,
    )
    visible = filter_routes(raw_routes, state)
    conflict = diagnose_conflict(raw_routes, state) if raw_routes and not visible else None
    return {
        "routes": [r.model_dump() for r in raw_routes],
        "visible_routes": [r.model_dump() for r in visible],
        "session_state": state.model_dump(),
        "conflict": conflict,
        "source": "api",
    }
