import { chromium } from 'playwright-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root = path.resolve('..');
const MIME = {'.html':'text/html','.js':'text/javascript','.webmanifest':'application/manifest+json','.png':'image/png','.md':'text/markdown','.ipynb':'application/json','.py':'text/plain','.desktop':'text/plain'};
const srv = http.createServer((req,res)=>{
  const url = decodeURIComponent(req.url.split('?')[0]);
  const f = path.join(root, url==='/'?'index.html':url);
  fs.readFile(f,(e,d)=>{ if(e){res.writeHead(404);res.end()} else {res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});res.end(d)} });
});
await new Promise(r=>srv.listen(8796,r));
const exe = process.env.HOME+'/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell';
const browser = await chromium.launch({executablePath:exe,args:['--autoplay-policy=no-user-gesture-required','--use-fake-ui-for-media-stream']});
const ctx = await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true,hasTouch:true,isMobile:true});
const page = await ctx.newPage();
const errors=[]; page.on('pageerror',e=>errors.push(e.message)); page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
await page.goto('http://127.0.0.1:8796/');

// manifest + ícones
const manifest = await page.evaluate(async()=>{
  const link=document.querySelector('link[rel="manifest"]');
  const m=await (await fetch(link.href)).json();
  const icons=[];
  for(const i of m.icons){ const r=await fetch(i.src); icons.push([i.sizes,r.status]); }
  return {name:m.name,display:m.display,start:m.start_url,icons};
});
console.log('MANIFEST',JSON.stringify(manifest));

// service worker ativo + cache do app
await page.waitForFunction(async()=>{
  const reg=await navigator.serviceWorker.getRegistration();
  return reg && reg.active;
},{timeout:10000}).catch(()=>{});
const sw = await page.evaluate(async()=>{
  const reg=await navigator.serviceWorker.getRegistration();
  const keys=await caches.keys();
  let cached=[];
  if(keys.length){ const c=await caches.open(keys[0]); cached=(await c.keys()).map(r=>new URL(r.url).pathname); }
  return {active:!!(reg&&reg.active),keys,cached};
});
console.log('SW',JSON.stringify(sw));

// offline: recarrega sem rede, app abre do cache
await ctx.setOffline(true);
await page.reload({waitUntil:'domcontentloaded'}).catch(e=>console.log('OFFLINE_RELOAD_ERRO',e.message));
await page.waitForTimeout(800);
console.log('OFFLINE_TITULO',await page.title(),'PRESETS_VISIVEIS',await page.locator('#presetGrid [data-preset]').count());
await ctx.setOffline(false);
await page.reload({waitUntil:'domcontentloaded'}); await page.waitForTimeout(600);

// preset Desenhora cria projeto pronto
await page.click('#presetGrid [data-preset="desenhora"]');
await page.waitForTimeout(400);
console.log('PRESET_DESENHORA',await page.evaluate(()=>{const p=window.__fenix.proj;return[p.name,p.ratio,p.quality,p.text.value,p.text.pos,p.captionStyle.pos,p.clipDefaults.filter,p.clipDefaults.transition]}));
await page.setInputFiles('#fileInput',['amostra1.mp4']);
await page.waitForFunction(()=>window.__fenix.proj.clips.length===1);
await page.waitForTimeout(500);
console.log('CLIPE_HERDA_PRESET',await page.evaluate(()=>{const c=window.__fenix.proj.clips[0];return[c.filter,c.transition]}));

// biblioteca: salvar texto + modelo, voltar e reutilizar
await page.click('#saveTextFav'); await page.click('#saveModelFav');
console.log('BIBLIOTECA',await page.evaluate(()=>window.__fenix.loadLibrary().map(x=>x.kind+':'+x.name)));
await page.click('#backBtn'); await page.waitForTimeout(400);
console.log('BIBLIOTECA_HOME',await page.locator('#libList .proj').count());
await page.fill('#libText','Se inscreva para continuar aprendendo');
await page.click('#libAddText'); await page.waitForTimeout(300);
console.log('BIBLIOTECA_APOS_TEXTO',await page.locator('#libList .proj').count());

// preset Jogo 16:9 no editor existente muda formato/filtro
await page.click('#presetGrid [data-preset="jogo169"]'); await page.waitForTimeout(400);
console.log('PRESET_JOGO169',await page.evaluate(()=>{const p=window.__fenix.proj;return[p.ratio,p.quality,p.text.value,p.clipDefaults.filter]}),
  await page.locator('#projMeta').textContent());
await page.setInputFiles('#fileInput',['amostra1.mp4']);
await page.waitForFunction(()=>window.__fenix.proj.clips.length===1);
await page.waitForTimeout(500);
await page.screenshot({path:'../capturas/v6-presets-celular.png'});

// exporta com preset aplicado
await page.evaluate(()=>{const c=window.__fenix.proj.clips[0];c.end=Math.min(c.end,c.start+2)});
await page.click('[data-panel-btn="exportar"]'); await page.waitForTimeout(300);
const dlPromise = page.waitForEvent('download',{timeout:30000}).catch(()=>null);
await page.click('#exportBtn');
await page.waitForFunction(()=>window.__lastExport,{timeout:30000});
console.log('EXPORT',await page.evaluate(()=>window.__lastExport));
const dl = await dlPromise;
if(dl) await dl.saveAs('exportado-v6-preset.mp4');
console.log('ERROS_JS',errors.length,errors.slice(0,5));
await browser.close(); srv.close();
