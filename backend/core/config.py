from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "Marketing Campaign Intelligence Dashboard API"
    DATABASE_URL: str = "sqlite:///./marketing_dashboard.db" # Fallback to sqlite for ease of development if PG not set
    # In a real environment, you'd use PostgreSQL:
    # DATABASE_URL: str = "postgresql://user:password@localhost/marketing_db"

    class Config:
        env_file = ".env"

settings = Settings()
