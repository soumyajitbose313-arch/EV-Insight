import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app


@pytest.fixture
def client(tmp_path):
    settings = Settings(
        _env_file=None, ml_enabled=True,
        ml_model_path=tmp_path / "missing.json", ml_metadata_path=tmp_path / "missing_metadata.json",
    )
    with TestClient(create_app(settings)) as test_client:
        yield test_client

