// Card faces for the research ribbon, drawn on canvas (language-neutral).
// Used as WebGL textures on desktop and as plain canvases in the fallback list.
const W = 1280, H = 800;
const INK = '#111116', PAPER = '#ece8e5', GREY = '#a8a29e', Y = [229, 165, 10], P = [224, 72, 122];
const SANS = 'Archivo, system-ui, sans-serif', MONO = '"JetBrains Mono", Consolas, monospace';

const load = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
const mix = (a, b, t) => `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * t)).join(',')})`;

function base(ctx, idx, tag) {
  ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H);
  ctx.font = `500 22px ${MONO}`; ctx.fillStyle = GREY; ctx.textBaseline = 'top';
  ctx.fillText(`0${idx} / 06`, 56, 48);
  ctx.textAlign = 'right'; ctx.fillText(tag, W - 56, 48); ctx.textAlign = 'left';
}

function big(ctx, text, x, y, size, sup) {
  ctx.font = `900 ${size}px ${SANS}`; ctx.fillStyle = '#fff'; ctx.textBaseline = 'alphabetic';
  if ('fontStretch' in ctx) ctx.fontStretch = 'expanded';
  ctx.shadowColor = 'rgba(255,255,255,.35)'; ctx.shadowBlur = 24;
  ctx.fillText(text, x, y);
  if (sup) { const w = ctx.measureText(text).width; ctx.font = `800 ${size * 0.45}px ${SANS}`; ctx.fillText(sup, x + w + 6, y - size * 0.45); }
  ctx.shadowBlur = 0; if ('fontStretch' in ctx) ctx.fontStretch = 'normal';
}

function label(ctx, text, x, y) { ctx.font = `500 24px ${MONO}`; ctx.fillStyle = '#cfc9c5'; ctx.textBaseline = 'top'; ctx.fillText(text, x, y); }

function rounded(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

// image fitted inside a light "paper" panel (figures) or covering a frame (photos)
function panel(ctx, img, x, y, w, h, cover) {
  ctx.save(); rounded(ctx, x, y, w, h, 22); ctx.clip();
  if (!img) { ctx.fillStyle = '#2a2a33'; ctx.fill(); ctx.restore(); return; }
  if (cover) {
    const s = Math.max(w / img.width, h / img.height);
    ctx.drawImage(img, x + (w - img.width * s) / 2, y + (h - img.height * s) / 2, img.width * s, img.height * s);
  } else {
    ctx.fillStyle = '#fff'; ctx.fillRect(x, y, w, h);
    const s = Math.min((w - 40) / img.width, (h - 40) / img.height);
    ctx.drawImage(img, x + (w - img.width * s) / 2, y + (h - img.height * s) / 2, img.width * s, img.height * s);
  }
  ctx.restore();
}

const DRAW = {
  async vials(ctx) {
    base(ctx, 1, 'INDIA · 2026');
    panel(ctx, await load('img/fig-vials.webp'), 56, 110, 640, 634, true);
    big(ctx, 'Cu', 760, 430, 190, '2+');
    label(ctx, '17 IONS SCREENED', 764, 470);
    label(ctx, 'ONE COLOUR CHANGE', 764, 506);
  },
  async calib(ctx) {
    base(ctx, 2, 'CALIBRATION · 0–20 µM');
    const n = 9, x0 = 120, x1 = W - 120, cy = 300;
    ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0, cy); ctx.lineTo(x1, cy); ctx.stroke();
    for (let i = 0; i < n; i++) {
      const c = i * 2.5, t = Math.min(c, 17.5) / 17.5, x = x0 + (x1 - x0) * i / (n - 1);
      ctx.beginPath(); ctx.arc(x, cy, 46, 0, Math.PI * 2); ctx.fillStyle = mix(Y, P, t);
      ctx.shadowColor = mix(Y, P, t); ctx.shadowBlur = 30; ctx.fill(); ctx.shadowBlur = 0;
      ctx.font = `500 22px ${MONO}`; ctx.fillStyle = GREY; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText(String(c), x, cy + 70); ctx.textAlign = 'left';
    }
    big(ctx, 'R² 0.9686', 56, 640, 104);
    label(ctx, 'R/G SIGNAL · LOD 3.95 µM', 60, 676);
  },
  async ftir(ctx) {
    base(ctx, 3, 'PEO / LLZO · 2026');
    big(ctx, 'FTIR', 56, 400, 150);
    label(ctx, 'I LED THIS PART', 60, 440); label(ctx, '5 · 10 · 15 wt% LLZO', 60, 476);
    panel(ctx, await load('img/fig-ftir.webp'), 560, 110, 664, 634, false);
  },
  async xrd(ctx) {
    base(ctx, 4, 'PEO / LLZO · 2026');
    panel(ctx, await load('img/fig-xrd.webp'), 56, 110, 664, 634, false);
    big(ctx, 'XRD', 780, 400, 150);
    label(ctx, 'AMORPHISATION', 784, 440); label(ctx, 'WITH LOADING', 784, 476);
  },
  async nyquist(ctx) {
    base(ctx, 5, 'PEO / LLZO · 2026');
    big(ctx, 'EIS', 56, 400, 150);
    label(ctx, '1 Hz – 100 kHz', 60, 440); label(ctx, '20 – 80 °C · ZView', 60, 476);
    panel(ctx, await load('img/fig-nyquist.webp'), 560, 110, 664, 634, false);
  },
  async mip(ctx) {
    base(ctx, 6, 'REVIEW · 2025');
    // polymer network around an imprinted cavity
    let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const cx = 900, cy = 430, hole = 120, pts = [];
    while (pts.length < 70) { const p = [520 + rnd() * 700, 120 + rnd() * 620]; if (Math.hypot(p[0] - cx, p[1] - cy) > hole + 30) pts.push(p); }
    ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 2;
    for (const a of pts) for (const b of pts) { const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d > 0 && d < 110 && a[0] < b[0]) { ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke(); } }
    ctx.fillStyle = '#fff'; for (const p of pts) { ctx.beginPath(); ctx.arc(p[0], p[1], 4, 0, 7); ctx.fill(); }
    // template: a hexagon ring with two substituents, outlined in the cavity
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath();
    for (let i = 0; i <= 6; i++) { const a = Math.PI / 3 * i - Math.PI / 2; const x = cx + 56 * Math.cos(a), y = cy + 56 * Math.sin(a); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.moveTo(cx, cy - 56); ctx.lineTo(cx, cy - 104); ctx.moveTo(cx + 48.5, cy + 28); ctx.lineTo(cx + 90, cy + 52); ctx.stroke();
    ctx.setLineDash([8, 10]); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, hole, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    big(ctx, 'MIP', 56, 400, 150);
    label(ctx, 'MOLECULARLY', 60, 440); label(ctx, 'IMPRINTED POLYMERS', 60, 476);
  },
};

export async function drawFaces(keys) {
  return Promise.all(keys.map(async k => {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    c.setAttribute('aria-hidden', 'true');
    await DRAW[k](c.getContext('2d'));
    return c;
  }));
}
