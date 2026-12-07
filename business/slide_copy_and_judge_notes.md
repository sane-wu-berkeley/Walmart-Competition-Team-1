# Day 3 presentation material

## Competitor slide

**Gift Circles adds recipient-controlled hints to Sparky**

| Experience | Publicly documented gifting capability |
|---|---|
| Walmart Sparky | Gift ideas by interests, hobbies, age and budget, with local stock and delivery options. |
| Target Gift Finder | Conversational gift suggestions based on the recipient or occasion. |
| Amazon | Gift discovery through Rufus, AI shopping guides and personalized recommendations. |

**What we add to Sparky:** a reusable recipient hint board for wishes and links, optional consented signals, and a private final gift selection.

Speaker note. Walmart already personalizes gifts using shopper inputs. Gift Circles tests the value of preferences that recipients share themselves and choose to keep available for future occasions. The table compares capabilities described in the linked materials.

[Walmart](https://corporate.walmart.com/news/2026/10/sparky-shopping-assistant-expansion) · [Target](https://corporate.target.com/press/release/2025/11/target-launches-new-ai-powered-features-to-make-holiday-shopping-easier%2C-smarter-and-more-fun) · [Amazon](https://www.aboutamazon.com/news/retail/amazon-shopping-tips-holiday-gifts)

## Judge Q&A for Day 3

| Expected question | Short answer |
|---|---|
| Who can link an account and why? | The recipient links their own account, because the signals come from their profile and they decide what to share with their Circle. |
| What can the giver see? | The giver can see approved interest tags and limited source evidence. For social signals, the giver sees a summary such as how many posts mention an interest. The recipient controls source sharing and can hide tags. |
| What happens when the recipient unlinks? | The design removes social-derived tags and excludes them from subsequent recommendations. Independently shared wishes and links remain available while enabled. The evaluation checks whether social attribution disappears and records whether the top pick changes. |
| What would real linking require? | Walmart would need platform approval for the specific use, scoped access and a recipient consent and revocation flow. Production design also needs data retention and deletion rules. The prototype demonstrates the flow with synthetic posts. |

## Handoff message for the team

I’ve drafted 12 catalog-checked gifting scenarios and preselected the acceptable IDs. Modeling, please use the scenario JSON and notes to compare the methods and send back per-case picks, hit@3, constraint and consent checks, precision@3, and link-tag accuracy. Backend and frontend, please point me to the integrated branch when I can run the consent, unlinking and private checkout walkthrough. Product lead, the pilot and competitor slide are ready for the deck. The ROI figures are planning assumptions pending Walmart pilot data.
