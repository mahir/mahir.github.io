// The Share button on every work page. works/_build.py puts this script on each page in works.js.
// It finds the page's "← Home" link and adds a twin of it just after, so the button takes the page's own look
// (it is a link too, so selectors such as `nav a` and `a.back` style it the same). On a phone, and in browsers
// with a share sheet, it opens the sheet; elsewhere it copies the address and says so. The address is the one in
// the bar, hash included, since many works keep their seed there (/works/018/#48213).
(() => {
  'use strict';

  const start = () => {
    const home = [...document.querySelectorAll('a[href="/"]')].find(a => /←\s*Home/.test(a.textContent));
    if (!home || document.querySelector('.work-share')) return;

    const style = document.createElement('style');
    // :where keeps these at no weight, so the page's own rules for its Home link win
    style.textContent = ':where(a.work-share){margin-inline-start:.5em;cursor:pointer}' +
      ':where(.work-share-row){display:flex;align-items:center;gap:.6em}' +
      '.work-share-row>a.work-share{margin-inline-start:0}' +
      ':where(a.work-share) svg{width:1em;height:1em;vertical-align:top;position:relative;top:.08em;' +
      'margin-inline-end:.35em}' +
      // the glyph alone: the word stays for screen readers
      '.work-share-glyph span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);' +
      'white-space:nowrap}.work-share-glyph svg{margin-inline-end:0}';
    document.head.prepend(style);

    const share = document.createElement('a');
    share.className = home.className + ' work-share';
    share.href = location.href;
    share.setAttribute('role', 'button');
    const glyph = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M8 1.5v9M4.75 4.5 8 1.25l3.25 3.25"/><path d="M5.5 7H3.5v7.25h9V7h-2"/></svg>';
    const check = glyph.replace(/<path.*<\/svg>/, '<path d="M2.5 8.5 6 12l7.5-8"/></svg>');
    // a check mark while the link is copied, so the glyph alone says it too
    const label = (text, done) => { share.innerHTML = (done ? check : glyph) + '<span>' + text + '</span>'; };
    label('Share');
    // where the Home link sits in a grid or a column, the two go side by side in a row of their own, in its cell
    const cell = getComputedStyle(home);
    const holder = getComputedStyle(home.parentElement);
    const grid = holder.display.includes('grid');
    home.after(share);
    if (grid || (holder.display.includes('flex') && holder.flexDirection.startsWith('column'))) {
      const row = document.createElement('span');
      row.className = 'work-share-row';
      if (grid) {
        row.style.gridArea = cell.gridArea;
        row.style.justifySelf = cell.justifySelf;
        row.style.alignSelf = cell.alignSelf;
      }
      home.before(row);
      row.append(home, share);
    }

    // where the word would run into the page's other controls (a phone, a crowded bar), show the glyph alone
    const hits = (r, s) => r.left < s.right && s.left < r.right && r.top < s.bottom && s.top < r.bottom;
    const fit = () => {
      share.classList.remove('work-share-glyph');
      const r = share.getBoundingClientRect();
      const crowded = [...document.querySelectorAll('a, button, [role="button"], h1, p, .label, .title')].some(el =>
        el !== share && !share.contains(el) && !el.contains(share) && el.getClientRects().length &&
        getComputedStyle(el).visibility !== 'hidden' && hits(r, el.getBoundingClientRect()));
      share.classList.toggle('work-share-glyph', crowded || r.right > innerWidth);
    };
    let pending;
    addEventListener('resize', () => { cancelAnimationFrame(pending); pending = requestAnimationFrame(fit); });
    fit();
    if (document.fonts) document.fonts.ready.then(fit);
    addEventListener('load', fit);
    setTimeout(fit, 2500); // after pages that fade their parts in have settled

    const title =(document.querySelector('meta[property="og:title"]') || {}).content || document.title;
    let timer;
    const say = text => {
      label(text, true);
      clearTimeout(timer);
      timer = setTimeout(() => label('Share'), 2000);
    };

    const go = async event => {
      event.preventDefault();
      const url = location.href;
      if (navigator.share) {
        try { await navigator.share({ title, url }); } catch (e) { /* closed the sheet */ }
        return;
      }
      try {
        await navigator.clipboard.writeText(url);
        say('Link copied');
      } catch (e) {
        window.prompt('Copy this link', url);
      }
    };
    share.addEventListener('click', go);
    share.addEventListener('keydown', event => { if (event.key === ' ') go(event); });
    share.addEventListener('pointerenter', () => { share.href = location.href; });
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
