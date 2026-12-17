from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Header, Query, Request
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel

from app.api.v1.auth import Mutation, provider, reply, signed_in
from app.api.v1.ml import predict
from app.api.v1.quick_assessment import quick_assessment
from app.core.errors import ApiError
from app.schemas.advanced import PackFeatures
from app.schemas.quick_assessment import QuickAssessmentRequest


router = APIRouter(prefix="/reports", tags=["saved reports"])
Kind = Literal["quick", "advanced"]
SaveKey = Annotated[UUID, Header(alias="Idempotency-Key")]
DETAIL = "id,kind,created_at,schema_version,inputs,result"
SUMMARY = "id,kind,created_at,schema_version,soh_percent"


def not_found():
    return ApiError(404, "REPORT_NOT_FOUND", "This report could not be found.")


async def existing_report(request: Request, token: str, key: UUID):
    rows = await provider(request).reports("GET", token=token, params={
        "select": DETAIL, "idempotency_key": f"eq.{key}", "limit": 1,
    })
    return rows[0] if rows else None


def saved_result(request: Request, report: dict, kind: Kind, inputs: dict):
    if report["kind"] != kind or report["inputs"] != inputs:
        raise ApiError(409, "REPORT_KEY_REUSED", "Start a new save after changing the assessment inputs.")
    return reply(request, result=report["result"], report_id=report["id"], save_status="saved")


async def create_report(request: Request, payload: BaseModel, kind: Kind, key: UUID):
    token, user = await signed_in(request)
    inputs = payload.model_dump(mode="json")
    report = None
    try:
        report = await existing_report(request, token, key)
    except ApiError as error:
        if error.code != "REPORTS_UNAVAILABLE":
            raise
    if report:
        return saved_result(request, report, kind, inputs)

    calculate = quick_assessment if kind == "quick" else predict
    assessment = await run_in_threadpool(calculate, payload, request)
    result = assessment.data.model_dump(mode="json")
    try:
        rows = await provider(request).reports(
            "POST",
            params={"on_conflict": "owner_id,idempotency_key", "select": DETAIL},
            headers={"Prefer": "resolution=ignore-duplicates,return=representation"},
            json={"owner_id": user["id"], "kind": kind, "idempotency_key": str(key), "inputs": inputs, "result": result},
        )
        report = rows[0] if rows else await existing_report(request, token, key)
    except ApiError:
        # An already completed assessment should still reach the user.
        report = None
    if report:
        return saved_result(request, report, kind, inputs)
    return reply(request, result=result, report_id=None, save_status="failed")


@router.post("/quick", dependencies=[Mutation])
async def save_quick(payload: QuickAssessmentRequest, request: Request, idempotency_key: SaveKey):
    return await create_report(request, payload, "quick", idempotency_key)


@router.post("/advanced", dependencies=[Mutation])
async def save_advanced(payload: PackFeatures, request: Request, idempotency_key: SaveKey):
    return await create_report(request, payload, "advanced", idempotency_key)


@router.get("")
async def list_reports(
    request: Request,
    kind: Kind | None = None,
    limit: Annotated[int, Query(ge=1, le=50)] = 20,
    offset: Annotated[int, Query(ge=0, le=100_000)] = 0,
):
    token, _ = await signed_in(request)
    params = {"select": SUMMARY, "order": "created_at.desc,id.desc", "limit": limit + 1, "offset": offset}
    if kind:
        params["kind"] = f"eq.{kind}"
    rows = await provider(request).reports("GET", token=token, params=params)
    return reply(request, reports=rows[:limit], next_offset=offset + limit if len(rows) > limit else None)


@router.get("/{report_id}")
async def get_report(report_id: UUID, request: Request):
    token, _ = await signed_in(request)
    rows = await provider(request).reports("GET", token=token, params={
        "select": DETAIL, "id": f"eq.{report_id}", "limit": 1,
    })
    if not rows:
        raise not_found()
    return reply(request, report=rows[0])


@router.delete("/{report_id}", dependencies=[Mutation])
async def delete_report(report_id: UUID, request: Request):
    token, _ = await signed_in(request)
    rows = await provider(request).reports(
        "DELETE", token=token, params={"select": "id", "id": f"eq.{report_id}"},
        headers={"Prefer": "return=representation"},
    )
    if not rows:
        raise not_found()
    return reply(request, deleted=True)
