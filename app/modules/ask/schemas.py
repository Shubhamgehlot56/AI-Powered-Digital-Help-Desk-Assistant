from typing import Optional

from pydantic import BaseModel

class AskRequest(BaseModel):
    text: str
    session_id: str
    admin_id: Optional[int] = None
