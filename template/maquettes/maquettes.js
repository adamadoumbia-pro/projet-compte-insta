// Aperçus des formats 7 (Flash info), 3 (Tuto écran), 2 (Sous-titres mot par mot)
const fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const R=n=>'data:image/png;base64,'+fs.readFileSync(path.join(__dirname,'..','avatar','rig',n+'.png')).toString('base64');
const NEON='data:image/png;base64,'+fs.readFileSync(path.join(__dirname,'..','..','assets','avatar-neon.png')).toString('base64');
const base=`*{box-sizing:border-box;margin:0;padding:0}body{width:1080px;height:1920px;overflow:hidden;background:#0B0F1E;color:#fff;font-family:Inter;position:relative}
.glow{position:absolute;inset:0;background:radial-gradient(800px 700px at 70% 75%,rgba(255,62,165,.35),transparent 70%),radial-gradient(600px 500px at 15% 20%,rgba(80,100,255,.25),transparent 70%)}
.scan{position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(255,255,255,.025) 0 2px,transparent 2px 6px)}
.bust{position:absolute;filter:drop-shadow(0 25px 40px rgba(0,0,0,.6))}.bust img{display:block;width:100%}
.mask{-webkit-mask-image:linear-gradient(180deg,#000 80%,transparent)}`;
const P={
flash:`<style>${base}
#bg{position:absolute;inset:0;background:url(${NEON}) center/cover;filter:blur(6px) brightness(.45);transform:scale(1.1)}
.top{position:absolute;left:0;right:0;top:150px;display:flex;justify-content:center;gap:18px}
.live{background:#E11D48;font:900 46px Inter;padding:14px 30px;border-radius:12px;letter-spacing:2px}
.flash{background:#FFD23F;color:#0B0F1E;font:900 46px Inter;padding:14px 30px;border-radius:12px}
.studio{position:absolute;left:60px;right:60px;top:330px;height:880px;border-radius:40px;background:linear-gradient(160deg,rgba(255,62,165,.25),rgba(80,100,255,.2));border:3px solid rgba(255,255,255,.15);overflow:hidden}
.studio .bust{left:50%;margin-left:-290px;bottom:-40px;width:580px}
.logo{position:absolute;right:30px;top:30px;font:800 30px 'JetBrains Mono';color:rgba(255,255,255,.8)}
.lower{position:absolute;left:60px;right:60px;top:1240px}
.tag{display:inline-block;background:#FF3EA5;color:#0B0F1E;font:900 36px 'JetBrains Mono';padding:8px 20px;border-radius:10px 10px 0 0}
.head{background:#fff;color:#0B0F1E;font:900 82px/1.05 Inter;padding:26px 30px;border-radius:0 18px 18px 18px;letter-spacing:-2px}
.sub{background:#0B0F1E;border:3px solid #fff;border-top:0;font:700 40px Inter;padding:18px 30px;border-radius:0 0 18px 18px;margin-top:-6px}
.ticker{position:absolute;left:0;right:0;bottom:250px;height:86px;background:#E11D48;display:flex;align-items:center;font:800 38px Inter;white-space:nowrap;overflow:hidden}
.ticker b{background:#0B0F1E;height:100%;display:flex;align-items:center;padding:0 26px;font:900 38px Inter}
</style><div id="bg"></div><div class="scan"></div>
<div class="top"><div class="live">● EN DIRECT</div><div class="flash">⚡ FLASH GTA 6</div></div>
<div class="studio"><div class="logo">ADAM.NEWS</div><div class="bust mask"><img src="${R('tete')}"></div></div>
<div class="lower"><div class="tag">J-1 · URGENT</div><div class="head">Le préchargement est ouvert</div><div class="sub">Prévois plus de 200 Go sur ta console</div></div>
<div class="ticker"><b>INFOS</b>&nbsp;&nbsp; GTA 6 sort demain • PS5 &amp; Xbox Series • 79,99 € en Standard • PC : plus tard • </div>`,
tuto:`<style>${base}
.t{position:absolute;left:70px;right:70px;top:150px;font:900 96px/1.02 Inter;letter-spacing:-3px}.t span{color:#FF3EA5}
.chip{position:absolute;left:70px;top:390px;background:#2EE6D6;color:#0B0F1E;font:800 34px 'JetBrains Mono';padding:8px 20px;border-radius:10px}
.win{position:absolute;left:60px;right:60px;top:480px;height:1000px;background:#141a33;border:3px solid rgba(255,255,255,.18);border-radius:36px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.5)}
.bar{height:84px;background:#1b2245;display:flex;align-items:center;gap:14px;padding:0 30px;font:600 30px 'JetBrains Mono';color:rgba(255,255,255,.6)}.d{width:20px;height:20px;border-radius:50%}
.msg{margin:30px;padding:26px 30px;border-radius:26px;font:500 36px/1.4 Inter}
.me{background:#2b3366;margin-left:160px}.ia{background:#0f1430;border:2px solid rgba(255,255,255,.12);margin-right:80px}
.ia li{margin:8px 0 8px 36px}.cur{display:inline-block;width:18px;height:40px;background:#FF3EA5;vertical-align:middle;margin-left:4px}
.cam{position:absolute;left:50px;bottom:230px;width:330px;height:330px;border-radius:50%;overflow:hidden;border:8px solid #FF3EA5;background:#1b2245}
.cam img{position:absolute;left:-12%;top:-4%;width:124%}
.cta{position:absolute;right:60px;bottom:300px;background:#FF3EA5;color:#0B0F1E;font:900 40px Inter;padding:18px 28px;border-radius:16px}
</style><div class="glow"></div><div class="scan"></div>
<div class="t">Libère <span>200 Go</span><br>en 2 minutes</div><div class="chip">▶ TUTO IA</div>
<div class="win"><div class="bar"><span class="d" style="background:#ff5f57"></span><span class="d" style="background:#febc2e"></span><span class="d" style="background:#28c840"></span>&nbsp;assistant IA</div>
<div class="msg me">Ma PS5 a 120 Go libres. Comment libérer 212 Go sans rien perdre ?</div>
<div class="msg ia">Voici 4 étapes rapides :<ol><li>Supprime les jeux finis (ils restent dans ta bibliothèque)</li><li>Vide captures et vidéos</li><li>Déplace les vieux jeux sur un disque externe</li><li>Lance le préchargement<span class="cur"></span></li></ol></div></div>
<div class="cam"><img src="${R('tete')}"></div><div class="cta">💬 Commente « GTA »</div>`,
st:`<style>${base}
.top{position:absolute;left:70px;right:70px;top:150px;display:flex;justify-content:space-between;align-items:center}
.chip{background:#FF3EA5;color:#0B0F1E;font:800 36px 'JetBrains Mono';padding:10px 22px;border-radius:12px}.who{font:800 34px Inter;color:rgba(255,255,255,.75)}
.bust{left:50%;margin-left:-380px;top:330px;width:760px}
.cap{position:absolute;left:60px;right:60px;top:1250px;text-align:center;font:900 110px/1.1 Inter;letter-spacing:-2px;text-transform:uppercase;-webkit-text-stroke:3px #0B0F1E;paint-order:stroke fill;text-shadow:0 10px 0 rgba(0,0,0,.55)}
.cap .now{color:#FFD23F;display:inline-block;transform:scale(1.12) rotate(-2deg)}.cap .k{color:#FF3EA5}
.cap .dim{opacity:.5}
</style><div class="glow"></div><div class="scan"></div>
<div class="top"><div class="chip">GTA 6 · J-1</div><div class="who">Adam | Astuces IA</div></div>
<div class="bust mask"><img src="${R('tete')}"><img src="${R('bouche-ouverte')}" style="position:absolute;left:0;top:0;width:100%"></div>
<div class="cap">Prévois plus de <span class="now">200 Go</span><br><span class="dim">sur ta console</span></div>`};
(async()=>{const out=process.argv[2];const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
for(const [k,h] of Object.entries(P)){await p.setContent('<!doctype html><html><head><meta charset=utf-8></head><body>'+h+'</body></html>');await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:path.join(out,k+'.png')});}
await b.close();})();
