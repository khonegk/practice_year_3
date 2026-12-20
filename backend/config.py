import os
from dotenv import load_dotenv

load_dotenv()
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000")
SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-key-change-me")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60
KINOPOISK_API_KEY = os.getenv("KINOPOISK_API_KEY", "")
KINOPOISK_BASE_URL = os.getenv("KINOPOISK_BASE_URL", "https://kinopoiskapiunofficial.tech")