from datetime import datetime, timedelta, timezone

from bson import ObjectId
from pymongo import UpdateOne


class HistoryRepository:
    def __init__(self, sessions, events):
        self.sessions = sessions
        self.events = events

    @staticmethod
    def _interrupted_update():
        # Never count hours since a browser crash as monitored time.
        return [{"$set": {
            "ended_at": {"$ifNull": ["$last_seen_at", "$started_at"]},
            "duration_seconds": {"$toInt": {"$ifNull": ["$monitoring_seconds", "$duration_seconds"]}},
            "status": "interrupted",
        }}]

    async def close_active_sessions(self, user_id: ObjectId, now: datetime):
        await self.sessions.update_many(
            {"user_id": user_id, "status": "active"}, self._interrupted_update()
        )

    async def close_stale_sessions(self, user_id: ObjectId, now: datetime):
        cutoff = now - timedelta(seconds=60)
        await self.sessions.update_many(
            {"user_id": user_id, "status": "active", "metrics_version": 1, "is_paused": {"$ne": True}, "$or": [
                {"last_seen_at": {"$lte": cutoff}},
                {"last_seen_at": {"$exists": False}, "started_at": {"$lte": cutoff}},
            ]}, self._interrupted_update(),
        )

    async def create_session(self, user_id: ObjectId, now: datetime, monitoring_mode=None, metrics_version=None) -> dict:
        session = {
            "user_id": user_id, "started_at": now, "ended_at": None,
            "duration_seconds": 0, "status": "active",
            "monitoring_mode": monitoring_mode, "metrics_version": metrics_version,
            "metrics_revision": 0, "metrics_available": False, "last_seen_at": now,
        }
        result = await self.sessions.insert_one(session)
        session["_id"] = result.inserted_id
        return session

    async def get_session(self, user_id, session_id):
        return await self.sessions.find_one({"_id": session_id, "user_id": user_id})

    async def get_active_session(self, user_id: ObjectId, session_id: ObjectId):
        return await self.sessions.find_one({"_id": session_id, "user_id": user_id, "status": "active"})

    async def save_progress(self, user_id, session, payload, now):
        updates = []
        for event in payload.events:
            start = session["started_at"] + timedelta(seconds=event.started_offset_seconds)
            maxima = {"duration_seconds": event.duration_seconds, "confidence": event.confidence, "is_complete": event.is_complete}
            if event.is_complete:
                maxima["ended_at"] = start + timedelta(seconds=event.duration_seconds)
            updates.append(UpdateOne(
                {"user_id": user_id, "session_id": session["_id"], "client_event_id": event.client_event_id},
                {"$setOnInsert": {
                    "event_type": event.event_type, "started_at": start,
                    "occurred_at": start + timedelta(seconds=2),
                }, "$max": maxima},
                upsert=True,
            ))
        if updates:
            await self.events.bulk_write(updates, ordered=False)
        values = payload.model_dump(exclude={"events", "revision", "status"})
        values.update({"metrics_revision": payload.revision, "metrics_available": True, "metrics_version": 1,
                       "last_seen_at": now, "duration_seconds": int(payload.monitoring_seconds)})
        # A delayed/retried checkpoint must not overwrite a newer measurement.
        await self.sessions.update_one(
            {"_id": session["_id"], "user_id": user_id, "status": "active",
             "metrics_revision": {"$lt": payload.revision}},
            {"$set": values},
        )
        return await self.get_session(user_id, session["_id"])

    async def stop_session(self, user_id: ObjectId, session_id: ObjectId, now: datetime, status="completed"):
        return await self.sessions.find_one_and_update(
            {"_id": session_id, "user_id": user_id, "status": "active"},
            [{"$set": {
                "ended_at": now,
                "duration_seconds": {"$toInt": {"$ifNull": ["$monitoring_seconds", {
                    "$max": [0, {"$divide": [{"$subtract": [now, "$started_at"]}, 1000]}]
                }]}},
                "status": status,
            }}], return_document=True,
        )

    async def create_event(self, user_id, session_id, event_type, confidence, now):
        # Legacy clients can continue recording threshold-only events.
        event = {"user_id": user_id, "session_id": session_id, "event_type": event_type,
                 "confidence": confidence, "occurred_at": now}
        result = await self.events.insert_one(event)
        event["_id"] = result.inserted_id
        return event

    async def list_sessions(self, user_id: ObjectId, limit: int, offset: int = 0) -> list[dict]:
        sessions = await self.sessions.find({"user_id": user_id}).sort([("started_at", -1), ("_id", -1)]).skip(offset).limit(limit).to_list(limit)
        if not sessions:
            return []
        cursor = await self.events.aggregate([
            {"$match": {"user_id": user_id, "session_id": {"$in": [item["_id"] for item in sessions]}}},
            {"$group": {"_id": "$session_id", "count": {"$sum": 1}}},
        ])
        counts = {item["_id"]: item["count"] for item in await cursor.to_list(length=None)}
        for session in sessions:
            session["alert_count"] = counts.get(session["_id"], 0)
        return sessions

    async def list_events(self, user_id: ObjectId, limit: int) -> list[dict]:
        return await self.events.find({"user_id": user_id}).sort("occurred_at", -1).limit(limit).to_list(limit)

    async def count_sessions(self, user_id: ObjectId) -> int:
        return await self.sessions.count_documents({"user_id": user_id})

    async def get_summary(self, user_id: ObjectId) -> dict:
        rows = await self.sessions.aggregate([
            {"$match": {"user_id": user_id}},
            {"$group": {
                "_id": None,
                "total_sessions": {"$sum": 1},
                "total_monitoring_seconds": {"$sum": {"$cond": [
                    {"$eq": ["$status", "active"]}, 0, {"$ifNull": ["$monitoring_seconds", "$duration_seconds"]}
                ]}},
                "average_session_seconds": {"$avg": {"$cond": [
                    {"$eq": ["$status", "active"]}, None, {"$ifNull": ["$monitoring_seconds", "$duration_seconds"]}
                ]}},
                "total_drowsy_seconds": {"$sum": {"$ifNull": ["$drowsy_seconds", 0]}},
                "longest_drowsy_seconds": {"$max": {"$ifNull": ["$longest_drowsy_seconds", 0]}},
                "total_unknown_seconds": {"$sum": {"$ifNull": ["$unknown_seconds", 0]}},
                "measured_sessions": {"$sum": {"$cond": [{"$eq": ["$metrics_available", True]}, 1, 0]}},
            }},
        ])
        values = await rows.to_list(length=1)
        totals = values[0] if values else {}
        now = datetime.now(timezone.utc)
        first_day = now.replace(hour=0, minute=0, second=0, microsecond=0) - timedelta(days=29)
        cursor = await self.events.aggregate([
            {"$match": {"user_id": user_id, "occurred_at": {"$gte": first_day}}},
            {"$group": {"_id": {"$dateToString": {"format": "%Y-%m-%d", "date": "$occurred_at"}}, "count": {"$sum": 1}}},
            {"$sort": {"_id": 1}},
        ])
        by_day = await cursor.to_list(length=30)
        cursor = await self.events.aggregate([
            {"$match": {"user_id": user_id}},
            {"$group": {"_id": {"$hour": "$occurred_at"}, "count": {"$sum": 1}}},
            {"$sort": {"_id": 1}},
        ])
        by_hour = await cursor.to_list(length=24)
        return {
            "total_sessions": totals.get("total_sessions", 0),
            "total_alerts": await self.events.count_documents({"user_id": user_id}),
            "total_monitoring_seconds": round(totals.get("total_monitoring_seconds", 0)),
            "average_session_seconds": round(totals.get("average_session_seconds", 0) or 0),
            "alerts_by_day": by_day, "alerts_by_hour": by_hour,
            **{name: totals.get(name, 0) for name in ["total_drowsy_seconds", "longest_drowsy_seconds", "total_unknown_seconds", "measured_sessions"]},
        }
