import uuid


def _key():
    return "t_" + uuid.uuid4().hex[:8]


def _new_flag(client, auth, **over):
    body = {"key": _key(), "name": "Test flag", "type": "boolean", "default_value": False,
            "is_enabled": True, "description": "", "owner_team": "QA"}
    body.update(over)
    r = client.post("/flags", json=body, headers=auth)
    assert r.status_code in (200, 201), r.text
    return r.json()


def _env_id(client, auth, key="production"):
    return next(e["id"] for e in client.get("/environments", headers=auth).json() if e["key"] == key)


# ── public vs private ────────────────────────────────────────────────────────
def test_health_is_public(client):
    r = client.get("/health")
    assert r.status_code == 200 and r.json()["status"] == "online"


def test_everything_else_needs_login(client):
    for method, url in [("get", "/flags"), ("get", "/environments"), ("get", "/audit-logs"),
                        ("get", "/cleanup/suggestions"), ("post", "/flags/x/toggle"),
                        ("delete", "/rules/1"), ("post", "/analytics/flush")]:
        r = getattr(client, method)(url)
        assert r.status_code == 401, f"{method.upper()} {url} should need login"


def test_bad_token_is_rejected(client):
    r = client.get("/flags", headers={"Authorization": "Bearer nonsense"})
    assert r.status_code == 401


# ── accounts ─────────────────────────────────────────────────────────────────
def test_register_login_me_and_duplicates(client):
    name = "u" + uuid.uuid4().hex[:6]
    body = {"username": name, "email": f"{name}@example.com", "display_name": "Ada", "password": "secret123"}
    r = client.post("/auth/register", json=body)
    assert r.status_code == 201 and r.json()["username"] == name
    assert client.post("/auth/register", json=body).status_code == 400          # same username
    login = client.post("/auth/login", data={"username": name, "password": "secret123"})
    assert login.status_code == 200
    me = client.get("/auth/me", headers={"Authorization": f"Bearer {login.json()['access_token']}"})
    assert me.status_code == 200 and me.json()["username"] == name


def test_login_rejects_wrong_password(client):
    r = client.post("/auth/login", data={"username": "demo", "password": "wrong-password"})
    assert r.status_code == 401


def test_register_validates_input(client):
    base = {"username": "x1", "email": "x1@example.com", "display_name": "X", "password": "secret123"}
    assert client.post("/auth/register", json={**base, "password": "123"}).status_code == 422
    assert client.post("/auth/register", json={**base, "username": "has space"}).status_code == 422


# ── flags ────────────────────────────────────────────────────────────────────
def test_seeded_flags_are_listed(client, auth):
    flags = client.get("/flags", headers=auth).json()
    keys = {f["key"] for f in flags}
    assert {"new_dark_mode_ui", "checkout_v2_flow", "search_relevance_config"} <= keys


def test_create_read_update_delete_flag(client, auth):
    f = _new_flag(client, auth)
    key = f["key"]
    assert client.get(f"/flags/{key}", headers=auth).json()["name"] == "Test flag"
    r = client.put(f"/flags/{key}", json={"name": "Renamed"}, headers=auth)
    assert r.status_code == 200 and r.json()["name"] == "Renamed"
    assert client.delete(f"/flags/{key}", headers=auth).status_code in (200, 204)
    assert client.get(f"/flags/{key}", headers=auth).status_code == 404


def test_duplicate_flag_key_is_rejected(client, auth):
    f = _new_flag(client, auth)
    r = client.post("/flags", json={"key": f["key"], "name": "Again", "type": "boolean", "default_value": False}, headers=auth)
    assert r.status_code == 400


def test_toggle_flips_enabled(client, auth):
    f = _new_flag(client, auth, is_enabled=True)
    r = client.post(f"/flags/{f['key']}/toggle", headers=auth)
    assert r.status_code == 200
    assert client.get(f"/flags/{f['key']}", headers=auth).json()["is_enabled"] is False


def test_unknown_flag_is_404(client, auth):
    assert client.get("/flags/does_not_exist", headers=auth).status_code == 404


# ── rollouts, rules and evaluation ───────────────────────────────────────────
def test_rollout_bounds(client, auth):
    f = _new_flag(client, auth)
    url = f"/flags/{f['key']}/rollout?environment_key=production&percentage=%s"
    assert client.put(url % 101, headers=auth).status_code == 400
    assert client.put(url % 40, headers=auth).status_code == 200


def test_full_rollout_serves_everyone_and_zero_serves_nobody(client, auth):
    f = _new_flag(client, auth)
    def served(uid):
        r = client.post("/evaluate", json={"flag_key": f["key"], "environment": "production",
                                           "user_context": {"user_id": uid, "groups": []}})
        assert r.status_code == 200, r.text
        return r.json()["value"]
    client.put(f"/flags/{f['key']}/rollout?environment_key=production&percentage=100&serve_value=true", headers=auth)
    assert all(served(f"user_{i}") is True for i in range(15))
    client.put(f"/flags/{f['key']}/rollout?environment_key=production&percentage=0&serve_value=true", headers=auth)
    assert all(served(f"user_{i}") is False for i in range(15))


def test_whitelist_rule_and_delete(client, auth):
    f = _new_flag(client, auth)
    rule = {"environment_id": _env_id(client, auth), "priority": 1, "rule_type": "user_whitelist",
            "rule_value": {"user_ids": ["vip"], "serve_value": True}, "is_active": True}
    r = client.post(f"/flags/{f['key']}/rules", json=rule, headers=auth)
    assert r.status_code == 200, r.text
    ev = lambda u: client.post("/evaluate", json={"flag_key": f["key"], "environment": "production",
                                                  "user_context": {"user_id": u, "groups": []}}).json()["value"]
    assert ev("vip") is True and ev("someone_else") is False
    assert client.delete(f"/rules/{r.json()['id']}", headers=auth).status_code == 204
    assert ev("vip") is False


def test_evaluate_unknown_flag_does_not_crash(client):
    r = client.post("/evaluate", json={"flag_key": "nope_nope", "environment": "production",
                                       "user_context": {"user_id": "u", "groups": []}})
    assert r.status_code in (200, 404)


# ── audit trail ──────────────────────────────────────────────────────────────
def test_changes_are_audited_with_the_real_user(client, auth):
    f = _new_flag(client, auth)
    client.post(f"/flags/{f['key']}/toggle", headers=auth)
    logs = client.get(f"/audit-logs?flag_key={f['key']}", headers=auth).json()
    assert len(logs) >= 2
    assert {l["actor"] for l in logs} == {"Demo User"}          # taken from the login, not from the request


def test_actor_cannot_be_spoofed_from_the_url(client, auth):
    f = _new_flag(client, auth)
    client.put(f"/flags/{f['key']}/rollout?environment_key=production&percentage=10&actor=Mallory", headers=auth)
    logs = client.get(f"/audit-logs?flag_key={f['key']}", headers=auth).json()
    assert "Mallory" not in {l["actor"] for l in logs}


# ── environments, cleanup, analytics ─────────────────────────────────────────
def test_environment_crud(client, auth):
    key = "e" + uuid.uuid4().hex[:5]
    r = client.post("/environments", json={"key": key, "name": "Temp", "description": "", "is_default": False}, headers=auth)
    assert r.status_code == 201, r.text
    assert client.post("/environments", json={"key": key, "name": "Temp"}, headers=auth).status_code == 400
    assert client.delete(f"/environments/{r.json()['id']}", headers=auth).status_code in (200, 204)


def test_cleanup_lists_the_stale_flag_and_can_mark_reviewed(client, auth):
    sug = client.get("/cleanup/suggestions", headers=auth).json()
    stale = next(s for s in sug if s["flag_key"] == "deprecated_v1_header")
    assert client.post(f"/cleanup/review/{stale['flag_id']}", headers=auth).status_code == 200


def test_analytics_endpoint(client, auth):
    assert client.post("/analytics/flush", headers=auth).status_code == 200
    r = client.get("/analytics/flags/new_dark_mode_ui?environment_key=production", headers=auth)
    assert r.status_code == 200
