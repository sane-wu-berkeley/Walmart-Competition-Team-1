"""Temporary, deterministic ranker and cached-link matcher for the demo."""

from datetime import timedelta
from math import sqrt
import re

from service.copy.reasons import make_reasons

SOURCE_WEIGHT = {"wish": 1, "manual": 1, "link": 0.8, "social": 0.6}
ALIASES = {
    "photos": "photo", "cameras": "camera", "hikes": "hike", "trails": "trail",
    "backpacks": "backpack", "daypack": "backpack", "pack": "backpack", "prints": "print",
}
STOP = set("a the and for with of to in an on by from is it or this that new gift set system super universal".split())


def tokens(text):
    return {ALIASES.get(word, word) for word in re.findall("[a-z0-9]+", text.lower())}


def options(product, request, today):
    result = []
    for method in ("pickup", "delivery"):
        days = product.get(f"{method}_days")
        if days is None or request["fulfillment"] not in ("either", method):
            continue
        eta = today + timedelta(days=days)
        if eta <= request["need_by"]:
            result.append({"method": method, "eta": eta.isoformat()})
    return result


def exclusion(product, request, history):
    if not product or product["stock"] <= 0:
        return "This sample item is unavailable. Choose another gift."
    if product["price"] > request["budget"]:
        return "This item exceeds your budget. Update the budget before choosing it."
    if product["id"] in history:
        return "This item was previously gifted. Choose another gift."
    return None


def product_trend(product, trends):
    terms = tokens(f'{product["name"]} {product["description"]}')
    for trend in trends:
        topic = tokens(trend["topic"]) - {"set", "kit", "starter", "gift"}
        if (trend["corroborated"] and not trend["illustrative"]
                and trend["category"] == product["category"] and len(topic) >= 2 and topic <= terms):
            return trend
    return None


def recommend(catalog, trends, request, hints, history, today):
    weights = {}
    for hint in hints:
        tag = hint["tag"]
        weight = SOURCE_WEIGHT[hint["source"]] * hint["confidence"]
        weights[tag] = max(weights.get(tag, 0), weight)

    picks = []
    for product in catalog:
        if exclusion(product, request, history):
            continue
        available = options(product, request, today)
        if not available:
            continue
        tags = set(product["tags"])
        terms = tokens(f'{product["name"]} {product["description"]}')
        matched = {tag for tag in weights if tag in tags or (
            tag.startswith("brand:") and tag[6:].lower() in terms)}
        shared = sum(weights[tag] for tag in sorted(matched))
        manual = tags.intersection(request["interests"])
        relevant = bool(manual or matched)
        trend = product_trend(product, trends) if relevant else None
        score = (3 * shared + 2 * len(manual) + product["rating"] / 50
                 + 0.1 * (request["occasion"] in product["occasions"])
                 + 0.15 * (trend["trend_strength"] if trend else 0))
        pick = {
            "product": product, "fulfillment": available[0], "options": available,
            "trend": trend, "trend_label": "Trending, corroborated" if trend else None,
            "score": round(score, 6), "relevant": relevant,
        }
        evidence = sorted(
            (hint for hint in hints if hint["tag"] in matched),
            key=lambda hint: SOURCE_WEIGHT[hint["source"]] * hint["confidence"],
            reverse=True,
        )
        copy_request = {**request, "need_by": request["need_by"].isoformat(), "interests": sorted(manual)}
        pick["reasons"] = make_reasons(pick, copy_request, evidence)
        picks.append(pick)

    picks.sort(key=lambda pick: (-pick["score"], pick["product"]["id"]))
    matching = [pick for pick in picks if pick["relevant"]]
    return {
        "picks": (matching or picks)[:3], "eligible_count": len(picks),
        "matching_count": len(matching), "active_hint_count": len(hints),
        "general_fallback": bool(picks and not matching),
        "ranking_source": "python-demo-heuristic", "demo_today": today.isoformat(),
    }


def match_link(link, catalog):
    query = tokens(f'{link["title"]} {link["description"]}') - STOP
    best = None
    for product in catalog:
        terms = tokens(f'{product["name"]} {product["description"]}') - STOP
        overlap = len(query & terms)
        if overlap < 3:
            continue
        similarity = overlap / sqrt(len(query) * len(terms))
        if similarity >= 0.33 and (best is None or similarity > best["similarity"]):
            best = {"product": product, "similarity": similarity}
    return best
