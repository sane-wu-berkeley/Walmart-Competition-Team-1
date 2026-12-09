"""Baselines for the evaluation (BUILD_GUIDE section 7, Day 2)."""
import re
from datetime import date, timedelta


def _words(text):
    return set(re.findall(r"[a-z0-9]+", text.lower()))


def keyword_match(trend, products, top_k=3):
    """Matcher baseline: count words shared between the trend text and the product text."""
    q = _words(trend)
    scored = sorted(((len(q & _words(f'{p["name"]} {p["category"]} {" ".join(p["tags"])} {p["description"]}')), p["id"])
                     for p in products), key=lambda x: (-x[0], x[1]))
    return [{"product_id": pid, "similarity": n} for n, pid in scored[:top_k]]


def rating_baseline(products, request, today):
    """Ranking baseline: apply the same filters, then sort by rating (ties by price, then id)."""
    today_d, need_by, budget = date.fromisoformat(today), date.fromisoformat(str(request["need_by"])), request["budget"]
    ok = [p for p in products if p["price"] <= budget and p["stock"] > 0
          and min(today_d + timedelta(days=p["pickup_days"]), today_d + timedelta(days=p["delivery_days"])) <= need_by]
    ok.sort(key=lambda p: (-p["rating"], p["price"], p["id"]))
    return {"picks": [p["id"] for p in ok[:3]], "eligible_count": len(ok)}
