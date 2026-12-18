from base64 import urlsafe_b64decode
import binascii
import json
import time
from typing import Any
from uuid import UUID

import httpx

from app.core.config import Settings
from app.core.errors import ApiError


AUTH_UNAVAILABLE = "Accounts are temporarily unavailable. Please try again."
REPORTS_UNAVAILABLE = "Report history is temporarily unavailable. Please try again."


class Supabase:
    def __init__(self, settings: Settings, http: httpx.AsyncClient):
        self.settings = settings
        self.http = http
        self.url = settings.supabase_url.rstrip("/")

    async def auth(self, method: str, path: str, *, token: str | None = None, **kwargs: Any):
        if not self.url or not self.settings.supabase_publishable_key:
            raise ApiError(503, "AUTH_UNAVAILABLE", AUTH_UNAVAILABLE)
        headers = {"apikey": self.settings.supabase_publishable_key}
        if token:
            headers["Authorization"] = f"Bearer {token}"
        try:
            result = await self.http.request(method, f"{self.url}/auth/v1/{path}", headers=headers, **kwargs)
            body = result.json() if result.content else {}
        except (httpx.RequestError, ValueError):
            raise ApiError(503, "AUTH_UNAVAILABLE", AUTH_UNAVAILABLE) from None
        if not result.is_success:
            code = body.get("error_code") or body.get("code") if isinstance(body, dict) else None
            if result.status_code == 429:
                raise ApiError(429, "AUTH_RATE_LIMITED", "Too many attempts. Wait a moment and try again.")
            if result.status_code >= 500:
                raise ApiError(503, "AUTH_UNAVAILABLE", AUTH_UNAVAILABLE)
            errors = {
                "email_not_confirmed": (403, "EMAIL_NOT_CONFIRMED", "Confirm your email before signing in."),
                "weak_password": (422, "WEAK_PASSWORD", "Choose a stronger password and try again."),
                "same_password": (422, "SAME_PASSWORD", "Choose a different password."),
                "email_address_invalid": (422, "INVALID_EMAIL", "Enter a valid email address."),
            }
            if code in errors:
                raise ApiError(*errors[code])
            if path == "verify":
                raise ApiError(400, "INVALID_EMAIL_LINK", "This link has expired or is invalid. Request a new link.")
            if path == "token" and kwargs.get("params", {}).get("grant_type") == "password":
                raise ApiError(401, "INVALID_CREDENTIALS", "Check your email and password and try again.")
            if path in {"signup", "recover", "resend"}:
                raise ApiError(400, "EMAIL_REQUEST_FAILED", "The request could not be completed. Check your email or try again later.")
            raise session_required()
        return body

    async def confirm_email(self, user_id: str) -> None:
        secret = self.settings.supabase_secret_key.get_secret_value()
        if not self.url or not secret:
            raise ApiError(503, "AUTH_UNAVAILABLE", AUTH_UNAVAILABLE)
        try:
            result = await self.http.request(
                "PUT",
                f"{self.url}/auth/v1/admin/users/{user_id}",
                headers={
                    "apikey": secret,
                    "Authorization": f"Bearer {secret}",
                    "Content-Type": "application/json",
                },
                json={"email_confirm": True},
            )
        except httpx.RequestError:
            raise ApiError(503, "AUTH_UNAVAILABLE", AUTH_UNAVAILABLE) from None
        if not result.is_success:
            raise ApiError(503, "AUTH_UNAVAILABLE", AUTH_UNAVAILABLE)

    async def confirm_email_by_email(self, email: str) -> bool:
        secret = self.settings.supabase_secret_key.get_secret_value()
        if not self.url or not secret:
            return False
        try:
            result = await self.http.request(
                "GET",
                f"{self.url}/auth/v1/admin/users",
                headers={
                    "apikey": secret,
                    "Authorization": f"Bearer {secret}",
                },
                params={"filter": email, "per_page": 50},
            )
            if not result.is_success:
                return False
            body = result.json()
            users = body.get("users", []) if isinstance(body, dict) else []
            for user in users:
                if isinstance(user, dict) and user.get("email", "").lower() == email.lower():
                    await self.confirm_email(str(user["id"]))
                    return True
        except (httpx.RequestError, ValueError):
            return False
        return False

    async def verify_user(self, token: str | None):
        if not token:
            raise session_required()
        # Supabase Auth verifies the signature and session with this project's keys.
        # Check the claims against the authenticated user only after that verification.
        user = await self.auth("GET", "user", token=token)
        try:
            encoded = token.split(".")[1]
            claims = json.loads(urlsafe_b64decode(encoded + "=" * (-len(encoded) % 4)))
            audience = claims["aud"]
            if isinstance(audience, str):
                audience = [audience]
            user_id = UUID(user["id"])
            if (
                claims["iss"] != f"{self.url}/auth/v1"
                or not isinstance(audience, list)
                or "authenticated" not in audience
                or claims.get("role") != "authenticated"
                or UUID(claims["sub"]) != user_id
                or claims["exp"] <= time.time()
            ):
                raise ValueError
        except (AttributeError, IndexError, KeyError, TypeError, ValueError, binascii.Error):
            raise session_required() from None
        return user

    async def reports(self, method: str, *, token: str | None = None, **kwargs: Any):
        # This client chooses the header per request. The write key is never
        # used for a read or delete made on a user's behalf.
        key = self.settings.supabase_publishable_key if token else self.settings.supabase_secret_key.get_secret_value()
        if not self.url or not key:
            raise ApiError(503, "REPORTS_UNAVAILABLE", REPORTS_UNAVAILABLE)
        headers = {"apikey": key, **kwargs.pop("headers", {})}
        if token:
            headers["Authorization"] = f"Bearer {token}"
        try:
            result = await self.http.request(
                method, f"{self.url}/rest/v1/assessment_reports", headers=headers, **kwargs
            )
            if result.status_code == 401 and token:
                raise session_required()
            result.raise_for_status()
            return result.json()
        except (httpx.HTTPError, ValueError):
            raise ApiError(503, "REPORTS_UNAVAILABLE", REPORTS_UNAVAILABLE) from None


def session_required() -> ApiError:
    return ApiError(401, "SESSION_REQUIRED", "Sign in to continue.")
