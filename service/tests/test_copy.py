import unittest

from service.copy.reasons import make_reasons
from service.copy.notes import make_note


class TestReasons(unittest.TestCase):

    def setUp(self):
        self.pick = {
            "product": {
                "name": "Hiking Backpack",
                "description": "Lightweight hiking backpack",
                "tags": ["hiking", "travel"]
            }
        }

        self.request = {
            "mode": "circle",
            "recipient_name": "Alex"
        }

    def test_wish_match(self):
        hints = [{
            "tag": "hiking",
            "source": "wish",
            "hidden": False
        }]

        reasons = make_reasons(
            self.pick, self.request, hints
        )

        self.assertIn("From a wish Alex saved", reasons)

    def test_link_match(self):
        hints = [{
            "tag": "hiking",
            "source": "link",
            "evidence": "Linked page: Hiking Backpack",
            "hidden": False
        }]

        reasons = make_reasons(
            self.pick, self.request, hints
        )

        self.assertIn(
            "Like the Hiking Backpack Alex linked",
            reasons
        )

    def test_social_match(self):
        hints = [{
            "tag": "hiking",
            "source": "social",
            "hidden": False
        }]

        reasons = make_reasons(
            self.pick, self.request, hints
        )

        self.assertIn(
            "Alex posts a lot about hiking",
            reasons
        )

    def test_hidden_hint(self):
        hints = [{
            "tag": "hiking",
            "source": "wish",
            "hidden": True
        }]

        reasons = make_reasons(
            self.pick, self.request, hints
        )

        self.assertEqual(reasons, [])

    def test_interest_match(self):
        self.request["interests"] = ["hiking"]

        reasons = make_reasons(
            self.pick, self.request, []
        )

        self.assertIn(
            "Fits an interest in hiking",
            reasons
        )

    def test_early_delivery(self):
        self.pick["fulfillment"] = {
            "method": "delivery",
            "eta": "2026-12-15"
        }

        self.request["need_by"] = "2026-12-18"

        reasons = make_reasons(
            self.pick, self.request, []
        )

        self.assertIn(
            "Delivery ready 2026-12-15, before 2026-12-18",
            reasons
        )

    def test_late_delivery(self):
        self.pick["fulfillment"] = {
            "method": "delivery",
            "eta": "2026-12-20"
        }

        self.request["need_by"] = "2026-12-18"

        reasons = make_reasons(
            self.pick, self.request, []
        )

        self.assertEqual(reasons, [])

    def test_rating(self):
        self.pick["product"]["rating"] = 4.8
        self.pick["product"]["review_count"] = 120

        reasons = make_reasons(
            self.pick, self.request, []
        )

        self.assertIn(
            "Rated 4.8 by 120+ shoppers",
            reasons
        )

    def test_trend(self):
        self.pick["trend_label"] = "Trending, corroborated"
        self.pick["product"]["category"] = "outdoors"

        reasons = make_reasons(
            self.pick, self.request, []
        )

        self.assertIn(
            "Trending in outdoors this season",
            reasons
        )

        self.pick["trend_label"] = "Unverified"

        reasons = make_reasons(
            self.pick, self.request, []
        )

        self.assertEqual(reasons, [])

    def test_max_three_reasons(self):
        self.request["interests"] = ["hiking"]
        self.request["need_by"] = "2026-12-18"

        self.pick["fulfillment"] = {
            "method": "delivery",
            "eta": "2026-12-15"
        }

        self.pick["product"]["rating"] = 4.8
        self.pick["product"]["review_count"] = 120
        self.pick["product"]["category"] = "outdoors"
        self.pick["trend_label"] = "Trending, corroborated"

        hints = [{
            "tag": "hiking",
            "source": "wish",
            "hidden": False
        }]

        reasons = make_reasons(
            self.pick, self.request, hints
        )

        self.assertEqual(len(reasons), 3)


class TestNotes(unittest.TestCase):

    def test_occasions_and_tones(self):
        recipient = {"name": "Alex"}

        for occasion in ["graduation", "birthday", "holiday"]:
            notes = []

            for tone in ["warm", "funny"]:
                with self.subTest(occasion=occasion, tone=tone):
                    result = make_note(
                        recipient, {}, occasion, tone, []
                    )

                    self.assertIn("Alex", result["note"])
                    self.assertEqual(result["source"], "template")
                    self.assertTrue(result["note"].strip())

                    notes.append(result["note"])

            self.assertEqual(len(notes), 2)
            self.assertNotEqual(notes[0], notes[1])

    def test_approved_memories_only(self):
        memories = [
            {
                "text": "Private conversation",
                "giver_approved": False
            },
            {
                "text": "Our hiking trip",
                "giver_approved": True
            }
        ]

        result = make_note(
            {"name": "Alex"},
            {},
            "birthday",
            "warm",
            memories
        )

        self.assertIn("Our hiking trip", result["note"])
        self.assertNotIn("Private conversation", result["note"])


if __name__ == "__main__":
    unittest.main()