from pydantic import BaseModel, Field, field_validator
from urllib.parse import urlparse
from models.entry import EntryOut
from models.search import WatchlistItem

class ProfilePerson(BaseModel):
    username: str
    full_name: str
    avatar_url: str | None = None

class ProfileOut(ProfilePerson):
    bio: str = ""
    cover_url: str | None = None
    cover_position_x: float = 50
    cover_position_y: float = 50
    cover_zoom: float = 1
    avatar_crop_x: float = 0
    avatar_crop_y: float = 0
    avatar_zoom: float = 1
    avatar_rotation: float = 0
    followers_count: int
    following_count: int
    entries: list[EntryOut]
    watchlist: list[WatchlistItem]

class ProfileFavorites(BaseModel):
    items: list[WatchlistItem]
    next_offset: int | None
    unavailable: int = 0

class ProfileUpdate(BaseModel):
    full_name: str = Field(min_length=2, max_length=60)
    bio: str = Field(default="", max_length=240)
    avatar_url: str | None = Field(default=None, max_length=2048)
    avatar_data: str | None = Field(default=None, max_length=11200000)
    avatar_source: str | None = Field(default=None, max_length=11200000)
    remove_avatar: bool = False
    avatar_crop_x: float = Field(default=0, ge=-100, le=100)
    avatar_crop_y: float = Field(default=0, ge=-100, le=100)
    avatar_zoom: float = Field(default=1, ge=1, le=4)
    avatar_rotation: float = Field(default=0, ge=-180, le=180)
    cover_url: str | None = Field(default=None, max_length=2048)
    cover_data: str | None = Field(default=None, max_length=11200000)
    remove_cover: bool = False
    cover_position_x: float = Field(default=50, ge=0, le=100)
    cover_position_y: float = Field(default=50, ge=0, le=100)
    cover_zoom: float = Field(default=1, ge=1, le=3)

    @field_validator("avatar_url", "cover_url")
    @classmethod
    def image_url(cls, value: str | None) -> str | None:
        if not value:
            return None
        parsed = urlparse(value)
        if parsed.scheme not in ("http", "https") or not parsed.netloc:
            raise ValueError("Укажите ссылку на изображение с http или https")
        return value