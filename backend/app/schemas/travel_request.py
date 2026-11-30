from datetime import date
from typing import Optional, Literal

from pydantic import BaseModel, Field, field_validator

# Fields we MUST have before searching trains. Budget is optional.
REQUIRED_FIELDS = [
    "source_station",
    "destination_station",
    "journey_date",
    "travel_class",
    "passenger_count",
]

# What the agent asks when a field is missing.
QUESTIONS = {
    "source_station": "Which station are you travelling from?",
    "destination_station": "Where would you like to go?",
    "journey_date": "Which date do you want to travel?",
    "travel_class": "Which class do you prefer, like Sleeper or 3AC?",
    "passenger_count": "How many passengers are travelling?",
}


class TravelRequest(BaseModel):
    source_station: Optional[str] = None
    destination_station: Optional[str] = None
    journey_date: Optional[date] = None
    travel_class: Optional[Literal["SL", "3A", "2A", "1A", "CC", "2S"]] = None
    budget_inr: Optional[int] = Field(default=None, gt=0)
    # Assumption: 1 to 6 passengers per booking. Verify the real limit later.
    passenger_count: Optional[int] = Field(default=None, ge=1, le=6)

    @field_validator("journey_date")
    @classmethod
    def not_in_past(cls, v):
        if v and v < date.today():
            raise ValueError("journey date is in the past")
        return v

    def missing_fields(self) -> list[str]:
        """Return the required fields that are still None."""
        return [f for f in REQUIRED_FIELDS if getattr(self, f) is None]

    def is_complete(self) -> bool:
        return len(self.missing_fields()) == 0


def next_question(req: TravelRequest) -> str | None:
    """Ask about ONE missing field at a time, or return None if complete."""
    missing = req.missing_fields()
    if not missing:
        return None
    return QUESTIONS[missing[0]]