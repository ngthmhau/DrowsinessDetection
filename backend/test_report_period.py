import unittest
from datetime import date, datetime, timezone
from unittest.mock import AsyncMock, MagicMock
from bson import ObjectId
from fastapi import FastAPI
from fastapi.testclient import TestClient
from app.schemas.auth import UserResponse
from app.features.history.routes import router, get_current_user, get_history_service
from app.features.history.report_repository import ReportRepository, report_bounds


class ReportRoutes(unittest.TestCase):
    def setUp(self):
        app = FastAPI()
        app.include_router(router)
        self.user = UserResponse(id=str(ObjectId()), name="Test", email="test@example.com")
        self.service = AsyncMock()
        self.service.report_period.return_value = {"current_alerts": 0}
        app.dependency_overrides[get_current_user] = lambda: self.user
        app.dependency_overrides[get_history_service] = lambda: self.service
        self.client = TestClient(app)

    def test_selected_dates_and_authenticated_user_reach_service(self):
        response = self.client.get('/history/report?start_date=2020-01-01&end_date=2020-01-07')
        self.assertEqual(response.status_code, 200)
        self.service.report_period.assert_awaited_once_with(self.user, date(2020, 1, 1), date(2020, 1, 7))

    def test_invalid_dates_and_reversed_range_are_rejected(self):
        for query in ['start_date=0001-01-01', 'end_date=0001-01-01', 'start_date=2020-02-30', 'start_date=2020-02-02&end_date=2020-01-01', 'end_date=9999-12-31']:
            self.assertEqual(self.client.get('/history/report?' + query).status_code, 422)
        self.service.report_period.assert_not_called()

    def test_authentication_is_required(self):
        app = FastAPI()
        app.include_router(router)
        app.state.auth_service = AsyncMock()
        app.dependency_overrides[get_history_service] = lambda: self.service
        self.assertIn(TestClient(app).get('/history/report').status_code, (401, 403))


class ReportStorage(unittest.IsolatedAsyncioTestCase):
    def test_vietnam_midnight_and_previous_period_are_disjoint(self):
        lower, upper, previous = report_bounds(date(2020, 1, 1), date(2020, 1, 7))
        self.assertEqual(lower, datetime(2019, 12, 31, 17, tzinfo=timezone.utc))
        self.assertEqual(upper, datetime(2020, 1, 7, 17, tzinfo=timezone.utc))
        self.assertEqual(lower - previous, upper - lower)

    async def test_real_totals_mode_counts_and_user_isolation(self):
        user_id, session_id = ObjectId(), ObjectId()
        events, sessions = AsyncMock(), AsyncMock()
        event_cursor, session_cursor = MagicMock(), MagicMock()
        event_cursor.to_list = AsyncMock(return_value=[{
            'current': [{'count': 50}], 'previous': [{'count': 72}],
            'days': [{'_id': '2020-01-01', 'count': 50}], 'hours': [{'_id': 17, 'count': 50}],
        }])
        session_cursor.to_list = AsyncMock(return_value=[{
            'modes': [{'_id': 'study', 'count': 2}], 'total': [{'count': 2}],
            'items': [{'_id': session_id, 'started_at': datetime(2020, 1, 1, tzinfo=timezone.utc),
                       'monitoring_mode': 'study', 'event_counts': [{'count': 3}]}],
        }])
        events.aggregate.return_value, sessions.aggregate.return_value = event_cursor, session_cursor
        result = await ReportRepository(sessions, events).load(user_id, date(2020, 1, 1), date(2020, 1, 7))
        self.assertEqual((result['current_alerts'], result['previous_alerts'], result['change']), (50, 72, -22))
        self.assertEqual(result['sessions'][0]['id'], str(session_id))
        self.assertEqual(result['sessions'][0]['alert_count'], 3)
        self.assertEqual(result['total_sessions'], 2)
        for collection in (events, sessions):
            self.assertEqual(collection.aggregate.call_args.args[0][0]['$match']['user_id'], user_id)

    async def test_all_time_empty_data_has_no_fake_comparison(self):
        events, sessions = AsyncMock(), AsyncMock()
        events.find_one.return_value = sessions.find_one.return_value = None
        for collection in (events, sessions):
            cursor = MagicMock()
            cursor.to_list = AsyncMock(return_value=[])
            collection.aggregate.return_value = cursor
        result = await ReportRepository(sessions, events).load(ObjectId(), None, date(2020, 1, 7))
        self.assertEqual(result['current_alerts'], 0)
        self.assertIsNone(result['change'])
        self.assertEqual(result['sessions'], [])
        self.assertEqual(result['start_date'], date(2020, 1, 7))


if __name__ == '__main__':
    unittest.main()
