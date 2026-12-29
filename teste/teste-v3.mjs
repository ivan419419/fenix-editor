import { chromium } from 'playwright-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root=path.resolve('..');
const srv=http.createServer((req,res)=>{const f=path.join(root,req.url==='/'?'index.html':req.url);fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':'text/html'});res.end(d)}})});
await new Promise(r=>srv.listen(8793,r));
const exe=process.env.HOME+'/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell';
const browser=await chromium.launch({executablePath:exe,args:['--autoplay-policy=no-user-gesture-required','--use-fake-ui-for-media-stream']});
const page=await browser.newPage({viewport:{width:390,height:844},acceptDownloads:true});
const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
await page.goto('http://127.0.0.1:8793/');
await page.click('#newBtn');
await page.fill('#npName','Teste V3 legendas');
await page.selectOption('#npRatio','9:16');await page.selectOption('#npQuality','720');
await page.click('#npCreate');
await page.setInputFiles('#fileInput',['amostra1.mp4']);
await page.waitForFunction(()=>window.__fenix.proj.clips.length===1);
await page.waitForTimeout(500);
// importar SRT
await page.setInputFiles('#srtInput',['legendas-amostra.srt']);
await page.waitForFunction(()=>window.__fenix.proj.captions.length===2);
await page.waitForTimeout(600);
const caps=await page.evaluate(()=>window.__fenix.proj.captions);
console.log('LEGENDAS',JSON.stringify(caps));
console.log('BLOCOS_TIMELINE',await page.locator('.blk.cap').count());
console.log('ITENS_LISTA',await page.locator('.capItem').count());
await page.evaluate(()=>window.__fenix.setPanel('legenda'));
await page.locator('#captionCard').scrollIntoViewIfNeeded();
await page.screenshot({path:'../capturas/v3-legendas-celular.png'});
// prévia: legenda selecionada desenhada no canvas (pixels claros na faixa de baixo)
const px=await page.evaluate(()=>{
  const c=document.getElementById('stage'),x=c.getContext('2d');
  const d=x.getImageData(0,Math.floor(c.height*0.8),c.width,Math.floor(c.height*0.2)).data;
  let light=0;for(let i=0;i<d.length;i+=16){if(d[i]>200&&d[i+1]>200&&d[i+2]>200)light++}
  return light;});
console.log('PIXELS_CLAROS_PREVIA_LEGENDA',px);
// editar texto da 1ª, criar manual, apagar manual
await page.locator('.capItem').nth(0).click();await page.waitForTimeout(400);
await page.fill('#capText','Primeira legenda editada');
await page.click('#capAdd');await page.waitForTimeout(300);
console.log('APOS_ADD',await page.evaluate(()=>window.__fenix.proj.captions.length));
await page.click('#capDel');await page.waitForTimeout(300);
console.log('APOS_DEL',await page.evaluate(()=>window.__fenix.proj.captions.length));
// exportar SRT e conferir conteúdo
const [dlSrt]=await Promise.all([page.waitForEvent('download'),page.click('#srtExport')]);
await dlSrt.saveAs('legendas-exportadas.srt');
console.log('SRT_EXPORTADO\n'+fs.readFileSync('legendas-exportadas.srt','utf8'));
// exportar vídeo com legenda queimada
await page.evaluate(()=>{window.__lastExport=null;window.__fenix.setPanel('exportar')});
await page.locator('#exportCard').scrollIntoViewIfNeeded();
await page.click('#exportBtn');
await page.waitForFunction(()=>window.__lastExport,{timeout:60000});
const info=await page.evaluate(()=>window.__lastExport);console.log('EXPORT',JSON.stringify(info));
const [dl]=await Promise.all([page.waitForEvent('download'),page.click('#download')]);
await dl.saveAs('exportado-v3-legendas.'+info.ext);
console.log('SAVED',fs.statSync('exportado-v3-legendas.'+info.ext).size);
console.log('ERROS',JSON.stringify(errors));
await browser.close();srv.close();
