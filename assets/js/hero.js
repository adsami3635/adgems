/* AdGems hero slider — Sami's own stones, one per category.
   Animation style from Sami's Claude example (2026-12-13), but slides are
   built live from the uploaded catalogue (Firestore products passed in by
   main.js). No fixed example stones: if a category has no uploaded product
   it is skipped, in this preference order. */
(function () {
'use strict';
const WHATSAPP = '923401073635';
const DUR = 5;
const MAX_SLIDES = 6;
/* Sami's category order: Emerald first, then Tourmaline, Ruby, Sapphire,
   Aquamarine, Topaz, Peridot, then any other category that has products. */
const CATEGORY_ORDER = ['emerald', 'tourmaline', 'ruby', 'sapphire', 'aquamarine', 'topaz', 'peridot',
  'garnet', 'spinel', 'kunzite', 'morganite', 'zircon', 'quartz', 'minerals', 'rough-stones', 'jewelry'];
const THEMES = {
  emerald:    { deep: '#032a22', glow: '#0f6b52', tint: '#8ff0c8' },
  tourmaline: { deep: '#26082b', glow: '#7a1f6b', tint: '#f0b8e8' },
  ruby:       { deep: '#350512', glow: '#97102f', tint: '#ffb0c0' },
  sapphire:   { deep: '#081440', glow: '#1f3fa6', tint: '#a9c1ff' },
  aquamarine: { deep: '#04222e', glow: '#14708c', tint: '#a8e6f5' },
  topaz:      { deep: '#2e1a03', glow: '#a86a10', tint: '#ffd98a' },
  peridot:    { deep: '#162a03', glow: '#5c8a10', tint: '#d2f58a' },
  garnet:     { deep: '#2b060d', glow: '#7d1226', tint: '#ffb3c2' },
  spinel:     { deep: '#2b0a1e', glow: '#8c1d5a', tint: '#ffc2de' },
  kunzite:    { deep: '#24102e', glow: '#6d3a8c', tint: '#e3c2ff' },
  morganite:  { deep: '#2e1410', glow: '#a85a44', tint: '#ffd2c2' },
  zircon:     { deep: '#0a1e2e', glow: '#2a6a8c', tint: '#b8e2f5' },
  quartz:     { deep: '#1c1c22', glow: '#55556b', tint: '#d8d8e8' },
  minerals:   { deep: '#10241c', glow: '#2f6b52', tint: '#b8e8d2' },
  'rough-stones': { deep: '#241a10', glow: '#6b4f2f', tint: '#ecd8b8' },
  jewelry:    { deep: '#2a2003', glow: '#8c7010', tint: '#ffe89a' }
};
const DEFAULT_THEME = { deep: '#0d241c', glow: '#2f6b52', tint: '#e7cf9e' };

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const titleCase = (v) => String(v || '').split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
/* Only Sami's real uploaded photos: data URLs from admin uploads, or site
   asset photos. Sample/Unsplash placeholder images never reach the hero. */
const realImage = (p) => {
  const img = p && Array.isArray(p.images) ? p.images[0] : '';
  return img && !/unsplash\.com/i.test(img) ? img : '';
};

function pickSlides(products) {
  const byCategory = new Map();
  (Array.isArray(products) ? products : []).forEach((p) => {
    if (!p || !p.sku || !p.name || !realImage(p)) return;
    const cat = String(p.category || '').trim().toLowerCase().replace(/\s+/g, '-');
    if (!cat) return;
    if (!byCategory.has(cat)) byCategory.set(cat, []);
    byCategory.get(cat).push(p);
  });
  const ordered = [...CATEGORY_ORDER.filter((c) => byCategory.has(c)),
    ...[...byCategory.keys()].filter((c) => !CATEGORY_ORDER.includes(c))];
  return ordered.slice(0, MAX_SLIDES).map((cat) => {
    const items = byCategory.get(cat);
    const p = items[Math.floor(Math.random() * items.length)]; /* random own stone per category, each load */
    const weight = Number.isFinite(p.weightCt) && p.weightCt ? `${p.weightCt} ct` : '';
    const price = Number.isFinite(p.priceUSD) && p.priceUSD ? `$${Number(p.priceUSD).toLocaleString('en-US')}` : 'DM for Price';
    const facts = [p.color, p.shape, p.locality].filter((x) => x && !/request|confirm/i.test(x)).join(' · ');
    return {
      category: cat,
      eyebrow: titleCase(cat),
      name: p.name,
      text: facts || 'Natural stone from Peshawar, photographed and weighed honestly.',
      price: weight ? `${price} · ${weight}` : price,
      image: realImage(p),
      sku: p.sku,
      theme: THEMES[cat] || DEFAULT_THEME
    };
  });
}

const BRAND_SLIDE = {
  category: '', eyebrow: 'AD GEMZ · PESHAWAR, PAKISTAN', name: 'Natural gemstones, chosen by hand.',
  text: 'Precious and semi-precious stones from Pakistan and Afghanistan — every piece photographed, weighed and shared honestly.',
  price: 'Worldwide shipping', image: 'assets/img/hero-tourmaline.jpg', sku: '', theme: DEFAULT_THEME
};

let raf = null;
function init(hero, products) {
  if (!hero) return;
  if (raf) cancelAnimationFrame(raf);
  const slides = pickSlides(products);
  const SLIDES = slides.length ? slides : [BRAND_SLIDE];
  const dots = hero.querySelector('.chero-dots');
  const wrap = hero.querySelector('.chero-slides');
  wrap.innerHTML = ''; dots.innerHTML = '';
  let cur = 0, prev = -1, el = 0;
  const ease = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
  function go(i) { prev = cur; cur = (i + els.length) % els.length; el = 0; }
  const els = SLIDES.map((s, i) => {
    const e = document.createElement('article'); e.className = 'chero-slide';
    for (const k of ['deep', 'glow', 'tint']) e.style.setProperty('--' + k, s.theme[k]);
    const msg = encodeURIComponent(s.sku
      ? `Hello AD Gemz, I want to order: ${s.name} (${s.sku}). Please share details.`
      : 'Hello AD Gemz, I have a gemstone inquiry.');
    const viewBtn = s.sku ? `<a class="chero-btn chero-btn-ghost" href="product.html?sku=${encodeURIComponent(s.sku)}">View stone</a>` : '';
    e.innerHTML = `<img class="chero-bg" src="${esc(s.image)}" alt="" aria-hidden="true">
      <div class="chero-copy"><span class="chero-eyebrow">${esc(s.eyebrow)}</span><h2>${esc(s.name)}</h2><p>${esc(s.text)}</p><strong>${esc(s.price)}</strong><div class="chero-actions"><a class="chero-btn" target="_blank" rel="noopener" href="https://wa.me/${WHATSAPP}?text=${msg}">Order on WhatsApp</a>${viewBtn}</div></div>
      <div class="chero-art"><img src="${esc(s.image)}" alt="${esc(s.name)}"></div>`;
    wrap.append(e);
    const d = document.createElement('button'); d.setAttribute('aria-label', s.name); d.innerHTML = '<i></i>';
    d.onclick = () => go(i); dots.append(d);
    return e;
  });
  function draw() {
    els.forEach((e, i) => {
      const on = i === cur, under = i === prev && el < 1;
      e.style.visibility = on || under ? 'visible' : 'hidden';
      e.style.zIndex = on ? 2 : 1;
      e.inert = !on;
      if (!on && !under) return;
      const R = ease(el / 1) * 170;
      e.style.clipPath = on && prev >= 0 && el < 1 ? `polygon(72% ${45 - R}%, ${72 + R}% 45%, 72% ${45 + R}%, ${72 - R}% 45%)` : 'none';
      [...e.querySelector('.chero-copy').children].forEach((n, k) => {
        const p = on ? ease((el - .35 - k * .14) / .8) : 1;
        n.style.opacity = p; n.style.translate = `0 ${(1 - p) * 34}px`;
      });
      const art = e.querySelector('.chero-art'), p = on ? ease(el / 1.3) : 1;
      art.style.scale = .92 + .08 * p;
    });
    [...dots.children].forEach((d, i) => d.firstChild.style.width = i === cur ? `${Math.min(100, el / DUR * 100)}%` : '0');
  }
  hero.querySelector('.chero-prev').onclick = () => go(cur - 1);
  hero.querySelector('.chero-next').onclick = () => go(cur + 1);
  hero.onkeydown = e => { if (e.key === 'ArrowLeft') go(cur - 1); if (e.key === 'ArrowRight') go(cur + 1); };
  let x0 = null;
  hero.onpointerdown = e => x0 = e.clientX;
  hero.onpointerup = e => { const d = e.clientX - x0; if (x0 !== null && Math.abs(d) > 50) go(cur + (d < 0 ? 1 : -1)); x0 = null; };
  /* No hover-pause: Sami wants it to keep auto-advancing. */
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let last;
  function loop(now) {
    if (!document.body.contains(hero)) return; /* homepage re-rendered; stop old loop */
    const dt = Math.min(.05, (now - (last ?? now)) / 1000); last = now;
    if (still) { el = 2; } else {
      el += dt;
      if (el >= DUR && els.length > 1) go(cur + 1);
    }
    draw(); raf = requestAnimationFrame(loop);
  }
  draw();
  raf = requestAnimationFrame(loop);
}
window.AdGemsHero = { init, pickSlides };
})();
