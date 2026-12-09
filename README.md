# Gift Circles API demo

From the repository root in the VS Code terminal:

```bash
python3 -m service.demo
```

Open **http://127.0.0.1:5173**. Python serves the team's frontend and all 11 API routes on that origin. The header reads **API demo**. Python 3.10+ and the files in `data/` are sufficient for the demo. To run the evaluation (`python3 -m eval.run_eval`) or the data pipeline, first run `pip install -r requirements.txt`. The demo date is Dec 10, 2026. Stop the server with Ctrl+C. To change the port, run `PORT=5174 python3 -m service.demo`.

For the standalone **Mock demo**, with Node 18+:

```bash
PORT=5174 npm --prefix frontend run dev
```

Open **http://127.0.0.1:5174**. Mock preferences and Python API state are independent. In API mode, a failed request appears on screen and the app stays in API mode.

## Four-minute walkthrough

1. **0:00–0:40** · Start with **Reset demo**. As Jordan, select Maya, Graduation, $50, Dec 18, and photography. Click **Find 3 gifts**, then **Under $35**.
2. **0:40–1:25** · Open **My Circle** with Maya selected. Add **Music** alongside **Photography**, keeping the $35 budget and Dec 18 deadline. Click **Find 3 gifts**. The first pick is **ISO 400 Black-and-White 35mm Film** (P002, $14.99). Point out **Using Maya’s shared hints** and the wish-based reason on the film.
3. **1:25–2:10** · Switch to Maya and turn off **Share hints with my Circle**. Return to **My Circle** and rerun exactly the same search without changing Maya, $35, Dec 18, or the two interests. **iClever HS01 Kids Headphones** (P016, $18.99) now ranks first. Point out **Using only your answers** and the music-based reason. Turn sharing back on before continuing.
4. **2:10–3:00** · Open the saved **Fujifilm Instax Mini 12** link and show the $79.99 match and budget-change button. Go **Back to gifts** to keep $35. Open the **Paterson Developing Tank** link and show **No close match in this assortment**.
5. **3:00–4:00** · Return to gifts, click **Find 3 gifts**, and choose **Mini Instant Film Twin Pack** ($19.99). Choose a note tone, optionally add the Big Sur memory, then click **Use this note → Store pickup → Place order (mock)**. Show **Pickup ready Dec 11** and **MOCK-1001**. Show the optional **Start a Circle with Maya?** card, then switch back to Maya to show the order is private. Finish with **Reset demo**.

For a separate link-note check, paste the [cached Instax film URL](https://www.bhphotovideo.com/c/product/1171821-REG/fujifilm_16437396_instax_mini_film_twin.html) on Maya's Hint Board, enter “I also like hiking,” and click **Add link**. Save the same URL with an empty note to remove its note-only hiking tag while keeping the page-supported photography tag.

Two optional examples for Q&A:

- For a corroborated **Trending** chip, reset and enter **fitness under $35** in the refinement box. The chip only appears on eligible products matched to a corroborated trend, such as the textured yoga mat.
- For a **social hint** reason, reset, open **My Circle**, select hiking as the only interest, and find gifts with Maya's social sharing enabled. The hiking picks explain that Maya posts about hiking.

## Day 2 HTTP sample

```bash
curl -fsS http://127.0.0.1:5173/api/recommendations \
  -H 'Content-Type: application/json' \
  -d '{"mode":"quick","recipient_name":"Maya","occasion":"graduation","budget":50,"need_by":"2026-12-18","interests":["photography"],"fulfillment":"either"}'
```

Observed response: `eligible_count: 83`, `matching_count: 6`, `active_hint_count: 0`, `ranking_source: "python-demo-heuristic"`. The picks were P001 ($39.99), P002 ($14.99), P003 ($19.99), all with pickup available Dec 11. Bootstrap is available at `GET /api/bootstrap?actor=giver`.

## Verification

The frontend suite passed 16 tests and the Python HTTP suite passed 8 tests. The full Playwright walkthrough passed in Microsoft Edge, including Python network responses for recommendations, sharing and checkout, order `MOCK-1001`, recipient privacy, reset, a lost checkout response retried with the same request ID, and a simulated HTTP 503. The standalone Mock browser check rendered three cards with zero API requests.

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
