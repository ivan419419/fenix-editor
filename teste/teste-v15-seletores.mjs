import { chromium } from 'playwright-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root=path.resolve('..');
const MIME={'.html':'text/html','.js':'text/javascript','.webmanifest':'application/manifest+json','.png':'image/png','.md':'text/markdown','.ipynb':'application/json','.py':'text/plain','.desktop':'text/plain'};
const srv=http.createServer((req,res)=>{const url=decodeURIComponent(req.url.split('?')[0]);const f=path.join(root,url==='/'?'index.html':url);fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});res.end(d)}})});
await new Promise(r=>srv.listen(8801,r));
const exe=process.env.HOME+'/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell';
const browser=await chromium.launch({executablePath:exe,args:['--autoplay-policy=no-user-gesture-required']});
const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
await page.goto('http://127.0.0.1:8801/');
// modelo: não abre seletor programático, aponta botão laranja
await page.click('[data-tpl="tiktok"]');await page.waitForTimeout(700);
const estrutura=await page.evaluate(()=>{const g=id=>document.getElementById(id);return{
  principal:g('importBelowPreview').tagName+':'+g('importBelowPreview').htmlFor,
  galeria:g('importGalleryAll').tagName+':'+g('importGalleryAll').htmlFor,
  camera:g('importCamera').tagName+':'+g('importCamera').htmlFor,
  cameraCapture:g('fileInputCamera').getAttribute('capture'),
  principalCapture:g('fileInput').getAttribute('capture'),
  stage:g('stageAction').tagName+':'+g('stageAction').htmlFor,
  reconnect:g('reconnectBtn').tagName+':'+g('reconnectBtn').htmlFor,
  onchange:['fileInput','fileInputAll','fileInputVisible','fileInputCamera'].map(id=>!!g(id).getAttribute('onchange')),
  feedback:g('importFeedback').textContent}});
console.log('ESTRUTURA',JSON.stringify(estrutura));
async function importar(sel,arquivo,esperado){
  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.click(sel)]);
  await chooser.setFiles([arquivo]);
  await page.waitForFunction(n=>window.__fenix.proj.clips.length===n,esperado,{timeout:15000});
  console.log('OK',sel,arquivo,await page.evaluate(()=>window.__fenix.proj.clips.map(c=>c.name).join(',')));
}
await importar('#stageAction','foto-amostra.jpg',1);          // label na prévia
await importar('#importBelowPreview','amostra1.mp4',2);      // galeria principal
await importar('#importGalleryAll','amostra2.mp4',3);        // todos os arquivos
await page.click('#importVisibleToggle');await page.waitForTimeout(400);
await importar('#importVisibleLabel','foto-amostra.png',4);    // seletor visível
await importar('#importCamera','amostra1.mp4',5);            // câmera (chooser simulado)
await page.screenshot({path:'../capturas/v15-seletores-celular.png'});
console.log('ERROS_JS',errors.length,errors.slice(0,5));
await browser.close();srv.close();
const ok=estrutura.principal==='LABEL:fileInput'&&estrutura.galeria==='LABEL:fileInputAll'
 &&estrutura.camera==='LABEL:fileInputCamera'&&estrutura.cameraCapture==='environment'
 &&estrutura.principalCapture===null&&estrutura.stage==='LABEL:fileInput'
 &&estrutura.reconnect==='LABEL:reconnectInput'&&estrutura.onchange.every(Boolean)
 &&estrutura.feedback.includes('botão laranja')&&!errors.length;
if(!ok)process.exit(1);
console.log('TESTE_V15_OK');
