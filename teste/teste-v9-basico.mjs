import { chromium } from 'playwright-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root=path.resolve('..');
const MIME={'.html':'text/html','.js':'text/javascript','.webmanifest':'application/manifest+json','.png':'image/png','.mp4':'video/mp4','.json':'application/json','.vtt':'text/vtt'};
const srv=http.createServer((req,res)=>{const url=decodeURIComponent(req.url.split('?')[0]);const f=path.join(root,url==='/'?'index.html':url);fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});res.end(d)}})});
await new Promise(r=>srv.listen(8799,r));
const exe=process.env.HOME+'/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell';
const browser=await chromium.launch({executablePath:exe,args:['--autoplay-policy=no-user-gesture-required','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});
const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,acceptDownloads:true,permissions:['microphone']});
const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
page.on('dialog',d=>d.accept());
await page.goto('http://127.0.0.1:8799/');
await page.waitForFunction(()=>window.__fenix);
await page.evaluate(()=>localStorage.clear());await page.reload();await page.waitForFunction(()=>window.__fenix);

// novo projeto + importar foto e vídeo juntos
await page.click('#newBtn');
const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.click('#npCreate')]);
await chooser.setFiles(['foto-amostra.png','amostra1.mp4']);
await page.waitForFunction(()=>window.__fenix.proj?.clips.length===2,{timeout:20000});
await page.waitForTimeout(800);
let st=await page.evaluate(()=>({clips:window.__fenix.proj.clips.map(c=>({name:c.name,kind:c.kind,dur:c.end-c.start})),total:window.__fenix.total,
  feedback:document.getElementById('importFeedback').textContent}));
console.log('IMPORT',JSON.stringify(st));
if(st.clips[0].kind!=='foto'||st.clips[1].kind!=='video')throw new Error('foto+vídeo não misturaram');

// duração da foto ajustável (clipe foto selecionado? selecionar bloco 1)
await page.locator('.blk.vid').first().click();
await page.waitForTimeout(300);
await page.evaluate(()=>{const i=document.querySelector('[data-k="fotoDur"]');if(!i)throw new Error('sem campo fotoDur');i.value='2';i.dispatchEvent(new Event('input',{bubbles:true}))});
await page.waitForTimeout(300);
st=await page.evaluate(()=>({fotoDur:window.__fenix.proj.clips[0].end,total:window.__fenix.total}));
console.log('FOTO_DUR',JSON.stringify(st));
if(Math.abs(st.fotoDur-2)>0.01)throw new Error('duração foto não ajustou');

// girar, inverter, zoom, ajustes no clipe de vídeo
await page.locator('.blk.vid').nth(1).click();
await page.waitForTimeout(400);
await page.click('[data-t="rot"]');await page.waitForTimeout(200);
await page.click('[data-t="flipH"]');await page.waitForTimeout(200);
await page.evaluate(()=>{const set=(k,v)=>{const i=document.querySelector(`[data-k="${k}"]`);i.value=v;i.dispatchEvent(new Event('change',{bubbles:true}));i.dispatchEvent(new Event('input',{bubbles:true}))};
 set('zoom','1.5');set('brightness','130');set('contrast','110');set('saturation','80');set('temperature','40')});
await page.waitForTimeout(400);
st=await page.evaluate(()=>{const c=window.__fenix.proj.clips[1];return{rotate:c.rotate,flipH:c.flipH,zoom:c.zoom,adjust:c.adjust,css:window.__fenix.clipFilterCss(c)}});
console.log('FX',JSON.stringify(st));
if(st.rotate!==90||!st.flipH||st.zoom!==1.5||st.adjust.brightness!==130||!st.css.includes('brightness(1.3)'))throw new Error('giro/ajustes falharam');

// desfazer/refazer
await page.click('#undoBtn');await page.waitForTimeout(300);
let temp=await page.evaluate(()=>window.__fenix.proj.clips[1].adjust.temperature);
await page.click('#redoBtn');await page.waitForTimeout(300);
let temp2=await page.evaluate(()=>window.__fenix.proj.clips[1].adjust.temperature);
console.log('UNDO_REDO',temp,temp2);
if(temp===40||temp2!==40)throw new Error('undo/redo falhou');

// forma de onda: canvas na timeline ou nas ferramentas
await page.waitForTimeout(1500);
const wave=await page.evaluate(()=>{const cvs=[...document.querySelectorAll('canvas[data-wave]')];
 return cvs.map(cv=>({key:cv.dataset.wave,display:cv.style.display,w:cv.width}))});
console.log('WAVE',JSON.stringify(wave));

// VTT importar/exportar
await page.evaluate(()=>window.__fenix.setPanel('legenda'));
await page.setInputFiles('#srtInput','legendas-amostra.vtt');
await page.waitForFunction(()=>window.__fenix.proj.captions.length===2,{timeout:5000});
const caps=await page.evaluate(()=>window.__fenix.proj.captions);
console.log('VTT_IN',JSON.stringify(caps));
if(caps[0].text!=='Legenda VTT um')throw new Error('VTT import falhou');
const [dlVtt]=await Promise.all([page.waitForEvent('download'),page.click('#vttExport')]);
await dlVtt.saveAs('legendas-exportadas.vtt');
const vttOut=fs.readFileSync('legendas-exportadas.vtt','utf8');
console.log('VTT_OUT',JSON.stringify(vttOut));
if(!vttOut.startsWith('WEBVTT')||!vttOut.includes('00:00:00.500 --> 00:00:02.000'))throw new Error('VTT export falhou');

// narração mock: getUserMedia falso do Chromium
await page.evaluate(()=>window.__fenix.setPanel('audio'));
await page.click('#recBtn');
await page.waitForTimeout(1600);
await page.click('#recStopBtn');
await page.waitForFunction(()=>document.getElementById('narrationInfo').textContent.includes('Narração gravada'),{timeout:8000});
const narr=await page.evaluate(()=>({music:window.__fenix.proj.music.name,info:document.getElementById('narrationInfo').textContent}));
console.log('NARRACAO',JSON.stringify(narr));
if(!narr.music.startsWith('narracao-ivan'))throw new Error('narração não entrou na faixa');

await page.screenshot({path:'../capturas/v9-basico-celular.png',fullPage:true});

// exportar foto+vídeo
await page.evaluate(()=>window.__fenix.setPanel('exportar'));
await page.click('#exportBtn');
await page.waitForFunction(()=>window.__lastExport&&window.__lastExport.size>10000,{timeout:60000});
const exp=await page.evaluate(()=>window.__lastExport);
console.log('EXPORT',JSON.stringify(exp));
const [dl]=await Promise.all([page.waitForEvent('download'),page.click('#download')]);
await dl.saveAs('exportado-v9.'+exp.ext);
console.log('ERROS_JS',JSON.stringify(errors));
if(errors.length)throw new Error('erros JS: '+errors.join(' | '));
await browser.close();srv.close();
console.log('TESTE V9 OK');
