from concurrent.futures import ThreadPoolExecutor
import base64
import binascii
import time
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from database import connect, decode
from models.profile import ProfileFavorites, ProfileOut, ProfilePerson, ProfileUpdate
from models.search import WatchlistItem
from models.user import UserOut
from routers.catalog import fetch
from routers.entries import with_favorite
from routers.search import to_result
from security import get_current_user

router = APIRouter(prefix="/profiles", tags=["profiles"])

def find_profile(db, username: str):
    row = db.execute(
        "SELECT u.id, u.username, u.full_name, COALESCE(p.bio, '') AS bio, p.avatar_url, p.cover_url "
        "FROM users u LEFT JOIN user_profiles p ON p.user_id = u.id WHERE u.username = ? COLLATE NOCASE",
        (username,),
    ).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="Профиль не найден")
    return row

def person(row):
    return {key: row[key] for key in ("username", "full_name", "avatar_url")}

def decode_cover(data: str):
    header, separator, encoded = data.partition(",")
    media_types = {
        "data:image/png;base64": "image/png",
        "data:image/jpeg;base64": "image/jpeg",
        "data:image/webp;base64": "image/webp",
    }
    media_type = media_types.get(header)
    if not separator or not media_type:
        raise HTTPException(status_code=400, detail="Выберите PNG, JPEG или WebP")
    try:
        image = base64.b64decode(encoded, validate=True)
    except (ValueError, binascii.Error):
        raise HTTPException(status_code=400, detail="Не удалось прочитать изображение")
    signatures = {
        "image/png": image.startswith(bytes.fromhex("89504e470d0a1a0a")),
        "image/jpeg": image.startswith(b"\xff\xd8\xff"),
        "image/webp": image.startswith(b"RIFF") and image[8:12] == b"WEBP",
    }
    if len(image) > 8 * 1024 * 1024 or not signatures[media_type]:
        raise HTTPException(status_code=400, detail="Некорректное изображение или размер больше 8 МБ")
    return image, media_type

@router.get("/", response_model=list[ProfilePerson])
def search_profiles(q: str = Query("", max_length=60)):
    with connect() as db:
        rows = db.execute(
            "SELECT u.username, u.full_name, p.avatar_url FROM users u "
            "LEFT JOIN user_profiles p ON p.user_id = u.id "
            "WHERE u.username LIKE ? OR u.full_name LIKE ? ORDER BY u.full_name LIMIT 30",
            (f"%{q.strip()}%", f"%{q.strip()}%"),
        ).fetchall()
        return [person(row) for row in rows]

@router.patch("/me", status_code=204)
def update_profile(data: ProfileUpdate, user: UserOut = Depends(get_current_user)):
    cover = data.cover_url
    image = decode_cover(data.cover_data) if data.cover_data else None
    avatar_image = decode_cover(data.avatar_data) if data.avatar_data else None
    avatar_source = decode_cover(data.avatar_source) if data.avatar_source else None
    if bool(avatar_image) != bool(avatar_source):
        raise HTTPException(status_code=400, detail="Для аватара нужны изображение и оригинал")
    if avatar_image and avatar_image[1] != "image/png":
        raise HTTPException(status_code=400, detail="Аватар должен быть в формате PNG")
    if image or data.remove_cover:
        cover = None
    name = data.full_name.strip()
    if len(name) < 2:
        raise HTTPException(status_code=400, detail="Укажите имя")
    with connect() as db:
        previous = db.execute("SELECT avatar_url FROM user_profiles WHERE user_id = ?", (user.id,)).fetchone()
        avatar_url = data.avatar_url
        if previous and previous["avatar_url"] and previous["avatar_url"].startswith("/profiles/") and not avatar_url:
            avatar_url = previous["avatar_url"]
        if data.remove_avatar:
            avatar_url = None
            db.execute("DELETE FROM profile_avatars WHERE user_id = ?", (user.id,))
        elif avatar_image and avatar_source:
            revision = time.time_ns()
            avatar_url = f"/profiles/{user.username}/avatar?v={revision}"
            db.execute(
                "INSERT INTO profile_avatars (user_id, image, source, source_type, crop_x, crop_y, zoom, rotation, revision) "
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET "
                "image=excluded.image, source=excluded.source, source_type=excluded.source_type, "
                "crop_x=excluded.crop_x, crop_y=excluded.crop_y, zoom=excluded.zoom, "
                "rotation=excluded.rotation, revision=excluded.revision",
                (user.id, avatar_image[0], avatar_source[0], avatar_source[1], data.avatar_crop_x,
                 data.avatar_crop_y, data.avatar_zoom, data.avatar_rotation, revision),
            )
        db.execute("UPDATE users SET full_name = ? WHERE id = ?", (name, user.id))
        db.execute(
            "INSERT INTO user_profiles (user_id, bio, avatar_url, cover_url) VALUES (?, ?, ?, ?) "
            "ON CONFLICT(user_id) DO UPDATE SET bio=excluded.bio, avatar_url=excluded.avatar_url, cover_url=excluded.cover_url",
            (user.id, data.bio.strip(), avatar_url, cover),
        )
        if data.remove_cover:
            db.execute("DELETE FROM profile_covers WHERE user_id = ?", (user.id,))
        elif image:
            db.execute(
                "INSERT INTO profile_covers (user_id, image, media_type, revision) VALUES (?, ?, ?, ?) "
                "ON CONFLICT(user_id) DO UPDATE SET image=excluded.image, media_type=excluded.media_type, revision=excluded.revision",
                (user.id, image[0], image[1], time.time_ns()),
            )
        db.execute(
            "INSERT INTO profile_cover_settings (user_id, position_x, position_y, zoom) VALUES (?, ?, ?, ?) "
            "ON CONFLICT(user_id) DO UPDATE SET position_x=excluded.position_x, position_y=excluded.position_y, zoom=excluded.zoom",
            (user.id, data.cover_position_x, data.cover_position_y, data.cover_zoom),
        )

@router.get("/{username}", response_model=ProfileOut)
def get_profile(username: str):
    with connect() as db:
        row = find_profile(db, username)
        user_id = row["id"]
        cover = db.execute("SELECT revision FROM profile_covers WHERE user_id = ?", (user_id,)).fetchone()
        settings = db.execute("SELECT position_x, position_y, zoom FROM profile_cover_settings WHERE user_id = ?",
                              (user_id,)).fetchone()
        avatar = db.execute("SELECT crop_x, crop_y, zoom, rotation FROM profile_avatars WHERE user_id = ?",
                            (user_id,)).fetchone()
        counts = db.execute(
            "SELECT (SELECT COUNT(*) FROM follows WHERE followed_id = ?) AS followers, "
            "(SELECT COUNT(*) FROM follows WHERE follower_id = ?) AS following", (user_id, user_id),
        ).fetchone()
        entries = [with_favorite(db, user_id, {**decode(item["payload"]), "id": item["id"]})
                   for item in db.execute("SELECT id, payload FROM entries WHERE user_id = ?", (user_id,)).fetchall()]
        entries.sort(key=lambda item: (item.get("watched_at") or "", item["id"]), reverse=True)
        watchlist = [decode(item["payload"]) for item in db.execute(
            "SELECT payload FROM watchlist WHERE user_id = ? ORDER BY rowid DESC", (user_id,)).fetchall()]
        favorites = {item["kinopoisk_id"] for item in db.execute(
            "SELECT kinopoisk_id FROM favorites WHERE user_id = ?", (user_id,)).fetchall()}
        for item in watchlist:
            if item.get("kinopoisk_id", 0) > 0:
                item["is_favorite"] = item["kinopoisk_id"] in favorites
        return {**person(row), "bio": row["bio"],
                "cover_url": f"/profiles/{row['username']}/cover?v={cover['revision']}" if cover else row["cover_url"],
                "cover_position_x": settings["position_x"] if settings else 50,
                "cover_position_y": settings["position_y"] if settings else 50,
                "cover_zoom": settings["zoom"] if settings else 1,
                "avatar_crop_x": avatar["crop_x"] if avatar else 0,
                "avatar_crop_y": avatar["crop_y"] if avatar else 0,
                "avatar_zoom": avatar["zoom"] if avatar else 1,
                "avatar_rotation": avatar["rotation"] if avatar else 0,
                "followers_count": counts["followers"], "following_count": counts["following"],
                "entries": entries, "watchlist": watchlist}

@router.get("/{username}/cover")
def profile_cover(username: str):
    with connect() as db:
        user_id = find_profile(db, username)["id"]
        cover = db.execute("SELECT image, media_type FROM profile_covers WHERE user_id = ?", (user_id,)).fetchone()
        if not cover:
            raise HTTPException(status_code=404, detail="Обложка не найдена")
        return Response(content=cover["image"], media_type=cover["media_type"], headers={"Cache-Control": "no-cache"})

@router.get("/me/avatar-source")
def avatar_source(user: UserOut = Depends(get_current_user)):
    with connect() as db:
        avatar = db.execute("SELECT source, source_type FROM profile_avatars WHERE user_id = ?", (user.id,)).fetchone()
        if not avatar:
            raise HTTPException(status_code=404, detail="Оригинал аватара не найден")
        return Response(content=avatar["source"], media_type=avatar["source_type"], headers={"Cache-Control": "no-store"})

@router.get("/{username}/avatar")
def profile_avatar(username: str):
    with connect() as db:
        user_id = find_profile(db, username)["id"]
        avatar = db.execute("SELECT image FROM profile_avatars WHERE user_id = ?", (user_id,)).fetchone()
        if not avatar:
            raise HTTPException(status_code=404, detail="Аватар не найден")
        return Response(content=avatar["image"], media_type="image/png", headers={"Cache-Control": "no-cache"})

@router.get("/{username}/favorites", response_model=ProfileFavorites)
def profile_favorites(username: str, offset: int = Query(0, ge=0)):
    with connect() as db:
        user_id = find_profile(db, username)["id"]
        ids = [row["kinopoisk_id"] for row in db.execute(
            "SELECT kinopoisk_id FROM favorites WHERE user_id = ? ORDER BY rowid DESC", (user_id,)).fetchall()]
        saved = {}
        for table in ("entries", "watchlist"):
            for row in db.execute(f"SELECT payload FROM {table} WHERE user_id = ?", (user_id,)).fetchall():
                item = decode(row["payload"])
                if item.get("kinopoisk_id"):
                    saved[item["kinopoisk_id"]] = item
    def resolve(kp_id):
        item = saved.get(kp_id)
        if item is None:
            try:
                result = to_result(fetch(f"/api/v2.2/films/{kp_id}"))
                item = result.model_dump() if result else None
            except HTTPException:
                item = None
        return WatchlistItem(**{**item, "is_favorite": True}) if item else None

    with ThreadPoolExecutor(max_workers=4) as executor:
        resolved = list(executor.map(resolve, ids[offset:offset + 8]))
    items = [item for item in resolved if item is not None]
    unavailable = len(resolved) - len(items)
    next_offset = offset + 8 if offset + 8 < len(ids) else None
    return ProfileFavorites(items=items, next_offset=next_offset, unavailable=unavailable)

@router.get("/{username}/relationship")
def relationship(username: str, user: UserOut = Depends(get_current_user)):
    with connect() as db:
        target = find_profile(db, username)
        row = db.execute("SELECT 1 FROM follows WHERE follower_id = ? AND followed_id = ?",
                         (user.id, target["id"])).fetchone()
        return {"following": row is not None}

@router.put("/{username}/follow", status_code=204)
def follow(username: str, user: UserOut = Depends(get_current_user)):
    with connect() as db:
        target = find_profile(db, username)
        if target["id"] == user.id:
            raise HTTPException(status_code=400, detail="Нельзя подписаться на себя")
        db.execute("INSERT OR IGNORE INTO follows (follower_id, followed_id) VALUES (?, ?)", (user.id, target["id"]))

@router.delete("/{username}/follow", status_code=204)
def unfollow(username: str, user: UserOut = Depends(get_current_user)):
    with connect() as db:
        target = find_profile(db, username)
        db.execute("DELETE FROM follows WHERE follower_id = ? AND followed_id = ?", (user.id, target["id"]))

@router.get("/{username}/followers", response_model=list[ProfilePerson])
def followers(username: str, offset: int = Query(0, ge=0)):
    with connect() as db:
        target = find_profile(db, username)
        rows = db.execute(
            "SELECT u.username, u.full_name, p.avatar_url FROM follows f JOIN users u ON u.id = f.follower_id "
            "LEFT JOIN user_profiles p ON p.user_id = u.id WHERE f.followed_id = ? "
            "ORDER BY u.username LIMIT 50 OFFSET ?", (target["id"], offset),
        ).fetchall()
        return [person(row) for row in rows]

@router.get("/{username}/following", response_model=list[ProfilePerson])
def following(username: str, offset: int = Query(0, ge=0)):
    with connect() as db:
        target = find_profile(db, username)
        rows = db.execute(
            "SELECT u.username, u.full_name, p.avatar_url FROM follows f JOIN users u ON u.id = f.followed_id "
            "LEFT JOIN user_profiles p ON p.user_id = u.id WHERE f.follower_id = ? "
            "ORDER BY u.username LIMIT 50 OFFSET ?", (target["id"], offset),
        ).fetchall()
        return [person(row) for row in rows]