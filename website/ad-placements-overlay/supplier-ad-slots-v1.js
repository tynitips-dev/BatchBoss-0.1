/* Approved sponsored creatives only; no auto-rotation, provider call or tracking storage. */
(() => {
  'use strict';
  const base = 'https://us-central1-batchboss-suppliers.cloudfunctions.net/';
  const signup = 'https://suppliers.batchboss.co.za/';
  const publicId = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
  const placements = new Set(['find-a-baker-banner', 'find-a-baker-sidebar', 'marketplace-banner']);
  const reported = new Set();

  function view(target, placement, creativeId) {
    const key = placement + '|' + creativeId;
    if (reported.has(key) || typeof IntersectionObserver === 'undefined') return () => {};
    let inView = false, timer;
    function stopTimer() { clearTimeout(timer); timer = undefined; }
    function consider() {
      stopTimer();
      if (!inView || document.visibilityState !== 'visible' || !target.isConnected || reported.has(key)) return;
      timer = setTimeout(() => {
        const image = target.querySelector('img');
        if (inView && document.visibilityState === 'visible' && image?.complete && image.naturalWidth > 0 && target.isConnected && target.getClientRects().length && !reported.has(key)) {
          reported.add(key);
          window.dispatchEvent(new CustomEvent('batchboss:sponsor-view', { detail: { placement, creativeId } }));
          cleanup();
        }
      }, 1000);
    }
    const observer = new IntersectionObserver(([entry]) => {
      const next = Boolean(entry?.isIntersecting && entry.intersectionRatio >= .5);
      if (next !== inView) { inView = next; consider(); }
    }, { threshold: [.5] });
    function cleanup() {
      stopTimer(); observer.disconnect(); document.removeEventListener('visibilitychange', consider);
    }
    observer.observe(target);
    document.addEventListener('visibilitychange', consider);
    return cleanup;
  }
  const el = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  for (const slot of document.querySelectorAll('[data-sponsored-placement]')) {
    const placement = slot.dataset.sponsoredPlacement;
    if (!placements.has(placement)) continue;
    const rail = placement === 'find-a-baker-sidebar';
    let rows = [], selectedId = '', loadedId = '', request, stopView = () => {};
    const area = el('div', '', 'sponsor-slot-content');
    const cta = el('div', '', 'sponsor-empty');
    const emptyCopy = el('div');
    emptyCopy.append(el('span', 'Supplier advertising', 'sponsor-byline'),
      el('h2', 'Place your ad here'), el('p', 'Explore BatchBoss supplier advertising.'));
    const link = el('a', 'Visit Supplier Portal');
    link.href = signup;
    cta.append(emptyCopy, link);
    const controls = el('div', '', 'sponsor-controls');
    const prev = el('button', 'Previous'), next = el('button', 'Next'), status = el('span');
    for (const [button, name, step] of [[prev, 'Previous sponsored ad', -1], [next, 'Next sponsored ad', 1]]) {
      button.type = 'button';
      button.setAttribute('aria-label', name);
      button.setAttribute('aria-controls', 'sponsor-slot-' + placement);
      button.addEventListener('click', () => {
        if (rows.length < 2) return;
        const at = Math.max(rows.findIndex(item => item.id === selectedId), 0);
        selectedId = rows[(at + step + rows.length) % rows.length].id;
        render();
      });
    }
    status.setAttribute('aria-live', 'polite'); status.setAttribute('aria-atomic', 'true');
    controls.append(prev, status, next);
    area.id = 'sponsor-slot-' + placement;
    slot.classList.add('sponsor-slot');
    if (rail) slot.classList.add('sponsor-slot--rail');
    slot.replaceChildren(area, controls);
    slot.hidden = false;
    function render() {
      const at = Math.max(rows.findIndex(row => row.id === selectedId), 0), ad = rows[at];
      controls.hidden = rail || rows.length < 2;
      if (controls.hidden) slot.removeAttribute('aria-roledescription');
      else slot.setAttribute('aria-roledescription', 'carousel');
      status.textContent = ad ? (at + 1) + ' of ' + rows.length : '';
      if (ad && loadedId === ad.id) return;
      stopView();
      area.replaceChildren(cta);
      loadedId = ad?.id || '';
      if (!ad) return;
      const article = el('article');
      const copy = el('div');
      copy.append(el('span', 'Sponsored · ' + ad.businessName, 'sponsor-byline'), el('h2', ad.title));
      if (ad.description) copy.append(el('p', ad.description));
      const image = el('img');
      image.alt = '';
      image.decoding = 'async'; image.loading = 'eager'; image.referrerPolicy = 'no-referrer';
      image.addEventListener('load', () => {
        if (loadedId !== ad.id || !image.isConnected) return;
        article.hidden = false;
        stopView = view(article, placement, ad.id);
      }, { once: true });
      image.addEventListener('error', () => {
        if (loadedId !== ad.id || !image.isConnected) return;
        rows = rows.filter(item => item.id !== ad.id);
        render();
      }, { once: true });
      article.hidden = true;
      article.append(image, copy);
      area.prepend(article);
      image.src = ad.artworkUrl;
    }
    async function refresh() {
      request?.abort();
      const current = new AbortController();
      request = current;
      const timeout = setTimeout(() => current.abort(), 12000);
      try {
        const response = await fetch(base + 'listPublicSupplierAds', {
          method: 'POST', credentials: 'omit', cache: 'no-store',
          headers: { 'Content-Type': 'application/json' }, signal: current.signal,
          body: JSON.stringify({ data: { placement, countryCode: 'ZA' } }),
        });
        if (!response.ok) throw new Error('Unavailable');
        const { result } = await response.json();
        if (request !== current) return;
        if (!Array.isArray(result?.ads)) throw new Error('Invalid feed');
        rows = result.ads.filter(item => item && typeof item.id === 'string' && publicId.test(item.id) &&
          item.placement === placement && (item.countryCode === undefined || item.countryCode === 'ZA') &&
          ['businessName', 'title', 'description'].every(name => typeof item[name] === 'string') &&
          item.artworkUrl === base + 'getPublicSupplierAdArtwork?ad=' + item.id)
          .filter((ad, i, all) => all.findIndex(item => item.id === ad.id) === i).slice(0, rail ? 1 : 5);
        render();
      } catch {
        if (request === current) { rows = []; render(); }
      } finally {
        clearTimeout(timeout);
      }
    }
    render();
    void refresh();
    setInterval(() => { if (!document.hidden) void refresh(); }, 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) void refresh(); });
  }
})();
