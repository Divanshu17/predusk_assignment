import os
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Database
    DATABASE_URL: str = "postgresql://postgres:postgres@localhost:5432/docflow"

    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"

    # Celery
    CELERY_BROKER_URL: str = "redis://localhost:6379/0"
    CELERY_RESULT_BACKEND: str = "redis://localhost:6379/1"

    # App
    UPLOAD_DIR: str = "uploads"
    MAX_FILE_SIZE_MB: int = 50
    SECRET_KEY: str = "change-me-in-production-please"
    DEBUG: bool = True

    class Config:
        env_file = ".env"


settings = Settings()

# Make sure upload directory exists
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
