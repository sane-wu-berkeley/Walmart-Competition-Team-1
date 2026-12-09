import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_EXECUTABLE || undefined,
  headless: true,
});
const origin = process.env.DEMO_URL || 'http://127.0.0.1:5173';
const page = await browser.newPage();
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const action = (name, extra = '') => page.locator(`[data-action="${name}"]${extra}`);
const button = name => page.getByRole('button', { name, exact: true });
const visible = locator => locator.waitFor({ state: 'visible' });

async function api(path, click, method = 'POST') {
  const [response] = await Promise.all([
    page.waitForResponse(r => new URL(r.url()).pathname === `/api/${path}` && r.request().method() === method),
    click(),
  ]);
  assert.equal(new URL(response.url()).origin, origin);
  assert.match(await response.headerValue('server'), /Python/);
  const body = await response.json();
  assert.equal(response.ok(), true, JSON.stringify(body));
  console.log(method, `/api/${path}`, response.status());
  return { body, request: response.request().postDataJSON() };
}

async function reset() {
  page.once('dialog', dialog => dialog.accept());
  await api('demo/reset', () => action('reset').click());
  await visible(page.locator('#gift-form'));
}

async function findGifts() {
  const result = await api('recommendations', () => button('Find 3 gifts').click());
  assert.equal(result.body.ranking_source, 'ranker');
  await visible(page.locator('.pick-card').first());
  return result;
}

async function switchSharing(key) {
  return api('sharing', () => page.locator(`label:has([data-sharing="${key}"])`).click(), 'PATCH');
}

try {
  await page.goto(origin);
  await visible(page.getByText('API demo', { exact: true }));
  assert.equal(await page.locator('.brand').textContent(), 'Gift Circles demo');
  await reset();

  await page.getByLabel('Budget in US dollars').fill('50');
  await page.getByLabel('Need by').fill('2026-12-18');
  assert.equal(await page.getByLabel('Recipient', { exact: true }).inputValue(), 'Maya');
  assert.equal(await button('photography').getAttribute('aria-pressed'), 'true');
  const first = await findGifts();
  assert.equal(first.body.picks.length, 3);
  assert.equal(await page.locator('.pick-card').getByText('Sample data', { exact: true }).count(), 3);
  assert.equal(await page.locator('.pick-card .trending').count(), 0);
  assert.equal(first.body.active_hint_count, 0);
  assert.equal(first.body.eligible_count, 83);
  await visible(page.getByText('Fits an interest in photography', { exact: true }).first());

  const reduced = await api('recommendations', () => button('Under $35').click());
  assert.equal(reduced.request.budget, 35);
  assert(reduced.body.picks.every(pick => pick.product.price <= 35));
  assert(reduced.body.eligible_count < first.body.eligible_count);
  assert.equal(await page.getByLabel('Budget in US dollars').inputValue(), '35');

  await api('notes', () => action('choose', '[data-id="P003"]').click());
  await visible(page.locator('.order-summary dd').getByText('$35.00', { exact: true }));
  await visible(page.locator('.order-summary dd').getByText('$15.01', { exact: true }));
  await button('Use this note').click();
  await visible(page.locator('.order-summary dd').getByText('$15.01', { exact: true }));
  await button('Back to gift note').click();
  await action('back-gifts').click();

  await action('hints').first().click();
  await page.getByLabel('Your wish').fill('I would love a camera for film photography.');
  await api('wishes', () => button('Save wish').click());
  await visible(page.getByText('Saved wish: I would love a camera for film photography.', { exact: true }));
  const cachedUrl = 'https://www.bhphotovideo.com/c/product/1171821-REG/fujifilm_16437396_instax_mini_film_twin.html';
  async function saveLinkNote(note) {
    await page.getByLabel('Product link').fill(cachedUrl);
    await page.getByLabel('A little context').fill(note);
    const { body } = await api('links', () => button('Add link').click());
    assert.equal(body.link.note, note);
    assert(body.cached);
    return body.recipient.hint_tags.filter(hint => hint.source_id === body.link.id);
  }
  const edited = await saveLinkNote('I also like hiking');
  assert.deepEqual(edited.find(hint => hint.tag === 'hiking').supported_by, ['note']);
  const cleared = await saveLinkNote('');
  assert(!cleared.some(hint => hint.tag === 'hiking'));
  assert.deepEqual(cleared.find(hint => hint.tag === 'photography').supported_by, ['page']);
  await api('social/connection', () => button('Unlink').click());
  await button('Connect').click();
  const social = await api('social/connection', () => button('Connect demo account').click());
  assert(social.body.recipient.hint_tags.some(h => h.source === 'social'));

  await action('circle').click();
  await button('photography').click();
  assert.equal(await button('photography').getAttribute('aria-pressed'), 'false');
  const shared = await findGifts();
  assert.deepEqual(shared.request.interests, []);
  assert.equal(shared.body.picks[0].product.id, 'P002');
  assert(shared.body.active_hint_count > 0);
  await visible(page.locator('.hint-reason').getByText('From a wish Maya saved', { exact: true }).first());

  await action('hints').first().click();
  await switchSharing('social');
  await action('circle').click();
  const socialOff = await findGifts();
  assert(socialOff.body.active_hint_count < shared.body.active_hint_count);

  await action('hints').first().click();
  await switchSharing('sharing_enabled');
  await visible(page.locator('.count-pill').getByText('Paused', { exact: true }));
  assert.equal(await page.locator('.source-switches input:disabled').count(), 3);
  await action('circle').click();
  const mayaOff = await findGifts();
  assert.deepEqual(mayaOff.request, socialOff.request);
  assert.equal(socialOff.body.picks[0].product.id, 'P002');
  assert.equal(mayaOff.body.picks[0].product.id, 'P058');
  assert.equal(mayaOff.body.active_hint_count, 0);
  assert.equal(mayaOff.body.general_fallback, true);
  await visible(page.getByRole('heading', { name: 'Lip Balm Trio', exact: true }));
  assert.equal(await page.locator('.shared-tags').count(), 0);
  assert.equal(await page.getByText('From a wish Maya saved', { exact: true }).count(), 0);
  await action('recipient', '[data-id="R2"]').click();
  const sam = await findGifts();
  assert.equal(sam.body.active_hint_count, 0);
  await visible(page.getByText(/Sam isn’t sharing hints/));

  await action('hints').first().click();
  await switchSharing('sharing_enabled');
  await action('circle').click();
  const over = await api('link-match', () => action('match-link', '[data-id="L1"]').click());
  assert.equal(over.body.match.product.id, 'P009');
  await visible(page.getByRole('heading', { name: 'Link to shelf', exact: true }));
  await visible(page.getByText('Over your $35.00 budget', { exact: true }));
  await api('notes', () => button('Set budget to $79.99 and choose').click());
  await visible(page.locator('.order-summary dd').getByText('$79.99', { exact: true }));
  await action('back-gifts').click();
  assert.equal(await page.getByLabel('Budget in US dollars').inputValue(), '79.99');
  await page.getByLabel('Budget in US dollars').fill('35');

  const gap = await api('link-match', () => action('match-link', '[data-id="L5"]').click());
  assert.equal(gap.body.match, null);
  assert.equal(gap.body.gap_logged, true);
  await visible(page.getByText('No close match in this assortment', { exact: true }));
  await visible(page.locator('.gap-status.badge.warning'));
  await action('back-gifts').first().click();

  await findGifts();
  await api('notes', () => action('choose', '[data-id="P003"]').click());
  await visible(page.getByText('$35.00', { exact: true }));
  await api('notes', () => button('Short').click());
  const memory = await api('notes', () => page.getByLabel('Add a shared memory').check());
  assert.match(memory.body.note, /Big Sur/);
  await button('Use this note').click();
  await page.getByText('Store pickup', { exact: true }).click();
  let pendingRoute;
  let firstCheckout;
  await page.route('**/api/checkout', async route => {
    pendingRoute = route;
    firstCheckout = route.request().postDataJSON();
    const accepted = await route.fetch();
    assert.equal((await accepted.json()).id, 'MOCK-1001');
    // Hold the response after Python has accepted the order.
  }, { times: 1 });
  await button('Place order (mock)').click();
  await page.getByText('The backend took too long. Please try again.', { exact: true })
    .waitFor({ state: 'visible', timeout: 18000 });
  assert(firstCheckout.request_id);
  await pendingRoute.abort().catch(() => {});
  const order = await api('checkout', () => button('Place order (mock)').click());
  assert.equal(order.request.request_id, firstCheckout.request_id);
  assert.equal(order.request.request.budget, 35);
  assert.equal(order.body.fulfillment.method, 'pickup');
  assert.equal(order.body.id, 'MOCK-1001');
  await visible(page.getByText('MOCK-1001', { exact: true }));
  await visible(page.getByRole('heading', { name: 'Start a Circle with Maya?', exact: true }));
  await button('Invite').click();
  await visible(page.getByText('Demo invitation previewed. No invitation was sent.', { exact: true }));

  const [privateView] = await Promise.all([
    page.waitForResponse(r => new URL(r.url()).searchParams.get('actor') === 'recipient'),
    action('hints').first().click(),
  ]);
  const recipientJson = await privateView.text();
  assert.doesNotMatch(recipientJson, /MOCK-|private_selections|Mini Instant Film Twin Pack/);
  await visible(page.getByText('Viewing as Maya'));
  assert.equal(await page.getByText('MOCK-1001', { exact: true }).count(), 0);
  await reset();
  assert.equal(await page.getByLabel('Budget in US dollars').inputValue(), '50');

  await page.getByRole('textbox', { name: 'Refine your gift search' }).fill('art under $35');
  const trending = await api('recommendations', () => page.getByRole('textbox', { name: 'Refine your gift search' }).press('Enter'));
  const expectedTrending = trending.body.picks.filter(pick => pick.trend?.corroborated && !pick.trend.illustrative).length;
  assert(expectedTrending > 0);
  await visible(page.locator('.pick-card .trending').first());
  assert.equal(await page.locator('.pick-card .trending').count(), expectedTrending);

  await reset();
  await action('circle').click();
  await button('photography').click();
  await button('hiking').click();
  await findGifts();
  await visible(page.locator('.hint-reason').getByText('Maya posts a lot about hiking', { exact: true }).first());

  await page.route('**/api/recommendations', route => route.fulfill({
    status: 503, json: { error: 'Simulated Python API failure' },
  }));
  await button('Find 3 gifts').click();
  await visible(page.getByText('Simulated Python API failure', { exact: true }));
  assert.equal(await page.locator('.pick-card').count(), 0);
  assert.deepEqual(errors, []);
  console.log('Browser walkthrough, network checks, and visible API error passed.');
} finally {
  await browser.close();
}
