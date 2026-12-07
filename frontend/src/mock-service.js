import { clone, DEMO_TODAY, projectCircle, recommendProducts, readHints, readSocial, visibleHints, matchCatalogLink, generateNote, validateRequest, fulfillmentOptions } from './core.js';
const STORAGE_KEY = 'gift-circles-demo-v1';
export class MockService {
  constructor(data, storage = null) {
    this.data = data; this.storage = storage; this.counter = 0;
    try { const saved = JSON.parse(storage?.getItem(STORAGE_KEY) || 'null'); this.circle = saved?.circle_id === data.circle.circle_id ? saved : clone(data.circle); }
    catch { this.circle = clone(data.circle); }
    this.orders = []; // Private purchases are session-only and never part of recipient responses.
    this.assortmentGaps = [];
  }
  persist() { try { this.storage?.setItem(STORAGE_KEY, JSON.stringify(this.circle)); } catch { /* Browser may disallow storage. The session still works. */ } }
  recipient(id) { const r = this.circle.recipients.find(r => r.id === id); if (!r) throw new Error('Recipient not found.'); return r; }
  bootstrap(actor = 'giver') { return { circle: projectCircle(this.circle, actor), interests: Object.keys(this.data.interests), demo_today: DEMO_TODAY, mode: 'mock' }; }
  recommend(request) { return recommendProducts(this.data.catalog, this.data.trends, request.mode === 'circle' ? this.recipient(request.recipient_id) : null, request); }
  saveWish({ recipient_id, text }) {
    const r = this.recipient(recipient_id); const value = text.trim(); if (!value) throw new Error('Write a wish first.');
    const id = `W-${Date.now()}-${++this.counter}`; r.wishes.push({ id, text: value, created: DEMO_TODAY });
    r.hint_tags.push(...readHints(value, 'wish', id, this.data.interests).map((h, i) => ({ ...h, id: `${id}-T${i}` })));
    this.persist(); return { recipient: clone(r) };
  }
  addLink({ recipient_id, url, note = '' }) {
    const r = this.recipient(recipient_id); let parsed;
    try { parsed = new URL(url); } catch { throw new Error('Enter a valid http or https link.'); }
    if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Use an http or https link.');
    const existing = r.links.find(l => l.url === url); if (existing) return { recipient: clone(r), link: clone(existing), cached: existing.fetched };
    const cached = this.data.links[url]; const id = `L-${Date.now()}-${++this.counter}`;
    const link = { id, url, title: cached?.title || parsed.hostname, description: cached?.description || '', note, fetched: !!cached };
    r.links.push(link);
    if (cached) r.hint_tags.push(...readHints(`${link.title}\n${link.description}\n${note}`, 'link', id, this.data.interests).map((h, i) => ({ ...h, id: `${id}-T${i}` })));
    this.persist(); return { recipient: clone(r), link, cached: !!cached };
  }
  sharing({ recipient_id, key, enabled }) {
    const r = this.recipient(recipient_id);
    if (key === 'sharing_enabled') r.sharing_enabled = !!enabled;
    else if (['manual', 'wishes_links', 'social'].includes(key)) r.sources_enabled[key] = !!enabled;
    else throw new Error('Unknown sharing preference.');
    this.persist(); return { recipient: clone(r) };
  }
  tag({ recipient_id, tag_id, action }) {
    const r = this.recipient(recipient_id); const h = r.hint_tags.find(h => h.id === tag_id); if (!h) throw new Error('Hint not found.');
    if (action === 'delete') {
      const sourceId = h.source_id; const source = h.source;
      r.hint_tags = r.hint_tags.filter(t => t.id !== tag_id);
      // Deleting the last tag for a source removes that wish/link too, so it cannot resurface.
      if (!r.hint_tags.some(t => t.source === source && t.source_id === sourceId)) {
        if (source === 'wish') r.wishes = r.wishes.filter(w => w.id !== sourceId);
        if (source === 'link') r.links = r.links.filter(l => l.id !== sourceId);
      }
    } else if (action === 'hide' || action === 'show') h.hidden = action === 'hide';
    else throw new Error('Unknown hint action.');
    this.persist(); return { recipient: clone(r) };
  }
  connect({ recipient_id, connected }) {
    const r = this.recipient(recipient_id); r.social.linked = !!connected; r.social.platform = 'instagram_mock';
    r.sources_enabled.social = !!connected;
    r.hint_tags = r.hint_tags.filter(h => h.source !== 'social');
    if (connected) {
      r.social.handle = '@maya.shoots';
      const feed = this.data.social;
      if (feed.recipient_id === recipient_id) r.hint_tags.push(...readSocial(feed, this.data.interests).map((h, i) => ({ ...h, id: `social-${recipient_id}-${i}` })));
    }
    this.persist(); return { recipient: clone(r) };
  }
  match({ recipient_id, link_id, request }) {
    const r = this.recipient(recipient_id);
    if (!r.sharing_enabled || !r.sources_enabled.wishes_links) throw new Error('This recipient is not sharing links.');
    const link = r.links.find(l => l.id === link_id); if (!link) throw new Error('Link not found.');
    if (r.hint_tags.some(h => h.source_id === link.id && h.hidden)) throw new Error('This link has a hidden hint.');
    const match = link.fetched ? matchCatalogLink(link, this.data.catalog) : null;
    if (!match && link.fetched && !this.assortmentGaps.some(g => g.link_id === link_id && g.recipient_id === recipient_id)) {
      this.assortmentGaps.push({ link_id, recipient_id, title: link.title, recorded_at: DEMO_TODAY });
    }
    return { link: clone(link), match: match ? { product: match.product, similarity: match.score, options: fulfillmentOptions(match.product, request) } : null,
      gap_logged: !match && !!link.fetched, metadata_available: !!link.fetched };
  }
  note({ recipient_id, recipient_name, occasion, tone, include_memory, mode }) {
    let recipient = { name: recipient_name || 'friend', memories: [] };
    if (mode === 'circle') { const r = this.recipient(recipient_id); recipient = { name: r.name, memories: r.sharing_enabled ? r.memories : [] }; }
    return generateNote(this.data.templates, recipient, occasion, tone, include_memory);
  }
  checkout({ product_id, request, fulfillment, note, private_gift }) {
    validateRequest(request);
    const p = this.data.catalog.find(p => p.id === product_id);
    if (!p || p.stock <= 0) throw new Error('This sample item is unavailable. Choose another gift.');
    if (p.price > Number(request.budget)) throw new Error('This item exceeds your budget. Update the budget before choosing it.');
    const r = request.mode === 'circle' ? this.recipient(request.recipient_id) : null;
    if (r?.sharing_enabled && r.gift_history.some(g => g.product_id === product_id)) throw new Error('This item was previously gifted. Choose another gift.');
    const option = fulfillmentOptions(p, request).find(o => o.method === fulfillment);
    if (!option) throw new Error('This fulfillment option cannot meet your need-by date.');
    const order = { id: `MOCK-${1001 + this.orders.length}`, product: clone(p), recipient_name: r?.name || request.recipient_name || 'your recipient',
      fulfillment: option, note: String(note || ''), private_gift: !!private_gift, is_mock: true };
    this.orders.push(order); return clone(order);
  }
  reset() { this.circle = clone(this.data.circle); this.orders = []; this.assortmentGaps = []; this.persist(); return this.bootstrap(); }
}
