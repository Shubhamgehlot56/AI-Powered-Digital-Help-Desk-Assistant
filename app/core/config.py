from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    DATABASE_URL: str
    

    ADMIN_SECRET: str 

    SECRET_KEY: str 
    ALGORITHM: str 
    ACCESS_TOKEN_EXPIRE_MINUTES: int 
    
    GOOGLE_CLIENT_ID: str 

    UPLOAD_DIR: str = "uploads"

    class Config:
        env_file = ".env"

settings = Settings()