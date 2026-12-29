import { chromium } from 'playwright-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root=path.resolve('..');
const srv=http.createServer((req,res)=>{const f=path.join(root,req.url==='/'?'index.html':req.url);fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':'text/html'});res.end(d)}})});
await new Promise(r=>srv.listen(8795,r));
const exe=process.env.HOME+'/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell';
const browser=await chromium.launch({executablePath:exe,args:['--autoplay-policy=no-user-gesture-required','--use-fake-ui-for-media-stream']});
const page=await browser.newPage({viewport:{width:390,height:844},acceptDownloads:true,hasTouch:true,isMobile:true});
const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
await page.goto('http://127.0.0.1:8795/');
await page.click('#newBtn');await page.fill('#npName','Teste V5 timeline');
await page.selectOption('#npRatio','9:16');await page.selectOption('#npQuality','720');
await page.click('#npCreate');
await page.setInputFiles('#fileInput',['amostra1.mp4','amostra2.mp4']);
await page.waitForFunction(()=>window.__fenix.proj.clips.length===2);
await page.waitForTimeout(600);
console.log('CLIPES',await page.evaluate(()=>window.__fenix.proj.clips.map(c=>[c.name,c.start,c.end])));
console.log('REGUA_TICKS',await page.locator('.ruler .tick').count(),'PLAYHEAD',await page.locator('#playhead').count());
console.log('TOOLBAR_VISIVEL',await page.locator('#toolBar').isVisible(),
  'PAINEL_AUDIO_OCULTO',await page.evaluate(()=>document.getElementById('musicCard').classList.contains('panelOff')));
// tocar na régua a 25% -> cursor ~2s, depois dividir no cursor
await page.locator('#tlRuler').scrollIntoViewIfNeeded();await page.waitForTimeout(300);
const ruler=await page.locator('#tlRuler').boundingBox();
await page.mouse.click(ruler.x+ruler.width*0.25,ruler.y+10);
await page.waitForTimeout(700);
console.log('CURSOR_APOS_REGUA',await page.evaluate(()=>window.__fenix.playhead),
  await page.locator('#playheadLabel').textContent());
await page.click('#qaSplit');
await page.waitForFunction(()=>window.__fenix.proj.clips.length===3);
console.log('APOS_DIVIDIR_CURSOR',await page.evaluate(()=>window.__fenix.proj.clips.map(c=>[c.name,+c.start.toFixed(2),+c.end.toFixed(2)])));
// zoom
await page.click('#tlZoomIn');await page.click('#tlZoomIn');
console.log('ZOOM',await page.locator('#tlZoomLabel').textContent(),
  await page.evaluate(()=>document.querySelector('.tlInner').style.width));
await page.click('#tlZoomOut');await page.click('#tlZoomOut');
// alça direita do clipe selecionado: arrastar p/ esquerda encurta
const before=await page.evaluate(()=>{const c=window.__fenix.proj.clips[1];return[c.start,c.end]});
await page.locator('.blk.vid').nth(1).click();await page.waitForTimeout(400);
await page.locator('#timeline').scrollIntoViewIfNeeded();await page.waitForTimeout(300);
const handle=await page.locator('.blk.vid.sel .handle.r').boundingBox();
await page.mouse.move(handle.x+8,handle.y+handle.height/2);await page.mouse.down();
await page.mouse.move(handle.x-40,handle.y+handle.height/2,{steps:8});await page.mouse.up();
await page.waitForTimeout(500);
console.log('ALCA_ANTES',before,'ALCA_DEPOIS',await page.evaluate(()=>{const c=window.__fenix.proj.clips[1];return[+c.start.toFixed(2),+c.end.toFixed(2)]}));
// arrastar bloco 3 para antes do bloco 1 (reordenar)
const names0=await page.evaluate(()=>window.__fenix.proj.clips.map(c=>c.name+':'+c.start.toFixed(1)));
await page.locator('#timeline').scrollIntoViewIfNeeded();await page.waitForTimeout(300);
const b3=await page.locator('.blk.vid').nth(2).boundingBox();
const b1=await page.locator('.blk.vid').nth(0).boundingBox();
await page.mouse.move(b3.x+b3.width/2,b3.y+b3.height/2);await page.mouse.down();
await page.mouse.move(b1.x+6,b1.y+b1.height/2,{steps:12});await page.mouse.up();
await page.waitForTimeout(500);
console.log('REORDENAR_ANTES',names0,'DEPOIS',await page.evaluate(()=>window.__fenix.proj.clips.map(c=>c.name+':'+c.start.toFixed(1))));
// ações rápidas duplicar/apagar/mover
await page.click('#qaDup');await page.waitForTimeout(300);
const nDup=await page.evaluate(()=>window.__fenix.proj.clips.length);
await page.click('#qaDel');await page.waitForTimeout(300);
console.log('DUP_DEL',nDup,await page.evaluate(()=>window.__fenix.proj.clips.length));
// abas mobile: texto
await page.click('[data-panel-btn="texto"]');await page.waitForTimeout(400);
console.log('ABA_TEXTO',await page.evaluate(()=>({
  texto:!document.getElementById('textCard').classList.contains('panelOff'),
  audio:document.getElementById('musicCard').classList.contains('panelOff'),
  legenda:document.getElementById('captionCard').classList.contains('panelOff')})));
await page.fill('#txt','Texto arrastável');await page.waitForTimeout(500);
console.log('TEXTDRAG_VISIVEL',await page.locator('#textDrag').isVisible());
await page.locator('#stage').scrollIntoViewIfNeeded();await page.waitForTimeout(300);
const td=await page.locator('#textDrag').boundingBox();
const stage=await page.locator('#stage').boundingBox();
await page.mouse.move(td.x+td.width/2,td.y+td.height/2);await page.mouse.down();
await page.mouse.move(stage.x+stage.width*0.3,stage.y+stage.height*0.3,{steps:10});await page.mouse.up();
await page.waitForTimeout(500);
console.log('TEXTO_XY',await page.evaluate(()=>{const t=window.__fenix.proj.text;return{x:+t.x.toFixed(2),y:+t.y.toFixed(2),pos:t.pos}}));
await page.screenshot({path:'../capturas/v5-timeline-celular.png'});
// salvar rascunho, voltar, reabrir -> reconectar
await page.click('#backBtn');await page.waitForTimeout(400);
await page.locator('#recentList .proj').first().locator('[data-a=open]').click();
await page.waitForTimeout(600);
console.log('RECONECTAR_VISIVEL',await page.locator('#reconnectCard').isVisible());
console.log('RECONECTAR_RESUMO',await page.locator('#reconnectSummary').textContent());
console.log('RECONECTAR_LISTA',await page.locator('#reconnectList').textContent());
await page.setInputFiles('#reconnectInput',['amostra1.mp4','amostra2.mp4']);
await page.waitForTimeout(1200);
console.log('APOS_RECONECTAR_PAINEL_OCULTO',await page.evaluate(()=>document.getElementById('reconnectCard').classList.contains('hidden')),
  await page.locator('#status').textContent());
console.log('TEXTO_XY_APOS_REABRIR',await page.evaluate(()=>{const t=window.__fenix.proj.text;return{x:+t.x.toFixed(2),y:+t.y.toFixed(2)}}));
// exportar
await page.click('[data-panel-btn="exportar"]');await page.waitForTimeout(300);
await page.click('#exportBtn');
await page.waitForFunction(()=>window.__lastExport,{timeout:60000});
console.log('EXPORTADO',JSON.stringify(await page.evaluate(()=>window.__lastExport)));
const [dl]=await Promise.all([page.waitForEvent('download'),page.click('#download')]);
await dl.saveAs('exportado-v5.mp4');
console.log('SEM_OVERFLOW_X',await page.evaluate(()=>document.documentElement.scrollWidth<=390));
console.log('ERROS',JSON.stringify(errors));
await browser.close();srv.close();
