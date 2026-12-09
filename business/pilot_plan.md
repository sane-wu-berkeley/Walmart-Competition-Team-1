# Walmart Gift Circles pilot plan

## Decision and assignment

Test whether adding Quick Start and Gift Circles to Sparky increases gift-session conversion while maintaining on-time fulfillment and 30-day order return performance. Randomize eligible signed-in shoppers 1:1 on their first qualifying gift-intent session and keep assignment stable across devices and sessions.

| Arm | Experience |
|---|---|
| Control | Existing Sparky gifting experience |
| Treatment | Existing Sparky plus Quick Start and recipient-controlled Gift Circles. Start with saved wishes and links. Include real social linking only after platform approval and consent review. |

Define gift intent through the same pre-assignment signals in both arms, such as entering from a gift hub or starting a gifting prompt. Analyze every assigned shopper in their assigned arm, including those who skip the feature. Use stable assigning IDs and monitor cross-arm invitations. Limit creation of new pilot Circles to treatment and keep control shoppers in their assigned shopper-facing experience. Document potential spillover from people who act as both shoppers and recipients.

## Measures

| Metric | Definition |
|---|---|
| Primary · Gift-session conversion | Eligible gift-intent sessions with a completed attributed gift order within the same session ÷ all eligible gift-intent sessions. Use a common session definition and attribution rule. Count one converted session even when it has multiple orders. |
| Guardrail · 30-day order return rate | Gift orders with at least one return initiated within 30 days of fulfillment ÷ fulfilled gift orders with a complete 30-day window. |
| Guardrail · On-time fulfillment | Gift orders ready for pickup or delivered by the first promised deadline ÷ eligible gift orders with a due, recorded promise. Count due, unfulfilled orders as misses. Report cancellations and missing promises separately. |
| Adoption · Recipient contribution | Unique activated treatment recipients adding at least one wish, link, or approved social account within 14 days ÷ unique activated treatment recipients with a complete 14-day window. Report source-specific rates and invitation acceptance alongside it. |
| Diagnostic · Treatment usage | Treatment gift-intent sessions that use Quick Start or Gift Circles ÷ all eligible treatment sessions. Use as a funnel diagnostic. |

Report the absolute conversion difference in percentage points and a 95% confidence interval. Account for repeat sessions by clustering at the shopper level. Pre-register guardrail tolerances with fulfillment and returns owners before launch. Provisional discussion thresholds are no more than a 1 pp increase in the order return rate and no more than a 1 pp decrease in on-time fulfillment. Review both the point estimates and uncertainty before expanding.

## Length and sample size

The planning assumptions are 10% baseline conversion, a **0.5 percentage-point minimum detectable lift** across all assigned eligible sessions, two-sided 5% significance and 80% power. A two-proportion calculation gives about **57,763 independent observations per arm** at 10.0% versus 10.5%. A rough 20% planning buffer gives a starting target of **70,000 shoppers per arm**, subject to recalculation with historical session frequency, variability and clustering. Check expected volumes during a short instrumentation run-in.

At an assumed 5,000 newly eligible shoppers per day across both arms, enroll for about **28 days** to cover full weekly cycles. Read the final returns guardrail after the last included order has a full 30-day window following fulfillment. Extend beyond 28 days if volume falls short. The guardrails need their own power checks.

The ROI workbook’s base case implies a smaller **+0.20 pp** effect across all eligible sessions (20% adoption × 1.0 pp lift among users). Detecting that effect would take about **356,335 independent observations per arm before clustering adjustments**, so the 28-day design can miss a lift at that scale. Use historical volume and the business-relevant effect to decide whether to extend the pilot.

## What to record and how to update ROI

- Log assignment, gift-intent entry, feature usage, recommendation impressions, checkout, first fulfillment promise, actual fulfillment, returns, recipient activation and contribution. Keep source-type and consent-state events separate from raw content.
- Before launch, verify stable assignment, event coverage and denominator definitions. Review privacy incidents and fulfillment defects during the test.
- Feed the observed lift across all assigned eligible sessions directly into the realized economics. Remove the adoption multiplier for that conversion calculation. Replace order-rate, margin, return handling and operating assumptions with Walmart data as available.
- Scripted competition scenarios measure gift relevance and correctness of constraints and consent behavior. The pilot measures conversion and return outcomes. To quantify customer time saved, add an exploratory time-to-pick metric.

## Update (Dec 9): sizing the pilot to the break-even

The ROI model's break-even is a 1.33 pp conversion lift **among feature users** (base case, 1M sessions). At 20% adoption that is about **0.27 pp across all assigned eligible sessions**, which is what this intent-to-treat design measures. Detecting 10.00% vs 10.27% (two-sided 5%, 80% power) needs about **202,000 independent observations per arm** before clustering adjustments. At 5,000 newly eligible shoppers a day across both arms, that is about **81 days (about 12 weeks)**. More Walmart traffic shortens it; recompute with historical volume and clustering before launch. The 28-day, 70,000-per-arm design above can only detect a lift of about 0.5 pp across all sessions (about 2.5 pp among users), nearly double the break-even, so the deck now asks for the 12-week version.
