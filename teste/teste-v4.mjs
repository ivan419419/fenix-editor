import { chromium } from 'playwright-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root=path.resolve('..');
const srv=http.createServer((req,res)=>{const f=path.join(root,req.url==='/'?'index.html':req.url);fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':'text/html'});res.end(d)}})});
await new Promise(r=>srv.listen(8794,r));
const exe=process.env.HOME+'/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell';
const browser=await chromium.launch({executablePath:exe,args:['--autoplay-policy=no-user-gesture-required','--use-fake-ui-for-media-stream']});
const page=await browser.newPage({viewport:{width:390,height:844},acceptDownloads:true});
const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
let dialogMsg='',acceptDialog=true;
page.on('dialog',async d=>{dialogMsg=d.message();acceptDialog?await d.accept():await d.dismiss()});
await page.goto('http://127.0.0.1:8794/');
await page.click('#newBtn');
await page.fill('#npName','Teste V4 cortes');
await page.selectOption('#npRatio','9:16');await page.selectOption('#npQuality','720');
await page.click('#npCreate');
await page.setInputFiles('#fileInput',['cenas-amostra.mp4']);
await page.waitForFunction(()=>window.__fenix.proj.clips.length===1);
await page.waitForTimeout(500);
console.log('ANTES',await page.evaluate(()=>window.__fenix.proj.clips.map(c=>[c.start,c.end])));
// cancelar na confirmação: nada muda
acceptDialog=false;
await page.setInputFiles('#cutsInput',['cortes-amostra.json']);
await page.waitForTimeout(600);
console.log('DIALOGO_RESUMO\n'+dialogMsg);
console.log('APOS_CANCELAR',await page.evaluate(()=>window.__fenix.proj.clips.length),
  await page.locator('#cutsInfo').textContent());
// aceitar: divide em 2,0s e 4,0s
acceptDialog=true;
await page.setInputFiles('#cutsInput',['cortes-amostra.json']);
await page.waitForFunction(()=>window.__fenix.proj.clips.length===3);
console.log('DEPOIS',await page.evaluate(()=>window.__fenix.proj.clips.map(c=>[c.start,c.end])));
console.log('BLOCOS_TIMELINE',await page.locator('.blk.vid').count());
console.log('INFO',await page.locator('#cutsInfo').textContent());
console.log('RESULTADO',JSON.stringify(await page.evaluate(()=>window.__lastCortesResult)));
await page.locator('#cutsCard').scrollIntoViewIfNeeded();
await page.screenshot({path:'../capturas/v4-cortes-celular.png'});
// exportar cortes.json e conferir
const [dl]=await Promise.all([page.waitForEvent('download'),page.click('#cutsExport')]);
await dl.saveAs('cortes-exportados.json');
console.log('CORTES_EXPORTADOS\n'+fs.readFileSync('cortes-exportados.json','utf8'));
// formatos alternativos do parser
console.log('PARSER',await page.evaluate(()=>JSON.stringify({
  lista:window.__fenix.parseCortes([1.5,3]),
  objetos:window.__fenix.parseCortes({cortes:[{tempo:2},{tempo:4.5}]}),
  cenas:window.__fenix.parseCortes({cenas:[{inicio:0,fim:2},{inicio:2,fim:4},{inicio:4,fim:6}]})
})));
// desfazer volta a 1 clipe
await page.click('#undoBtn');await page.waitForTimeout(400);
console.log('APOS_DESFAZER',await page.evaluate(()=>window.__fenix.proj.clips.length));
console.log('ERROS',JSON.stringify(errors));
await browser.close();srv.close();
