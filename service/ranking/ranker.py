"""Gift ranker (BUILD_GUIDE section 7, role 7).

rank() filters on budget, stock and arrival date, then scores what is left:
    score = W_INTEREST*interest + W_RATING_VALUE*rating_value + W_TREND*trend - W_HISTORY*penalty
Hint tags arrive already filtered by consent.get_hints(); this module never reads consent.
"""
import re
from datetime import date, timedelta

SOURCE_WEIGHT = {"manual": 1.0, "wish": 1.0, "link": 0.8, "social": 0.6}
WEIGHTS = {"interest": 0.5, "rating_value": 0.2, "trend": 0.2, "history": 0.1}

TREND_LABEL = "Trending, corroborated"
TREND_LABEL_SINGLE = "Trending"


def _words(text):
    """Lowercase word set with a light plural strip so 'cameras' matches 'camera'."""
    out = set()
    for w in re.findall(r"[a-z0-9]+", (text or "").lower()):
        out.add(w)
        if len(w) > 3 and w.endswith("s"):
            out.add(w[:-1])
    return out


def _term_matches(term, product, words):
    """A term is found in the product's tags, name or description."""
    if term.startswith("brand:"):
        return bool(_words(term[6:]) and _words(term[6:]) <= words)
    t = term.lower()
    if t in (x.lower() for x in product.get("tags", [])):
        return True
    return bool(_words(t) and _words(t) <= words)


def fulfillment_options(product, need_by, today, preferred="either"):
    """Pickup and/or delivery paths that arrive on or before need_by. Pickup first."""
    options = []
    for method in ("pickup", "delivery"):
        days = product.get(f"{method}_days")
        if days is None or preferred not in ("either", method):
            continue
        eta = today + timedelta(days=days)
        if eta <= need_by:
            options.append({"method": method, "eta": eta.isoformat()})
    return options


def history_penalty(product, history_ids, by_id):
    """1 if gifted before, 0.5 if same category as a past gift, else 0."""
    if product["id"] in history_ids:
        return 1.0
    past_categories = {by_id[i]["category"] for i in history_ids if i in by_id}
    return 0.5 if product["category"] in past_categories else 0.0


def trend_for(product, trends):
    """Strongest trend in the product's category (illustrative inputs are ignored)."""
    best = None
    for t in trends:
        if t.get("illustrative") or t["category"] != product["category"]:
            continue
        if best is None or t["trend_strength"] > best["trend_strength"]:
            best = t
    return best


def rank(products, request, hint_tags, history_ids, trends, today, limit=3):
    today_d = date.fromisoformat(today)
    need_by = date.fromisoformat(str(request["need_by"]))
    budget = float(request["budget"])
    preferred = request.get("fulfillment", "either")
    by_id = {p["id"]: p for p in products}
    history_ids = set(history_ids or [])

    # Query terms: giver-typed interests count 1.0; a hint tag counts SOURCE_WEIGHT * confidence.
    term_weight, term_tags = {}, {}
    for term in request.get("interests", []):
        term_weight[term] = 1.0
    for tag in hint_tags:
        w = SOURCE_WEIGHT[tag["source"]] * tag["confidence"]
        term_weight.setdefault(tag["tag"], 0.0)
        if w > term_weight[tag["tag"]] and term_weight[tag["tag"]] != 1.0:
            term_weight[tag["tag"]] = w
        term_tags.setdefault(tag["tag"], []).append(tag)

    eligible = []
    for p in products:
        if p["price"] > budget or p["stock"] <= 0:
            continue
        options = fulfillment_options(p, need_by, today_d, preferred)
        if not options:
            continue
        eligible.append((p, options))

    scored = []
    for p, options in eligible:
        words = _words(f'{p["name"]} {p["description"]} {p["category"]}')
        matched = [t for t in term_weight if _term_matches(t, p, words)]
        interest = min(1.0, sum(term_weight[t] for t in matched) / len(term_weight)) if term_weight else 0.0
        rating_value = 0.5 * p["rating"] / 5 + 0.5 * (1 - p["price"] / budget)
        trend = trend_for(p, trends)
        trend_strength = trend["trend_strength"] if trend else 0.0
        penalty = history_penalty(p, history_ids, by_id)
        score = (WEIGHTS["interest"] * interest + WEIGHTS["rating_value"] * rating_value
                 + WEIGHTS["trend"] * trend_strength - WEIGHTS["history"] * penalty)
        # hint tags whose own term matched this product (giver-typed term of same name wins the weight)
        used = [t["id"] for term in matched for t in term_tags.get(term, [])]
        label = None
        if trend:
            label = TREND_LABEL if trend["corroborated"] else TREND_LABEL_SINGLE
        scored.append({
            "product": p,
            "score": round(score, 4),
            "score_breakdown": {"interest": round(interest, 4), "rating_value": round(rating_value, 4),
                                "trend": round(trend_strength, 4), "history_penalty": penalty},
            "fulfillment": options[0],
            "trend_label": label,
            "_hints": used,
        })

    scored.sort(key=lambda s: (-s["score"], s["product"]["id"]))
    top = scored[:limit] if limit else scored
    hints_used = sorted({h for s in top for h in s["_hints"]})
    for s in top:
        del s["_hints"]
    return {"picks": top, "eligible_count": len(eligible), "hints_used": hints_used}
