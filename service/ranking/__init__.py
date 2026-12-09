"""Modeling package (ranker.py, matcher.py).

Bevis's temporary service/ranking.py shares this name, and a package wins over a same-named
module. To leave his file untouched, load it by path and re-export what demo.py uses.
Delete this shim once demo.py imports service.ranking.ranker directly.
"""
import importlib.util
from pathlib import Path

_legacy_path = Path(__file__).resolve().parent.parent / "ranking.py"
if _legacy_path.exists():
    _spec = importlib.util.spec_from_file_location("service._demo_ranking", _legacy_path)
    _legacy = importlib.util.module_from_spec(_spec)
    _spec.loader.exec_module(_legacy)
    for _name in ("recommend", "exclusion", "match_link", "options", "tokens", "product_trend", "SOURCE_WEIGHT"):
        if hasattr(_legacy, _name):
            globals()[_name] = getattr(_legacy, _name)
