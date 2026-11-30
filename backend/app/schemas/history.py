from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class StartSessionResponse(BaseModel):
    id: str
    started_at: datetime
    status: Literal["active"]


class SessionEventCreate(BaseModel):
    event_type: Literal["eye_closed"] = "eye_closed"
    confidence: float = Field(ge=0, le=1)


class SessionResponse(BaseModel):
    id: str
    started_at: datetime
    ended_at: datetime | None
    duration_seconds: int
    status: Literal["active", "completed", "interrupted"]
    alert_count: int = 0


class EventResponse(BaseModel):
    id: str
    session_id: str
    event_type: Literal["eye_closed"]
    confidence: float
    occurred_at: datetime


class HistorySummaryResponse(BaseModel):
    total_sessions: int
    total_alerts: int
    total_monitoring_seconds: int
    average_session_seconds: int
    alerts_by_day: list[dict]
    alerts_by_hour: list[dict]
