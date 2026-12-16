from typing import Generic, TypeVar

from pydantic import BaseModel, ConfigDict, Field


T = TypeVar("T")


class Meta(BaseModel):
    api_version: str = "v1"
    request_id: str


class SuccessEnvelope(BaseModel, Generic[T]):
    success: bool = True
    data: T
    meta: Meta


class ErrorDetail(BaseModel):
    field: str
    issue: str


class ErrorBody(BaseModel):
    code: str
    message: str
    details: list[ErrorDetail] = Field(default_factory=list)


class ErrorEnvelope(BaseModel):
    model_config = ConfigDict(extra="forbid")
    success: bool = False
    error: ErrorBody
    meta: Meta


class Warning(BaseModel):
    code: str
    message: str


class HealthData(BaseModel):
    status: str = "ok"
    service: str = "ev-insight-backend"


class ReadinessData(BaseModel):
    status: str = "ready"
    quick_assessment: str = "available"
    ml_analysis: str = "unavailable"
    ml_reason: str | None = None

