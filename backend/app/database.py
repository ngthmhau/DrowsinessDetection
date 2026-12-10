from bson.codec_options import CodecOptions

from .config import MONGODB_DATABASE, SLEEPALERT_JWT_SECRET, SLEEPALERT_TOKEN_EXPIRES_MINUTES
from .features.auth.service import AuthService
from .features.history.service import HistoryService


async def initialize_database(application):
    """Initialize indexes and services once, retrying after connection failures."""
    async with application.state.database_lock:
        if application.state.auth_service is not None:
            return
        await application.state.mongo_client.admin.command("ping")
        database = application.state.mongo_client.get_database(
            MONGODB_DATABASE, codec_options=CodecOptions(tz_aware=True)
        )
        users = database["users"]
        sessions = database["monitoring_sessions"]
        events = database["drowsiness_events"]

        await users.create_index("email", unique=True, name="unique_user_email")
        await sessions.create_index(
            [("user_id", 1), ("started_at", -1)],
            name="sessions_by_user_and_start",
        )
        await sessions.create_index(
            [("user_id", 1), ("status", 1)],
            name="sessions_by_user_and_status",
        )
        await events.create_index(
            [("user_id", 1), ("occurred_at", -1)],
            name="events_by_user_and_time",
        )
        await events.create_index(
            [("user_id", 1), ("session_id", 1)],
            name="events_by_user_and_session",
        )

        await events.create_index(
            [("user_id", 1), ("session_id", 1), ("client_event_id", 1)],
            name="unique_measured_episode", unique=True,
            partialFilterExpression={"client_event_id": {"$type": "string"}},
        )

        application.state.auth_service = AuthService(
            users, SLEEPALERT_JWT_SECRET, SLEEPALERT_TOKEN_EXPIRES_MINUTES
        )
        application.state.history_service = HistoryService(sessions, events)
