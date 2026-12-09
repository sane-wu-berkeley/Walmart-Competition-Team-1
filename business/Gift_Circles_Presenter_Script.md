# Gift Circles presenter script

**Target time:** 4:45, including the live demo. Slide 7 is for Q&A.

Before rehearsal, run `python -m service.demo` from the repository root and open `http://127.0.0.1:5173`. The demo setup and screenshot fallback are on slide 3.

## Slide 1 · 0:00–0:20 — Opening

**Say aloud**

Jordan has $50 to buy his niece Maya a graduation gift by December 18. He knows she likes photography. He still has to find something she’d enjoy and make sure she gets it on time. Gift Circles gives him a shortlist inside Sparky.

## Slide 2 · 0:20–1:00 — Problem and solution

**Say aloud**

Buying a gift takes two decisions. What would Maya like, and what can Jordan actually get in time? Quick Start asks for the occasion, budget, deadline and interests. Sparky then explains up to three gifts with pickup or delivery options. If Maya joins a Gift Circle, she can add wishes and links for Jordan to use now or for another occasion. She chooses what to share, can pause sharing at any time, and the gift stays a surprise.

**Transition**

Let me show you what changes when Jordan uses a hint Maya chose to share.

## Slide 3 · 1:00–2:10 — Live demo

**Presenter cue**

Before presenting: Open the local API demo. In My Circle, set Maya, Graduation, $35, Dec 18, Photography and Music. Make sure sharing is on.

**Say aloud**

Here’s Jordan’s search. He’s looking for a graduation gift under $35. He entered photography and music, and he needs the gift by December 18.

[Click Find 3 gifts.] With sharing on, the first pick is film for $14.99. The reason says it came from a wish Maya saved.

[Switch to Maya. Turn off Share hints with my Circle. Return to Jordan and repeat the same search.] Now headphones are first at $18.99 because Jordan entered music. Both picks show a pickup date. We kept the search the same, so you can see exactly what the sharing choice changes.

**Backup or Q&A**

If the browser stalls, stay on slide 3 and point to the two screenshots. Resume the deck by 2:10.

## Slide 4 · 2:10–3:20 — How we built and tested it

**Say aloud**

The prototype first removes items that are over budget, out of stock, or unavailable by the deadline. It then ranks eligible gifts based on the shopper’s interests and any approved hints. Each pick comes with a reason and a fulfillment option.

To test relevance, we defined acceptable gifts in advance for eleven scripted cases. An acceptable gift appeared in the top three once with the rating-only baseline, six times with the offline ranker, and eleven times with the separate rules-based ranker in the live demo. We saw zero budget, stock or deadline violations. A twelfth case with no eligible gifts correctly returned no picks.

These are results from a small scripted test. We still need a pilot to see how actual shoppers use it.

**Backup or Q&A**

If asked about the effect of hints: Each hint configuration scored 1 out of 4 in the smaller test. The demo shows hints can change an individual recommendation.

## Slide 5 · 3:20–4:15 — Business case

**Say aloud**

The business question is whether that easier search leads to enough additional purchases to cover the cost. In our year-one model, the low case loses about $28,000, the base case loses about $8,200, and the high case gains about $65,200.

The base case assumes one million eligible sessions, twenty percent adoption, and a one-percentage-point conversion lift among shoppers who use the feature. With those assumptions, we estimate about two thousand additional orders. After margin, return-handling savings and incremental costs, the feature breaks even at a lift of 1.33 percentage points among users. That’s the threshold we’d use to interpret the pilot.

**Backup or Q&A**

If asked about the base-case math: $25,000 incremental gross profit + $1,760 return-handling savings − $35,000 incremental costs = −$8,240. These are modeled assumptions.

## Slide 6 · 4:15–4:45 — Pilot and close

**Say aloud**

We’re asking Walmart to pilot Gift Circles inside Sparky, starting with wishes and saved links. We’d randomly assign eligible gift shoppers to the current experience or Gift Circles and compare how many sessions turn into a purchase. We’d also measure time to shortlist, on-time fulfillment and 30-day returns. Those results would tell Walmart whether to scale it. Thank you.

## Slide 7 · Q&A only — Mock checkout

**Presenter cue**

If demonstrating checkout, turn sharing back on, choose the Mini Instant Film Twin Pack, draft a note, select Store pickup and place the mock order.

**Say aloud**

The prototype also goes through checkout. The giver can draft a gift note, choose store pickup and place a mock order. The order confirmation stays on the giver’s side, so Maya can manage her hints and the gift stays a surprise. This prototype uses a sample catalog, simulated fulfillment and synthetic social posts.
