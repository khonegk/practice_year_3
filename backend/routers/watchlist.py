from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from models.entry import MediaType
from models.search import WatchlistItem
from models.user import UserOut
from security import get_current_user

router = APIRouter(prefix="/watchlist", tags=["watchlist"], dependencies=[Depends(get_current_user)])

class WatchlistCreate(BaseModel):
    kinopoisk_id: int
    title: str
    media_type: MediaType
    poster_url: str | None = None
    year: int | None = None

@router.get("/", response_model=list[WatchlistItem])
def get_watchlist(user: UserOut = Depends(get_current_user)):
    from database import connect, decode
    with connect() as db:
        rows = db.execute("SELECT payload FROM watchlist WHERE user_id = ? ORDER BY rowid", (user.id,)).fetchall()
        return [decode(row["payload"]) for row in rows]

@router.post("/", response_model=WatchlistItem)
def add_to_watchlist(item: WatchlistCreate, user: UserOut = Depends(get_current_user)):
    from database import connect, encode
    with connect() as db:
        try:
            db.execute("INSERT INTO watchlist (user_id, kinopoisk_id, payload) VALUES (?, ?, ?)",
                       (user.id, item.kinopoisk_id, encode(item.model_dump())))
        except Exception as error:
            raise HTTPException(status_code=409, detail="Уже добавлено в список") from error
    return WatchlistItem(**item.model_dump())

@router.delete("/{kinopoisk_id}", status_code=204)
def remove_from_watchlist(kinopoisk_id: int, user: UserOut = Depends(get_current_user)):
    from database import connect
    with connect() as db:
        cursor = db.execute("DELETE FROM watchlist WHERE user_id = ? AND kinopoisk_id = ?", (user.id, kinopoisk_id))
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Запись не найдена")