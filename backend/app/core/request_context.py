from uuid import uuid4

from fastapi import Request
from starlette.datastructures import Headers, MutableHeaders
from starlette.exceptions import HTTPException
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from app.core.errors import ApiError, error_response
from app.schemas.common import Meta


SMALL_REQUEST_BYTES = 64 * 1024


def response_meta(request: Request) -> Meta:
    return Meta(request_id=request.state.request_id)


class RequestContext:
    def __init__(self, app: ASGIApp, csv_path: str, max_upload_bytes: int) -> None:
        self.app = app
        self.csv_path = csv_path
        self.max_upload_bytes = max_upload_bytes

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        request_id = str(uuid4())
        scope.setdefault("state", {})["request_id"] = request_id
        path = scope["path"].removeprefix(scope.get("root_path", "")).rstrip("/")
        is_csv = path == self.csv_path
        # Allow room for multipart framing in addition to the file size limit.
        limit = SMALL_REQUEST_BYTES + (self.max_upload_bytes if is_csv else 0)
        size = 0
        size_header = Headers(scope=scope).get("content-length", "")
        if size_header.isascii() and size_header.isdigit() and (
            len(size_header) > 18 or int(size_header) > limit
        ):
            code = "FILE_TOO_LARGE" if is_csv else "REQUEST_TOO_LARGE"
            response = error_response(Request(scope), ApiError(413, code, "Request exceeds the size limit."))
            await response(scope, receive, send)
            return

        async def receive_bounded() -> Message:
            nonlocal size
            message = await receive()
            if message["type"] == "http.request":
                size += len(message.get("body", b""))
                if size > limit:
                    raise HTTPException(413)
            return message

        async def send_with_id(message: Message) -> None:
            if message["type"] == "http.response.start":
                MutableHeaders(scope=message)["X-Request-ID"] = request_id
            await send(message)

        await self.app(scope, receive_bounded, send_with_id)
