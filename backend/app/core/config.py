import os
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = os.getenv("DATABASE_URL", "sqlite:///./resqlink.db")
    jwt_secret: str = os.getenv("JWT_SECRET", "development-only-secret-change-me")
    jwt_algorithm: str = os.getenv("JWT_ALGORITHM", "HS256")
    access_token_expire_minutes: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "720"))

    model_config = {"env_file": ".env", "extra": "ignore"}


settings = Settings()

