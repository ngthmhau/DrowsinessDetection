from fastapi import APIRouter, Depends, HTTPException

from ...schemas.auth import AuthResponse, LoginRequest, RegisterRequest, UserResponse
from .dependencies import get_auth_service, get_current_user
from .service import AuthService, AuthServiceError

router = APIRouter(prefix="/auth", tags=["Authentication"])


def raise_auth_error(error: AuthServiceError) -> None:
    raise HTTPException(status_code=error.status_code, detail=str(error)) from error


@router.post("/register", response_model=AuthResponse, status_code=201)
async def register(payload: RegisterRequest, service: AuthService = Depends(get_auth_service)):
    try:
        return await service.register(payload)
    except AuthServiceError as error:
        raise_auth_error(error)


@router.post("/login", response_model=AuthResponse)
async def login(payload: LoginRequest, service: AuthService = Depends(get_auth_service)):
    try:
        return await service.login(payload.email, payload.password)
    except AuthServiceError as error:
        raise_auth_error(error)


@router.get("/me", response_model=UserResponse)
async def get_me(user: UserResponse = Depends(get_current_user)):
    return user
