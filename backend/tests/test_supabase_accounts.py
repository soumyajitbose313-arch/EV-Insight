from base64 import urlsafe_b64encode
from hashlib import sha256
import json
import os
from pathlib import Path
import time
from uuid import UUID, uuid4

import httpx
import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app


ORIGIN = "https://ev-insight.test"
PROJECT = "https://supabase.test"
HEADERS = {"Origin": ORIGIN, "X-EV-Request": "1"}
QUICK = {
    "battery": {"original_capacity_kwh": 40, "current_measured_capacity_kwh": 34, "state_of_charge_percent": 80},
    "consumption": {"mixed_kwh_per_100km": 16},
}


EXPIRES = int(time.time()) + 3600


def project_token(user_id, *, issuer=PROJECT):
    claims = {
        "iss": f"{issuer}/auth/v1", "aud": "authenticated", "role": "authenticated",
        "exp": EXPIRES, "sub": user_id,
    }
    body = urlsafe_b64encode(json.dumps(claims).encode()).decode().rstrip("=")
    return f"test.{body}.test"


class ProviderStub:
    def __init__(self):
        self.owner = str(uuid4())
        self.other = str(uuid4())
        self.recovery = str(uuid4())
        self.tokens = {project_token(uid): uid for uid in (self.owner, self.other, self.recovery)}
        self.rows = []
        self.metadata = {}
        self.calls = []
        self.unavailable = False
        self.refresh_revoked = False

    def user(self, uid):
        return {"id": uid, "email": f"{uid}@example.test", "email_confirmed_at": "2026-01-01", "user_metadata": self.metadata.get(uid, {})}

    def session(self, uid):
        return {"user": self.user(uid), "access_token": project_token(uid), "refresh_token": "private_refresh", "expires_in": 3600}

    def __call__(self, request):
        self.calls.append(request)
        path = request.url.path
        token = request.headers.get("authorization", "").removeprefix("Bearer ")
        uid = self.tokens.get(token)
        if path == "/auth/v1/user":
            if not uid:
                return httpx.Response(401, json={"error_code": "bad_jwt"})
            if request.method == "PUT":
                data = json.loads(request.content).get("data", {})
                self.metadata.setdefault(uid, {}).update(data)
            return httpx.Response(200, json=self.user(uid))
        if path == "/auth/v1/token":
            if request.url.params["grant_type"] == "pkce":
                values = json.loads(request.content)
                assert values["auth_code"] == "provider-code"
                assert 43 <= len(values["code_verifier"]) <= 128
                return httpx.Response(200, json=self.session(self.owner))
            if request.url.params["grant_type"] == "refresh_token":
                if self.refresh_revoked:
                    return httpx.Response(400, json={"error_code": "refresh_token_not_found"})
                assert json.loads(request.content)["refresh_token"] == "private_refresh"
                return httpx.Response(200, json=self.session(self.owner))
            supplied = json.loads(request.content)
            if supplied["password"] != "correct-password":
                return httpx.Response(400, json={"error_code": "invalid_credentials"})
            return httpx.Response(200, json=self.session(self.owner))
        if path == "/auth/v1/verify":
            payload = json.loads(request.content)
            if payload["token_hash"] != "email-proof":
                return httpx.Response(403, json={"error_code": "otp_expired"})
            use = self.recovery if payload["type"] == "recovery" else self.owner
            return httpx.Response(200, json=self.session(use))
        if path in {"/auth/v1/signup", "/auth/v1/recover", "/auth/v1/resend"}:
            return httpx.Response(200, json={})
        if path == "/auth/v1/logout":
            assert request.url.params["scope"] == "local"
            return httpx.Response(204)
        assert path == "/rest/v1/assessment_reports"
        if self.unavailable:
            return httpx.Response(503, json={})
        if request.method == "POST":
            assert request.headers["apikey"] == "secret-write-key"
            assert not token
            row = json.loads(request.content)
            for existing in self.rows:
                if (existing["owner_id"], existing["idempotency_key"]) == (row["owner_id"], row["idempotency_key"]):
                    return httpx.Response(201, json=[])
            row.update(id=str(uuid4()), schema_version=1, created_at="2026-12-17", soh_percent=85)
            self.rows.append(row)
            return httpx.Response(201, json=[row])
        assert request.headers["apikey"] == "public-key"
        assert uid
        rows = [row for row in self.rows if row["owner_id"] == uid]
        for field in ("id", "idempotency_key", "kind"):
            if value := request.url.params.get(field):
                rows = [row for row in rows if row[field] == value.removeprefix("eq.")]
        if request.method == "DELETE":
            for row in rows:
                self.rows.remove(row)
        return httpx.Response(200, json=rows)


@pytest.fixture
def accounts(request):
    provider = ProviderStub()
    model_options = {}
    if getattr(request, "param", False):
        model_dir = Path(os.environ.get("EV_INSIGHT_TEST_MODEL_DIR", ""))
        if not (model_dir / "soh_model.json").is_file():
            pytest.skip("The local trained SOH v1 artifact is required.")
        model_options = {
            "ml_enabled": True, "ml_model_path": model_dir / "soh_model.json",
            "ml_metadata_path": model_dir / "model_metadata.json",
        }
    settings = Settings(
        _env_file=None, app_env="production", app_origin=ORIGIN,
        supabase_url=PROJECT, supabase_publishable_key="public-key", supabase_secret_key="secret-write-key",
        **({"ml_enabled": False} | model_options),
    )
    app = create_app(settings)
    with TestClient(app, base_url=ORIGIN) as client:
        transport = httpx.AsyncClient(transport=httpx.MockTransport(provider))
        app.state.supabase.http = transport
        yield client, provider
        client.portal.call(transport.aclose)


def login(client):
    return client.post("/api/v1/auth/sign-in", headers=HEADERS, json={
        "email": "owner@example.test", "password": "correct-password",
    })


def save(client, key, payload=QUICK):
    return client.post("/api/v1/reports/quick", headers={**HEADERS, "Idempotency-Key": str(key)}, json=payload)


def test_session_cookies_refresh_and_logout(accounts):
    client, provider = accounts
    result = login(client)
    assert result.status_code == 200
    assert result.headers["cache-control"] == "no-store"
    cookies = result.headers.get_list("set-cookie")
    assert len([cookie for cookie in cookies if "HttpOnly" in cookie and "Secure" in cookie and "SameSite=lax" in cookie]) == 3
    assert any("ev_insight_refresh=" in cookie and "Path=/api/v1/auth;" in cookie for cookie in cookies)
    assert "private_refresh" not in result.text
    data = client.get("/api/v1/auth/session").json()["data"]
    assert data["user"]["id"] == provider.owner
    client.cookies.delete("ev_insight_access")
    assert client.get("/api/v1/auth/session").status_code == 401
    assert client.post("/api/v1/auth/refresh", headers=HEADERS).status_code == 200
    assert client.get("/api/v1/auth/session").status_code == 200
    assert client.post("/api/v1/auth/sign-out", headers=HEADERS).status_code == 200
    assert client.get("/api/v1/auth/session").status_code == 401
    assert any(call.url.path == "/auth/v1/logout" for call in provider.calls)


def test_cookie_mutations_reject_cross_origin_and_missing_header(accounts):
    client, provider = accounts
    assert client.post("/api/v1/auth/refresh", headers={"Origin": ORIGIN}).status_code == 403
    assert client.post("/api/v1/auth/sign-out", headers={**HEADERS, "Origin": "https://elsewhere.test"}).status_code == 403
    assert client.delete(f"/api/v1/reports/{uuid4()}").status_code == 403
    assert provider.calls == []
    assert client.post("/api/v1/assessments/quick", json=QUICK).status_code == 200


def test_unverified_and_wrong_issuer_tokens_do_not_authorize(accounts):
    client, provider = accounts
    token = project_token(provider.owner, issuer="https://other.test")
    provider.tokens[token] = provider.owner
    client.cookies.set("ev_insight_access", token)
    assert client.get("/api/v1/reports").status_code == 401
    client.cookies.set("ev_insight_access", project_token(str(uuid4())))
    assert client.get("/api/v1/reports").status_code == 401


def test_refresh_failure_is_distinct_from_temporary_storage_failure(accounts):
    client, provider = accounts
    assert login(client).status_code == 200
    provider.refresh_revoked = True
    assert client.post("/api/v1/auth/refresh", headers=HEADERS).json()["error"]["code"] == "SESSION_REQUIRED"
    provider.unavailable = True
    result = save(client, uuid4())
    assert result.status_code == 200
    assert result.json()["data"]["save_status"] == "failed"
    assert result.json()["data"]["result"]["soh_percent"] == 85


def test_saved_quick_matches_original_and_is_idempotent_and_private(accounts):
    client, provider = accounts
    assert login(client).status_code == 200
    original = client.post("/api/v1/assessments/quick", json=QUICK).json()["data"]
    key = uuid4()
    result = save(client, key).json()["data"]
    assert result["result"] == original
    report_id = str(UUID(result["report_id"]))
    assert save(client, key).json()["data"]["report_id"] == report_id
    changed = {**QUICK, "consumption": {"mixed_kwh_per_100km": 17}}
    assert save(client, key, changed).status_code == 409
    assert len(provider.rows) == 1
    target = f"/api/v1/reports/{report_id}"
    assert client.get(target).json()["data"]["report"]["result"] == original

    client.cookies.clear()
    client.cookies.set("ev_insight_access", project_token(provider.other))
    assert client.get("/api/v1/reports").json()["data"]["reports"] == []
    assert client.get(target).status_code == 404
    assert client.delete(target, headers=HEADERS).status_code == 404

    client.cookies.clear()
    client.cookies.set("ev_insight_access", project_token(provider.owner))
    assert client.delete(target, headers=HEADERS).status_code == 200
    assert client.get(target).status_code == 404


def test_signup_confirmation_and_recovery_do_not_create_app_session(accounts):
    client, provider = accounts
    signup = client.post("/api/v1/auth/sign-up", headers=HEADERS, json={
        "email": "buyer@example.test", "password": "new-password", "variant": "buyer", "name": "Buyer",
    })
    assert signup.status_code == 200
    assert client.get("/api/v1/auth/session").status_code == 401
    assert client.post("/api/v1/auth/confirm", headers=HEADERS, json={
        "type": "email", "token_hash": "expired",
    }).status_code == 400
    assert client.post("/api/v1/auth/confirm", headers=HEADERS, json={
        "type": "email", "token_hash": "email-proof",
    }).json()["data"]["next_step"] == "sign_in"
    confirmation = client.post("/api/v1/auth/confirm", headers=HEADERS, json={
        "type": "recovery", "token_hash": "email-proof",
    })
    assert confirmation.status_code == 200
    assert "Path=/api/v1/auth/reset;" in confirmation.headers["set-cookie"]
    assert client.get("/api/v1/reports").status_code == 401
    assert client.post("/api/v1/auth/reset", headers=HEADERS, json={"password": "changed-password"}).status_code == 200
    assert client.get("/api/v1/auth/session").status_code == 401


@pytest.mark.parametrize("accounts", [True], indirect=True)
def test_saved_advanced_matches_trained_model_response(accounts):
    client, provider = accounts
    artifact = Path(os.environ["EV_INSIGHT_TEST_MODEL_DIR"])
    payload = json.loads((artifact / "prediction_smoke_test.json").read_text(encoding="utf-8"))["inputs"][0]
    assert login(client).status_code == 200
    prediction = client.post("/api/v1/ml/predict", json=payload)
    prediction.raise_for_status()
    saved = client.post(
        "/api/v1/reports/advanced",
        headers={**HEADERS, "Idempotency-Key": str(uuid4())},
        json=payload,
    )
    saved.raise_for_status()
    result = saved.json()["data"]
    assert result["result"] == prediction.json()["data"]
    assert result["result"]["prediction_scope"] == "synthetic_pack_soh_experiment"
    assert provider.rows[0]["result"] == result["result"]


def test_signup_allows_separate_password_signin_without_confirmation_link(accounts):
    client, provider = accounts
    response = client.post("/api/v1/auth/sign-up", headers=HEADERS, json={
        "email": "buyer@example.test", "password": "new-password", "variant": "buyer", "name": "Buyer",
    })
    assert response.status_code == 200
    assert response.json()["data"]["message"] == "Account created. Sign in with your email and password."
    signup_request = provider.calls[-1]
    assert signup_request.url.path == "/auth/v1/signup"
    assert "redirect_to" not in signup_request.url.params
    assert "code_challenge" not in json.loads(signup_request.content)
    assert client.cookies.get("ev_insight_confirm_verifier") is None
    assert client.get("/api/v1/auth/session").status_code == 401
    assert login(client).status_code == 200


def test_recovery_email_uses_separate_verifier_and_reset_cookie(accounts):
    client, provider = accounts
    request_email = client.post("/api/v1/auth/recover", headers=HEADERS, json={"email": "owner@example.test"})
    assert request_email.status_code == 200
    assert client.cookies.get("ev_insight_recovery_verifier")
    assert json.loads(provider.calls[-1].content)["code_challenge_method"] == "s256"
    result = client.post("/api/v1/auth/confirm", headers=HEADERS,
                         json={"type": "recovery", "code": "provider-code"})
    assert result.json()["data"]["next_step"] == "reset_password"
    assert client.cookies.get("ev_insight_recovery_verifier") is None
    assert client.get("/api/v1/reports").status_code == 401
    assert client.post("/api/v1/auth/reset", headers=HEADERS, json={"password": "changed-password"}).status_code == 200

def test_avatar_update_is_per_user_and_validated(accounts):
    client, provider = accounts
    path = "/api/v1/auth/profile"
    assert client.post(path, headers=HEADERS, json={"avatar_id": "bolt"}).status_code == 401
    provider.metadata[provider.owner] = {"name": "Driver", "city": "Pune"}
    assert login(client).status_code == 200
    assert client.post(path, json={"avatar_id": "leaf"}).status_code == 403
    assert client.post(path, headers=HEADERS, json={"avatar_id": "external"}).status_code == 422
    response = client.post(path, headers=HEADERS, json={"avatar_id": "leaf"})
    assert response.status_code == 200
    assert response.json()["data"]["user"]["avatar_id"] == "leaf"
    assert client.get("/api/v1/auth/session").json()["data"]["user"]["avatar_id"] == "leaf"
    assert provider.metadata[provider.owner] == {"name": "Driver", "city": "Pune", "avatar_id": "leaf"}
    assert provider.other not in provider.metadata
