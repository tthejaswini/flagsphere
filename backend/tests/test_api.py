from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "online"
    assert "database" in data

def test_list_flags_endpoint():
    response = client.get("/flags")
    assert response.status_code == 200
    flags = response.json()
    assert isinstance(flags, list)
    assert len(flags) > 0

def test_evaluate_endpoint():
    payload = {
        "flag_key": "new_dark_mode_ui",
        "environment": "production",
        "user_context": {
            "user_id": "user_101",
            "groups": ["beta_testers"]
        }
    }
    response = client.post("/evaluate", json=payload)
    assert response.status_code == 200
    res = response.json()
    assert res["flag_key"] == "new_dark_mode_ui"
    assert "value" in res
    assert "reason" in res

def test_cleanup_suggestions_endpoint():
    response = client.get("/cleanup/suggestions")
    assert response.status_code == 200
    suggestions = response.json()
    assert isinstance(suggestions, list)
