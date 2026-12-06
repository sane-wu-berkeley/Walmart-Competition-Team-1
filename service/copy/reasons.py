from __future__ import annotations
import json
import re
from pathlib import Path

with open(Path(__file__).with_name("templates.json"), encoding="utf-8") as f:
    TEMPLATES = json.load(f)["reasons"]


def make_reasons(pick: dict, request: dict,
                 hint_tags: list[dict]) -> list[str]:

    product = pick.get("product", {})
    reasons = []

    product_text = " ".join([
        product.get("name", ""),
        product.get("description", ""),
        " ".join(product.get("tags", []))
    ]).lower()

    def matches(term):
        return bool(term) and bool(
            re.search(r"\b" + re.escape(term.lower()) + r"\b",
                      product_text)
        )

    recipient_name = request.get("recipient_name")

    # 1. Hint match
    if request.get("mode") == "circle":
        for hint in hint_tags:
            if hint.get("hidden", False):
                continue

            tag = hint.get("tag", "")
            term = tag[6:] if tag.startswith("brand:") else tag

            if not matches(term):
                continue

            source = hint.get("source")
            evidence = hint.get("evidence", "")

            if recipient_name and source == "wish":
                reason = TEMPLATES["wish_match"].format(
                    name=recipient_name
                )

            elif (recipient_name and source == "link"
                  and evidence.startswith("Linked page: ")
                  and evidence[len("Linked page: "):].strip()):
                reason = TEMPLATES["link_match"].format(
                    title=evidence[len("Linked page: "):],
                    name=recipient_name
                )

            elif recipient_name and source == "social":
                reason = TEMPLATES["social_match"].format(
                    name=recipient_name,
                    interest=term
                )

            elif recipient_name:
                reason = TEMPLATES["hint_match"].format(
                    recipient_name=recipient_name,
                    hint=term
                )

            else:
                reason = f"Matches a shared hint: {term}"

            reasons.append(reason)
            break

    # 2. Interest match
    for interest in request.get("interests", []):
        if matches(interest):
            reasons.append(
                TEMPLATES["interest"].format(interest=interest)
            )
            break

    # 3. ETA
    fulfillment = pick.get("fulfillment", {})
    method = fulfillment.get("method")
    eta = fulfillment.get("eta")
    need_by = request.get("need_by")

    if method and eta and need_by:
        if eta < need_by:
            reasons.append(
                TEMPLATES["eta"].format(
                    method=method.capitalize(),
                    eta=eta,
                    need_by=need_by
                )
            )
        elif eta == need_by:
            reasons.append(
                f"{method.capitalize()} ready by {need_by}"
            )

    # 4. Rating
    rating = product.get("rating")
    review_count = product.get("review_count")

    if rating is not None and review_count is not None:
        if review_count > 0:
            reasons.append(
                TEMPLATES["rating"].format(
                    rating=rating,
                    review_count=review_count
                )
            )

    # 5. Trend
    if pick.get("trend_label") == "Trending, corroborated":
        if product.get("category"):
            reasons.append(
                TEMPLATES["trend"].format(
                    category=product["category"]
                )
            )

    return reasons[:3]