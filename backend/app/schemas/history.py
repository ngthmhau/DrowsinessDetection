from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator


class SessionStartCreate(BaseModel):
    monitoring_mode: Literal["driving", "study"] | None = None
    metrics_version: Literal[1] | None = None


class StartSessionResponse(BaseModel):
    id: str
    started_at: datetime
    status: Literal["active"]


class SessionEventCreate(BaseModel):
    event_type: Literal["eye_closed"] = "eye_closed"
    confidence: float = Field(ge=0, le=1, allow_inf_nan=False)


class EpisodeMeasurement(SessionEventCreate):
    client_event_id: str = Field(min_length=1, max_length=80, pattern=r"^[a-zA-Z0-9_-]+$")
    started_offset_seconds: float = Field(ge=0, allow_inf_nan=False)
    # Keep the accepted episode duration aligned with the 1-second client alert threshold.
    duration_seconds: float = Field(ge=1, allow_inf_nan=False)
    is_complete: bool = True


class SessionProgress(BaseModel):
    revision: int = Field(ge=1)
    monitoring_seconds: float = Field(ge=0, allow_inf_nan=False)
    elapsed_seconds: float | None = Field(default=None, ge=0, allow_inf_nan=False)
    is_paused: bool = False
    observed_seconds: float = Field(ge=0, allow_inf_nan=False)
    unknown_seconds: float = Field(ge=0, allow_inf_nan=False)
    drowsy_seconds: float = Field(ge=0, allow_inf_nan=False)
    longest_drowsy_seconds: float = Field(ge=0, allow_inf_nan=False)
    episode_count: int = Field(ge=0)
    events: list[EpisodeMeasurement] = Field(default_factory=list, max_length=100)

    @model_validator(mode="after")
    def consistent_durations(self):
        epsilon = 0.01
        if self.observed_seconds > self.monitoring_seconds + epsilon:
            raise ValueError("Observed time cannot exceed monitoring time")
        if abs(self.observed_seconds + self.unknown_seconds - self.monitoring_seconds) > epsilon:
            raise ValueError("Observed and unknown time must add up to monitoring time")
        if self.drowsy_seconds > self.observed_seconds + epsilon:
            raise ValueError("Drowsiness time cannot exceed observed time")
        if self.longest_drowsy_seconds > self.drowsy_seconds + epsilon:
            raise ValueError("Longest episode cannot exceed total drowsiness time")
        if self.episode_count == 0 and self.drowsy_seconds > epsilon:
            raise ValueError("Drowsiness time requires an episode")
        elapsed = self.elapsed_seconds if self.elapsed_seconds is not None else self.monitoring_seconds
        if elapsed + epsilon < self.monitoring_seconds:
            raise ValueError("Elapsed time cannot be shorter than monitoring time")
        for event in self.events:
            if event.started_offset_seconds + event.duration_seconds > elapsed + epsilon:
                raise ValueError("Episode falls outside the monitoring session")
        return self


class SessionStopCreate(SessionProgress):
    status: Literal["completed", "interrupted"] = "completed"


class LegacySessionStop(BaseModel):
    model_config = ConfigDict(extra="forbid")


class SessionResponse(BaseModel):
    id: str
    started_at: datetime
    ended_at: datetime | None
    duration_seconds: int
    status: Literal["active", "completed", "interrupted"]
    alert_count: int = 0
    monitoring_mode: Literal["driving", "study"] | None = None
    monitoring_seconds: float | None = None
    observed_seconds: float | None = None
    unknown_seconds: float | None = None
    drowsy_seconds: float | None = None
    longest_drowsy_seconds: float | None = None
    episode_count: int | None = None
    metrics_available: bool = False
    is_paused: bool = False


class SessionPageResponse(BaseModel):
    items: list[SessionResponse]
    total: int
    page: int
    page_size: int


class EventResponse(BaseModel):
    id: str
    session_id: str
    event_type: Literal["eye_closed"]
    confidence: float
    occurred_at: datetime
    started_at: datetime | None = None
    ended_at: datetime | None = None
    duration_seconds: float | None = None
    is_complete: bool | None = None


class HistorySummaryResponse(BaseModel):
    total_sessions: int
    total_alerts: int
    total_monitoring_seconds: int
    average_session_seconds: int
    alerts_by_day: list[dict]
    alerts_by_hour: list[dict]
    total_drowsy_seconds: float = 0
    longest_drowsy_seconds: float = 0
    total_unknown_seconds: float = 0
    measured_sessions: int = 0
