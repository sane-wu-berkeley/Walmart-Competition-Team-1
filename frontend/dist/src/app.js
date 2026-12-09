import { createApi } from './api.js';
import { CONFIG } from './config.js';
import { DEMO_TODAY, money, formatDate } from './core.js';
import { icon, productArt } from './illustrations.js';

const $ = selector => document.querySelector(selector);
const root = $('#app');
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const initialRequest = () => ({ mode: 'quick', recipient_id: 'R1', recipient_name: 'Maya', relationship: 'niece', occasion: 'graduation', budget: 50, need_by: '2026-12-18', interests: ['photography'], fulfillment: 'either', demo_today: DEMO_TODAY });
const s = { actor: 'giver', view: 'gift', request: initialRequest(), bootstrap: null, result: null, resultRequest: null, selected: null, note: '', tone: 'warm', memory: false,
  method: 'pickup', privateGift: true, order: null, busy: false, recommending: false, dirty: false, connectModal: false, match: null, refinement: '', seq: 0 };
let api;
const recipient = () => s.bootstrap?.circle.recipients.find(r => r.id === s.request.recipient_id);
const name = () => s.request.mode === 'circle' ? recipient()?.name || 'your recipient' : s.request.recipient_name || 'your recipient';
const reviewCount = new Intl.NumberFormat('en-US');
const displayName = product => product.id === 'P016' ? 'iClever Kids Headphones' : product.name;
const hintReason = /^(From a wish |Like the .+ linked$|Matches (?:a shared hint|.+['’]s shared |a link .+ saved$)|.+ posts a lot about )/;
const sourceName = source => ({ wish: 'From a wish', link: 'From a saved link', social: 'From social', manual: 'Added by you' }[source] || source);
const busyButton = (label, cls = 'primary') => `<button class="${cls}" ${s.busy ? 'disabled' : ''} type="submit">${s.busy ? '<span class="spinner small"></span> Working…' : label}</button>`;
function toast(message, error = false) {
  const el = $('#toast'); el.textContent = message; el.className = `toast visible ${error ? 'error' : ''}`;
  clearTimeout(toast.timer); toast.timer = setTimeout(() => { el.className = 'toast'; }, 5500);
}
function invalidate() { s.seq++; s.result = null; s.resultRequest = null; s.refinement = ''; s.dirty = false; s.selected = null; s.note = ''; s.match = null; s.order = null; s.recommending = false; }
async function refresh() { s.bootstrap = await api.bootstrap(s.actor); }
function navButton(label, action, active, ico) { return `<button class="nav-item ${active ? 'active' : ''}" data-action="${action}" ${active ? 'aria-current="page"' : ''}>${icon(ico)}${label}</button>`; }
function header() {
  return `<header class="topbar"><div class="topbar-inner"><a href="#" class="brand" data-action="quick" aria-label="Gift Circles home">Gift Circles demo</a><div class="top-actions"><span class="prototype-label">${CONFIG.mode === 'api' ? 'API demo' : 'Mock demo'}</span><button class="reset-button" data-action="reset" aria-label="Reset demo" title="Reset the sample data">${icon('refresh', 16)}<span>Reset demo</span></button></div></div></header>
  <div class="nav-wrap"><nav class="nav-inner" aria-label="Main navigation"><div class="nav-links">${navButton('Find a gift', 'quick', s.view === 'gift' && s.request.mode === 'quick' && s.actor === 'giver', 'gift')}${navButton('My Circle', 'circle', s.view === 'gift' && s.request.mode === 'circle' && s.actor === 'giver', 'users')}${navButton('Hint board', 'hints', s.actor === 'recipient', 'heart')}</div><div class="view-switch" aria-label="Demo perspective"><button data-action="giver" class="${s.actor === 'giver' ? 'selected' : ''}"><span class="mini-avatar jordan">J</span>Jordan <span class="role">giver</span></button><button data-action="hints" class="${s.actor === 'recipient' ? 'selected' : ''}"><span class="mini-avatar maya">M</span>Maya <span class="role">recipient</span></button></div></nav></div>`;
}
function footer() { return `<footer class="footer"><span>Sample assortment · Simulated fulfillment</span><span>Demo date: Dec 10, 2026</span></footer>`; }
function render() {
  if (!s.bootstrap) return;
  root.innerHTML = header() + `<main id="main" tabindex="-1" class="page ${s.view === 'gift' ? 'gift-page' : ''}">${({ gift: giftView, hints: hintsView, link: linkView, note: noteView, checkout: checkoutView, confirmation: confirmationView }[s.view] || giftView)()}</main>` + footer() + (s.connectModal ? connectModal() : '');
  if (s.busy) root.querySelectorAll('button').forEach(button => { button.disabled = true; });
  if (s.connectModal) { document.body.classList.add('modal-open'); requestAnimationFrame(() => $('#connect-dialog button')?.focus()); }
  else document.body.classList.remove('modal-open');
}
function pageHeading(title, detail = '') {
  return `<div class="page-heading"><h1>${title}</h1>${detail ? `<p class="lead">${detail}</p>` : ''}</div>`;
}
function giftView() {
  const circle = s.request.mode === 'circle'; const r = recipient(); const hints = circle ? r?.hint_tags || [] : [];
  const usingHints = hints.length > 0;
  return `${pageHeading(circle ? `Find a gift for ${esc(r.name)}` : 'Find a gift')}
  <div class="gift-layout"><section class="gift-details" aria-label="Gift details">
  ${circle ? `<div class="circle-strip">
    <div class="recipient-list" aria-label="Recipient">${s.bootstrap.circle.recipients.map(p => `<button class="recipient-card ${r.id === p.id ? 'selected' : ''}" data-action="recipient" data-id="${esc(p.id)}" aria-pressed="${r.id === p.id}"><span class="avatar ${p.id === 'R1' ? 'maya' : 'sam'}">${esc(p.name[0])}</span><span><strong>${esc(p.name)}</strong><small>${p.sharing_enabled ? `${p.hint_tags.length} shared hints` : 'Sharing off'}</small></span>${r.id === p.id ? icon('check', 18) : ''}</button>`).join('')}</div>
    <div class="sharing-banner ${usingHints ? '' : 'off'}">${icon(usingHints ? 'heart' : 'lock', 18)}<div>
      <strong>${usingHints ? `Using ${esc(r.name)}’s shared hints` : 'Using only your answers'}</strong>
      ${usingHints ? '' : `<span>${esc(r.name)} isn’t sharing hints for this search.</span>`}
      ${r.last_gift ? `<span class="last-gift">Your last gift to ${esc(r.name)}: ${esc(r.last_gift.name)} (${esc(r.last_gift.occasion)} ${esc(r.last_gift.date.slice(0, 4))}). Sparky won’t suggest it again.</span>` : ''}
      ${hints.length ? `<div class="shared-tags">${hints.slice(0, 4).map(h => `<span>${esc(h.tag.replace('brand:', ''))}<small>${esc(sourceName(h.source))}</small></span>`).join('')}</div>` : ''}
    </div></div>
  </div>` : ''}
  <div class="panel form-panel">
  <form id="gift-form" data-form="gifts"><div class="form-grid">
  ${circle ? '' : `<label>Recipient<input name="recipient_name" maxlength="100" value="${esc(s.request.recipient_name)}"></label>`}
  <label>Relationship<select name="relationship">${['niece', 'nephew', 'friend', 'partner', 'parent', 'sibling', 'coworker'].map(v => `<option ${s.request.relationship === v ? 'selected' : ''} value="${v}">${v[0].toUpperCase() + v.slice(1)}</option>`).join('')}</select></label>
  <label>Occasion<select name="occasion">${['graduation', 'birthday', 'holiday'].map(v => `<option ${s.request.occasion === v ? 'selected' : ''} value="${v}">${v[0].toUpperCase() + v.slice(1)}</option>`).join('')}</select></label>
  <label>Budget<div class="input-affix"><span>$</span><input type="number" name="budget" min="0.01" step="0.01" value="${esc(s.request.budget)}" required inputmode="decimal" aria-label="Budget in US dollars"></div></label>
  <label>Need by<input type="date" name="need_by" min="${DEMO_TODAY}" value="${esc(s.request.need_by)}" required></label>
  </div><fieldset class="interest-field"><legend>Interests <span>Choose up to 3</span></legend><div class="chips">${s.bootstrap.interests.map(i => `<button type="button" class="chip ${s.request.interests.includes(i) ? 'selected' : ''}" data-action="interest" data-value="${esc(i)}" aria-pressed="${s.request.interests.includes(i)}">${s.request.interests.includes(i) ? icon('check', 14) : ''}${esc(i)}</button>`).join('')}</div></fieldset>
  <div class="form-bottom"><button class="primary" type="submit" ${s.recommending ? 'disabled' : ''}>${s.recommending ? '<span class="spinner small"></span> Finding gifts…' : icon('spark', 19) + 'Find 3 gifts'}</button></div></form></div>
  </section>
  <aside class="sparky" aria-label="Sparky gift recommendations">${sparkyView()}</aside>
  ${circle && r?.links?.length ? `<div class="panel links-panel"><h2>Find a match for a saved link</h2><div class="saved-links">${r.links.filter(l => !r.hint_tags.some(h => h.source_id === l.id && h.hidden)).map(l => `<button class="saved-link" data-action="match-link" data-id="${esc(l.id)}"><div><strong>${esc(l.title)}</strong><small>${esc(new URL(l.url).hostname.replace('www.', ''))}</small></div>${icon('chevron', 18)}</button>`).join('')}</div></div>` : ''}
  </div>`;
}
function sparkyView() {
  let content = '<p class="assistant-empty">Your recommendations will appear here.</p>';
  if (s.recommending) {
    content = '<p class="assistant-empty"><span class="spinner" aria-hidden="true"></span> Checking budget and availability…</p>';
  } else if (s.result) {
    const total = s.result.matching_count || s.result.eligible_count;
    const count = s.result.matching_count ? 'matching' : 'eligible';
    content = `<div class="results-heading"><strong>${total} ${count} gifts</strong><span>${money(s.resultRequest.budget)} budget · by ${formatDate(s.resultRequest.need_by)}</span></div>
      ${s.dirty ? '<div class="inline-info stale">Search details changed. Find gifts again to refresh these picks.</div>' : ''}
      ${s.result.general_fallback ? '<div class="inline-info">No direct interest match. Showing eligible alternatives.</div>' : ''}
      ${s.result.picks.length ? s.result.picks.map(pickCard).join('') : '<div class="no-results"><h3>No gifts fit this search</h3><p>Try a higher budget, a later date, or another fulfillment option.</p></div>'}`;
  }
  return `<div class="sparky-heading">${icon('spark', 19)}<h2>Sparky recommendations</h2></div>
    <div class="sparky-body" id="recommendations" aria-live="polite">${content}</div>
    <div class="sparky-compose">
      <div class="suggestions"><button data-action="refine" data-value="under $35">Under $35</button><button data-action="refine" data-value="delivery only">Delivery only</button><button data-action="refine" data-value="pickup only">Pickup only</button></div>
      <form data-form="chat" class="chat-form"><input name="message" aria-label="Refine your gift search" placeholder="Refine your search…" autocomplete="off" required maxlength="300"><button type="submit" aria-label="Send refinement" ${s.recommending ? 'disabled' : ''}>${icon('send', 18)}</button></form>
      ${s.refinement ? `<p class="refinement-status">${esc(s.refinement)}</p>` : ''}
    </div>`;
}
function timing(option) {
  return `${option.method === 'pickup' ? 'Pickup ready' : 'Delivery arrives'} ${formatDate(option.eta)}`;
}
function pickCard(pick) {
  const { product } = pick;
  const earliest = pick.options.reduce((first, option) => option.eta < first.eta ? option : first, pick.fulfillment);
  const reasons = pick.reasons.filter(reason => !/^(?:Pickup (?:ready|arrives)|Delivery (?:ready|arrives)|Rated )/i.test(reason));
  return `<article class="pick-card">
    <div class="pick-top">
      <div class="product-image">${productArt(product)}</div>
      <div class="pick-details">
        <h3 title="${esc(product.name)}">${esc(displayName(product))}</h3>
        <strong class="price">${money(product.price)}</strong>
        <p class="pick-timing">${esc(timing(earliest))}</p>
      </div>
    </div>
    ${reasons.length ? `<ul class="pick-reasons">${reasons.map(reason => `<li${s.resultRequest.mode === 'circle' && hintReason.test(reason) ? ' class="hint-reason"' : ''}>${esc(reason)}</li>`).join('')}</ul>` : ''}
    ${product.review_count > 0 ? `<p class="pick-rating">Rated ${esc(product.rating)} by ${reviewCount.format(product.review_count)}+ shoppers</p>` : ''}
    <div class="pick-bottom">
      <div class="badges">
        ${product.is_sample ? '<span class="badge">Sample data</span>' : ''}
        ${pick.trend?.corroborated && !pick.trend.illustrative ? `<span class="badge trending" title="${esc(pick.trend.source_note)}">Trending</span>` : ''}
      </div>
      <button class="choose-button" data-action="choose" data-id="${esc(product.id)}" title="Choose ${esc(product.name)}" ${s.dirty ? 'disabled' : ''}>Choose</button>
    </div>
  </article>`;
}
function switchControl(label, detail, key, checked, disabled = false) {
  return `<label class="switch-row"><span><strong>${label}</strong>${detail ? `<small>${detail}</small>` : ''}</span><input type="checkbox" role="switch" data-sharing="${key}" ${checked ? 'checked' : ''} ${disabled || s.busy ? 'disabled' : ''} aria-label="${esc(label)}"><span class="switch-ui"></span></label>`;
}
function hintsView() {
  const r = s.bootstrap.circle.recipients.find(p => p.id === 'R1');
  return `${pageHeading('Hint board', 'Viewing as Maya')}<div class="hint-layout"><section class="hint-inputs">
  <div class="panel"><div class="section-title small"><span class="step-badge pale">${icon('heart')}</span><div><h2>Save a wish</h2><p>Something you’d love, in your own words.</p></div></div><form data-form="wish"><label class="sr-only" for="wish-input">Your wish</label><textarea id="wish-input" name="text" placeholder="I want to get back into film photography…" rows="2" maxlength="1000" required></textarea><div class="panel-form-bottom"><span class="muted">We’ll turn your wish into interest tags.</span>${busyButton('Save wish')}</div></form></div>
  <div class="panel"><div class="section-title small"><span class="step-badge pale">${icon('link')}</span><div><h2>Save or update a link</h2><p>Paste a saved URL again to change or clear its note.</p></div></div><form data-form="link"><label>Product link<input type="url" name="url" placeholder="https://…" required></label><label class="spaced-label">A little context <span class="muted">optional</span><input name="note" placeholder="Saw this at a party" maxlength="300"></label><div class="panel-form-bottom"><span class="muted">Product details are available for 7 cached URLs.</span>${busyButton('Add link')}</div></form></div>
  <div class="panel"><div class="section-title small"><span class="instagram-mark">${icon('instagram', 24)}</span><div><h2>Connected account</h2><p>Turn shared interests into thoughtful gifts.</p></div></div><div class="account-row"><div><strong>Instagram <span class="sample-label">demo</span></strong><p>${r.social.linked ? `Connected · ${esc(r.social.handle)}` : 'Not connected'}</p></div><button class="secondary small-button" data-action="${r.social.linked ? 'unlink' : 'open-connect'}" ${s.busy ? 'disabled' : ''}>${r.social.linked ? 'Unlink' : 'Connect'}</button></div><p class="fine-print">No real account is connected. Only interest tags are shared with givers.</p></div>
  <div class="panel"><div class="section-title small"><span class="step-badge pale">${icon('lock')}</span><div><h2>Sharing settings</h2></div></div>${switchControl('Share hints with my Circle', 'Turn off to keep all of your hints private.', 'sharing_enabled', r.sharing_enabled)}<div class="source-switches">${switchControl('Wishes and links', '', 'wishes_links', r.sources_enabled.wishes_links, !r.sharing_enabled)}${switchControl('Social interests', '', 'social', r.sources_enabled.social, !r.sharing_enabled || !r.social.linked)}${switchControl('Manually added hints', '', 'manual', r.sources_enabled.manual, !r.sharing_enabled)}</div></div>
  </section><section class="hint-results"><div class="hint-list-heading"><h2>Your interest tags</h2><span class="count-pill">${r.sharing_enabled ? `${r.hint_tags.filter(h => !h.hidden).length} visible` : 'Paused'}</span></div><p class="muted hint-description">Hide a tag to pause it, or delete it to remove it.</p>${!r.sharing_enabled ? '<div class="privacy-notice">' + icon('lock', 18) + 'Sharing is off. Your Circle cannot use these hints.</div>' : ''}${r.hint_tags.length ? r.hint_tags.map(h => `<article class="hint-card ${h.hidden ? 'hidden-hint' : ''}"><div class="hint-card-top"><span class="interest-icon">${icon(h.tag === 'hiking' ? 'leaf' : h.source === 'social' ? 'instagram' : 'camera', 21)}</span><h3>${esc(h.tag.replace('brand:', ''))}</h3><span class="source-badge">${esc(sourceName(h.source))}</span></div><p>${esc(h.evidence)}</p><div class="hint-card-bottom"><span class="hint-status">${h.hidden ? 'Hidden from your Circle' : !r.sharing_enabled ? 'Sharing paused' : h.source === 'social' && !r.sources_enabled.social || ['wish', 'link'].includes(h.source) && !r.sources_enabled.wishes_links || h.source === 'manual' && !r.sources_enabled.manual ? 'Source sharing paused' : 'Ready to share'}</span><button class="text-button" data-action="tag" data-id="${esc(h.id)}" data-value="${h.hidden ? 'show' : 'hide'}" ${s.busy ? 'disabled' : ''}>${h.hidden ? 'Show' : 'Hide'}</button><button class="text-button danger" data-action="tag" data-id="${esc(h.id)}" data-value="delete" ${s.busy ? 'disabled' : ''}>Delete</button></div></article>`).join('') : '<div class="panel empty-state">Your wishes and saved links will appear here as interest tags.</div>'}<div class="hint-tip">${icon('gift', 28)}<div><strong>The gift stays a surprise.</strong><p>Your hint board never shows gifts Jordan is choosing or buying.</p></div></div></section></div>`;
}
function backButton(label = 'Back to gifts', action = 'back-gifts') { return `<button class="back-button" data-action="${action}">${icon('back', 16)}${label}</button>`; }
function linkView() {
  const result = s.match;
  if (!result) return '';
  const product = result.match?.product;
  const over = product && product.price > Number(s.request.budget);
  const options = result.match?.options.filter(o => s.request.fulfillment === 'either' || s.request.fulfillment === o.method) || [];
  const viable = product?.stock > 0 && !result.match.previously_gifted && options.length > 0;
  const unavailable = product?.stock <= 0 ? 'Out of stock' : result.match?.previously_gifted
    ? 'Previously gifted' : 'No fulfillment option fits this request';
  return `${backButton()}${pageHeading('Link to shelf')}
    <div class="link-match-layout">
      <section class="panel inspiration">
        <p class="context-label">Saved by ${esc(name())}</p>
        <h2>${esc(result.link.title)}</h2>
        <p>${esc(result.link.description)}</p>
        <a class="source-url" href="${esc(result.link.url)}" target="_blank" rel="noopener noreferrer">${esc(new URL(result.link.url).hostname)}</a>
        ${result.link.note ? `<blockquote>“${esc(result.link.note)}”</blockquote>` : ''}
      </section>
      <section class="panel match-panel">
        ${product ? `<p class="context-label">Closest match</p>
          <div class="match-product-image">${productArt(product)}</div>
          <h2>${esc(product.name)}</h2><div class="match-price">${money(product.price)}</div>
          <div class="match-status ${over ? 'over-budget' : ''}">
            <strong>${over ? `Over your ${money(s.request.budget)} budget` : 'Within budget'}</strong>
            <span>${viable ? esc(timing(options[0])) : unavailable}</span>
          </div>
          <button class="primary" data-action="choose-link" ${!viable ? 'disabled' : ''}>${over ? `Set budget to ${money(product.price)} and choose` : 'Choose this gift'}</button>`
          : `<h2>${result.metadata_available ? 'No close match in this assortment' : 'This link isn’t in the demo cache'}</h2>
          <p>${result.metadata_available ? 'Try a recommendation or pick another saved link.' : 'The link is saved. Choose a cached link to find a match.'}</p>
          ${result.gap_logged ? '<p class="gap-status badge warning">Assortment gap recorded</p>' : ''}
          <button class="primary" data-action="back-gifts">Explore other gifts</button>`}
      </section>
    </div>`;
}
function progress(active) { return `<div class="checkout-progress" aria-label="Gift progress">${['Choose a gift', 'Make it personal', 'Checkout'].map((v, i) => `<span class="${i === active ? 'active' : i < active ? 'complete' : ''}">${i < active ? icon('check', 15) : `<i>${i + 1}</i>`}${v}</span>`).join('')}</div>`; }
function orderSummary() {
  if (!s.selected) return '';
  const { product: p, request } = s.selected;
  return `<aside class="panel order-summary"><div class="order-image">${productArt(p)}</div><p class="product-category">${esc(p.category)}</p><h2 title="${esc(p.name)}">${esc(displayName(p))}</h2><strong class="summary-price">${money(p.price)}</strong><div class="summary-rule"></div><dl><div><dt>For</dt><dd>${esc(name())}</dd></div><div><dt>Budget</dt><dd>${money(request.budget)}</dd></div><div><dt>Budget remaining</dt><dd>${money(Math.max(0, request.budget - p.price))}</dd></div><div><dt>Occasion</dt><dd>${esc(request.occasion)}</dd></div><div><dt>Need by</dt><dd>${formatDate(request.need_by)}</dd></div></dl></aside>`;
}
function noteView() {
  const memories = s.selected.request.mode === 'circle' ? recipient()?.memories || [] : [];
  return `${backButton()}${progress(1)}${pageHeading(`Write a note for ${esc(name())}`)}<div class="checkout-layout"><section class="panel note-panel" aria-label="Gift note"><div class="field-heading">Choose a tone</div><div class="segmented tones">${['warm', 'funny', 'short'].map(t => `<button data-action="tone" data-value="${t}" class="${s.tone === t ? 'selected' : ''}" ${s.busy ? 'disabled' : ''}>${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div>${memories.some(m => m.giver_approved) ? `<label class="memory-option"><input type="checkbox" id="memory-check" ${s.memory ? 'checked' : ''} ${s.busy ? 'disabled' : ''}><span><strong>Add a shared memory</strong><small>${esc(memories.find(m => m.giver_approved).text)}</small></span></label>` : ''}<div class="draft-label"><label for="note-draft">Your message</label></div><textarea id="note-draft" rows="7" maxlength="2000" placeholder="Write a personal message…">${esc(s.note)}</textarea><div class="note-signature">From ${esc(s.bootstrap.circle.giver.name)}</div><div class="note-actions"><button class="secondary" data-action="regenerate" ${s.busy ? 'disabled' : ''}>${icon('refresh', 16)}Refresh draft</button><button class="primary" data-action="to-checkout" ${s.busy ? 'disabled' : ''}>Use this note</button></div></section>${orderSummary()}</div>`;
}
function checkoutView() {
  if (!s.selected) return '';
  const options = s.selected.options;
  return `${backButton('Back to gift note', 'back-note')}${progress(2)}${pageHeading('Review your order')}<div class="checkout-layout checkout-review"><section class="checkout-main"><div class="panel"><div class="section-title small"><span class="step-badge pale">${icon('truck')}</span><div><h2>Pickup or delivery</h2></div></div><div class="fulfillment-options">${options.map(o => `<label class="fulfillment-option ${s.method === o.method ? 'selected' : ''}"><input type="radio" name="fulfillment" value="${o.method}" ${s.method === o.method ? 'checked' : ''}><span class="fulfillment-icon">${icon(o.method === 'pickup' ? 'bag' : 'truck', 25)}</span><span><strong>${o.method === 'pickup' ? 'Store pickup' : 'Delivery'}</strong><small>${o.method === 'pickup' ? 'Ready' : 'Arrives'} ${formatDate(o.eta)} · simulated</small></span></label>`).join('')}</div></div><div class="panel private-panel">${icon('lock', 24)}<div><h2>Keep the surprise</h2><p>Private gifts stay out of the recipient’s hint board.</p></div><label class="standalone-switch"><input type="checkbox" id="private-gift" role="switch" aria-label="Private gift" ${s.privateGift ? 'checked' : ''}><span class="switch-ui"></span></label></div><div class="panel"><div class="section-title small"><span class="step-badge pale">${icon('note')}</span><div><h2>Your note</h2><p>For ${esc(name())}</p></div><button class="text-button push-right" data-action="back-note">Edit</button></div><div class="note-preview">${esc(s.note || 'No gift message added.').replaceAll('\n', '<br>')}<br><br>${esc(s.bootstrap.circle.giver.name)}</div></div><div class="checkout-action"><p>${icon('info', 16)}Demo only. No payment, charge or real order.</p><button class="primary large-button" data-action="place-order" ${s.busy ? 'disabled' : ''}>${s.busy ? '<span class="spinner small"></span> Placing…' : 'Place order (mock)'}</button></div></section>${orderSummary()}</div>`;
}
function confirmationView() {
  if (!s.order) return '';
  const o = s.order;
  return `<div class="confirmation">
    <div class="confirmation-heading"><span class="success-icon">${icon('check', 28)}</span><div><h1>Mock order placed</h1><p class="lead">Gift for ${esc(o.recipient_name)}</p></div></div>
    <div class="confirmation-card panel">
      <div class="confirmation-product"><div class="product-image">${productArt(o.product)}</div><div><strong>${esc(displayName(o.product))}</strong><p>${money(o.product.price)}</p></div></div>
      <dl class="confirmation-details">
        <div><dt>Fulfillment</dt><dd>${esc(timing(o.fulfillment))}</dd></div>
        <div><dt>Demo order number</dt><dd class="confirmation-id">${esc(o.id)}</dd></div>
      </dl>
      ${o.private_gift ? `<p class="confirmation-privacy">${icon('lock', 18)} This gift is hidden from ${esc(o.recipient_name)}.</p>` : ''}
    </div>
    <p class="fine-print">No payment was taken.</p>
    ${o.inviteChoice !== 'dismissed' ? `<section class="panel invite-card" id="circle_invite_offer" aria-labelledby="invite-title">
      <h2 id="invite-title" tabindex="-1">Start a Circle with ${esc(o.recipient_name)}?</h2>
      <p>${o.inviteChoice === 'previewed' ? 'Demo invitation previewed. No invitation was sent.' : 'Share wish ideas for future occasions and keep the gifts a surprise.'}</p>
      ${o.inviteChoice === 'previewed' ? '' : '<div class="confirmation-actions"><button class="primary" data-action="invite">Invite</button><button class="secondary" data-action="dismiss-invite">Not now</button></div>'}
    </section>` : ''}
    <div class="confirmation-actions"><button class="primary" data-action="back-gifts">Find another gift</button><button class="secondary" data-action="circle">Back to my Circle</button></div>
  </div>`;
}
function connectModal() {
  return `<div class="modal-backdrop" data-action="close-modal-backdrop"><section class="connect-dialog" id="connect-dialog" role="dialog" aria-modal="true" aria-labelledby="connect-title"><button class="icon-button modal-close" data-action="close-connect" aria-label="Close connection dialog">${icon('close')}</button><div class="connect-icon">${icon('instagram', 34)}</div><p class="eyebrow">A LITTLE INSPIRATION, WITH PERMISSION</p><h2 id="connect-title">Connect your interests.<br>Keep your privacy.</h2><p>Try connecting Maya’s sample Instagram feed to Gift Circles.</p><ul class="consent-list"><li>${icon('check', 18)}<span><strong>What we read</strong>20 synthetic posts in this demo. No real account access.</span></li><li>${icon('lock', 18)}<span><strong>What givers see</strong>Interest tags only, never the posts themselves.</span></li><li>${icon('refresh', 18)}<span><strong>You stay in control</strong>Hide a tag, pause sharing or unlink any time.</span></li></ul><div class="dialog-actions"><button class="secondary" data-action="close-connect">Cancel</button><button class="primary" data-action="confirm-connect" ${s.busy ? 'disabled' : ''}>${s.busy ? 'Connecting…' : 'Connect demo account'}</button></div></section></div>`;
}
async function run(task) {
  if (s.busy) return;
  s.busy = true; render();
  try { await task(); } catch (error) { toast(error.name === 'TimeoutError' ? 'The backend took too long. Please try again.' : error.message, true); }
  finally { s.busy = false; render(); }
}
async function getPicks() {
  const seq = ++s.seq; s.recommending = true; s.dirty = false; render();
  const request = { ...s.request, interests: [...s.request.interests] };
  try { const result = await api.recommend(request); if (seq === s.seq) { s.result = result; s.resultRequest = request; } }
  catch (e) { if (seq === s.seq) { s.result = null; toast(e.message, true); } }
  finally { if (seq === s.seq) { s.recommending = false; render(); } }
}
async function draft() {
  const request = s.selected.request;
  const result = await api.note({ mode: request.mode, recipient_id: request.recipient_id, recipient_name: request.recipient_name,
    occasion: request.occasion, tone: s.tone, include_memory: s.memory });
  s.note = result.note;
}
async function choose(product, options, request) {
  if (!options?.length) return toast('This gift cannot meet your date.', true);
  options = options.filter(o => request.fulfillment === 'either' || request.fulfillment === o.method);
  if (!options.length) return toast('This gift cannot meet your fulfillment preference.', true);
  s.selected = { product, options, request: { ...request }, attempt: null }; s.method = options[0].method;
  s.tone = 'warm'; s.memory = false; await draft(); s.view = 'note'; window.scrollTo(0, 0);
}
async function placeOrder() {
  const payload = {
    product_id: s.selected.product.id, request: s.selected.request, fulfillment: s.method,
    note: s.note, private_gift: s.privateGift,
  };
  const signature = JSON.stringify(payload);
  if (s.selected.attempt?.signature !== signature) {
    s.selected.attempt = { signature, id: crypto.randomUUID() };
  }
  s.order = await api.checkout({ ...payload, request_id: s.selected.attempt.id });
  s.view = 'confirmation';
  window.scrollTo(0, 0);
}
async function setPerspective(actor, view, mode = s.request.mode) {
  const bootstrap = await api.bootstrap(actor);
  invalidate(); s.bootstrap = bootstrap; s.actor = actor; s.view = view; s.request.mode = mode;
  if (actor === 'recipient') s.request.recipient_id = 'R1';
  if (mode === 'circle') { s.request.relationship = recipient().relationship; s.request.recipient_name = recipient().name; }
  else s.request.recipient_name = initialRequest().recipient_name;
  window.scrollTo(0, 0);
}
function markDirty() {
  if (!s.result && !s.recommending) return;
  s.seq++; s.recommending = false; s.dirty = true;
  const aside = $('.sparky'); if (aside) aside.innerHTML = sparkyView();
}
async function refine(text) {
  const t = text.trim().toLowerCase(); let changed = false;
  const amount = t.match(/(?:under|below|budget(?:\s+of)?|less than)\s*\$?\s*(\d+(?:\.\d+)?)/) || t.match(/\$(\d+(?:\.\d+)?)/);
  if (amount && Number(amount[1]) > 0) { s.request.budget = Number(amount[1]); changed = true; }
  if (/delivery/.test(t)) { s.request.fulfillment = 'delivery'; changed = true; }
  else if (/pickup|pick up/.test(t)) { s.request.fulfillment = 'pickup'; changed = true; }
  else if (/either|any method/.test(t)) { s.request.fulfillment = 'either'; changed = true; }
  const mentioned = s.bootstrap.interests.filter(i => new RegExp(`\\b${i}\\b`).test(t));
  if (mentioned.length) { s.request.interests = mentioned.slice(0, 3); changed = true; }
  if (!changed) return toast('Try “under $35”, “delivery only”, “pickup only”, or an interest such as photography.');
  s.refinement = `${money(s.request.budget)} or less${s.request.fulfillment !== 'either' ? `, ${s.request.fulfillment} only` : ''}.`;
  await getPicks();
}
root.addEventListener('input', e => {
  const form = e.target.closest('[data-form="gifts"]');
  if (form && e.target.name) { s.request[e.target.name] = e.target.name === 'budget' ? Number(e.target.value) : e.target.value; markDirty(); }
  if (e.target.id === 'note-draft') s.note = e.target.value;
});
root.addEventListener('change', async e => {
  if (e.target.dataset.sharing) {
    const key = e.target.dataset.sharing; const enabled = e.target.checked;
    const r = s.bootstrap.circle.recipients.find(p => p.id === 'R1');
    const target = key === 'sharing_enabled' ? r : r.sources_enabled;
    const previous = target[key]; target[key] = enabled;
    await run(async () => {
      try { await api.sharing({ recipient_id: 'R1', key, enabled }, s.actor); invalidate(); await refresh(); toast('Sharing preferences updated.'); }
      catch (error) { target[key] = previous; throw error; }
    });
  } else if (e.target.id === 'memory-check') { s.memory = e.target.checked; await run(draft); }
  else if (e.target.name === 'fulfillment') { s.method = e.target.value; render(); }
  else if (e.target.id === 'private-gift') s.privateGift = e.target.checked;
  else if (e.target.closest('[data-form="gifts"]') && e.target.name) { s.request[e.target.name] = e.target.name === 'budget' ? Number(e.target.value) : e.target.value; markDirty(); }
});
root.addEventListener('submit', async e => {
  const form = e.target.closest('form'); if (!form) return; e.preventDefault(); const data = Object.fromEntries(new FormData(form));
  if (form.dataset.form === 'gifts') { Object.assign(s.request, data, { budget: Number(data.budget) }); await getPicks(); }
  if (form.dataset.form === 'chat') await refine(data.message);
  if (form.dataset.form === 'wish') await run(async () => { const result = await api.saveWish({ recipient_id: 'R1', text: data.text }, s.actor); invalidate(); await refresh(); toast(result.recipient.hint_tags.some(h => h.evidence.includes(data.text)) ? 'Wish saved. Your tags are ready.' : 'Wish saved. No recognized interest tags yet.'); });
  if (form.dataset.form === 'link') await run(async () => { const result = await api.addLink({ recipient_id: 'R1', ...data }, s.actor); invalidate(); await refresh(); toast(result.cached ? 'Cached link saved.' : 'Link saved. This URL is outside the demo’s saved page cache.'); });
});
root.addEventListener('click', async e => {
  const button = e.target.closest('[data-action]'); if (!button || button.disabled) return;
  e.preventDefault(); const action = button.dataset.action;
  if (action === 'quick') return run(() => setPerspective('giver', 'gift', 'quick'));
  if (action === 'circle') return run(() => setPerspective('giver', 'gift', 'circle'));
  if (action === 'giver') return run(() => setPerspective('giver', 'gift'));
  if (action === 'hints') return run(() => setPerspective('recipient', 'hints'));
  if (action === 'recipient') return run(async () => { invalidate(); s.request.recipient_id = button.dataset.id; await refresh(); s.request.relationship = recipient().relationship; s.request.recipient_name = recipient().name; });
  if (action === 'interest') {
    const interest = button.dataset.value; const selected = s.request.interests.includes(interest);
    if (!selected && s.request.interests.length >= 3) return toast('Choose up to 3 interests.');
    const restoreFocus = button.matches(':focus-visible');
    s.request.interests = selected ? s.request.interests.filter(i => i !== interest) : [...s.request.interests, interest];
    markDirty(); render();
    if (restoreFocus) root.querySelector(`[data-action="interest"][data-value="${CSS.escape(interest)}"]`)?.focus();
    return;
  }
  if (action === 'refine') return refine(button.dataset.value);
  if (action === 'choose') { if (s.dirty) return; const pick = s.result?.picks.find(p => p.product.id === button.dataset.id); if (pick) return run(() => choose(pick.product, pick.options, s.resultRequest)); }
  if (action === 'match-link') return run(async () => { s.match = await api.match({ recipient_id: s.request.recipient_id, link_id: button.dataset.id, request: s.request }); s.view = 'link'; window.scrollTo(0, 0); });
  if (action === 'choose-link' && s.match?.match) return run(async () => { const p = s.match.match.product; if (p.price > Number(s.request.budget)) { s.request.budget = p.price; s.dirty = !!s.result; } await choose(p, s.match.match.options, s.request); });
  if (action === 'back-gifts') { s.view = 'gift'; s.selected = null; s.order = null; s.note = ''; render(); window.scrollTo(0, 0); return; }
  if (action === 'tag') return run(async () => { await api.tag({ recipient_id: 'R1', tag_id: button.dataset.id, action: button.dataset.value }, s.actor); invalidate(); await refresh(); toast('Interest tag updated.'); });
  if (action === 'unlink') return run(async () => { await api.connect({ recipient_id: 'R1', connected: false }, s.actor); invalidate(); await refresh(); toast('Demo account unlinked. Social hints removed.'); });
  if (action === 'open-connect') { s.connectModal = true; render(); return; }
  if (action === 'close-connect' || action === 'close-modal-backdrop' && e.target === button) { s.connectModal = false; render(); $('.account-row button')?.focus(); return; }
  if (action === 'confirm-connect') return run(async () => { await api.connect({ recipient_id: 'R1', connected: true }, s.actor); invalidate(); s.connectModal = false; await refresh(); toast('Demo account connected. Only interest tags are shared.'); });
  if (action === 'tone') { s.tone = button.dataset.value; return run(draft); }
  if (action === 'regenerate') return run(draft);
  if (action === 'to-checkout') { s.view = 'checkout'; render(); window.scrollTo(0, 0); return; }
  if (action === 'back-note') { s.view = 'note'; render(); window.scrollTo(0, 0); return; }
  if (action === 'place-order') return run(placeOrder);
  if (s.order && (action === 'invite' || action === 'dismiss-invite')) {
    s.order.inviteChoice = action === 'invite' ? 'previewed' : 'dismissed';
    render();
    (action === 'invite' ? $('#invite-title') : $('.confirmation-actions button'))?.focus();
    return;
  }
  if (action === 'reset') { if (window.confirm('Reset all sample wishes, links and sharing preferences?')) return run(async () => { await api.reset(); invalidate(); s.actor = 'giver'; s.view = 'gift'; s.request = initialRequest(); await refresh(); toast('Demo reset. Ready for a fresh run.'); }); }
});
document.addEventListener('keydown', e => {
  if (!s.connectModal) return;
  if (e.key === 'Escape' && !s.busy) { s.connectModal = false; render(); $('.account-row button')?.focus(); }
  if (e.key === 'Tab') {
    const elements = [...$('#connect-dialog').querySelectorAll('button:not(:disabled), a[href], input')]; const first = elements[0]; const last = elements.at(-1);
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});
async function init() {
  try { api = await createApi(); await refresh(); render(); }
  catch (error) { root.innerHTML = `<main class="boot boot-error">${icon('info', 40)}<h1>We couldn’t load the prototype.</h1><p>${esc(error.message)}</p><button class="primary" id="retry">Try again</button></main>`; $('#retry').addEventListener('click', init); }
}
init();
