from fastapi import APIRouter, Depends, HTTPException, Query, Request, status

from ...schemas.auth import UserResponse
from ...schemas.history import (
    EventResponse,
    HistorySummaryResponse,
    SessionEventCreate,
    SessionResponse,
    StartSessionResponse,
)
from ..auth.dependencies import get_current_user
from .service import HistoryService, HistoryServiceError

router = APIRouter(prefix="/history", tags=["Monitoring history"])


def get_history_service(request: Request) -> HistoryService:
    service = getattr(request.app.state, "history_service", None)
    if service is None:
        raise HTTPException(
            status_code=503,
            detail="MongoDB history storage is not configured. Check backend/.env.",
        )
    return service


def raise_history_error(error: HistoryServiceError) -> None:
    raise HTTPException(status_code=error.status_code, detail=str(error)) from error


@router.post("/sessions", response_model=StartSessionResponse, status_code=status.HTTP_201_CREATED)
async def start_session(
    user: UserResponse = Depends(get_current_user),
    service: HistoryService = Depends(get_history_service),
):
    return await service.start_session(user)


@router.post("/sessions/{session_id}/stop", response_model=SessionResponse)
async def stop_session(
    session_id: str,
    user: UserResponse = Depends(get_current_user),
    service: HistoryService = Depends(get_history_service),
):
    try:
        return await service.stop_session(user, session_id)
    except HistoryServiceError as error:
        raise_history_error(error)


@router.post("/sessions/{session_id}/events", status_code=status.HTTP_201_CREATED)
async def record_event(
    session_id: str,
    payload: SessionEventCreate,
    user: UserResponse = Depends(get_current_user),
    service: HistoryService = Depends(get_history_service),
):
    try:
        return await service.add_event(user, session_id, payload)
    except HistoryServiceError as error:
        raise_history_error(error)


@router.get("/sessions", response_model=list[SessionResponse])
async def list_sessions(
    limit: int = Query(default=50, ge=1, le=100),
    user: UserResponse = Depends(get_current_user),
    service: HistoryService = Depends(get_history_service),
):
    return await service.list_sessions(user, limit)


@router.get("/events", response_model=list[EventResponse])
async def list_events(
    limit: int = Query(default=100, ge=1, le=500),
    user: UserResponse = Depends(get_current_user),
    service: HistoryService = Depends(get_history_service),
):
    return await service.list_events(user, limit)


@router.get("/summary", response_model=HistorySummaryResponse)
async def get_summary(
    user: UserResponse = Depends(get_current_user),
    service: HistoryService = Depends(get_history_service),
):
    return await service.summary(user)
