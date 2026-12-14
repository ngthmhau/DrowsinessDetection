from concurrent.futures import ThreadPoolExecutor
import json
import logging
from collections import OrderedDict
from math import atan2, cos, isfinite, radians, sin, sqrt
from threading import Lock, BoundedSemaphore
from time import monotonic
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from ...config import GEOAPIFY_API_KEY

logger = logging.getLogger(__name__)
RADIUS_METERS = 3000
_cache = OrderedDict()
_cache_lock = Lock()
_slots = BoundedSemaphore(2)


class PlacesUnavailable(Exception):
    pass


def distance_meters(lat, lon, other_lat, other_lon):
    delta_lat = radians(other_lat - lat)
    delta_lon = radians(other_lon - lon)
    a = sin(delta_lat / 2) ** 2 + cos(radians(lat)) * cos(radians(other_lat)) * sin(delta_lon / 2) ** 2
    a = min(1, max(0, a))
    return round(6371000 * 2 * atan2(sqrt(a), sqrt(1 - a)))


def search_places(lat, lon):
    if not GEOAPIFY_API_KEY:
        raise PlacesUnavailable(
            "Chưa cấu hình Geoapify. Thêm GEOAPIFY_API_KEY vào backend/.env rồi khởi động lại Backend."
        )
    key = (round(lat, 4), round(lon, 4))
    with _cache_lock:
        cached = _cache.get(key)
    if cached and monotonic() - cached[0] < 120:
        elements = cached[1]
    else:
        if not _slots.acquire(blocking=False):
            raise PlacesUnavailable("Dịch vụ đang bận. Hãy thử lại sau một lát.")
        try:
            elements = _fetch_places(lat, lon)
        finally:
            _slots.release()
        with _cache_lock:
            _cache[key] = (monotonic(), elements)
            _cache.move_to_end(key)
            while len(_cache) > 32:
                _cache.popitem(last=False)

    places = []
    seen = set()
    for feature in elements:
        props = feature.get("properties", {}) if isinstance(feature, dict) else {}
        if not isinstance(props, dict):
            continue
        place_lat, place_lon = props.get("lat"), props.get("lon")
        if (
            not isinstance(place_lat, (int, float))
            or not isinstance(place_lon, (int, float))
            or not isfinite(place_lat)
            or not isfinite(place_lon)
            or not -90 <= place_lat <= 90
            or not -180 <= place_lon <= 180
        ):
            continue
        distance = distance_meters(lat, lon, place_lat, place_lon)
        if distance > RADIUS_METERS:
            continue
        categories = props.get("categories") or []
        if any(category.startswith("catering.cafe") for category in categories):
            category, fallback = "cafe", "Quán cà phê"
        elif any(category == "parking" or category.startswith("parking.") for category in categories):
            # A bicycle-only rack is not a rest parking suggestion for drivers.
            if "parking.bicycles" in categories and not any(
                category.startswith(("parking.cars", "parking.motorcycle", "parking.surface", "parking.multistorey", "parking.underground", "parking.rooftop"))
                for category in categories
            ):
                continue
            category, fallback = "parking", "Bãi đỗ xe"
        elif any(category.startswith("accommodation.") for category in categories):
            category, fallback = "lodging", "Nơi lưu trú"
        else:
            continue
        name = props.get("name") or fallback
        duplicate = (name.casefold(), round(place_lat, 4), round(place_lon, 4))
        if duplicate in seen:
            continue
        seen.add(duplicate)
        places.append({
            "id": props.get("place_id") or f"{place_lat},{place_lon}",
            "name": name,
            "category": category,
            "latitude": place_lat,
            "longitude": place_lon,
            "distance_meters": distance,
            "address": props.get("formatted") or props.get("address_line2") or None,
        })
    # Reserve up to two results per available type before filling spare slots.
    # Dense hotel clusters must not hide every cafe or parking result.
    nearest = sorted(places, key=lambda place: place["distance_meters"])
    selected = []
    for category in ("cafe", "parking", "lodging"):
        selected.extend([place for place in nearest if place["category"] == category][:2])
    selected_ids = {place["id"] for place in selected}
    for place in nearest:
        if len(selected) >= 6:
            break
        if place["id"] not in selected_ids:
            selected.append(place)
            selected_ids.add(place["id"])
    return {
        "places": sorted(selected, key=lambda place: place["distance_meters"]),
        "radius_meters": RADIUS_METERS,
        "source": "Geoapify / OpenStreetMap",
    }


def _fetch_places(lat, lon):
    categories = (
        "catering.cafe",
        "parking",
        "accommodation.hotel,accommodation.motel,accommodation.guest_house,accommodation.hostel",
    )
    # Separate proximity searches give each type a chance to appear. Run them
    # together so one search stays within the existing request timeout.
    with ThreadPoolExecutor(max_workers=3) as executor:
        groups = list(executor.map(lambda category: _fetch_category_places(lat, lon, category), categories))
    return [feature for group in groups for feature in group]


def _fetch_category_places(lat, lon, categories):
    params = urlencode({
        "categories": categories,
        "filter": f"circle:{lon:.6f},{lat:.6f},{RADIUS_METERS}",
        "bias": f"proximity:{lon:.6f},{lat:.6f}",
        "limit": 12,
        "lang": "vi",
        "apiKey": GEOAPIFY_API_KEY,
    })
    request = Request(
        f"https://api.geoapify.com/v2/places?{params}",
        headers={"User-Agent": "SleepAlert/1.0", "Accept": "application/json"},
    )
    try:
        with urlopen(request, timeout=15) as response:
            raw = response.read(2_000_001)
        if len(raw) > 2_000_000:
            raise ValueError("Response too large")
        data = json.loads(raw)
        if not isinstance(data, dict) or not isinstance(data.get("features"), list):
            raise ValueError("Invalid Geoapify response")
        return data["features"]
    except HTTPError as error:
        # URLs include the key and coordinates. Log status only.
        logger.warning("Geoapify nearby search failed (HTTP %s)", error.code)
        if error.code in (401, 403):
            message = "Geoapify từ chối API key. Kiểm tra key và giới hạn truy cập trong tài khoản Geoapify."
        elif error.code == 429:
            message = "Geoapify đã chạm giới hạn lượt gọi. Hãy thử lại sau hoặc mở Google Maps."
        else:
            message = "Geoapify đang gặp lỗi. Hãy thử lại sau hoặc mở Google Maps."
    except (URLError, TimeoutError, OSError, ValueError) as error:
        logger.warning("Geoapify nearby search failed (%s)", type(error).__name__)
        message = "Chưa kết nối được Geoapify. Hãy thử lại sau hoặc mở Google Maps."
    # Suppress exception chaining to avoid exposing the URL and API key.
    raise PlacesUnavailable(message) from None
