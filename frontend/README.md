# Gift Circles frontend — Day 2

Runnable frontend for Ruoyu Yan's role, based on Jessica's screen flow and the sample data in the supplied `main(1)` snapshot. No existing team source files were changed. This folder can be added at the repository root as `frontend/`.

## Run

Node.js 18 or newer; no dependencies, package installation, API keys, or Python service needed.

```bash
cd frontend
npm run dev
```

Open `http://localhost:5173`. Do not open `index.html` directly: module and JSON requests need HTTP. The dev server binds to localhost. Set `PORT` if that port is in use.

```bash
npm test
npm run build
```

The static output is `frontend/dist/`. For hosting, serve that folder. Source uses plain JavaScript ES modules and CSS to keep the first version portable. There are no CDN dependencies or remote fonts.

## Implemented

- Quick Start: relationship, occasion, budget, need-by date and up to three interests.
- Sparky sidebar: three eligible picks, evidence, sample prices and timing, loading/empty/error/stale states, and structured refinements (`under $35`, `delivery only`, `pickup only`, interest names).
- Circle: Maya and Sam, source-aware consent and sharing-off fallback.
- Recipient hint board: save wishes and cached product links, hide/show/delete tags, source-level sharing, connect/unlink synthetic Instagram feed.
- Link to shelf: lexical sample-catalog match, explicit budget increase for an over-budget item, no-match/uncached-link states.
- Gift note: warm/funny/short templates, editable text, explicitly opt-in approved memories.
- Mock checkout: pickup/delivery deadline checks, private-gift toggle, order confirmation. There is no charge, payment integration, real purchase or external message.
- Mobile layout, semantic forms, keyboard focus, dialog focus trap and reduced-motion support.
- Demo preferences persist in browser local storage when available. Purchases are session-only and omitted from recipient responses. Reset restores seed data.

## Demo walkthrough

1. Find a gift: photography, $50, graduation, Dec 18. Find three gifts.
2. Use `Under $35` and observe a fresh eligible set. Choosing a card is disabled when form details change until picks refresh.
3. Open My Circle. Maya's authorized hints inform the reasons; Sam uses only the giver's answers and the relationship updates to nephew.
4. Switch to Maya / Hint board. Add a photography or art wish; hide a tag. Unlink and reconnect the demo Instagram account to show the consent flow.
5. Disable Social interests, then return to My Circle. Social-derived hints are no longer used. Disable all sharing to show the fallback.
6. Restore sharing. Open the saved Instax link: the $79.99 item explicitly asks to update the $50 budget before selection. The Paterson developing-tank link has no close match.
7. Choose a gift, select a tone, optionally add the approved Big Sur memory, edit the note, choose fulfillment, and place the mock order.
8. Switch to Maya. The recipient hint board never displays the gift or order.

All timing uses a fixed demo date, **2026-12-10**, aligned with `data/demo_cases.json`; the default need-by date is **2026-12-18**. These dates can be changed together in `src/core.js` and `src/app.js` when preparing a new walkthrough. They are not today's real date.

## Backend handoff

`src/api.js` is the only UI service boundary. `src/config.js` currently sets `mode: 'mock'`. The mock facade and HTTP adapter have the same method names. See **API_CONTRACT.md** for the proposed endpoints and payloads; they are new handoff proposals, not claims that the existing repository implements them.

The current recommender is a transparent frontend demo heuristic. It first checks stock, budget, fulfillment and prior gifts, then scores explicit interests and authorized hints. Link matching is lexical. These do not replace Mehreen's final weighted ranker / TF-IDF implementation, and their results are not evaluation evidence.

Yashi's existing Python functions remain the team's authoritative backend copy components. This mock uses the same supplied note templates, adds a short first-sentence variant, and implements phrase-aware local hint extraction to make the UI operable. Discuss the extra short tone and final source/evidence formatting before switching to the backend.

Change config to `mode: 'api'` only after agreeing the contract. API mode shows request failures and never silently substitutes mock data. The backend must enforce actor authorization, source consent, hidden-tag rules, private order isolation and purchase validation. The Jordan/Maya switch and local storage are **demo state, not production access control**. No real social feed is fetched or stored.

## Data and provenance

Copied from the provided repository: 102 sample catalog rows, the fictional Circle, 20 synthetic posts, seven cached link descriptions, nine trend snapshots and the copy templates. All product illustrations are original SVG placeholders, not photographs or promises about an actual Walmart listing. Prices and fulfillment remain sample data. Unknown product URLs are saved but are not fetched or analyzed.

The trend badge is shown only for a relevant topic with `corroborated: true` and `illustrative: false`. Its tooltip retains the supplied source note; US Google Trends and global English Wikipedia data are distinct geographies. This frontend does not independently certify the supplied observations.

## Files

- `src/app.js`: views, form state, user interactions and navigation.
- `src/api.js`, `src/config.js`: mock/HTTP boundary and configuration.
- `src/mock-service.js`: local mock endpoints and persistent demo hints.
- `src/core.js`: pure filtering, privacy projections, hint extraction, matching and note generation.
- `src/illustrations.js`: original SVG assets.
- `styles.css`: responsive visual design.
- `tests/prototype.test.mjs`: meaningful policy, filtering and checkout checks using the actual supplied data.
- `scripts/dev.mjs`, `scripts/build.mjs`: dependency-free local server and static build.

## Integrate into the team repository

Copy only the `frontend/` folder into the current repository, retaining all existing `data/`, `service/`, `pipeline/` and `design/` work. The frontend carries a demo snapshot in its own `data/` folder so it runs independently. Replace that snapshot or the API adapter during integration. Do not copy any preview hosting identity or Git metadata from a hosted preview into the team repository.
