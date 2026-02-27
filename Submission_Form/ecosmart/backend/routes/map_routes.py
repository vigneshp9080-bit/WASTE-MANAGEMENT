"""
map_routes.py — Antivity OpenStreetMap Integration
Finds nearby fertilizer shops, compost centers, recycling centers
using Nominatim (free, no API key) + geopy distance calculation.
Results are cached in memory (TTL 10 min) to respect Nominatim rate limits.
"""

import logging
import time
import math

import requests as http_requests
from flask import Blueprint, request, jsonify

map_bp = Blueprint("map", __name__, url_prefix="/api/map")

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
#  In-memory cache
# ---------------------------------------------------------------------------
_CACHE: dict = {}          # key: (lat, lon, query) → {data, expiry}
CACHE_TTL_SECONDS = 600    # 10 minutes

NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"
HEADERS = {"User-Agent": "Antivity-EcoPlatform/1.0 (contact@antivity.eco)"}


# ---------------------------------------------------------------------------
#  Helpers
# ---------------------------------------------------------------------------

def _haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Returns distance in km between two GPS coordinates."""
    R = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlam = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlam / 2) ** 2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def _fetch_nominatim(query: str, lat: float, lon: float, radius_km: float = 10) -> list:
    """Query Nominatim for places matching the search term near a location."""
    delta = radius_km / 111.0  # ~1° latitude ≈ 111 km
    params = {
        "q": query,
        "format": "json",
        "limit": 10,
        "viewbox": f"{lon - delta},{lat + delta},{lon + delta},{lat - delta}",
        "bounded": 1,
        "addressdetails": 1,
    }
    cache_key = (round(lat, 3), round(lon, 3), query)
    now = time.time()

    if cache_key in _CACHE and _CACHE[cache_key]["expiry"] > now:
        logger.debug("Cache HIT for %s", cache_key)
        return _CACHE[cache_key]["data"]

    try:
        resp = http_requests.get(NOMINATIM_URL, params=params, headers=HEADERS, timeout=10)
        resp.raise_for_status()
        raw = resp.json()
    except Exception as exc:
        logger.error("Nominatim request failed: %s", exc)
        raw = []

    results = []
    for place in raw:
        place_lat = float(place.get("lat", 0))
        place_lon = float(place.get("lon", 0))
        dist = _haversine_km(lat, lon, place_lat, place_lon)

        addr_obj = place.get("address", {})
        address_parts = [
            addr_obj.get("road"),
            addr_obj.get("suburb"),
            addr_obj.get("city") or addr_obj.get("town") or addr_obj.get("village"),
            addr_obj.get("state"),
            addr_obj.get("country"),
        ]
        address = ", ".join(p for p in address_parts if p)

        results.append({
            "name": place.get("display_name", "Unknown").split(",")[0],
            "full_name": place.get("display_name", "Unknown"),
            "address": address or place.get("display_name", "N/A"),
            "lat": place_lat,
            "lon": place_lon,
            "distance_km": round(dist, 2),
            "type": place.get("type", "place"),
            "osm_id": place.get("osm_id"),
        })

    results.sort(key=lambda x: x["distance_km"])
    _CACHE[cache_key] = {"data": results, "expiry": now + CACHE_TTL_SECONDS}
    return results


# ---------------------------------------------------------------------------
#  Route: GET /api/map/nearby
# ---------------------------------------------------------------------------

@map_bp.route("/nearby", methods=["GET"])
def nearby():
    """
    Query params:
      lat  – float (required)
      lon  – float (required)
      radius – float km (optional, default 10)
    """
    lat_str = request.args.get("lat")
    lon_str = request.args.get("lon")

    if not lat_str or not lon_str:
        return jsonify({"error": "lat and lon query parameters are required"}), 400

    try:
        lat = float(lat_str)
        lon = float(lon_str)
    except ValueError:
        return jsonify({"error": "lat and lon must be valid numbers"}), 400

    radius = float(request.args.get("radius", 10))
    radius = max(1.0, min(radius, 50.0))  # clamp 1–50 km

    # Search for multiple category types
    search_queries = [
        ("fertilizer_shop",    "fertilizer shop"),
        ("compost_center",     "compost center"),
        ("recycling_center",   "recycling center"),
        ("nursery",            "plant nursery garden"),
        ("organic_store",      "organic store"),
    ]

    all_places = []
    seen_ids = set()

    for category, query in search_queries:
        places = _fetch_nominatim(query, lat, lon, radius)
        for place in places:
            uid = place.get("osm_id") or place["full_name"]
            if uid not in seen_ids:
                seen_ids.add(uid)
                place["category"] = category
                all_places.append(place)

    all_places.sort(key=lambda x: x["distance_km"])

    return jsonify({
        "user_location": {"lat": lat, "lon": lon},
        "radius_km": radius,
        "total": len(all_places),
        "places": all_places,
    })
