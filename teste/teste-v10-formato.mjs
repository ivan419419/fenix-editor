import { chromium } from 'playwright-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root=path.resolve('..');
const MIME={'.html':'text/html','.js':'text/javascript','.webmanifest':'application/manifest+json','.png':'image/png','.mp4':'video/mp4','.json':'application/json','.vtt':'text/vtt'};
const srv=http.createServer((req,res)=>{const url=decodeURIComponent(req.url.split('?')[0]);const f=path.join(root,url==='/'?'index.html':url);fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});res.end(d)}})});
await new Promise(r=>srv.listen(8801,r));
const exe=process.env.HOME+'/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell';
const browser=await chromium.launch({executablePath:exe,args:['--autoplay-policy=no-user-gesture-required']});
const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,acceptDownloads:true});
const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
page.on('dialog',d=>d.accept());
await page.goto('http://127.0.0.1:8801/');
await page.waitForFunction(()=>window.__fenix);
await page.evaluate(()=>localStorage.clear());await page.reload();await page.waitForFunction(()=>window.__fenix);

// fmtBytes: arquivo pequeno nunca vira 0,0 MB
const sizes=await page.evaluate(()=>[19700,43583,500,1048576,1572864,12345678].map(n=>window.__fenix.fmtBytes(n)));
console.log('FMT_BYTES',JSON.stringify(sizes));
if(sizes[0]!=='19,24 KB'||sizes.some(s=>s.includes('0,0 MB')))throw new Error('fmtBytes errado: '+sizes.join(', '));

// formato escolhido neste navegador + aviso ANTES de exportar
const fmt=await page.evaluate(()=>({pick:window.__fenix.pickExportFormat(),text:window.__fenix.exportFormatText(),
  bareMp4:MediaRecorder.isTypeSupported('video/mp4'),
  avc:MediaRecorder.isTypeSupported('video/mp4;codecs=avc1.640028,mp4a.40.2')}));
console.log('FORMATO',JSON.stringify(fmt));
if(!fmt.pick)throw new Error('nenhum formato escolhido');
if(fmt.pick.ext==='mp4'&&!/avc1/.test(fmt.pick.mime))throw new Error('MP4 sem H.264 confirmado: '+fmt.pick.mime);
if(fmt.pick.ext==='webm'&&fmt.avc)throw new Error('H.264/AAC disponível mas caiu para WebM');

// importar vídeo curto e exportar
await page.click('#newBtn');
const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.click('#npCreate')]);
await chooser.setFiles(['amostra1.mp4']);
await page.waitForFunction(()=>window.__fenix.proj?.clips.length===1,{timeout:20000});
await page.evaluate(()=>window.__fenix.setPanel('exportar'));
await page.waitForTimeout(400);
const hint=await page.evaluate(()=>document.getElementById('exportFormat').textContent);
console.log('HINT_ANTES',hint);
if(!hint.includes(fmt.pick.label)||!hint.includes('.'+fmt.pick.ext))throw new Error('aviso de formato antes de exportar não bate: '+hint);

await page.click('#exportBtn');
await page.waitForFunction(()=>window.__lastExport&&window.__lastExport.size>1000,{timeout:60000});
const exp=await page.evaluate(()=>({last:window.__lastExport,
  downloadText:document.getElementById('download').textContent,
  downloadName:document.getElementById('download').download,
  info:document.getElementById('exportInfo').textContent,
  status:document.getElementById('status').textContent}));
console.log('EXPORT',JSON.stringify(exp));
if(exp.last.ext!==fmt.pick.ext)throw new Error('extensão exportada difere do formato escolhido');
if(!exp.downloadName.endsWith('.'+exp.last.ext))throw new Error('nome do arquivo sem extensão coerente: '+exp.downloadName);
if(exp.downloadText.includes('0,0 MB')||exp.info.includes('0,0 MB'))throw new Error('tamanho 0,0 MB ainda aparece');
if(!exp.downloadText.includes(exp.last.sizeText)||!exp.info.includes(exp.last.format)||!exp.info.includes(exp.last.sizeText))
  throw new Error('formato/tamanho não exibidos depois de exportar');
const [dl]=await Promise.all([page.waitForEvent('download'),page.click('#download')]);
await dl.saveAs('exportado-v10.'+exp.last.ext);
console.log('ERROS_JS',JSON.stringify(errors));
if(errors.length)throw new Error('erros JS: '+errors.join(' | '));
await browser.close();srv.close();
console.log('TESTE V10 OK');
