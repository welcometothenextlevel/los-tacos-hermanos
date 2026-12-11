/* Los Tacos Hermanos: behaviour for the inner pages (carte, adresses, mentions légales).
   Everything here is an enhancement: each page reads and works in full without it. */
(() => {
'use strict';
const d = document, root = d.documentElement;
const $ = (s, c) => (c || d).querySelector(s), $$ = (s, c) => [...(c || d).querySelectorAll(s)];
const rmq = matchMedia('(prefers-reduced-motion: reduce)'), fine = matchMedia('(hover:hover) and (pointer:fine)');
const onMq = (q, f) => q.addEventListener ? q.addEventListener('change', f) : q.addListener(f);
let motion = !rmq.matches;

/* ---- nav hairline ---- */
const nav = $('#nav');
let solid = false;
const onScroll = () => { const s = scrollY > 8; if (s !== solid) { solid = s; nav.classList.toggle('is-solid', s); } };
addEventListener('scroll', onScroll, { passive: true }); onScroll();

/* ---- menu sheet (below 1100px): the page behind goes inert while it is open, Esc closes it, focus returns to the button ---- */
const burger = $('#burger'), menu = $('#menu');
let dockSync = () => {};
let closeMenu = () => {};
if (burger && menu) {
  const label = $('.burger__t', burger), behind = $$('main, .foot');
  const isOpen = () => root.classList.contains('menu-open');
  const set = (open, refocus) => {
    if (open === isOpen()) return;
    root.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
    if (label) label.textContent = open ? 'Fermer' : 'Menu';
    menu.inert = !open;
    behind.forEach(el => { el.inert = open; });
    dockSync();
    if (open) { const first = $('a', menu); if (first) first.focus({ preventScroll: true }); }
    else if (refocus) burger.focus({ preventScroll: true });
  };
  closeMenu = () => set(false, false);
  menu.inert = true;
  burger.addEventListener('click', () => set(!isOpen(), false));
  menu.addEventListener('click', e => { if (e.target.closest('a')) set(false, false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') set(false, true); });
  onMq(matchMedia('(min-width:1100px)'), e => { if (e.matches) set(false, false); });
}

/* ---- reveals ---- */
const rvIO = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  const el = e.target; rvIO.unobserve(el); el.classList.add('in');
  setTimeout(() => el.classList.add('done'), 1800);           // retire the stagger delays
}), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
$$('[data-rv]').forEach(el => rvIO.observe(el));

/* ---- la carte: the index follows the section on screen ---- */
const idx = $('.idx');
if (idx) {
  const bar = $('ol', idx), links = $$('a', idx), byId = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
  let current = null;
  const mark = a => {
    if (a === current) return; current = a;
    links.forEach(l => l.removeAttribute('aria-current'));
    a.setAttribute('aria-current', 'location');
    if (bar.scrollWidth > bar.clientWidth + 4) bar.scrollTo({ left: a.offsetLeft - (bar.clientWidth - a.offsetWidth) / 2, behavior: motion ? 'smooth' : 'auto' });
  };
  const targets = [...byId.keys()].map(id => d.getElementById(id)).filter(Boolean);
  let tick = 0;
  const pick = () => {
    tick = 0;
    const line = innerHeight * .34;
    let best = targets[0], bestTop = -Infinity;
    for (const t of targets) { const y = t.getBoundingClientRect().top; if (y <= line && y > bestTop + 1) { best = t; bestTop = y; } }   // the lowest heading above the line; side-by-side headings keep the first
    if (best) mark(byId.get(best.id));
  };
  addEventListener('scroll', () => { if (!tick) tick = requestAnimationFrame(pick); }, { passive: true });
  addEventListener('resize', pick);
  pick();
}

/* ---- shop picker: the order rows and the dock follow the chosen address ---- */
const pickers = $$('[data-order]').map(box => {
  const radios = $$('input[type=radio]', box), addr = $('.pick__addr', box);
  const apply = () => {
    const r = radios.find(x => x.checked); if (!r) return;
    $$('a[data-ue]', box).concat($$('#dock a[data-ue]')).forEach(a => { a.href = r.dataset.ue; });
    $$('a[data-je]', box).concat($$('#dock a[data-je]')).forEach(a => { a.href = r.dataset.je; });
    $$('a[data-cc]', box).forEach(a => { a.hidden = !r.dataset.cc; });
    if (addr) addr.textContent = r.dataset.addr;
  };
  radios.forEach(r => r.addEventListener('change', apply));
  apply();
  return apply;
});
addEventListener('pageshow', e => { if (e.persisted) closeMenu(); pickers.forEach(f => f()); });   // back button: a closed sheet, and rows that match the restored choice

/* ---- dock (phones): after the page head, until the order block ---- */
const dock = $('#dock'), head = $('.ph'), order = $('#commander');
if (dock && head) {
  let headGone = false, orderIn = false;
  dockSync = () => { const on = headGone && !orderIn; dock.classList.toggle('is-on', on); dock.inert = !on || root.classList.contains('menu-open'); };
  new IntersectionObserver(es => { const e = es[0]; headGone = !e.isIntersecting && e.boundingClientRect.bottom < 80; dockSync(); }, { rootMargin: '-64px 0px 0px 0px' }).observe(head);
  if (order) new IntersectionObserver(es => { const e = es[0]; orderIn = e.isIntersecting || e.boundingClientRect.top < 0; dockSync(); }, { rootMargin: '0px 0px -30% 0px' }).observe(order);
}

/* ---- cursor disc ---- */
const cursor = $('#cur');
if (cursor) {
  const curLabel = $('b', cursor);
  let cx = 0, cy = 0, px = 0, py = 0, curRaf = 0, curOn = false, curText = '';
  const step = () => {
    curRaf = 0;
    cx += (px - cx) * .22; cy += (py - cy) * .22;
    if (Math.abs(px - cx) + Math.abs(py - cy) < .2) { cx = px; cy = py; }
    cursor.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
    if (cx !== px || cy !== py) curRaf = requestAnimationFrame(step);
  };
  const onMove = e => {
    px = e.clientX; py = e.clientY;
    if (!cursor.classList.contains('is-live')) { cx = px; cy = py; cursor.classList.add('is-live'); }
    const t = e.target.closest ? e.target.closest('[data-cur]') : null, text = t ? t.dataset.cur : '';
    if (text !== curText) { curText = text; if (text) curLabel.textContent = text; cursor.classList.toggle('is-big', !!text); }
    if (!curRaf) curRaf = requestAnimationFrame(step);
  };
  const setCursor = () => {
    const on = motion && fine.matches;
    if (on === curOn) return; curOn = on;
    if (on) addEventListener('pointermove', onMove, { passive: true });
    else { removeEventListener('pointermove', onMove); cursor.classList.remove('is-live', 'is-big'); curText = ''; }
  };
  setCursor(); onMq(fine, setCursor);
  onMq(rmq, () => { motion = !rmq.matches; root.classList.toggle('motion', motion); setCursor(); });
} else {
  onMq(rmq, () => { motion = !rmq.matches; root.classList.toggle('motion', motion); });
}
d.addEventListener('touchstart', () => {}, { passive: true });   // lets :active show on iOS
})();
