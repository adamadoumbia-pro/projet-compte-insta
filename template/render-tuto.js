// Format « Tuto écran » : la question se tape toute seule dans une fenêtre d'assistant IA,
// la réponse s'écrit étape par étape au rythme de la voix, l'avatar commente en facecam (bouche synchronisée)
// et des sous-titres mot par mot s'affichent en bas.
// Usage : node template/render-tuto.js template/videos/D-liberer-place.json [--apercu t1,t2 dossier]

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = __dirname, FPS = 30;
const P = f => path.join(ROOT, '..', f);
const RIG = n => 'data:image/png;base64,' + fs.readFileSync(path.join(ROOT, 'avatar', 'rig', n + '.png')).toString('base64');

function page(d) {
  const lips = JSON.parse(fs.readFileSync(P(d.lips), 'utf8'));
  const al = JSON.parse(fs.readFileSync(P(d.align), 'utf8'));
  return `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0;padding:0}
body{width:1080px;height:1920px;overflow:hidden;background:#0B0F1E;color:#fff;font-family:Inter;position:relative}
.glow{position:absolute;inset:0;background:radial-gradient(800px 700px at 70% 80%,${d.glow},transparent 70%),radial-gradient(600px 500px at 15% 15%,rgba(80,100,255,.25),transparent 70%)}
.scan{position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(255,255,255,.025) 0 2px,transparent 2px 6px)}
#title{position:absolute;left:70px;top:150px;width:640px;font:900 88px/1.03 Inter;letter-spacing:-3px}#title span{color:${d.accent}}
#chip{position:absolute;left:70px;top:350px;background:#2EE6D6;color:#0B0F1E;font:800 32px 'JetBrains Mono';padding:8px 20px;border-radius:10px}
#cam{position:absolute;right:60px;top:130px;width:270px;height:270px;border-radius:50%;padding:7px;background:conic-gradient(from 200deg,${d.accent},#FFD23F,${d.accent})}
.face{position:relative;width:256px;height:256px;border-radius:50%;overflow:hidden;background:#1b2245}
.face img{position:absolute;left:-12%;top:-4%;width:124%}.o{opacity:0}
#rec{position:absolute;right:60px;top:410px;font:800 26px 'JetBrains Mono';color:#fff;background:rgba(225,29,72,.9);padding:4px 14px;border-radius:8px}
#win{position:absolute;left:60px;right:60px;top:470px;height:800px;background:#141a33;border:3px solid rgba(255,255,255,.18);border-radius:36px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.5)}
.bar{position:relative;z-index:2;height:80px;background:#1b2245;display:flex;align-items:center;gap:14px;padding:0 30px;font:600 30px 'JetBrains Mono';color:rgba(255,255,255,.6)}.d{width:20px;height:20px;border-radius:50%}
.msg{margin:26px 30px;padding:24px 28px;border-radius:26px;font:500 42px/1.38 Inter}
#scroll{position:absolute;left:0;right:0;top:80px}
#me{background:#2b3366;margin-left:150px;min-height:80px}
#ia{background:#0f1430;border:2px solid rgba(255,255,255,.12);margin-right:60px;opacity:0}
#ia .st{display:flex;gap:16px;margin-top:14px;padding:6px 10px;border-radius:14px;transition:none}
#ia .st b{color:${d.accent};min-width:34px}#ia .st.on{background:rgba(255,62,165,.16)}
.cur{display:inline-block;width:16px;height:38px;background:${d.accent};vertical-align:middle;margin-left:4px}
#cap{position:absolute;left:50px;right:50px;top:1320px;text-align:center;font:900 92px/1.12 Inter;letter-spacing:-2px;text-transform:uppercase;-webkit-text-stroke:3px #0B0F1E;paint-order:stroke fill;text-shadow:0 8px 0 rgba(0,0,0,.55)}
#cap .w{display:inline-block;margin:0 10px;opacity:.55}#cap .w.done{opacity:1}#cap .w.now{opacity:1;color:#FFD23F;transform:scale(1.12) rotate(-2deg)}
#outro{position:absolute;left:90px;right:90px;top:720px;background:${d.accent};color:#0B0F1E;border-radius:30px;padding:40px;text-align:center;opacity:0;box-shadow:0 30px 80px rgba(0,0,0,.6)}
#outro .a{font:900 96px Inter;letter-spacing:-2px}#outro .b{font:700 42px Inter;margin-top:12px}
</style></head><body><div class="glow"></div><div class="scan"></div>
<div id="title">${d.title}</div><div id="chip">${d.chip}</div>
<div id="cam"><div class="face"><img src="${RIG('tete')}"><img class="o" id="mD" src="${RIG('bouche-dents')}"><img class="o" id="mO" src="${RIG('bouche-ouverte')}"><img class="o" id="eF" src="${RIG('yeux-fermes')}"><img class="o" id="wk" src="${RIG('tete-clin-oeil')}"></div></div>
<div id="rec">● ${d.camLabel}</div>
<div id="win"><div class="bar"><span class="d" style="background:#ff5f57"></span><span class="d" style="background:#febc2e"></span><span class="d" style="background:#28c840"></span>&nbsp;assistant IA</div>
<div id="scroll"><div class="msg" id="me"></div>
<div class="msg" id="ia"><div id="intro"></div>${d.steps.map((s, i) => `<div class="st" id="st${i}"><b>${i + 1}.</b><span></span></div>`).join('')}</div></div></div>
<div id="cap"></div>
<div id="outro"><div class="a">${d.outro.a}</div><div class="b">${d.outro.b}</div></div>
<script>
const D=${JSON.stringify(d)}, L=${JSON.stringify(lips)}, A=${JSON.stringify(al)}, OFF=D.voiceOffset||0, M=A.marks;
const ease=t=>1-Math.pow(1-Math.min(Math.max(t,0),1),3);
const back=t=>{t=Math.min(Math.max(t,0),1);const c=1.6;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)};
const $=id=>document.getElementById(id);
const type=(txt,t0,t,cps)=>{const n=Math.max(0,Math.floor((t-t0)*cps));return [txt.slice(0,n), n<txt.length && t>=t0];};
window.TOTAL=OFF+A.duration+1.6;
// groupes de mots pour les sous-titres (coupés à la ponctuation ou tous les 4 mots)
const G=[];{let g=[];A.words.forEach((w,i)=>{g.push(i);if(/[.,:;!?…]$/.test(w.w)||g.length>=4){G.push(g);g=[]}});if(g.length)G.push(g)}
window.setT=function(t){
  const v=t-OFF;
  // entrée du titre, de la facecam, de la fenêtre
  [['title',0],['chip',0.15],['cam',0.1],['win',0.3]].forEach(([id,d0])=>{const e=ease((t-d0)/0.5),el=$(id);el.style.opacity=e;el.style.transform=(id==='cam'?'scale('+back((t-d0)/0.5)+')':'translateY('+(1-e)*60+'px)')});
  // la question se tape toute seule
  const [q,typing]=type(D.question,M.ask,v,32); $('me').innerHTML=q+((typing||v<M.ask)&&Math.floor(t*3)%2?'<span class="cur"></span>':'');
  // la réponse arrive
  const ia=$('ia'), r0=M.ask+D.question.length/32+0.2; ia.style.opacity=ease((v-r0)/0.3);
  $('intro').textContent=type(D.answerIntro,r0,v,40)[0];
  D.steps.forEach((s,i)=>{const t0=M['s'+(i+1)], el=$('st'+i); const [txt]=type(s,t0,v,38);
    el.style.display=v>=t0?'flex':'none'; el.querySelector('span').innerHTML=txt+(v>=t0&&txt.length<s.length?'<span class="cur"></span>':'');
    const nx=M['s'+(i+2)]||M.outro; el.classList.toggle('on',v>=t0&&v<nx);});
  // défilement automatique quand la réponse dépasse la fenêtre
  const sc=$('scroll'), room=$('win').clientHeight-80-20, over=Math.max(0,sc.scrollHeight-room); sc.style.transform='translateY('+(-over)+'px)';
  // sous-titres mot par mot
  let gi=G.findIndex(g=>v<A.words[g[g.length-1]].e+0.15); if(gi<0)gi=G.length-1;
  const g=G[gi], cap=$('cap'); cap.style.opacity=(v>=A.words[g[0]].s-0.1&&v<A.duration+0.2)?1:0;
  cap.innerHTML=g.map(i=>{const w=A.words[i];const cls=v>=w.s&&v<w.e?'now':v>=w.e?'done':'';return '<span class="w '+cls+'">'+w.w.replace(/[.,:;!?…]+$/,'')+'</span>'}).join(' ');
  // fin : carte « abonne-toi »
  const o=$('outro'), u=v-M.outro; o.style.opacity=ease(u/0.25); o.style.transform='scale('+(u>0?back(u/0.45):0.6)+')';
  // facecam qui parle
  const f=Math.floor(v*30/2)*2, lv=(f>=0&&f<L.length)?L[f]:0, after=v>L.length/30;
  $('mD').style.opacity=(!after&&lv===1)?1:0; $('mO').style.opacity=(!after&&lv===2)?1:0;
  $('eF').style.opacity=(!after&&(t%2.9)<0.13)?1:0; $('wk').style.opacity=after?1:0;
  $('cam').style.rotate=(lv?Math.sin(t*18)*1.5:0)+'deg';
  $('rec').style.opacity=Math.floor(t*1.5)%2?1:0.4;
};
</script></body></html>`;
}

(async () => {
  const d = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const ap = process.argv.indexOf('--apercu');
  const browser = await chromium.launch();
  const pg = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await pg.setContent(page(d), { waitUntil: 'load' });
  await pg.evaluate(() => document.fonts.ready);
  const total = await pg.evaluate(() => window.TOTAL);
  const outDir = P('videos');
  if (ap > 0) {
    for (const t of process.argv[ap + 1].split(',').map(Number)) {
      await pg.evaluate(t => window.setT(t), t);
      await pg.screenshot({ path: path.join(process.argv[ap + 2], `apercu-${d.id}-${t}.png`) });
    }
    return browser.close();
  }
  const frames = path.join(outDir, '.frames-' + d.id);
  fs.rmSync(frames, { recursive: true, force: true }); fs.mkdirSync(frames, { recursive: true });
  for (let f = 0, n = Math.round(total * FPS); f < n; f++) {
    await pg.evaluate(t => window.setT(t), f / FPS);
    await pg.screenshot({ path: path.join(frames, String(f).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 90 });
  }
  await browser.close();
  const out = path.join(outDir, d.id + '.mp4'), tmp = out.replace('.mp4', '.muet.mp4'), music = path.join(outDir, '.musique-' + d.id + '.wav');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(frames, '%05d.jpg'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', tmp]);
  execFileSync('python3', ['-I', path.join(ROOT, 'musique-synthwave.py'), String(total + 1), music]);
  const ms = Math.round((d.voiceOffset || 0) * 1000);
  const filter = `[2:a]adelay=${ms}|${ms},aformat=channel_layouts=stereo,loudnorm=I=-14:TP=-1.5,asplit=2[v][vk0];[vk0]apad[vk];` +
    `[1:a]volume=0.22[m];[m][vk]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=300[md];[md][v]amix=inputs=2:duration=longest:normalize=0,apad[a]`;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmp, '-i', music, '-i', P(d.voice), '-filter_complex', filter,
    '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', String(total), '-movflags', '+faststart', out]);
  fs.rmSync(tmp); fs.rmSync(music); fs.rmSync(frames, { recursive: true, force: true });
  console.log('✓', out, total.toFixed(1) + ' s');
})();
