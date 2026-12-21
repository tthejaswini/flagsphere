"""Input checks, abuse limits and response headers."""
import uuid


def _flag(**over):
    body = {"key": "h_" + uuid.uuid4().hex[:8], "name": "Hardening", "type": "boolean", "default_value": False}
    body.update(over)
    return body


# ── keys and values ──────────────────────────────────────────────────────────
def test_flag_keys_must_be_simple(client, auth):
    for bad in ["has space", "UPPER", "a/b", "a:b", "star*", "../x", "", "x" * 200, "-leading"]:
        r = client.post("/flags", json=_flag(key=bad), headers=auth)
        assert r.status_code == 422, f"{bad!r} should be rejected"


def test_flag_type_and_default_must_agree(client, auth):
    assert client.post("/flags", json=_flag(type="boolean", default_value="yes"), headers=auth).status_code == 422
    assert client.post("/flags", json=_flag(type="number", default_value=True), headers=auth).status_code == 422
    assert client.post("/flags", json=_flag(type="json", default_value="text"), headers=auth).status_code == 422
    assert client.post("/flags", json=_flag(type="color", default_value="x"), headers=auth).status_code == 422
    assert client.post("/flags", json=_flag(type="string", default_value="blue"), headers=auth).status_code == 201
    assert client.post("/flags", json=_flag(type="number", default_value=12.5), headers=auth).status_code == 201
    assert client.post("/flags", json=_flag(type="json", default_value={"a": 1}), headers=auth).status_code == 201


def test_text_fields_have_a_length_limit(client, auth):
    assert client.post("/flags", json=_flag(description="x" * 5000), headers=auth).status_code == 422
    assert client.post("/flags", json=_flag(name=""), headers=auth).status_code == 422


def test_environment_keys_are_checked_too(client, auth):
    assert client.post("/environments", json={"key": "Bad Key", "name": "X"}, headers=auth).status_code == 422


def _env(client, auth):
    return next(e["id"] for e in client.get("/environments", headers=auth).json() if e["key"] == "production")


def test_rule_values_are_checked(client, auth):
    key = client.post("/flags", json=_flag(), headers=auth).json()["key"]
    env = _env(client, auth)
    def add(rule_type, value):
        return client.post(f"/flags/{key}/rules", headers=auth,
                           json={"environment_id": env, "priority": 1, "rule_type": rule_type, "rule_value": value})
    assert add("made_up", {}).status_code == 422
    assert add("percentage_rollout", {"percentage": 150}).status_code == 422
    assert add("percentage_rollout", {"percentage": "half"}).status_code == 422
    assert add("percentage_rollout", {"percentage": True}).status_code == 422
    assert add("user_whitelist", {"user_ids": "bob"}).status_code == 422
    assert add("group_membership", {}).status_code == 422
    assert add("percentage_rollout", {"percentage": 50}).status_code == 200


# ── abuse limits ─────────────────────────────────────────────────────────────
def test_login_is_rate_limited(client):
    ip = {"X-Forwarded-For": "203.0.113.50"}        # a made-up client, so other tests are not affected
    codes = [client.post("/auth/login", data={"username": "demo", "password": "wrong"}, headers=ip).status_code for _ in range(12)]
    assert codes[:10] == [401] * 10
    assert 429 in codes[10:]


def test_unknown_flags_are_not_counted_or_cached(client, auth):
    ghost = "ghost_" + uuid.uuid4().hex[:6]
    for i in range(3):
        r = client.post("/evaluate", json={"flag_key": ghost, "environment": "production", "user_context": {"user_id": f"u{i}"}})
        assert r.status_code == 200 and r.json()["reason"] == "FLAG_NOT_FOUND"
    client.post("/analytics/flush", headers=auth)
    a = client.get(f"/analytics/flags/{ghost}?environment_key=production", headers=auth).json()
    assert a["total_evaluations"] == 0


# ── accounts and headers ─────────────────────────────────────────────────────
def test_register_rejects_bad_email_and_huge_password(client):
    base = {"username": "val" + uuid.uuid4().hex[:5], "display_name": "V", "password": "secret123"}
    assert client.post("/auth/register", json={**base, "email": "not-an-email"}).status_code == 422
    assert client.post("/auth/register", json={**base, "email": "v@example.com", "password": "x" * 500}).status_code == 422


def test_responses_carry_safety_headers(client):
    h = client.get("/health").headers
    assert h["x-content-type-options"] == "nosniff"
    assert h["cache-control"] == "no-store"


def test_analytics_counts_are_real_and_never_invented(client, auth):
    key = client.post("/flags", json=_flag(), headers=auth).json()["key"]
    empty = client.get(f"/analytics/flags/{key}?environment_key=production", headers=auth).json()
    assert empty["total_evaluations"] == 0 and empty["data_points"] == []
    for i in range(7):
        client.post("/evaluate", json={"flag_key": key, "environment": "production", "user_context": {"user_id": f"u{i}"}})
    got = client.get(f"/analytics/flags/{key}?environment_key=production", headers=auth).json()
    # repeat calls for the same user can be answered from cache, but each call is still counted
    assert got["total_evaluations"] == 7
    assert sum(p["eval_count"] for p in got["data_points"]) == 7


def test_blank_owner_team_falls_back_to_the_default(client, auth):
    r = client.post("/flags", json=_flag(owner_team="   "), headers=auth)
    assert r.status_code == 201 and r.json()["owner_team"] == "Core Platform"
