from functools import lru_cache
from pathlib import Path

from pydantic import Field, FiniteFloat, SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_DIR = Path(__file__).resolve().parents[2]
SOH_ARTIFACT_DIR = Path("../ml/model/synthetic_soh_v1/1.0.0")


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BACKEND_DIR / ".env", extra="ignore")

    app_name: str = "ev-insight-backend"
    app_env: str = "development"
    debug: bool = False
    host: str = "0.0.0.0"
    port: int = Field(default=8000, ge=1, le=65535)
    api_v1_prefix: str = "/api/v1"
    cors_origins: list[str] = Field(
        default_factory=lambda: [
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://192.168.49.51:5173",
        ]
    )
    ml_enabled: bool = True
    ml_model_path: Path = SOH_ARTIFACT_DIR / "soh_model.json"
    ml_metadata_path: Path = SOH_ARTIFACT_DIR / "model_metadata.json"
    max_upload_size_mb: int = Field(default=5, ge=1, le=50)
    max_csv_rows: int = Field(default=5000, ge=1, le=50_000)
    soh_warning_low_pct: FiniteFloat = Field(default=50, ge=0)
    soh_warning_high_pct: FiniteFloat = Field(default=110, gt=0)
    app_origin: str = "http://localhost:5173"
    supabase_url: str = ""
    supabase_publishable_key: str = ""
    supabase_secret_key: SecretStr = SecretStr("")

    @model_validator(mode="after")
    def check_warning_bounds(self) -> "Settings":
        if self.soh_warning_low_pct >= self.soh_warning_high_pct:
            raise ValueError("SOH warning low bound must be below high bound")
        return self

    def resolve_backend_path(self, path: Path) -> Path:
        return path if path.is_absolute() else BACKEND_DIR / path

    @property
    def max_upload_bytes(self) -> int:
        return self.max_upload_size_mb * 1024 * 1024


@lru_cache
def get_settings() -> Settings:
    return Settings()

