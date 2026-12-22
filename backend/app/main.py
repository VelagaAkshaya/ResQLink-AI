from fastapi import FastAPI, Depends, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select, func, or_
from sqlalchemy.orm import Session
from datetime import datetime, timezone, timedelta

from app.database.base import Base
from app.database.session import engine, get_db
from app.models.entities import *
from app.schemas import *
from app.core.security import hash_password, verify_password, create_access_token
from app.core.dependencies import get_current_user, require_roles
from app.services.matching import match_request

app = FastAPI(title="ResQLink AI", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup():
    Base.metadata.create_all(bind=engine)
    db = next(get_db())
    if db.query(User).count() == 0:
        users = [
            User(name="Demo Citizen", email="citizen@resqlink.demo", password_hash=hash_password("Demo@123"), role="Citizen", phone="+91 98765 10001"),
            User(name="Apollo Coordinator", email="hospital@resqlink.demo", password_hash=hash_password("Demo@123"), role="Hospital Administrator", phone="+91 98765 10002"),
            User(name="Platform Administrator", email="admin@resqlink.demo", password_hash=hash_password("Demo@123"), role="Super Administrator", phone="+91 98765 10003"),
        ]
        db.add_all(users)
        db.flush()
        providers = [
            Provider(name="Apollo Emergency Centre", provider_type="Hospital", reliability_score=92, verified=True),
            Provider(name="Hyderabad Critical Care", provider_type="Ambulance", reliability_score=88, verified=True),
            Provider(name="Red Cross Blood Centre", provider_type="Blood Bank", reliability_score=95, verified=True),
        ]
        db.add_all(providers)
        db.flush()
        now = datetime.now(timezone.utc)
        db.add_all([
            Resource(provider_id=providers[0].id, name="Apollo Emergency Centre", category="Hospital", description="Demo 24-hour emergency care", address="Banjara Hills, Hyderabad", latitude=17.4170, longitude=78.4482, status="Confirmed", available_capacity=8, contact_phone="+91 40 1234 5678", last_verified_at=now-timedelta(minutes=18), demo=True),
            Resource(provider_id=providers[1].id, name="Rescue One Ambulance", category="Ambulance", description="Demo ALS ambulance", address="Madhapur, Hyderabad", latitude=17.4483, longitude=78.3915, status="Confirmed", available_capacity=3, contact_phone="+91 40 9876 5432", last_verified_at=now-timedelta(minutes=35), demo=True),
            Resource(provider_id=providers[2].id, name="Red Cross Blood Centre", category="Blood Bank", description="Demo voluntary blood services", address="Secunderabad, Hyderabad", latitude=17.4399, longitude=78.4983, status="Confirmed", available_capacity=42, contact_phone="+91 40 2468 1357", last_verified_at=now-timedelta(hours=2), demo=True),
            Resource(name="City Fire & Rescue", category="Fire Station", description="Demo fire and rescue unit", address="Begumpet, Hyderabad", latitude=17.4435, longitude=78.4732, status="Confirmed", available_capacity=4, last_verified_at=now-timedelta(hours=1), demo=True),
            Resource(name="Nizam Community Shelter", category="Shelter", description="Demo relief shelter", address="Nampally, Hyderabad", latitude=17.4065, longitude=78.4698, status="Confirmed", available_capacity=60, last_verified_at=now-timedelta(hours=3), demo=True),
        ])
        db.add_all([
            Ambulance(vehicle_number="TS09EM001", vehicle_type="Advanced Life Support", status="Available", latitude=17.4483, longitude=78.3915),
            Ambulance(vehicle_number="TS09EM002", vehicle_type="Basic Life Support", status="On Trip", latitude=17.4126, longitude=78.4488),
            BloodInventory(blood_group="O+", units=24, status="Available"),
            BloodInventory(blood_group="A+", units=16, status="Available"),
            BloodInventory(blood_group="B-", units=5, status="Limited"),
            Shelter(name="Nizam Community Shelter", location="Nampally, Hyderabad", capacity=60, occupied=18, status="Active"),
            ReliefSupply(item="Drinking water", quantity=240, unit="litres", location="Relief Warehouse A"),
            DisasterIncident(title="Monsoon waterlogging advisory", category="Flood", location="South Hyderabad", severity="Moderate", status="Monitoring", description="Demonstration incident for coordination workflows."),
        ])
        db.add(Notification(user_id=users[0].id, title="Welcome to ResQLink AI", message="Your demo citizen workspace is ready.", type="Info"))
        db.commit()

    demo_blood_admin = db.scalar(select(User).where(User.email == "bloodbank@resqlink.demo"))
    if not demo_blood_admin:
        db.add(User(
            name="Demo Blood Bank",
            email="bloodbank@resqlink.demo",
            password_hash=hash_password("Demo@123"),
            role="Blood Bank Administrator",
            phone="+91 98765 10004",
        ))
        db.commit()

    blood_groups = {
        "O+": (24, "Available"), "O-": (8, "Limited"),
        "A+": (16, "Available"), "A-": (6, "Limited"),
        "B+": (13, "Available"), "B-": (5, "Limited"),
        "AB+": (7, "Limited"), "AB-": (3, "Limited"),
    }
    known_groups = {row.blood_group for row in db.query(BloodInventory).all()}
    for group, (units, status) in blood_groups.items():
        if group not in known_groups:
            db.add(BloodInventory(blood_group=group, units=units, status=status))
    db.commit()

    now = datetime.now(timezone.utc)
    existing_resources = {row.name for row in db.query(Resource.name).all()}
    additional_resources = [
        ("CityCare General Hospital", "Hospital", "Demonstration emergency hospital", "Kukatpally, Hyderabad", 17.4933, 78.3996, 12),
        ("Madhapur First Response Ambulance", "Ambulance", "Demonstration basic life support unit", "Madhapur, Hyderabad", 17.4488, 78.3902, 2),
        ("Community Health Clinic", "Clinic", "Demonstration walk-in clinic", "Ameerpet, Hyderabad", 17.4375, 78.4483, 6),
        ("Hyderabad Trauma Centre", "Trauma Centre", "Demonstration trauma response centre", "Somajiguda, Hyderabad", 17.4239, 78.4621, 5),
        ("NDRF Urban Rescue Unit", "Rescue Team", "Demonstration urban search and rescue team", "Begumpet, Hyderabad", 17.4450, 78.4680, 3),
        ("Sahaaya Relief Network", "NGO", "Demonstration relief and volunteer coordination", "Himayatnagar, Hyderabad", 17.4050, 78.4850, 20),
    ]
    for name, category, description, address, latitude, longitude, capacity in additional_resources:
        if name not in existing_resources:
            db.add(Resource(
                name=name, category=category, description=description, address=address,
                latitude=latitude, longitude=longitude, status="Confirmed",
                available_capacity=capacity, last_verified_at=now, demo=True,
            ))
    existing_vehicles = {row.vehicle_number for row in db.query(Ambulance.vehicle_number).all()}
    if "TS09EM003" not in existing_vehicles:
        db.add(Ambulance(vehicle_number="TS09EM003", vehicle_type="Advanced Life Support", status="Available", latitude=17.4239, longitude=78.4621))
    if "TS09EM004" not in existing_vehicles:
        db.add(Ambulance(vehicle_number="TS09EM004", vehicle_type="Basic Life Support", status="Available", latitude=17.4933, longitude=78.3996))

    additional_incidents = [
        ("DEMO: South Hyderabad flood response", "Flood", "South Hyderabad", "High", "Monitoring", "Demonstration flood coordination incident."),
        ("DEMO: Central district heat advisory", "Heat", "Central Hyderabad", "Moderate", "Active", "Demonstration heat response coordination incident."),
        ("DEMO: West zone road access disruption", "Infrastructure", "West Hyderabad", "Low", "Coordinating", "Demonstration road access and relief coordination incident."),
    ]
    existing_incidents = {row.title for row in db.query(DisasterIncident.title).all()}
    for title, category, location, severity, status, description in additional_incidents:
        if title not in existing_incidents:
            db.add(DisasterIncident(title=title, category=category, location=location, severity=severity, status=status, description=description))

    additional_shelters = [
        ("DEMO: Jubilee Community Shelter", "Jubilee Hills, Hyderabad", 90, 34),
        ("DEMO: Secunderabad Relief Hall", "Secunderabad, Hyderabad", 120, 71),
    ]
    existing_shelters = {row.name for row in db.query(Shelter.name).all()}
    for name, location, capacity, occupied in additional_shelters:
        if name not in existing_shelters:
            db.add(Shelter(name=name, location=location, capacity=capacity, occupied=occupied, status="Active"))

    additional_supplies = [
        ("Food kits", 180, "kits", "Relief Warehouse A"),
        ("First aid kits", 45, "kits", "Relief Warehouse B"),
        ("Blankets", 95, "pieces", "Relief Warehouse A"),
    ]
    existing_supplies = {(row.item, row.location) for row in db.query(ReliefSupply.item, ReliefSupply.location).all()}
    for item, quantity, unit, location in additional_supplies:
        if (item, location) not in existing_supplies:
            db.add(ReliefSupply(item=item, quantity=quantity, unit=unit, location=location, status="Available"))

    if db.query(Volunteer).count() == 0:
        db.add_all([
            Volunteer(skills="First aid, triage support", location="Banjara Hills", availability="Available"),
            Volunteer(skills="Logistics, driving", location="Madhapur", availability="On Assignment"),
            Volunteer(skills="Translation, community outreach", location="Secunderabad", availability="Available"),
        ])

    notification_seeds = [
        ("DEMO • Regional weather watch", "Demonstration update: monitor local weather advisories and coordinate verified shelter capacity.", "Warning"),
        ("DEMO • Resource verification reminder", "Demonstration update: review provider availability timestamps before coordination.", "Info"),
        ("DEMO • Relief inventory update", "Demonstration update: relief supply quantities are sample data and need provider confirmation.", "Update"),
    ]
    db.flush()
    for account in db.query(User).all():
        existing_titles = {
            row.title for row in db.query(Notification.title).filter(Notification.user_id == account.id).all()
        }
        for title, message, kind in notification_seeds:
            if title not in existing_titles:
                db.add(Notification(user_id=account.id, title=title, message=message, type=kind))
    db.commit()

    demo_citizen = db.scalar(select(User).where(User.email == "citizen@resqlink.demo"))
    if demo_citizen:
        existing_demo_requests = db.query(EmergencyRequest).filter(
            EmergencyRequest.citizen_id == demo_citizen.id,
            EmergencyRequest.description.startswith("DEMO:"),
        ).count()
        if existing_demo_requests == 0:
            examples = [
                EmergencyRequest(
                    citizen_id=demo_citizen.id, category="Ambulance",
                    description="DEMO: Emergency transport request for matching workflow.",
                    location="Madhapur, Hyderabad", latitude=17.4483, longitude=78.3915,
                    people_affected=1, required_resources="Ambulance", contact="Demo contact",
                    priority="High", status="New",
                ),
                EmergencyRequest(
                    citizen_id=demo_citizen.id, category="Blood",
                    description="DEMO: Blood bank search request for matching workflow.",
                    location="Secunderabad, Hyderabad", latitude=17.4399, longitude=78.4983,
                    people_affected=1, required_resources="Blood Bank", contact="Demo contact",
                    priority="Medium", status="New",
                ),
                EmergencyRequest(
                    citizen_id=demo_citizen.id, category="Fire",
                    description="DEMO: Fire and rescue resource request for matching workflow.",
                    location="Begumpet, Hyderabad", latitude=17.4435, longitude=78.4732,
                    people_affected=2, required_resources="Fire rescue", contact="Demo contact",
                    priority="High", status="New",
                ),
            ]
            db.add_all(examples)
            db.commit()
            for example in examples:
                db.refresh(example)
                db.add(CoordinationRecord(
                    request_id=example.id,
                    action="Demo Request Seeded",
                    reason="Clearly labelled sample request for demonstrating matching selection.",
                    user_id=demo_citizen.id,
                ))
                match_request(db, example)
            db.commit()
    db.close()


# Initialize immediately as well as through lifespan startup for test clients and local runs.
startup()


@app.get("/api/health")
def health():
    return {"status": "healthy", "mode": "demo"}


@app.post("/api/auth/register")
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    if db.scalar(select(User).where(User.email == str(payload.email))):
        raise HTTPException(409, "An account already exists with this email")
    allowed = {"Citizen", "Hospital Administrator", "Ambulance Provider", "Blood Bank Administrator", "Emergency Coordinator", "NGO/Volunteer"}
    role = payload.role if payload.role in allowed else "Citizen"
    user = User(name=payload.name, email=str(payload.email), password_hash=hash_password(payload.password), role=role, phone=payload.phone)
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"id": user.id, "name": user.name, "email": user.email, "role": user.role}


@app.post("/api/auth/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == str(payload.email)))
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(401, "Invalid email or password")
    return TokenResponse(access_token=create_access_token(str(user.id), user.role), role=user.role, name=user.name, user_id=user.id)


@app.get("/api/auth/me")
def me(user: User = Depends(get_current_user)):
    return {"id": user.id, "name": user.name, "email": user.email, "role": user.role, "phone": user.phone}


@app.patch("/api/auth/me")
def update_profile(payload: dict, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    name = str(payload.get("name", "")).strip()
    phone = payload.get("phone")
    if name:
        if len(name) < 2:
            raise HTTPException(422, "Name must contain at least 2 characters")
        user.name = name
    if phone is not None:
        user.phone = str(phone).strip() or None
    db.commit()
    db.refresh(user)
    db.add(AuditLog(actor_id=user.id, action="Updated profile", target=str(user.id), details="Name and contact preferences updated"))
    db.commit()
    return {"id": user.id, "name": user.name, "email": user.email, "role": user.role, "phone": user.phone}


@app.post("/api/auth/forgot-password")
def forgot_password(payload: dict, db: Session = Depends(get_db)):
    email = str(payload.get("email", "")).strip().lower()
    user = db.scalar(select(User).where(User.email == email))
    if user:
        db.add(Notification(user_id=user.id, title="Password recovery requested", message="A password recovery request was recorded. Ask the administrator to reset the account.", type="Security"))
        db.commit()
    return {"status": "If the account exists, password recovery instructions will be recorded"}


@app.get("/api/dashboard")
def dashboard(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return {
        "active_requests": db.scalar(select(func.count()).select_from(EmergencyRequest).where(EmergencyRequest.status.in_(["New", "Matching", "Coordinating"]))) or 0,
        "total_resources": db.scalar(select(func.count()).select_from(Resource)) or 0,
        "confirmed_resources": db.scalar(select(func.count()).select_from(Resource).where(Resource.status == "Confirmed")) or 0,
        "pending_verifications": db.scalar(select(func.count()).select_from(Resource).where(Resource.status.in_(["Pending", "Unverified", "Stale"]))) or 0,
    }


@app.post("/api/requests")
def create_request(payload: EmergencyCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    request = EmergencyRequest(citizen_id=user.id, **payload.model_dump())
    db.add(request)
    db.commit()
    db.refresh(request)
    match_request(db, request)
    db.add(Notification(user_id=user.id, title="Emergency request submitted", message=f"Request #{request.id} is in matching.", type="Emergency"))
    db.add(CoordinationRecord(request_id=request.id, action="Request Submitted", reason="Emergency request created by citizen", user_id=user.id))
    db.commit()
    return {"id": request.id, "status": request.status}


@app.get("/api/requests")
def list_requests(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    query = db.query(EmergencyRequest)
    if user.role == "Citizen":
        query = query.where(or_(
            EmergencyRequest.citizen_id == user.id,
            EmergencyRequest.description.startswith("DEMO:"),
        ))
    rows = query.order_by(EmergencyRequest.created_at.desc()).all()
    return [
        {"id": r.id, "category": r.category, "description": r.description, "location": r.location,
         "peopleAffected": r.people_affected, "requiredResources": r.required_resources, "priority": r.priority,
         "status": r.status, "createdAt": r.created_at.isoformat(), "demo": r.description.startswith("DEMO:")}
        for r in rows
    ]


@app.patch("/api/requests/{request_id}/status")
def update_request_status(request_id: int, status: str = Query(...), db: Session = Depends(get_db), user: User = Depends(require_roles("Emergency Coordinator", "Super Administrator"))):
    request = db.get(EmergencyRequest, request_id)
    if not request:
        raise HTTPException(404, "Request not found")
    request.status = status
    db.add(CoordinationRecord(request_id=request_id, action="Status Updated", reason=f"Changed to {status}", user_id=user.id))
    db.commit()
    return {"id": request_id, "status": status}


@app.get("/api/resources")
def resources(category: str | None = None, status: str | None = None, search: str | None = None, db: Session = Depends(get_db)):
    query = db.query(Resource)
    if category and category != "All":
        query = query.where(Resource.category == category)
    if status and status != "All":
        query = query.where(Resource.status == status)
    if search:
        term = f"%{search}%"
        query = query.where(
            Resource.name.ilike(term)
            | Resource.address.ilike(term)
            | Resource.category.ilike(term)
            | Resource.description.ilike(term)
        )
    rows = query.all()
    return [
        {"id": r.id, "name": r.name, "category": r.category, "description": r.description,
         "address": r.address, "latitude": r.latitude, "longitude": r.longitude, "status": r.status,
         "capacity": r.available_capacity, "phone": r.contact_phone,
         "lastVerified": r.last_verified_at.isoformat() if r.last_verified_at else None, "demo": r.demo}
        for r in rows
    ]


@app.post("/api/resources")
def create_resource(payload: ResourceCreate, db: Session = Depends(get_db), user: User = Depends(require_roles("Super Administrator", "Hospital Administrator", "Ambulance Provider", "Blood Bank Administrator"))):
    resource = Resource(**payload.model_dump())
    db.add(resource)
    db.commit()
    db.refresh(resource)
    return {"id": resource.id}


@app.patch("/api/resources/{resource_id}/availability")
def update_availability(resource_id: int, payload: AvailabilityUpdate, db: Session = Depends(get_db), user: User = Depends(require_roles("Super Administrator", "Hospital Administrator", "Ambulance Provider", "Blood Bank Administrator"))):
    resource = db.get(Resource, resource_id)
    if not resource:
        raise HTTPException(404, "Resource not found")
    resource.status = payload.status
    resource.available_capacity = payload.capacity
    resource.last_verified_at = datetime.now(timezone.utc)
    db.add(AvailabilityLog(resource_id=resource_id, status=payload.status, capacity=payload.capacity, note=payload.note, updated_by=user.id))
    db.commit()
    return {"id": resource_id, "status": payload.status, "capacity": payload.capacity}


@app.get("/api/requests/{request_id}/matches")
def request_matches(request_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    request = db.get(EmergencyRequest, request_id)
    if not request:
        raise HTTPException(404, "Request not found")
    if user.role == "Citizen" and request.citizen_id != user.id and not request.description.startswith("DEMO:"):
        raise HTTPException(403, "You cannot view matches for this request")
    matches = db.query(MatchingResult).where(MatchingResult.request_id == request_id).order_by(MatchingResult.eligible.desc(), MatchingResult.score.desc()).all()
    output = []
    for match in matches:
        resource = db.get(Resource, match.resource_id)
        output.append({
            "resourceId": resource.id,
            "name": resource.name,
            "category": resource.category,
            "score": match.score,
            "distanceKm": match.distance_km,
            "travelMinutes": match.travel_minutes,
            "eligible": match.eligible,
            "explanation": match.explanation,
            "availability": resource.status,
            "demo": resource.demo,
        })
    return output


@app.post("/api/requests/{request_id}/recalculate")
def recalculate(request_id: int, db: Session = Depends(get_db), user: User = Depends(require_roles("Emergency Coordinator", "Super Administrator"))):
    request = db.get(EmergencyRequest, request_id)
    if not request:
        raise HTTPException(404, "Request not found")
    db.query(MatchingResult).where(MatchingResult.request_id == request_id).delete()
    db.commit()
    matches = match_request(db, request)
    db.add(CoordinationRecord(request_id=request_id, action="Matching Recalculated", reason="Coordinator requested fallback alternatives", user_id=user.id))
    db.commit()
    return {"count": len(matches)}


@app.post("/api/requests/{request_id}/fallback")
def fallback(request_id: int, reason: str = Query(...), resource_id: int = Query(...), db: Session = Depends(get_db), user: User = Depends(require_roles("Emergency Coordinator", "Super Administrator"))):
    request = db.get(EmergencyRequest, request_id)
    if not request:
        raise HTTPException(404, "Request not found")
    resource = db.get(Resource, resource_id)
    if not resource:
        raise HTTPException(404, "Resource not found")
    request.status = "Coordinating"
    request.assigned_resource_id = resource_id
    db.add(CoordinationRecord(request_id=request_id, action="Fallback Alternative Selected", reason=reason, user_id=user.id))
    db.add(Notification(user_id=request.citizen_id, title="Alternative resource selected", message=f"Coordinator selected {resource.name} for follow-up.", type="Update"))
    db.commit()
    return {"status": request.status, "resource": resource.name}


@app.get("/api/requests/{request_id}/history")
def request_history(request_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    request = db.get(EmergencyRequest, request_id)
    if not request:
        raise HTTPException(404, "Request not found")
    if user.role == "Citizen" and request.citizen_id != user.id:
        raise HTTPException(403, "You cannot view this request")
    records = db.query(CoordinationRecord).where(CoordinationRecord.request_id == request_id).order_by(CoordinationRecord.created_at.desc()).all()
    return [{"id": r.id, "action": r.action, "reason": r.reason, "createdAt": r.created_at.isoformat()} for r in records]


@app.get("/api/notifications")
def notifications(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    rows = db.query(Notification).filter((Notification.user_id == user.id) | (Notification.user_id.is_(None))).order_by(Notification.created_at.desc()).all()
    return [{"id": n.id, "title": n.title, "message": n.message, "type": n.type, "read": n.read, "createdAt": n.created_at.isoformat()} for n in rows]


@app.patch("/api/notifications/{notification_id}/read")
def read_notification(notification_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    notification = db.get(Notification, notification_id)
    if not notification or (notification.user_id not in (None, user.id)):
        raise HTTPException(404, "Notification not found")
    notification.read = True
    db.commit()
    return {"id": notification_id, "read": True}


@app.get("/api/ambulances")
def ambulances(db: Session = Depends(get_db)):
    return [{"id": a.id, "vehicleNumber": a.vehicle_number, "vehicleType": a.vehicle_type, "status": a.status, "latitude": a.latitude, "longitude": a.longitude} for a in db.query(Ambulance).all()]


@app.patch("/api/ambulances/{ambulance_id}")
def update_ambulance(ambulance_id: int, status: str = Query(...), db: Session = Depends(get_db), user: User = Depends(require_roles("Ambulance Provider", "Super Administrator"))):
    ambulance = db.get(Ambulance, ambulance_id)
    if not ambulance:
        raise HTTPException(404, "Ambulance not found")
    ambulance.status = status
    ambulance.updated_at = datetime.now(timezone.utc)
    db.commit()
    return {"id": ambulance_id, "status": status}


@app.get("/api/blood")
def blood(db: Session = Depends(get_db)):
    return [{"id": b.id, "bloodGroup": b.blood_group, "units": b.units, "status": b.status, "lastUpdated": b.last_updated_at.isoformat()} for b in db.query(BloodInventory).all()]


@app.patch("/api/blood/{inventory_id}")
def update_blood(inventory_id: int, units: int = Query(..., ge=0), db: Session = Depends(get_db), user: User = Depends(require_roles("Blood Bank Administrator", "Super Administrator"))):
    inventory = db.get(BloodInventory, inventory_id)
    if not inventory:
        raise HTTPException(404, "Inventory not found")
    inventory.units = units
    inventory.status = "Available" if units >= 10 else ("Limited" if units > 0 else "Unavailable")
    inventory.last_updated_at = datetime.now(timezone.utc)
    db.commit()
    return {"id": inventory_id, "units": units, "status": inventory.status}


@app.get("/api/disasters")
def disasters(db: Session = Depends(get_db)):
    incidents = [{"id": i.id, "title": i.title, "category": i.category, "location": i.location, "severity": i.severity, "status": i.status, "description": i.description} for i in db.query(DisasterIncident).all()]
    shelters = [{"id": s.id, "name": s.name, "location": s.location, "capacity": s.capacity, "occupied": s.occupied, "status": s.status} for s in db.query(Shelter).all()]
    supplies = [{"id": s.id, "item": s.item, "quantity": s.quantity, "unit": s.unit, "location": s.location, "status": s.status} for s in db.query(ReliefSupply).all()]
    volunteers = [{"id": v.id, "skills": v.skills, "location": v.location, "availability": v.availability} for v in db.query(Volunteer).all()]
    return {"incidents": incidents, "shelters": shelters, "supplies": supplies, "volunteers": volunteers}


@app.get("/api/analytics")
def analytics(days: int = Query(7, ge=1, le=365), db: Session = Depends(get_db)):
    since = datetime.now(timezone.utc) - timedelta(days=days - 1)
    all_requests = db.query(EmergencyRequest).all()
    requests = []
    for request in all_requests:
        created_at = request.created_at
        if created_at.tzinfo is None:
            created_at = created_at.replace(tzinfo=timezone.utc)
        if created_at >= since:
            requests.append(request)

    category_counts = {}
    area_counts = {}
    resource_counts = {}
    daily_counts = {}
    has_demo_data = False
    for request in requests:
        category_counts[request.category] = category_counts.get(request.category, 0) + 1
        area_counts[request.location] = area_counts.get(request.location, 0) + 1
        for resource_name in request.required_resources.split(","):
            normalized_resource = resource_name.strip()
            if normalized_resource:
                resource_counts[normalized_resource] = resource_counts.get(normalized_resource, 0) + 1
        created_at = request.created_at
        if created_at.tzinfo is None:
            created_at = created_at.replace(tzinfo=timezone.utc)
        date_key = created_at.date().isoformat()
        daily_counts[date_key] = daily_counts.get(date_key, 0) + 1
        has_demo_data = has_demo_data or request.description.startswith("DEMO:")

    trend = []
    for offset in range(days):
        date = (since + timedelta(days=offset)).date()
        date_key = date.isoformat()
        trend.append({
            "date": date_key,
            "day": date.strftime("%b %d"),
            "requests": daily_counts.get(date_key, 0),
        })

    return {
        "categories": [{"name": name, "value": count} for name, count in sorted(category_counts.items())],
        "trend": trend,
        "areas": [{"name": name, "requests": count} for name, count in sorted(area_counts.items(), key=lambda item: (-item[1], item[0]))[:10]],
        "resourceDemand": [{"name": name, "requests": count} for name, count in sorted(resource_counts.items(), key=lambda item: (-item[1], item[0]))[:10]],
        "totalRequests": len(requests),
        "demo": has_demo_data,
        "days": days,
    }


@app.get("/api/admin/users")
def admin_users(db: Session = Depends(get_db), user: User = Depends(require_roles("Super Administrator"))):
    return [{"id": u.id, "name": u.name, "email": u.email, "role": u.role, "active": u.active} for u in db.query(User).all()]


@app.patch("/api/admin/users/{user_id}")
def update_user_role(user_id: int, role: str = Query(...), active: bool = Query(...), db: Session = Depends(get_db), user: User = Depends(require_roles("Super Administrator"))):
    target = db.get(User, user_id)
    if not target:
        raise HTTPException(404, "User not found")
    target.role = role
    target.active = active
    db.add(AuditLog(actor_id=user.id, action="Updated user", target=str(target.id), details=f"role={role}, active={active}"))
    db.commit()
    return {"id": target.id, "role": target.role, "active": target.active}


@app.get("/api/admin/audit")
def audit(db: Session = Depends(get_db), user: User = Depends(require_roles("Super Administrator"))):
    return [{"id": a.id, "action": a.action, "target": a.target, "details": a.details, "createdAt": a.created_at.isoformat()} for a in db.query(AuditLog).order_by(AuditLog.created_at.desc()).all()]
