from base64 import urlsafe_b64encode
from hashlib import sha256
from secrets import token_urlsafe
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Request, Response
from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator

from app.core.errors import ApiError
from app.core.request_context import response_meta
from app.schemas.common import SuccessEnvelope
from app.services.supabase import Supabase, session_required


router = APIRouter(prefix="/auth", tags=["accounts"])
ACCESS = "ev_insight_access"
REFRESH = "ev_insight_refresh"
RECOVERY = "ev_insight_recovery"
CONFIRM_VERIFIER = "ev_insight_confirm_verifier"
RECOVERY_VERIFIER = "ev_insight_recovery_verifier"
PASSWORD_MIN = 8
AvatarChoice = Literal['battery', 'bolt', 'car', 'leaf', 'wheel']
AVATAR_CHOICES = {'battery', 'bolt', 'car', 'leaf', 'wheel'}
Email = Annotated[str, StringConstraints(strip_whitespace=True, max_length=254, pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$")]


class EmailInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    email: Email


class SignIn(EmailInput):
    password: str = Field(min_length=1, max_length=1024)


class SignUp(SignIn):
    password: str = Field(min_length=PASSWORD_MIN, max_length=1024)
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
    city: Annotated[str, StringConstraints(strip_whitespace=True, max_length=100)] | None = None
    variant: Literal["buyer", "seller"]


class AvatarPreference(BaseModel):
    model_config = ConfigDict(extra="forbid")
    avatar_id: AvatarChoice


class VerifyEmail(BaseModel):
    model_config = ConfigDict(extra="forbid")
    token_hash: str | None = Field(default=None, min_length=1, max_length=512)
    code: str | None = Field(default=None, min_length=1, max_length=512)
    type: Literal["email", "recovery"]

    @model_validator(mode="after")
    def exactly_one_credential(self):
        if bool(self.token_hash) == bool(self.code):
            raise ValueError("Send one email link credential.")
        return self


class NewPassword(BaseModel):
    model_config = ConfigDict(extra="forbid")
    password: str = Field(min_length=PASSWORD_MIN, max_length=1024)


def provider(request: Request) -> Supabase:
    return request.app.state.supabase


def mutation_origin(request: Request) -> None:
    origin = request.app.state.settings.app_origin
    allowed = set(request.app.state.settings.cors_origins)
    allowed.add(origin)
    if request.headers.get("origin") not in allowed or request.headers.get("x-ev-request") != "1":
        raise ApiError(403, "INVALID_ORIGIN", "Open EV Insight and try again from this site.")


Mutation = Depends(mutation_origin)


async def signed_in(request: Request):
    token = request.cookies.get(ACCESS)
    user = await provider(request).verify_user(token)
    return token, user


def reply(request: Request, **data):
    return SuccessEnvelope(data=data, meta=response_meta(request))


def profile(user: dict):
    metadata = user.get("user_metadata") or {}
    avatar = metadata.get("avatar_id")
    return {
        "id": user["id"],
        "email": user.get("email", ""),
        "display_name": metadata.get("name") if isinstance(metadata.get("name"), str) else "",
        "city": metadata.get("city") if isinstance(metadata.get("city"), str) else None,
        "variant": "seller" if metadata.get("variant") == "seller" else "buyer",
        "avatar_id": avatar if isinstance(avatar, str) and avatar in AVATAR_CHOICES else "battery",
    }


def cookie_options(request: Request, name: str):
    settings = request.app.state.settings
    path = settings.api_v1_prefix
    if name in {REFRESH, RECOVERY}:
        path += "/auth"
    if name == RECOVERY:
        path += "/reset"
    if name in {CONFIRM_VERIFIER, RECOVERY_VERIFIER}:
        path += "/auth/confirm"
    return {
        "path": path,
        "secure": settings.app_env != "development" or settings.app_origin.startswith("https://"),
        "httponly": True,
        "samesite": "lax",
    }


def clear_cookies(request: Request, response: Response):
    for name in (ACCESS, REFRESH, RECOVERY, CONFIRM_VERIFIER, RECOVERY_VERIFIER):
        response.delete_cookie(name, **cookie_options(request, name))


def session_response(request: Request, response: Response, session: dict):
    # Password signup/sign-in in EV Insight does not require email confirmation.
    response.set_cookie(ACCESS, session["access_token"], max_age=session["expires_in"], **cookie_options(request, ACCESS))
    response.set_cookie(REFRESH, session["refresh_token"], max_age=30 * 24 * 60 * 60, **cookie_options(request, REFRESH))
    return reply(request, user=profile(session["user"]))


def create_email_verifier():
    verifier = token_urlsafe(32)
    challenge = urlsafe_b64encode(sha256(verifier.encode("ascii")).digest()).decode("ascii").rstrip("=")
    return verifier, {"code_challenge": challenge, "code_challenge_method": "s256"}


def remember_verifier(request: Request, response: Response, name: str, verifier: str):
    response.set_cookie(name, verifier, max_age=3600, **cookie_options(request, name))


def invalid_email_link():
    return ApiError(400, "INVALID_EMAIL_LINK", "Open the email link in the same browser or request a new link.")


async def verify_email(request: Request, response: Response, payload: VerifyEmail):
    supabase = provider(request)
    cookie_name = RECOVERY_VERIFIER if payload.type == "recovery" else CONFIRM_VERIFIER
    if payload.code:
        verifier = request.cookies.get(cookie_name)
        if not verifier:
            raise invalid_email_link()
        try:
            session = await supabase.auth(
                "POST", "token", params={"grant_type": "pkce"},
                json={"auth_code": payload.code, "code_verifier": verifier},
            )
        except ApiError as error:
            if error.status in {400, 401}:
                raise invalid_email_link() from None
            raise
    else:
        session = await supabase.auth(
            "POST", "verify", json={"token_hash": payload.token_hash, "type": payload.type}
        )
    response.delete_cookie(cookie_name, **cookie_options(request, cookie_name))
    return session


@router.get("/session")
async def session_status(request: Request):
    _, user = await signed_in(request)
    return reply(request, user=profile(user))


@router.post("/profile", dependencies=[Mutation])
async def update_profile(payload: AvatarPreference, request: Request):
    token, _ = await signed_in(request)
    user = await provider(request).auth("PUT", "user", token=token, json={"data": payload.model_dump()})
    return reply(request, user=profile(user))


@router.post("/sign-in", dependencies=[Mutation])
async def sign_in(payload: SignIn, request: Request, response: Response):
    supabase = provider(request)
    try:
        session = await supabase.auth(
            "POST",
            "token",
            params={"grant_type": "password"},
            json=payload.model_dump(),
        )
    except ApiError as error:
        if error.code != "EMAIL_NOT_CONFIRMED":
            raise
        if not await supabase.confirm_email_by_email(payload.email):
            raise
        session = await supabase.auth(
            "POST",
            "token",
            params={"grant_type": "password"},
            json=payload.model_dump(),
        )
    response.delete_cookie(RECOVERY, **cookie_options(request, RECOVERY))
    return session_response(request, response, session)


@router.post("/sign-up", dependencies=[Mutation])
async def sign_up(payload: SignUp, request: Request, response: Response):
    if payload.variant == "seller" and not payload.city:
        raise ApiError(422, "INVALID_INPUT", "Enter your city.")
    supabase = provider(request)
    signup = await supabase.auth(
        "POST", "signup",
        json={"email": payload.email, "password": payload.password, "data": {
            "name": payload.name, "city": payload.city, "variant": payload.variant,
        }},
    )
    user_id = (signup.get("user") or {}).get("id")
    if signup.get("access_token"):
        response.delete_cookie(RECOVERY, **cookie_options(request, RECOVERY))
        session_response(request, response, signup)
        return reply(request, message="Account created.", user=profile(signup["user"]))
    if user_id:
        await supabase.confirm_email(user_id)
        session = await supabase.auth(
            "POST",
            "token",
            params={"grant_type": "password"},
            json={"email": payload.email, "password": payload.password},
        )
        response.delete_cookie(RECOVERY, **cookie_options(request, RECOVERY))
        session_response(request, response, session)
        return reply(request, message="Account created.", user=profile(session["user"]))
    return reply(request, message="Account created. Sign in with your email and password.")


@router.post("/refresh", dependencies=[Mutation])
async def refresh(request: Request, response: Response):
    token = request.cookies.get(REFRESH)
    if not token:
        raise session_required()
    session = await provider(request).auth(
        "POST", "token", params={"grant_type": "refresh_token"}, json={"refresh_token": token}
    )
    return session_response(request, response, session)


@router.post("/sign-out", dependencies=[Mutation])
async def sign_out(request: Request, response: Response):
    supabase = provider(request)
    token = request.cookies.get(ACCESS)
    refresh_token = request.cookies.get(REFRESH)
    try:
        if token:
            try:
                await supabase.auth("POST", "logout", token=token, params={"scope": "local"})
                refresh_token = None
            except ApiError as error:
                if error.status != 401:
                    raise
        if refresh_token:
            session = await supabase.auth(
                "POST", "token", params={"grant_type": "refresh_token"}, json={"refresh_token": refresh_token}
            )
            await supabase.auth("POST", "logout", token=session["access_token"], params={"scope": "local"})
    except ApiError as error:
        clear_cookies(request, response)
        if error.status != 401:
            return reply(request, signed_out=True, message="Signed out on this browser. Supabase could not end the session remotely.")
    clear_cookies(request, response)
    return reply(request, signed_out=True)


@router.post("/resend", dependencies=[Mutation])
async def resend(payload: EmailInput, request: Request, response: Response):
    return await request_email(payload, request, response, "resend", "confirm")


@router.post("/recover", dependencies=[Mutation])
async def recover(payload: EmailInput, request: Request, response: Response):
    return await request_email(payload, request, response, "recover", "reset")


async def request_email(payload: EmailInput, request: Request, response: Response, action: str, page: str):
    verifier, challenge = create_email_verifier()
    body = {**payload.model_dump(), **challenge}
    if action == "resend":
        body["type"] = "signup"
    try:
        await provider(request).auth(
            "POST", action, json=body,
            params={"redirect_to": request.app.state.settings.app_origin + f"/auth/{page}"},
        )
    except ApiError as error:
        if error.status != 400:
            raise
    cookie_name = RECOVERY_VERIFIER if action == "recover" else CONFIRM_VERIFIER
    remember_verifier(request, response, cookie_name, verifier)
    return reply(request, message="If this email can receive a link, open it from your inbox in this browser.")


@router.post("/confirm", dependencies=[Mutation])
async def confirm(payload: VerifyEmail, request: Request, response: Response):
    session = await verify_email(request, response, payload)
    if payload.type == "recovery":
        response.set_cookie(
            RECOVERY, session["access_token"], max_age=min(600, session["expires_in"]),
            **cookie_options(request, RECOVERY),
        )
        return reply(request, next_step="reset_password")
    # Require sign-in after email confirmation so following a link cannot swap accounts.
    if session.get("access_token"):
        await provider(request).auth("POST", "logout", token=session["access_token"], params={"scope": "local"})
    return reply(request, next_step="sign_in")


@router.post("/reset", dependencies=[Mutation])
async def reset_password(payload: NewPassword, request: Request, response: Response):
    token = request.cookies.get(RECOVERY)
    if not token:
        raise ApiError(400, "INVALID_EMAIL_LINK", "Request a fresh password reset link.")
    await provider(request).verify_user(token)
    await provider(request).auth("PUT", "user", token=token, json=payload.model_dump())
    try:
        await provider(request).auth("POST", "logout", token=token, params={"scope": "local"})
    except ApiError:
        # Password update already succeeded and the browser must sign in again.
        pass
    clear_cookies(request, response)
    return reply(request, updated=True)
