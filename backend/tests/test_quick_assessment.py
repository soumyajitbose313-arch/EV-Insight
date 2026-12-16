import pytest


def payload(**battery_changes):
    battery = {
        "original_capacity_kwh": 40,
        "current_measured_capacity_kwh": 34,
        "state_of_charge_percent": 80,
        "measurement_source": "service report",
    }
    battery.update(battery_changes)
    return {"battery": battery, "consumption": {"mixed_kwh_per_100km": 16}}


def test_quick_example_and_response_contract(client):
    response = client.post("/api/v1/assessments/quick", json=payload())
    assert response.status_code == 200
    result = response.json()
    assert result["success"] is True
    assert result["meta"]["request_id"] == response.headers["X-Request-ID"]
    assert result["data"]["soh_percent"] == 85.0
    assert result["data"]["capacity_loss_percent"] == 15.0
    assert result["data"]["estimated_remaining_capacity_kwh"] == 34.0
    assert result["data"]["usable_energy_kwh"] == 27.2
    assert result["data"]["range_estimates_km"] == {"mixed": 170}


@pytest.mark.parametrize("soc,expected_range", [(0, 0), (100, 213)])
def test_soc_boundaries(client, soc, expected_range):
    response = client.post("/api/v1/assessments/quick", json=payload(state_of_charge_percent=soc))
    assert response.status_code == 200
    assert response.json()["data"]["range_estimates_km"]["mixed"] == expected_range


def test_only_provided_consumption_profiles_are_returned(client):
    body = payload()
    body["consumption"] = {"city_kwh_per_100km": 20, "highway_kwh_per_100km": 10}
    result = client.post("/api/v1/assessments/quick", json=body).json()["data"]
    assert result["range_estimates_km"] == {"city": 136, "highway": 272}


def test_vehicle_metadata_does_not_change_calculation(client):
    base = client.post("/api/v1/assessments/quick", json=payload()).json()["data"]
    body = payload()
    body["vehicle"] = {"model_year": 2018, "odometer_km": 180000}
    with_metadata = client.post("/api/v1/assessments/quick", json=body).json()["data"]
    assert with_metadata["soh_percent"] == base["soh_percent"]
    assert with_metadata["range_estimates_km"] == base["range_estimates_km"]


def test_above_original_is_not_clamped(client):
    result = client.post("/api/v1/assessments/quick", json=payload(current_measured_capacity_kwh=44)).json()["data"]
    assert result["soh_percent"] == 110.0
    assert result["capacity_loss_percent"] == -10.0
    assert "MEASURED_CAPACITY_ABOVE_ORIGINAL" in [warning["code"] for warning in result["warnings"]]


@pytest.mark.parametrize(
    "change,field",
    [
        ({"original_capacity_kwh": 0}, "battery.original_capacity_kwh"),
        ({"current_measured_capacity_kwh": -1}, "battery.current_measured_capacity_kwh"),
        ({"state_of_charge_percent": 101}, "battery.state_of_charge_percent"),
    ],
)
def test_rejects_invalid_battery_values(client, change, field):
    response = client.post("/api/v1/assessments/quick", json=payload(**change))
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "INVALID_INPUT"
    assert field in [detail["field"] for detail in response.json()["error"]["details"]]


def test_rejects_missing_measured_capacity(client):
    body = payload()
    del body["battery"]["current_measured_capacity_kwh"]
    response = client.post("/api/v1/assessments/quick", json=body)
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "INVALID_INPUT"


@pytest.mark.parametrize("consumption", [{}, {"mixed_kwh_per_100km": 0}])
def test_rejects_missing_or_invalid_consumption(client, consumption):
    body = payload()
    body["consumption"] = consumption
    response = client.post("/api/v1/assessments/quick", json=body)
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "INVALID_INPUT"


@pytest.mark.parametrize("change", [{"state_of_charge_percent": True}, {"original_capacity_kwh": 1e-260}])
def test_numeric_edge_cases_return_validation_error(client, change):
    response = client.post("/api/v1/assessments/quick", json=payload(**change))
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "INVALID_INPUT"

