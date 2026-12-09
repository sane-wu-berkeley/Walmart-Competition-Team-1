"""TF-IDF trend/link matcher (BUILD_GUIDE section 7, role 7)."""
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

GAP_THRESHOLD = 0.25


def product_text(p):
    return " ".join([p["name"], p["category"], " ".join(p.get("tags", [])), p["description"]])


def match_trend(trend, products, top_k=3):
    """Returns TrendMatchResponse: {"trend", "matches": [{"product_id","similarity"}], "assortment_gap"}."""
    vec = TfidfVectorizer(lowercase=True, stop_words="english", sublinear_tf=True)
    docs = vec.fit_transform([product_text(p) for p in products])
    sims = cosine_similarity(vec.transform([trend]), docs)[0]
    order = sorted(range(len(products)), key=lambda i: (-sims[i], products[i]["id"]))[:top_k]
    matches = [{"product_id": products[i]["id"], "similarity": round(float(sims[i]), 4)} for i in order]
    best = matches[0]["similarity"] if matches else 0.0
    return {"trend": trend, "matches": matches, "assortment_gap": best < GAP_THRESHOLD}
