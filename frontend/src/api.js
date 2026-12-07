import { CONFIG } from './config.js';
import { MockService } from './mock-service.js';
const pause = () => new Promise(resolve => setTimeout(resolve, 180));
export async function createApi() {
  if (CONFIG.mode === 'api') return new HttpApi();
  const names = { catalog: 'catalog', circle: 'circle', trends: 'trends', interests: 'interests', links: 'link_cache', templates: 'templates', social: 'social-R1' };
  const data = Object.fromEntries(await Promise.all(Object.entries(names).map(async ([key, file]) => {
    const response = await fetch(new URL(`../data/${file}.json`, import.meta.url));
    if (!response.ok) throw new Error(`Could not load demo data (${file}). Run the app through the included server.`);
    return [key, await response.json()];
  })));
  let storage = null; try { storage = window.localStorage; } catch { /* Session-only mode. */ }
  const service = new MockService(data, storage);
  return Object.fromEntries(['bootstrap', 'recommend', 'saveWish', 'addLink', 'sharing', 'tag', 'connect', 'match', 'note', 'checkout', 'reset'].map(name => [name, async (...args) => { await pause(); return service[name](...args); }]));
}
class HttpApi {
  async call(path, body, method = 'POST', actor = 'giver') {
    const response = await fetch(`${CONFIG.baseUrl}${path}`, { method, headers: { 'Content-Type': 'application/json', 'X-Demo-Actor': actor },
      body: method === 'GET' ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(CONFIG.timeoutMs) });
    let result; try { result = await response.json(); } catch { throw new Error('The backend returned an unreadable response.'); }
    if (!response.ok) throw new Error(result.error || `Request failed (${response.status}).`);
    return result;
  }
  bootstrap(actor = 'giver') { return this.call(`/bootstrap?actor=${encodeURIComponent(actor)}`, null, 'GET'); }
  recommend(body) { return this.call('/recommendations', body); }
  saveWish(body, actor) { return this.call('/wishes', body, 'POST', actor); }
  addLink(body, actor) { return this.call('/links', body, 'POST', actor); }
  sharing(body, actor) { return this.call('/sharing', body, 'PATCH', actor); }
  tag(body, actor) { return this.call('/hints', body, 'PATCH', actor); }
  connect(body, actor) { return this.call('/social/connection', body, 'POST', actor); }
  match(body) { return this.call('/link-match', body); }
  note(body) { return this.call('/notes', body); }
  checkout(body) { return this.call('/checkout', body); }
  reset() { return this.call('/demo/reset', {}); }
}
