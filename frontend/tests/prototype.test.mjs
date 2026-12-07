import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { MockService } from '../src/mock-service.js';
import { clone, visibleHints, projectCircle, recommendProducts, generateNote, readSocial, matchCatalogLink } from '../src/core.js';
const load = async name => JSON.parse(await readFile(new URL(`../data/${name}.json`, import.meta.url), 'utf8'));
const data = { catalog: await load('catalog'), circle: await load('circle'), trends: await load('trends'), interests: await load('interests'), links: await load('link_cache'), templates: await load('templates'), social: await load('social-R1') };
const request = { mode: 'circle', recipient_id: 'R1', recipient_name: 'Maya', relationship: 'niece', occasion: 'graduation', budget: 50, need_by: '2026-12-18', interests: ['photography'], fulfillment: 'either', demo_today: '2026-12-10' };
test('recommendations enforce budget, stock, timing, and previous gifts', () => {
  const result = recommendProducts(data.catalog, data.trends, data.circle.recipients[0], request);
  assert.equal(result.picks.length, 3);
  for (const p of result.picks) { assert.ok(p.product.price <= 50); assert.ok(p.product.stock > 0); assert.ok(p.fulfillment.eta <= request.need_by); }
  for (const product of data.catalog.filter(p => ['P009', 'P012', 'P014', 'P044'].includes(p.id))) {
    const only = recommendProducts([product], data.trends, data.circle.recipients[0], request); assert.equal(only.picks.length, 0, product.id);
  }
});
test('budget and delivery refinements change the eligible set', () => {
  const recipient = data.circle.recipients[0];
  const base = recommendProducts(data.catalog, data.trends, recipient, request);
  const refined = recommendProducts(data.catalog, data.trends, recipient, { ...request, budget: 35, fulfillment: 'delivery' });
  assert.ok(refined.eligible_count < base.eligible_count);
  assert.ok(refined.picks.every(p => p.product.price <= 35 && p.fulfillment.method === 'delivery'));
});
test('invalid budgets and dates are rejected; zero matches are a valid result', () => {
  for (const patch of [{ budget: 0 }, { budget: -1 }, { budget: NaN }, { need_by: '2026-12-01' }, { need_by: '' }]) assert.throws(() => recommendProducts(data.catalog, data.trends, null, { ...request, ...patch }));
  assert.equal(recommendProducts(data.catalog, data.trends, null, { ...request, budget: .01 }).picks.length, 0);
});
test('global and source consent exclude hints from ranking and explanations', () => {
  const r = clone(data.circle.recipients[0]); r.sharing_enabled = false;
  assert.deepEqual(visibleHints(r), []);
  const off = recommendProducts(data.catalog, data.trends, r, { ...request, interests: [] });
  assert.equal(off.active_hint_count, 0);
  assert.ok(off.picks.every(p => p.reasons.every(reason => !reason.includes('Maya'))));
  r.sharing_enabled = true; r.sources_enabled.social = false;
  assert.ok(visibleHints(r).every(h => h.source !== 'social'));
});
test('hidden link metadata does not leak into giver projection', () => {
  const circle = clone(data.circle); circle.recipients[0].hint_tags.find(h => h.source === 'link').hidden = true;
  const giver = projectCircle(circle, 'giver');
  assert.ok(!giver.recipients[0].links.some(l => l.id === 'L1'));
  assert.ok(!('wishes' in giver.recipients[0]));
  assert.ok(!('private_selections' in giver));
  assert.ok(!('posts' in giver.recipients[0].social));
});
test('sharing-off recipient uses only giver answers', () => {
  const service = new MockService(data);
  const response = service.recommend({ ...request, recipient_id: 'R2' });
  assert.equal(response.active_hint_count, 0);
  assert.ok(response.picks.every(p => p.reasons.every(reason => !reason.includes('Maya') && !reason.includes('Sam'))));
});
test('social connection is synthetic and unlink removes social-derived tags', () => {
  const service = new MockService(data); service.connect({ recipient_id: 'R1', connected: true });
  assert.ok(service.recipient('R1').hint_tags.some(h => h.source === 'social'));
  assert.deepEqual(readSocial(data.social, data.interests).map(h => h.tag), ['photography', 'hiking']);
  service.connect({ recipient_id: 'R1', connected: false });
  assert.ok(!service.recipient('R1').social.linked); assert.ok(!service.recipient('R1').hint_tags.some(h => h.source === 'social'));
});
test('wishes and cached links generate editable interest evidence', () => {
  const service = new MockService(data);
  service.saveWish({ recipient_id: 'R1', text: 'A watercolor painting kit would be lovely' });
  assert.ok(service.recipient('R1').hint_tags.some(h => h.tag === 'art'));
  assert.throws(() => service.saveWish({ recipient_id: 'R1', text: '  ' }));
  const added = service.addLink({ recipient_id: 'R1', url: 'https://example.org/new-product', note: 'A new idea' });
  assert.equal(added.cached, false); assert.equal(added.link.fetched, false);
  assert.throws(() => service.addLink({ recipient_id: 'R1', url: 'javascript:alert(1)' }));
});
test('matching identifies the camera and leaves the seeded assortment gap empty', () => {
  const r = data.circle.recipients[0];
  assert.equal(matchCatalogLink(r.links.find(l => l.id === 'L1'), data.catalog)?.product.id, 'P009');
  assert.equal(matchCatalogLink(r.links.find(l => l.id === 'L5'), data.catalog), null);
});
test('hidden hints and disabled sharing also block link matching', () => {
  const service = new MockService(data);
  service.tag({ recipient_id: 'R1', tag_id: 'T2', action: 'hide' });
  assert.throws(() => service.match({ recipient_id: 'R1', link_id: 'L1', request }), /hidden/);
  service.sharing({ recipient_id: 'R1', key: 'sharing_enabled', enabled: false });
  assert.throws(() => service.match({ recipient_id: 'R1', link_id: 'L5', request }), /not sharing/);
});
test('assortment gaps are recorded once per session and cleared on reset', () => {
  const service = new MockService(data);
  const body = { recipient_id: 'R1', link_id: 'L5', request };
  assert.equal(service.match(body).gap_logged, true);
  service.match(body); assert.equal(service.assortmentGaps.length, 1);
  service.reset(); assert.equal(service.assortmentGaps.length, 0);
});
test('warm, funny and short notes work; memories require explicit approval', () => {
  for (const occasion of ['birthday', 'graduation', 'holiday']) for (const tone of ['warm', 'funny', 'short']) assert.ok(generateNote(data.templates, data.circle.recipients[0], occasion, tone).note.includes('Maya'));
  const r = { name: 'Maya', memories: [{ text: 'A private memory', giver_approved: false }, { text: 'Big Sur', giver_approved: true }] };
  assert.ok(!generateNote(data.templates, r, 'graduation', 'warm').note.includes('Big Sur'));
  const note = generateNote(data.templates, r, 'graduation', 'warm', true).note;
  assert.ok(note.includes('Big Sur')); assert.ok(!note.includes('private memory'));
});
test('notes no longer use memories when sharing is disabled', () => {
  const service = new MockService(data); service.sharing({ recipient_id: 'R1', key: 'sharing_enabled', enabled: false });
  assert.ok(!service.note({ mode: 'circle', recipient_id: 'R1', occasion: 'graduation', tone: 'warm', include_memory: true }).note.includes('Big Sur'));
});
test('checkout validates again and private orders never enter recipient responses', () => {
  const service = new MockService(data); const body = { product_id: 'P001', request, fulfillment: 'pickup', note: 'Congratulations!', private_gift: true };
  assert.throws(() => service.checkout({ ...body, product_id: 'P009' }), /exceeds/);
  assert.throws(() => service.checkout({ ...body, product_id: 'P012' }), /unavailable/);
  assert.throws(() => service.checkout({ ...body, product_id: 'P014' }), /date/);
  assert.throws(() => service.checkout({ ...body, product_id: 'P044' }), /previously/);
  const order = service.checkout(body); assert.equal(order.id, 'MOCK-1001'); assert.equal(order.is_mock, true);
  assert.ok(!JSON.stringify(service.bootstrap('recipient')).includes('MOCK-1001'));
});
test('only corroborated non-illustrative trends receive trend labels', () => {
  const product = { ...data.catalog[0], name: 'instant camera', category: 'Electronics' };
  const trend = { topic: 'instant camera', category: 'Electronics', corroborated: true, illustrative: true, trend_strength: 1 };
  const result = recommendProducts([product], [trend], null, { ...request, mode: 'quick' });
  assert.equal(result.picks[0].trend_label, null);
});
test('reset restores seed data without mutating the original JSON inputs', () => {
  const service = new MockService(data); service.sharing({ recipient_id: 'R1', key: 'sharing_enabled', enabled: false });
  service.reset(); assert.equal(service.recipient('R1').sharing_enabled, true); assert.equal(data.circle.recipients[0].sharing_enabled, true);
});
