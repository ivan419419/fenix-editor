import { chromium } from 'playwright-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root=path.resolve('..');
const MIME={'.html':'text/html','.js':'text/javascript','.webmanifest':'application/manifest+json','.png':'image/png','.md':'text/markdown','.ipynb':'application/json','.mp4':'video/mp4','.jpg':'image/jpeg'};
const srv=http.createServer((req,res)=>{const url=decodeURIComponent(req.url.split('?')[0]);
 const f=path.join(root,url==='/'?'index.html':url);
 fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(d)}})});
await new Promise(r=>srv.listen(8826,r));
const exe=process.env.HOME+'/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell';
const browser=await chromium.launch({executablePath:exe,args:['--autoplay-policy=no-user-gesture-required','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});
const assert=(c,m)=>{if(!c)throw new Error(m);console.log('OK',m)};

// ---------- celular ----------
let ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
let page=await ctx.newPage();let errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
await page.goto('http://127.0.0.1:8826/',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__fenix&&window.__fenixVisual,{timeout:15000});
await page.evaluate(()=>localStorage.clear());
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__fenix&&window.__fenixVisual,{timeout:15000});
let home=await page.evaluate(()=>({criar:!!document.getElementById('homeShortBtn'),
  modelos:document.body.textContent.includes('Modelos'),
  recentes:document.body.textContent.includes('Projetos recentes'),
  config:!!document.getElementById('homeConfig'),
  overflow:document.documentElement.scrollWidth>innerWidth+1}));
assert(home.criar&&home.modelos&&home.recentes&&home.config&&!home.overflow,'inicio Criar/Modelos/Recentes/Configuracoes sem overflow');
// Criar meu Short
await page.tap('#homeShortBtn');await page.waitForTimeout(300);
await page.tap('#autoBuildBtn');
await page.waitForFunction(()=>window.__fenix.proj&&window.__fenix.proj.clips.length>=6,{timeout:10000});
assert(true,'Criar meu Short monta cenas');
// novo projeto + importar pela galeria (fileInput do rotulo da previa)
await page.evaluate(()=>window.__fenix.newProject('Prova v25','9:16','720'));
await page.waitForTimeout(300);
let stageBtn=await page.evaluate(()=>{const e=document.getElementById('stageAction');
  return {vis:!e.classList.contains('hidden'),forAttr:e.getAttribute('for')}});
assert(stageBtn.vis&&stageBtn.forAttr==='fileInput','botao importar visivel na previa');
await page.setInputFiles('#fileInput',['amostra-visual.mp4','amostra-foto.jpg']);
await page.waitForFunction(()=>window.__fenix.proj.clips.length>=2,{timeout:20000});
await page.waitForTimeout(800);
let tl=await page.evaluate(()=>({thumbs:document.querySelectorAll('.blkThumb').length,
  handles:document.querySelectorAll('.blk .handle').length,
  sheetOpen:document.body.classList.contains('sheetOpen')}));
assert(tl.thumbs>=1,'timeline com miniatura');
assert(!tl.sheetOpen,'gaveta fechada ao abrir editor');
// cada ferramenta abre gaveta
for(const p of ['midia','audio','texto','legendas','efeitos','filtros','ajustar','mais']){
  await page.tap(`[data-panel-btn="${p}"]`);await page.waitForTimeout(350);
  const st=await page.evaluate(()=>({open:document.body.classList.contains('sheetOpen'),
    cards:document.querySelectorAll('#sheetBox [data-panel]').length,
    title:document.getElementById('sheetTitle').textContent}));
  assert(st.open&&st.cards>=1,'gaveta '+p+' ('+st.title+', '+st.cards+' cartao)');
}
await page.tap('#sheetClose');await page.waitForTimeout(300);
assert(await page.evaluate(()=>!document.body.classList.contains('sheetOpen')),'gaveta fecha');
// regua pausada: tocar, pausar, clicar na regua move cursor
await page.evaluate(()=>window.scrollTo(0,0));
await page.tap('#playBtn');await page.waitForTimeout(1200);
await page.tap('#pauseBtn');await page.waitForTimeout(300);
const before=await page.evaluate(()=>window.__fenix.playhead);
await page.evaluate(()=>document.getElementById('timelineCard').scrollIntoView());
await page.waitForTimeout(400);
const box=await page.locator('#tlRuler').boundingBox();
await page.touchscreen.tap(box.x+box.width*0.25,box.y+box.height/2);
await page.waitForTimeout(900);
const after=await page.evaluate(()=>window.__fenix.playhead);
console.log('regua pausada',before,'->',after);
assert(Math.abs(after-before)>0.5,'regua responde com reproducao pausada');
await page.tap('#stopBtn').catch(()=>{});
// Kaggle Testar conexao com retorno visivel (mock)
await page.tap('[data-panel-btn="legendas"]');await page.waitForTimeout(400);
await page.evaluate(()=>{const d=document.getElementById('kaggleDetails');if(d)d.open=true;
  document.getElementById('kaggleUserInput').value='ivan-prova';
  document.getElementById('kaggleTokenInput').value='token-de-prova';
  const orig=window.fetch;
  window.fetch=(u,o)=>String(u).includes('kaggle.com/api')
    ?Promise.resolve({ok:true,status:200}):orig(u,o);});
await page.tap('#kaggleSaveBtn');await page.waitForTimeout(300);
await page.tap('#kaggleTestBtn');await page.waitForTimeout(800);
const kag=await page.evaluate(()=>document.getElementById('kaggleTestStatus').textContent);
assert(kag.length>3,'Testar conexao Kaggle com retorno: '+kag);
// exportar curto ate 100%
await page.evaluate(()=>{const p=window.__fenix.proj;p.clips=p.clips.slice(0,1);
  p.clips[0].end=Math.min(p.clips[0].end,2);window.__fenix.seekGlobal(0)});
await page.evaluate(()=>{document.getElementById('stopBtn').click()});
await page.waitForTimeout(2500);
await page.tap('#sheetClose').catch(()=>{});
await page.tap('[data-panel-btn="mais"]');await page.waitForTimeout(400);
await page.evaluate(()=>document.getElementById('exportBtn').scrollIntoView());
await page.tap('#exportBtn');
await page.waitForFunction(()=>window.__lastExport&&window.__lastExport.size>0,{timeout:60000});
const exp=await page.evaluate(()=>({pct:document.getElementById('exportPct').textContent,
  name:window.__lastExport.name,format:window.__lastExport.format}));
console.log('export',JSON.stringify(exp));
assert(exp.pct==='100%','exportacao ate 100%');
assert(errors.length===0,'zero erros JS celular: '+errors.join(' | '));
await ctx.close();

// ---------- desktop Estudio ----------
ctx=await browser.newContext({viewport:{width:1280,height:800}});
page=await ctx.newPage();errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
await page.goto('http://127.0.0.1:8826/',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__fenix&&window.__fenixVisual,{timeout:15000});
await page.evaluate(()=>{localStorage.clear();localStorage.setItem('fenixEditorMode','estudio')});
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__fenix&&window.__fenixVisual,{timeout:15000});
await page.evaluate(()=>window.__fenix.newProject('Estudio','9:16','720'));
await page.setInputFiles('#fileInput',['amostra-visual.mp4']);
await page.waitForFunction(()=>window.__fenix.proj.clips.length>=1,{timeout:20000});
await page.waitForTimeout(1500);
let studio=await page.evaluate(()=>{
  const lib=document.getElementById('libraryCard')?.getBoundingClientRect();
  const prev=document.querySelector('.previewCard').getBoundingClientRect();
  const insp=document.getElementById('clipCard').getBoundingClientRect();
  const tl=document.getElementById('timelineCard').getBoundingClientRect();
  return {mode:window.__fenixVisual.mode,libItems:document.querySelectorAll('.libItem').length,
    libLeft:lib&&lib.left<prev.left,inspRight:insp.left>prev.left,
    tlBelow:tl.top>prev.top,overflow:document.documentElement.scrollWidth>innerWidth+1}});
console.log('estudio',JSON.stringify(studio));
assert(studio.mode==='estudio'&&studio.libLeft&&studio.inspRight&&studio.tlBelow&&!studio.overflow,
  'Estudio: biblioteca esquerda, previa centro, inspetor direita, timeline embaixo');
assert(studio.libItems>=1,'biblioteca com midia e miniatura');
await page.evaluate(()=>window.scrollTo(0,0));await page.waitForTimeout(300);
await page.screenshot({path:'../capturas/visual-v25/depois-estudio-desktop.png'});
assert(errors.length===0,'zero erros JS desktop: '+errors.join(' | '));
await ctx.close();
await browser.close();srv.close();
console.log('V25 TODOS OS TESTES PASSARAM');
