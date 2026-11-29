import { FR, JS_STR } from './i18n.js';
import { drawFaces } from './faces.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;

/* ---------- language: ?lang= wins, then the saved choice, then the browser ---------- */
const urlLang = new URLSearchParams(location.search).get('lang');
const savedLang = localStorage.getItem('lang');  // only trust the two known values
const lang = ['en', 'fr'].includes(urlLang) ? urlLang
  : ['en', 'fr'].includes(savedLang) ? savedLang : ((navigator.language || 'en').toLowerCase().startsWith('fr') ? 'fr' : 'en');
if (lang === 'fr') {
  root.lang = 'fr';
  for (const el of $$('[data-i18n]')) { const v = FR[el.dataset.i18n]; if (v == null) console.warn('[i18n] missing', el.dataset.i18n); else el.innerHTML = v; }
  for (const el of $$('[data-i18n-alt]')) { const v = FR[el.dataset.i18nAlt]; if (v == null) console.warn('[i18n] missing', el.dataset.i18nAlt); else el.alt = v; }
  for (const el of $$('[data-i18n-aria]')) { const v = FR[el.dataset.i18nAria]; if (v != null) el.setAttribute('aria-label', v); }
  document.title = FR['meta.title'];
  $('meta[name="description"]').content = FR['meta.desc'];
}
const say = k => JS_STR[lang][k];
for (const b of $$('.lang button')) {
  b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
  b.addEventListener('click', () => {
    if (b.dataset.lang === lang) return;
    localStorage.setItem('lang', b.dataset.lang);
    sessionStorage.setItem('restoreY', String(Math.round(scrollY)));
    const u = new URL(location.href); u.searchParams.set('lang', b.dataset.lang); location.replace(u);
  });
}

/* ---------- copy e-mail ---------- */
const copyBtn = $('.copy'), live = $('[role="status"]');
copyBtn.addEventListener('click', async () => {
  const label = copyBtn.firstElementChild, before = label.innerHTML, email = copyBtn.dataset.email;
  let ok = true;
  try { await navigator.clipboard.writeText(email); } catch { ok = false; }
  label.textContent = ok ? say('copied') : email;
  copyBtn.classList.add('is-done'); live.textContent = ok ? say('copied') : email;
  setTimeout(() => { label.innerHTML = before; copyBtn.classList.remove('is-done'); }, 2200);
});

/* ---------- "Email me": mailto does nothing on machines without a mail app, so if the page
   keeps focus after the click, copy the address and say so instead of failing silently ---------- */
const mailBtn = $('.mail');
mailBtn.addEventListener('click', () => {
  let left = false;
  const away = () => { left = true; };
  addEventListener('blur', away, { once: true });
  setTimeout(async () => {
    removeEventListener('blur', away);
    if (left || document.hidden) return;
    const email = mailBtn.href.slice(7), before = mailBtn.innerHTML;
    let ok = true;
    try { await navigator.clipboard.writeText(email); } catch { ok = false; }
    mailBtn.textContent = ok ? say('nomail') : email;
    live.textContent = mailBtn.textContent;
    setTimeout(() => { mailBtn.innerHTML = before; }, 3500);
  }, 1200);
});

/* ---------- swirl sky (About backdrop): streamlines around a few vortices, drawn once per size ---------- */
function drawSky(canvas) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  const g = canvas.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = '#0a0a0d'; g.fillRect(0, 0, w, h);
  const M = Math.max(w, h);
  const V = [[.2, .3, 1.1, .2], [.58, .2, -.9, .17], [.84, .42, .8, .15], [.4, .55, -.7, .19], [.7, .7, .5, .14]].map(([x, y, s, r]) => [x * w, y * h, s, r * M]);
  const field = (x, y) => {
    let ax = 1, ay = Math.sin(x / w * 7 + y / h * 3) * .35;
    for (const [vx, vy, s, r] of V) { const dx = x - vx, dy = y - vy, d = Math.hypot(dx, dy) + 1, f = s * Math.exp(-(d * d) / (r * r)) * 2.4; ax -= dy / d * f; ay += dx / d * f; }
    const l = Math.hypot(ax, ay) || 1; return [ax / l, ay / l];
  };
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.lineCap = 'round';
  const N = Math.round(w * h / 650);
  for (let i = 0; i < N; i++) {
    let x = rnd() * w, y = rnd() * h * .92; const steps = 18 + rnd() * 36;
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < steps; k++) { const [fx, fy] = field(x, y); x += fx * 3.2; y += fy * 3.2; g.lineTo(x, y); }
    g.strokeStyle = `rgba(236,232,229,${(.1 + rnd() * .34) * (1 - y / h * .55)})`; g.lineWidth = .5 + rnd() * 1.2; g.stroke();
  }
  for (const [sx, sy, sr] of [[.1, .14, 30], [.47, .1, 20], [.76, .13, 40], [.93, .3, 18], [.31, .34, 15]]) {
    for (let r = 3; r < sr; r += 3) { g.beginPath(); g.arc(sx * w, sy * h, r, 0, Math.PI * 2); g.strokeStyle = `rgba(255,255,255,${.6 - r / sr * .5})`; g.lineWidth = 1.1; g.stroke(); }
  }
  const fade = g.createLinearGradient(0, h * .55, 0, h); fade.addColorStop(0, 'rgba(10,10,13,0)'); fade.addColorStop(1, 'rgba(10,10,13,.85)');
  g.fillStyle = fade; g.fillRect(0, 0, w, h);
}
const sky = $('.sky');
drawSky(sky);
let skyTimer; window.addEventListener('resize', () => { clearTimeout(skyTimer); skyTimer = setTimeout(() => drawSky(sky), 200); });

/* ---------- header colour follows the section under it (both modes) ---------- */
const head = $('.site-head');
let themeRaf = 0;
const setTheme = () => { themeRaf = 0; const sec = document.elementFromPoint(4, 44)?.closest('section[data-theme]'); head.dataset.theme = sec ? sec.dataset.theme : 'light'; };
addEventListener('scroll', () => { if (!themeRaf) themeRaf = requestAnimationFrame(setTheme); }, { passive: true });
setTheme();

/* ---------- research faces (both modes need them) ---------- */
const resItems = $$('.ribbon-list li');
const facesP = drawFaces(resItems.map(li => li.dataset.face));
const showFallback = faces => faces.forEach((c, i) => resItems[i].prepend(c));

/* ---------- motion ---------- */
const G = window.gsap;
const motion = !!G && matchMedia('(prefers-reduced-motion: no-preference)').matches && matchMedia('(min-width: 901px)').matches;

if (!motion) {
  facesP.then(showFallback);
  for (const kit of $$('.kit')) $('.kit-n', kit).textContent = String($$('li', kit).length).padStart(2, '0');
  // phones: skill rows open one by one as they reach the upper half of the screen (earlier ones stay open)
  if (matchMedia('(prefers-reduced-motion: no-preference)').matches && 'IntersectionObserver' in window) {
    const rows = $$('.acc details'); rows.forEach(d => d.removeAttribute('name'));
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.open = true; io.unobserve(e.target); } }), { rootMargin: '0px 0px -45% 0px' });
    rows.forEach(d => io.observe(d));
  }
  if (G && window.ScrollTrigger && matchMedia('(prefers-reduced-motion: no-preference)').matches) phoneMotion();
} else {
  root.classList.add('motion', 'hero-wait');
  setTimeout(() => root.classList.remove('hero-wait'), 5000); // safety net
  run().catch(e => { console.error(e); root.classList.remove('hero-wait', 'preload'); });
}

async function run() {
  const { ScrollTrigger, SplitText, Lenis } = window;
  G.registerPlugin(ScrollTrigger, SplitText);
  const restoreY = sessionStorage.getItem('restoreY'); sessionStorage.removeItem('restoreY');

  const lenis = new Lenis({ lerp: 0.09 });
  window.__lenis = lenis; // used by tools/verify.mjs
  lenis.on('scroll', ScrollTrigger.update);
  G.ticker.add(t => lenis.raf(t * 1000)); G.ticker.lagSmoothing(0);

  for (const a of $$('a[href^="#"]')) a.addEventListener('click', e => {
    const id = a.getAttribute('href'), el = id === '#top' ? 0 : $(id);
    if (el === null) return;
    e.preventDefault(); lenis.scrollTo(el, { duration: 1.4 });
    if (el) { el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); }
  });

  const pre = restoreY ? Promise.resolve() : preloader(lenis);
  await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]);

  heroScene();
  aboutScene();
  expScene(lenis);
  await researchScene(lenis);
  beyondScene(lenis);
  skillsScene();
  footerScene();
  headings();
  ScrollTrigger.refresh();
  if (restoreY) lenis.scrollTo(+restoreY, { immediate: true, force: true });
  setTheme();

  await pre;
  heroIn();
}

/* Phones and narrow windows: the desktop scenes pin and scroll sideways, which fights touch scrolling.
   Here the page keeps native scroll and gets the same intro, the hero entrance, and fade-up reveals. */
async function phoneMotion() {
  G.registerPlugin(window.ScrollTrigger);
  root.classList.add('m-motion', 'hero-wait');
  setTimeout(() => root.classList.remove('hero-wait'), 5000); // safety net
  const pre = preloader({ stop() {}, start() {} });
  await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]);
  await pre;
  heroIn();
  G.to('.hero-portrait', { yPercent: -6, scale: .94, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  const items = $$([
    'main section:not(.hero) :is(.h1, .h2, .display:not(.echo-copy), .overline, .res-over, .by-centre)',
    'main section:not(.hero) :is(p, li, .pill, .letter, .by-card, .acc details, .exp-panel img)',
  ].join(',')).filter(el => !el.closest('.hero, nav, .tabs, [aria-hidden="true"]') && el.offsetParent)
    .filter((el, _, all) => !all.some(o => o !== el && o.contains(el))); // animate the outer block, not its children twice
  G.set(items, { autoAlpha: 0, y: 26 });
  window.ScrollTrigger.batch(items, { start: 'top 90%', once: true,
    onEnter: b => {
      // a jump (nav link, fast fling) enters dozens at once: show the ones already scrolled past
      // instantly and keep the stagger for what's on screen under ~0.4 s, or the target waits seconds
      const onScreen = b.filter(el => el.getBoundingClientRect().bottom > 0);
      G.set(b.filter(el => !onScreen.includes(el)), { autoAlpha: 1, y: 0, overwrite: true });
      G.to(onScreen, { autoAlpha: 1, y: 0, duration: .7, ease: 'power3.out', stagger: Math.min(.06, .4 / onScreen.length), overwrite: true });
    } });
  // skill rows open as you scroll and images load late, so the page grows: re-measure or the
  // triggers near the bottom sit past the end of the page and never fire
  let t; const remeasure = () => { clearTimeout(t); t = setTimeout(() => window.ScrollTrigger.refresh(), 150); };
  $$('.acc details').forEach(d => d.addEventListener('toggle', remeasure));
  addEventListener('load', remeasure);
}

function preloader(lenis) {
  return new Promise(resolve => {
    if (sessionStorage.getItem('seen')) return resolve();
    sessionStorage.setItem('seen', '1');
    root.classList.add('preload'); lenis.stop();
    const path = $('.pre-ring path'), R = 132, N = 160, st = { w: 1, hex: 0 };
    const hexR = a => { const s = Math.PI / 3, k = ((a % s) + s) % s - s / 2; return Math.cos(s / 2) / Math.cos(k); };
    const draw = () => {
      const time = G.ticker.time; let d = '';
      for (let i = 0; i <= N; i++) {
        const th = i / N * Math.PI * 2 - Math.PI / 2;
        const wob = 1 + st.w * (.04 * Math.sin(5 * th + time * 3.2) + .022 * Math.sin(9 * th - time * 4.1));
        const r = R * ((1 - st.hex) * wob + st.hex * hexR(th - Math.PI / 6));
        d += (i ? 'L' : 'M') + (r * Math.cos(th)).toFixed(1) + ' ' + (r * Math.sin(th)).toFixed(1);
      }
      path.setAttribute('d', d + 'Z');
    };
    G.ticker.add(draw); draw();
    const len = path.getTotalLength();
    G.set(path, { strokeDasharray: len, strokeDashoffset: len });
    const end = () => { G.ticker.remove(draw); root.classList.remove('preload'); lenis.start(); resolve(); };
    const tl = G.timeline({ onComplete: end })
      .fromTo('.pre-name', { autoAlpha: 0, letterSpacing: '.7em' }, { autoAlpha: 1, letterSpacing: '.34em', duration: .8, ease: 'power3.out' })
      .to(path, { strokeDashoffset: 0, duration: .8, ease: 'power2.inOut' }, 0)
      .to(st, { w: 0, hex: 1, duration: .45, ease: 'power2.inOut' }, .75)
      .to('.preloader', { yPercent: -100, duration: .6, ease: 'power4.inOut' }, 1.25);
    const skip = () => tl.progress(1);
    addEventListener('keydown', skip, { once: true }); $('.preloader').addEventListener('click', skip, { once: true });
  });
}

function heroIn() {
  root.classList.remove('hero-wait');
  G.timeline({ defaults: { ease: 'power4.out' } })
    .fromTo('.hero-title span', { yPercent: 100, clipPath: 'inset(0% 0% 100% 0%)' }, { yPercent: 0, clipPath: 'inset(0% 0% 0% 0%)', duration: 1.2, stagger: .09 })
    .fromTo('.hero-portrait', { y: 70, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.4 }, .15)
    .fromTo('.hero-meta', { y: 16, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .9, stagger: .1 }, .5)
    .fromTo('.site-head', { y: -18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .8 }, .55);
}

// hero stays pinned while the dark About sheet slides over it: one full screen of scroll, eased
function heroScene() {
  window.ScrollTrigger.create({ trigger: '#top', start: 'top top', end: '+=100%', pin: true, pinSpacing: false });
  G.timeline({ scrollTrigger: { trigger: '#top', start: 'top top', end: '+=100%', scrub: 1.6 } })
    .to('.hero-portrait', { scale: .86, yPercent: -7, ease: 'none' }, 0)
    .to('.hero-title', { yPercent: -26, scale: .92, ease: 'none' }, 0)
    .fromTo('.hero-meta', { opacity: 1 }, { opacity: 0, y: -28, ease: 'none', duration: .45, immediateRender: false }, 0)
    .fromTo('.hero-dim', { opacity: 0 }, { opacity: .75, ease: 'none' }, 0)
    .fromTo('#about', { '--about-r': '64px' }, { '--about-r': '0px', ease: 'power1.in' }, 0);
}

function aboutScene() {
  const card = $('.about-card'), wl = $('.about-word--l'), wr = $('.about-word--r'), readout = $('.readout b');
  const probe = G.utils.interpolate('#e5a50a', '#e0487a');
  const setProbe = c => { readout.textContent = c.toFixed(1); card.style.setProperty('--probe', probe(Math.min(c, 17.5) / 17.5)); };
  setProbe(0);
  G.set(wl, { yPercent: -56 }); G.set(wr, { yPercent: 56 });
  G.set('.about-inner', { opacity: 0, y: 30 }); // opacity only: the text stays readable to screen readers
  const conc = { c: 0 };
  const tl = G.timeline({ scrollTrigger: { trigger: '#about', start: 'top top', end: '+=290%', pin: '.about-stage', scrub: 1.5 } });
  // keyboard focus on the hidden buttons jumps to the end of the scene, where they are visible
  $('.about-inner').addEventListener('focusin', () => window.__lenis.scrollTo(tl.scrollTrigger.end - 4, { immediate: true }));
  tl
    .fromTo(card, { clipPath: 'inset(31% 37% round 28px)' }, { clipPath: 'inset(0% 0% round 0px)', duration: 1, ease: 'power2.inOut' }, 0)
    .to(wl, { x: () => -(innerWidth - wl.offsetWidth) / 2 + innerWidth * .04, yPercent: 0, duration: .8, ease: 'power2.inOut' }, 0)
    .to(wr, { x: () => (innerWidth - wr.offsetWidth) / 2 - innerWidth * .04, yPercent: 0, duration: .8, ease: 'power2.inOut' }, 0)
    .to([wl, wr], { autoAlpha: 0, duration: .25 }, .7)
    .fromTo('.sky', { scale: 1.1 }, { scale: 1, duration: 1, ease: 'none' }, 0)
    .fromTo('.beam', { yPercent: -12, scale: 1.1 }, { yPercent: 0, scale: 1, duration: 1, ease: 'power2.inOut' }, 0)
    .to('.about-inner', { opacity: 1, y: 0, duration: .3 }, .95)
    .to(conc, { c: 20, duration: 1, ease: 'none', onUpdate: () => setProbe(Math.round(conc.c / 2.5) * 2.5) }, 1.05)
    .to({}, { duration: .3 });
}

function expScene(lenis) {
  const track = $('.exp-track'), bar = $('.exp-progress i'), stops = $$('.stop'), tabs = $$('.tab');
  const dist = () => track.scrollWidth - innerWidth, hold = () => innerHeight * .25;
  const setTabs = () => {
    const mid = innerWidth / 2; let id = null;
    for (const p of stops) { const r = p.getBoundingClientRect(); if (r.left < mid && r.right > mid) id = p.dataset.id; }
    for (const t of tabs) t.setAttribute('aria-pressed', String(t.dataset.go === id));
  };
  // pin first, then move 1px sideways per 1px of scroll after a short hold on the title
  window.ScrollTrigger.create({ trigger: '#experience', start: 'top top', end: () => '+=' + (dist() + hold()), pin: '.exp-pin', invalidateOnRefresh: true });
  const tween = G.to(track, {
    x: () => -dist(), ease: 'none',
    scrollTrigger: { trigger: '#experience', start: () => 'top top-=' + hold(), end: () => '+=' + dist(), scrub: 1, invalidateOnRefresh: true,
      onUpdate: s => { bar.style.transform = `scaleX(${s.progress})`; setTabs(); } },
  });
  for (const g of $$('.exp-panel .ghost')) {
    G.fromTo(g, { xPercent: 10 }, { xPercent: -14, ease: 'none', scrollTrigger: { trigger: g.parentElement, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
  }
  const goTo = (p, opts) => lenis.scrollTo(tween.scrollTrigger.start + Math.max(0, Math.min(dist(), p.offsetLeft + p.offsetWidth / 2 - innerWidth / 2)), opts);
  for (const t of tabs) t.addEventListener('click', () => goTo(stops.find(s => s.dataset.id === t.dataset.go), { duration: 1.2 }));
  // toolkit: chips light up one after another when the panel reaches the centre, the count runs up
  for (const stop of stops) {
    const kit = $('.kit', stop); if (!kit) continue;
    const n = $('.kit-n', kit), total = $$('li', kit).length, cnt = { v: 0 };
    const count = to => G.to(cnt, { v: to, duration: .9, ease: 'power2.out', overwrite: true, onUpdate: () => { n.textContent = String(Math.round(cnt.v)).padStart(2, '0'); } });
    n.textContent = '00';
    window.ScrollTrigger.create({ trigger: stop, containerAnimation: tween, start: 'left 68%',
      onEnter: () => { kit.classList.add('on'); count(total); }, onLeaveBack: () => { kit.classList.remove('on'); count(0); } });
  }
  // keyboard focus inside an off-screen panel: undo the browser's sideways scroll, bring the panel in by page scroll
  track.addEventListener('focusin', e => { $('.exp-pin').scrollLeft = 0; goTo(e.target.closest('.exp-panel'), { immediate: true }); });
  setTabs();
}

async function researchScene(lenis) {
  const sec = $('#research'), faces = await facesP;
  let gl = null;
  try { const { createRibbon } = await import('./ribbon.js'); gl = createRibbon($('.ribbon-gl'), faces, { onLost: () => { sec.classList.remove('gl-on'); showFallback(faces); } }); }
  catch (e) { console.warn('[ribbon]', e); }
  if (!gl) { showFallback(faces); return; }
  sec.classList.add('gl-on');
  const cap = $('.ribbon-cap'), capT = $('.cap-t', cap), capS = $('.cap-s', cap);
  let cur = -1;
  const setCap = i => {
    if (i === cur) return; cur = i;
    G.to(cap, { autoAlpha: 0, y: 6, duration: .15, overwrite: true, onComplete: () => {
      capT.innerHTML = $('.cap-t', resItems[i]).innerHTML; capS.innerHTML = $('.cap-s', resItems[i]).innerHTML;
      G.to(cap, { autoAlpha: 1, y: 0, duration: .3 });
    } });
  };
  const st = window.ScrollTrigger.create({
    trigger: sec, start: 'top top', end: '+=260%', pin: '.res-pin',
    onUpdate: s => { gl.setProgress(s.progress, s.getVelocity()); setCap(gl.centerIndex()); },
  });
  G.fromTo(gl.state, { intro: 0 }, { intro: 1, ease: 'power2.out', scrollTrigger: { trigger: sec, start: 'top 90%', end: 'top top', scrub: true } });
  window.ScrollTrigger.addEventListener('refresh', gl.resize);
  dragToScroll($('.ribbon'), lenis, st, 2.2);
  setCap(0);
}

function beyondScene(lenis) {
  const cards = $$('.by-card'), infos = $$('.by-info'), list = $('.by-index'), n = cards.length;
  list.innerHTML = infos.map(i => `<li>${$('h3', i).innerHTML}</li>`).join('');
  const lis = $$('li', list), st = { ring: 0, mix: 0, active: 0 };
  let shown = -1;
  const layout = () => {
    const R = Math.min(innerWidth, innerHeight) * .31, Rw = innerHeight * .4, step = 34;
    cards.forEach((c, i) => {
      const th = i / n * Math.PI * 2 + st.ring - Math.PI / 2;
      let rot = th * 180 / Math.PI + 90; rot = ((rot + 180) % 360 + 360) % 360 - 180;
      let d = i - st.active; d = ((d % n) + n * 1.5) % n - n / 2;
      const phi = d * step * Math.PI / 180, m = st.mix;
      const x = Math.cos(th) * R * (1 - m), y = Math.sin(th) * R * (1 - m) + Math.sin(phi) * Rw * m, z = (Math.cos(phi) - 1) * Rw * m;
      const fade = m > .5 ? Math.max(0, 1 - Math.max(0, Math.abs(d) - 1.1) * 1.2) : 1;
      c.style.transform = `perspective(1400px) translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z.toFixed(1)}px) rotateZ(${(rot * (1 - m)).toFixed(2)}deg) rotateX(${(-d * step * m).toFixed(2)}deg) scale(${1 + .4 * m})`;
      c.style.opacity = String(1 - (1 - fade) * m);
      c.style.zIndex = String(50 - Math.round(Math.abs(d) * 10 * m));
    });
    const a = st.mix > .6 ? ((Math.round(st.active) % n) + n) % n : -1;
    if (a !== shown) { shown = a; infos.forEach((el, i) => el.classList.toggle('is-active', i === a)); lis.forEach((el, i) => el.classList.toggle('is-active', i === a)); }
  };
  const tl = G.timeline({ onUpdate: layout, scrollTrigger: { trigger: '#beyond', start: 'top top', end: '+=380%', pin: '.by-pin', scrub: 1 } });
  tl.to(st, { ring: Math.PI * 2 / 3, duration: .38, ease: 'none' })
    .to(st, { mix: 1, duration: .14, ease: 'power2.inOut' })
    .to('.by-centre', { autoAlpha: 0, duration: .06 }, .38)
    .to('.by-index', { autoAlpha: 1, duration: .06 }, .48)
    .to(st, { active: n - 1, duration: .48, ease: 'none' });
  layout();
  window.ScrollTrigger.addEventListener('refresh', layout);
  dragToScroll($('.by-stage'), lenis, tl.scrollTrigger, 3);
}

// "What I bring": pinned, each row opens in turn as you scroll (the previous one closes)
function skillsScene() {
  const items = $$('.acc details'); let cur = 0;
  items.forEach((d, i) => d.addEventListener('toggle', () => { if (d.open) cur = i; }));
  window.ScrollTrigger.create({
    trigger: '#skills', start: 'top top', end: () => '+=' + innerHeight * .55 * items.length, pin: true,
    onUpdate: s => { const i = Math.min(items.length - 1, Math.floor(s.progress * items.length)); if (i !== cur) { cur = i; items.forEach((d, k) => { d.open = k === i; }); } },
  });
}

function footerScene() {
  G.from('.echo-copy', { y: i => (i + 1) * 46, autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: '.contact', start: 'top 85%', end: 'top 15%', scrub: true } });
}

function headings() {
  for (const h of $$('.skills .h1, .letters .h1')) {
    const split = window.SplitText.create(h, { type: 'lines', mask: 'lines' });
    G.from(split.lines, { yPercent: 105, duration: 1, ease: 'power4.out', stagger: .08, scrollTrigger: { trigger: h, start: 'top 82%', once: true } });
  }
}

// drag on a scene moves the page scroll (so drag and wheel drive the same timeline)
function dragToScroll(el, lenis, st, factor) {
  let x0 = 0, y0 = 0, s0 = 0, on = false;
  el.style.touchAction = 'pan-y'; el.style.cursor = 'grab';
  el.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button) return; on = true; x0 = e.clientX; y0 = e.clientY; s0 = lenis.scroll; el.setPointerCapture(e.pointerId); el.style.cursor = 'grabbing'; });
  el.addEventListener('pointermove', e => { if (!on) return; const d = (x0 - e.clientX) + (y0 - e.clientY); lenis.scrollTo(Math.max(st.start, Math.min(st.end, s0 + d * factor)), { immediate: true }); });
  const up = () => { on = false; el.style.cursor = 'grab'; };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}
