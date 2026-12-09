# Gift Circles presenter script

Presenting: Sane, Jessica, Ruoyu, Bevis, Yashi and Laura. Mehreen and xinyi built parts of the work but are not presenting.

**Target time:** 5:00 for 7 slides, live demo included. Slides 8–14 are an appendix for Q&A only.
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

**Before presenting:** from the repo root run `python3 -m service.demo`, open http://127.0.0.1:5173, click **Reset demo**. Open **My Circle** with Maya selected, click **Photography** to clear it so no interests are selected, set the budget to $35 and Need by to Dec 18. Sharing on. Keep the backup video ready (`media/gift_circles_backup_demo.mp4`). Run sheet with timings: `docs/rehearsal_checklist.md`.

## 1 · Cover · 0:00–0:15 · Sane

Jordan has $50 to buy his niece Maya a graduation gift by December 18. He knows she likes photography, but not what she'd actually want, and it has to arrive in time. Gift Circles is how Sparky helps him finish that job.

## 2 · Problem and gap · 0:15–0:50 · Sane

Gifting is hard: in Accenture's 2025 survey, 76% of shoppers reported choice overload and 85% said indecision makes them likely to abandon a cart. And 22% buy at the last minute. Sparky, Target and Amazon all suggest gifts from what the shopper types in. But the person who knows the right gift is the recipient, and today she isn't part of the search. Gift Circles adds her: Quick Start works for anyone, and an optional Circle lets Maya share wishes and links, while the gift stays a surprise.

*Transition:* Let me show you what changes when Jordan uses a hint Maya chose to share.

## 3 · Live demo · 0:50–2:00 · Jessica narrates, Ruoyu drives

Jordan knows Maya is graduating, but honestly not what she's into. So he enters no interests: graduation, $35, needed by December 18.

[**Find 3 gifts**] Because Maya shares hints, the top pick is black-and-white film for $14.99, and the reason says it came from a wish Maya saved. Notice the line at the top: Jordan gave her a camera tripod last holiday, so Sparky won't suggest it again. Every pick shows a pickup date before the 18th.

[Switch to Maya, turn off **Share hints with my Circle**, back to Jordan, same search] Same search, but without Maya's hints Sparky can only offer what's popular: a lip balm trio. Maya's choice changed the result, and Jordan never saw her wish text.

*Backup:* if the browser stalls, stay on slide 3 and point to the two screenshots. Resume the deck by 2:00.

## 4 · Privacy · 2:00–2:35 · Bevis

Privacy is built into the data flow, not added later. Maya opts in and can hide any tag or switch all sharing off. Jordan only sees interest tags with their source, like "from Maya's wishes", never her posts or wish text. Consent is applied in one place in our API, and tests check that no raw post or wish text reaches the giver. The purchase never appears on Maya's side.

Social linking is simulated: the platforms' personal-data APIs need approvals we can't get at a $0 budget, so the pilot starts with wishes and links.

## 5 · How it works and results · 2:35–3:35 · Yashi

The prototype first removes anything over budget, out of stock, or not ready by the deadline. Then it scores what's left on the shopper's interests and Maya's approved hints. Every reason on screen is filled from catalog fields and hint sources, so the copy can't invent a price or a claim. It runs offline with templates.

To test relevance, our business lead labeled acceptable gifts for eleven scripted cases before anyone saw ranker output. A rating-only baseline got an acceptable gift in the top three once. Our ranker, with untuned weights, got six of eleven: six times the baseline, and it's the same ranker you just saw in the demo. Zero picks broke a budget, stock or deadline rule, and the empty case correctly returned nothing. The hint reader found the expected interest tag in all 15 labeled wishes and links; 12 were exact matches, and the other 3 also added a brand tag. It's a small scripted test, which is exactly why we're asking for a pilot.

*If asked about the misses:* S01 and S08–S10 rank film and photo accessories first; the labels list only cameras and a camera bag. Labels were left as written.

## 6 · Business case · 3:35–4:20 · Laura

Here's our decision rule: Gift Circles pays for itself if shoppers who use it convert 1.33 percentage points more. On a 10% baseline that's a 13% relative lift, which is in line with the 10 to 15% revenue lift McKinsey reports for personalization. And the bar falls with volume: at one million gift sessions break-even is 1.33 points, at ten million it's under half a point, because the build cost is fixed. The upside we haven't counted is repeat gifting, since a Circle is reused every birthday, and Marketplace assortment from the gaps we log. Both have a metric we'd track.

*Backup:* all inputs are labeled assumptions. At 1M sessions: low −$28,100, base −$8,240 ($25,000 gross profit + $1,760 return savings − $35,000 cost), high +$65,200. Scale rows keep the base assumptions and scale operating cost with sessions; build cost is fixed. McKinsey's figure is revenue lift, not conversion, so it's a sanity check, not proof.

## 7 · Pilot, roadmap and ask · 4:20–5:00 · Laura, Sane closes

**Laura:** We'd randomly assign eligible gift shoppers to today's Sparky or Sparky with Gift Circles, starting with wishes and links. To detect the break-even we need about 200,000 shoppers per arm, because only some shoppers use the feature; at 5,000 new shoppers a day that's about 12 weeks, and less with more traffic. We'd measure gift-session conversion, and watch returns and on-time fulfillment as guardrails.

**Sane:** If the lift clears break-even, we sync hints with Walmart Registry, add approved social linking and trend-ranked picks, and use the assortment gaps we log, like Maya's developing tank, to bring in Marketplace sellers. Our ask today: approve a 12-week pilot inside Sparky. Thank you.

## Appendix (Q&A only)

8 Brief coverage (which challenges we address) · 9 Mock checkout · 10 Sparky mockups · 11 Data sources · 12 Evaluation detail · 13 Team · 14 Sources. Answers and owners: `business/qa_sheet.md`.
