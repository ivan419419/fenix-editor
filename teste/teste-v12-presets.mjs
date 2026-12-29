import { chromium } from 'playwright-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root=path.resolve('..');
const MIME={'.html':'text/html','.js':'text/javascript','.webmanifest':'application/manifest+json','.png':'image/png','.mp4':'video/mp4','.json':'application/json','.vtt':'text/vtt'};
const srv=http.createServer((req,res)=>{const url=decodeURIComponent(req.url.split('?')[0]);const f=path.join(root,url==='/'?'index.html':url);fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});res.end(d)}})});
await new Promise(r=>srv.listen(8802,r));
const exe=process.env.HOME+'/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell';
const browser=await chromium.launch({executablePath:exe,args:['--autoplay-policy=no-user-gesture-required']});
const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,acceptDownloads:true});
const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
page.on('dialog',d=>d.accept());
await page.goto('http://127.0.0.1:8802/');
await page.waitForFunction(()=>window.__fenix);
await page.evaluate(()=>localStorage.clear());await page.reload();await page.waitForFunction(()=>window.__fenix);

// modelos da tela inicial (inclui Vertical TikTok, onde a auditoria viu o erro)
for(const tpl of ['tiktok','youtube','quadrado']){
  await page.click(`[data-tpl="${tpl}"]`);
  await page.waitForFunction(()=>window.__fenix.proj&&!document.getElementById('editorScreen').classList.contains('hidden'));
  console.log('MODELO',tpl,await page.evaluate(()=>window.__fenix.proj.ratio+'/'+window.__fenix.proj.quality));
  await page.click('#backBtn');
  await page.waitForFunction(()=>!document.getElementById('homeScreen').classList.contains('hidden'));
}
// todos os presets pessoais pela grade da home
const presetIds=await page.evaluate(()=>window.__fenix.PRESETS.map(p=>p.id));
console.log('PRESETS',JSON.stringify(presetIds));
for(const id of presetIds){
  await page.click(`#presetGrid [data-preset="${id}"]`);
  await page.waitForFunction(()=>window.__fenix.proj&&!document.getElementById('editorScreen').classList.contains('hidden'));
  console.log('PRESET_HOME',id,await page.evaluate(()=>window.__fenix.proj.name));
  // e de novo pela grade dentro do editor
  await page.evaluate(()=>window.__fenix.setPanel('texto'));
  await page.click(`#presetGridEditor [data-preset="${id}"]`).catch(()=>{});
  await page.click('#backBtn');
  await page.waitForFunction(()=>!document.getElementById('homeScreen').classList.contains('hidden'));
}
// importar + exportar no modelo Vertical TikTok
await page.click('[data-tpl="tiktok"]');
await page.waitForFunction(()=>window.__fenix.proj);
const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.click('#importBelowPreview')]);
await chooser.setFiles(['amostra1.mp4']);
await page.waitForFunction(()=>window.__fenix.proj?.clips.length===1,{timeout:20000});
console.log('IMPORTADO',await page.evaluate(()=>document.getElementById('importFeedback').textContent));
await page.evaluate(()=>window.__fenix.setPanel('exportar'));
await page.click('#exportBtn');
await page.waitForFunction(()=>window.__lastExport&&window.__lastExport.size>1000,{timeout:60000});
console.log('EXPORT',JSON.stringify(await page.evaluate(()=>window.__lastExport)));
console.log('ERROS_JS',JSON.stringify(errors));
if(errors.length)throw new Error('erros JS: '+errors.join(' | '));
await browser.close();srv.close();
console.log('TESTE V12 OK');
