// Fabrique une vidéo verticale 1080x1920 (30 i/s) à partir d'un fichier de scènes JSON.
// Usage : node template/render-video.js template/videos/A-j4-tout-savoir.json
// Sortie : videos/<id>.mp4 (piste audio silencieuse : ajoute la musique et la voix dans l'appli).

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = __dirname;
const FPS = 30;
const b64 = f => fs.readFileSync(f).toString('base64');

function page(data) {
  const avatar = b64(path.join(ROOT, 'avatar', 'default.png'));
  const neon = b64(path.join(ROOT, '..', 'assets', 'avatar-neon.png'));
  const R = n => 'data:image/png;base64,' + b64(path.join(ROOT, 'avatar', 'rig', n + '.png'));
  const SP = n => 'data:image/png;base64,' + b64(path.join(ROOT, 'avatar', 'sprites', n + '.png'));
  const hands = [...new Set([...(data.points || []).map(p => p.hand), data.outro.hand].filter(Boolean))];
  const exprs = [...new Set([...(data.points || []).map(p => p.expr), 'tete-clin-oeil'].filter(Boolean))];
  const lips = data.rig ? JSON.parse(fs.readFileSync(path.join(ROOT, '..', data.lips), 'utf8')) : [];
  const avatarHtml = data.rig ? `<div id="avatar" class="rig">
    <div id="headbox"><img src="${R('tete')}"><img id="mDents" src="${R('bouche-dents')}"><img id="mOuv" src="${R('bouche-ouverte')}">
    <img id="eFerm" src="${R('yeux-fermes')}">${exprs.map(e => `<img class="expr" data-e="${e}" src="${R(e)}">`).join('')}</div>
    ${hands.map(h => `<img class="hand" data-h="${h}" src="${SP(h)}">`).join('')}</div>`
    : `<img id="avatar" src="data:image/png;base64,${avatar}">`;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0;padding:0}
:root{--a:${data.accent};--g:${data.glow};--bg:#0B0F1E}
body{width:1080px;height:1920px;overflow:hidden;background:var(--bg);font-family:'Inter';color:#fff;position:relative}
.layer{position:absolute;inset:0;opacity:0}
.glow{position:absolute;inset:0;background:radial-gradient(700px 650px at 80% 70%,var(--g),transparent 70%),radial-gradient(600px 500px at 10% 20%,rgba(80,100,255,.18),transparent 70%)}
.scan{position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(255,255,255,.025) 0 2px,transparent 2px 6px)}
#neonbg{position:absolute;left:50%;top:0;height:1920px;transform-origin:50% 40%}
.shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(11,15,30,.25) 0%,rgba(11,15,30,.1) 35%,rgba(11,15,30,.75) 55%,rgba(11,15,30,.92) 100%)}
.badge{display:inline-block;border:4px solid var(--a);color:var(--a);border-radius:999px;padding:12px 30px;font:800 36px 'JetBrains Mono';background:rgba(11,15,30,.6)}
.title{font-weight:900;font-size:118px;line-height:1.08;letter-spacing:-3px;margin-top:36px;text-shadow:0 6px 30px rgba(0,0,0,.5)}
.hl{background:var(--a);color:#0B0F1E;padding:0 18px;border-radius:18px;text-shadow:none;display:inline-block;margin-top:10px}
.sub{font:700 46px 'JetBrains Mono';margin-top:36px}
.wrap{position:absolute;left:70px;right:70px;top:300px}
.prog{position:absolute;left:70px;right:70px;top:150px;display:flex;gap:12px}
.seg{flex:1;height:10px;border-radius:5px;background:rgba(255,255,255,.18);overflow:hidden}
.seg i{display:block;height:100%;width:0;background:var(--a)}
.num{font:800 40px 'JetBrains Mono';color:var(--a)}
.emoji{font-size:170px;margin-top:30px;display:inline-block}
.big{font-weight:900;font-size:128px;line-height:1.05;letter-spacing:-3px;margin-top:30px}
.psub{font:600 44px/1.35 'Inter';color:rgba(255,255,255,.85);margin-top:30px;max-width:900px}
#avatar{position:absolute;right:40px;bottom:250px;height:760px;filter:drop-shadow(0 25px 40px rgba(0,0,0,.6))}
.rig{height:auto!important;width:560px;right:60px!important;bottom:170px!important;filter:drop-shadow(0 25px 40px rgba(0,0,0,.6))}
#headbox{position:relative;width:560px;-webkit-mask-image:linear-gradient(180deg,#000 82%,transparent 100%)}
#headbox img{position:absolute;left:0;top:0;width:100%}#headbox img:first-child{position:relative}
#mDents,#mOuv,#eFerm,.expr{opacity:0}
.hand{position:absolute;width:250px;left:-210px;top:300px;opacity:0;transform-origin:70% 90%;filter:drop-shadow(0 12px 20px rgba(0,0,0,.5))}
.outro .wrap{text-align:center}
.cta{display:inline-block;background:var(--a);color:#0B0F1E;border-radius:22px;padding:22px 44px;font-weight:900;font-size:110px;letter-spacing:-2px}
.name{font:800 40px 'JetBrains Mono';color:rgba(255,255,255,.7);margin-top:30px}
</style></head><body>
<div class="glow"></div><div class="scan"></div>

<div class="layer" id="intro">
  <img id="neonbg" src="data:image/png;base64,${neon}">
  <div class="shade"></div>
  <div class="wrap" style="top:1020px"><div class="badge" id="ib">${data.intro.badge}</div>
    <div class="title" id="it">${data.intro.before}<br><span class="hl">${data.intro.hl}</span></div>
    <div class="sub" id="is">${data.intro.sub}</div></div>
</div>

<div class="layer" id="points">
  <div class="prog">${data.points.map(() => '<div class="seg"><i></i></div>').join('')}</div>
  <div class="wrap"><div class="num" id="pn"></div><div class="emoji" id="pe"></div>
    <div class="big" id="pb"></div><div class="psub" id="ps"></div></div>
</div>

<div class="layer outro" id="outro">
  <div class="wrap" style="top:330px"><div class="cta" id="oc">${data.outro.title}</div>
    <div class="sub" id="os">${data.outro.sub}</div><div class="name">${data.outro.name}</div></div>
</div>

<div id="shadow" style="position:absolute;width:300px;height:40px;border-radius:50%;background:rgba(0,0,0,.45);filter:blur(8px);opacity:0"></div>
${avatarHtml}
<script>
const LIPS=${JSON.stringify(lips)};
const D=${JSON.stringify(data)};
const ease=t=>1-Math.pow(1-Math.min(Math.max(t,0),1),3);
const back=t=>{t=Math.min(Math.max(t,0),1);const c=1.7;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)};
const $=id=>document.getElementById(id);
const show=(id,o)=>$(id).style.opacity=o;
const anim=(el,t,dy=60)=>{const e=ease(t);el.style.opacity=e;el.style.transform='translateY('+(1-e)*dy+'px)'};
const I=D.intro.duration, P=D.points.reduce((s,p)=>s+p.duration,0), O=D.outro.duration;
window.TOTAL=I+P+O;
const STARTS=[I];{let a=I;for(const p of D.points){STARTS.push(a);a+=p.duration}STARTS.push(a);}

// Animation de l'avatar : respiration, balancement, saut à chaque nouvelle scène.
function moveAvatar(t, starts, mode){
  const av=$('avatar'), sh=$('shadow');
  let last=0; for(const s of starts) if(t>=s) last=s;
  const u=t-last;                                   // temps depuis la dernière scène
  const jump = u<0.55 ? Math.sin(Math.PI*u/0.55)*(D.rig?45:120) : 0;          // saut
  const land = u>=0.55 && u<0.8 ? Math.sin(Math.PI*(u-0.55)/0.25) : 0; // écrasement à l'atterrissage
  const pre  = u<0.12 ? Math.sin(Math.PI*u/0.12) : 0;               // prise d'élan
  const breathe = Math.sin(t*3.1)*0.012;
  const sx = 1 + land*0.08 + pre*0.06 - breathe, sy = 1 - land*0.10 - pre*0.08 + breathe;
  const rot = Math.sin(t*1.7)*3 + (u<0.55 ? Math.sin(Math.PI*u/0.55)*-6 : 0);
  const sway = Math.sin(t*1.3)*12;
  const scale = mode==='outro'?1.12:1;
  av.style.transformOrigin='50% 100%';
  av.style.transform='translate('+sway+'px,'+(-jump)+'px) rotate('+rot+'deg) scale('+(sx*scale)+','+(sy*scale)+')';
  const r=av.getBoundingClientRect();
  sh.style.left=(av.offsetLeft+av.offsetWidth/2-150+sway)+'px'; sh.style.top=(av.offsetTop+av.offsetHeight-25)+'px';
  sh.style.opacity=D.rig?0:av.style.opacity*0.9; sh.style.transform='scale('+(1-jump/300)+')';
}

// Bouche synchronisée sur la voix, clignement des yeux, expressions et gestes des mains.
function face(t, hand, expr, exprT){
  if(!D.rig) return;
  const f=Math.floor((t-(D.voiceOffset||0))*30/2)*2, lv=(f>=0&&f<LIPS.length)?LIPS[f]:0;
  const showExpr = expr && exprT>=0 && exprT<0.7;
  document.querySelectorAll('.expr').forEach(e=>e.style.opacity=(showExpr&&e.dataset.e===expr)?1:0);
  $('mDents').style.opacity=(!showExpr&&lv===1)?1:0; $('mOuv').style.opacity=(!showExpr&&lv===2)?1:0;
  const bl=(t%2.9)<0.13; $('eFerm').style.opacity=(!showExpr&&bl)?1:0;
  document.querySelectorAll('.hand').forEach(h=>{
    if(h.dataset.h!==hand.name){h.style.opacity=0;return}
    const u=hand.u, s=back(u/0.4), w=Math.sin(t*6)*6;
    h.style.opacity=ease(u/0.15)*(hand.out?1-ease(hand.out):1);
    h.style.transform='scale('+s+') rotate('+((1-ease(u/0.4))*-35+w)+'deg)';
  });
}
window.setT=function(t){
  const av=$('avatar');
  ['intro','points','outro'].forEach(id=>show(id,0));
  if(t<I){
    show('intro',1); av.style.opacity=0; $('shadow').style.opacity=0;
    const nb=$('neonbg'); nb.style.transform='translateX(-50%) scale('+(1.08+0.06*t/I)+')';
    anim($('ib'),t/0.4); anim($('it'),(t-0.2)/0.5,80); anim($('is'),(t-0.9)/0.5);
    if(t>I-0.25) $('intro').style.opacity=(I-t)/0.25;
    return;
  }
  let u=t-I;
  if(u<P){
    show('points',1);
    let i=0; while(u>D.points[i].duration){u-=D.points[i].duration;i++}
    const p=D.points[i], d=p.duration;
    document.querySelectorAll('.seg i').forEach((s,k)=>s.style.width=(k<i?100:k==i?100*u/d:0)+'%');
    $('pn').textContent=(i+1)+' / '+D.points.length;
    $('pe').textContent=p.emoji; $('pb').textContent=p.big; $('ps').textContent=p.sub;
    anim($('pn'),u/0.3,20);
    const s=back(u/0.45); $('pe').style.transform='scale('+s+') rotate('+(1-ease(u/0.45))*-20+'deg)'; $('pe').style.opacity=ease(u/0.2);
    anim($('pb'),(u-0.15)/0.45,90); anim($('ps'),(u-0.6)/0.5,40);
    const out=Math.max(0,(u-(d-0.25))/0.25); $('points').querySelector('.wrap').style.opacity=1-out;
    av.style.opacity=ease((t-I)/0.3);
    moveAvatar(t,STARTS,'points');
    face(t,{name:p.hand,u:u-0.15,out:Math.max(0,(u-(d-0.3))/0.3)},p.expr,u-0.05);
    return;
  }
  u-=P; show('outro',1);
  const s=back(u/0.5); $('oc').style.transform='scale('+s+')'; $('oc').style.opacity=ease(u/0.25);
  anim($('os'),(u-0.5)/0.5);
  av.style.opacity=1; av.style.setProperty('right','50%','important'); av.style.marginRight='-'+(av.offsetWidth/2)+'px';
  moveAvatar(t,STARTS,'outro');
  const vEnd=(D.voiceOffset||0)+LIPS.length/30;
  face(t,{name:D.outro.hand,u:u-0.3},t>vEnd-0.1?'tete-clin-oeil':null,t>vEnd-0.1?0.1:-1);
};
</script></body></html>`;
}

(async () => {
  const cfg = process.argv[2];
  const data = JSON.parse(fs.readFileSync(cfg, 'utf8'));
  const outDir = path.join(ROOT, '..', 'videos');
  const frames = path.join(outDir, '.frames-' + data.id);
  fs.rmSync(frames, { recursive: true, force: true });
  fs.mkdirSync(frames, { recursive: true });
  const browser = await chromium.launch();
  const pg = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await pg.setContent(page(data), { waitUntil: 'load' });
  await pg.evaluate(() => document.fonts.ready);
  const total = await pg.evaluate(() => window.TOTAL);
  const n = Math.round(total * FPS);
  for (let f = 0; f < n; f++) {
    await pg.evaluate(t => window.setT(t), f / FPS);
    await pg.screenshot({ path: path.join(frames, String(f).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 90 });
    if (f % 150 === 0) console.log(`image ${f}/${n}`);
  }
  await browser.close();
  const out = path.join(outDir, data.id + '.mp4');
  const tmp = out.replace('.mp4', '.muet.mp4');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(frames, '%05d.jpg'),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-crf', '20', tmp]);
  const music = path.join(outDir, '.musique-' + data.id + '.wav');
  execFileSync('python3', ['-I', path.join(ROOT, 'musique-synthwave.py'), String(total + 1), music]);
  const inputs = ['-i', tmp, '-i', music];
  let filter;
  if (data.voice) {
    inputs.push('-i', path.join(ROOT, '..', data.voice));
    const d = Math.round((data.voiceOffset || 0) * 1000);
    // musique à -20 dB, baissée automatiquement quand la voix parle
    filter = `[2:a]adelay=${d}|${d},aformat=channel_layouts=stereo,loudnorm=I=-14:TP=-1.5,asplit=2[v][vk0];[vk0]apad[vk];` +
             `[1:a]volume=0.22[m];[m][vk]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=300[md];` +
             `[md][v]amix=inputs=2:duration=longest:normalize=0,apad[a]`;
  } else {
    filter = `[1:a]volume=0.5,apad[a]`;
  }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', filter,
    '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', String(total), '-movflags', '+faststart', out]);
  fs.rmSync(tmp); fs.rmSync(music);
  fs.rmSync(frames, { recursive: true, force: true });
  console.log('✓', out, total + ' s');
})();
