import unittest
from datetime import datetime, timezone
from unittest.mock import AsyncMock

from bson import ObjectId
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.schemas.auth import UserResponse
from app.schemas.history import SessionProgress, SessionStopCreate
from app.features.history.repository import HistoryRepository
from app.features.history.service import HistoryService, HistoryServiceError
from app.features.history.routes import router, get_current_user, get_history_service


def measurement(**changes):
    payload = dict(revision=2, monitoring_seconds=10, observed_seconds=8,
                   unknown_seconds=2, drowsy_seconds=5, longest_drowsy_seconds=5,
                   episode_count=1, events=[dict(client_event_id='eye-1', confidence=.9,
                       started_offset_seconds=1, duration_seconds=5, is_complete=True)])
    payload.update(changes)
    return payload


class ValidationTests(unittest.TestCase):
    def test_reject_invented_duration(self):
        for changes in [dict(drowsy_seconds=9), dict(unknown_seconds=3),
                        dict(longest_drowsy_seconds=6), dict(episode_count=0),
                        dict(observed_seconds=float('nan'))]:
            with self.subTest(changes=changes), self.assertRaises(ValidationError):
                SessionProgress(**measurement(**changes))

    def test_reject_episode_outside_session_or_below_threshold(self):
        for start, duration in [(9, 5), (1, 0.999)]:
            with self.assertRaises(ValidationError):
                SessionProgress(**measurement(events=[dict(client_event_id='eye-1',
                    confidence=.9, started_offset_seconds=start, duration_seconds=duration)]))

    def test_accept_one_second_episodes_in_progress_and_stop(self):
        for duration in [1, 1.5, 1.999, 2]:
            for schema in [SessionProgress, SessionStopCreate]:
                with self.subTest(duration=duration, schema=schema.__name__):
                    payload = measurement(drowsy_seconds=duration, longest_drowsy_seconds=duration,
                        events=[dict(client_event_id='eye-short', confidence=.9,
                            started_offset_seconds=1, duration_seconds=duration)])
                    self.assertEqual(schema(**payload).events[0].duration_seconds, duration)

    def test_post_rest_events_use_wall_elapsed_offset(self):
        payload = measurement(monitoring_seconds=10, elapsed_seconds=70,
            events=[dict(client_event_id='eye-2', confidence=.9,
                started_offset_seconds=64, duration_seconds=5)])
        self.assertEqual(SessionProgress(**payload).events[0].started_offset_seconds, 64)
        with self.assertRaises(ValidationError):
            SessionProgress(**measurement(elapsed_seconds=9))

    def test_paused_status_is_only_visible_for_active_sessions(self):
        base = dict(_id=ObjectId(), started_at=datetime.now(timezone.utc), ended_at=None,
                    status='active', is_paused=True, duration_seconds=10)
        self.assertTrue(HistoryService._session_response(base).is_paused)
        self.assertFalse(HistoryService._session_response({**base, 'status': 'completed'}).is_paused)

    def test_legacy_session_keeps_unknown_durations(self):
        response = HistoryService._session_response(dict(_id=ObjectId(), started_at=datetime.now(timezone.utc),
            ended_at=None, status='completed', duration_seconds=30, alert_count=2))
        self.assertFalse(response.metrics_available)
        self.assertIsNone(response.drowsy_seconds)
        self.assertEqual(response.alert_count, 2)


class RepositoryTests(unittest.IsolatedAsyncioTestCase):
    async def test_retry_uses_same_event_identity_and_revision_guard(self):
        sessions, events = AsyncMock(), AsyncMock()
        user_id, session_id = ObjectId(), ObjectId()
        session = dict(_id=session_id, started_at=datetime.now(timezone.utc))
        repo = HistoryRepository(sessions, events)
        await repo.save_progress(user_id, session, SessionProgress(**measurement()), datetime.now(timezone.utc))
        operation = events.bulk_write.call_args.args[0][0]
        self.assertEqual(operation._filter, dict(user_id=user_id, session_id=session_id, client_event_id='eye-1'))
        self.assertEqual(operation._doc['$max']['duration_seconds'], 5)
        self.assertNotIn('duration_seconds', operation._doc['$setOnInsert'])
        query = sessions.update_one.call_args.args[0]
        self.assertEqual(query['metrics_revision'], {'$lt': 2})
        self.assertEqual(query['status'], 'active')

    async def test_stale_expiry_excludes_old_clients_without_heartbeats(self):
        sessions = AsyncMock()
        await HistoryRepository(sessions, AsyncMock()).close_stale_sessions(ObjectId(), datetime.now(timezone.utc))
        query, update = sessions.update_many.call_args.args
        self.assertEqual(query['metrics_version'], 1)
        self.assertEqual(query['is_paused'], {'$ne': True})
        self.assertEqual(update[0]['$set']['ended_at'], {'$ifNull': ['$last_seen_at', '$started_at']})

    async def test_foreign_session_cannot_receive_measurements(self):
        service = HistoryService(AsyncMock(), AsyncMock())
        service.repository.get_active_session = AsyncMock(return_value=None)
        user = UserResponse(id=str(ObjectId()), name='Test', email='test@example.com')
        with self.assertRaises(HistoryServiceError) as caught:
            await service.save_progress(user, str(ObjectId()), SessionProgress(**measurement()))
        self.assertEqual(caught.exception.status_code, 404)


class RouteTests(unittest.TestCase):
    def setUp(self):
        self.app = FastAPI()
        self.app.include_router(router)
        self.user = UserResponse(id=str(ObjectId()), name='Test', email='test@example.com')
        self.service = AsyncMock()
        self.service.stop_session.return_value = HistoryService._session_response(dict(
            _id=ObjectId(), started_at=datetime.now(timezone.utc), ended_at=None,
            status='completed', duration_seconds=10))
        self.app.dependency_overrides[get_current_user] = lambda: self.user
        self.app.dependency_overrides[get_history_service] = lambda: self.service
        self.client = TestClient(self.app)
        self.url = '/history/sessions/' + str(ObjectId()) + '/stop'

    def test_old_empty_stop_payload_still_works(self):
        self.assertEqual(self.client.post(self.url, json={}).status_code, 200)
        self.assertIsNone(self.service.stop_session.call_args.args[2])

    def test_new_stop_payload_preserves_measurements(self):
        self.assertEqual(self.client.post(self.url, json=measurement()).status_code, 200)
        self.assertIsInstance(self.service.stop_session.call_args.args[2], SessionStopCreate)

    def test_bad_new_payload_cannot_fall_back_to_legacy(self):
        response = self.client.post(self.url, json=measurement(drowsy_seconds=100))
        self.assertEqual(response.status_code, 422)
        self.service.stop_session.assert_not_called()


if __name__ == '__main__':
    unittest.main()
