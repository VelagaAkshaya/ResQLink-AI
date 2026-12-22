import math
from datetime import datetime, timezone, timedelta
from sqlalchemy.orm import Session
from app.models.entities import Resource, MatchingResult, EmergencyRequest, Provider


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    radius = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    delta_lat = math.radians(lat2 - lat1)
    delta_lon = math.radians(lon2 - lon1)
    a = math.sin(delta_lat / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(delta_lon / 2) ** 2
    return radius * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def match_request(db: Session, request: EmergencyRequest):
    required = (request.required_resources or "").lower()
    category_aliases = {
        "ambulance": ["Ambulance", "Hospital", "Trauma Centre"],
        "medical": ["Hospital", "Clinic", "Trauma Centre"],
        "blood": ["Blood Bank"],
        "fire": ["Fire Station", "Rescue Team"],
        "rescue": ["Rescue Team"],
        "shelter": ["Shelter", "NGO"],
    }
    allowed = set(category_aliases.get(request.category.lower(), [request.category]))
    for key, aliases in category_aliases.items():
        if key in required:
            allowed.update(aliases)

    base_lat = request.latitude or 17.3850
    base_lon = request.longitude or 78.4867
    candidates = db.query(Resource).all()
    results = []
    for resource in candidates:
        distance = haversine_km(base_lat, base_lon, resource.latitude, resource.longitude)
        verified_at = resource.last_verified_at
        if verified_at and verified_at.tzinfo is None:
            verified_at = verified_at.replace(tzinfo=timezone.utc)
        fresh = bool(verified_at and datetime.now(timezone.utc) - verified_at < timedelta(hours=24))
        category_match = resource.category in allowed
        availability_confirmed = resource.status == "Confirmed" and resource.available_capacity > 0
        eligible = category_match and availability_confirmed and fresh
        reasons = []
        if not category_match:
            reasons.append("Category mismatch")
        if resource.status != "Confirmed":
            reasons.append(f"Availability is {resource.status}, not confirmed live")
        if resource.available_capacity <= 0:
            reasons.append("No available capacity")
        if not fresh:
            reasons.append("Verification is stale or missing")

        provider = db.get(Provider, resource.provider_id) if resource.provider_id else None
        reliability = provider.reliability_score if provider else 60.0
        distance_score = max(0, 100 - distance * 2)
        score = round(
            (30 if category_match else 0)
            + (25 if availability_confirmed else 0)
            + (20 if fresh else 0)
            + (reliability * 0.15)
            + (distance_score * 0.10),
            1,
        )
        explanation = "Eligible match based on category, confirmed availability, freshness and location." if eligible else "; ".join(reasons)
        match = MatchingResult(
            request_id=request.id,
            resource_id=resource.id,
            score=min(score, 100),
            distance_km=round(distance, 2),
            travel_minutes=round(distance / 28 * 60, 1),
            explanation=explanation,
            eligible=eligible,
        )
        db.add(match)
        results.append(match)
    db.commit()
    results.sort(key=lambda item: (not item.eligible, -item.score))
    return results
