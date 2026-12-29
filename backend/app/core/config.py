"""Application configuration loaded from environment variables."""

from functools import lru_cache
from pathlib import Path
from typing import List
from urllib.parse import quote_plus
import os

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parents[2]
PROJECT_ROOT = BASE_DIR.parent

# Load .env from project root or backend directory if present
for env_candidate in (BACKEND_ENV := BASE_DIR / ".env", PROJECT_ROOT / ".env"):
    if env_candidate.exists():
        load_dotenv(env_candidate, override=False)


class Settings:
    """Centralized configuration settings."""

    APP_NAME: str = os.getenv("APP_NAME", "Lumière Atelier API")
    APP_ENV: str = os.getenv("APP_ENV", "development")
    DEBUG: bool = os.getenv("DEBUG", "true").lower() in ("1", "true", "yes")

    # Database
    DB_HOST: str = os.getenv("DB_HOST", "127.0.0.1")
    DB_PORT: int = int(os.getenv("DB_PORT", "3306"))
    DB_USER: str = os.getenv("DB_USER", "root")
    DB_PASSWORD: str = os.getenv("DB_PASSWORD", "")
    DB_NAME: str = os.getenv("DB_NAME", "beauty_parlour_db")
    _DATABASE_URL: str | None = os.getenv("DATABASE_URL")

    # JWT
    JWT_SECRET_KEY: str = os.getenv(
        "JWT_SECRET_KEY",
        "lumiere-atelier-dev-secret-change-in-production-9f8a7b6c5d4e3f2a1b",
    )
    JWT_ALGORITHM: str = os.getenv("JWT_ALGORITHM", "HS256")
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = int(
        os.getenv("JWT_ACCESS_TOKEN_EXPIRE_MINUTES", "1440")
    )

    # CORS
    FRONTEND_ORIGINS: List[str] = [
        origin.strip()
        for origin in os.getenv(
            "FRONTEND_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173",
        ).split(",")
        if origin.strip()
    ]

    # Payment gateway readiness (no card data ever stored)
    PAYMENT_GATEWAY_PROVIDER: str = os.getenv("PAYMENT_GATEWAY_PROVIDER", "razorpay_sandbox")
    PAYMENT_GATEWAY_KEY_ID: str = os.getenv("PAYMENT_GATEWAY_KEY_ID", "")
    PAYMENT_GATEWAY_KEY_SECRET: str = os.getenv("PAYMENT_GATEWAY_KEY_SECRET", "")

    @property
    def database_url(self) -> str:
        if self._DATABASE_URL:
            return self._DATABASE_URL
        pwd = quote_plus(self.DB_PASSWORD) if self.DB_PASSWORD else ""
        auth = f"{quote_plus(self.DB_USER)}:{pwd}" if pwd else quote_plus(self.DB_USER)
        return f"mysql+mysqlconnector://{auth}@{self.DB_HOST}:{self.DB_PORT}/{self.DB_NAME}"


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
