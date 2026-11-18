// Génère les couvertures 1080x1920 à partir de covers.json.
// Usage : node template/render-covers.js            (toutes)
//         node template/render-covers.js 03-france  (une seule)
// Avatar : dépose tes PNG transparents dans template/avatar/<pose>.png
// (pointe, ordi, choque, bras-croises, manette, pouce, neon). Sinon un avatar provisoire est dessiné.

const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = __dirname;
const OUT = path.join(ROOT, '..', 'covers');

const PILLARS = {
  gaming:   { label: 'GAMING × IA',   color: '#FF3EA5', glow: 'rgba(255,62,165,.35)' },
  job:      { label: 'JOB × IA',      color: '#2EE6D6', glow: 'rgba(46,230,214,.30)' },
  business: { label: 'BUSINESS × IA', color: '#FF7A1A', glow: 'rgba(255,122,26,.33)' },
  astuce:   { label: 'ASTUCE IA',     color: '#FFD23F', glow: 'rgba(255,210,63,.30)' },
};

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function avatarHtml(pose, accent) {
  let file = path.join(ROOT, 'avatar', `${pose}.png`);
  if (!fs.existsSync(file)) file = path.join(ROOT, 'avatar', 'default.png');
  if (fs.existsSync(file)) {
    const b64 = fs.readFileSync(file).toString('base64');
    return `<img class="avatar" src="data:image/png;base64,${b64}">`;
  }
  // Avatar provisoire (à remplacer par ton vrai avatar)
  return `
  <svg class="avatar" viewBox="0 0 400 560" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="200" cy="545" rx="120" ry="14" fill="rgba(0,0,0,.35)"/>
    <rect x="130" y="440" width="55" height="95" rx="18" fill="#1d2440"/>
    <rect x="215" y="440" width="55" height="95" rx="18" fill="#1d2440"/>
    <rect x="118" y="520" width="75" height="28" rx="14" fill="#f4f4f4"/>
    <rect x="207" y="520" width="75" height="28" rx="14" fill="#f4f4f4"/>
    <path d="M95 300 Q100 250 200 245 Q300 250 305 300 L315 460 Q200 480 85 460 Z" fill="#16204a"/>
    <path d="M95 310 L40 230 Q30 210 52 205 L80 250 L120 320 Z" fill="#16204a"/>
    <circle cx="44" cy="205" r="20" fill="#8a5a3c"/>
    <path d="M305 310 L340 420 L310 430 L290 340 Z" fill="#16204a"/>
    <circle cx="326" cy="430" r="20" fill="#8a5a3c"/>
    <rect x="178" y="320" width="44" height="40" rx="10" fill="${accent}"/>
    <circle cx="192" cy="340" r="5" fill="#16204a"/><circle cx="208" cy="340" r="5" fill="#16204a"/>
    <path d="M150 262 Q200 300 250 262" stroke="#e8e8e8" stroke-width="10" fill="none" stroke-linecap="round"/>
    <circle cx="200" cy="160" r="105" fill="#8a5a3c"/>
    <path d="M95 140 Q100 50 200 48 Q300 50 305 140 Q250 105 200 108 Q150 105 95 140 Z" fill="#111"/>
    <path d="M200 60 Q300 40 345 95 L330 110 Q290 80 240 90 Z" fill="#111"/>
    <ellipse cx="160" cy="170" rx="13" ry="16" fill="#fff"/><ellipse cx="240" cy="170" rx="13" ry="16" fill="#fff"/>
    <circle cx="163" cy="173" r="8" fill="#2a1a10"/><circle cx="243" cy="173" r="8" fill="#2a1a10"/>
    <path d="M168 218 Q200 240 232 218" stroke="#2a1a10" stroke-width="7" fill="none" stroke-linecap="round"/>
    <text x="200" y="600" text-anchor="middle" font-family="JetBrains Mono" font-size="22" fill="rgba(255,255,255,.45)">avatar provisoire</text>
  </svg>`;
}

function html(c) {
  const p = PILLARS[c.pillar] || PILLARS.astuce;
  const title = [
    c.before ? `<span class="line">${esc(c.before)}</span>` : '',
    `<span class="hl">${esc(c.hl)}</span>`,
    c.after ? `<span class="line">${esc(c.after)}</span>` : '',
  ].join(' ');
  const screen = c.screen.map((l, i) =>
    i === 0 ? '' : `<div class="sl${l.startsWith('>') ? ' cmd' : ''}${l.startsWith('✓') ? ' ok' : ''}">${esc(l)}</div>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box;margin:0;padding:0}
  :root{--accent:${p.color};--glow:${p.glow};--bg:#0B0F1E}
  body{width:1080px;height:1920px;background:var(--bg);font-family:'Inter',sans-serif;color:#fff;overflow:hidden;position:relative}
  .bg{position:absolute;inset:0;background:
     radial-gradient(700px 600px at 85% 75%, var(--glow), transparent 70%),
     radial-gradient(600px 500px at 10% 25%, rgba(80,100,255,.18), transparent 70%)}
  .scan{position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(255,255,255,.025) 0 2px,transparent 2px 6px)}
  .wrap{position:absolute;left:70px;right:70px;top:290px}
  .badge{display:inline-flex;align-items:center;gap:14px;border:4px solid var(--accent);color:var(--accent);
     border-radius:999px;padding:12px 30px;font:800 34px 'JetBrains Mono',monospace;letter-spacing:2px}
  h1{margin-top:44px;font-weight:900;font-size:112px;line-height:1.08;letter-spacing:-3px}
  h1 .line{display:inline}
  h1 .hl{display:inline;background:var(--accent);color:#0B0F1E;padding:0 18px;border-radius:18px;
     -webkit-box-decoration-break:clone;box-decoration-break:clone;line-height:1.25}
  .tease{margin-top:40px;display:inline-block;border:3px dashed var(--accent);border-radius:16px;
     padding:14px 26px;font:700 36px 'JetBrains Mono',monospace;color:var(--accent)}
  .screen{position:absolute;left:70px;top:1090px;width:640px;background:#141a33;border:3px solid rgba(255,255,255,.18);
     border-radius:26px;box-shadow:0 30px 80px rgba(0,0,0,.5);overflow:hidden}
  .bar{display:flex;align-items:center;gap:12px;padding:18px 24px;background:#1b2245;font:600 24px 'JetBrains Mono';color:rgba(255,255,255,.55)}
  .dot{width:16px;height:16px;border-radius:50%}
  .lines{padding:22px 28px 30px;font:500 27px/1.55 'JetBrains Mono',monospace;color:rgba(255,255,255,.85)}
  .sl.cmd{color:#fff}.sl.ok{color:var(--accent)}
  .avatar{position:absolute;right:30px;top:1010px;height:640px;width:auto;object-fit:contain;
     filter:drop-shadow(0 20px 40px rgba(0,0,0,.55))}
  .cta{position:absolute;left:70px;top:1580px;display:inline-flex;gap:12px;align-items:center;
     background:var(--accent);color:#0B0F1E;border-radius:14px;padding:12px 26px;font:800 32px 'JetBrains Mono'}
  </style></head><body>
  <div class="bg"></div><div class="scan"></div>
  <div class="wrap">
    <div class="badge">▶ ${esc(p.label)}</div>
    <h1>${title}</h1>
    <div class="tease">🔒 ${esc(c.tease)}</div>
  </div>
  <div class="screen">
    <div class="bar"><span class="dot" style="background:#ff5f57"></span><span class="dot" style="background:#febc2e"></span><span class="dot" style="background:#28c840"></span>&nbsp;${esc(c.screen[0])}</div>
    <div class="lines">${screen}</div>
  </div>
  ${avatarHtml(c.pose, p.color)}
  <div class="cta">💬 ${esc(c.cta)} ↓</div>
  </body></html>`;
}

(async () => {
  const only = process.argv[2];
  const covers = JSON.parse(fs.readFileSync(path.join(ROOT, 'covers.json'), 'utf8'))
    .filter(c => !only || c.id === only);
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  for (const c of covers) {
    await page.setContent(html(c), { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(OUT, `${c.id}.png`) });
    console.log('✓', c.id);
  }
  await browser.close();
})();
