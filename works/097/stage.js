// Sketch · Eight ways to rank. The stage: the eight cards that index.html holds become one panel
// with a list of the ways beside it. Picking a way shows its card; picking one of the five items
// draws the example again for that item. The pick stays when the way changes.
(function () {
  const P = window.Papers, E = window.Example;
  const sec = document.querySelector('.ways'), stage = document.getElementById('stage');
  const ids = P.LANES.map((l) => l.id), card = (id) => document.getElementById('way-' + id);
  let way = ids[0], pick = E.DEFAULT;

  const tabs = document.createElement('div');
  tabs.className = 'tabs'; tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', 'The eight ways');
  P.LANES.forEach((l, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.id = 'tab-' + l.id; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'way-' + l.id);
    b.innerHTML = `<b>${i + 1}</b><span></span><small></small>`;
    b.children[1].textContent = l.name; b.children[2].textContent = l.tag;
    b.addEventListener('click', () => show(l.id));
    b.addEventListener('keydown', (e) => {
      const to = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: ids.length - 1 }[e.key];
      if (to == null || to < 0 || to >= ids.length) return;
      e.preventDefault(); show(ids[to]); tabs.children[to].focus();
    });
    tabs.appendChild(b);
    const c = card(l.id);
    c.setAttribute('role', 'tabpanel'); c.setAttribute('aria-labelledby', b.id);
    // Under each card, the way before and the way after, for reading the eight in order.
    const pager = document.createElement('p'); pager.className = 'pager';
    [[i - 1, '← '], [i + 1, ' →']].forEach(([k, arrow]) => {
      if (k < 0 || k >= ids.length) return;
      const g = document.createElement('button'); g.type = 'button';
      const name = `${k + 1}. ${P.LANES[k].name}`;
      g.textContent = k < i ? arrow + name : name + arrow;
      if (k > i) g.className = 'next';
      g.addEventListener('click', () => { show(ids[k]); tabs.children[k].focus({ preventScroll: true }); toTop(); });
      pager.appendChild(g);
    });
    c.appendChild(pager);
  });
  stage.prepend(tabs);

  const toTop = () => { if (sec.getBoundingClientRect().top < 0) stage.scrollIntoView({ block: 'start' }); };

  function draw() {
    const old = card(way).querySelector('.eg'), t = document.createElement('template');
    t.innerHTML = E.render(way, pick, true);
    old.replaceWith(t.content.firstElementChild);
  }
  function show(id) {
    way = id;
    ids.forEach((k, i) => {
      const on = k === id;
      card(k).classList.toggle('on', on);
      tabs.children[i].setAttribute('aria-selected', on); tabs.children[i].tabIndex = on ? 0 : -1;
    });
    draw();
    // On a phone the list of ways is one row that scrolls sideways: keep the chosen one in sight.
    const b = tabs.children[ids.indexOf(id)];
    if (tabs.scrollWidth > tabs.clientWidth) tabs.scrollLeft = b.offsetLeft - (tabs.clientWidth - b.offsetWidth) / 2;
  }

  stage.addEventListener('click', (e) => {
    const b = e.target.closest('button.it');
    if (!b) return;
    pick = b.dataset.k; draw();
    card(way).querySelector(`button.it[data-k="${pick}"]`).focus({ preventScroll: true });
  });

  // A link to a way (from the timeline's lane names, or from a paper) opens that way here.
  const named = (hash) => { const m = /^#way-(\w+)$/.exec(hash || ''); return m && ids.includes(m[1]) ? m[1] : null; };
  const open = (id) => { show(id); stage.scrollIntoView({ block: 'start' }); };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#way-"]'), id = a && named(a.getAttribute('href'));
    if (!id) return;
    e.preventDefault(); history.replaceState(null, '', '#way-' + id); open(id);
  });
  window.addEventListener('hashchange', () => { const id = named(location.hash); if (id) open(id); });

  const first = named(location.hash);
  show(first || ids[0]);
  // The browser may also scroll to the card itself once the page has loaded; the stage wins.
  if (first) { stage.scrollIntoView({ block: 'start' }); window.addEventListener('load', () => stage.scrollIntoView({ block: 'start' })); }
})();
