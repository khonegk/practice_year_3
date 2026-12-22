def same_title(left: dict, right: dict) -> bool:
    left_id = left.get("kinopoisk_id") or 0
    right_id = right.get("kinopoisk_id") or 0
    if left_id > 0 and right_id > 0:
        return left_id == right_id
    normalize = lambda value: " ".join((value or "").casefold().split())
    return (
        left.get("media_type") == right.get("media_type")
        and normalize(left.get("title")) == normalize(right.get("title"))
        and (not left.get("year") or not right.get("year") or left["year"] == right["year"])
    )
