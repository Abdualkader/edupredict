import os
from typing import List, Union, Optional
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # Application Info
    APP_NAME: str = "EduPredict"
    APP_VERSION: str = "1.0.0"
    APP_ENV: str = "development"
    DEBUG: bool = True

    @field_validator("DEBUG", mode="before")
    @classmethod
    def parse_debug(cls, v: object) -> bool:
        if isinstance(v, bool):
            return v
        if isinstance(v, str):
            return v.lower() in ("true", "1", "yes", "debug", "dev", "development")
        return bool(v)
    
    # API Routing
    API_V1_STR: str = "/api/v1"
    
    # Server Binding
    BACKEND_HOST: str = "0.0.0.0"
    BACKEND_PORT: int = 8000
    
    # Security
    SECRET_KEY: str = "change_this_to_a_secure_random_secret_key_in_production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    
    # Database Settings (MySQL via XAMPP default)
    DB_DRIVER: str = "mysql+pymysql"
    DB_HOST: str = "127.0.0.1"
    DB_PORT: int = 3306
    DB_USER: str = "root"
    DB_PASSWORD: str = ""
    DB_NAME: str = "edupredict_db"
    DATABASE_URL: Optional[str] = None
    
    @property
    def SQLALCHEMY_DATABASE_URI(self) -> str:
        if self.DATABASE_URL and self.DATABASE_URL.strip():
            uri = self.DATABASE_URL.strip()
            if uri.startswith("postgres://"):
                uri = uri.replace("postgres://", "postgresql://", 1)
            return uri
        # Auto-fallback: check if MySQL port is open; if not, use SQLite fallback
        if self.DB_DRIVER.startswith("mysql"):
            try:
                import socket
                s = socket.socket()
                s.settimeout(0.4)
                res = s.connect_ex((self.DB_HOST, self.DB_PORT))
                s.close()
                if res != 0:
                    backend_dir = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))
                    sqlite_path = os.path.join(backend_dir, "edupredict_db.sqlite").replace("\\", "/")
                    return f"sqlite:///{sqlite_path}"
            except Exception:
                pass
        pwd = f":{self.DB_PASSWORD}" if self.DB_PASSWORD else ""
        return f"{self.DB_DRIVER}://{self.DB_USER}{pwd}@{self.DB_HOST}:{self.DB_PORT}/{self.DB_NAME}?charset=utf8mb4"

    # CORS Origins
    CORS_ORIGINS: Union[str, List[str]] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://0.0.0.0:3000",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
        "http://0.0.0.0:8000",
    ]
    CORS_ORIGIN_REGEX: Optional[str] = r"https://.*\.vercel\.app"

    @property
    def cors_origins_list(self) -> List[str]:
        if isinstance(self.CORS_ORIGINS, list):
            return self.CORS_ORIGINS
        if isinstance(self.CORS_ORIGINS, str):
            if self.CORS_ORIGINS.startswith("[") and self.CORS_ORIGINS.endswith("]"):
                import json
                try:
                    return json.loads(self.CORS_ORIGINS)
                except Exception:
                    pass
            return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]
        return ["http://localhost:3000", "http://127.0.0.1:3000"]

    # Machine Learning Settings
    TARGET_VARIABLE: str = "Exam_Score"
    DEFAULT_RISK_THRESHOLD: float = 65.0
    MODEL_ARTIFACTS_DIR: str = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "artifacts")
    DATA_DIR: str = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "..", "data")

    @field_validator("MODEL_ARTIFACTS_DIR", mode="after")
    @classmethod
    def resolve_artifacts_dir(cls, v: str) -> str:
        if not os.path.isabs(v):
            backend_dir = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))
            candidate = os.path.join(backend_dir, v)
            if os.path.exists(candidate):
                return os.path.abspath(candidate)
            workspace_dir = os.path.dirname(backend_dir)
            candidate2 = os.path.join(workspace_dir, v)
            if os.path.exists(candidate2):
                return os.path.abspath(candidate2)
        return v

    model_config = SettingsConfigDict(
        env_file=os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "..", ".env"),
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore"
    )


settings = Settings()
