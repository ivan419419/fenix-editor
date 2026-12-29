import { chromium } from 'playwright-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root=path.resolve('..');
const MIME={'.html':'text/html','.js':'text/javascript','.webmanifest':'application/manifest+json','.png':'image/png','.mp4':'video/mp4','.json':'application/json','.md':'text/plain','.py':'text/plain','.ipynb':'application/json','.desktop':'text/plain'};
const srv=http.createServer((req,res)=>{const url=decodeURIComponent(req.url.split('?')[0]);const f=path.join(root,url==='/'?'index.html':url);fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(d)}})});
await new Promise(r=>srv.listen(8804,r));
const exe=process.env.HOME+'/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell';
const browser=await chromium.launch({executablePath:exe,args:['--autoplay-policy=no-user-gesture-required']});
const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block',acceptDownloads:true});
const page=await ctx.newPage();const errors=[];let dialogs=[];
page.on('pageerror',e=>errors.push('pageerror: '+e.message));
page.on('console',m=>{if(m.type()==='error')errors.push('console: '+m.text())});
page.on('dialog',async d=>{dialogs.push(d.message());await d.accept()});
await page.goto('http://127.0.0.1:8804/',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__fenix);
await page.evaluate(()=>localStorage.clear());await page.reload();await page.waitForFunction(()=>window.__fenix);

// Liga no Meu padrão: detectar ao importar, padrão seguro = confirmar.
await page.check('#pfSilAuto');
await page.fill('#pfSilThreshold','-35');await page.fill('#pfSilMinDur','0.6');await page.fill('#pfSilMargin','0.1');
await page.click('#pfSave');
const pf=await page.evaluate(()=>window.__fenix.loadProfile());
console.log('PERFIL',JSON.stringify({auto:pf.silenceAutoDetect,apply:pf.silenceAutoApply,db:pf.silenceThresholdDb,min:pf.silenceMinDur,margin:pf.silenceMargin}));
if(!pf.silenceAutoDetect||pf.silenceAutoApply)throw new Error('perfil de silêncio não salvou no modo seguro');

// Importar dispara detecção no navegador; amostra: tom/silêncio/tom/silêncio/tom.
await page.click('[data-tpl="tiktok"]');await page.waitForTimeout(500);
const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.click('#importBelowPreview')]);
await chooser.setFiles(['amostra-silencio.mp4']);
await page.waitForFunction(()=>window.__lastAutoSilenceResult?.ok===true,{timeout:30000});
const auto=await page.evaluate(()=>({r:window.__lastAutoSilenceResult,pares:window.__lastDetectedSilences,
  clips:window.__fenix.proj.clips.map(c=>[c.start,c.end]),total:window.__fenix.total,
  pct:document.getElementById('silProgressPct').textContent,
  bar:document.getElementById('silProgressBar').value,
  info:document.getElementById('silInfo').textContent,
  autoChecked:document.getElementById('silAutoOnImport').checked,
  applyChecked:document.getElementById('silAutoApply').checked}));
console.log('AUTO_IMPORT',JSON.stringify(auto));console.log('DIALOGOS',dialogs.length,JSON.stringify(dialogs[0]?.slice(0,180)));
if(auto.r.detected!==2||auto.clips.length!==3||auto.pct!=='100%'||auto.bar!==100)throw new Error('detecção automática ao importar falhou');
if(!(auto.total>4.5&&auto.total<6.3))throw new Error('duração após remover silêncios fora do esperado: '+auto.total);
if(dialogs.length!==1||!dialogs[0].includes('Remover 2 trecho'))throw new Error('não pediu confirmação com resumo');
if(!auto.autoChecked||auto.applyChecked)throw new Error('opções do editor não sincronizaram com Meu padrão');

// Desfaz e usa o botão manual: detecta de novo sem json.
await page.click('#undoBtn');await page.waitForFunction(()=>window.__fenix.proj.clips.length===1);
dialogs=[];
await page.evaluate(()=>window.__fenix.setPanel('cortar'));
await page.evaluate(()=>document.getElementById('silenceCard').scrollIntoView({block:'center'}));
await page.screenshot({path:'../capturas/v18-silencio-automatico-celular.png'});
await page.click('#silAutoBtn');
await page.waitForFunction(()=>window.__lastSilenceResult?.ok===true&&window.__fenix.proj.clips.length===3,{timeout:30000});
const manual=await page.evaluate(()=>({r:window.__lastSilenceResult,total:window.__fenix.total,pct:document.getElementById('silProgressPct').textContent}));
console.log('MANUAL',JSON.stringify(manual),'DIALOGOS',dialogs.length);
if(manual.r.detected!==2||manual.pct!=='100%'||dialogs.length!==1)throw new Error('botão manual falhou');

// Exporta o resultado cortado.
await page.evaluate(()=>window.__fenix.setPanel('exportar'));
await page.click('#exportBtn');
await page.waitForFunction(()=>window.__lastExport&&window.__lastExport.size>1000,{timeout:90000});
const exp=await page.evaluate(()=>window.__lastExport);
console.log('EXPORT',JSON.stringify(exp));
if(Math.abs(exp.clipsDuration-manual.total)>0.3)throw new Error('export não bate com duração sem silêncios');
const [dl]=await Promise.all([page.waitForEvent('download'),page.click('#download')]);
await dl.saveAs('exportado-v18-silencio-automatico.'+exp.ext);
console.log('ERROS_JS',errors.length,errors.slice(0,5));
await browser.close();srv.close();
if(errors.length)process.exit(1);
console.log('TESTE_V18_OK');
