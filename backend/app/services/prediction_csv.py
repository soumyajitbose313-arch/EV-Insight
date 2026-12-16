import csv
from io import StringIO
from pathlib import PurePath

from fastapi import UploadFile
from pydantic import ValidationError

from app.core.config import Settings
from app.core.errors import ApiError
from app.schemas.advanced import FEATURE_NAMES, PackFeatures
from app.schemas.common import ErrorDetail


CSV_CONTENT_TYPES = {
    "",
    "application/csv",
    "application/octet-stream",
    "application/vnd.ms-excel",
    "text/csv",
    "text/plain",
}


def validate_csv_upload(file: UploadFile, settings: Settings) -> list[PackFeatures]:
    content_type = (file.content_type or "").split(";", 1)[0].strip().lower()
    if PurePath(file.filename or "").suffix.lower() != ".csv" or content_type not in CSV_CONTENT_TYPES:
        raise ApiError(415, "UNSUPPORTED_FILE_TYPE", "Upload a CSV file.")
    size = settings.max_upload_bytes
    if file.size is not None and file.size > size:
        raise ApiError(413, "FILE_TOO_LARGE", "CSV exceeds the upload size limit.")
    payload = file.file.read(size + 1)
    if len(payload) > size:
        raise ApiError(413, "FILE_TOO_LARGE", "CSV exceeds the upload size limit.")
    try:
        source = payload.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise ApiError(400, "INVALID_CSV", "CSV must use UTF-8 encoding.") from exc
    if "\x00" in source:
        raise ApiError(400, "INVALID_CSV", "CSV contains an invalid character.")

    records = csv.reader(StringIO(source, newline=""), strict=True)
    try:
        header = next(records, [])
        validate_header(header)
        rows = []
        for record in records:
            if not record:
                continue
            row_number = len(rows) + 1
            if row_number > settings.max_csv_rows:
                raise ApiError(422, "CSV_ROW_LIMIT_EXCEEDED", f"CSV exceeds the {settings.max_csv_rows} row limit.")
            rows.append(parse_row(record, row_number))
    except csv.Error as exc:
        raise ApiError(400, "INVALID_CSV", "CSV has invalid quoting or a field exceeds the parser limit.") from exc
    if not rows:
        raise ApiError(400, "INVALID_CSV", "CSV must contain at least one data row.")
    return rows


def validate_header(header: list[str]) -> None:
    if not header or any(not name for name in header) or len(header) != len(set(header)):
        raise ApiError(400, "INVALID_CSV", "CSV header is missing, empty, or has duplicate columns.")
    missing = [name for name in FEATURE_NAMES if name not in header]
    if missing:
        raise ApiError(422, "MISSING_CSV_COLUMNS", "CSV is missing required columns.", [
            ErrorDetail(field=name, issue="Required column is missing.") for name in missing
        ])
    if tuple(header) != FEATURE_NAMES:
        raise ApiError(422, "INVALID_CSV_HEADER", "Use exactly the eight feature headers in the documented order.")


def parse_row(record: list[str], row_number: int) -> PackFeatures:
    field_prefix = f"file.rows.{row_number}"
    if len(record) != len(FEATURE_NAMES):
        raise ApiError(400, "INVALID_CSV", "A CSV row has the wrong number of values.", [
            ErrorDetail(field=field_prefix, issue="Expected eight values.")
        ])
    values = {}
    for name, raw in zip(FEATURE_NAMES, record, strict=True):
        try:
            values[name] = float(raw)
        except ValueError as exc:
            raise ApiError(422, "INVALID_CSV_VALUE", "A CSV feature is not a valid number.", [
                ErrorDetail(field=f"{field_prefix}.{name}", issue="Enter a finite number.")
            ]) from exc
    try:
        return PackFeatures.model_validate(values)
    except ValidationError as exc:
        raise ApiError(422, "INVALID_CSV_VALUE", "A CSV feature failed validation.", [
            ErrorDetail(field=f"{field_prefix}.{issue['loc'][0]}", issue=issue["msg"])
            for issue in exc.errors()
        ]) from exc
