from fastapi import APIRouter, Depends, HTTPException
from database import connect, decode, encode
from library import same_title
from models.entry import EntryCreate, EntryOut, EntryUpdate
from models.user import UserOut
from security import get_current_user

router = APIRouter(prefix="/entries", tags=["entries"], dependencies=[Depends(get_current_user)])

def with_favorite(db, user_id: int, payload: dict):
    kp_id = payload.get("kinopoisk_id")
    if kp_id and db.execute("SELECT 1 FROM favorites WHERE user_id = ? AND kinopoisk_id = ?", (user_id, kp_id)).fetchone():
        payload["is_favorite"] = True
    return payload

@router.get("/", response_model=list[EntryOut])
def get_entries(user: UserOut = Depends(get_current_user)):
    with connect() as db:
        rows = db.execute("SELECT id, payload FROM entries WHERE user_id = ? ORDER BY id", (user.id,)).fetchall()
        return [with_favorite(db, user.id, {**decode(row["payload"]), "id": row["id"]}) for row in rows]

@router.post("/", response_model=EntryOut)
def create_entry(data: EntryCreate, user: UserOut = Depends(get_current_user)):
    with connect() as db:
        db.execute("BEGIN IMMEDIATE")
        payload = data.model_dump(exclude={"watchlist_id"})
        candidate = {**payload}
        kp_id = data.kinopoisk_id
        if kp_id is not None and kp_id <= 0:
            raise HTTPException(status_code=400, detail="Некорректный номер фильма")
        for row in db.execute("SELECT payload FROM entries WHERE user_id = ?", (user.id,)):
            if same_title(candidate, decode(row["payload"])):
                raise HTTPException(status_code=409, detail="Уже в просмотренных")
        wanted_id = None
        for row in db.execute("SELECT kinopoisk_id, payload FROM watchlist WHERE user_id = ?", (user.id,)):
            if same_title(candidate, decode(row["payload"])):
                if wanted_id is not None:
                    raise HTTPException(status_code=409, detail="Найдено несколько совпадений в списке")
                wanted_id = row["kinopoisk_id"]
        if data.watchlist_id is not None:
            if wanted_id != data.watchlist_id:
                raise HTTPException(status_code=409, detail="Запись в списке изменилась")
        if data.is_favorite and data.kinopoisk_id:
            db.execute("INSERT OR IGNORE INTO favorites (user_id, kinopoisk_id) VALUES (?, ?)", (user.id, data.kinopoisk_id))
        payload = with_favorite(db, user.id, payload)
        cursor = db.execute("INSERT INTO entries (user_id, payload) VALUES (?, ?)", (user.id, encode(payload)))
        if wanted_id is not None:
            db.execute("DELETE FROM watchlist WHERE user_id = ? AND kinopoisk_id = ?", (user.id, wanted_id))
        return {**payload, "id": cursor.lastrowid}

@router.get("/{entry_id}", response_model=EntryOut)
def get_entry(entry_id: int, user: UserOut = Depends(get_current_user)):
    with connect() as db:
        row = db.execute("SELECT id, payload FROM entries WHERE id = ? AND user_id = ?", (entry_id, user.id)).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Запись не найдена")
        return with_favorite(db, user.id, {**decode(row["payload"]), "id": row["id"]})

@router.patch("/{entry_id}", response_model=EntryOut)
def update_entry(entry_id: int, data: EntryUpdate, user: UserOut = Depends(get_current_user)):
    with connect() as db:
        row = db.execute("SELECT payload FROM entries WHERE id = ? AND user_id = ?", (entry_id, user.id)).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Запись не найдена")
        payload = {**decode(row["payload"]), **data.model_dump(exclude_unset=True)}
        if data.is_favorite is not None and payload.get("kinopoisk_id"):
            kp_id = payload["kinopoisk_id"]
            if data.is_favorite:
                db.execute("INSERT OR IGNORE INTO favorites (user_id, kinopoisk_id) VALUES (?, ?)", (user.id, kp_id))
            else:
                db.execute("DELETE FROM favorites WHERE user_id = ? AND kinopoisk_id = ?", (user.id, kp_id))
            for other in db.execute("SELECT id, payload FROM entries WHERE user_id = ?", (user.id,)).fetchall():
                other_payload = decode(other["payload"])
                if other_payload.get("kinopoisk_id") == kp_id:
                    other_payload["is_favorite"] = data.is_favorite
                    db.execute("UPDATE entries SET payload = ? WHERE id = ?", (encode(other_payload), other["id"]))
        db.execute("UPDATE entries SET payload = ? WHERE id = ?", (encode(payload), entry_id))
        return with_favorite(db, user.id, {**payload, "id": entry_id})

@router.delete("/{entry_id}", status_code=204)
def delete_entry(entry_id: int, user: UserOut = Depends(get_current_user)):
    with connect() as db:
        cursor = db.execute("DELETE FROM entries WHERE id = ? AND user_id = ?", (entry_id, user.id))
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Запись не найдена")