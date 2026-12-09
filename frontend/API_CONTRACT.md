# Gift Circles frontend/backend contract

The Python API runs with `python3 -m service.demo` from the repository root. Successful calls return JSON directly. Errors return a non-2xx response with `{"error":"Human-readable message"}`. Dates use YYYY-MM-DD and money is numeric USD. The HTTP adapter uses a 12-second timeout and shows API failures.

## Common request

```json
{
  "mode": "circle",
  "recipient_id": "R1",
  "recipient_name": "Maya",
  "relationship": "niece",
  "occasion": "graduation",
  "budget": 50,
  "need_by": "2026-12-18",
  "interests": ["photography"],
  "fulfillment": "either",
  "demo_today": "2026-12-10"
}
```

`mode`: quick/circle. `fulfillment`: either/pickup/delivery. Interests: 0–3 known interest names. In quick mode, optional `recipient_name` is caller-provided. In circle mode, derive recipient identity and permissions on the server.

Optional `refine_text` (up to 300 chars, recommendations only): free text such as "under $35", "pickup only", "delivery only" or an interest name. The server applies it on top of the request fields, the same way the frontend chat box does, and returns `applied_request: {budget, fulfillment, interests}`. Text with no recognizable refinement returns 400.

## Routes

| Method / path | Request | Success |
| --- | --- | --- |
| GET `/api/bootstrap?actor=giver` | actor is giver or recipient for this demo | `{circle, interests: string[], demo_today, mode}` |
| POST `/api/recommendations` | Common request above | Recommendation response below |
| POST `/api/wishes` | `{recipient_id, text}` | `{recipient}` |
| POST `/api/links` | `{recipient_id, url, note}` | `{recipient, link, cached: boolean}` |
| PATCH `/api/sharing` | `{recipient_id, key, enabled}`; key is sharing_enabled/manual/wishes_links/social | `{recipient}` |
| PATCH `/api/hints` | `{recipient_id, tag_id, action}`; action is hide/show/delete | `{recipient}` |
| POST `/api/social/connection` | `{recipient_id, connected: boolean}` | `{recipient}` |
| POST `/api/link-match` | `{recipient_id, link_id, request: CommonRequest}` | `{link, match, gap_logged, metadata_available}` |
| POST `/api/notes` | `{mode, recipient_id, recipient_name, occasion, tone, include_memory}` | `{note: string, source: "template"}` |
| POST `/api/checkout` | `{product_id, request: CommonRequest, fulfillment: "pickup", note, private_gift, request_id?}` | Order response below |
| POST `/api/demo/reset` | `{}` | Bootstrap response |

The `circle` retains the supplied `circle_id`, `name`, `giver`, `recipients` structure. Recipient hint records retain `id`, `tag`, `source`, `source_id`, `evidence`, `confidence`, `hidden`. Giver projections omit raw wish text, social posts, hidden tags and hidden-link metadata. They include enabled sources and approved memories if global sharing is on. Recipient bootstrap returns only Maya/R1 and her own Hint Board data. Private selections and orders are excluded from both bootstrap projections.

Recipient writes require `X-Demo-Actor: recipient` and `recipient_id: R1`. Giver shopping routes accept the default actor or `X-Demo-Actor: giver`. Bootstrap takes the actor from its query parameter. These caller-controlled roles support a local, single-session demo. Production access requires authentication and identity-based authorization.

The backend fixes `demo_today` to the repository fixture and ignores any client-supplied demo date. Requests share in-memory state until reset or process restart. Re-saving an existing URL with an omitted `note` leaves it unchanged. An explicit empty string clears it. Link hints report `supported_by` as page, note, or both. A hidden or deleted hint cannot be republished by editing a note. While content still supports a hidden or deleted hint, the link and its hints are withheld from givers. The recipient can still edit the saved link. Repeating the same social connection preserves the existing tag and sharing preferences; unlinking clears derived tags and reconnecting rebuilds them from the synthetic feed.

## Recommendation response

```json
{
  "picks": [{
    "product": {"id":"P001","name":"Reusable Half-Frame 35mm Camera","category":"Electronics","tags":["photography"],"description":"Fixed-focus film camera with a built-in flash.","price":39.99,"rating":4.4,"review_count":86,"stock":14,"pickup_days":1,"delivery_days":3,"occasions":["graduation","birthday","holiday"],"image_url":"/img/P001.png","is_sample":true},
    "fulfillment": {"method":"pickup","eta":"2026-12-11"},
    "options": [{"method":"pickup","eta":"2026-12-11"},{"method":"delivery","eta":"2026-12-13"}],
    "reasons": ["From a wish Maya saved","Fits an interest in photography","Pickup ready Dec 11"],
    "trend": null,
    "trend_label": null,
    "score": 4.8,
    "relevant": true
  }],
  "eligible_count": 83,
  "matching_count": 9,
  "active_hint_count": 3,
  "general_fallback": false,
  "ranking_source": "python-demo-heuristic",
  "demo_today": "2026-12-10"
}
```

The scores/counts above illustrate the schema; calculate actual values for every request. `eligible_count` is all products meeting hard constraints; `matching_count` is the interest/hint-matching subset. Up to three picks may be returned. Return an empty list for no candidates. The frontend labels eligible alternatives if no relevant matches remain. A non-null `trend` is the supplied verified/corroborated matching snapshot with `source_note`; do not apply generic category badges to every product.

For a match, return `{link, match:{product, similarity, options}, gap_logged:false, metadata_available:true}`. For no close equivalent, use `match:null`; do not substitute a vaguely related product. Unknown URLs have `metadata_available:false`. The frontend can explicitly increase the request budget before selecting an over-budget match. Match options obey the requested fulfillment method and deadline. Matches also include `previously_gifted` so the UI can disable selection when the prior-gift rule applies. A cached gap returns `gap_logged:true` on repeat calls while recording one gap per recipient/link pair.

## Notes and orders

Supported tones are warm, funny and short. Short uses the greeting from the occasion’s warm template and appends the approved memory when requested. Memories require `include_memory:true` and `giver_approved:true`, plus permission to use that source. Generated notes must not invent memories or personal facts.

Order response:

```json
{"id":"MOCK-1001","product":{},"recipient_name":"Maya","fulfillment":{"method":"pickup","eta":"2026-12-11"},"note":"Congratulations, Maya!","private_gift":true,"is_mock":true}
```

`product` is the full supplied product object. Checkout rechecks stock, price versus budget, prior-gift policy and the requested fulfillment deadline. The optional `request_id` binds a successful request body to its original mock order until Demo Reset. Retrying the same body returns that order. Reusing the ID with a different body returns HTTP 409. Production checkout would require durable idempotency and authoritative prices and availability. This version intentionally performs no real payment, delivery booking, account linking or invitation sending.
