from __future__ import annotations
import re

BRANDS = [
    "Fujifilm", "Canon", "Sony", "Nikon",
    "Apple", "Samsung", "Nike", "Adidas",
    "LEGO", "Nintendo"
]


def _normalized(text: str) -> str:
    return " " + " ".join(re.findall(r"\b\w+\b", text.casefold())) + " "


def read_hints(text: str, source: str, source_id: str,
               interests: dict) -> list[dict]:

    if source not in ("wish", "link"):
        return []

    normalized = _normalized(text)
    tags = []

    confidence = 0.9 if source == "wish" else 0.8

    if source == "wish":
        evidence = f"Saved wish: {text}"
    else:
        evidence = f"Linked page: {text.splitlines()[0]}" if text.strip() else ""

    for interest, synonyms in interests.items():
        if any(_normalized(term) in normalized for term in synonyms):
            tags.append(interest)

    for brand in BRANDS:
        if _normalized(brand) in normalized:
            tags.append(f"brand:{brand}")

    return [
        {
            "tag": tag,
            "source": source,
            "source_id": source_id,
            "evidence": evidence,
            "confidence": confidence,
            "hidden": False
        }
        for tag in dict.fromkeys(tags)
    ]


def read_social(feed: dict, interests: dict,
                min_posts: int = 2) -> list[dict]:

    posts = feed.get("posts", [])
    total_posts = len(posts)

    if total_posts == 0:
        return []

    tags = []

    for interest, synonyms in interests.items():
        matches = 0
        keywords = {_normalized(term) for term in synonyms}

        for post in posts:
            text = " ".join([
                post.get("caption", ""),
                " ".join(post.get("hashtags", []))
            ])

            normalized = _normalized(text)

            if any(keyword in normalized for keyword in keywords):
                matches += 1

        if matches >= min_posts:
            confidence = min(
                0.9, 0.3 + matches / total_posts
            )

            tags.append({
                "tag": interest,
                "source": "social",
                "source_id": feed.get("recipient_id"),
                "evidence": (
                    f"{matches} of {total_posts} recent posts "
                    f"mention {interest}"
                ),
                "confidence": round(confidence, 2),
                "hidden": False
            })

    return tags
