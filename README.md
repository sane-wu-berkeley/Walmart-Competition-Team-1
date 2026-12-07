# Gift Circles API demo

From the repository root in the VS Code terminal:

```bash
python3 -m service.demo
```

Open **http://127.0.0.1:5173**. Python serves the team's frontend and all 11 API routes on that origin. The header reads **API demo**. Python 3.10+ and the files in `data/` are sufficient. The demo date is Dec 10, 2026. Stop the server with Ctrl+C. To change the port, run `PORT=5174 python3 -m service.demo`.

For the standalone **Mock demo**, with Node 18+:

```bash
PORT=5174 npm --prefix frontend run dev
```

Open **http://127.0.0.1:5174**. Mock preferences and Python API state are independent. In API mode, a failed request appears on screen and the app stays in API mode.

## Four-minute walkthrough

1. **0:00–0:40** · As Jordan on **Find a gift**, use Maya, Graduation, $50, Dec 18 and photography. Click **Find 3 gifts**, then **Under $35**. Check the budget field and refreshed prices.
2. **0:40–1:30** · Switch to **Maya recipient**. Save “I would love a camera for film photography.” Paste the [Instax film sample URL](https://www.bhphotovideo.com/c/product/1171821-REG/fujifilm_16437396_instax_mini_film_twin.html) and enter a new note. The URL is seeded, so this updates the saved link. Click **Unlink**, **Connect**, then **Connect demo account**. Click **My Circle** and **Find 3 gifts** to show the shared hints and wish-based explanation.
3. **1:30–2:15** · Back on Maya's Hint Board, turn off **Social interests**, then **Share hints with my Circle**. Return to **My Circle** and refresh the picks. Maya's personalization disappears. Click **Sam** and run the same search to show his sharing-off state. Return to Maya's Hint Board, restore global sharing, then click **My Circle**.
4. **2:15–3:00** · Open the saved **Fujifilm Instax Mini 12** link to show the $79.99 match and explicit budget change button. Go **Back to gifts** to keep $35. Open the **Paterson Developing Tank** link to show the assortment gap, then return to gifts.
5. **3:00–4:00** · Click **Find 3 gifts**, choose **Mini Instant Film Twin Pack ($19.99)**, select a note tone and optionally tick **Add a shared memory**. Click **Use this note**, **Store pickup**, **Place order (mock)**. Show **MOCK-1001** after a fresh reset. Switch to **Maya recipient** to show the gift and order are absent. Click **Reset demo** and confirm.

## Day 2 HTTP sample

```bash
curl -fsS http://127.0.0.1:5173/api/recommendations \
  -H 'Content-Type: application/json' \
  -d '{"mode":"quick","recipient_name":"Maya","occasion":"graduation","budget":50,"need_by":"2026-12-18","interests":["photography"],"fulfillment":"either"}'
```

Observed response: `eligible_count: 83`, `matching_count: 6`, `active_hint_count: 0`, `ranking_source: "python-demo-heuristic"`. The picks were P001 ($39.99), P002 ($14.99), P003 ($19.99), all with pickup available Dec 11. Bootstrap is available at `GET /api/bootstrap?actor=giver`.

## Verification

The frontend suite passed 16 tests and the Python HTTP suite passed 6 tests. The full Playwright walkthrough passed in Microsoft Edge, including Python network responses for recommendations, sharing and checkout, order `MOCK-1001`, recipient privacy, reset, and a simulated HTTP 503. The standalone Mock browser check rendered three cards with zero API requests.

```bash
npm --prefix frontend test
python3 -m unittest discover -s service/tests
```

The browser walkthrough uses Playwright with a running API demo. For a temporary Playwright install and its Chromium:

```bash
demo_test_dir="$(mktemp -d)"
npm install --prefix "$demo_test_dir" playwright
"$demo_test_dir/node_modules/.bin/playwright" install chromium
PLAYWRIGHT_MODULE="$demo_test_dir/node_modules/playwright" node frontend/tests/browser-api.mjs
```

Alternatively set `BROWSER_EXECUTABLE` to a local Chromium-based browser. The walkthrough checks Python's responses and outgoing budget, consent and checkout requests. It also simulates an API failure and checks that the error appears without mock cards.

See [the API contract](frontend/API_CONTRACT.md) for roles, payloads and demo scope. The formal ranking and TF-IDF modules were absent from the readable branches at integration time. The temporary ranker lives in `service/ranking.py`. It weights wish/manual/link/social at 1.0/1.0/0.8/0.6 multiplied by hint confidence, adds shopper interests and uses stable product-ID tie breaking. Link matching uses normalized token overlap with a minimum of three shared terms and 0.33 similarity. Checkout reuses the same eligibility checks. The server reads the original seed data and tracks state in memory.
