import unittest
from datetime import datetime, timezone
from unittest.mock import AsyncMock, MagicMock

from bson import ObjectId
from fastapi import FastAPI
from fastapi.testclient import TestClient
from app.schemas.auth import UserResponse
from app.features.history.routes import router, get_current_user, get_history_service
from app.features.history.service import HistoryService
from app.features.history.repository import HistoryRepository


class PaginationRoutes(unittest.TestCase):
    def setUp(self):
        app = FastAPI()
        app.include_router(router)
        self.user = UserResponse(id=str(ObjectId()), name='Test', email='test@example.com')
        self.service = AsyncMock()
        self.service.session_page.return_value = dict(items=[], total=127, page=1, page_size=10)
        app.dependency_overrides[get_current_user] = lambda: self.user
        app.dependency_overrides[get_history_service] = lambda: self.service
        self.client = TestClient(app)

    def test_defaults_and_total(self):
        response = self.client.get('/history/sessions/page')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['total'], 127)
        self.service.session_page.assert_awaited_once_with(self.user, 1, 10)

    def test_all_page_size_options_reach_service(self):
        for size in [10, 20, 50]:
            response = self.client.get(f'/history/sessions/page?page=3&page_size={size}')
            self.assertEqual(response.status_code, 200)
            self.service.session_page.assert_awaited_with(self.user, 3, size)

    def test_reject_invalid_pages_and_sizes(self):
        for query in ['page=0', 'page=-1', 'page=abc', 'page_size=15', 'page_size=100', 'page_size=0']:
            with self.subTest(query=query):
                self.assertEqual(self.client.get('/history/sessions/page?' + query).status_code, 422)
        self.service.session_page.assert_not_called()


class PaginationStorage(unittest.IsolatedAsyncioTestCase):
    async def test_offset_total_and_user_scope(self):
        user = UserResponse(id=str(ObjectId()), name='Test', email='test@example.com')
        service = HistoryService(AsyncMock(), AsyncMock())
        service.repository = AsyncMock()
        service.repository.count_sessions.return_value = 127
        service.repository.list_sessions.return_value = []
        result = await service.session_page(user, 4, 20)
        service.repository.count_sessions.assert_awaited_once_with(ObjectId(user.id))
        service.repository.list_sessions.assert_awaited_once_with(ObjectId(user.id), 20, 60)
        self.assertEqual(result.total, 127)
        self.assertEqual(result.page, 4)
        self.assertEqual(result.page_size, 20)

    async def test_database_pagination_has_deterministic_tie_breaker(self):
        cursor = MagicMock()
        cursor.sort.return_value = cursor
        cursor.skip.return_value = cursor
        cursor.limit.return_value = cursor
        cursor.to_list = AsyncMock(return_value=[])
        sessions = MagicMock()
        sessions.find.return_value = cursor
        repo = HistoryRepository(sessions, AsyncMock())
        user_id = ObjectId()
        self.assertEqual(await repo.list_sessions(user_id, 50, 100), [])
        sessions.find.assert_called_once_with({'user_id': user_id})
        cursor.sort.assert_called_once_with([('started_at', -1), ('_id', -1)])
        cursor.skip.assert_called_once_with(100)
        cursor.limit.assert_called_once_with(50)


if __name__ == '__main__':
    unittest.main()
