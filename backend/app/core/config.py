from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    PROJECT_NAME: str = "Feature Flag Management & Governance System"
    VERSION: str = "1.0.0"
    API_V1_STR: str = ""
    
    # Database
    DATABASE_URL: str = "sqlite:///./feature_flags.db"
    
    # Redis
    REDIS_HOST: str = "localhost"
    REDIS_PORT: int = 6379
    REDIS_DB: int = 0
    REDIS_PASSWORD: Optional[str] = None
    REDIS_ENABLED: bool = True
    
    # Governance Settings
    CLEANUP_STALE_DAYS_THRESHOLD: int = 30
    
    class Config:
        env_file = ".env"
        case_sensitive = True

settings = Settings()
