import { chromium } from 'playwright-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root=path.resolve('..');
const srv=http.createServer((req,res)=>{const f=path.join(root,req.url==='/'?'index.html':req.url);fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':'text/html'});res.end(d)}})});
await new Promise(r=>srv.listen(8796,r));
const exe=process.env.HOME+'/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell';
const browser=await chromium.launch({executablePath:exe,args:['--autoplay-policy=no-user-gesture-required','--use-fake-ui-for-media-stream']});
const page=await browser.newPage({viewport:{width:390,height:844},acceptDownloads:true,hasTouch:true,isMobile:true});
const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
const inView=async sel=>{const b=await page.locator(sel).boundingBox();const tb=await page.locator('#toolBar').boundingBox();
  return b?{x:Math.round(b.x),y:Math.round(b.y),w:Math.round(b.width),h:Math.round(b.height),bottom:Math.round(b.y+b.height),toolbarTop:Math.round(tb.y),aboveToolbar:b.y+b.height<=tb.y}:null};
await page.goto('http://127.0.0.1:8796/');
// projeto com vídeos -> rascunho
await page.click('#newBtn');await page.fill('#npName','Teste UX reconectar');
await page.click('#npCreate');
await page.setInputFiles('#fileInput',['amostra1.mp4','amostra2.mp4']);
await page.waitForFunction(()=>window.__fenix.proj.clips.length===2);
await page.waitForTimeout(500);
console.log('OVERLAY_COM_VIDEO_OCULTO',await page.evaluate(()=>document.getElementById('stageAction').classList.contains('hidden')));
// voltar e reabrir rascunho (sem arquivos ligados) = captura do Ivan
await page.click('#backBtn');await page.waitForTimeout(400);
await page.locator('#recentList .proj').first().locator('[data-a=open]').click();
await page.waitForTimeout(600);
console.log('STATUS',await page.locator('#status').textContent());
console.log('STATUS_SEM_ACIMA',!(await page.locator('#status').textContent()).includes('acima'));
console.log('OVERLAY',await page.locator('#stageAction').textContent(),await inView('#stageAction'));
console.log('PAINEL_RECONECTAR',await page.locator('#reconnectCard').isVisible(),await inView('#reconnectCard'));
console.log('BOTAO_RECONECTAR',await inView('#reconnectCard label.fileBtn'));
console.log('STATUS_BOX',await inView('#status'));
console.log('SCROLL_Y',await page.evaluate(()=>window.scrollY));
await page.screenshot({path:'../capturas/v6-rascunho-reconectar-celular.png'});
// reconectar funciona
await page.setInputFiles('#reconnectInput',['amostra1.mp4','amostra2.mp4']);
await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Todos os arquivos reconectados'));
await page.waitForTimeout(500);
console.log('APOS_RECONECTAR',await page.locator('#status').textContent());
console.log('PAINEL_SUMIU',await page.evaluate(()=>document.getElementById('reconnectCard').classList.contains('hidden')),
  'OVERLAY_SUMIU',await page.evaluate(()=>document.getElementById('stageAction').classList.contains('hidden')),
  'TOCAR_HABILITADO',await page.evaluate(()=>!document.getElementById('playBtn').disabled));
await page.screenshot({path:'../capturas/v6-reconectado-celular.png'});
// rascunho vazio (sem clipe): botão importar na prévia
await page.click('#backBtn');await page.waitForTimeout(300);
await page.click('#newBtn');await page.fill('#npName','Rascunho vazio');await page.click('#npCreate');
await page.waitForTimeout(400);
console.log('VAZIO_OVERLAY',await page.locator('#stageAction').textContent(),await inView('#stageAction'));
await page.click('#backBtn');await page.waitForTimeout(300);
await page.locator('#recentList .proj').first().locator('[data-a=open]').click();
await page.waitForTimeout(500);
console.log('VAZIO_REABERTO_STATUS',await page.locator('#status').textContent());
console.log('VAZIO_REABERTO_OVERLAY',await page.locator('#stageAction').textContent(),await inView('#stageAction'));
console.log('ERROS_JS',errors);
await browser.close();srv.close();
