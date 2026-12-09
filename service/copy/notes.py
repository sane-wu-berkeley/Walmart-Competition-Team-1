from __future__ import annotations
import json
import os
from pathlib import Path

USE_LLM = os.getenv("USE_LLM", "false").lower() == "true"

# LLM integration is optional and not implemented.
# Gift notes currently use offline templates in all modes.

with open(Path(__file__).with_name("templates.json"), encoding="utf-8") as f:
    TEMPLATES = json.load(f)


def make_note(recipient: dict, product: dict,
              occasion: str, tone: str,
              memories: list[dict]) -> dict:

    recipient_name = recipient.get("name") or "there"

    if occasion not in TEMPLATES["notes"]:
        raise ValueError("Unsupported occasion")

    if tone not in TEMPLATES["notes"][occasion]:
        raise ValueError("Unsupported tone")

    template = TEMPLATES["notes"][occasion][tone]

    note = template.format(
        recipient_name=recipient_name
    )

    # Include only approved memories
    for memory in memories:
        if memory.get("giver_approved") is True:
            memory_text = memory.get("text", "").strip()

            if memory_text:
                note += " " + TEMPLATES["memory_sentence"].format(
                    memory=memory_text.rstrip(".")
                )
                break

    return {
        "note": note,
        "source": "template"
    }