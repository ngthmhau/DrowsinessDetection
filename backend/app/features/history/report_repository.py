from datetime import date, datetime, time, timedelta, timezone

VN = timezone(timedelta(hours=7))


def report_bounds(start: date, end: date):
    lower = datetime.combine(start, time.min, VN).astimezone(timezone.utc)
    upper = datetime.combine(end + timedelta(days=1), time.min, VN).astimezone(timezone.utc)
    previous = lower - (upper - lower)
    return lower, upper, previous


class ReportRepository:
    def __init__(self, sessions, events):
        self.sessions, self.events = sessions, events

    async def load(self, user_id, start, end):
        compare = start is not None
        if start is None:
            first_event = await self.events.find_one({"user_id": user_id}, sort=[("occurred_at", 1)])
            first_session = await self.sessions.find_one({"user_id": user_id}, sort=[("started_at", 1)])
            dates = [row[key].astimezone(VN).date() for row, key in
                     [(first_event, "occurred_at"), (first_session, "started_at")] if row]
            start = min(dates + [end])
        lower, upper, previous = report_bounds(start, end)
        current = {"occurred_at": {"$gte": lower, "$lt": upper}}
        cursor = await self.events.aggregate([
            {"$match": {"user_id": user_id, "occurred_at": {"$gte": previous if compare else lower, "$lt": upper}}},
            {"$facet": {
                "current": [{"$match": current}, {"$count": "count"}],
                "previous": [{"$match": {"occurred_at": {"$gte": previous, "$lt": lower}}}, {"$count": "count"}],
                "days": [{"$match": current}, {"$group": {"_id": {"$dateToString": {
                    "format": "%Y-%m-%d", "date": "$occurred_at", "timezone": "+07:00"}}, "count": {"$sum": 1}}}, {"$sort": {"_id": 1}}],
                "hours": [{"$match": current}, {"$group": {"_id": {"$hour": "$occurred_at"}, "count": {"$sum": 1}}}, {"$sort": {"_id": 1}}],
            }},
        ])
        event_rows = await cursor.to_list(length=1)
        events = event_rows[0] if event_rows else {}
        cursor = await self.sessions.aggregate([
            {"$match": {"user_id": user_id, "started_at": {"$gte": lower, "$lt": upper}}},
            {"$facet": {
                "modes": [{"$group": {"_id": "$monitoring_mode", "count": {"$sum": 1}}}],
                "total": [{"$count": "count"}],
                "items": [{"$sort": {"started_at": -1, "_id": -1}}, {"$limit": 10},
                    {"$lookup": {"from": "drowsiness_events", "let": {"session": "$_id"}, "pipeline": [
                        {"$match": {"user_id": user_id, "$expr": {"$eq": ["$session_id", "$$session"]}}},
                        {"$count": "count"}], "as": "event_counts"}}],
            }},
        ])
        session_rows = await cursor.to_list(length=1)
        sessions = session_rows[0] if session_rows else {}
        def count(rows):
            return rows[0]["count"] if rows else 0
        items = []
        for row in sessions.get("items", []):
            items.append({"id": str(row["_id"]), "started_at": row["started_at"],
                          "monitoring_mode": row.get("monitoring_mode"),
                          "alert_count": count(row.get("event_counts", []))})
        current_count = count(events.get("current", []))
        previous_count = count(events.get("previous", [])) if compare else None
        return {"start_date": start, "end_date": end, "current_alerts": current_count,
                "previous_alerts": previous_count,
                "change": current_count - previous_count if compare else None,
                "alerts_by_day": events.get("days", []), "alerts_by_hour": events.get("hours", []),
                "modes": sessions.get("modes", []), "sessions": items,
                "total_sessions": count(sessions.get("total", []))}
