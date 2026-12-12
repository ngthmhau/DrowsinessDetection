from datetime import datetime, timezone

from bson import ObjectId
from bson.errors import InvalidId

from ...schemas.auth import UserResponse
from ...schemas.history import (
    EventResponse, HistorySummaryResponse, SessionEventCreate, SessionResponse,
    StartSessionResponse, SessionStartCreate, SessionProgress, SessionStopCreate, SessionPageResponse,
)
from .repository import HistoryRepository
from .report_repository import ReportRepository


class HistoryServiceError(Exception):
    def __init__(self, message: str, status_code: int):
        super().__init__(message)
        self.status_code = status_code


class HistoryService:
    def __init__(self, sessions_collection, events_collection):
        self.repository = HistoryRepository(sessions_collection, events_collection)

    async def report_period(self, user, start, end):
        repository = ReportRepository(self.repository.sessions, self.repository.events)
        return await repository.load(ObjectId(user.id), start, end)

    @staticmethod
    def _object_id(value):
        try:
            return ObjectId(value)
        except (InvalidId, TypeError) as error:
            raise HistoryServiceError("Session ID không hợp lệ.", 400) from error

    async def start_session(self, user: UserResponse, payload: SessionStartCreate | None = None) -> StartSessionResponse:
        payload = payload or SessionStartCreate()
        user_id = ObjectId(user.id)
        now = datetime.now(timezone.utc)
        await self.repository.close_active_sessions(user_id, now)
        session = await self.repository.create_session(user_id, now, payload.monitoring_mode, payload.metrics_version)
        return StartSessionResponse(id=str(session["_id"]), started_at=session["started_at"], status="active")

    async def save_progress(self, user: UserResponse, session_id: str, payload: SessionProgress) -> SessionResponse:
        object_id = self._object_id(session_id)
        user_id = ObjectId(user.id)
        session = await self.repository.get_active_session(user_id, object_id)
        if session is None:
            raise HistoryServiceError("Phiên không tồn tại hoặc đã kết thúc.", 404)
        result = await self.repository.save_progress(user_id, session, payload, datetime.now(timezone.utc))
        return self._session_response(result)

    async def stop_session(self, user: UserResponse, session_id: str, payload: SessionStopCreate | None = None) -> SessionResponse:
        object_id = self._object_id(session_id)
        user_id = ObjectId(user.id)
        session = await self.repository.get_session(user_id, object_id)
        if session is None:
            raise HistoryServiceError("Không tìm thấy phiên đang giám sát.", 404)
        if session["status"] != "active":
            return self._session_response(session)  # Safe to retry a final save.
        if payload is not None:
            await self.repository.save_progress(user_id, session, payload, datetime.now(timezone.utc))
        result = await self.repository.stop_session(user_id, object_id, datetime.now(timezone.utc), payload.status if payload else "completed")
        return self._session_response(result or await self.repository.get_session(user_id, object_id))

    async def add_event(self, user: UserResponse, session_id: str, payload: SessionEventCreate) -> dict:
        object_id = self._object_id(session_id)
        user_id = ObjectId(user.id)
        if await self.repository.get_active_session(user_id, object_id) is None:
            raise HistoryServiceError("Phiên không tồn tại hoặc đã kết thúc.", 404)
        event = await self.repository.create_event(user_id, object_id, payload.event_type, payload.confidence, datetime.now(timezone.utc))
        return {"id": str(event["_id"]), "occurred_at": event["occurred_at"]}

    async def list_sessions(self, user: UserResponse, limit: int) -> list[SessionResponse]:
        await self.repository.close_stale_sessions(ObjectId(user.id), datetime.now(timezone.utc))
        return [self._session_response(row) for row in await self.repository.list_sessions(ObjectId(user.id), limit)]

    async def session_page(self, user: UserResponse, page: int, page_size: int) -> SessionPageResponse:
        user_id = ObjectId(user.id)
        await self.repository.close_stale_sessions(user_id, datetime.now(timezone.utc))
        total = await self.repository.count_sessions(user_id)
        rows = await self.repository.list_sessions(user_id, page_size, (page - 1) * page_size)
        return SessionPageResponse(items=[self._session_response(row) for row in rows],
                                   total=total, page=page, page_size=page_size)

    async def list_events(self, user: UserResponse, limit: int) -> list[EventResponse]:
        events = await self.repository.list_events(ObjectId(user.id), limit)
        return [EventResponse(
            id=str(event["_id"]), session_id=str(event["session_id"]), event_type=event["event_type"],
            confidence=event["confidence"], occurred_at=event["occurred_at"],
            **{name: event.get(name) for name in ["started_at", "ended_at", "duration_seconds", "is_complete"]},
        ) for event in events]

    async def summary(self, user: UserResponse) -> HistorySummaryResponse:
        await self.repository.close_stale_sessions(ObjectId(user.id), datetime.now(timezone.utc))
        return HistorySummaryResponse(**await self.repository.get_summary(ObjectId(user.id)))

    @staticmethod
    def _session_response(session: dict) -> SessionResponse:
        measured = session.get("metrics_available", False)
        return SessionResponse(
            id=str(session["_id"]), started_at=session["started_at"], ended_at=session.get("ended_at"),
            duration_seconds=session.get("duration_seconds", 0), status=session["status"],
            alert_count=session.get("episode_count", session.get("alert_count", 0)) if measured else session.get("alert_count", 0),
            monitoring_mode=session.get("monitoring_mode"), metrics_available=measured,
            is_paused=session.get("is_paused", False) and session["status"] == "active",
            **{name: session.get(name) if measured else None for name in [
                "monitoring_seconds", "observed_seconds", "unknown_seconds", "drowsy_seconds", "longest_drowsy_seconds", "episode_count",
            ]},
        )
