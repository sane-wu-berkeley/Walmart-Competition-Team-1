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