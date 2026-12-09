# Walmart Gift Circles source check

Reviewed December 7, 2026. The proposal’s evidence figures describe survey responses, industry estimates or public product features. Every numerical input in the ROI workbook is a planning assumption.

## Proposal evidence

| Ref | Finding and wording for the deck | Location and source |
|---|---|---|
| 1. Accenture | In Accenture’s 2025 holiday survey, 76% of consumers reported choice overload and 85% said frustration or indecision made them likely to abandon their carts. Both are survey responses. | 19th Annual Holiday Shopping Survey, page overview and “Stress is driving shopper dynamics.” [Accenture](https://www.accenture.com/en/insights/consulting/consumer-holiday-research?c=acn_glb_consumerholidaymediarelations_14212876&n=mrl_1024) |
| 2. SurveyMonkey | 22% of shoppers in its 2025 survey said they wait until the last minute to buy holiday gifts. | Search within the article for “22% of shoppers.” [SurveyMonkey](https://uk.surveymonkey.com/curiosity/holiday-shopping-trends-statistics/) |
| 3. NRF and Happy Returns | Retailers expected 17% of 2025 holiday sales to be returned. Use as industry context. The workbook needs Walmart’s gift-order return rate, a different population and unit. | NRF’s holiday FAQ independently confirms the figure and attributes it to the 2025 Retail Returns Landscape. The proposal’s p. 23 locator was not independently confirmed. [NRF holiday FAQ](https://cdn.nrf.com/research-insights/holiday-data-and-trends/winter-holidays/winter-holiday-faqs) · [Report landing page](https://cdn.nrf.com/research/2025-retail-returns-landscape) |
| 4. Walmart | Sparky already suggests gifts based on interests, hobbies, age range, and budget, and describes local inventory and delivery availability. | October 2026 product announcement, gifting example. [Walmart](https://corporate.walmart.com/news/2026/10/sparky-shopping-assistant-expansion) |

## Social platform checks

| Platform | Finding and pitch implication | Source |
|---|---|---|
| Instagram | Meta documents its Instagram API with Instagram Login and business scopes. Zapier corroborates the December 4, 2024 Basic Display shutdown and the Business or Creator account requirement for its integration. The legacy Meta shutdown announcement was inaccessible during the check. Use simulated linking for the prototype. | [Meta changelog](https://developers.facebook.com/docs/instagram/platform/instagram-api/changelog/) · [Zapier shutdown notice](https://help.zapier.com/hc/en-us/articles/32429170578317-Instagram-app-deprecation-on-Dec-4-2024) |
| TikTok | Display API requires approvals for Login Kit and TikTok API products plus granted scopes for basic user information and video listing. These permissions establish profile and video access. Keep the pitch limited to approved data and avoid promising likes. | [TikTok Display API setup](https://developers.tiktok.com/doc/display-api-get-started) |
| Pinterest | Pinterest assigns Trial access after approval and documents a public privacy-policy link during review for Standard access. Current documentation did not establish a blanket restriction on non-business pinner data. Prototype uses recipient-provided public board or product links. | [Pinterest access tiers](https://developers.pinterest.com/docs/key-concepts/access-tiers/) |
| Reddit | Reddit documents 100 queries per minute per OAuth client ID for clients eligible for free Data API access. Its official wiki did not substantiate the proposal’s October 31, 2026 closure claim. Omit the date and use Reddit’s wiki as the replacement source. | [Reddit Data API Wiki](https://support.reddithelp.com/hc/en-us/articles/16160319875092-Reddit-Data-API-Wiki) |
| Bluesky | The author-feed route is publicly callable on the public AppView without authentication. Public read access and consent to use signals in Gift Circles are separate decisions. | [Bluesky author feed](https://docs.bsky.app/docs/api/app-bsky-feed-get-author-feed) |

## Competitor references

- Walmart’s October 2026 announcement describes its gifting suggestions and local inventory. [Walmart Sparky](https://corporate.walmart.com/news/2026/10/sparky-shopping-assistant-expansion)
- Target’s Gift Finder accepts conversational details about a recipient or occasion and suggests gifts. [Target announcement](https://corporate.target.com/press/release/2025/11/target-launches-new-ai-powered-features-to-make-holiday-shopping-easier%2C-smarter-and-more-fun)
- Amazon describes holiday gift discovery through its AI shopping assistant, shopping guides and personalized recommendations. [About Amazon](https://www.aboutamazon.com/news/retail/amazon-shopping-tips-holiday-gifts)
