from pydantic import BaseModel, Field
from models.entry import MediaType

class SearchResult(BaseModel):
    kinopoisk_id: int
    imdb_id: str | None = None
    title: str
    original_title: str | None = None
    description: str | None = None
    duration: int | None = None
    seasons_count: int | None = None
    year: int | None = None
    media_type: MediaType
    poster_url: str | None = None
    rating_kinopoisk: float | None = None
    rating_imdb: float | None = None
    genres: list[str] = Field(default_factory=list)
    countries: list[str] = Field(default_factory=list)

class TitleDetails(BaseModel):
    description: str | None = None
    slogan: str | None = None
    year: int | None = None
    duration: int | None = None
    seasons_count: int | None = None
    genres: list[str] = Field(default_factory=list)
    countries: list[str] = Field(default_factory=list)

class WatchlistItem(BaseModel):
    kinopoisk_id: int
    title: str
    media_type: str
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
    is_favorite: bool = False