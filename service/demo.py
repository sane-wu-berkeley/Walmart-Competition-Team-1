"""Local Gift Circles API and same-origin frontend launcher."""

from copy import deepcopy
from datetime import date
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import math
import os
from pathlib import Path
import re
from threading import Lock
from urllib.parse import parse_qs, urlsplit
from uuid import uuid4

from service import demo_ranking as ranking
from service.copy.hint_reader import read_hints, read_social
from service.copy.notes import TEMPLATES, make_note

ROOT = Path(__file__).resolve().parents[1]
MAYA = "R1"
MODES = ("quick", "circle")
FULFILLMENT = ("either", "pickup", "delivery")


class ApiError(ValueError):
    def __init__(self, message, status=400):
        super().__init__(message)
        self.status = status


def load(filename):
    return json.loads((ROOT / "data" / f"{filename}.json").read_text(encoding="utf-8"))


def choice(value, allowed, label):
    if value not in allowed:
        raise ApiError(f"Choose a supported {label}.")
    return value


def text(value, label, limit):
    if not isinstance(value, str) or len(value) > limit:
        raise ApiError(f"{label} must be text up to {limit} characters.")
    return value.strip()


def boolean(value, label):
    if type(value) is not bool:
        raise ApiError(f"{label} must be true or false.")
    return value


def visible_links(recipient):
    if not recipient["sharing_enabled"] or not recipient["sources_enabled"]["wishes_links"]:
        return []
    hidden = {
        h["source_id"] for h in recipient["hint_tags"]
        if h["source"] == "link" and (h["hidden"] or h.get("deleted"))
    }
    return [link for link in recipient["links"] if link["id"] not in hidden]


def public_link(link):
    return {key: link[key] for key in ("id", "url", "title", "description", "note", "fetched")}


def visible_hints(recipient):
    if not recipient or not recipient["sharing_enabled"]:
        return []
    sources = recipient["sources_enabled"]
    links = {link["id"] for link in visible_links(recipient)}
    return [
        hint for hint in recipient["hint_tags"]
        if not hint["hidden"] and {
            "link": hint["source_id"] in links,
            "wish": sources["wishes_links"],
            "social": sources["social"] and recipient["social"]["linked"],
            "manual": sources["manual"],
        }.get(hint["source"], False)
    ]


def approved_memories(recipient):
    if not recipient or not recipient["sharing_enabled"]:
        return []
    return [memory for memory in recipient["memories"] if memory["giver_approved"] is True]


def gift_history(recipient):
    return recipient["gift_history"] if recipient and recipient["sharing_enabled"] else []


def project_giver(recipient):
    result = {key: recipient[key] for key in (
        "id", "name", "relationship", "age_range", "sharing_enabled", "sources_enabled"
    )}
    result.update(
        hint_tags=[
            {**hint, "evidence": "From a saved wish"} if hint["source"] == "wish" else hint
            for hint in visible_hints(recipient)
        ],
        links=[public_link(link) for link in visible_links(recipient)],
        memories=approved_memories(recipient),
    )
    return result


def project_recipient(recipient):
    result = {key: recipient[key] for key in (
        "id", "name", "relationship", "age_range", "sharing_enabled",
        "sources_enabled", "wishes",
    )}
    result["links"] = [public_link(link) for link in recipient["links"]]
    result["hint_tags"] = [hint for hint in recipient["hint_tags"] if not hint.get("deleted")]
    result["social"] = {key: recipient["social"][key] for key in ("platform", "handle", "linked")}
    return result


class Demo:
    def __init__(self):
        self.seed = load("circle")
        self.catalog = load("catalog")
        self.products = {product["id"]: product for product in self.catalog}
        self.interests = load("interests")
        self.reader_interests = {tag: [tag, *terms] for tag, terms in self.interests.items()}
        self.link_cache = load("link_cache")
        self.trends = load("trends")
        self.feed = load("social/R1")
        self.today = date.fromisoformat(load("fixtures/demo_cases")["demo_today"])
        self.reset()

    def reset(self):
        self.circle = deepcopy(self.seed)
        self.orders = []
        self.checkout_requests = {}
        self.gaps = set()
        return self.bootstrap()

    def recipient(self, recipient_id):
        for recipient in self.circle["recipients"]:
            if recipient["id"] == recipient_id:
                return recipient
        raise ApiError("Recipient not found.", 404)

    def bootstrap(self, actor="giver"):
        circle = {key: self.circle[key] for key in ("circle_id", "name", "giver")}
        if actor == "recipient":
            circle["recipients"] = [project_recipient(self.recipient(MAYA))]
        else:
            circle["recipients"] = [self.with_last_gift(project_giver(r), r) for r in self.circle["recipients"]]
        return {"circle": circle, "interests": list(self.interests), "demo_today": self.today.isoformat(), "mode": "api"}

    def with_last_gift(self, projected, recipient):
        """The giver's own most recent gift to this recipient, so the UI can say it won't be repeated."""
        history = gift_history(recipient)
        if history:
            last = max(history, key=lambda gift: gift["date"])
            product = next((p for p in self.catalog if p["id"] == last["product_id"]), None)
            if product:
                projected["last_gift"] = {"product_id": product["id"], "name": product["name"],
                                          "occasion": last["occasion"], "date": last["date"]}
        return projected

    def refine(self, body):
        """Apply free-text refinements such as "under $35" or "pickup only" (mirrors the frontend)."""
        value = body.get("refine_text")
        if value is None or value == "":
            return body
        t = text(value, "Refinement", 300).lower()
        body, changed = dict(body), False
        amount = (re.search(r"(?:under|below|budget(?:\s+of)?|less than)\s*\$?\s*(\d+(?:\.\d+)?)", t)
                  or re.search(r"\$(\d+(?:\.\d+)?)", t))
        if amount and float(amount[1]) > 0:
            number = float(amount[1])
            body["budget"], changed = (int(number) if number.is_integer() else number), True
        if "delivery" in t:
            body["fulfillment"], changed = "delivery", True
        elif re.search(r"pickup|pick up", t):
            body["fulfillment"], changed = "pickup", True
        elif re.search(r"either|any method", t):
            body["fulfillment"], changed = "either", True
        mentioned = [tag for tag in self.interests if re.search(rf"\b{re.escape(tag)}\b", t)]
        if mentioned:
            body["interests"], changed = mentioned[:3], True
        if not changed:
            raise ApiError("Try \u201cunder $35\u201d, \u201cdelivery only\u201d, \u201cpickup only\u201d, or an interest such as photography.")
        return body

    def request(self, body):
        if not isinstance(body, dict):
            raise ApiError("Provide gift details.")
        body = self.refine(body)
        mode = choice(body.get("mode", "quick"), MODES, "search mode")
        recipient = self.recipient(body.get("recipient_id")) if mode == "circle" else None
        budget = body.get("budget")
        if type(budget) not in (float, int) or budget <= 0 or (type(budget) is float and not math.isfinite(budget)):
            raise ApiError("Enter a numeric budget greater than $0.")
        need_by = body.get("need_by")
        if not isinstance(need_by, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", need_by):
            raise ApiError("Choose a valid need-by date in YYYY-MM-DD format.")
        try:
            deadline = date.fromisoformat(need_by)
        except ValueError:
            raise ApiError("Choose a valid need-by date.") from None
        if deadline < self.today:
            raise ApiError(f"Choose a date on or after the demo date, {self.today.isoformat()}.")
        interests = body.get("interests", [])
        if (not isinstance(interests, list) or len(interests) > 3
                or any(not isinstance(tag, str) or tag not in self.interests for tag in interests)):
            raise ApiError("Choose up to three interests from the demo list.")
        return {
            "mode": mode, "budget": budget, "need_by": deadline, "interests": interests,
            "occasion": choice(body.get("occasion"), tuple(TEMPLATES["notes"]), "occasion"),
            "fulfillment": choice(body.get("fulfillment", "either"), FULFILLMENT, "fulfillment option"),
            "recipient_name": recipient["name"] if recipient else text(body.get("recipient_name", ""), "Recipient name", 100),
        }, recipient

    def recommend(self, body):
        request, recipient = self.request(body)
        history = {gift["product_id"] for gift in gift_history(recipient)}
        result = ranking.recommend(self.catalog, self.trends, request, visible_hints(recipient), history, self.today)
        if body.get("refine_text"):
            result["applied_request"] = {"budget": request["budget"], "fulfillment": request["fulfillment"],
                                         "interests": request["interests"]}
        return result

    def add_tags(self, recipient, value, source, source_id):
        existing = {(tag["source"], tag["source_id"], tag["tag"]) for tag in recipient["hint_tags"]}
        for hint in read_hints(value, source, source_id, self.reader_interests):
            if (source, source_id, hint["tag"]) not in existing:
                recipient["hint_tags"].append({**hint, "id": uuid4().hex})

    def save_wish(self, recipient, body):
        value = text(body.get("text"), "Wish", 1000)
        if not value:
            raise ApiError("Write a wish first.")
        existing = next((wish for wish in recipient["wishes"] if wish["text"] == value), None)
        if existing is None:
            wish_id = f"W-{uuid4().hex}"
            recipient["wishes"].append({"id": wish_id, "text": value, "created": self.today.isoformat()})
            self.add_tags(recipient, value, "wish", wish_id)
        return {}

    def refresh_link_tags(self, recipient, link):
        link_id = link["id"]
        page = f'{link["title"]}\n{link["description"]}'
        page_hints = {
            hint["tag"]: hint
            for hint in read_hints(page, "link", link_id, self.reader_interests)
        } if link["fetched"] else {}
        note_hints = {
            hint["tag"]: hint
            for hint in read_hints(link["note"], "link", link_id, self.reader_interests)
        }
        existing = {
            hint["tag"]: hint for hint in recipient["hint_tags"]
            if hint["source"] == "link" and hint["source_id"] == link_id
        }
        preferences = link.get("_hint_preferences", {})
        refreshed = []
        for tag in dict.fromkeys([*page_hints, *note_hints]):
            hint = page_hints.get(tag) or {**note_hints[tag], "evidence": "From a saved link note"}
            previous = existing.get(tag)
            preference = preferences.get(tag)
            hint.update(
                id=previous["id"] if previous else uuid4().hex,
                hidden=preference == "hide",
                supported_by=[source for source, hints in (("page", page_hints), ("note", note_hints)) if tag in hints],
            )
            if preference == "delete":
                hint["deleted"] = True
            refreshed.append(hint)
        recipient["hint_tags"] = [
            hint for hint in recipient["hint_tags"]
            if not (hint["source"] == "link" and hint["source_id"] == link_id)
        ] + refreshed

    def add_link(self, recipient, body):
        value = text(body.get("url"), "Link", 4000)
        note = text(body["note"], "Link note", 300) if "note" in body else None
        try:
            url = urlsplit(value)
        except ValueError:
            raise ApiError("Enter a valid http or https link.") from None
        if url.scheme not in ("http", "https") or not url.hostname or any(c.isspace() or c == "\\" for c in value):
            raise ApiError("Enter a valid http or https link.")
        link = next((link for link in recipient["links"] if link["url"] == value), None)
        if link is None:
            metadata = self.link_cache.get(value)
            link = {"id": f"L-{uuid4().hex}", "url": value, "title": url.hostname,
                    "description": "", **(metadata or {}), "note": note or "", "fetched": metadata is not None}
            recipient["links"].append(link)
            self.refresh_link_tags(recipient, link)
        elif note is not None:
            link["note"] = note
            self.refresh_link_tags(recipient, link)
        return {"link": public_link(link), "cached": link["fetched"]}

    def sharing(self, recipient, body):
        key = choice(body.get("key"), ("sharing_enabled", "manual", "wishes_links", "social"), "sharing preference")
        enabled = boolean(body.get("enabled"), "Sharing preference")
        if key == "sharing_enabled":
            recipient[key] = enabled
        else:
            recipient["sources_enabled"][key] = enabled
        return {}

    def tag(self, recipient, body):
        action = choice(body.get("action"), ("hide", "show", "delete"), "hint action")
        hints = recipient["hint_tags"]
        hint = next((h for h in hints if h["id"] == body.get("tag_id") and not h.get("deleted")), None)
        if hint is None:
            raise ApiError("Hint not found.", 404)
        source, source_id = hint["source"], hint["source_id"]
        if source == "link":
            link = next(link for link in recipient["links"] if link["id"] == source_id)
            link.setdefault("_hint_preferences", {})[hint["tag"]] = action
            hint["hidden"] = action == "hide"
            if action == "delete":
                hint["deleted"] = True
            return {}
        if action != "delete":
            hint["hidden"] = action == "hide"
            return {}
        hints.remove(hint)
        if source == "wish" and not any(h["source"] == source and h["source_id"] == source_id for h in hints):
            recipient["wishes"] = [wish for wish in recipient["wishes"] if wish["id"] != source_id]
        return {}

    def connect(self, recipient, body):
        connected = boolean(body.get("connected"), "Connection state")
        social = recipient["social"]
        if social["linked"] == connected:
            return {}
        social.update(linked=connected, handle=self.seed["recipients"][0]["social"]["handle"] if connected else "")
        recipient["sources_enabled"]["social"] = connected
        hints = recipient["hint_tags"]
        hints[:] = [hint for hint in hints if hint["source"] != "social"]
        if connected:
            hints.extend(
                {**hint, "id": f'social-{MAYA}-{hint["tag"]}'}
                for hint in read_social(self.feed, self.reader_interests)
            )
        return {}

    def match(self, body):
        request, recipient = self.request(body.get("request"))
        if not recipient or body.get("recipient_id") != recipient["id"]:
            raise ApiError("Choose a link for the selected Circle recipient.")
        link = next((link for link in visible_links(recipient) if link["id"] == body.get("link_id")), None)
        if link is None:
            raise ApiError("This saved link is unavailable or is not shared.", 404)
        match = ranking.match_link(link, self.catalog) if link["fetched"] else None
        gap = match is None and link["fetched"]
        if gap:
            self.gaps.add((recipient["id"], link["id"]))
        if match:
            product = match["product"]
            history = {gift["product_id"] for gift in gift_history(recipient)}
            match["previously_gifted"] = product["id"] in history
            match["options"] = ranking.options(product, request, self.today)
        return {"link": public_link(link), "match": match, "gap_logged": gap, "metadata_available": link["fetched"]}

    def note(self, body):
        mode = choice(body.get("mode", "quick"), MODES, "search mode")
        recipient = self.recipient(body.get("recipient_id")) if mode == "circle" else None
        name = recipient["name"] if recipient else text(body.get("recipient_name", ""), "Recipient name", 100)
        occasion = choice(body.get("occasion"), tuple(TEMPLATES["notes"]), "occasion")
        tone = choice(body.get("tone", "warm"), ("warm", "funny", "short"), "tone")
        include = boolean(body.get("include_memory", False), "Include memory")
        memories = approved_memories(recipient) if include else []
        if tone != "short":
            return make_note({"name": name or "friend"}, {}, occasion, tone, memories)
        greeting = {"name": name or "friend"}
        warm = make_note(greeting, {}, occasion, "warm", [])
        draft = make_note(greeting, {}, occasion, "warm", memories)
        opening = TEMPLATES["notes"][occasion]["warm"].split("!", 1)[0] + "!"
        draft["note"] = opening.format(recipient_name=greeting["name"]) + draft["note"][len(warm["note"]):]
        return draft

    def checkout(self, body):
        request_id = None
        if "request_id" in body:
            request_id = text(body["request_id"], "Checkout request ID", 100)
            if not request_id:
                raise ApiError("Provide a checkout request ID.")
            previous = self.checkout_requests.get(request_id)
            if previous:
                original, order = previous
                if body != original:
                    raise ApiError("This checkout request ID already belongs to a different order.", 409)
                return order
        request, recipient = self.request(body.get("request"))
        product = self.products.get(text(body.get("product_id"), "Product ID", 100))
        history = {gift["product_id"] for gift in gift_history(recipient)}
        error = ranking.exclusion(product, request, history)
        if error:
            raise ApiError(error, 409)
        method = choice(body.get("fulfillment"), FULFILLMENT[1:], "fulfillment option")
        option = next((o for o in ranking.options(product, request, self.today) if o["method"] == method), None)
        if option is None:
            raise ApiError("This fulfillment option does not fit your delivery preferences or deadline.", 409)
        order = {
            "id": f"MOCK-{1001 + len(self.orders)}", "product": product,
            "recipient_name": request["recipient_name"] or "your recipient", "fulfillment": option,
            "note": text(body.get("note", ""), "Gift note", 2000),
            "private_gift": boolean(body.get("private_gift", True), "Private gift"), "is_mock": True,
        }
        self.orders.append(order)
        if request_id is not None:
            self.checkout_requests[request_id] = (deepcopy(body), order)
        return order


MUTATIONS = {
    ("POST", "/api/wishes"): Demo.save_wish,
    ("POST", "/api/links"): Demo.add_link,
    ("PATCH", "/api/sharing"): Demo.sharing,
    ("PATCH", "/api/hints"): Demo.tag,
    ("POST", "/api/social/connection"): Demo.connect,
}
GIVER_ROUTES = {
    ("POST", "/api/recommendations"): Demo.recommend,
    ("POST", "/api/link-match"): Demo.match,
    ("POST", "/api/notes"): Demo.note,
    ("POST", "/api/checkout"): Demo.checkout,
}
STATIC = {"/", "/index.html", "/favicon.svg", "/styles.css"}
STATIC.update(f"/src/{path.name}" for path in (ROOT / "frontend/src").glob("*.js"))


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT / "frontend"), **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def send_json(self, result, status=200):
        payload = json.dumps(result, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def do_GET(self):
        path = urlsplit(self.path).path
        if path.startswith("/api/"):
            self.handle_api()
        elif path == "/src/config.js":
            content = (ROOT / "frontend/src/config.js").read_bytes().replace(b"mode: 'mock'", b"mode: 'api'")
            self.send_response(200)
            self.send_header("Content-Type", "text/javascript; charset=utf-8")
            self.send_header("Content-Length", str(len(content)))
            self.end_headers()
            self.wfile.write(content)
        elif path in STATIC:
            super().do_GET()
        else:
            self.send_error(404)

    def do_HEAD(self):
        if urlsplit(self.path).path in STATIC:
            super().do_HEAD()
        else:
            self.send_error(404)

    def do_POST(self):
        self.handle_api()

    def do_PATCH(self):
        self.handle_api()

    def read_body(self):
        if self.headers.get_content_type() != "application/json":
            raise ApiError("Send a JSON request body.", 415)
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 32768:
                raise ApiError("Request body must be between 1 and 32768 bytes.")
            result = json.loads(self.rfile.read(size))
        except ApiError:
            raise
        except (ValueError, RecursionError):
            raise ApiError("Send valid JSON.") from None
        if not isinstance(result, dict):
            raise ApiError("Send a JSON object.")
        return result

    def handle_api(self):
        try:
            path = urlsplit(self.path)
            route = (self.command, path.path)
            actor = choice(self.headers.get("X-Demo-Actor", "giver"), ("giver", "recipient"), "demo actor")
            body = self.read_body() if self.command in ("POST", "PATCH") else {}
            with self.server.state_lock:
                result = deepcopy(self.dispatch(route, actor, parse_qs(path.query), body))
            self.send_json(result)
        except ApiError as error:
            self.send_json({"error": str(error)}, error.status)

    def dispatch(self, route, actor, query, body):
        demo = self.server.demo
        if route == ("GET", "/api/bootstrap"):
            perspective = query.get("actor", [actor])[0]
            return demo.bootstrap(choice(perspective, ("giver", "recipient"), "demo actor"))
        if route == ("POST", "/api/demo/reset"):
            return demo.reset()
        if route in MUTATIONS:
            if actor != "recipient" or body.get("recipient_id") != MAYA:
                raise ApiError("Switch to Maya to manage her hints.", 403)
            recipient = demo.recipient(MAYA)
            result = MUTATIONS[route](demo, recipient, body)
            return {**result, "recipient": project_recipient(recipient)}
        if route in GIVER_ROUTES:
            if actor != "giver":
                raise ApiError("Switch to Jordan to shop for a gift.", 403)
            return GIVER_ROUTES[route](demo, body)
        raise ApiError("Demo API route not found.", 404)


def create_server(port):
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    server.demo = Demo()
    server.state_lock = Lock()
    return server


if __name__ == "__main__":
    with create_server(int(os.environ.get("PORT", "5173"))) as server:
        print(f"Gift Circles (Python API): http://127.0.0.1:{server.server_port}", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
