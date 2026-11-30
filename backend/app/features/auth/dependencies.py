from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from ...database import initialize_database
from ...schemas.auth import UserResponse
from .service import AuthService, AuthServiceError

bearer = HTTPBearer(auto_error=False)


async def get_auth_service(request: Request) -> AuthService:
    service = getattr(request.app.state, "auth_service", None)
    if service is None and getattr(request.app.state, "mongo_client", None) is not None:
        await initialize_database(request.app)
        service = request.app.state.auth_service
    if service is None:
        raise HTTPException(
            status_code=503,
            detail="Authentication is not configured. Set MongoDB and JWT settings in backend/.env.",
        )
    return service


async def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
    service: AuthService = Depends(get_auth_service),
) -> UserResponse:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(status_code=401, detail="Missing bearer token")
    try:
        return await service.get_user(credentials.credentials)
    except AuthServiceError as error:
        raise HTTPException(status_code=error.status_code, detail=str(error)) from error
