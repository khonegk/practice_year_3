from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from database import connect
from models.user import LoginData, Token, UserOut
from security import create_access_token, find_user, get_current_user, hash_password

router = APIRouter(prefix="/auth", tags=["auth"])

@router.post("/login", response_model=Token)
def login(data: LoginData):
    user = find_user(data.username)
    if user is None or not __import__("hmac").compare_digest(hash_password(data.password, user["password_salt"])[0], user["password_hash"]):
        raise HTTPException(status_code=401, detail="Неверный логин или пароль")
    return Token(access_token=create_access_token(data.username))

class RegisterData(BaseModel):
    username: str = Field(min_length=3, max_length=32, pattern=r"^[a-zA-Z0-9_]+$")
    full_name: str = Field(min_length=2, max_length=60)
    password: str = Field(min_length=6, max_length=128)

@router.post("/register", response_model=Token, status_code=201)
def register(data: RegisterData):
    if find_user(data.username):
        raise HTTPException(status_code=409, detail="Такой логин уже занят")
    password_hash, salt = hash_password(data.password)
    try:
        with connect() as db:
            db.execute("INSERT INTO users (username, full_name, password_hash, password_salt) VALUES (?, ?, ?, ?)",
                       (data.username, data.full_name.strip(), password_hash, salt))
    except Exception as error:
        raise HTTPException(status_code=409, detail="Такой логин уже занят") from error
    return Token(access_token=create_access_token(data.username))

@router.get("/me", response_model=UserOut)
def me(current_user: UserOut = Depends(get_current_user)):
    with connect() as db:
        row = db.execute("SELECT avatar_url FROM user_profiles WHERE user_id = ?", (current_user.id,)).fetchone()
    current_user.avatar_url = row["avatar_url"] if row else None
    return current_user