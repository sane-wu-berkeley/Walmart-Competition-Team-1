export const DEMO_TODAY = '2026-12-10';
export const clone = value => JSON.parse(JSON.stringify(value));
export const money = value => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
export const formatDate = value => new Date(`${value}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
export const addDays = (date, days) => {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + Number(days));
  return d.toISOString().slice(0, 10);
};
export function validateRequest(request) {
  if (!Number.isFinite(Number(request.budget)) || Number(request.budget) <= 0) throw new Error('Enter a budget greater than $0.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(request.need_by || '') || !Number.isFinite(Date.parse(request.need_by))) throw new Error('Choose a valid need-by date.');
  if (request.need_by < (request.demo_today || DEMO_TODAY)) throw new Error('Choose a date on or after the demo date, Dec 10, 2026.');
  if (!['graduation', 'birthday', 'holiday'].includes(request.occasion)) throw new Error('Choose a supported occasion.');
  if (!Array.isArray(request.interests) || request.interests.length > 3) throw new Error('Choose up to 3 interests.');
}
export function visibleHints(recipient) {
  if (!recipient?.sharing_enabled) return [];
  return (recipient.hint_tags || []).filter(hint => {
    if (hint.hidden) return false;
    const source = hint.source;
    if (source === 'social') return !!recipient.sources_enabled.social && !!recipient.social?.linked;
    if (source === 'wish' || source === 'link') return !!recipient.sources_enabled.wishes_links;
    return !!recipient.sources_enabled.manual;
  });
}
export function projectCircle(circle, actor) {
  const result = clone(circle);
  delete result.private_selections;
  if (actor === 'recipient') return result;
  result.recipients = result.recipients.map(r => {
    const hints = visibleHints(r);
    const projected = { id: r.id, name: r.name, relationship: r.relationship, age_range: r.age_range, sharing_enabled: r.sharing_enabled,
      sources_enabled: r.sources_enabled, hint_tags: hints, social: { linked: !!r.social?.linked },
      occasions: r.sharing_enabled ? r.occasions : [], gift_history: r.sharing_enabled ? r.gift_history : [],
      memories: r.sharing_enabled ? (r.memories || []).filter(m => m.giver_approved === true) : [],
      links: r.sharing_enabled && r.sources_enabled.wishes_links ? r.links.filter(l => !r.hint_tags.some(h => h.source === 'link' && h.source_id === l.id && h.hidden)) : [] };
    return projected;
  });
  return result;
}
function tokens(text) {
  return (String(text).toLowerCase().match(/[a-z0-9]+/g) || []).map(w => ({ photos: 'photo', cameras: 'camera', hikes: 'hike', trails: 'trail', backpacks: 'backpack', daypack: 'backpack', pack: 'backpack', prints: 'print' }[w] || w));
}
export function readHints(text, source, sourceId, interests) {
  const normalized = tokens(text).join(' ');
  const tags = [];
  for (const [interest, synonyms] of Object.entries(interests)) {
    if ([interest, ...synonyms].some(term => (` ${normalized} `).includes(` ${tokens(term).join(' ')} `))) tags.push(interest);
  }
  for (const brand of ['Fujifilm', 'Canon', 'Sony', 'Nikon', 'Apple', 'Samsung', 'Nike', 'Adidas', 'LEGO', 'Nintendo']) {
    if (tokens(text).includes(brand.toLowerCase())) tags.push(`brand:${brand}`);
  }
  return [...new Set(tags)].map(tag => ({ tag, source, source_id: sourceId,
    evidence: source === 'wish' ? `Saved wish: ${text}` : `Linked page: ${text.split('\n')[0]}`,
    confidence: source === 'wish' ? 0.9 : 0.8, hidden: false }));
}
export function readSocial(feed, interests) {
  const posts = feed.posts || [];
  if (!posts.length) return [];
  return Object.entries(interests).flatMap(([interest, synonyms]) => {
    const count = posts.filter(p => readHints([p.caption, ...(p.hashtags || [])].join(' '), 'link', '', { [interest]: synonyms }).some(t => t.tag === interest)).length;
    return count >= 2 ? [{ tag: interest, source: 'social', source_id: feed.recipient_id,
      evidence: `${count} of ${posts.length} recent posts mention ${interest}`, confidence: Math.min(0.9, Math.round((0.3 + count / posts.length) * 100) / 100), hidden: false }] : [];
  });
}
export function fulfillmentOptions(product, request) {
  return ['pickup', 'delivery'].filter(method => Number.isFinite(product[`${method}_days`])).map(method => ({ method,
    eta: addDays(request.demo_today || DEMO_TODAY, product[`${method}_days`]) })).filter(o => o.eta <= request.need_by);
}
export function productTrend(product, trends) {
  const productTokens = new Set(tokens(`${product.name} ${product.description}`));
  return trends.filter(t => t.corroborated === true && t.illustrative === false && t.category === product.category).find(t => {
    const ts = tokens(t.topic).filter(w => !['set', 'kit', 'starter', 'gift'].includes(w));
    return ts.length >= 2 && ts.every(w => productTokens.has(w));
  }) || null;
}
export function recommendProducts(catalog, trends, recipient, request) {
  validateRequest(request);
  const hints = request.mode === 'circle' ? visibleHints(recipient) : [];
  const history = request.mode === 'circle' && recipient?.sharing_enabled ? new Set((recipient.gift_history || []).map(g => g.product_id)) : new Set();
  const interests = new Set(request.interests || []);
  const weighted = new Map();
  for (const h of hints) weighted.set(h.tag, Math.max(weighted.get(h.tag) || 0, ({ wish: 1, link: 0.8, social: 0.6, manual: 1 }[h.source] || 0.5) * h.confidence));
  const eligible = catalog.filter(p => p.stock > 0 && p.price <= Number(request.budget) && !history.has(p.id) && fulfillmentOptions(p, request).some(o => !request.fulfillment || request.fulfillment === 'either' || request.fulfillment === o.method));
  const scored = eligible.map(product => {
    const text = `${product.name} ${product.description} ${product.tags.join(' ')}`.toLowerCase();
    const matches = term => term.startsWith('brand:') ? text.includes(term.slice(6).toLowerCase()) : product.tags.includes(term);
    const shared = [...weighted.entries()].reduce((n, [tag, weight]) => n + (matches(tag) ? weight : 0), 0);
    const manual = [...interests].filter(t => product.tags.includes(t)).length;
    const trend = productTrend(product, trends);
    const score = shared * 3 + manual * 2 + (product.occasions.includes(request.occasion) ? 0.1 : 0) + product.rating / 50 + (trend?.trend_strength || 0) * 0.15;
    let options = fulfillmentOptions(product, request);
    if (request.fulfillment && request.fulfillment !== 'either') options = options.filter(o => o.method === request.fulfillment);
    const fulfillment = options[0];
    const reasons = [];
    const hint = hints.find(h => matches(h.tag));
    if (hint) reasons.push(hint.source === 'wish' ? `From a wish ${recipient.name} saved` : hint.source === 'link' ? `Matches a link ${recipient.name} saved` : hint.source === 'social' ? `Matches ${recipient.name}'s shared ${hint.tag} interest` : `Matches ${recipient.name}'s shared hint: ${hint.tag.replace('brand:', '')}`);
    const match = [...interests].find(t => product.tags.includes(t));
    if (match) reasons.push(`Fits an interest in ${match}`);
    reasons.push(`${fulfillment.method === 'pickup' ? 'Pickup ready' : 'Delivery arrives'} ${formatDate(fulfillment.eta)}`);
    reasons.push(`Rated ${product.rating} by ${product.review_count}+ shoppers`);
    return { product, fulfillment, options, reasons: reasons.slice(0, 3), trend, trend_label: trend ? 'Trending, corroborated' : null, score, relevant: shared > 0 || manual > 0 };
  }).sort((a, b) => b.score - a.score || a.product.id.localeCompare(b.product.id));
  const relevant = scored.filter(p => p.relevant);
  const pool = relevant.length ? relevant : scored;
  return { picks: pool.slice(0, 3), eligible_count: eligible.length, matching_count: relevant.length, active_hint_count: hints.length,
    general_fallback: relevant.length === 0 && eligible.length > 0, ranking_source: 'frontend-demo-heuristic', demo_today: request.demo_today || DEMO_TODAY };
}
export function matchCatalogLink(link, catalog) {
  const stop = new Set(['a', 'the', 'and', 'for', 'with', 'of', 'to', 'in', 'an', 'on', 'by', 'from', 'is', 'it', 'or', 'this', 'that', 'new', 'gift', 'set', 'system', 'super', 'universal']);
  const query = new Set(tokens(`${link.title} ${link.description}`).filter(w => !stop.has(w)));
  const ranked = catalog.map(product => {
    const p = new Set(tokens(`${product.name} ${product.description}`).filter(w => !stop.has(w)));
    const overlap = [...query].filter(w => p.has(w));
    const score = overlap.length / Math.sqrt(Math.max(1, query.size * p.size));
    return { product, score, overlap: overlap.length };
  }).sort((a, b) => b.score - a.score);
  return ranked[0]?.score >= 0.33 && ranked[0].overlap >= 3 ? ranked[0] : null;
}
export function generateNote(templates, recipient, occasion, tone, includeMemory = false) {
  const name = recipient?.name?.trim() || 'friend';
  if (!templates.notes[occasion]) throw new Error('Unsupported occasion.');
  const template = tone === 'short' ? templates.notes[occasion].warm.split('!')[0] + '!' : templates.notes[occasion][tone];
  if (!template) throw new Error('Unsupported tone.');
  let note = template.replaceAll('{recipient_name}', name);
  const memory = includeMemory ? recipient?.memories?.find(m => m.giver_approved === true) : null;
  if (memory) note += ` ${templates.memory_sentence.replace('{memory}', memory.text.replace(/[.]$/, ''))}`;
  return { note, source: 'template' };
}
