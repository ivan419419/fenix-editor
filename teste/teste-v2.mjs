import { chromium } from 'playwright-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root=path.resolve('..');
const srv=http.createServer((req,res)=>{const f=path.join(root,req.url==='/'?'index.html':req.url);fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':'text/html'});res.end(d)}})});
await new Promise(r=>srv.listen(8792,r));
const exe=process.env.HOME+'/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell';
const browser=await chromium.launch({executablePath:exe,args:['--autoplay-policy=no-user-gesture-required','--use-fake-ui-for-media-stream']});
const page=await browser.newPage({viewport:{width:390,height:844},acceptDownloads:true});
const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
page.on('dialog',d=>d.accept('2'));
await page.goto('http://127.0.0.1:8792/');
await page.screenshot({path:'../capturas/v2-inicio-celular.png'});

// Projeto 9:16
await page.click('#newBtn');
await page.fill('#npName','Teste V2 vertical');
await page.selectOption('#npRatio','9:16');
await page.selectOption('#npQuality','720');
await page.click('#npCreate');
await page.setInputFiles('#fileInput',['amostra1.mp4','amostra2.mp4']);
await page.waitForFunction(()=>window.__fenix.proj.clips.length===2);
await page.waitForTimeout(500);
// selecionar clipe 1, dividir no meio -> 3 clipes
await page.locator('.blk.vid').nth(0).click();
await page.click('button[data-a=split]');
await page.waitForFunction(()=>window.__fenix.proj.clips.length===3);
// velocidade 2x, filtro fênix, transição flash no clipe selecionado (2ª metade)
await page.selectOption('select[data-k=speed]','2');
await page.click('button[data-f=fenix]');
await page.selectOption('select[data-k=transition]','flash');
// texto com tempo + música
await page.fill('#txt','Fênix Editor V2');
await page.fill('#txtStart','0.5');await page.fill('#txtEnd','3');
await page.setInputFiles('#musicInput',['musica.mp3']);
await page.waitForTimeout(400);
const st1=await page.evaluate(()=>({clips:window.__fenix.proj.clips.length,total:window.__fenix.total,
  speed:window.__fenix.proj.clips[1].speed,filter:window.__fenix.proj.clips[1].filter,
  trans:window.__fenix.proj.clips[1].transition,music:window.__fenix.proj.music.name,
  draft:!!localStorage.getItem('fenixEditorProjects')}));
console.log('ESTADO9x16',JSON.stringify(st1));
await page.screenshot({path:'../capturas/v2-editor-celular.png',fullPage:true});
await page.evaluate(()=>{window.__lastExport=null});
await page.click('#exportBtn');
await page.waitForFunction(()=>window.__lastExport,{timeout:60000});
const info1=await page.evaluate(()=>window.__lastExport);console.log('EXPORT9x16',JSON.stringify(info1));
const [dl1]=await Promise.all([page.waitForEvent('download'),page.click('#download')]);
await dl1.saveAs('exportado-v2-9x16.'+info1.ext);
console.log('SAVED9x16',fs.statSync('exportado-v2-9x16.'+info1.ext).size);

// Projeto 16:9
await page.click('#backBtn');
await page.waitForTimeout(300);
const recent=await page.locator('#recentList .proj').count();console.log('RECENTES',recent);
await page.screenshot({path:'../capturas/v2-recentes-celular.png'});
await page.click('#newBtn');
await page.fill('#npName','Teste V2 YouTube');
await page.selectOption('#npRatio','16:9');
await page.selectOption('#npQuality','720');
await page.click('#npCreate');
await page.setInputFiles('#fileInput',['amostra1.mp4']);
await page.waitForFunction(()=>window.__fenix.proj.clips.length===1);
await page.waitForTimeout(400);
// corta para 0-2s para exportar rápido
await page.fill('input[data-k=endN]','2');
await page.evaluate(()=>{window.__lastExport=null});
await page.click('#exportBtn');
await page.waitForFunction(()=>window.__lastExport,{timeout:60000});
const info2=await page.evaluate(()=>window.__lastExport);console.log('EXPORT16x9',JSON.stringify(info2));
const [dl2]=await Promise.all([page.waitForEvent('download'),page.click('#download')]);
await dl2.saveAs('exportado-v2-16x9.'+info2.ext);
console.log('SAVED16x9',fs.statSync('exportado-v2-16x9.'+info2.ext).size);
console.log('ERRORS',JSON.stringify(errors));
await browser.close();srv.close();
