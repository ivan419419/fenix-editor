import { chromium } from 'playwright-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root=path.resolve('..');
const MIME={'.html':'text/html','.js':'text/javascript','.webmanifest':'application/manifest+json','.png':'image/png','.md':'text/markdown','.ipynb':'application/json','.py':'text/plain','.desktop':'text/plain'};
const srv=http.createServer((req,res)=>{const url=decodeURIComponent(req.url.split('?')[0]);const f=path.join(root,url==='/'?'index.html':url);fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(d)}})});
await new Promise(r=>srv.listen(8803,r));
const exe=process.env.HOME+'/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell';
const browser=await chromium.launch({executablePath:exe,args:['--autoplay-policy=no-user-gesture-required']});
const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});
const page=await ctx.newPage();const errors=[];
page.on('pageerror',e=>errors.push('pageerror: '+e.message));
page.on('console',m=>{if(m.type()==='error')errors.push('console: '+m.text())});
await page.goto('http://127.0.0.1:8803/',{waitUntil:'domcontentloaded'});
await page.click('[data-tpl="tiktok"]');await page.waitForTimeout(700);
const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.click('#importBelowPreview')]);
await chooser.setFiles(['amostra-silencio.mp4']); // 8,5s: dá tempo de pegar o meio
await page.waitForFunction(()=>window.__fenix&&window.__fenix.proj.clips.length>=1,{timeout:15000});
console.log('importado, clipes=',await page.evaluate(()=>window.__fenix.proj.clips.length));

const ler=()=>page.evaluate(()=>({pct:document.getElementById('exportPct').textContent,
  bar:document.getElementById('exportBar').style.width,
  stage:document.getElementById('exportStage').textContent,
  times:document.getElementById('exportTimes').textContent,
  visivel:!document.getElementById('exportProgress').classList.contains('hidden'),
  fonte:getComputedStyle(document.getElementById('exportPct')).fontSize}));

// --- exportação completa, amostrando a % ---
await page.evaluate(()=>{document.querySelector('[data-panel-btn="exportar"]').click()});
await page.waitForTimeout(400);
await page.click('#exportBtn');
const amostras=[];let fotoMeio=false;
for(let i=0;i<60;i++){
  await page.waitForTimeout(500);
  const a=await ler();amostras.push(a.pct);
  const n=parseInt(a.pct);
  if(!fotoMeio&&n>=25&&n<=75){fotoMeio=true;
    await page.evaluate(()=>document.getElementById('exportProgress').scrollIntoView({block:'center'}));
    await page.waitForTimeout(300);
    await page.screenshot({path:'../capturas/v17-progresso-meio-celular.png'});
    console.log('MEIO',JSON.stringify(await ler()));}
  if(a.pct==='100%')break;
}
const fim=await ler();
await page.evaluate(()=>document.getElementById('exportProgress').scrollIntoView({block:'center'}));
await page.waitForTimeout(300);
await page.screenshot({path:'../capturas/v17-progresso-fim-celular.png'});
console.log('AMOSTRAS_PCT',amostras.join(' '));
console.log('FIM',JSON.stringify(fim));
const nums=amostras.map(x=>parseInt(x));
const crescente=nums.every((v,i)=>i===0||v>=nums[i-1]);
if(!fotoMeio||fim.pct!=='100%'||fim.bar!=='100%'||!crescente||!fim.stage.includes('concluída')){console.log('PROGRESSO_FALHOU');process.exit(1)}

// --- cancelar no meio mantém botão e mostra % do cancelamento ---
await page.click('#exportBtn');
await page.waitForFunction(()=>parseInt(document.getElementById('exportPct').textContent)>=15,{timeout:20000});
const antesCancelar=await ler();
await page.click('#cancelBtn');
await page.waitForFunction(()=>document.getElementById('exportStage').textContent.includes('cancelada'),{timeout:10000});
const cancelado=await ler();
console.log('ANTES_CANCELAR',JSON.stringify(antesCancelar));
console.log('CANCELADO',JSON.stringify(cancelado));
if(!cancelado.stage.includes('cancelada em')){console.log('CANCELAR_FALHOU');process.exit(1)}

console.log('ERROS_JS',errors.length,errors.slice(0,5));
await browser.close();srv.close();
if(errors.length)process.exit(1);
console.log('TESTE_V17_OK');
