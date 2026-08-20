import uuid


def _unique_email():
    return f"test_{uuid.uuid4().hex[:10]}@example.com"


def test_register_login_and_profile_flow(app_client):
    email = _unique_email()
    payload = {"name": "Test User", "email": email, "password": "supersecret123"}

    register_resp = app_client.post("/api/auth/register", json=payload)
    assert register_resp.status_code == 201
    tokens = register_resp.json()
    assert "access_token" in tokens
    assert "refresh_token" in tokens

    login_resp = app_client.post(
        "/api/auth/login", json={"email": email, "password": "supersecret123"}
    )
    assert login_resp.status_code == 200
    access_token = login_resp.json()["access_token"]

    profile_resp = app_client.get(
        "/api/user/profile", headers={"Authorization": f"Bearer {access_token}"}
    )
    assert profile_resp.status_code == 200
    body = profile_resp.json()
    assert body["email"] == email
    assert body["name"] == "Test User"


def test_login_rejects_wrong_password(app_client):
    email = _unique_email()
    app_client.post(
        "/api/auth/register",
        json={"name": "Someone", "email": email, "password": "correct-password"},
    )
    resp = app_client.post(
        "/api/auth/login", json={"email": email, "password": "wrong-password"}
    )
    assert resp.status_code == 401


def test_register_rejects_duplicate_email(app_client):
    email = _unique_email()
    payload = {"name": "Dup", "email": email, "password": "supersecret123"}
    first = app_client.post("/api/auth/register", json=payload)
    assert first.status_code == 201
    second = app_client.post("/api/auth/register", json=payload)
    assert second.status_code == 400


def test_profile_requires_authorization_header(app_client):
    resp = app_client.get("/api/user/profile")
    assert resp.status_code in (401, 422)


def test_refresh_token_issues_new_access_token(app_client):
    email = _unique_email()
    register_resp = app_client.post(
        "/api/auth/register",
        json={"name": "Refresher", "email": email, "password": "supersecret123"},
    )
    refresh_token = register_resp.json()["refresh_token"]

    resp = app_client.post("/api/auth/refresh", json={"refresh_token": refresh_token})
    assert resp.status_code == 200
    assert "access_token" in resp.json()
