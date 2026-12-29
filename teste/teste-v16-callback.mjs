import { chromium } from 'playwright-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
// Uso: node teste-v16-callback.mjs [prod|local] [atraso]
const modo=process.argv[2]||'local';
const atraso=process.argv[3]==='atraso';
const semExtras=process.argv[3]==='sem-extras';
const root=path.resolve('..');
const MIME={'.html':'text/html','.js':'text/javascript','.webmanifest':'application/manifest+json','.png':'image/png','.md':'text/markdown','.ipynb':'application/json','.py':'text/plain','.desktop':'text/plain'};
let srv=null, base='https://fenix-editor-sable.vercel.app';
if(modo==='local'){
  srv=http.createServer((req,res)=>{const url=decodeURIComponent(req.url.split('?')[0]);const f=path.join(root,url==='/'?'index.html':url);fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(d)}})});
  await new Promise(r=>srv.listen(8802,r)); base='http://127.0.0.1:8802';
}
const exe=process.env.HOME+'/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell';
const browser=await chromium.launch({executablePath:exe,args:['--autoplay-policy=no-user-gesture-required']});
let proxyOpt=undefined;
if(modo==='prod'&&process.env.https_proxy){const u=new URL(process.env.https_proxy);
  proxyOpt={server:u.protocol+'//'+u.host,username:decodeURIComponent(u.username),password:decodeURIComponent(u.password)}}
const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block',proxy:proxyOpt});
const page=await ctx.newPage();const errors=[];
page.on('pageerror',e=>errors.push('pageerror: '+e.message));
page.on('console',m=>{if(m.type()==='error'&&!(semExtras&&m.text().includes('ERR_FAILED')))errors.push('console: '+m.text())});
if(atraso){
  // simula rede lenta / navegador de teste: app.js demora 4s; usuário escolhe da galeria antes
  await page.route('**/app.js*',async route=>{await new Promise(r=>setTimeout(r,4000));route.continue()});
}
if(semExtras){
  // extras.js falha/não carrega: importar da galeria não pode depender dele
  await page.route('**/extras.js*',route=>route.abort());
}
await page.goto(base+'/',{waitUntil:'domcontentloaded'});
if(atraso){
  // editor ainda carregando: força a tela do editor visível como estaria num rascunho reaberto
  // e seleciona arquivo no input da galeria ANTES de app.js executar
  await page.evaluate(()=>{document.querySelectorAll('.hidden').forEach(e=>e.classList.remove('hidden'))});
  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.click('#importBelowPreview')]);
  await chooser.setFiles(['foto-amostra.jpg']);
  console.log('selecionado antes de app.js carregar; aguardando scripts…');
  await page.waitForFunction(()=>window.__fenix&&window.__fenix.proj&&window.__fenix.proj.clips.length>=1,{timeout:20000});
  const fila=await page.evaluate(()=>({queue:(window.__fenixImportQueue||[]).length,ready:!!window.__fenixImportReady,clips:window.__fenix.proj.clips.map(c=>c.name),feedback:document.getElementById('importFeedback')?.textContent}));
  console.log('APOS_ATRASO',JSON.stringify(fila));
  if(!fila.ready||fila.queue!==0||!fila.clips.includes('foto-amostra.jpg')){console.log('FILA_FALHOU');process.exit(1)}
}
if(!atraso){await page.click('[data-tpl="tiktok"]');await page.waitForTimeout(700)}
const contar=()=>page.evaluate(()=>window.__fenix?window.__fenix.proj.clips.length:document.querySelectorAll('#timeline .blk.vid').length);
async function importar(sel,arquivo,esperado){
  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.click(sel)]);
  await chooser.setFiles([arquivo]);
  await page.waitForFunction(n=>(window.__fenix?window.__fenix.proj.clips.length:document.querySelectorAll('#timeline .blk.vid').length)>=n,esperado,{timeout:15000});
  console.log('OK',sel,arquivo,'clipes=',await contar());
}
const antes=await contar();
await importar('#importBelowPreview','foto-amostra.jpg',antes+1);   // galeria: foto
await importar('#importGalleryAll','amostra1.mp4',antes+2);        // galeria todos: vídeo
console.log('FEEDBACK',await page.evaluate(()=>document.getElementById('importFeedback').textContent));
console.log('ERROS_JS',errors.length,errors.slice(0,5));
await browser.close();if(srv)srv.close();
if(errors.length)process.exit(1);
console.log('TESTE_V16_OK',modo,atraso?'com-atraso':'normal');
