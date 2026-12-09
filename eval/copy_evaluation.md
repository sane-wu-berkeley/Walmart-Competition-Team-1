# AI Copy Evaluation

## 1. Hint Reader

- Wish examples: 8/8 passed
- Link examples: 7/7 passed
- Overall fixture accuracy: 100% (15/15)

All extracted interest tags matched the expected tags in the provided fixtures.

## 2. Recommendation Reasons

10/10 unit tests passed, covering:

- Wish, link, and social hint matching
- Hidden hint protection
- Interest matching
- Delivery deadline validation
- Product ratings and corroborated trends
- Maximum of three recommendation reasons

## 3. Gift Note Generator

2/2 unit tests passed, covering:

- Three occasions: graduation, birthday, and holiday
- Two tones: warm and funny
- Inclusion of approved memories only

## 4. Backend Integration

All 21 backend tests passed, including 8 existing HTTP tests.

Test command:

`python3 -m unittest discover -s service/tests -v`

## 5. Limitations

The evaluation is based on predefined fixtures and controlled unit tests. The results do not establish accuracy on unseen real-world inputs. Copy generation currently uses deterministic templates.

## 6. Catalog Output Validation

All 10 sample catalog products passed the copy generation test.

- Recommendation reasons generated: 10/10
- Gift notes generated: 10/10
- Maximum three reasons per product: 10/10
- Interest, delivery, and rating information checked.

The validation uses controlled recipient preferences
and fixed demo dates with catalog_10.json.
It evaluates copy generation rather than recommendation
accuracy.

## 7. Grounded Copy Talking Point

Our copy generation uses deterministic templates
grounded in available product data, recipient interests,
shared hints, delivery information, and approved memories.

Hidden hints are excluded from recommendation reasons,
and only giver-approved memories are included in gift notes.

The system generates up to three recommendation reasons
per product and works without external LLM calls.

Evaluation results:
- Hint reader: 15/15 fixture examples passed.
- Catalog copy generation: 10/10 products passed.
- Copy unit tests: 12/12 passed.
- Overall backend tests: 21/21 passed.