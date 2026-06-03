from pydantic import BaseModel

class DocumentResponse(BaseModel):
    id: int
    filename: str
    is_enabled: bool

    class Config:
        from_attributes = True
