import time
import httpx
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel

from config import KINOPOISK_API_KEY, KINOPOISK_BASE_URL
from database import connect, decode, encode
from models.search import SearchResult
from models.user import UserOut
from routers.search import to_result
from security import get_current_user

router = APIRouter(prefix="/catalog", tags=["catalog"], dependencies=[Depends(get_current_user)])
GENRES = {
    "drama": "драма", "comedy": "комедия", "thriller": "триллер",
    "detective": "детектив", "science-fiction": "фантастика", "fantasy": "фэнтези",
    "action": "боевик", "horror": "ужасы", "melodrama": "мелодрама",
}
cache: dict[str, tuple[float, object]] = {}


def fetch(path: str, params: dict | None = None):
    if not KINOPOISK_API_KEY:
        raise HTTPException(status_code=503, detail="Не настроен ключ Кинопоиска")
    key = path + str(sorted((params or {}).items()))
    saved = cache.get(key)
    if saved and time.time() - saved[0] < 3600:
        return saved[1]
    try:
        response = httpx.get(f"{KINOPOISK_BASE_URL}{path}", params=params,
                             headers={"X-API-KEY": KINOPOISK_API_KEY}, timeout=10)
    except httpx.HTTPError:
        raise HTTPException(status_code=502, detail="Не удалось связаться с Кинопоиском")
    if response.status_code != 200:
        raise HTTPException(status_code=429 if response.status_code in (402, 429) else 502,
                            detail=f"Кинопоиск ответил ошибкой ({response.status_code})")
    data = response.json()
    cache[key] = (time.time(), data)
    return data


@router.get("/filters")
def catalog_filters():
    data = fetch("/api/v2.2/films/filters")
    return {"genres": [{"slug": slug, "name": name.capitalize()} for slug, name in GENRES.items()],
            "countries": data.get("countries", [])}


@router.get("/")
def catalog_page(genre: str, page: int = Query(1, ge=1), media_type: str = "all",
                 country: int | None = None, year: int | None = Query(None, ge=1888, le=2100),
                 sort: str = "rating"):
    if genre not in GENRES or media_type not in ("all", "movie", "series") or sort not in ("rating", "votes", "year"):
        raise HTTPException(status_code=400, detail="Некорректные параметры каталога")
    filters = fetch("/api/v2.2/films/filters")
    genre_id = next((g["id"] for g in filters.get("genres", []) if g.get("genre", "").lower() == GENRES[genre]), None)
    if genre_id is None:
        raise HTTPException(status_code=502, detail="Жанр отсутствует в данных Кинопоиска")
    params = {"genres": genre_id, "page": page, "order": {"rating": "RATING", "votes": "NUM_VOTE", "year": "YEAR"}[sort]}
    if media_type != "all":
        params["type"] = "FILM" if media_type == "movie" else "TV_SERIES"
    if country is not None:
        params["countries"] = country
    if year is not None:
        params.update(yearFrom=year, yearTo=year)
    data = fetch("/api/v2.2/films", params)
    items = [result for item in data.get("items", []) if (result := to_result(item))]
    return {"items": items, "total_pages": data.get("totalPages", 1)}


@router.get("/title/{kinopoisk_id}", response_model=SearchResult)
def catalog_title(kinopoisk_id: int):
    item = fetch(f"/api/v2.2/films/{kinopoisk_id}")
    result = to_result(item)
    if result is None:
        raise HTTPException(status_code=404, detail="Название не найдено")
    if result.media_type == "series" and not result.seasons_count:
        try:
            seasons = fetch(f"/api/v2.2/films/{kinopoisk_id}/seasons")
            result.seasons_count = seasons.get("totalSeasons") or len(seasons.get("items") or []) or None
        except HTTPException:
            pass
    return result


@router.get("/favorites")
def favorite_ids(user: UserOut = Depends(get_current_user)):
    with connect() as db:
        ids = {row["kinopoisk_id"] for row in db.execute("SELECT kinopoisk_id FROM favorites WHERE user_id = ?", (user.id,))}
        for row in db.execute("SELECT payload FROM entries WHERE user_id = ?", (user.id,)):
            item = decode(row["payload"])
            if item.get("is_favorite") and item.get("kinopoisk_id"):
                ids.add(item["kinopoisk_id"])
    return list(ids)


@router.put("/favorites/{kinopoisk_id}", status_code=204)
def add_favorite(kinopoisk_id: int, user: UserOut = Depends(get_current_user)):
    with connect() as db:
        db.execute("INSERT OR IGNORE INTO favorites (user_id, kinopoisk_id) VALUES (?, ?)", (user.id, kinopoisk_id))
        update_entry_favorites(db, user.id, kinopoisk_id, True)


@router.delete("/favorites/{kinopoisk_id}", status_code=204)
def remove_favorite(kinopoisk_id: int, user: UserOut = Depends(get_current_user)):
    with connect() as db:
        db.execute("DELETE FROM favorites WHERE user_id = ? AND kinopoisk_id = ?", (user.id, kinopoisk_id))
        update_entry_favorites(db, user.id, kinopoisk_id, False)


def update_entry_favorites(db, user_id: int, kinopoisk_id: int, value: bool):
    for row in db.execute("SELECT id, payload FROM entries WHERE user_id = ?", (user_id,)).fetchall():
        payload = decode(row["payload"])
        if payload.get("kinopoisk_id") == kinopoisk_id:
            payload["is_favorite"] = value
            db.execute("UPDATE entries SET payload = ? WHERE id = ?", (encode(payload), row["id"]))