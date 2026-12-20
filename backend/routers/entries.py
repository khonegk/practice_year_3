from fastapi import APIRouter, Depends, HTTPException
from database import connect, decode, encode
from models.entry import EntryCreate, EntryOut, EntryUpdate
from models.user import UserOut
from security import get_current_user

router = APIRouter(prefix="/entries", tags=["entries"], dependencies=[Depends(get_current_user)])

@router.get("/", response_model=list[EntryOut])
def get_entries(user: UserOut = Depends(get_current_user)):
    with connect() as db:
        rows = db.execute("SELECT id, payload FROM entries WHERE user_id = ? ORDER BY id", (user.id,)).fetchall()
        return [{**decode(row["payload"]), "id": row["id"]} for row in rows]

@router.post("/", response_model=EntryOut)
def create_entry(data: EntryCreate, user: UserOut = Depends(get_current_user)):
    with connect() as db:
        cursor = db.execute("INSERT INTO entries (user_id, payload) VALUES (?, ?)", (user.id, encode(data.model_dump())))
        return {**data.model_dump(), "id": cursor.lastrowid}

@router.get("/{entry_id}", response_model=EntryOut)
def get_entry(entry_id: int, user: UserOut = Depends(get_current_user)):
    with connect() as db:
        row = db.execute("SELECT id, payload FROM entries WHERE id = ? AND user_id = ?", (entry_id, user.id)).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Запись не найдена")
        return {**decode(row["payload"]), "id": row["id"]}

@router.patch("/{entry_id}", response_model=EntryOut)
def update_entry(entry_id: int, data: EntryUpdate, user: UserOut = Depends(get_current_user)):
    with connect() as db:
        row = db.execute("SELECT payload FROM entries WHERE id = ? AND user_id = ?", (entry_id, user.id)).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Запись не найдена")
        payload = {**decode(row["payload"]), **data.model_dump(exclude_unset=True)}
        db.execute("UPDATE entries SET payload = ? WHERE id = ?", (encode(payload), entry_id))
        return {**payload, "id": entry_id}

@router.delete("/{entry_id}", status_code=204)
def delete_entry(entry_id: int, user: UserOut = Depends(get_current_user)):
    with connect() as db:
        cursor = db.execute("DELETE FROM entries WHERE id = ? AND user_id = ?", (entry_id, user.id))
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Запись не найдена")