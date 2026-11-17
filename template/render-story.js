// Format « story » numéroté de 1 à 5 : un écran par info, transition en cube,
// barres de progression et bulle de profil qui parle (bouche synchronisée), poses complètes de l'avatar.
// Usage : node template/render-story.js template/videos/C-standard-ultimate.json [--apercu t1,t2,...]

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = __dirname;
const FPS = 30;
const b64 = f => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
const RIG = n => b64(path.join(ROOT, 'avatar', 'rig', n + '.png'));
const SPR = n => b64(path.join(ROOT, 'avatar', 'sprites', n + '.png'));

function page(d) {
  const lips = d.lips && fs.existsSync(path.join(ROOT, '..', d.lips)) ? JSON.parse(fs.readFileSync(path.join(ROOT, '..', d.lips), 'utf8')) : [];
  const slides = [{ kind: 'intro', ...d.intro }, ...d.points.map((p, i) => ({ kind: 'point', n: i + 1, ...p })), { kind: 'outro', ...d.outro }];
  const poses = [...new Set(slides.map(s => s.pose).filter(Boolean))];
  const neon = b64(path.join(ROOT, '..', 'assets', 'avatar-neon.png'));
  return `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0;padding:0}
:root{--a:${d.accent};--bg:#0B0F1E}
body{width:1080px;height:1920px;overflow:hidden;background:#000;font-family:'Inter';color:#fff;perspective:2200px}
.slide{position:absolute;inset:0;backface-visibility:hidden;transform-origin:50% 50%;overflow:hidden;background:var(--bg)}
.glow{position:absolute;inset:0}
.scan{position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(255,255,255,.025) 0 2px,transparent 2px 6px)}
.num{position:absolute;right:40px;top:300px;font-weight:900;font-size:720px;line-height:1;color:transparent;-webkit-text-stroke:6px var(--a);opacity:.35}
.chip{display:inline-block;background:var(--a);color:#0B0F1E;font:800 38px 'JetBrains Mono';padding:10px 26px;border-radius:14px}
.wrap{position:absolute;left:70px;right:70px;top:420px}
.title{font-weight:900;font-size:112px;line-height:1.02;letter-spacing:-4px;margin-top:34px;text-shadow:0 8px 30px rgba(0,0,0,.45)}
.title .hl{color:var(--a)}
.sub{font:600 48px/1.3 'Inter';color:rgba(255,255,255,.88);margin-top:30px;max-width:880px}
.pose{position:absolute;bottom:170px;height:820px;filter:drop-shadow(0 30px 40px rgba(0,0,0,.6));transform-origin:50% 100%}
.floor{position:absolute;bottom:150px;width:360px;height:46px;border-radius:50%;background:rgba(0,0,0,.5);filter:blur(10px)}
#neon{position:absolute;left:50%;top:0;height:1920px;transform:translateX(-50%) scale(1.1)}
.shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(11,15,30,.2),rgba(11,15,30,.15) 40%,rgba(11,15,30,.85) 62%,rgba(11,15,30,.95))}
/* interface story */
#ui{position:absolute;left:0;right:0;top:0;height:360px;background:linear-gradient(180deg,rgba(0,0,0,.55),transparent);z-index:10}
.bars{position:absolute;left:30px;right:30px;top:40px;display:flex;gap:10px}
.bar{flex:1;height:8px;border-radius:4px;background:rgba(255,255,255,.35);overflow:hidden}.bar i{display:block;height:100%;width:0;background:#fff}
.who{position:absolute;left:30px;top:80px;display:flex;align-items:center;gap:22px}
.bubble{width:150px;height:150px;border-radius:50%;padding:6px;background:conic-gradient(from 200deg,var(--a),#FFD23F,var(--a))}
.face{position:relative;width:138px;height:138px;border-radius:50%;overflow:hidden;background:#1b2245}
.face img{position:absolute;left:-14%;top:-6%;width:128%}
.face .o{opacity:0}
.name{font:800 40px 'Inter'}.name small{display:block;font:600 30px 'Inter';color:rgba(255,255,255,.7);margin-top:4px}
</style></head><body>
${slides.map((s, i) => `<div class="slide" id="s${i}">
  ${s.kind === 'intro' ? `<img id="neon" src="${neon}"><div class="shade"></div>` : `<div class="glow" style="background:radial-gradient(760px 700px at ${i % 2 ? '25%' : '75%'} 78%,${d.glow},transparent 70%),radial-gradient(600px 520px at ${i % 2 ? '85%' : '10%'} 22%,rgba(80,100,255,.22),transparent 70%)"></div>`}
  <div class="scan"></div>
  ${s.kind === 'point' ? `<div class="num">${s.n}</div>` : ''}
  <div class="wrap" style="${s.kind === 'intro' ? 'top:1040px' : s.kind === 'outro' ? 'top:440px;text-align:center' : ''}">
    <div class="chip">${s.kind === 'point' ? s.n + ' / ' + d.points.length : s.chip || ''}</div>
    <div class="title">${s.title}</div>${s.sub ? `<div class="sub" style="${s.kind === 'outro' ? 'margin:30px auto 0' : ''}">${s.sub}</div>` : ''}
  </div>
  ${s.pose ? `<div class="floor" style="${s.side === 'left' ? 'left:90px' : s.side === 'center' ? 'left:360px' : 'right:90px'}"></div>
  <img class="pose" src="${SPR(s.pose)}" style="${s.side === 'left' ? 'left:60px' : s.side === 'center' ? 'left:50%;margin-left:-180px' : 'right:60px'}">` : ''}
</div>`).join('')}
<div id="ui"><div class="bars">${slides.map(() => '<div class="bar"><i></i></div>').join('')}</div>
  <div class="who"><div class="bubble"><div class="face"><img src="${RIG('tete')}"><img class="o" id="mD" src="${RIG('bouche-dents')}"><img class="o" id="mO" src="${RIG('bouche-ouverte')}"><img class="o" id="eF" src="${RIG('yeux-fermes')}"><img class="o" id="wk" src="${RIG('tete-clin-oeil')}"></div></div>
  <div class="name">${d.name}<small>${d.tag}</small></div></div></div>
<script>
const S=${JSON.stringify(slides.map(s => ({ d: s.duration, kind: s.kind })))}, LIPS=${JSON.stringify(lips)}, OFF=${d.voiceOffset || 0};
const ease=t=>1-Math.pow(1-Math.min(Math.max(t,0),1),3);
const back=t=>{t=Math.min(Math.max(t,0),1);const c=1.6;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)};
const $=id=>document.getElementById(id);
const ST=[];{let a=0;for(const s of S){ST.push(a);a+=s.d}window.TOTAL=a}
const TR=0.38; // durée de la transition cube
window.setT=function(t){
  let i=0; while(i<S.length-1 && t>=ST[i+1]) i++;
  const u=t-ST[i];
  document.querySelectorAll('.slide').forEach((el,k)=>{el.style.display='none'});
  const cur=$('s'+i); cur.style.display='block';
  // transition cube à l'entrée de chaque slide (sauf la première)
  if(i>0 && u<TR){
    const p=ease(u/TR), prev=$('s'+(i-1)); prev.style.display='block';
    prev.style.transform='translateX('+(-540*p)+'px) rotateY('+(-90*p)+'deg) translateX('+(-540*p)+'px)';
    prev.style.transformOrigin='100% 50%';
    cur.style.transformOrigin='0% 50%';
    cur.style.transform='translateX('+(1080*(1-p))+'px) rotateY('+(90*(1-p))+'deg)';
  } else { cur.style.transform='none'; }
  // contenu animé
  const w=cur.querySelector('.wrap'), kids=w.children;
  [...kids].forEach((k,j)=>{const e=ease((u-0.15-j*0.12)/0.45);k.style.opacity=e;k.style.transform='translateY('+(1-e)*70+'px)'});
  const num=cur.querySelector('.num'); if(num){const e=ease((u-0.05)/0.6);num.style.transform='translateX('+(1-e)*200+'px) scale('+(0.9+0.1*e)+')';num.style.opacity=0.5*e}
  const pose=cur.querySelector('.pose');
  if(pose){
    const pop=back((u-0.2)/0.5), idle=Math.sin(t*2.4)*0.012;
    const land=u>0.45&&u<0.7?Math.sin(Math.PI*(u-0.45)/0.25):0;
    pose.style.opacity=ease((u-0.2)/0.15);
    pose.style.transform='translateY('+(1-pop)*260+'px) rotate('+Math.sin(t*1.6)*2+'deg) scale('+(1+land*0.06-idle)+','+(1-land*0.07+idle)+')';
    const fl=cur.querySelector('.floor'); fl.style.opacity=ease((u-0.4)/0.2);
  }
  if(S[i].kind==='intro'){const n=$('neon');n.style.transform='translateX(-50%) scale('+(1.1+0.05*u/S[i].d)+')'}
  // barres de progression
  document.querySelectorAll('.bar i').forEach((b,k)=>b.style.width=(k<i?100:k===i?100*u/S[i].d:0)+'%');
  // bulle qui parle : bouche synchronisée sur la voix + clignement + clin d'œil final
  const f=Math.floor((t-OFF)*30/2)*2, lv=(f>=0&&f<LIPS.length)?LIPS[f]:0;
  const after=LIPS.length && t>OFF+LIPS.length/30;
  $('mD').style.opacity=(!after&&lv===1)?1:0; $('mO').style.opacity=(!after&&lv===2)?1:0;
  $('eF').style.opacity=(!after&&(t%2.9)<0.13)?1:0; $('wk').style.opacity=after?1:0;
  const talk=lv?Math.sin(t*20)*1.5:0; document.querySelector('.bubble').style.transform='rotate('+talk+'deg) scale('+(1+(lv?0.03:0))+')';
};
</script></body></html>`;
}

(async () => {
  const cfg = process.argv[2];
  const d = JSON.parse(fs.readFileSync(cfg, 'utf8'));
  const prevArg = process.argv.indexOf('--apercu');
  const browser = await chromium.launch();
  const pg = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await pg.setContent(page(d), { waitUntil: 'load' });
  await pg.evaluate(() => document.fonts.ready);
  const total = await pg.evaluate(() => window.TOTAL);
  const outDir = path.join(ROOT, '..', 'videos');
  if (prevArg > 0) {
    for (const t of process.argv[prevArg + 1].split(',').map(Number)) {
      await pg.evaluate(t => window.setT(t), t);
      await pg.screenshot({ path: path.join(process.argv[prevArg + 2] || outDir, `apercu-${d.id}-${t}.png`) });
    }
    await browser.close(); return;
  }
  const frames = path.join(outDir, '.frames-' + d.id);
  fs.rmSync(frames, { recursive: true, force: true }); fs.mkdirSync(frames, { recursive: true });
  const n = Math.round(total * FPS);
  for (let f = 0; f < n; f++) {
    await pg.evaluate(t => window.setT(t), f / FPS);
    await pg.screenshot({ path: path.join(frames, String(f).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 90 });
  }
  await browser.close();
  const out = path.join(outDir, d.id + '.mp4'), tmp = out.replace('.mp4', '.muet.mp4');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(frames, '%05d.jpg'),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', tmp]);
  const music = path.join(outDir, '.musique-' + d.id + '.wav');
  execFileSync('python3', ['-I', path.join(ROOT, 'musique-synthwave.py'), String(total + 1), music]);
  const inputs = ['-i', tmp, '-i', music]; let filter = '[1:a]volume=0.5,apad[a]';
  if (d.voice) {
    inputs.push('-i', path.join(ROOT, '..', d.voice));
    const ms = Math.round((d.voiceOffset || 0) * 1000);
    filter = `[2:a]adelay=${ms}|${ms},aformat=channel_layouts=stereo,loudnorm=I=-14:TP=-1.5,asplit=2[v][vk0];[vk0]apad[vk];` +
             `[1:a]volume=0.22[m];[m][vk]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=300[md];` +
             `[md][v]amix=inputs=2:duration=longest:normalize=0,apad[a]`;
  }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', filter, '-map', '0:v', '-map', '[a]',
    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', String(total), '-movflags', '+faststart', out]);
  fs.rmSync(tmp); fs.rmSync(music); fs.rmSync(frames, { recursive: true, force: true });
  console.log('✓', out, total.toFixed(1) + ' s');
})();
