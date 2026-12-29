import { chromium } from 'playwright-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root=path.resolve('..');
const MIME={'.html':'text/html','.js':'text/javascript','.webmanifest':'application/manifest+json','.png':'image/png','.mp4':'video/mp4','.md':'text/markdown','.ipynb':'application/json','.py':'text/plain','.desktop':'text/plain'};
// Servidor que finge que icon-512.png NÃO existe (404), como no repo sem PNGs
const srv=http.createServer((req,res)=>{const url=decodeURIComponent(req.url.split('?')[0]);
 if(url.endsWith('/icon-512.png')){res.writeHead(404);res.end('not found');return;}
 const f=path.join(root,url==='/'?'index.html':url);
 fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(d)}})});
await new Promise(r=>srv.listen(8820,r));
const exe=process.env.HOME+'/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell';
const browser=await chromium.launch({executablePath:exe,args:['--autoplay-policy=no-user-gesture-required']});
const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
const page=await ctx.newPage();const errors=[];
page.on('pageerror',e=>errors.push(e.message));
await page.goto('http://127.0.0.1:8820/',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__fenix,{timeout:15000});
// espera SW ativo mesmo com icon-512 404
const sw=await page.evaluate(async()=>{
 const reg=await navigator.serviceWorker.ready;
 await new Promise(r=>setTimeout(r,1500));
 const keys=await caches.keys();
 let entries=[];
 for(const k of keys){const c=await caches.open(k);entries.push({cache:k,urls:(await c.keys()).map(x=>new URL(x.url).pathname+new URL(x.url).search)});}
 return {active:!!reg.active,scope:reg.scope,entries};
});
console.log('SW',JSON.stringify(sw));
const appCache=sw.entries.find(e=>e.cache.includes('v20'));
const hasIndex=appCache?.urls.some(u=>u.endsWith('/index.html'));
const hasApp=appCache?.urls.some(u=>u.includes('/app.js'));
const hasIcon192=appCache?.urls.some(u=>u.endsWith('/icon-192.png'));
const missing512=!appCache?.urls.some(u=>u.endsWith('/icon-512.png'));
console.log('CACHE',{hasIndex,hasApp,hasIcon192,missing512,total:appCache?.urls.length});
// offline: corta rede e recarrega
await ctx.setOffline(true);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__fenix,{timeout:15000});
const offlineTitle=await page.evaluate(()=>document.title);
console.log('OFFLINE_OK',offlineTitle);
await ctx.setOffline(false);
console.log('ERROS_JS',errors.length,errors.slice(0,5));
await browser.close();srv.close();
if(!sw.active||!hasIndex||!hasApp||!hasIcon192||!missing512||errors.length)process.exit(1);
console.log('TESTE_V20_OK');
