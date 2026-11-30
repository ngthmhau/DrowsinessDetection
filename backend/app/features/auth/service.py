from fastapi import HTTPException
from pymongo.errors import DuplicateKeyError

from ...schemas.auth import AuthResponse, RegisterRequest, UserResponse
from .repository import UserRepository
from .security import create_access_token, hash_password, verify_password
from starlette.concurrency import run_in_threadpool


class AuthServiceError(Exception):
    def __init__(self, message: str, status_code: int):
        super().__init__(message)
        self.status_code = status_code


class AuthService:
    def __init__(self, users_collection, secret: str, expires_minutes: int):
        self.users = UserRepository(users_collection)
        self.secret = secret
        self.expires_minutes = expires_minutes

    async def register(self, payload: RegisterRequest) -> AuthResponse:
        email = payload.email.strip().lower()
        existing = await self.users.find_by_email(email)
        if existing:
            raise AuthServiceError("Email đã được đăng ký.", 409)

        user = {
            "name": payload.name.strip(),
            "email": email,
            "password_hash": await run_in_threadpool(hash_password, payload.password),
        }
        try:
            user = await self.users.create(user)
        except DuplicateKeyError as error:
            raise AuthServiceError("Email đã được đăng ký.", 409) from error
        return self._auth_response(user)

    async def login(self, email: str, password: str) -> AuthResponse:
        user = await self.users.find_by_email(email.strip().lower())
        password_is_valid = user is not None and await run_in_threadpool(verify_password, password, user["password_hash"])
        if not password_is_valid:
            raise AuthServiceError("Email hoặc mật khẩu không chính xác.", 401)
        return self._auth_response(user)

    async def get_user(self, token: str) -> UserResponse:
        from .security import decode_access_token

        try:
            claims = decode_access_token(token, self.secret)
        except ValueError as error:
            raise AuthServiceError("Phiên đăng nhập không hợp lệ hoặc đã hết hạn.", 401) from error
        user = await self.users.find_by_id(claims["sub"])
        if user is None:
            raise AuthServiceError("Không tìm thấy tài khoản.", 401)
        return self._user_response(user)

    def _auth_response(self, user: dict) -> AuthResponse:
        token = create_access_token(
            subject=str(user["_id"]),
            email=user["email"],
            secret=self.secret,
            expires_minutes=self.expires_minutes,
        )
        return AuthResponse(
            access_token=token,
            expires_in=self.expires_minutes * 60,
            user=self._user_response(user),
        )

    @staticmethod
    def _user_response(user: dict) -> UserResponse:
        return UserResponse(
            id=str(user["_id"]),
            name=user["name"],
            email=user["email"],
        )



