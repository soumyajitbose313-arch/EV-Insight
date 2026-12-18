import csv
import io
import json
import os
from pathlib import Path
import shutil

from fastapi.testclient import TestClient
import pytest

from app.core.config import BACKEND_DIR, SOH_ARTIFACT_DIR, Settings
from app.main import create_app
from app.schemas.advanced import FEATURE_NAMES


SINGLE = "/api/v1/ml/predict"
BATCH = "/api/v1/ml/predict-csv"
EXAMPLE = dict(zip(FEATURE_NAMES, [500, 60, 25, 0.2, 70, 20, 360, 100], strict=True))


def csv_bytes(rows, header=FEATURE_NAMES, bom=False):
    stream = io.StringIO(newline="")
    writer = csv.writer(stream)
    writer.writerow(header)
    writer.writerows(rows)
    return stream.getvalue().encode("utf-8-sig" if bom else "utf-8")


def send_csv(client, content, filename="pack.csv", media_type="text/csv"):
    return client.post(BATCH, files={"file": (filename, content, media_type)})


@pytest.fixture(scope="module")
def artifact_dir():
    folder = Path(os.environ.get("EV_INSIGHT_TEST_MODEL_DIR", BACKEND_DIR / SOH_ARTIFACT_DIR))
    expected = ("soh_model.json", "model_metadata.json", "prediction_smoke_test.json")
    if not all((folder / name).is_file() for name in expected):
        pytest.skip("Install the trained SOH artifact and its smoke test to run integration assertions.")
    return folder


def artifact_settings(path, **options):
    return Settings(
        _env_file=None, ml_enabled=True,
        ml_model_path=path / "soh_model.json", ml_metadata_path=path / "model_metadata.json",
        **options,
    )


@pytest.fixture(scope="module")
def advanced(artifact_dir):
    with TestClient(create_app(artifact_settings(artifact_dir, max_csv_rows=3, max_upload_size_mb=1))) as client:
        yield client


@pytest.fixture(scope="module")
def smoke(artifact_dir):
    return json.loads((artifact_dir / "prediction_smoke_test.json").read_text(encoding="utf-8"))


def test_real_model_readiness_and_single_prediction(advanced, smoke):
    readiness = advanced.get("/health/ready").json()["data"]
    assert readiness["ml_analysis"] == "available"
    assert readiness["ml_reason"] is None
    response = advanced.post(SINGLE, json=smoke["inputs"][0], headers={"Origin": "http://localhost:5173"})
    assert response.status_code == 200
    assert response.headers["access-control-expose-headers"] == "X-Request-ID"
    data = response.json()["data"]
    assert data["predicted_soh_percent"] == pytest.approx(smoke["expected_predictions"][0], abs=1e-5)
    assert data["model_version"] == "1.0.0"
    assert data["prediction_scope"] == "synthetic_pack_soh_experiment"
    assert "synthetic" in data["limitation"].lower()


def test_csv_predictions_use_artifact_and_preserve_row_order(advanced, smoke):
    rows = [list(row[key] for key in FEATURE_NAMES) for row in reversed(smoke["inputs"])]
    response = send_csv(advanced, csv_bytes(rows, bom=True))
    assert response.status_code == 200
    data = response.json()["data"]
    assert data["row_count"] == 3
    assert [row["row_number"] for row in data["predictions"]] == [1, 2, 3]
    predictions = [row["predicted_soh_percent"] for row in data["predictions"]]
    assert predictions == pytest.approx(list(reversed(smoke["expected_predictions"])), abs=1e-5)


def test_missing_model_returns_503_for_both_routes(client):
    for response in (client.post(SINGLE, json=EXAMPLE), send_csv(client, csv_bytes([EXAMPLE.values()]))):
        assert response.status_code == 503
        assert response.json()["error"]["code"] == "ML_MODEL_UNAVAILABLE"


def test_wrong_metadata_delays_ready_until_artifacts_replaced(tmp_path, artifact_dir):
    settings = artifact_settings(tmp_path)
    shutil.copyfile(artifact_dir / "soh_model.json", settings.ml_model_path)
    metadata = json.loads((artifact_dir / "model_metadata.json").read_text(encoding="utf-8"))
    metadata["feature_names"].reverse()
    settings.ml_metadata_path.write_text(json.dumps(metadata), encoding="utf-8")
    with TestClient(create_app(settings)) as client:
        assert client.get("/health/ready").json()["data"]["ml_reason"] == "model_artifact_incompatible"
        assert client.post(SINGLE, json=EXAMPLE).status_code == 503
        quick = {
            "battery": {"original_capacity_kwh": 40, "current_measured_capacity_kwh": 34, "state_of_charge_percent": 80},
            "consumption": {"mixed_kwh_per_100km": 16},
        }
        assert client.post("/api/v1/assessments/quick", json=quick).json()["data"]["soh_percent"] == 85
    shutil.copyfile(artifact_dir / "model_metadata.json", settings.ml_metadata_path)
    with TestClient(create_app(settings)) as client:
        assert client.post(SINGLE, json=EXAMPLE).status_code == 200


def test_wrong_model_hash_is_unavailable(tmp_path, artifact_dir):
    settings = artifact_settings(tmp_path)
    settings.ml_model_path.write_bytes(b"{}")
    shutil.copyfile(artifact_dir / "model_metadata.json", settings.ml_metadata_path)
    with TestClient(create_app(settings)) as client:
        assert client.get("/health/ready").json()["data"]["ml_reason"] == "model_artifact_incompatible"


@pytest.mark.parametrize("field,value", [
    ("cycle_count", 0.5), ("fast_charge_ratio", 25), ("voltage_avg_v", 0),
    ("pack_capacity_kwh", True), ("current_avg_a", 1e100),
])
def test_invalid_feature_domains_return_field_errors(client, field, value):
    response = client.post(SINGLE, json={**EXAMPLE, field: value})
    assert response.status_code == 422
    assert response.json()["error"]["details"][0]["field"] == field


@pytest.mark.parametrize("header,status,code", [
    (FEATURE_NAMES[:-1], 422, "MISSING_CSV_COLUMNS"),
    ((*FEATURE_NAMES, "state_of_health_pct"), 422, "INVALID_CSV_HEADER"),
    (tuple(reversed(FEATURE_NAMES)), 422, "INVALID_CSV_HEADER"),
    ((*FEATURE_NAMES, FEATURE_NAMES[0]), 400, "INVALID_CSV"),
])
def test_csv_schema_errors(advanced, header, status, code):
    response = send_csv(advanced, csv_bytes([EXAMPLE.values()], header=header))
    assert response.status_code == status
    assert response.json()["error"]["code"] == code


@pytest.mark.parametrize("content,status,code", [
    (b"\xff", 400, "INVALID_CSV"),
    (csv_bytes([]), 400, "INVALID_CSV"),
    (csv_bytes([["1"]]), 400, "INVALID_CSV"),
    (csv_bytes([["nan", *list(EXAMPLE.values())[1:]]]), 422, "INVALID_CSV_VALUE"),
    (csv_bytes([EXAMPLE.values()] * 4), 422, "CSV_ROW_LIMIT_EXCEEDED"),
    (b"x" * (1024 * 1024 + 1), 413, "FILE_TOO_LARGE"),
    (b"x" * (1100 * 1024), 413, "FILE_TOO_LARGE"),
])
def test_csv_content_and_request_limits(advanced, content, status, code):
    response = send_csv(advanced, content)
    assert response.status_code == status
    assert response.json()["error"]["code"] == code
    assert response.headers["X-Request-ID"] == response.json()["meta"]["request_id"]


def test_csv_format_and_streamed_body_limit(advanced):
    response = send_csv(advanced, b"not CSV", filename="pack.xlsx")
    assert response.status_code == 415
    assert response.json()["error"]["code"] == "UNSUPPORTED_FILE_TYPE"
    def chunks():
        yield b"--ev\r\nContent-Disposition: form-data; name=\"file\"; filename=\"pack.csv\"\r\nContent-Type: text/csv\r\n\r\n"
        for _ in range(18):
            yield b"x" * 65536
        yield b"\r\n--ev--\r\n"

    streamed = advanced.post(BATCH, content=chunks(), headers={"Content-Type": "multipart/form-data; boundary=ev"})
    assert streamed.status_code == 413
    assert streamed.json()["error"]["code"] == "FILE_TOO_LARGE"

def test_cycle_scenario_reuses_model_inside_verified_development_support(advanced, smoke):
    info = advanced.get("/api/v1/ml/model-info").json()["data"]
    assert info["held_out_batteries"] == 390
    assert info["held_out_metrics"]["mae_pp"] > 0
    bounds = info["scenario_bounds"]
    assert bounds
    example = next(
        row for row in smoke["inputs"]
        if all(limit["min"] <= row[key] <= limit["max"] for key, limit in bounds.items())
        and row["cycle_count"] + 10 <= bounds["cycle_count"]["max"]
    )
    payload = {
        "features": example, "end_cycle": int(example["cycle_count"]) + 10,
        "model_name": info["model_name"], "model_version": info["model_version"],
    }
    route = "/api/v1/ml/cycle-scenario"
    response = advanced.post(route, json=payload)
    assert response.status_code == 200, response.text
    points = response.json()["data"]["points"]
    assert points[0]["cycle_count"] == example["cycle_count"]
    assert points[-1]["cycle_count"] == payload["end_cycle"]
    direct = advanced.post(SINGLE, json={**example, "cycle_count": points[-1]["cycle_count"]})
    assert points[-1]["predicted_soh_percent"] == direct.json()["data"]["predicted_soh_percent"]
    outside = advanced.post(route, json={**payload, "end_cycle": int(bounds["cycle_count"]["max"]) + 1})
    assert outside.json()["error"]["code"] == "OUTSIDE_MODEL_SUPPORT"
    wrong = advanced.post(route, json={**payload, "model_version": "different"})
    assert wrong.json()["error"]["code"] == "MODEL_CHANGED"


def test_nissan_leaf_cycle_decay_returns_model_predictions(advanced):
    info = advanced.get("/api/v1/ml/model-info").json()["data"]
    features = {
        "cycle_count": 333,
        "pack_capacity_kwh": 40,
        "avg_charging_power_kw": 5.446741,
        "fast_charge_ratio": 0.087087087,
        "avg_depth_of_discharge_pct": 25.0831,
        "avg_ambient_temp_c": 26,
        "voltage_avg_v": 351.741351,
        "current_avg_a": 15.484595,
    }
    response = advanced.post(
        "/api/v1/ml/cycle-decay",
        json={
            "features": features,
            "end_cycle": 500,
            "include_cycle": 333,
            "model_name": info["model_name"],
            "model_version": info["model_version"],
        },
    )
    assert response.status_code == 200, response.text
    points = response.json()["data"]["points"]
    assert len(points) >= 22
    assert points[0]["cycle_count"] == 0
    assert points[-1]["cycle_count"] == 500
    assert 333 in [point["cycle_count"] for point in points]
    direct = advanced.post(SINGLE, json={**features, "cycle_count": 333})
    uploaded = next(point for point in points if point["cycle_count"] == 333)
    assert uploaded["predicted_soh_percent"] == direct.json()["data"]["predicted_soh_percent"]
