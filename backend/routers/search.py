import time
import httpx
from fastapi import APIRouter, Depends, HTTPException, Query
from config import KINOPOISK_API_KEY, KINOPOISK_BASE_URL
from models.search import SearchResult, TitleDetails
from security import get_current_user

router = APIRouter(prefix="/search", tags=["search"], dependencies=[Depends(get_current_user)])

SERIES_TYPES = {"TV_SERIES", "MINI_SERIES", "TV_SHOW"}
CACHE_TTL = 24 * 60 * 60
cache: dict[str, tuple[float, list[SearchResult]]] = {}

def to_result(item: dict) -> SearchResult | None:
    kinopoisk_id = item.get("kinopoiskId")
    title = item.get("nameRu") or item.get("nameEn") or item.get("nameOriginal")
    if kinopoisk_id is None or not title:
        return None
    return SearchResult(
        kinopoisk_id=kinopoisk_id,
        imdb_id=item.get("imdbId"),
        title=title,
        original_title=item.get("nameOriginal") or item.get("nameEn"),
        description=item.get("shortDescription") or item.get("description"),
        duration=item.get("filmLength"),
        seasons_count=item.get("seasonsCount"),
        year=item.get("year") if isinstance(item.get("year"), int) else None,
        media_type="series" if item.get("type") in SERIES_TYPES else "movie",
        poster_url=item.get("posterUrl") or item.get("posterUrlPreview"),
        rating_kinopoisk=item.get("ratingKinopoisk"),
        rating_imdb=item.get("ratingImdb"),
        genres=[g["genre"] for g in (item.get("genres") or []) if g.get("genre")],
        countries=[c["country"] for c in (item.get("countries") or []) if c.get("country")],
    )

@router.get("/", response_model=list[SearchResult])
def search_titles(q: str = Query(min_length=2, max_length=100)):
    if not KINOPOISK_API_KEY:
        raise HTTPException(status_code=503, detail="Не настроен ключ Кинопоиска")
    key = q.strip().lower()
    cached = cache.get(key)
    if cached and time.time() - cached[0] < CACHE_TTL:
        return cached[1]
    try:
        response = httpx.get(
            f"{KINOPOISK_BASE_URL}/api/v2.2/films",
            params={"keyword": q.strip(), "page": 1},
            headers={"X-API-KEY": KINOPOISK_API_KEY},
            timeout=10,
        )
    except httpx.HTTPError:
        raise HTTPException(status_code=502, detail="Не удалось связаться с Кинопоиском. Попробуйте позже.")
    if response.status_code == 401:
        raise HTTPException(status_code=502, detail="Кинопоиск не принял ключ")
    if response.status_code == 402:
        raise HTTPException(status_code=429, detail="Дневной лимит запросов Кинопоиска исчерпан")
    if response.status_code == 429:
        raise HTTPException(status_code=429, detail="Слишком много запросов к Кинопоиску, подождите минуту")
    if response.status_code != 200:
        raise HTTPException(status_code=502, detail=f"Кинопоиск ответил ошибкой ({response.status_code})")
    items = response.json().get("items", [])
    results = [result for result in (to_result(item) for item in items) if result][:10]
    cache[key] = (time.time(), results)
    return results

@router.get("/details/{kinopoisk_id}", response_model=TitleDetails)
def get_title_details(kinopoisk_id: int):
    if not KINOPOISK_API_KEY:
        raise HTTPException(status_code=503, detail="Не настроен ключ Кинопоиска")
    try:
        response = httpx.get(
            f"{KINOPOISK_BASE_URL}/api/v2.2/films/{kinopoisk_id}",
            headers={"X-API-KEY": KINOPOISK_API_KEY}, timeout=10,
        )
    except httpx.HTTPError:
        raise HTTPException(status_code=502, detail="Не удалось получить данные Кинопоиска")
    if response.status_code != 200:
        raise HTTPException(status_code=502, detail=f"Кинопоиск ответил ошибкой ({response.status_code})")
    item = response.json()
    return TitleDetails(
        description=item.get("shortDescription") or item.get("description"),
        slogan=item.get("slogan"),
        year=item.get("year") or item.get("startYear"),
        duration=item.get("filmLength"),
        seasons_count=item.get("seasonsCount"),
        genres=[x.get("genre", "") for x in item.get("genres", []) if x.get("genre")],
        countries=[x.get("country", "") for x in item.get("countries", []) if x.get("country")],
    )