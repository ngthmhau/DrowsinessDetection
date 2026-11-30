from datetime import datetime, timezone

from bson import ObjectId
from bson.errors import InvalidId

from ...schemas.auth import UserResponse
from ...schemas.history import (
    EventResponse,
    HistorySummaryResponse,
    SessionEventCreate,
    SessionResponse,
    StartSessionResponse,
)
from .repository import HistoryRepository


class HistoryServiceError(Exception):
    def __init__(self, message: str, status_code: int):
        super().__init__(message)
        self.status_code = status_code


class HistoryService:
    def __init__(self, sessions_collection, events_collection):
        self.repository = HistoryRepository(sessions_collection, events_collection)

    async def start_session(self, user: UserResponse) -> StartSessionResponse:
        user_id = ObjectId(user.id)
        now = datetime.now(timezone.utc)
        await self.repository.close_active_sessions(user_id, now)
        session = await self.repository.create_session(user_id, now)
        return StartSessionResponse(id=str(session["_id"]), started_at=session["started_at"], status="active")

    async def stop_session(self, user: UserResponse, session_id: str) -> SessionResponse:
        try:
            object_id = ObjectId(session_id)
        except (InvalidId, TypeError) as error:
            raise HistoryServiceError("Session ID không hợp lệ.", 400) from error
        session = await self.repository.stop_session(
            ObjectId(user.id), object_id, datetime.now(timezone.utc)
        )
        if session is None:
            raise HistoryServiceError("Không tìm thấy phiên đang giám sát.", 404)
        return self._session_response(session)

    async def add_event(
        self, user: UserResponse, session_id: str, payload: SessionEventCreate
    ) -> dict:
        try:
            object_id = ObjectId(session_id)
        except (InvalidId, TypeError) as error:
            raise HistoryServiceError("Session ID không hợp lệ.", 400) from error
        user_id = ObjectId(user.id)
        if await self.repository.get_active_session(user_id, object_id) is None:
            raise HistoryServiceError("Phiên không tồn tại hoặc đã kết thúc.", 404)
        event = await self.repository.create_event(
            user_id, object_id, payload.event_type, payload.confidence,
            datetime.now(timezone.utc),
        )
        return {"id": str(event["_id"]), "occurred_at": event["occurred_at"]}

    async def list_sessions(self, user: UserResponse, limit: int) -> list[SessionResponse]:
        sessions = await self.repository.list_sessions(ObjectId(user.id), limit)
        return [self._session_response(session) for session in sessions]

    async def list_events(self, user: UserResponse, limit: int) -> list[EventResponse]:
        events = await self.repository.list_events(ObjectId(user.id), limit)
        return [
            EventResponse(
                id=str(event["_id"]),
                session_id=str(event["session_id"]),
                event_type=event["event_type"],
                confidence=event["confidence"],
                occurred_at=event["occurred_at"],
            )
            for event in events
        ]

    async def summary(self, user: UserResponse) -> HistorySummaryResponse:
        return HistorySummaryResponse(**await self.repository.get_summary(ObjectId(user.id)))

    @staticmethod
    def _session_response(session: dict) -> SessionResponse:
        return SessionResponse(
            id=str(session["_id"]),
            started_at=session["started_at"],
            ended_at=session.get("ended_at"),
            duration_seconds=session.get("duration_seconds", 0),
            status=session["status"],
            alert_count=session.get("alert_count", 0),
        )
