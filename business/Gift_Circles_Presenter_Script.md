# Gift Circles presenter script

Presenting: Sane, Jessica, Ruoyu, Bevis, Yashi and Laura. Mehreen and xinyi built parts of the work but are not presenting.

**Target time:** 5:00 for 7 slides, live demo included. Slides 8–13 are an appendix for Q&A only.
Deck: `business/Gift_Circles_5_Minute_Pitch.pptx` (PDF alongside). The same lines are in each slide's speaker notes.

| Slide | Time | Speaker |
|---|---|---|
| 1 Cover | 0:00–0:15 | Sane |
| 2 Problem and gap | 0:15–0:50 | Sane |
| 3 Live demo | 0:50–2:00 | Jessica narrates, Ruoyu drives |
| 4 Privacy | 2:00–2:35 | Bevis |
| 5 How it works and results | 2:35–3:35 | Yashi |
| 6 Business case | 3:35–4:20 | Laura |
| 7 Pilot, roadmap and ask | 4:20–5:00 | Laura, Sane closes |

**Before presenting:** from the repo root run `python3 -m service.demo`, open http://127.0.0.1:5173, click **Reset demo**. In **My Circle** set Maya, Graduation, $35, Dec 18, Photography and Music, with sharing on. Keep the backup video ready.

## 1 · Cover · 0:00–0:15 · Sane

Jordan has $50 to buy his niece Maya a graduation gift by December 18. He knows she likes photography, but not what she'd actually want, and it has to arrive in time. Gift Circles is how Sparky helps him finish that job.

## 2 · Problem and gap · 0:15–0:50 · Sane

Gifting is hard: in Accenture's 2025 survey, 76% of shoppers reported choice overload and 85% said indecision makes them likely to abandon a cart. And 22% buy at the last minute. Sparky, Target and Amazon all suggest gifts from what the shopper types in. But the person who knows the right gift is the recipient, and today she isn't part of the search. Gift Circles adds her: Quick Start works for anyone, and an optional Circle lets Maya share wishes and links, while the gift stays a surprise.

*Transition:* Let me show you what changes when Jordan uses a hint Maya chose to share.

## 3 · Live demo · 0:50–2:00 · Jessica narrates, Ruoyu drives

Here's Jordan's search: graduation, under $35, photography and music, needed by December 18.

[**Find 3 gifts**] With Maya's hints on, the top pick is black-and-white film for $14.99, and the reason says it came from a wish Maya saved. Every pick shows a pickup date before the 18th.

[Switch to Maya, turn off **Share hints with my Circle**, back to Jordan, same search] Same inputs, but now headphones are first, because only Jordan's answers are used. Maya's choice changed the result, and Jordan never saw her wish text.

*Backup:* if the browser stalls, stay on slide 3 and point to the two screenshots. Resume the deck by 2:00.

## 4 · Privacy · 2:00–2:35 · Bevis

Privacy is built into the data flow, not added later. Maya opts in and can hide any tag or switch all sharing off. Jordan only sees interest tags with their source, like "from Maya's wishes", never her posts or wish text. Consent is applied in one place in our API, and tests check that no raw post or wish text reaches the giver. The purchase never appears on Maya's side.

Social linking is simulated: the platforms' personal-data APIs need approvals we can't get at a $0 budget, so the pilot starts with wishes and links.

## 5 · How it works and results · 2:35–3:35 · Yashi

The prototype first removes anything over budget, out of stock, or not ready by the deadline. Then it scores what's left on the shopper's interests and Maya's approved hints. Every reason on screen is filled from catalog fields and hint sources, so the copy can't invent a price or a claim. It runs offline with templates.

To test relevance, our business lead labeled acceptable gifts for eleven scripted cases before anyone saw ranker output. A rating-only baseline got an acceptable gift in the top three once. Our ranker, with untuned weights, got six of eleven. Zero picks broke a budget, stock or deadline rule, and the empty case correctly returned nothing. The hint reader found the right interest tag in 15 of 15 labeled wishes and links. It's a small scripted test, which is exactly why we're asking for a pilot.

*If asked about 11/11:* the demo uses a simpler rules-based ranker built alongside these demo cases, so it scores 11 of 11. We don't count that as evidence; the untuned ranker is the honest number.

## 6 · Business case · 3:35–4:20 · Laura

Does an easier search lead to enough extra purchases to pay for itself? In our year-one model at one million eligible gift sessions, the low case loses about $28,000, the base case about $8,200, and the high case gains about $65,000. The number that matters is the break-even: the feature pays for itself if shoppers who use it convert 1.33 percentage points more. That's the threshold the pilot is designed to test.

*Backup:* base case = $25,000 incremental gross profit + $1,760 return-handling savings − $35,000 costs = −$8,240. 20% adoption, +1.00 pp lift among users, $50 order, 25% margin. All inputs are labeled assumptions.

## 7 · Pilot, roadmap and ask · 4:20–5:00 · Laura, Sane closes

**Laura:** We'd randomly assign eligible gift shoppers to today's Sparky or Sparky with Gift Circles, about 70,000 per arm for 28 days, starting with wishes and links. We'd measure gift-session conversion, and watch returns and on-time fulfillment as guardrails.

**Sane:** If the lift clears 1.33 points, we add approved social linking and trend-ranked picks, and use the assortment gaps we log, like Maya's developing tank, to bring in Marketplace sellers. Our ask today: approve a 28-day pilot inside Sparky. Thank you.

## Appendix (Q&A only)

8 Mock checkout · 9 Sparky mockups · 10 Data sources · 11 Evaluation detail · 12 Team · 13 Sources. Answers and owners: `business/qa_sheet.md`.
