import { chromium } from 'playwright-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root=path.resolve('..');
const MIME={'.html':'text/html','.js':'text/javascript','.webmanifest':'application/manifest+json','.png':'image/png','.md':'text/markdown','.ipynb':'application/json','.py':'text/plain','.desktop':'text/plain'};
const srv=http.createServer((req,res)=>{const url=decodeURIComponent(req.url.split('?')[0]);const f=path.join(root,url==='/'?'index.html':url);fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});res.end(d)}})});
await new Promise(r=>srv.listen(8799,r));
const exe=process.env.HOME+'/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell';
const browser=await chromium.launch({executablePath:exe,args:['--autoplay-policy=no-user-gesture-required']});
const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
await page.goto('http://127.0.0.1:8799/');
await page.click('#presetGrid [data-preset="achados"]');await page.waitForTimeout(600);
const estrutura=await page.evaluate(()=>({
  principal:document.getElementById('importBelowPreview').tagName+':'+document.getElementById('importBelowPreview').htmlFor,
  dourado:document.getElementById('importGalleryAll').tagName+':'+document.getElementById('importGalleryAll').htmlFor,
  onchange:document.getElementById('fileInput').getAttribute('onchange'),
  accept:document.getElementById('fileInput').accept,multiple:document.getElementById('fileInput').multiple
}));
console.log('ESTRUTURA',JSON.stringify(estrutura));
// 1) label nativo -> foto da galeria (evidência do Ivan: 1 imagem)
let [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.click('#importBelowPreview')]);
await chooser.setFiles(['foto-amostra.jpg']);
await page.waitForFunction(()=>window.__fenix.proj.clips.length===1,{timeout:15000});
console.log('FOTO_OK',await page.evaluate(()=>document.getElementById('importFeedback').textContent));
// 2) label nativo -> vídeo
[chooser]=await Promise.all([page.waitForEvent('filechooser'),page.click('#importBelowPreview')]);
await chooser.setFiles(['amostra1.mp4']);
await page.waitForFunction(()=>window.__fenix.proj.clips.length===2,{timeout:15000});
console.log('VIDEO_OK',await page.evaluate(()=>document.getElementById('importFeedback').textContent));
// 3) cancelamento: volta sem arquivo, status não fica preso em "abrindo"
[chooser]=await Promise.all([page.waitForEvent('filechooser'),page.click('#importBelowPreview')]);
await chooser.setFiles([]);
await page.waitForFunction(()=>document.getElementById('importFeedback').textContent.includes('sem entregar arquivo')||document.getElementById('importFeedback').textContent.includes('Nenhum arquivo'),{timeout:8000});
const cancel=await page.evaluate(()=>({feedback:document.getElementById('importFeedback').textContent,seletorDiretoVisivel:!document.getElementById('visiblePicker').classList.contains('hidden'),clips:window.__fenix.proj.clips.length}));
console.log('CANCELAMENTO',JSON.stringify(cancel));
// 4) mesmo arquivo de novo (reset só depois de processar)
[chooser]=await Promise.all([page.waitForEvent('filechooser'),page.click('#importGalleryAll')]);
await chooser.setFiles(['amostra1.mp4']);
await page.waitForFunction(()=>window.__fenix.proj.clips.length===3,{timeout:15000});
console.log('REIMPORTAR_OK',await page.evaluate(()=>window.__fenix.proj.clips.map(c=>c.name).join(',')));
await page.screenshot({path:'../capturas/v14-galeria-change-celular.png'});
console.log('ERROS_JS',errors.length,errors.slice(0,5));
await browser.close();srv.close();
if(estrutura.principal!=='LABEL:fileInput'||estrutura.dourado!=='LABEL:fileInputAll'||!estrutura.onchange||cancel.clips!==2||errors.length)process.exit(1);
