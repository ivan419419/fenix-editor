import { chromium } from 'playwright-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root=path.resolve('..');
const MIME={'.html':'text/html','.js':'text/javascript','.webmanifest':'application/manifest+json','.png':'image/png','.mp4':'video/mp4','.md':'text/markdown','.ipynb':'application/json','.py':'text/plain','.desktop':'text/plain'};
const srv=http.createServer((req,res)=>{const url=decodeURIComponent(req.url.split('?')[0]);const f=path.join(root,url==='/'?'index.html':url);fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(d)}})});
await new Promise(r=>srv.listen(8819,r));
const exe=process.env.HOME+'/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell';
const browser=await chromium.launch({executablePath:exe,args:['--autoplay-policy=no-user-gesture-required']});
const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});
const page=await ctx.newPage();const errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
await page.goto('http://127.0.0.1:8819/',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__fenix);
await page.evaluate(()=>localStorage.clear());await page.reload();await page.waitForFunction(()=>window.__fenix);
await page.tap('[data-tpl="tiktok"]');await page.waitForTimeout(600);
const info=await page.evaluate(()=>{
 const sa=document.getElementById('stageAction'),orange=document.getElementById('importBelowPreview'),input=document.getElementById('fileInput'),r=sa.getBoundingClientRect();
 const cx=r.left+r.width/2,cy=r.top+r.height/2,top=document.elementFromPoint(cx,cy);
 return {text:sa.textContent,tag:sa.tagName,htmlFor:sa.htmlFor,orangeFor:orange.htmlFor,sameInput:sa.htmlFor===orange.htmlFor,
 inputParent:input.closest('section')?.className,accept:input.accept,multiple:input.multiple,capture:input.getAttribute('capture'),
 rect:{x:r.x,y:r.y,width:r.width,height:r.height,cx,cy},topId:top?.id,topTag:top?.tagName,
 stageVisible:!sa.classList.contains('hidden'),reconnectVisible:!document.getElementById('stageReconnect').classList.contains('hidden'),
 textDragVisible:!document.getElementById('textDrag').classList.contains('hidden'),
 pointer:getComputedStyle(sa).pointerEvents,z:getComputedStyle(sa).zIndex};
});
console.log('STAGE',JSON.stringify(info));
await page.screenshot({path:'../capturas/v19-stageaction-antes-celular.png'});
const [chooser]=await Promise.all([
 page.waitForEvent('filechooser',{timeout:10000}),
 page.touchscreen.tap(info.rect.cx,info.rect.cy)
]);
await chooser.setFiles(['amostra1.mp4']);
await page.waitForFunction(()=>window.__fenix.proj.clips.length===1,{timeout:15000});
const after=await page.evaluate(()=>({clips:window.__fenix.proj.clips.map(c=>c.name),feedback:document.getElementById('importFeedback').textContent,
 stageVisible:!document.getElementById('stageAction').classList.contains('hidden')}));
console.log('DEPOIS',JSON.stringify(after));
await page.screenshot({path:'../capturas/v19-stageaction-depois-celular.png'});
console.log('ERROS_JS',errors.length,errors.slice(0,5));
await browser.close();srv.close();
if(info.text!=='＋ Importar vídeo da galeria'||info.tag!=='LABEL'||!info.sameInput||info.htmlFor!=='fileInput'||info.topId!=='stageAction'||!info.stageVisible||info.reconnectVisible||info.textDragVisible||after.clips[0]!=='amostra1.mp4'||after.stageVisible||errors.length)process.exit(1);
console.log('TESTE_V19_OK');
