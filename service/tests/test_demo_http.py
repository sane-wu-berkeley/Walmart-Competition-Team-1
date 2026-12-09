import json
from threading import Thread
import unittest
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from service.demo import create_server, load


class DemoHttpTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = create_server(0)
        cls.origin = f"http://127.0.0.1:{cls.server.server_port}"
        cls.worker = Thread(target=cls.server.serve_forever, daemon=True)
        cls.worker.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.worker.join()

    def call(self, path, body=None, *, actor="giver", method=None, status=200):
        data = None if body is None else json.dumps(body).encode()
        request = Request(self.origin + "/api/" + path, data, method=method, headers={
            "Content-Type": "application/json", "X-Demo-Actor": actor,
        })
        try:
            response = urlopen(request, timeout=5)
        except HTTPError as error:
            response = error
        with response:
            self.assertEqual(response.code, status)
            result = json.load(response)
        if status >= 400:
            self.assertIsInstance(result["error"], str)
        return result

    def setUp(self):
        self.call("demo/reset", {})
        self.fixture = load("fixtures/demo_cases")
        self.request = {
            "mode": "circle", "recipient_id": "R1", "occasion": "graduation",
            "budget": self.fixture["budget"], "need_by": self.fixture["need_by"],
            "interests": ["photography"], "fulfillment": "either",
        }

    def mutate(self, path, body, method="POST", status=200):
        return self.call(path, {"recipient_id": "R1", **body}, actor="recipient", method=method, status=status)

    def sharing(self, key, enabled):
        return self.mutate("sharing", {"key": key, "enabled": enabled}, "PATCH")

    def find(self, **updates):
        return self.call("recommendations", {**self.request, **updates})

    def test_bootstrap_and_recommendations(self):
        bootstrap = self.call("bootstrap")
        self.assertEqual(bootstrap["mode"], "api")
        self.assertEqual(bootstrap["demo_today"], self.fixture["demo_today"])
        self.assertEqual(bootstrap["interests"], list(load("interests")))
        quick = self.find(mode="quick")
        self.assertEqual(quick["ranking_source"], "python-demo-heuristic")
        self.assertEqual(quick["active_hint_count"], 0)
        self.assertEqual([p["product"]["id"] for p in quick["picks"]], ["P001", "P002", "P003"])
        reduced = self.find(mode="quick", budget=35)
        self.assertLess(reduced["eligible_count"], quick["eligible_count"])
        self.assertTrue(all(p["product"]["price"] <= 35 for p in reduced["picks"]))
        self.assertEqual(self.find(budget=0.01)["picks"], [])
        self.assertEqual(self.find(need_by=self.fixture["demo_today"], fulfillment="delivery")["picks"], [])
        same_day = self.find(need_by="2026-12-11", fulfillment="pickup", demo_today="2000-01-01")
        self.assertTrue(same_day["picks"])
        self.assertTrue(all(p["fulfillment"]["eta"] <= "2026-12-11" for p in same_day["picks"]))
        self.call("recommendations", {**self.request, "need_by": "2026-02-30"}, status=400)
        self.call("recommendations", {**self.request, "budget": "50"}, status=400)

    def test_free_text_refinement(self):
        base = self.find(mode="quick", budget=60)
        refined = self.find(mode="quick", budget=60, refine_text="Under $35 please")
        explicit = self.find(mode="quick", budget=35)
        self.assertEqual(refined["applied_request"]["budget"], 35)
        self.assertLess(refined["eligible_count"], base["eligible_count"])
        self.assertEqual(refined["eligible_count"], explicit["eligible_count"])
        self.assertEqual([p["product"]["id"] for p in refined["picks"]],
                         [p["product"]["id"] for p in explicit["picks"]])
        self.assertTrue(all(p["product"]["price"] <= 35 for p in refined["picks"]))
        pickup = self.find(mode="quick", refine_text="pickup only")
        self.assertEqual(pickup["applied_request"]["fulfillment"], "pickup")
        self.assertTrue(all(p["fulfillment"]["method"] == "pickup" for p in pickup["picks"]))
        self.assertNotIn("applied_request", self.find(mode="quick"))
        self.call("recommendations", {**self.request, "refine_text": "something nice"}, status=400)

    def test_wish_hint_fixtures_and_multiword_synonym(self):
        for fixture in load("fixtures/hint_reader"):
            if "wish" not in fixture:
                continue
            wish = fixture["wish"]["text"]
            result = self.mutate("wishes", {"text": wish})["recipient"]
            tags = {h["tag"] for h in result["hint_tags"] if h["evidence"] == f"Saved wish: {wish}"}
            self.assertGreaterEqual(tags, set(fixture["expected_tags"]))
        wish = "I'd love an air fryer."
        result = self.mutate("wishes", {"text": wish})["recipient"]
        self.assertTrue(any(h["tag"] == "cooking" and wish in h["evidence"] for h in result["hint_tags"]))

    def test_source_visibility_and_actor(self):
        secret = "My secret notebook says film photography"
        self.call("social/connection", {"recipient_id": "R1", "connected": False}, status=403)
        self.mutate("wishes", {"recipient_id": "R2", "text": secret}, status=403)
        self.call("recommendations", self.request, actor="recipient", status=403)
        self.mutate("wishes", {"text": secret})
        self.mutate("wishes", {"text": secret})
        self.mutate("social/connection", {"connected": False})
        connected = self.mutate("social/connection", {"connected": True})["recipient"]
        retry = self.mutate("social/connection", {"connected": True})["recipient"]
        self.assertEqual(connected["hint_tags"], retry["hint_tags"])
        self.assertEqual(sum(w["text"] == secret for w in connected["wishes"]), 1)
        visible = self.call("bootstrap")["circle"]["recipients"][0]
        self.assertNotIn(secret, json.dumps(visible))
        self.assertNotIn("wishes", visible)
        self.assertNotIn("social", visible)
        self.assertTrue(any(h["source"] == "social" for h in visible["hint_tags"]))
        count = self.find()["active_hint_count"]
        self.sharing("social", False)
        social_off = self.find()["active_hint_count"]
        self.assertLess(social_off, count)
        self.mutate("social/connection", {"connected": False})
        self.assertEqual(self.find()["active_hint_count"], social_off)
        self.sharing("wishes_links", False)
        self.assertEqual(self.find()["active_hint_count"], 0)
        self.sharing("sharing_enabled", False)
        for recipient_id in ("R1", "R2"):
            result = self.find(recipient_id=recipient_id)
            self.assertEqual(result["active_hint_count"], 0)
            self.assertNotIn("shared", json.dumps([p["reasons"] for p in result["picks"]]))
        own = self.call("bootstrap?actor=recipient")["circle"]
        self.assertEqual([r["id"] for r in own["recipients"]], ["R1"])
        self.assertIn(secret, json.dumps(own))

    def test_link_match_hidden_link_and_gap(self):
        def match(link_id, status=200):
            return self.call("link-match", {
                "recipient_id": "R1", "request": {**self.request, "budget": 35}, "link_id": link_id,
            }, status=status)

        camera = match("L1")
        self.assertEqual(camera["match"]["product"]["id"], "P009")
        self.assertGreater(camera["match"]["product"]["price"], 35)
        self.assertFalse(camera["gap_logged"])
        gap_id = self.fixture["assortment_gap"]["link_id"]
        for _ in range(2):
            gap = match(gap_id)
            self.assertIsNone(gap["match"])
            self.assertTrue(gap["gap_logged"])
        self.assertEqual(len(self.server.demo.gaps), 1)
        uncached = self.mutate("links", {"url": "https://example.com/unlisted"})
        result = match(uncached["link"]["id"])
        self.assertIsNone(result["match"])
        self.assertFalse(result["metadata_available"])
        self.assertFalse(result["gap_logged"])
        for action in ("hide", "show", "delete"):
            self.mutate("hints", {"tag_id": "T2", "action": action}, "PATCH")
            match("L1", status=200 if action == "show" else 404)
            giver = self.call("bootstrap")["circle"]["recipients"][0]
            self.assertEqual(any(l["id"] == "L1" for l in giver["links"]), action == "show")
            self.assertEqual(any(h["id"] == "T2" for h in giver["hint_tags"]), action == "show")
        relink = self.mutate("links", {"url": camera["link"]["url"]})
        self.assertTrue(relink["cached"])
        self.assertEqual(relink["link"]["id"], "L1")
        self.assertFalse(any(h["id"] == "T2" for h in relink["recipient"]["hint_tags"]))
        match("L1", status=404)
        self.sharing("sharing_enabled", False)
        match(gap_id, status=404)

    def test_edit_link_note_recalculates_support_and_preserves_privacy(self):
        url = load("circle")["recipients"][0]["links"][2]["url"]
        link_id = "L3"

        def tags(recipient):
            return {h["tag"]: h for h in recipient["hint_tags"] if h["source_id"] == link_id}

        def giver():
            return self.call("bootstrap")["circle"]["recipients"][0]

        def edit(note):
            return self.mutate("links", {"url": url, "note": note})["recipient"]

        saved = tags(edit("I also like hiking"))
        self.assertEqual(saved["photography"]["supported_by"], ["page"])
        self.assertEqual(saved["hiking"]["supported_by"], ["note"])
        self.assertIn("hiking", tags(giver()))
        self.assertIn("hiking", tags(self.mutate("links", {"url": url})["recipient"]))
        cleared = edit("")
        self.assertEqual(next(link for link in cleared["links"] if link["id"] == link_id)["note"], "")
        self.assertEqual(tags(cleared)["photography"]["id"], saved["photography"]["id"])
        self.assertNotIn("hiking", tags(giver()))
        self.assertIn("photography", tags(giver()))

        both = tags(edit("I also like hiking and photography"))
        self.assertEqual(both["photography"]["supported_by"], ["page", "note"])
        self.mutate("hints", {"tag_id": both["hiking"]["id"], "action": "hide"}, "PATCH")
        self.assertTrue(tags(edit("I also like hiking"))["hiking"]["hidden"])
        self.assertNotIn(link_id, [link["id"] for link in giver()["links"]])
        self.assertNotIn("hiking", tags(edit("")))
        hidden_again = tags(edit("I also like hiking"))["hiking"]
        self.assertTrue(hidden_again["hidden"])
        self.mutate("hints", {"tag_id": hidden_again["id"], "action": "show"}, "PATCH")
        self.assertIn("hiking", tags(giver()))

        self.mutate("hints", {"tag_id": hidden_again["id"], "action": "delete"}, "PATCH")
        edit("")
        final = edit("I also like hiking")
        self.assertNotIn("hiking", tags(final))
        self.assertNotIn(link_id, [link["id"] for link in giver()["links"]])
        self.assertNotIn("I also like hiking", json.dumps(giver()))
        self.assertNotIn("_hint_preferences", json.dumps(final))
        edit("")
        self.assertIn("photography", tags(giver()))

    def test_notes_require_opt_in_and_approval(self):
        body = {"mode": "circle", "recipient_id": "R1", "occasion": "graduation"}
        drafts = []
        for tone in ("warm", "funny", "short"):
            plain = self.call("notes", {**body, "tone": tone})
            self.assertNotIn("Big Sur", plain["note"])
            self.assertIn("Maya", plain["note"])
            drafts.append(plain["note"])
            memory = self.call("notes", {**body, "tone": tone, "include_memory": True})
            self.assertIn("Big Sur", memory["note"])
        self.assertEqual(len(set(drafts)), 3)
        self.sharing("sharing_enabled", False)
        self.assertNotIn("Big Sur", self.call("notes", {**body, "include_memory": True})["note"])
        self.sharing("sharing_enabled", True)
        with self.server.state_lock:
            self.server.demo.recipient("R1")["memories"][0]["giver_approved"] = False
        self.assertNotIn("Big Sur", self.call("notes", {**body, "include_memory": True})["note"])

    def test_checkout_retry_reuses_original_order(self):
        body = {
            "request_id": "test-checkout-1", "request": {**self.request, "budget": 35},
            "product_id": "P005", "fulfillment": "pickup", "note": "Congrats!",
        }
        first = self.call("checkout", body)
        self.assertEqual(self.call("checkout", body), first)
        self.call("checkout", {**body, "note": "Different checkout"}, status=409)
        self.assertEqual(first["id"], "MOCK-1001")
        self.assertEqual(self.call("checkout", {**body, "request_id": "test-checkout-2"})["id"], "MOCK-1002")
        self.assertEqual(len(self.server.demo.orders), 2)
        self.call("demo/reset", {})
        self.assertEqual(self.call("checkout", {**body, "note": "After reset"})["note"], "After reset")

    def test_checkout_revalidation_private_and_reset(self):
        body = {"request": {**self.request, "budget": 35}, "fulfillment": "pickup", "note": "Congrats!"}
        for key in ("strong_match_over_budget", "out_of_stock", "arrives_after_need_by"):
            for product in self.fixture[key]:
                self.call("checkout", {**body, "product_id": product,
                                       "request": {**body["request"], "budget": 35 if key == "strong_match_over_budget" else 999}},
                          status=409)
        self.call("checkout", {**body, "product_id": "P044",
                               "request": {**body["request"], "budget": 999}}, status=409)
        self.call("checkout", {**body, "product_id": "P005",
                               "request": {**body["request"], "fulfillment": "delivery"}}, status=409)
        order = self.call("checkout", {**body, "product_id": "P005"})
        self.assertEqual(order["id"], "MOCK-1001")
        self.assertTrue(order["private_gift"] and order["is_mock"])
        self.assertEqual(order["product"]["price"], 24.99)
        self.assertNotIn("MOCK-", json.dumps(self.call("bootstrap?actor=recipient")))
        self.assertNotIn("private_selections", self.call("bootstrap?actor=recipient")["circle"])
        self.mutate("wishes", {"text": "A new camera"})
        self.call("demo/reset", {}, actor="recipient")
        self.assertNotIn("A new camera", json.dumps(self.call("bootstrap?actor=recipient")))
        self.assertFalse(self.server.demo.gaps)
        self.assertEqual(self.call("checkout", {**body, "product_id": "P005"})["id"], "MOCK-1001")


if __name__ == "__main__":
    unittest.main()
