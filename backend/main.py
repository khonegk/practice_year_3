from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from config import FRONTEND_URL
from routers.auth import router as auth_router
from routers.entries import router as entries_router
from routers.watchlist import router as watchlist_router
from routers.catalog import router as catalog_router
from database import connect, initialize, encode
from security import hash_password
from routers.search import router as search_router
from routers.profiles import router as profiles_router

app = FastAPI(
    title="FrameLog",
    description="Простое API для списка просмотренных фильмов и сериалов",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_URL],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(auth_router)
app.include_router(entries_router)
app.include_router(watchlist_router)
app.include_router(catalog_router)
app.include_router(profiles_router)

@app.on_event("startup")
def prepare_database():
    initialize()
    demo_users = [
        ("khabib", "Хабиб"), ("magomed", "Магомед"), ("ali", "Али"),
        ("vagid", "Вагид"),
    ]
    with connect() as db:
        for username, full_name in demo_users:
            if not db.execute("SELECT 1 FROM users WHERE username = ?", (username,)).fetchone():
                digest, salt = hash_password("123456")
                db.execute("INSERT INTO users (username, full_name, password_hash, password_salt) VALUES (?, ?, ?, ?)",
                           (username, full_name, digest, salt))
app.include_router(search_router)