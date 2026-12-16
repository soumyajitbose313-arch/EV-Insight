def test_liveness(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["data"] == {"status": "ok", "service": "ev-insight-backend"}


def test_readiness_keeps_quick_available_without_model(client):
    response = client.get("/health/ready")
    assert response.status_code == 200
    data = response.json()["data"]
    assert data["quick_assessment"] == "available"
    assert data["ml_analysis"] == "unavailable"
    assert data["ml_reason"] == "model_artifact_not_found"


def test_openapi_includes_advanced_and_quick_routes(client):
    response = client.get("/openapi.json")
    assert response.status_code == 200
    paths = response.json()["paths"]
    assert "/health" in paths
    assert "/health/ready" in paths
    assert "/api/v1/assessments/quick" in paths
    assert "/api/v1/ml/predict" in paths
    upload_schema = paths["/api/v1/ml/predict-csv"]["post"]["requestBody"]["content"]
    assert "multipart/form-data" in upload_schema


def test_unknown_route_has_structured_error(client):
    response = client.get("/api/v1/not-here")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "NOT_FOUND"
    assert response.json()["meta"]["request_id"] == response.headers["X-Request-ID"]


def test_method_error_preserves_allow_header(client):
    response = client.get("/api/v1/ml/predict")
    assert response.status_code == 405
    assert response.headers["Allow"] == "POST"
    assert response.json()["error"]["code"] == "METHOD_NOT_ALLOWED"
