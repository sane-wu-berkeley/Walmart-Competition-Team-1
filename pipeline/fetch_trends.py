"""Build the demo trend snapshot from local Trends exports and Wikimedia."""

import argparse
import csv
import json
import re
from datetime import date, timedelta
from pathlib import Path
from statistics import mean
from urllib.parse import quote

import requests

DATA = Path(__file__).resolve().parents[1] / "data"
CACHE = DATA / "wikimedia_pageviews.json"
USER_AGENT = "GiftCirclesStudentProject/1.0 (mailto:machine@berkeley.edu) Python-requests"
ENDPOINT = "https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia.org/all-access/user"
TOPICS = {
    "air fryer": ("Home & Kitchen", "Air_fryer"),
    "hiking backpack": ("Outdoors", "Backpack"),
    "instant camera": ("Electronics", "Instant_camera"),
    "scented candles": ("Home & Kitchen", "Candle"),
    "skincare gift set": ("Beauty", "Skin_care"),
    "vinyl record player": ("Electronics", "Phonograph"),
    "watercolor painting": ("Arts & Crafts", "Watercolor_painting"),
    "wireless earbuds": ("Electronics", "Headphones"),
    "yoga mat": ("Fitness", "Yoga_mat"),
}


def read_export(path):
    with path.open(encoding="utf-8-sig", newline="") as stream:
        rows = [row for row in csv.reader(stream) if row and any(row)]
    if len(rows) < 3 or len(rows[1]) != 2:
        raise ValueError(f"{path.name}: expected metadata, a header, and daily rows")
    header = re.fullmatch(r"(.+): \((美国|United States)\)", rows[1][1])
    if rows[1][0] not in {"日", "Day", "Date"} or not header:
        raise ValueError(f"{path.name}: unexpected daily US header")
    values = {}
    for day, score in rows[2:]:
        day, score = date.fromisoformat(day), int(score)
        if day in values or not 0 <= score <= 100:
            raise ValueError(f"{path.name}: duplicate date or invalid score on {day}")
        values[day] = score
    if not values or sorted(values) != list(days(min(values), max(values))):
        raise ValueError(f"{path.name}: missing dates")
    print(f"{path.name}: {header[1]}, {len(values)} days {min(values)} to "
          f"{max(values)}, range {min(values.values())}–{max(values.values())}, no missing values")
    return header[1], values


def days(start, end):
    return (start + timedelta(days=index) for index in range((end - start).days + 1))


def change(values):
    before, after = mean(values[:30]), mean(values[30:])
    return 100 * (after - before) / before if before else None


def pageviews(session, article, dates, cache, refresh):
    url = f"{ENDPOINT}/{quote(article, safe='')}/daily/{dates[0]:%Y%m%d}/{dates[-1]:%Y%m%d}"
    try:
        entry = cache.get(url) if not refresh else None
        if entry is None:
            response = session.get(url, timeout=15)
            response.raise_for_status()
            items = response.json()["items"]
            daily = {item["timestamp"]: item["views"] for item in items}
            if len(items) != len(daily):
                raise ValueError("duplicate daily observations")
            entry = {"fetched_on": date.today().isoformat(), "daily_views": daily}
        daily = entry["daily_views"]
        expected = [day.strftime("%Y%m%d00") for day in dates]
        if daily.keys() != set(expected):
            raise ValueError(f"incomplete daily coverage ({len(set(expected) & daily.keys())}/60 days)")
        if any(type(count) is not int or count < 0 for count in daily.values()):
            raise ValueError("invalid daily view count")
        fetched_on = date.fromisoformat(entry["fetched_on"]).isoformat()
        cache[url] = entry
        delta = change([daily[day] for day in expected])
        return delta, fetched_on, "previous 30-day average is zero" if delta is None else None
    except requests.HTTPError as exc:
        return None, None, f"HTTP {exc.response.status_code}"
    except (requests.RequestException, ValueError, KeyError, TypeError) as exc:
        return None, None, f"{type(exc).__name__}: {exc}"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--refresh-wikimedia", action="store_true", help="Request all article series again")
    args = parser.parse_args()
    exports = DATA / "raw" / "google_trends"
    cache = json.loads(CACHE.read_text(encoding="utf-8")) if CACHE.exists() else {}
    series, errors = {}, {}
    for topic in TOPICS:
        path = exports / f"google_trends_{topic.replace(' ', '_')}_US_60d.csv"
        try:
            actual_topic, values = read_export(path)
            if actual_topic != topic:
                raise ValueError(f"contains {actual_topic!r}")
            if len(values) < 60:
                raise ValueError("fewer than 60 consecutive days")
            series[topic] = values
        except (OSError, ValueError, csv.Error) as exc:
            errors[topic] = f"Google Trends unavailable for {path.name}: {exc}"
    if not series:
        raise ValueError("Cannot establish a 60-day window: " + "; ".join(errors.values()))
    end = min(max(values) for values in series.values())
    dates = list(days(end - timedelta(days=59), end))
    snapshots = []
    with requests.Session() as session:
        session.headers.update({"User-Agent": USER_AGENT})
        for topic, (category, article) in TOPICS.items():
            values = series.get(topic, {})
            google_delta = google_score = None
            if topic in errors:
                google_note = errors[topic]
            elif not all(day in values for day in dates):
                google_note = "Google Trends unavailable: export does not cover the common 60-day window"
            else:
                scores = [values[day] for day in dates]
                google_score = round(mean(scores[30:]))
                google_delta = change(scores)
                google_note = (f"US Google Trends CSV; latest 30-day mean {google_score}/100; "
                               f"30d vs prior 30d {google_delta:+.2f}%"
                               if google_delta is not None else "US Google Trends CSV; prior 30-day mean is zero")
            wiki_delta, fetched_on, failure = pageviews(session, article, dates, cache, args.refresh_wikimedia)
            wiki_note = f"English Wikipedia global Pageviews ({article}, all-access user traffic)"
            if fetched_on:
                wiki_note += f", fetched {fetched_on}"
            if failure:
                wiki_note += f"; unavailable: {failure}"
            positive_changes = [max(0, delta) for delta in (google_delta, wiki_delta) if delta is not None]
            snapshots.append({
                "topic": topic, "category": category, "google_trends_score": google_score,
                "wikimedia_pageviews_change_pct": round(wiki_delta, 2) if wiki_delta is not None else None,
                "trend_strength": round(min(1, mean(positive_changes) / 100), 4) if positive_changes else None,
                "corroborated": google_delta is not None and wiki_delta is not None and google_delta > 0 and wiki_delta > 0,
                "region": "US", "window": f"{dates[0]} to {end}",
                "source_note": f"{google_note}. {wiki_note}.", "illustrative": False,
            })
            print(f"{topic}: {snapshots[-1]['source_note']}")
    CACHE.write_text(json.dumps(cache, indent=2, sort_keys=True, allow_nan=False) + "\n", encoding="utf-8")
    (DATA / "trends.json").write_text(json.dumps(snapshots, indent=2, allow_nan=False) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
