from datetime import datetime, timedelta, timezone

from bson import ObjectId


class HistoryRepository:
    def __init__(self, sessions, events):
        self.sessions = sessions
        self.events = events

    async def close_active_sessions(self, user_id: ObjectId, now: datetime):
        await self.sessions.update_many(
            {"user_id": user_id, "status": "active"},
            [{"$set": {
                "ended_at": now,
                "duration_seconds": {"$max": [0, {"$toInt": {"$divide": [{"$subtract": [now, "$started_at"]}, 1000]}}]},
                "status": "interrupted",
            }}],
        )

    async def create_session(self, user_id: ObjectId, now: datetime) -> dict:
        session = {
            "user_id": user_id,
            "started_at": now,
            "ended_at": None,
            "duration_seconds": 0,
            "status": "active",
        }
        result = await self.sessions.insert_one(session)
        session["_id"] = result.inserted_id
        return session

    async def get_active_session(self, user_id: ObjectId, session_id: ObjectId):
        return await self.sessions.find_one(
            {"_id": session_id, "user_id": user_id, "status": "active"}
        )

    async def stop_session(self, user_id: ObjectId, session_id: ObjectId, now: datetime):
        return await self.sessions.find_one_and_update(
            {"_id": session_id, "user_id": user_id, "status": "active"},
            [{"$set": {
                "ended_at": now,
                "duration_seconds": {"$max": [0, {"$toInt": {"$divide": [{"$subtract": [now, "$started_at"]}, 1000]}}]},
                "status": "completed",
            }}],
            return_document=True,
        )

    async def create_event(
        self,
        user_id: ObjectId,
        session_id: ObjectId,
        event_type: str,
        confidence: float,
        now: datetime,
    ):
        event = {
            "user_id": user_id,
            "session_id": session_id,
            "event_type": event_type,
            "confidence": confidence,
            "occurred_at": now,
        }
        result = await self.events.insert_one(event)
        event["_id"] = result.inserted_id
        return event

    async def list_sessions(self, user_id: ObjectId, limit: int) -> list[dict]:
        sessions = await (
            self.sessions.find({"user_id": user_id})
            .sort("started_at", -1)
            .limit(limit)
            .to_list(limit)
        )
        if not sessions:
            return []
        session_ids = [session["_id"] for session in sessions]
        counts_cursor = await self.events.aggregate(
            [
                {"$match": {"user_id": user_id, "session_id": {"$in": session_ids}}},
                {"$group": {"_id": "$session_id", "count": {"$sum": 1}}},
            ]
        )
        counts = await counts_cursor.to_list(length=None)
        count_by_session = {item["_id"]: item["count"] for item in counts}
        for session in sessions:
            session["alert_count"] = count_by_session.get(session["_id"], 0)
        return sessions

    async def list_events(self, user_id: ObjectId, limit: int) -> list[dict]:
        return await (
            self.events.find({"user_id": user_id})
            .sort("occurred_at", -1)
            .limit(limit)
            .to_list(limit)
        )

    async def get_summary(self, user_id: ObjectId) -> dict:
        session_rows_cursor = await self.sessions.aggregate(
            [
                {"$match": {"user_id": user_id}},
                {"$group": {
                    "_id": None,
                    "total_sessions": {"$sum": 1},
                    "total_monitoring_seconds": {
                        "$sum": {"$cond": [{"$eq": ["$status", "active"]}, 0, "$duration_seconds"]}
                    },
                    "average_session_seconds": {
                        "$avg": {"$cond": [{"$eq": ["$status", "active"]}, None, "$duration_seconds"]}
                    },
                }},
            ]
        )
        session_rows = await session_rows_cursor.to_list(length=1)
        totals = session_rows[0] if session_rows else {}
        now = datetime.now(timezone.utc)
        first_day = now.replace(hour=0, minute=0, second=0, microsecond=0) - timedelta(days=29)
        by_day_cursor = await self.events.aggregate(
            [
                {"$match": {"user_id": user_id, "occurred_at": {"$gte": first_day}}},
                {"$group": {
                    "_id": {"$dateToString": {"format": "%Y-%m-%d", "date": "$occurred_at"}},
                    "count": {"$sum": 1},
                }},
                {"$sort": {"_id": 1}},
            ]
        )
        by_day = await by_day_cursor.to_list(length=30)
        by_hour_cursor = await self.events.aggregate(
            [
                {"$match": {"user_id": user_id}},
                {"$group": {"_id": {"$hour": "$occurred_at"}, "count": {"$sum": 1}}},
                {"$sort": {"_id": 1}},
            ]
        )
        by_hour = await by_hour_cursor.to_list(length=24)
        total_alerts = await self.events.count_documents({"user_id": user_id})
        return {
            "total_sessions": totals.get("total_sessions", 0),
            "total_alerts": total_alerts,
            "total_monitoring_seconds": totals.get("total_monitoring_seconds", 0),
            "average_session_seconds": round(totals.get("average_session_seconds", 0) or 0),
            "alerts_by_day": by_day,
            "alerts_by_hour": by_hour,
        }
