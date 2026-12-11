# Walmart Gift Circles: Team Build Guide

Dec 5, 2026 · @Sane Wu

## How to use this guide

Eight people build one demo in five days: a mock storefront with a Sparky-style panel, backed by one Python service that ranks gifts from a sample catalog. Recipients can fill a hint board with saved wishes and links to things they like, and connect a social account (mocked with synthetic posts), and the ranker uses the hint tags it reads from them. Everyone works against the same JSON files and endpoints in section 3, so each part can be built alone on Day 1 and 2 and plugged together on Day 3.

**Read in this order:** sections 2 and 3 (everyone, 20 minutes), then your own role in section 5, then the checkpoints in section 6.

**Three rules that make integration work**

1. Never change a field name in `contracts/` without posting it in the team chat and getting the product lead's OK.
2. Until a real piece exists, use the sample file for it in `contracts/samples/`. Nobody waits on anybody.
3. Merge to `main` at least once a day, and only code that runs.

| # | Role | Owns in the repo | First handoff |
| --- | --- | --- | --- |
| 1 | Product lead | `docs/demo_script.md`, `deck/`, contract sign-off | Day 1 demo flow |
| 2 | UX designer | `design/` (Figma link, screen flow, assets) | Day 1 screen flow |
| 3 | Frontend builder | `web/` | Day 2 screen shell |
| 4 | Backend builder | `service/` (except `ranking/` and `copy/`), `contracts/` | Day 2 sample response |
| 5 | AI and copy | `service/copy/` | Day 2 copy templates |
| 6 | Data and trends | `data/`, `pipeline/` | Day 2 catalog and trend file |
| 7 | Modeling and evaluation | `service/ranking/`, `eval/` | Day 2 ranker, Day 4 results |
| 8 | Business and validation | `eval/scenarios.json`, `business/` | Day 2 scenarios, Day 4 model |

## Tech stack and repo layout

The stack is free and runs on a laptop: React in the browser, FastAPI in Python, JSON files instead of a database, and templates for text with an optional free LLM.

| Layer | Tool | Why |
| --- | --- | --- |
| Frontend | React + Vite (JavaScript), plain CSS or Tailwind | Fast to start, hot reload, many tutorials |
| Service | Python 3.11, FastAPI, Uvicorn | One file can serve the whole API; auto docs at `/docs` |
| Storage | JSON files in `data/`, loaded into memory at startup | No database setup; reset by restarting |
| Ranking and matching | pandas, scikit-learn (TF-IDF, cosine similarity) | Standard, free, well documented |
| Trends | `pytrends` (Google Trends), Wikimedia Pageviews REST API | Free; results cached to JSON |
| Gift notes | Templates by default; optional Groq or Gemini free tier, or Ollama locally | $0 budget; demo never depends on the network |
| Code sharing | One GitHub repo, branches per role, pull requests into `main` | One place to integrate |
| Deck | Google Slides | Everyone can edit at once |

### Repo layout

```
Walmart-Competition-Team-1/
  README.md               how to run everything (backend builder keeps it current)
  contracts/              THE shared agreements (section 3)
    schemas.md            field lists for every object
    samples/              one example JSON per object and per endpoint response
  data/                   real demo data (data and trends)
    catalog.json          80-120 products
    circle.json           1 circle, 1 giver, 2 recipients
    trends.json           cached trend snapshots
    interests.json        shared interest list with synonyms
    link_cache.json       saved title + description for demo links
    social/               synthetic social feeds, one file per recipient
  pipeline/               scripts that build data/ (data and trends)
  service/                FastAPI app (backend builder)
    main.py               endpoints
    store.py              loads data/, keeps state in memory
    consent.py            applies per-source sharing switches
    links.py              reads a link's title and description
    ranking/              ranker.py, matcher.py (modeling)
    copy/                 hint_reader.py, reasons.py, notes.py, templates.json (AI and copy)
  web/                    React app (frontend builder)
    src/api.js            the ONLY file that calls the service
    src/mocks/            copies of contracts/samples for offline work
  eval/                   scenarios.json (business), run_eval.py, results.md (modeling)
  business/               roi_model.xlsx or .gsheet link, pilot_plan.md
  design/                 screen flow and assets (UX)
  docs/demo_script.md     the 4-minute script (product lead)
```

### GitHub setup for beginners (everyone, Day 1, about 40 minutes)

All code lives in one repository: https://github.com/sane-wu-berkeley/Walmart-Competition-Team-1. You can only push to it after Sane, the repository owner, invites you as a collaborator.

**Sane does this once for each teammate:** open the repository on GitHub, go to Settings, then Collaborators, click Add people, type the teammate's GitHub username, and send the invite. Optional: under Settings, then Branches, add a rule for `main` that requires a pull request before merging.

**Each teammate does this once:**

1. Create a free account at github.com and send your username to Sane.
2. Accept the invite from the email GitHub sends you, or at github.com/notifications. Invites expire after 7 days.
3. Install Git. Mac: open Terminal and run `xcode-select --install`. Windows: download the installer from git-scm.com and keep every default option. Check it worked: `git --version`.
4. Install the GitHub CLI from cli.github.com. Mac: `brew install gh`. Windows: `winget install --id GitHub.cli`. Close and reopen your terminal.
5. Sign in: `gh auth login`, then choose GitHub.com, HTTPS, "Yes" to authenticate Git, and "Login with a web browser". Paste the one-time code into the browser page.
6. Tell Git who you are: `git config --global user.name "Your Name"` and `git config --global user.email "the email on your GitHub account"`.
7. Download the repository: `cd ~/Documents`, then `git clone https://github.com/sane-wu-berkeley/Walmart-Competition-Team-1.git`, then `cd Walmart-Competition-Team-1`.
8. Install Python 3.11, Node 20 and VS Code. Open the folder in VS Code.
9. Run the service: `python -m venv .venv`, activate it (Mac `source .venv/bin/activate`, Windows `.venv\Scripts\activate`), `pip install -r service/requirements.txt`, then `uvicorn service.main:app --reload`. Open http://localhost:8000/docs.
10. Run the web app in a second terminal: `cd web`, `npm install`, `npm run dev`. Open http://localhost:5173.

**Every task, every day:**

1. Get the latest code: `git checkout main` then `git pull`.
2. Make a branch named role/task: `git checkout -b data/catalog`.
3. Do the work. See what changed: `git status`.
4. Save a snapshot: `git add <the files you changed>` then `git commit -m "Add 100-product catalog"`.
5. Upload it: `git push -u origin data/catalog`.
6. Open a pull request: `gh pr create --fill`, or click the link Git prints. Post the link in the team chat.
7. A teammate runs it, then clicks "Squash and merge" on GitHub. Then you run `git checkout main` and `git pull` again.

**Never commit** API keys, `.env` files, `.venv/` or `node_modules/`. The backend builder adds these to `.gitignore` on Day 1. If Git reports a merge conflict, stop and ask your AI assistant or the backend builder before deleting anything.

The AI prompts tab of the shared guide (https://claude.ai/artifact/Fuik1HCKD5exHejGkqQeU8) has a ready-to-paste prompt that walks your AI assistant through all of this with you, plus one prompt per role.

## Data and API contracts

These shapes are frozen at the end of Day 1. Copy them into `contracts/schemas.md` and one example each into `contracts/samples/`. All money is US dollars as a number, all dates are `YYYY-MM-DD`, and "today" is a fixed `DEMO_TODAY = 2026-12-10` in `service/config.py` so the demo gives the same results every run.

### Product (`data/catalog.json`, a list)

```json
{
  "id": "P001",
  "name": "Wireless Earbuds with Charging Case",
  "category": "Electronics",
  "tags": ["music", "tech", "commute"],
  "description": "Bluetooth earbuds, 24-hour battery, sweat resistant.",
  "price": 39.99,
  "rating": 4.5,
  "review_count": 1280,
  "stock": 14,
  "pickup_days": 1,
  "delivery_days": 3,
  "occasions": ["graduation", "birthday", "holiday"],
  "image_url": "/img/P001.png",
  "is_sample": true
}
```

### Circle and recipient (`data/circle.json`)

```json
{
  "circle_id": "C1",
  "name": "Lee Family",
  "giver": {"id": "U1", "name": "Jordan"},
  "recipients": [
    {
      "id": "R1",
      "name": "Maya",
      "relationship": "niece",
      "age_range": "18-24",
      "sharing_enabled": true,
      "sources_enabled": {"manual": true, "wishes_links": true, "social": true},
      "wishes": [
        {"id": "W1", "text": "I want to get back into film photography", "created": "2026-11-20"}
      ],
      "links": [
        {"id": "L1", "url": "https://example-shop.com/instax-mini-12", "title": "Instax Mini 12 Instant Camera",
         "description": "Compact instant camera with auto exposure", "fetched": true, "note": "saw this at a party"}
      ],
      "social": {"platform": "instagram_mock", "handle": "@maya.shoots", "linked": true, "feed_file": "data/social/R1.json"},
      "hint_tags": [
        {"id": "T1", "tag": "photography", "source": "wish", "source_id": "W1",
         "evidence": "Saved wish: get back into film photography", "confidence": 0.9, "hidden": false},
        {"id": "T2", "tag": "photography", "source": "link", "source_id": "L1",
         "evidence": "Linked page: Instax Mini 12 Instant Camera", "confidence": 0.8, "hidden": false},
        {"id": "T3", "tag": "hiking", "source": "social", "source_id": "instagram_mock",
         "evidence": "4 of 20 recent posts mention trails", "confidence": 0.6, "hidden": false},
        {"id": "T4", "tag": "brand:Fujifilm", "source": "manual", "source_id": null,
         "evidence": "Added by Maya", "confidence": 1.0, "hidden": false}
      ],
      "occasions": [{"type": "graduation", "date": "2026-12-18"}],
      "gift_history": [{"product_id": "P044", "date": "2025-12-20", "occasion": "holiday"}],
      "memories": [{"id": "M1", "text": "Our road trip to Big Sur", "giver_approved": true}]
    }
  ],
  "private_selections": []
}
```

**Hint tag rules (everyone):** `source` is one of `manual`, `wish`, `link`, `social`. `tag` must come from `data/interests.json`, or be `brand:<name>`. The giver sees `tag` and `evidence` only; social `evidence` is a count ("4 of 20 posts"), never a quoted post. `consent.get_hints()` keeps a tag only if `sharing_enabled` is true, its source is switched on in `sources_enabled` (`wish` and `link` both use `wishes_links`), and `hidden` is false.

### Social feed (`data/social/R1.json`, synthetic)

```json
{
  "recipient_id": "R1",
  "platform": "instagram_mock",
  "handle": "@maya.shoots",
  "synthetic": true,
  "posts": [
    {"id": "post_01", "date": "2026-10-02", "caption": "Golden hour at Mt Tam, shot on film #filmisnotdead", "hashtags": ["filmisnotdead"]},
    {"id": "post_02", "date": "2026-10-15", "caption": "New trail, new blisters", "hashtags": ["hiking"]}
  ]
}
```

### Interest list (`data/interests.json`)

```json
{"photography": ["camera", "film", "photo", "instax", "lens", "polaroid"],
 "hiking": ["trail", "hike", "backpack", "summit", "camping"],
 "music": ["vinyl", "headphones", "concert", "guitar", "playlist"]}
```

### Link cache (`data/link_cache.json`)

```json
{"https://example-shop.com/instax-mini-12": {"title": "Instax Mini 12 Instant Camera", "description": "Compact instant camera with auto exposure"}}
```

The service checks this file before going to the internet, so the demo works offline and on sites that block automated requests.

The second recipient (R2) has `sharing_enabled: false` to show Quick Start behaviour.

### Trend snapshot (`data/trends.json`, a list)

```json
{
  "topic": "instant camera",
  "category": "Electronics",
  "google_trends_score": 78,
  "wikimedia_pageviews_change_pct": 41.0,
  "trend_strength": 0.82,
  "corroborated": true,
  "region": "US",
  "window": "2026-10-01 to 2026-11-30",
  "source_note": "pytrends + Wikimedia Pageviews, fetched 2026-12-06",
  "illustrative": false
}
```

`trend_strength` is 0 to 1. `corroborated` is true only when both sources rise. `illustrative: true` marks made-up inputs and the UI must label them.

### Endpoints (FastAPI, base `http://localhost:8000`)

| Method and path | Sends | Returns | Built by |
| --- | --- | --- | --- |
| `GET /catalog` | nothing | list of Product | Backend |
| `GET /circle` | nothing | Giver view: Circle without `private_selections`, raw posts, wishes or links; each recipient carries only `consent.get_hints()` tags | Backend |
| `GET /circle/recipients/{id}/hint-board` | nothing | Recipient's own full view: wishes, links, social status, all tags including hidden | Backend |
| `POST /circle/recipients/{id}/wishes` | `{"text": "I want to get back into film photography"}` | updated recipient (hint-board view) with new tags | Backend calls copy's `read_hints` |
| `POST /circle/recipients/{id}/links` | `{"url": "https://...", "note": "saw this at a party"}` | updated recipient with the link's title and new tags | Backend calls `fetch_link`, then `read_hints` |
| `DELETE /circle/recipients/{id}/hints/{hint_id}` | nothing (`hint_id` is a wish id or link id) | updated recipient; its tags are deleted too | Backend |
| `PATCH /circle/recipients/{id}/tags/{tag_id}` | `{"hidden": true}` | updated recipient | Backend |
| `POST /circle/recipients/{id}/social/connect` | `{"platform": "instagram_mock"}` | updated recipient with social tags | Backend calls `read_social` |
| `DELETE /circle/recipients/{id}/social` | nothing | updated recipient; all social tags deleted | Backend |
| `POST /circle/recipients/{id}/sharing` | `{"source": "all" or "wishes_links" or "social", "enabled": false}` | updated recipient | Backend |
| `POST /recommend` | RecommendRequest | RecommendResponse | Backend calls modeling + copy |
| `POST /note` | NoteRequest | `{"note": "...", "source": "template"}` | Backend calls copy |
| `POST /trend-match` | `{"trend": "instant camera"}` (a trend or a dropped link's title) | TrendMatchResponse | Backend calls modeling |
| `POST /checkout` | CheckoutRequest | CheckoutResponse | Backend |
| `POST /reset` | nothing | `{"ok": true}`, reloads all data files | Backend |

**RecommendRequest**

```json
{
  "mode": "quick",
  "recipient_id": null,
  "relationship": "niece",
  "occasion": "graduation",
  "budget": 50,
  "need_by": "2026-12-18",
  "interests": ["photography", "music"],
  "refine_text": "under $35"
}
```

`mode` is `"quick"` (use only `interests`) or `"circle"` (also use the recipient's hints if `sharing_enabled`). `refine_text` is optional; the backend reads "under $N" as a new budget.

**RecommendResponse**

```json
{
  "picks": [
    {
      "product": { "...": "full Product object" },
      "score": 0.81,
      "score_breakdown": {"interest": 0.9, "rating_value": 0.7, "trend": 0.82, "history_penalty": 0.0},
      "reasons": ["Matches Maya's shared hint: film photography", "Rated 4.6 by 900+ shoppers", "Pickup ready Dec 11, before Dec 18"],
      "fulfillment": {"method": "pickup", "eta": "2026-12-11"},
      "trend_label": "Trending, corroborated"
    }
  ],
  "eligible_count": 12,
  "hints_used": ["H1", "H3"],
  "message": null
}
```

If fewer than 3 items qualify, `picks` has what is eligible and `message` says how to loosen the budget or date.

**NoteRequest:** `{"recipient_id": "R1", "product_id": "P012", "occasion": "graduation", "tone": "warm", "memory_ids": ["M1"]}`

**TrendMatchResponse:** `{"trend": "instant camera", "matches": [{"product_id": "P012", "similarity": 0.62}], "assortment_gap": false}`. `assortment_gap` is true when the best similarity is under 0.25.

**CheckoutRequest:** `{"product_id": "P012", "recipient_id": "R1", "method": "pickup", "note": "..."}`

**CheckoutResponse:** `{"order_id": "MOCK-1001", "eta": "2026-12-11", "private": true, "circle_invite_offer": true}`. The backend stores the pick in `private_selections`, which `GET /circle` never returns, so the recipient never sees it.

### Python function contracts inside the service

The backend imports these. Modeling and copy can change the insides, never the names or shapes.

```python
# service/ranking/ranker.py  (modeling)
SOURCE_WEIGHT = {"manual": 1.0, "wish": 1.0, "link": 0.8, "social": 0.6}

def rank(products: list[dict], request: dict, hint_tags: list[dict],
         history_ids: list[str], trends: list[dict], today: str) -> dict:
    """hint_tags = output of consent.get_hints(); [] in quick mode.
    Returns {"picks": [...up to 3, without reasons...], "eligible_count": int,
             "hints_used": [tag ids that raised a pick's score]}"""

# service/ranking/matcher.py  (modeling)
def match_trend(trend: str, products: list[dict], top_k: int = 3) -> dict:
    """Returns TrendMatchResponse"""

# service/copy/hint_reader.py  (AI and copy)
def read_hints(text: str, source: str, source_id: str, interests: dict) -> list[dict]:
    """Turns one wish, or one link's title + description + note, into HintTag dicts."""

def read_social(feed: dict, interests: dict, min_posts: int = 2) -> list[dict]:
    """Counts interest words across posts; a tag needs >= min_posts posts.
    evidence = "N of M recent posts mention <word>"; never copies a caption."""

# service/links.py  (backend)
def fetch_link(url: str) -> dict:
    """Checks data/link_cache.json first, then requests + BeautifulSoup for
    og:title / og:description with a 5 s timeout. On failure returns
    {"title": words from the URL path, "description": "", "ok": False}."""

# service/copy/reasons.py  (AI and copy)
def make_reasons(pick: dict, request: dict, hint_tags: list[dict]) -> list[str]:
    """2-3 short reasons built only from pick fields and hint tags"""

# service/copy/notes.py  (AI and copy)
def make_note(recipient: dict, product: dict, occasion: str,
              tone: str, memories: list[dict]) -> dict:
    """Returns {"note": str, "source": "template" or "llm"}"""
```

## Mock data so nobody is blocked

By the end of Day 1, `contracts/samples/` holds a hand-written stand-in for every piece, so each role can start before the real piece exists.

| Stand-in file | Written by (Day 1) | Used by until | Replaced by the real thing |
| --- | --- | --- | --- |
| `catalog_10.json`: 10 products | Data and trends | Backend, modeling, copy until Day 2 | `data/catalog.json` (80-120 products) |
| `circle.json`: Maya (all sources on, 1 wish, 1 link, social linked, 4 tags) and Sam (sharing off, nothing linked) | Data and trends | Everyone until Day 2 | `data/circle.json` |
| `social_R1_5posts.json`: 5 synthetic posts | Data and trends | AI and copy until Day 2 | `data/social/R1.json` (about 20 posts) |
| `interests.json`: 3 interests with synonyms | Data and trends | AI and copy, modeling until Day 2 | Full list of 10-15 interests |
| `link_cache.json`: 2 links | Data and trends | Backend until Day 2 | 5-8 cached demo links |
| `trends_3.json`: 3 topics, marked `illustrative: true` | Data and trends | Modeling until Day 2 | `data/trends.json` |
| `recommend_response.json`: 3 fixed picks | Backend | Frontend until Day 3 | Live `POST /recommend` |
| `hint_board_response.json`: Maya's full recipient view | Backend | Frontend until Day 3 | Live hint-board, wish, link and social endpoints |
| `note_response.json`, `checkout_response.json`, `trend_match_response.json` | Backend | Frontend until Day 3 | Live endpoints |
| Stub `rank()` that returns the 3 cheapest eligible items | Backend | Backend until modeling merges | Modeling's real ranker |
| Stub `read_hints()` and `read_social()` that return the tags already in `circle.json` | Backend | Backend until copy merges | Copy's hint reader |
| Stub `make_reasons()` and `make_note()` that return fixed text | Backend | Backend until copy merges | Copy's templates |

**How the frontend switches:** `web/src/api.js` reads `VITE_USE_MOCKS`. When it is `true`, each function returns the matching file from `web/src/mocks/`. When it is `false`, it calls the service. Switching is a one-line change in `web/.env`.

**How the backend switches:** `service/main.py` imports `rank`, read\_hints, read\_social, `make_reasons` and `make_note`. On Day 1 these point at stubs in `service/stubs.py`. When modeling or copy merges, the backend changes one import line.

## Tasks by role

Each role lists its steps by day. A step ending in **(handoff)** is something another role is waiting on, so post in the team chat when it lands.

### 1. Product lead

**Day 1**

1. Run a 45-minute kickoff. Walk through sections 2 to 4 of this guide on screen.
2. Write `docs/demo_script.md` from the outline in section 7: each beat, its screen, what is clicked, what is said, and its seconds. **(handoff to UX and frontend)**
3. Read `contracts/schemas.md` with the backend builder and approve it. Post "contracts frozen" in chat. **(handoff to all)**
4. Set up the shared board: a Google Sheet with one row per task in this section, owner, day, status.

**Day 2**

1. Hold a 15-minute stand-up at the start of the day: done, next, blocked.
2. Create the deck in Google Slides with these slides: problem, customer experience, live demo, how it works, results, profit model, pilot plan, ask. Put a placeholder on each.
3. Write the problem and customer-experience slides from proposal sections 1 and 2.

**Day 3**

1. Run Checkpoint 2 (section 6). Click through the demo yourself; log every bug in the board with an owner.
2. Cut anything not working by 5 pm into "shown as mockup" (proposal section 10).

**Day 4**

1. Freeze features at noon. After noon, only bug fixes merge.
2. Fill the results slide from `eval/results.md` and the profit slide from the business model.
3. With the frontend builder, record a backup screen video of the full demo.

**Day 5**

1. Run two full rehearsals with a timer: 4-minute demo plus Q&A.
2. Assign each likely judge question an answerer (list in section 7).
3. Export the deck to PDF and submit.

**Hint board and social linking**

1. Day 1: add the recipient beat to the script (Maya saves a wish, drops a link, connects her account, then unlinks).
2. Day 1: confirm with Sane that all 8 teammates accepted the GitHub invite and each has pushed one test branch. This is part of Checkpoint 1.
3. Day 4: add a "Social linking at a $0 budget" slide from proposal page 3, so judges hear why linking is mocked before they ask.

### 2. UX designer

**Day 1**

1. Read the demo script draft. List every screen it touches: Quick Start form, Sparky panel with 3 picks, refine chat, Circle recipient view with hint toggle, gift note, mock checkout, Circle invite offer.
2. Sketch each screen in Figma (free plan) as grey boxes. Use the field names from section 3 for every label so the frontend can map them 1:1.
3. Draw the click path between screens as arrows. Export as `design/screen_flow.png`. **(handoff to frontend)**

**Day 2**

1. Turn the boxes into styled screens: Walmart-like blue (#0071CE) and yellow (#FFC220), rounded cards, a Sparky-style chat panel on the right. Do not use Walmart's real logo; use the text "Gift Circles demo".
2. Design the pick card: image, name, price, ETA badge, 2-3 reasons, "trending" chip, "Choose" button.
3. Design two privacy states: "Maya is sharing 3 hints" and "Sharing off". Add a small "Sample data" label style.
4. Make product images with a free AI image tool or free stock icons; save to `web/public/img/` named by product id.

**Day 3**

1. Sit with the frontend builder and fix spacing and wording live in the app.
2. Design the invite, reminder feed and full chat as static mockups (images only). **(handoff to product lead for deck)**

**Day 4 to 5**

1. Make deck visuals: a how-it-works picture (form, service, ranker, copy, picks), before/after picks, privacy flow.
2. Run a 5-minute hallway test with one non-team person; note what confused them and fix the top 2 labels.

**Hint board and social linking**

1. Day 1: sketch the recipient side: a hint board with a "Save a wish" box, a "Drop a link" box, and tag chips that show the source (wish, link, social, added by you), a "why" line, and Hide and Delete buttons.
2. Day 1: sketch a "Connect your account" screen styled like a sign-in consent page. It lists what Gift Circles reads (posts and likes), what givers see (interest tags only, never posts), and an Unlink button. Add the line "Demo: no real account is connected."
3. Day 1: sketch the giver's view of the same tags as chips: "From Maya's wishes", "From a link Maya saved", "From Maya's social".
4. Day 2: add a "View as: Jordan (giver) / Maya (recipient)" switch at the top of the screen so the demo can flip sides in one click.

### 3. Frontend builder

**Day 1**

1. Create the app: `npm create vite@latest web -- --template react`, then `cd web && npm install && npm run dev`.
2. Copy `contracts/samples/*.json` into `web/src/mocks/`.
3. Write `web/src/api.js` with one function per endpoint: `getCatalog()`, `getCircle()`, `recommend(req)`, `setSharing(id, enabled)`, `deleteHint(id, hintId)`, `makeNote(req)`, `trendMatch(trend)`, `checkout(req)`. Each returns the mock when `VITE_USE_MOCKS=true`.

**Day 2**

1. Build components, one file each in `web/src/components/`: `QuickStartForm`, `SparkyPanel`, `PickCard`, `RefineBox`, `CircleRecipient`, `HintToggle`, `NoteDraft`, `Checkout`.
2. Wire the happy path on mocks: form submit, call `recommend()`, render 3 `PickCard`s, choose one, show `NoteDraft`, then `Checkout`.
3. Show `message` from the response when it is not null. Show a "Sample data" badge on every pick. **(handoff: screen shell)**

**Day 3**

1. Set `VITE_USE_MOCKS=false`. If the browser shows a CORS error, ask the backend builder to add CORS middleware.
2. Add the Circle path: pick Maya, mode `circle`, show which hints were used (`hints_used`), flip `HintToggle` (calls `setSharing`), rerun and show the picks change.
3. Add refine: text box sends the same request plus `refine_text`.
4. Add the trend demo: a small card that calls `trendMatch("instant camera")` and shows the match or "assortment gap".

**Day 4 to 5**

1. Fix bugs from the board only. Add a "Reset demo" button that reloads data from the service.
2. Run `npm run build` once to make sure it builds. Record the backup video with the product lead.

**Hint board and social linking**

1. Day 1: add to `api.js` `getHintBoard(id)`, `addWish(id, text)`, `addLink(id, url, note)`, `deleteHint(id, hintId)`, `hideTag(id, tagId)`, `connectSocial(id, platform)`, `unlinkSocial(id)`, `setSharing(id, source, enabled)`. Mocks return `hint_board_response.json`.
2. Day 2: build `ViewSwitch`, `HintBoard`, `WishInput`, `LinkInput`, `TagChip` and `ConnectSocial` components from the UX screens.
3. Day 3: wire them to the live service. After any wish, link, unlink or hide, switch back to the giver view and rerun `recommend()` so the audience sees the picks change.
4. Day 3: on the giver side, show `hints_used` as source chips on each pick.

### 4. Backend builder

**Day 1**

1. In the team repo (Sane created it and sends the invites), add the folder layout in section 2 and a .gitignore with .env, .venv/, node\_modules/ and \_\_pycache\_\_/. Help anyone stuck on the GitHub setup steps.
2. Write `contracts/schemas.md` from section 3 and the sample response files in section 4. Get the product lead's sign-off. **(handoff to all)**
3. Create `service/main.py` with FastAPI and every endpoint returning its sample file. Add `CORSMiddleware` allowing `http://localhost:5173`. Write `service/requirements.txt`: fastapi, uvicorn, pandas, scikit-learn, python-dateutil.
4. Write the run steps in `README.md`.

**Day 2**

1. Write `service/store.py`: load `catalog.json`, `circle.json`, `trends.json` into memory at startup; a `reset()` function reloads them.
2. Write `service/stubs.py` with stub `rank`, `make_reasons`, `make_note` (section 4).
3. Make `POST /recommend` real: parse `refine_text` with a regex like `under \$?(\d+)` to override budget; in circle mode call `consent.get_hints(recipient)`; call `rank(...)`; call `make_reasons(...)` for each pick; return RecommendResponse. **(handoff: sample response)**
4. Write `service/consent.py`: `get_hints(recipient)` returns `[]` when `sharing_enabled` is false, else the hint values. This is the only place hints are read.

**Day 3**

1. Swap stub imports for the real `ranking.ranker.rank`, `ranking.matcher.match_trend`, `copy.reasons.make_reasons`, `copy.notes.make_note` as each merges.
2. Make sharing, delete-hint, note, trend-match and checkout endpoints real. Checkout appends to `private_selections` and `GET /circle` strips that field.
3. Add `POST /reset` for the demo. Write one test per endpoint in `service/test_api.py` using FastAPI's `TestClient`; run with `pytest`.

**Day 4 to 5**

1. Test the edge cases with the modeling lead: budget $5 (no picks), need-by tomorrow, sharing off, deleted hint.
2. Keep `main` runnable. Be on call during rehearsals.

**Hint board and social linking**

1. Day 2: add `requests` and `beautifulsoup4` to `requirements.txt`. Write `service/links.py` `fetch_link()` exactly as in the function contract: cache first, then `og:title` and `og:description`, 5-second timeout, URL-words fallback.
2. Day 2: build the wish, link, delete-hint, hide-tag, connect, unlink and per-source sharing endpoints. Each new tag gets an id like `T` plus a counter.
3. Day 2: update `consent.get_hints()` to the tag rules in section 3, and make `GET /circle` return only those tags.
4. Day 3: add tests: unlinking removes every `social` tag; a hidden tag never appears in `GET /circle`; no social caption text appears anywhere in a giver response (search the JSON for each caption string).

## Daily milestones and integration checkpoints

The plan follows the proposal's five days. Each day ends with a checkpoint the whole team runs together; if a checkpoint fails, the fix is that evening's first task.

| Day | Milestone | Checkpoint (end of day, 30 min, all 8) | Pass when |
| --- | --- | --- | --- |
| 1 · Align | Demo flow, screen sketches incl. hint board and connect screen, contracts, all sample files, repo running | **CP1 Contracts frozen** | All 8 accepted the GitHub invite and merged one test pull request; `uvicorn` serves sample responses at `/docs`; the web app shows a page; product lead has posted "contracts frozen" |
| 2 · Build | Full catalog, circle, social feed, link cache, interests, trends; hint reader; first ranker; copy templates; UI shell on mocks; scenarios; ROI outline | **CP2 Parts work alone** | `POST /recommend` returns 3 real picks from the real catalog; `POST /circle/recipients/R1/wishes` returns new tags; UI runs both giver and recipient views on mocks; `eval/scenarios.json` merged |
| 3 · Connect | UI talks to the live service; Quick Start and Circle ranking; hint board, connect and unlink; consent switches; trend or link match; note; mock checkout | **CP3 End-to-end** | Product lead clicks the full section 7 script on one laptop with `VITE_USE_MOCKS=false` and nothing is faked except the labelled synthetic posts |
| 4 · Validate | Eval results incl. hint ablation, edge cases, profit model, deck draft, backup video; feature freeze at noon | **CP4 Dress rehearsal** | Demo runs twice without a bug; `eval/results.md` and profit model are in the deck; backup video saved in the shared drive |
| 5 · Present | Rehearse, Q&A, finalize, submit | **CP5 Go** | Two timed runs under 4 minutes; deck PDF submitted |

**Integration rules**

1. One "integration laptop" (the backend builder's) runs the demo from Day 3 on. Every merge is pulled and clicked through there.
2. Merge order on Day 3: data files, then ranker and matcher, then copy, then backend endpoint swaps, then frontend switches off mocks.
3. If something breaks after a merge, revert that pull request first and debug second.
4. **Fallback (proposal section 10):** if the React-to-service connection fails by Day 3 evening, run the same Python ranker inside a single Streamlit app with cached trends and template notes. The backend builder keeps a 1-page `fallback_app.py` ready from Day 3.

## Definition of done and demo ownership

A role is done when every item in its row is true on the integration laptop, not just on the owner's machine.

| Role | Done when |
| --- | --- |
| 1. Product lead | Demo script final and timed under 4:00; deck submitted as PDF; social-linking slide in; every judge question has an answerer; backup video saved |
| 2. UX designer | Every demo screen styled, including hint board, connect consent screen and view switch; "Sample data" and "Demo: no real account" labels visible; invite, reminder and chat mockups in the deck; hallway-test fixes made |
| 3. Frontend builder | Full script runs with `VITE_USE_MOCKS=false`; refine, wish, link, hide, connect, unlink, trend card, note and checkout all work; Reset demo button works; `npm run build` passes |
| 4. Backend builder | Every endpoint in section 3 live and matching `contracts/`; consent applied only in `consent.py`; no raw post, wish text or private selection in any giver response; `pytest` passes; README lets a teammate run it from scratch in 10 minutes; fallback app runs |
| 5. AI and copy | Hint reader merged and tested on 15 examples; every reason and note uses only provided fields; `USE_LLM=false` default works offline; LLM path falls back on any error |
| 6. Data and trends | 80-120 products; planted demo cases; interests list; synthetic feed labelled; 5-8 cached links incl. one assortment gap; `trends.json` with source, region, window; data slide done |
| 7. Modeling and evaluation | Ranker uses hint tags with source weights; matcher merged; 0 constraint violations; `eval/results.md` has hit@3 with ablation, precision@3 vs baselines and hint-reader accuracy |
| 8. Business and validation | Sources and platform facts verified; scenarios written blind; profit model with low/base/high and labelled assumptions; pilot plan and Q&A sheet done |

### Demo script (4 minutes, $50 budget, need-by Dec 18)

The frontend builder drives the laptop for the whole demo so clicks are smooth. Speakers change by beat.

| Time | Beat | On screen | Speaker |
| --- | --- | --- | --- |
| 0:00-0:15 | Why gifting is hard | Title slide, 3 survey numbers | Product lead |
| 0:15-0:45 | Quick Start: graduation gift for a niece, then "under $35" | Form, 3 picks with reasons and pickup ETA, refined picks | UX designer |
| 0:45-1:25 | Switch to Maya: she saves a wish, drops an instant-camera link and connects her account | Hint board fills with tags and their sources | AI and copy |
| 1:25-1:55 | Back to Jordan: Circle picks | Different picks with "From Maya's wishes / link / social" chips | Modeling and evaluation |
| 1:55-2:20 | Privacy: Maya unlinks social, rerun | Social tags vanish, picks shift; giver never saw a post | Backend builder |
| 2:20-2:40 | Link to shelf: Maya's off-Walmart link | Matched Walmart product, or "assortment gap" for the niche item | Data and trends |
| 2:40-3:00 | Gift note from an approved memory | Note draft, "template" or "AI" tag | AI and copy |
| 3:00-3:25 | Mock pickup checkout, gift stays private, Circle invite | Order confirmation, invite card | UX designer |
| 3:25-4:00 | Results and the business case | Results and profit slides | Business and validation |

**Q&A owners:** privacy, consent and social linking (backend builder, with business for platform access), ranking and evaluation (modeling), data sources (data and trends), LLM accuracy (AI and copy), ROI and pilot (business), Sparky fit and roadmap (product lead).

**If the live demo fails:** the product lead says "let us show the recorded run" and plays the backup video from the beat where it broke.

### 5. AI and copy

**Day 1**

1. Read the pick and note fields in section 3. Your rule: every word you output must come from those fields. No invented prices, dates or claims.
2. Draft reason templates in `service/copy/templates.json`, keyed by type:
   - `hint_match`: "Matches {recipient\_name}'s shared hint: {hint}"
   - `interest`: "Fits an interest in {interest}"
   - `rating`: "Rated {rating} by {review\_count}+ shoppers"
   - `eta`: "{method} ready {eta}, before {need\_by}"
   - `trend`: "Trending in {category} this season" (only when `trend_label` is corroborated)
3. Draft gift-note templates: 3 occasions (graduation, birthday, holiday) × 2 tones (warm, funny), each with an optional `{memory}` sentence.

**Day 2**

1. Write `service/copy/reasons.py` → `make_reasons()`. Pick the 2-3 strongest reasons in this order: hint match, interest, ETA, rating, trend. **(handoff: copy templates)**
2. Write `service/copy/notes.py` → `make_note()` using templates. Use a memory only if `giver_approved` is true.
3. Test both in a small script with `contracts/samples/catalog_10.json`. Print 10 outputs and read them aloud.

**Day 3**

1. Optional LLM wording: get a free Groq or Gemini API key, store it in `.env` (never commit it). Send only the approved fields and ask for a 2-sentence note.
2. Guardrails in code: 5-second timeout; if the call fails, or the output contains a number or brand not in the input, return the template note with `"source": "template"`.
3. Add an env flag `USE_LLM=false` as default so the demo never depends on the network.

**Day 4 to 5**

1. Check every reason shown in the 8-12 scenarios for accuracy against the catalog. Fix any template that reads oddly.
2. Write the deck's "grounded copy" talking point: where text comes from and how it is checked.

**Hint board and social linking (the hint reader)**

1. Day 1: write `service/copy/hint_reader.py` `read_hints()`: lowercase the text, split into words, and match each word against the synonyms in `interests.json`. A brand from a short brand list becomes `brand:<name>`. Confidence is 0.9 for a wish and 0.8 for a link. Evidence is "Saved wish: ..." or "Linked page: \<title>".
2. Day 2: write `read_social()`: for each interest, count posts whose caption or hashtags contain a synonym. Keep it only if 2 or more posts match. Confidence = min(0.9, 0.3 + matches / total posts). Evidence = "N of M recent posts mention \<interest>". Never copy caption text.
3. Day 2: add reason templates `wish_match` ("From a wish {name} saved"), `link_match` ("Like the {title} {name} linked") and `social_match` ("{name} posts a lot about {interest}").
4. Day 3, optional LLM: send a wish and the interest list and ask for a JSON list of matching interest names only; drop any name not in the list; fall back to the word matcher on any error.
5. Day 3: with modeling, test on 15 labeled wishes and links and report how many got the right tag.

### 6. Data and trends

**Day 1**

1. Write `contracts/samples/catalog_10.json`, `circle.json` and `trends_3.json` by hand, using section 3 shapes. **(handoff to all)**
2. Make a Google Sheet with one column per Product field. This is where you build the full catalog.
3. With the modeling lead, agree on the 8-10 interest tags the scenarios need (for example photography, music, fitness, cooking, gaming, outdoors, reading, beauty, home, travel).

**Day 2**

1. Fill the sheet to 80-120 products across 8 categories. You may start from a free Kaggle or Hugging Face product dataset or have a free LLM draft rows, but check every price looks realistic and set `is_sample` to true.
2. Plant the cases the demo needs: 5+ items that match Maya's hints under $50, 3 good matches over $50, 2 out of stock, 2 with delivery too slow for Dec 18, and one item already in her `gift_history`.
3. Export as CSV and run `pipeline/csv_to_json.py` (pandas `read_csv`, split tags on `;`, `to_json(orient="records")`) to write `data/catalog.json`. **(handoff: catalog)**
4. Write `data/circle.json` with Maya (sharing on, 3 hints, 1 memory) and Sam (sharing off).
5. Trends: in `pipeline/fetch_trends.py`, for 8-10 topics call `pytrends` `interest_over_time` (geo US, last 60 days), and the [Wikimedia Pageviews API](https://doc.wikimedia.org/generated-data-platform/aqs/analytics-api/reference/page-views.html) per article (send a `User-Agent` header with a team contact). Change % = last 30 days vs previous 30 days. `corroborated` = both rose. Save to `data/trends.json`. **(handoff: trend file)**
6. If Google Trends blocks you (HTTP 429) by end of Day 2, use the Google Trends website's CSV download by hand, or mark the topic `illustrative: true`.

**Day 3 to 5**

1. Help modeling label 10-15 trend examples for the matcher test: each trend text with the product ids a person would accept.
2. Write the data slide: sources, time window, region, what is synthetic.

**Hint board and social linking (the data)**

1. Day 1: write `data/interests.json` with 10-15 interests (the tags agreed with modeling), each with 5-8 synonyms, and the Day 1 stand-ins listed in section 4.
2. Day 2: write `data/social/R1.json`: about 20 synthetic posts for Maya over 3 months: 6 about film photography, 4 about hiking, the rest everyday noise (food, friends, school). Set `synthetic: true`. Sam gets no feed.
3. Day 2: pick 5-8 real public product pages Maya might link (other stores are fine). For each, copy the page title and a one-line description into `data/link_cache.json` by hand. Include one item Walmart's sample catalog does not carry, to show an assortment gap.
4. Day 2: write 15 example wishes and links with the correct tags for the hint-reader test (hand them to AI and copy).
5. Optional Day 3: if a teammate has a public Bluesky test account, try reading its posts from `public.api.bsky.app` (`app.bsky.feed.getAuthorFeed`) and save them in the same feed format. Use only your own team's accounts.

### 7. Modeling and evaluation

**Day 1**

1. Agree on tags with data and trends. Agree on the scenario file format with business: `{"id": "S1", "request": RecommendRequest, "recipient_id": "R1" or null, "acceptable_ids": ["P012", ...]}`.
2. Write `rank()` on paper first, then in `service/ranking/ranker.py`:
   - **Filter:** keep items with `price <= budget`, `stock > 0`, and pickup or delivery ETA on or before `need_by` (ETA = today + days). Prefer pickup when both work.
   - **Interest (0-1):** share of query terms (interests plus hints) found in the product's tags, name or description.
   - **Rating and value (0-1):** `0.5 × rating/5 + 0.5 × (1 − price/budget)`.
   - **Trend (0-1):** highest `trend_strength` among trends in the product's category, else 0.
   - **History penalty:** 1 if the product was gifted before, 0.5 if same category, else 0.
   - **Score** = 0.5 × interest + 0.2 × rating/value + 0.2 × trend − 0.1 × penalty. Keep the weights in one dict so they are easy to tune.

**Day 2**

1. Test `rank()` on `catalog_10.json`, then on the full catalog. Return the top 3 and `eligible_count`. **(handoff: ranker)**
2. Write `service/ranking/matcher.py`: fit `TfidfVectorizer` on name + category + tags + description; transform the trend text; `cosine_similarity`; return top 3 and `assortment_gap` if the best is under 0.25.
3. Write a keyword baseline for the matcher (count shared words) and a ranking baseline (filter, then sort by rating).

**Day 3**

1. Write `eval/run_eval.py`: for each scenario run baseline and ranker; record hit@3 (is any acceptable id in the top 3). Also check every pick obeys budget, stock and date.
2. Run the matcher on the labeled trend examples; record precision@3 for TF-IDF and keyword.

**Day 4**

1. Write `eval/results.md`: a table of hit@3 per method, precision@3 per method, constraint violations (should be 0), and 2 examples where the ranker beat the baseline. **(handoff: results to product lead)**
2. Do not tune weights after seeing the scenario answers more than once; say in the deck that the scenario set is small.

**Hint board and social linking**

1. Day 2: change the interest score to use tags: for each query term, take the best matching tag's `SOURCE_WEIGHT[source] × confidence`; giver-typed interests count 1.0. Interest = the average over terms, capped at 1. Return the ids of tags that matched as `hints_used`.
2. Day 3: add an ablation to `run_eval.py`: Quick Start only, plus wishes and links, plus social. Report hit@3 for each.
3. Day 3: score the hint reader on the 15 labeled wishes and links from data and trends (share with the correct tag).

### 8. Business and validation

**Day 1**

1. Open the 4 sources cited in the proposal and confirm each number and page. Save links in `business/sources.md`.
2. Write 8-12 scenarios in `eval/scenarios.json` (format above): mix of Quick Start and Circle, budgets $20-$100, one with no eligible item, one with need-by tomorrow.
3. For each scenario, write the acceptable product ids **before** seeing the ranker output, from the catalog sheet. **(handoff: scenarios, Day 2)**

**Day 2**

1. Build the profit model in a Google Sheet with low, base and high columns and one row per input in proposal section 6: eligible gift sessions, adoption, conversion lift (percentage points), average order value, gross margin, return rate, relative return reduction, cost per return, operating cost, build cost.
2. Label every input as sourced (with link) or assumed. Compute incremental gross profit, return savings, net benefit and ROI.

**Day 3**

1. Draft `business/pilot_plan.md`: random assignment of gift-intent shoppers, primary metric gift-session conversion, guardrails 30-day return rate and on-time fulfillment, length and sample size estimate.
2. Write a one-slide competitor view: Walmart's current Sparky gift help, and 2 other retailers' gift finders.

**Day 4 to 5**

1. Finish the profit and pilot slides. **(handoff: model, Day 4)**
2. Write the 10 likeliest judge questions with short answers; rehearse them with the product lead.

**Hint board and social linking**

1. Day 1: make at least 3 scenarios use Maya's hint board, and 1 where unlinking social should change the top pick.
2. Day 2: confirm the platform facts on proposal page 3 against each platform's own developer pages, and replace the Reddit secondary source if you can.
3. Day 3: add to the Q&A sheet: why only the recipient can link an account, what givers see, how unlinking works, and what a real platform partnership would need.
4. Day 3: add "share of recipients who add a wish, link or account" as an adoption metric in the pilot plan.
