import json
import unittest
from pathlib import Path

from service.copy.hint_reader import read_hints

ROOT = Path(__file__).resolve().parents[2]


class TestHintReader(unittest.TestCase):

    def test_hint_reader_examples(self):
        interests = json.loads(
            (ROOT / "data/interests.json").read_text()
        )

        examples = json.loads(
            (ROOT / "data/fixtures/hint_reader.json").read_text()
        )

        passed = 0

        for example in examples:
            if "wish" in example:
                wish = example["wish"]
                source_id = wish["id"]

                hints = read_hints(
                    wish["text"], "wish",
                    source_id, interests
                )

            else:
                link = example["link"]
                source_id = link["id"]

                page = f'{link["title"]}\n{link["description"]}'

                hints = read_hints(
                    page, "link", source_id, interests
                )

                hints += read_hints(
                    link.get("note", ""), "link",
                    source_id, interests
                )

            actual = {
                h["tag"] for h in hints
                if not h["tag"].startswith("brand:")
            }

            expected = set(example["expected_tags"])
            correct = actual == expected
            passed += int(correct)

            print(
                f"{source_id}: "
                f"{'PASS' if correct else 'FAIL'} | "
                f"Expected: {sorted(expected)} | "
                f"Actual: {sorted(actual)}"
            )

        print(f"\nPassed: {passed}/{len(examples)}")
        print(f"Accuracy: {passed / len(examples):.2%}")

        self.assertEqual(passed, len(examples))


if __name__ == "__main__":
    unittest.main()