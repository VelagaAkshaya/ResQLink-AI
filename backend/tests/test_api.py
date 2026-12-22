import os

from fastapi.testclient import TestClient
from uuid import uuid4


def _load_test_app():
    os.environ["DATABASE_URL"] = "sqlite:///:memory:"
    from app.main import app
    return app


client = TestClient(_load_test_app())


def test_health():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_login():
    response = client.post("/api/auth/login", json={"email": "citizen@resqlink.demo", "password": "Demo@123"})
    assert response.status_code == 200
    assert response.json()["role"] == "Citizen"


def test_resources_search():
    response = client.get("/api/resources", params={"category": "Hospital", "search": "Apollo"})
    assert response.status_code == 200
    assert len(response.json()) >= 1


def test_resource_categories_and_disaster_panels_have_seeded_records():
    clinic = client.get("/api/resources", params={"category": "Clinic"})
    hospital = client.get("/api/resources", params={"category": "Hospital"})
    ambulance = client.get("/api/resources", params={"category": "Ambulance"})
    assert clinic.status_code == hospital.status_code == ambulance.status_code == 200
    assert clinic.json()
    assert len(hospital.json()) >= 2
    assert len(ambulance.json()) >= 2

    disaster_data = client.get("/api/disasters").json()
    assert len(disaster_data["incidents"]) >= 3
    assert len(disaster_data["shelters"]) >= 3
    assert len(disaster_data["supplies"]) >= 3
    assert len(disaster_data["volunteers"]) >= 3


def test_protected_request_creation_requires_auth():
    response = client.post("/api/requests", json={
        "category": "Medical",
        "description": "A person needs immediate medical assistance",
        "location": "Hyderabad",
        "people_affected": 1,
        "required_resources": "Hospital",
        "contact": "+91 90000 00000",
    })
    assert response.status_code == 401


def test_citizen_request_workflow_and_matching():
    login = client.post("/api/auth/login", json={"email": "citizen@resqlink.demo", "password": "Demo@123"})
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    created = client.post("/api/requests", headers=headers, json={
        "category": "Ambulance",
        "description": "A patient needs an emergency transport",
        "location": "Madhapur",
        "latitude": 17.4483,
        "longitude": 78.3915,
        "people_affected": 1,
        "required_resources": "Ambulance",
        "contact": "+91 90000 00001",
        "priority": "High",
    })
    assert created.status_code == 200
    request_id = created.json()["id"]
    matches = client.get(f"/api/requests/{request_id}/matches", headers=headers)
    assert matches.status_code == 200
    assert isinstance(matches.json(), list)
    history = client.get(f"/api/requests/{request_id}/history", headers=headers)
    assert history.status_code == 200
    assert len(history.json()) >= 1


def test_authenticated_provider_can_submit_emergency_request():
    login = client.post("/api/auth/login", json={"email": "hospital@resqlink.demo", "password": "Demo@123"})
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    response = client.post("/api/requests", headers=headers, json={
        "category": "Medical",
        "description": "A visitor needs urgent transport from the hospital entrance",
        "location": "Banjara Hills, Hyderabad",
        "people_affected": 1,
        "required_resources": "Ambulance",
        "contact": "Demo contact",
        "priority": "High",
    })
    assert response.status_code == 200


def test_blood_bank_user_can_submit_emergency_request():
    login = client.post("/api/auth/login", json={"email": "bloodbank@resqlink.demo", "password": "Demo@123"})
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    response = client.post("/api/requests", headers=headers, json={
        "category": "Blood",
        "description": "A patient requires a blood donation urgently",
        "location": "Ameerpet, Hyderabad",
        "people_affected": 1,
        "required_resources": "Blood Bank",
        "contact": "Demo contact",
        "priority": "High",
    })
    assert response.status_code == 200


def test_matching_request_selector_has_multiple_labeled_demo_requests():
    login = client.post("/api/auth/login", json={"email": "citizen@resqlink.demo", "password": "Demo@123"})
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    response = client.get("/api/requests", headers=headers)
    assert response.status_code == 200
    demos = [request for request in response.json() if request["demo"]]
    assert len(demos) >= 3


def test_citizens_can_see_demo_requests_without_leaking_other_citizens_requests():
    email = f"reader-{uuid4().hex}@example.com"
    registered = client.post("/api/auth/register", json={
        "name": "Demo Request Reader",
        "email": email,
        "password": "Reader@123",
    })
    assert registered.status_code == 200
    reader_login = client.post("/api/auth/login", json={"email": email, "password": "Reader@123"})
    reader_headers = {"Authorization": f"Bearer {reader_login.json()['access_token']}"}

    visible = client.get("/api/requests", headers=reader_headers).json()
    assert sum(request["demo"] for request in visible) >= 3

    demo_owner_login = client.post("/api/auth/login", json={"email": "citizen@resqlink.demo", "password": "Demo@123"})
    owner_headers = {"Authorization": f"Bearer {demo_owner_login.json()['access_token']}"}
    owner_requests = client.get("/api/requests", headers=owner_headers).json()
    private_request = next(request for request in owner_requests if not request["demo"])
    denied = client.get(f"/api/requests/{private_request['id']}/matches", headers=reader_headers)
    assert denied.status_code == 403


def test_blood_inventory_groups_and_role_protected_updates():
    login = client.post("/api/auth/login", json={"email": "bloodbank@resqlink.demo", "password": "Demo@123"})
    blood_headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    inventory = client.get("/api/blood")
    assert inventory.status_code == 200
    assert {row["bloodGroup"] for row in inventory.json()} >= {"O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"}

    o_positive = next(row for row in inventory.json() if row["bloodGroup"] == "O+")
    original_units = o_positive["units"]
    updated = client.patch(f"/api/blood/{o_positive['id']}?units={original_units + 1}", headers=blood_headers)
    assert updated.status_code == 200
    assert updated.json()["units"] == original_units + 1
    restored = client.patch(f"/api/blood/{o_positive['id']}?units={original_units}", headers=blood_headers)
    assert restored.status_code == 200

    citizen_login = client.post("/api/auth/login", json={"email": "citizen@resqlink.demo", "password": "Demo@123"})
    citizen_headers = {"Authorization": f"Bearer {citizen_login.json()['access_token']}"}
    forbidden = client.patch(f"/api/blood/{o_positive['id']}?units={original_units}", headers=citizen_headers)
    assert forbidden.status_code == 403


def test_analytics_returns_selected_period_with_recorded_data():
    response = client.get("/api/analytics?days=30")
    assert response.status_code == 200
    payload = response.json()
    assert payload["days"] == 30
    assert len(payload["trend"]) == 30
    assert payload["totalRequests"] >= 1
    assert payload["categories"]
    assert payload["areas"]
    assert payload["resourceDemand"]


def test_notifications_include_account_specific_demo_updates():
    login = client.post("/api/auth/login", json={"email": "citizen@resqlink.demo", "password": "Demo@123"})
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    response = client.get("/api/notifications", headers=headers)
    assert response.status_code == 200
    assert len(response.json()) >= 3


def test_fire_matching_does_not_mark_a_shelter_as_a_rescue_resource():
    admin = client.post("/api/auth/login", json={"email": "admin@resqlink.demo", "password": "Demo@123"})
    admin_headers = {"Authorization": f"Bearer {admin.json()['access_token']}"}
    citizen = client.post("/api/auth/login", json={"email": "citizen@resqlink.demo", "password": "Demo@123"})
    citizen_headers = {"Authorization": f"Bearer {citizen.json()['access_token']}"}
    requests = client.get("/api/requests", headers=citizen_headers).json()
    fire_request = next(row for row in requests if row["demo"] and row["category"] == "Fire")
    recalculated = client.post(f"/api/requests/{fire_request['id']}/recalculate", headers=admin_headers)
    assert recalculated.status_code == 200
    matches = client.get(f"/api/requests/{fire_request['id']}/matches", headers=admin_headers).json()
    fire_station = next(row for row in matches if row["category"] == "Fire Station")
    shelter = next(row for row in matches if row["category"] == "Shelter")
    assert fire_station["eligible"] is True
    assert shelter["eligible"] is False
