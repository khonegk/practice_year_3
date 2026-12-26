from pydantic import BaseModel

class UserOut(BaseModel):
    id: int
    username: str
    full_name: str
    avatar_url: str | None = None
class LoginData(BaseModel):
    username: str
    password: str
class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"