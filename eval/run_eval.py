"""Evaluation for Gift Circles (BUILD_GUIDE section 7). Run from the repo root: python -m eval.run_eval
Writes eval/results.json; eval/results.md is written from it. Scenario labels are never edited."""
import json
import re
import sys
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from eval.baselines import keyword_match, rating_baseline  # noqa: E402
from service.copy.hint_reader import read_hints  # noqa: E402
from service.ranking.matcher import match_trend  # noqa: E402
from service.ranking.ranker import rank  # noqa: E402

TODAY = "2026-12-10"  # DEMO_TODAY
SOURCE_SWITCH = {"manual": "manual", "wish": "wishes_links", "link": "wishes_links", "social": "social"}


def load(path):
    return json.loads((ROOT / path).read_text())


def fresh():
    """Reset: reload every data file so no scenario sees another's changes."""
    return load("data/catalog.json"), load("data/trends.json"), {r["id"]: r for r in load("data/circle.json")["recipients"]}


def get_hints(r, off=()):
    """consent rules from section 3; `off` switches extra sources off for ablations."""
    if not r or not r["sharing_enabled"]:
        return []
    on = {s for s in SOURCE_SWITCH if r["sources_enabled"][SOURCE_SWITCH[s]] and s not in off}
    return [t for t in r["hint_tags"] if t["source"] in on and not t["hidden"]]


def violations(picks, request, catalog_by_id):
    """Count picks that break budget, stock or the need-by date."""
    bad = []
    for p in picks:
        prod = catalog_by_id[p["id"]]
        eta = date.fromisoformat(p["eta"])
        if prod["price"] > request["budget"] or prod["stock"] <= 0 or eta > date.fromisoformat(str(request["need_by"])):
            bad.append(p["id"])
    return bad


def run_ranker(catalog, trends, recs, scen, off=(), quick=False):
    req = dict(scen["request"])
    m = re.search(r"under \$?(\d+)", req.get("refine_text") or "")
    if m:
        req["budget"] = int(m.group(1))
    r = recs.get(scen["recipient_id"]) if scen["recipient_id"] else None
    circle = req["mode"] == "circle" and not quick
    hints = get_hints(r, off) if circle else []
    history = [g["product_id"] for g in r["gift_history"]] if circle and r and r["sharing_enabled"] else []
    out = rank(catalog, req, hints, history, trends, TODAY)
    picks = [{"id": p["product"]["id"], "eta": p["fulfillment"]["eta"]} for p in out["picks"]]
    return req, out, picks


def main():
    scenarios = load("eval/scenarios.json")
    res = {"scenarios": [], "ablation": [], "checks": {}}
    total_violations = 0

    # 1. Ranker vs baseline, per scenario
    for s in scenarios:
        catalog, trends, recs = fresh()
        by_id = {p["id"]: p for p in catalog}
        req, out, picks = run_ranker(catalog, trends, recs, s)
        base = rating_baseline(catalog, req, TODAY)
        base_picks = [{"id": i, "eta": None} for i in base["picks"]]
        acc = set(s["acceptable_ids"])
        v = violations(picks, req, by_id)
        # baseline picks come from the same filter; verify with budget/stock only
        bv = [i for i in base["picks"] if by_id[i]["price"] > req["budget"] or by_id[i]["stock"] <= 0]
        total_violations += len(v)
        res["scenarios"].append({
            "id": s["id"], "mode": req["mode"], "labeled": bool(acc),
            "ranker_picks": [p["id"] for p in picks], "baseline_picks": base["picks"],
            "ranker_hit": bool(acc & {p["id"] for p in picks}) if acc else None,
            "baseline_hit": bool(acc & set(base["picks"])) if acc else None,
            "eligible_count": out["eligible_count"], "ranker_violations": v, "baseline_violations": bv,
            "hints_used": out["hints_used"],
        })
    labeled = [x for x in res["scenarios"] if x["labeled"]]
    res["hit_at_3"] = {"n": len(labeled), "ranker": sum(x["ranker_hit"] for x in labeled),
                       "baseline": sum(x["baseline_hit"] for x in labeled)}
    s06 = next(x for x in res["scenarios"] if x["id"] == "S06")
    res["s06_empty_pass"] = s06["eligible_count"] == 0 and not s06["ranker_picks"]
    res["constraint_violations"] = {"ranker": total_violations,
                                    "baseline": sum(len(x["baseline_violations"]) for x in res["scenarios"])}

    # 2. Ablation on Maya's circle scenarios: Quick Start -> + wishes/links -> + social
    for sid in ("S08", "S09", "S10", "S11"):
        s = next(x for x in scenarios if x["id"] == sid)
        row = {"id": sid}
        for name, kw in (("quick", {"quick": True}), ("wishes_links", {"off": ("social",)}), ("all", {})):
            catalog, trends, recs = fresh()
            _, out, picks = run_ranker(catalog, trends, recs, s, **kw)
            row[name] = {"picks": [p["id"] for p in picks], "hit": bool(set(s["acceptable_ids"]) & {p["id"] for p in picks}),
                         "hints_used": out["hints_used"]}
            total_violations += len(violations(picks, s["request"], {p["id"]: p for p in catalog}))
        res["ablation"].append(row)
    res["ablation_hit"] = {k: sum(r[k]["hit"] for r in res["ablation"]) for k in ("quick", "wishes_links", "all")}
    res["ablation_n"] = len(res["ablation"])

    # Diagnostic (reported separately, not in the 12 scored cases): giver types no interests, so hints must drive the picks.
    diag = []
    for sid in ("S08", "S09", "S10"):
        s = next(x for x in scenarios if x["id"] == sid)
        s = {**s, "request": {**s["request"], "interests": []}}
        row = {"id": sid}
        for name, kw in (("quick", {"quick": True}), ("wishes_links", {"off": ("social",)}), ("all", {})):
            catalog, trends, recs = fresh()
            _, out, picks = run_ranker(catalog, trends, recs, s, **kw)
            row[name] = {"picks": [p["id"] for p in picks], "hit": bool(set(s["acceptable_ids"]) & {p["id"] for p in picks}),
                         "hints_used": out["hints_used"]}
        diag.append(row)
    res["ablation_no_giver_interests"] = diag
    res["ablation_no_giver_interests_hit"] = {k: sum(r[k]["hit"] for r in diag) for k in ("quick", "wishes_links", "all")}

    # 3. Consent and unlink checks
    catalog, trends, recs = fresh()
    s10 = next(x for x in scenarios if x["id"] == "S10")
    _, before, pb = run_ranker(catalog, trends, recs, s10)
    catalog, trends, recs = fresh()
    maya = recs["R1"]
    maya["hint_tags"] = [t for t in maya["hint_tags"] if t["source"] != "social"]  # unlink deletes social tags
    maya["social"]["linked"] = False
    _, after, pa = run_ranker(catalog, trends, recs, s10)
    s11 = next(x for x in scenarios if x["id"] == "S11")
    catalog, trends, recs = fresh()
    recs["R1"]["sources_enabled"]["wishes_links"] = False
    _, o11, _ = run_ranker(catalog, trends, recs, s11)
    s12 = next(x for x in scenarios if x["id"] == "S12")
    catalog, trends, recs = fresh()
    _, o12, p12 = run_ranker(catalog, trends, recs, s12)
    _, q12, pq12 = run_ranker(catalog, trends, recs, s12, quick=True)
    res["checks"] = {
        "S10_before": {"top": pb[0]["id"], "hints_used": before["hints_used"]},
        "S10_after_unlink": {"top": pa[0]["id"], "hints_used": after["hints_used"], "T3_gone": "T3" not in after["hints_used"]},
        "S10_top_changed": pb[0]["id"] != pa[0]["id"],
        "S11_no_wish_link_hints": not ({"T1", "T2"} & set(o11["hints_used"])),
        "S12_zero_hints": o12["hints_used"] == [] and not get_hints(recs["R2"]),
        "S12_equals_quick": p12 == pq12,
    }

    # 4. Matcher: TF-IDF vs keyword
    catalog, _, _ = fresh()
    fx = load("data/fixtures/trend_match.json")
    p3 = {"tfidf": 0.0, "keyword": 0.0}
    h3 = {"tfidf": 0, "keyword": 0}
    for f in fx:
        acc = set(f["acceptable_product_ids"])
        t = [m["product_id"] for m in match_trend(f["trend"], catalog)["matches"]]
        k = [m["product_id"] for m in keyword_match(f["trend"], catalog)]
        for name, ids in (("tfidf", t), ("keyword", k)):
            p3[name] += len(acc & set(ids)) / 3
            h3[name] += bool(acc & set(ids))
    res["matcher"] = {"n": len(fx), "precision_at_3": {k: round(v / len(fx), 3) for k, v in p3.items()}, "hit_at_3": h3}

    # 5. Hint reader accuracy on Xinyi's labeled wishes/links
    interests = load("data/interests.json")
    hr = load("data/fixtures/hint_reader.json")
    correct = 0
    found_n = 0
    rows = []
    for f in hr:
        w = f.get("wish")
        text = w["text"] if w else f["link"]["title"] + "\n" + f["link"].get("description", "") + " " + f["link"].get("note", "")
        src, sid = ("wish", w["id"]) if w else ("link", f["link"]["id"])
        got = sorted({t["tag"] for t in read_hints(text, src, sid, interests)})
        ok = got == sorted(f["expected_tags"])
        found = set(f["expected_tags"]) <= set(got)
        correct += ok
        found_n += found
        rows.append({"id": sid, "expected": f["expected_tags"], "got": got, "ok": ok, "expected_found": found})
    res["hint_reader"] = {"n": len(hr), "exact_match": correct, "expected_tag_found": found_n, "rows": rows}
    res["constraint_violations"]["ranker_all_runs"] = total_violations

    (ROOT / "eval" / "results.json").write_text(json.dumps(res, indent=1))
    print(json.dumps({k: v for k, v in res.items() if k not in ("scenarios", "ablation", "hint_reader")}, indent=1))
    for x in res["scenarios"]:
        print(x["id"], "ranker", x["ranker_picks"], x["ranker_hit"], "| base", x["baseline_picks"], x["baseline_hit"], "| elig", x["eligible_count"])
    for x in res["ablation"]:
        print("ablation", x["id"], {k: (x[k]["picks"], x[k]["hit"]) for k in ("quick", "wishes_links", "all")})
    print("no-giver-interest diagnostic", res["ablation_no_giver_interests_hit"], [(x["id"], x["quick"]["picks"], x["wishes_links"]["picks"], x["all"]["picks"]) for x in res["ablation_no_giver_interests"]])
    print("hint reader found", res["hint_reader"]["expected_tag_found"])
    print("hint reader", res["hint_reader"]["exact_match"], "/", res["hint_reader"]["n"], [r for r in rows if not r["ok"]])


if __name__ == "__main__":
    main()
