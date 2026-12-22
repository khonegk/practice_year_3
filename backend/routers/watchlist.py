from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from models.entry import MediaType
from models.search import WatchlistItem
from models.user import UserOut
from database import connect, decode, encode
from library import same_title
from security import get_current_user

router = APIRouter(prefix="/watchlist", tags=["watchlist"], dependencies=[Depends(get_current_user)])

class WatchlistCreate(BaseModel):
    kinopoisk_id: int
    title: str
    media_type: MediaType
    poster_url: str | None = None
    year: int | None = None
    genres: list[str] = Field(default_factory=list)
    countries: list[str] = Field(default_factory=list)
    imdb_id: str | None = None
    description: str | None = None
    duration: int | None = None
    seasons_count: int | None = None
    rating_kinopoisk: float | None = None
    rating_imdb: float | None = None

class WatchlistFavorite(BaseModel):
    is_favorite: bool

@router.get("/", response_model=list[WatchlistItem])
def get_watchlist(user: UserOut = Depends(get_current_user)):
    with connect() as db:
        rows = db.execute("SELECT payload FROM watchlist WHERE user_id = ? ORDER BY rowid", (user.id,)).fetchall()
        favorites = {row["kinopoisk_id"] for row in db.execute(
            "SELECT kinopoisk_id FROM favorites WHERE user_id = ?", (user.id,))}
        items = [decode(row["payload"]) for row in rows]
        for item in items:
            if item.get("kinopoisk_id", 0) > 0:
                item["is_favorite"] = item["kinopoisk_id"] in favorites
        return items

@router.post("/", response_model=WatchlistItem)
def add_to_watchlist(item: WatchlistCreate, user: UserOut = Depends(get_current_user)):
    with connect() as db:
        if item.kinopoisk_id <= 0:
            raise HTTPException(status_code=400, detail="Некорректный номер фильма")
        db.execute("BEGIN IMMEDIATE")
        for row in db.execute("SELECT payload FROM entries WHERE user_id = ?", (user.id,)):
            if same_title(item.model_dump(), decode(row["payload"])):
                raise HTTPException(status_code=409, detail="Уже в просмотренных. Перенесите запись из списка просмотров")
        for row in db.execute("SELECT payload FROM watchlist WHERE user_id = ?", (user.id,)):
            if same_title(item.model_dump(), decode(row["payload"])):
                raise HTTPException(status_code=409, detail="Уже добавлено в список")
        try:
            db.execute("INSERT INTO watchlist (user_id, kinopoisk_id, payload) VALUES (?, ?, ?)",
                       (user.id, item.kinopoisk_id, encode(item.model_dump())))
        except Exception as error:
            raise HTTPException(status_code=409, detail="Уже добавлено в список") from error
    return WatchlistItem(**item.model_dump())

@router.post("/from-entry/{entry_id}", response_model=WatchlistItem)
def move_entry_to_watchlist(entry_id: int, user: UserOut = Depends(get_current_user)):
    with connect() as db:
        db.execute("BEGIN IMMEDIATE")
        row = db.execute("SELECT payload FROM entries WHERE id = ? AND user_id = ?", (entry_id, user.id)).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Просмотр не найден")
        entry = decode(row["payload"])
        if entry.get("kinopoisk_id"):
            entry["is_favorite"] = bool(db.execute(
                "SELECT 1 FROM favorites WHERE user_id = ? AND kinopoisk_id = ?",
                (user.id, entry["kinopoisk_id"])).fetchone())
        for wanted in db.execute("SELECT payload FROM watchlist WHERE user_id = ?", (user.id,)):
            if same_title(entry, decode(wanted["payload"])):
                raise HTTPException(status_code=409, detail="Уже добавлено в список «Хочу посмотреть»")
        for other in db.execute("SELECT id, payload FROM entries WHERE user_id = ? AND id != ?", (user.id, entry_id)):
            if same_title(entry, decode(other["payload"])):
                raise HTTPException(status_code=409, detail="Найден другой просмотр этого фильма или сериала")
        kp_id = entry.get("kinopoisk_id") or -entry_id
        item = WatchlistItem(kinopoisk_id=kp_id, title=entry["title"], media_type=entry["media_type"],
                             poster_url=entry.get("poster_url"), year=entry.get("year"),
                             genres=entry.get("genres") or [], countries=entry.get("countries") or [],
                             **{key: entry.get(key) for key in ("imdb_id", "description", "duration",
                                "seasons_count", "rating_kinopoisk", "rating_imdb")},
                             is_favorite=entry.get("is_favorite", False))
        db.execute("INSERT INTO watchlist (user_id, kinopoisk_id, payload) VALUES (?, ?, ?)",
                   (user.id, kp_id, encode(item.model_dump())))
        db.execute("DELETE FROM entries WHERE id = ? AND user_id = ?", (entry_id, user.id))
        return item

@router.patch("/{kinopoisk_id}/favorite", status_code=204)
def set_manual_favorite(kinopoisk_id: int, data: WatchlistFavorite, user: UserOut = Depends(get_current_user)):
    if kinopoisk_id >= 0:
        raise HTTPException(status_code=400, detail="Для фильма из каталога используйте список любимых")
    with connect() as db:
        row = db.execute("SELECT payload FROM watchlist WHERE user_id = ? AND kinopoisk_id = ?",
                         (user.id, kinopoisk_id)).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Запись не найдена")
        payload = decode(row["payload"])
        payload["is_favorite"] = data.is_favorite
        db.execute("UPDATE watchlist SET payload = ? WHERE user_id = ? AND kinopoisk_id = ?",
                   (encode(payload), user.id, kinopoisk_id))

@router.delete("/{kinopoisk_id}", status_code=204)
def remove_from_watchlist(kinopoisk_id: int, user: UserOut = Depends(get_current_user)):
    from database import connect
    with connect() as db:
        cursor = db.execute("DELETE FROM watchlist WHERE user_id = ? AND kinopoisk_id = ?", (user.id, kinopoisk_id))
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Запись не найдена")