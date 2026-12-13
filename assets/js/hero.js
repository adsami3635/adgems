/* Claude hero slider (Sami, 2026-12-13), adapted: namespaced, re-init safe.
   Edit slides here. Set image:'assets/img/stone.png' for a real photo instead of the drawn gem. */
(function () {
'use strict';
const WHATSAPP = '923401073635';
const SLIDES = [
 {name:'Emerald', text:'Deep green stones with natural character, chosen one by one.', price:'Price on request',
  deep:'#032a22', glow:'#0f6b52', tint:'#8ff0c8', hue:155, sides:8, rings:[[.62,-.55],[1,-.25],[1,.1],[.55,.6],[.05,.8]], image:''},
 {name:'Sapphire', text:'Cool, clear blue that holds its colour in any light.', price:'Price on request',
  deep:'#081440', glow:'#1f3fa6', tint:'#a9c1ff', hue:222, sides:12, rings:[[.55,-.5],[1,-.12],[1,-.04],[.02,.95]], image:''},
 {name:'Ruby', text:'Rich red with a warm fire at its centre.', price:'Price on request',
  deep:'#350512', glow:'#97102f', tint:'#ffb0c0', hue:348, sides:6, rings:[[.58,-.55],[1,-.15],[.7,.35],[.02,.95]], image:''}
];
const DUR = 4;

function gem(cv, s, t) {
  const w = cv.clientWidth, h = cv.clientHeight, r = devicePixelRatio || 1;
  if (cv.width !== w*r) cv.width = w*r;
  if (cv.height !== h*r) cv.height = h*r;
  const c = cv.getContext('2d'); if (!c) return; c.setTransform(r,0,0,r,0,0); c.clearRect(0,0,w,h);
  const R = Math.min(w,h)*.38, a = t*.7, tilt = -.38;
  const rings = s.rings.map(([rad,y], k) => Array.from({length:s.sides}, (_, i) => {
    const q = (i + (k%2)*.5)/s.sides*Math.PI*2 + a, x = Math.cos(q)*rad, z = Math.sin(q)*rad;
    return [x, y*Math.cos(tilt) - z*Math.sin(tilt), y*Math.sin(tilt) + z*Math.cos(tilt)];
  }));
  const faces = [rings[0], rings.at(-1)];
  for (let k=0; k<rings.length-1; k++) for (let i=0; i<s.sides; i++) {
    const A = rings[k], B = rings[k+1], j = (i+1)%s.sides;
    if (k%2) faces.push([A[i],A[j],B[j]], [A[i],B[j],B[i]]);
    else faces.push([A[i],A[j],B[i]], [A[j],B[j],B[i]]);
  }
  const bob = Math.sin(t*1.4)*R*.05;
  faces.map(f => {
    const [p,q,u] = f, v = [0,1,2].map(i => q[i]-p[i]), m = [0,1,2].map(i => u[i]-p[i]);
    let n = [v[1]*m[2]-v[2]*m[1], v[2]*m[0]-v[0]*m[2], v[0]*m[1]-v[1]*m[0]];
    const mid = [0,1,2].map(i => f.reduce((S,P) => S+P[i], 0)/f.length);
    const len = Math.hypot(...n) * (n[0]*mid[0]+n[1]*(mid[1]-.1)+n[2]*mid[2] < 0 ? -1 : 1) || 1;
    return {f, n:n.map(x => x/len), z:mid[2]};
  }).filter(o => o.n[2] > 0).sort((x,y) => x.z-y.z).forEach(({f,n}) => {
    const lit = Math.max(0, -.5*n[0] - .6*n[1] + .62*n[2]), flash = Math.pow(Math.abs(Math.sin(n[0]*5 + n[1]*3 + t)), 12);
    c.beginPath(); f.forEach(p => c.lineTo(w/2+p[0]*R, h/2+p[1]*R+bob)); c.closePath();
    c.fillStyle = `hsl(${s.hue} 80% ${14 + lit*46 + flash*32}%)`; c.fill();
    c.strokeStyle = 'rgba(255,255,255,.3)'; c.stroke();
  });
  for (let i=0; i<7; i++) {
    const g = Math.pow(Math.max(0, Math.sin(t*2 + i*2.3)), 6)*R*.09;
    const x = w/2 + Math.cos(i*2.4)*R*1.15, y = h/2 + Math.sin(i*4.1)*R*.9;
    c.fillStyle = '#fff'; c.beginPath();
    [[0,-g],[g*.15,-g*.15],[g,0],[g*.15,g*.15],[0,g],[-g*.15,g*.15],[-g,0],[-g*.15,-g*.15]].forEach(([dx,dy]) => c.lineTo(x+dx,y+dy));
    c.fill();
  }
}


let raf = null;
function init(hero) {
  if (!hero) return;
  if (raf) cancelAnimationFrame(raf);
  const dots = hero.querySelector('.chero-dots');
  const wrap = hero.querySelector('.chero-slides');
  wrap.innerHTML = ''; dots.innerHTML = '';
  let cur = 0, prev = -1, el = 0, clock = 0;
  const ease = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
  function go(i) { prev = cur; cur = (i + els.length) % els.length; el = 0; }
  const els = SLIDES.map((s, i) => {
    const e = document.createElement('article'); e.className = 'chero-slide';
    for (const k of ['deep','glow','tint']) e.style.setProperty('--'+k, s[k]);
    const msg = encodeURIComponent(`Hello AD Gemz, I want to order: ${s.name}. Please share details.`);
    e.innerHTML = `<div class="chero-copy"><h2>${s.name}</h2><p>${s.text}</p><strong>${s.price}</strong><a class="chero-btn" target="_blank" rel="noopener" href="https://wa.me/${WHATSAPP}?text=${msg}">Order on WhatsApp</a></div><div class="chero-art">${s.image ? `<img src="${s.image}" alt="${s.name}">` : '<canvas></canvas>'}</div>`;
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
      const R = ease(el/1)*170;
      e.style.clipPath = on && prev >= 0 && el < 1 ? `polygon(72% ${45-R}%, ${72+R}% 45%, 72% ${45+R}%, ${72-R}% 45%)` : 'none';
      [...e.querySelector('.chero-copy').children].forEach((n, k) => {
        const p = on ? ease((el - .35 - k*.14)/.8) : 1;
        n.style.opacity = p; n.style.translate = `0 ${(1-p)*34}px`;
      });
      const art = e.querySelector('.chero-art'), p = on ? ease(el/1.3) : 1;
      art.style.scale = .7 + .3*p;
      const cv = art.querySelector('canvas'); if (cv) gem(cv, SLIDES[i], clock);
    });
    [...dots.children].forEach((d, i) => d.firstChild.style.width = i === cur ? `${Math.min(100, el/DUR*100)}%` : '0');
  }
  hero.querySelector('.chero-prev').onclick = () => go(cur-1);
  hero.querySelector('.chero-next').onclick = () => go(cur+1);
  hero.onkeydown = e => { if (e.key === 'ArrowLeft') go(cur-1); if (e.key === 'ArrowRight') go(cur+1); };
  let x0 = null;
  hero.onpointerdown = e => x0 = e.clientX;
  hero.onpointerup = e => { const d = e.clientX - x0; if (x0 !== null && Math.abs(d) > 50) go(cur + (d < 0 ? 1 : -1)); x0 = null; };
  /* No hover-pause: Sami wants it to keep auto-advancing. */
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let last;
  function loop(now) {
    if (!document.body.contains(hero)) return; /* homepage re-rendered; stop old loop */
    const dt = Math.min(.05, (now - (last ?? now))/1000); last = now;
    if (still) { el = 2; } else {
      clock += dt; el += dt;
      if (el >= DUR) go(cur+1);
    }
    draw(); raf = requestAnimationFrame(loop);
  }
  draw();
  raf = requestAnimationFrame(loop);
}
window.AdGemsHero = { init };
})();
