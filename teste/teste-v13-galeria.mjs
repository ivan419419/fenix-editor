import { chromium } from 'playwright-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root=path.resolve('..');
const MIME={'.html':'text/html','.js':'text/javascript','.webmanifest':'application/manifest+json','.png':'image/png','.md':'text/markdown','.ipynb':'application/json','.py':'text/plain','.desktop':'text/plain'};
const srv=http.createServer((req,res)=>{const url=decodeURIComponent(req.url.split('?')[0]);const f=path.join(root,url==='/'?'index.html':url);fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});res.end(d)}})});
await new Promise(r=>srv.listen(8798,r));
const exe=process.env.HOME+'/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell';
const browser=await chromium.launch({executablePath:exe,args:['--autoplay-policy=no-user-gesture-required']});
const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
await page.goto('http://127.0.0.1:8798/');
await page.click('#presetGrid [data-preset="achados"]');await page.waitForTimeout(600);
const attrs=await page.evaluate(()=>({a1:document.getElementById('fileInput').accept,a2:document.getElementById('fileInputAll').accept,
 cap1:document.getElementById('fileInput').hasAttribute('capture'),cap2:document.getElementById('fileInputAll').hasAttribute('capture'),
 btn2:document.getElementById('importGalleryAll').textContent.trim(),
 btn2vis:(()=>{const r=document.getElementById('importGalleryAll').getBoundingClientRect();return r.bottom>0&&r.top<innerHeight})()}));
console.log('ATTRS',JSON.stringify(attrs));
// caminho 1: mp4 + jpg normais
let [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.click('#importBelowPreview')]);
await chooser.setFiles(['amostra1.mp4','foto-amostra.jpg']);
await page.waitForFunction(()=>window.__fenix.proj.clips.length===2,{timeout:15000});
console.log('CAMINHO1',await page.evaluate(()=>document.getElementById('importFeedback').textContent));
// caminho 2: tipo vazio (como alguns Android entregam da galeria)
const mp4=fs.readFileSync('amostra2.mp4'), jpg=fs.readFileSync('foto-amostra.jpg');
[chooser]=await Promise.all([page.waitForEvent('filechooser'),page.click('#importGalleryAll')]);
await chooser.setFiles([{name:'video-da-galeria.mp4',mimeType:'',buffer:mp4},{name:'foto-da-galeria.jpg',mimeType:'',buffer:jpg}]);
await page.waitForFunction(()=>window.__fenix.proj.clips.length===4,{timeout:15000});
await page.waitForTimeout(600);
const after=await page.evaluate(()=>({clips:window.__fenix.proj.clips.map(c=>c.name+':'+c.kind),feedback:document.getElementById('importFeedback').textContent,overflow:document.documentElement.scrollWidth-innerWidth}));
console.log('CAMINHO2',JSON.stringify(after));
// codec que falha: status detalhado continua visível
[chooser]=await Promise.all([page.waitForEvent('filechooser'),page.click('#importGalleryAll')]);
await chooser.setFiles([{name:'video-celular.mkv',mimeType:'video/x-matroska',buffer:Buffer.from('nao-e-video-de-verdade')}]);
await page.waitForFunction(()=>document.getElementById('importFeedback').textContent.includes('MKV'),{timeout:20000});
console.log('CODEC_FALHA',await page.evaluate(()=>document.getElementById('importFeedback').textContent));
// seletor visível alternativo
await page.click('#importVisibleToggle');await page.waitForTimeout(400);
const visInput=await page.evaluate(()=>{const e=document.getElementById('fileInputVisible'),r=e.getBoundingClientRect(),st=getComputedStyle(e);return{accept:e.accept,opacity:st.opacity,w:Math.round(r.width),h:Math.round(r.height),boxHidden:document.getElementById('visiblePicker').classList.contains('hidden')}});
console.log('SELETOR_VISIVEL',JSON.stringify(visInput));
[chooser]=await Promise.all([page.waitForEvent('filechooser'),page.click('#fileInputVisible')]);
await chooser.setFiles(['amostra1.mp4']);
await page.waitForFunction(()=>window.__fenix.proj.clips.length===5,{timeout:15000});
console.log('VISIVEL_OK',await page.evaluate(()=>document.getElementById('importFeedback').textContent));
await page.screenshot({path:'../capturas/v13-galeria-celular.png'});
console.log('ERROS_JS',errors.length,errors.slice(0,5));
await browser.close();srv.close();
if(attrs.a1!=='video/*,image/*'||attrs.a2!=='*/*'||attrs.cap1||attrs.cap2||after.clips.length!==4||visInput.accept!=='*/*'||visInput.boxHidden||errors.length)process.exit(1);
