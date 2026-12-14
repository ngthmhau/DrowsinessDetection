import json
import unittest
from unittest.mock import MagicMock, patch
from urllib.parse import parse_qs, urlsplit

from app.features.places import service
from app.features.places.routes import NearbyResponse


def feature(name, category, offset, place_id=None):
    return {"properties": {"name": name, "categories": [category], "lat": 10.0,
                           "lon": 106.0 + offset, "place_id": place_id or name}}


class NearbyCategories(unittest.TestCase):
    def setUp(self):
        service._cache.clear()
        self.key = patch.object(service, 'GEOAPIFY_API_KEY', 'test-key')
        self.key.start()
        self.addCleanup(self.key.stop)
        self.addCleanup(service._cache.clear)

    def search(self, rows):
        with patch.object(service, '_fetch_places', return_value=rows):
            return service.search_places(10, 106)

    def test_hotels_cannot_hide_cafes_and_parking(self):
        hotels = [feature(f'Hotel {i}', 'accommodation.hotel', .0001 * (i + 1)) for i in range(12)]
        rows = hotels + [feature('Cafe', 'catering.cafe', .002), feature('Car park', 'parking.cars.surface', .003)]
        result = self.search(rows)
        self.assertEqual(len(result['places']), 6)
        self.assertEqual({p['category'] for p in result['places']}, {'lodging', 'cafe', 'parking'})
        distances = [p['distance_meters'] for p in result['places']]
        self.assertEqual(distances, sorted(distances))
        self.assertEqual(result['radius_meters'], 3000)
        NearbyResponse(**result)

    def test_empty_categories_do_not_fabricate_places_and_duplicates_are_removed(self):
        cafe = feature('Only cafe', 'catering.cafe.coffee_shop', .001)
        result = self.search([cafe, cafe, feature('Outside', 'parking.cars', .1), feature('Bike rack', 'parking.bicycles', .0001)])
        self.assertEqual(len(result['places']), 1)
        self.assertEqual(result['places'][0]['category'], 'cafe')

    def test_two_of_each_type_when_available(self):
        rows = [feature(f'{category} {i}', category, .001 * (i + 1))
                for category in ['catering.cafe', 'parking.cars', 'accommodation.motel'] for i in range(4)]
        result = self.search(rows)
        for category in ('cafe', 'parking', 'lodging'):
            self.assertEqual(sum(p['category'] == category for p in result['places']), 2)

    def test_provider_searches_each_type_separately(self):
        queries = []
        def fake_open(request, timeout):
            query = parse_qs(urlsplit(request.full_url).query)
            queries.append(query)
            response = MagicMock()
            response.__enter__.return_value.read.return_value = json.dumps({"features": []}).encode()
            return response
        with patch.object(service, 'urlopen', side_effect=fake_open):
            self.assertEqual(service._fetch_places(10, 106), [])
        categories = [q['categories'][0] for q in queries]
        self.assertIn('catering.cafe', categories)
        self.assertIn('parking', categories)
        self.assertEqual(len(categories), 3)
        for query in queries:
            self.assertEqual(query['limit'], ['12'])
            self.assertIn('3000', query['filter'][0])


if __name__ == '__main__':
    unittest.main()
