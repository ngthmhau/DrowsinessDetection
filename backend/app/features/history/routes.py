from datetime import date, datetime, timedelta, timezone
from fastapi import APIRouter, Body, Depends, HTTPException, Query, Request, status

from ...schemas.auth import UserResponse
from ...schemas.history import (
    EventResponse, HistorySummaryResponse, SessionEventCreate, SessionResponse,
    StartSessionResponse, SessionStartCreate, SessionProgress, SessionStopCreate, LegacySessionStop, SessionPageResponse,
)
from ..auth.dependencies import get_current_user
from .service import HistoryService, HistoryServiceError

router = APIRouter(prefix="/history", tags=["Monitoring history"])


def get_history_service(request: Request) -> HistoryService:
    service = getattr(request.app.state, "history_service", None)
    if service is None:
        raise HTTPException(status_code=503, detail="MongoDB history storage is not configured. Check backend/.env.")
    return service


def raise_history_error(error: HistoryServiceError) -> None:
    raise HTTPException(status_code=error.status_code, detail=str(error)) from error


@router.post("/sessions", response_model=StartSessionResponse, status_code=status.HTTP_201_CREATED)
async def start_session(
    payload: SessionStartCreate | None = Body(default=None),
    user: UserResponse = Depends(get_current_user), service: HistoryService = Depends(get_history_service),
):
    return await service.start_session(user, payload)


@router.post("/sessions/{session_id}/progress", response_model=SessionResponse)
async def save_progress(
    session_id: str, payload: SessionProgress,
    user: UserResponse = Depends(get_current_user), service: HistoryService = Depends(get_history_service),
):
    try:
        return await service.save_progress(user, session_id, payload)
    except HistoryServiceError as error:
        raise_history_error(error)


@router.post("/sessions/{session_id}/stop", response_model=SessionResponse)
async def stop_session(
    session_id: str, payload: SessionStopCreate | LegacySessionStop | None = Body(default=None),
    user: UserResponse = Depends(get_current_user), service: HistoryService = Depends(get_history_service),
):
    try:
        return await service.stop_session(user, session_id, payload if isinstance(payload, SessionStopCreate) else None)
    except HistoryServiceError as error:
        raise_history_error(error)


@router.post("/sessions/{session_id}/events", status_code=status.HTTP_201_CREATED)
async def record_event(
    session_id: str, payload: SessionEventCreate,
    user: UserResponse = Depends(get_current_user), service: HistoryService = Depends(get_history_service),
):
    try:
        return await service.add_event(user, session_id, payload)
    except HistoryServiceError as error:
        raise_history_error(error)


@router.get("/sessions", response_model=list[SessionResponse])
async def list_sessions(
    limit: int = Query(default=50, ge=1, le=100),
    user: UserResponse = Depends(get_current_user), service: HistoryService = Depends(get_history_service),
):
    return await service.list_sessions(user, limit)


@router.get("/sessions/page", response_model=SessionPageResponse)
async def session_page(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=10, le=50),
    user: UserResponse = Depends(get_current_user), service: HistoryService = Depends(get_history_service),
):
    if page_size not in (10, 20, 50):
        raise HTTPException(status_code=422, detail="page_size must be 10, 20 or 50")
    return await service.session_page(user, page, page_size)


@router.get("/events", response_model=list[EventResponse])
async def list_events(
    limit: int = Query(default=100, ge=1, le=500),
    user: UserResponse = Depends(get_current_user), service: HistoryService = Depends(get_history_service),
):
    return await service.list_events(user, limit)


@router.get("/summary", response_model=HistorySummaryResponse)
async def get_summary(user: UserResponse = Depends(get_current_user), service: HistoryService = Depends(get_history_service)):
    return await service.summary(user)


@router.get("/report")
async def report_period(
    start_date: date | None = Query(default=None), end_date: date | None = Query(default=None),
    user: UserResponse = Depends(get_current_user), service: HistoryService = Depends(get_history_service),
):
    today = datetime.now(timezone(timedelta(hours=7))).date()
    end = end_date or today
    if end < date(1970, 1, 1) or end > today or (start_date is not None and (start_date < date(1970, 1, 1) or start_date > end)):
        raise HTTPException(status_code=422, detail="Khoảng ngày không hợp lệ hoặc ở tương lai.")
    return await service.report_period(user, start_date, end)
