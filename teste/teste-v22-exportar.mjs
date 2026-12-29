import { chromium } from 'playwright-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root=path.resolve('..');
const MIME={'.html':'text/html','.js':'text/javascript','.webmanifest':'application/manifest+json','.png':'image/png','.mp4':'video/mp4'};
const srv=http.createServer((req,res)=>{const url=decodeURIComponent(req.url.split('?')[0]);
 const f=path.join(root,url==='/'?'index.html':url);
 fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(d)}})});
await new Promise(r=>srv.listen(8822,r));
const exe=process.env.HOME+'/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell';
const browser=await chromium.launch({executablePath:exe,args:['--autoplay-policy=no-user-gesture-required']});
const errors=[];
const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
const page=await ctx.newPage();
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
await page.goto('http://127.0.0.1:8822/',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__fenix,{timeout:15000});
await page.evaluate(()=>{localStorage.clear();window.__fenix.newProject('Prova exportar','9:16','720')});
await page.setInputFiles('#fileInput','/tmp/fenix-test/main.mp4');
await page.waitForFunction(()=>window.__fenix.proj.clips.length===1,{timeout:20000});
// abertura + encerramento + CTA ligados, como na captura do Ivan
await page.evaluate(()=>{const p=window.__fenix.proj;
 p.intro={enabled:true,text:'Achados Anos Dourados',duration:1};
 p.outro={enabled:true,text:'Ali que está o ouro',duration:1};
 p.cta={enabled:true,text:'Segue para não perder o próximo',duration:2};});
// toque no Exportar da barra inferior
await page.tap('[data-panel-btn="exportar"]');
await page.waitForTimeout(1200);
const nav=await page.evaluate(()=>{const r=document.getElementById('exportCard').getBoundingClientRect();
 const b=document.getElementById('exportBtn').getBoundingClientRect();
 return{cardTop:Math.round(r.top),btnTop:Math.round(b.top),btnBottom:Math.round(b.bottom),
   btnDisabled:document.getElementById('exportBtn').disabled,scrollY:Math.round(scrollY)}});
console.log('NAV_EXPORTAR',JSON.stringify(nav));
await page.screenshot({path:'/tmp/fenix-test/exportar-celular.png'});
if(!(nav.btnTop>=0&&nav.btnBottom<=844))throw new Error('Botão Exportar vídeo fora da tela após toque na barra inferior');
if(nav.btnDisabled)throw new Error('Botão Exportar vídeo desabilitado');
// exportação real: progresso visível e conclusão (1+3+1=5s em tempo real)
await page.tap('#exportBtn');
await page.waitForTimeout(1500);
const prog=await page.evaluate(()=>({hidden:document.getElementById('exportProgress').classList.contains('hidden'),
 pct:document.getElementById('exportPct').textContent,stage:document.getElementById('exportStage').textContent,
 cancel:!document.getElementById('cancelBtn').classList.contains('hidden')}));
console.log('PROGRESSO',JSON.stringify(prog));
if(prog.hidden||!prog.cancel)throw new Error('Progresso/cancelar não visíveis durante exportação');
await page.waitForFunction(()=>window.__lastExport,{timeout:60000});
console.log('EXPORT',JSON.stringify(await page.evaluate(()=>window.__lastExport)));
console.log('ERROS',JSON.stringify(errors));
if(errors.length)throw new Error('Erros de console: '+errors.join(' | '));
await browser.close();srv.close();
console.log('OK v22 exportar');
