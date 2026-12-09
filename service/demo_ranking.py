"""Adapter between the demo API and the evaluated ranker (service/ranking/ranker.py), plus the
cached-link matcher. Scoring and ordering come from rank(); this module only adds what the UI
needs: all fulfillment options, grounded reasons and a product-level trend badge."""

from datetime import timedelta
from math import sqrt
import re

from service.copy.reasons import make_reasons
from service.ranking.ranker import rank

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
    """Rank with the evaluated ranker. Previously gifted items are left out, as checkout refuses them."""
    candidates = [p for p in catalog if p["id"] not in history]
    ranked = rank(candidates, {**request, "need_by": request["need_by"].isoformat()}, hints,
                  history, trends, today.isoformat(), limit=None)
    by_weight = sorted(hints, key=lambda h: SOURCE_WEIGHT[h["source"]] * h["confidence"], reverse=True)
    copy_request = {**request, "need_by": request["need_by"].isoformat()}
    scored = ranked["picks"]
    picks = []
    for item in scored[:3]:
        product = item["product"]
        trend = product_trend(product, trends) if item["score_breakdown"]["interest"] > 0 else None
        pick = {
            "product": product, "fulfillment": item["fulfillment"], "options": options(product, request, today),
            "trend": trend, "trend_label": "Trending, corroborated" if trend else None,
            "score": item["score"], "score_breakdown": item["score_breakdown"],
            "relevant": item["score_breakdown"]["interest"] > 0,
        }
        pick["reasons"] = make_reasons(pick, copy_request, by_weight)
        picks.append(pick)
    matching = sum(1 for item in scored if item["score_breakdown"]["interest"] > 0)
    return {
        "picks": picks, "eligible_count": ranked["eligible_count"],
        "matching_count": matching, "active_hint_count": len(hints),
        "general_fallback": bool(scored and not matching),
        "ranking_source": "ranker", "demo_today": today.isoformat(),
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
