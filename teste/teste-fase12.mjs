import { chromium } from 'playwright-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root=path.resolve('..');
const MIME={'.html':'text/html','.js':'text/javascript','.webmanifest':'application/manifest+json','.png':'image/png','.md':'text/markdown','.ipynb':'application/json','.py':'text/plain','.desktop':'text/plain','.mp4':'video/mp4','.json':'application/json'};
const srv=http.createServer((req,res)=>{const url=decodeURIComponent(req.url.split('?')[0]);const f=path.join(root,url==='/'?'index.html':url);fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});res.end(d)}})});
await new Promise(r=>srv.listen(8798,r));
const exe=process.env.HOME+'/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell';
const browser=await chromium.launch({executablePath:exe,args:['--autoplay-policy=no-user-gesture-required']});
const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,acceptDownloads:true});
const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
await page.goto('http://127.0.0.1:8798/');
await page.waitForFunction(()=>window.__fenix&&document.getElementById('pfSave'));
await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));

// Meu padrão
await page.selectOption('#pfRatio','16:9');await page.selectOption('#pfQuality','1080');
await page.selectOption('#pfFont','verdana');await page.selectOption('#pfCapPos','top');
await page.evaluate(()=>{const set=(id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))};
 set('pfCapColor','#ffee00');set('pfCapBg','#123456');set('pfCapSize','52');set('pfMusicVol','0.2');
 document.getElementById('pfIntroOn').checked=true;document.getElementById('pfOutroOn').checked=true;
 set('pfIntroText','Fênix Blast apresenta');set('pfIntroDur','1');set('pfOutroText','Até o próximo vídeo');set('pfOutroDur','1');});
await page.selectOption('#pfFilter','quente');
await page.click('#pfSave');
await page.reload();await page.waitForFunction(()=>window.__fenix);
const pf=await page.evaluate(()=>({saved:window.__fenix.loadProfile(),ratio:document.getElementById('pfRatio').value,font:document.getElementById('pfFont').value,info:document.getElementById('pfInfo').textContent}));
console.log('PERFIL',JSON.stringify(pf));
if(pf.ratio!=='16:9'||pf.font!=='verdana'||pf.saved.musicVolume!==0.2||!pf.saved.intro.enabled)throw new Error('perfil não persistiu');
await page.screenshot({path:'../capturas/fase12-meu-padrao-celular.png',fullPage:true});

await page.click('#newBtn');
const np=await page.evaluate(()=>({ratio:document.getElementById('npRatio').value,quality:document.getElementById('npQuality').value}));
console.log('NOVO_PADRAO',JSON.stringify(np));
if(np.ratio!=='16:9'||np.quality!=='1080')throw new Error('novo projeto não herdou perfil');
const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.click('#npCreate')]);
await chooser.setFiles(['amostra1.mp4']);
await page.waitForFunction(()=>window.__fenix.proj?.clips.length===1,{timeout:15000});
await page.waitForTimeout(700);
let st=await page.evaluate(()=>({proj:window.__fenix.proj,total:window.__fenix.total,sequence:window.__fenix.sequenceTotal,meta:document.getElementById('projMeta').textContent,totalInfo:document.getElementById('totalInfo').textContent}));
console.log('PROJETO',JSON.stringify({ratio:st.proj.ratio,quality:st.proj.quality,font:st.proj.fontFamily,cap:st.proj.captionStyle,music:st.proj.music.volume,filter:st.proj.clipDefaults.filter,intro:st.proj.intro,outro:st.proj.outro,total:st.total,sequence:st.sequence,totalInfo:st.totalInfo}));
if(st.proj.fontFamily!=='verdana'||st.proj.captionStyle.pos!=='top'||st.proj.music.volume!==0.2||st.proj.clipDefaults.filter!=='quente')throw new Error('perfil não aplicado ao projeto');
if(Math.abs(st.sequence-(st.total+2))>0.01)throw new Error('abertura/encerramento fora da duração');

// texto + legenda para o projeto portátil
await page.click('[data-panel-btn="texto"]');await page.fill('#txt','Teste Fase 12');
await page.click('[data-panel-btn="legenda"]');await page.click('#capAdd');await page.fill('#capText','Legenda portátil');
await page.click('[data-panel-btn="texto"]');await page.click('#previewIntro');await page.waitForTimeout(300);
await page.screenshot({path:'../capturas/fase12-abertura-celular.png'});

// projeto.json
await page.click('[data-panel-btn="exportar"]');
const [dlJson]=await Promise.all([page.waitForEvent('download'),page.click('#portableExport')]);
await dlJson.saveAs('projeto-fase12.json');
const portable=JSON.parse(fs.readFileSync('projeto-fase12.json','utf8'));
console.log('PORTAVEL',JSON.stringify({formato:portable.formato,arquivos:portable.arquivos,clips:portable.projeto.clips.map(c=>c.name),texto:portable.projeto.text.value,legenda:portable.projeto.captions[0]?.text,intro:portable.projeto.intro,outro:portable.projeto.outro}));
if(portable.formato!=='fenix-editor-projeto'||portable.projeto.clips[0].name!=='amostra1.mp4'||!portable.projeto.intro.enabled)throw new Error('projeto.json inválido');

// exportar com abertura+encerramento
await page.click('#exportBtn');
await page.waitForFunction(()=>window.__lastExport&&document.getElementById('download').style.display==='block',{timeout:30000});
const exp=await page.evaluate(()=>window.__lastExport);
console.log('EXPORTADO',JSON.stringify(exp));
const [dlVideo]=await Promise.all([page.waitForEvent('download'),page.click('#download')]);
await dlVideo.saveAs('exportado-fase12.'+exp.ext);
if(exp.width!==1920||exp.height!==1080||Math.abs(exp.duration-(exp.clipsDuration+2))>0.01)throw new Error('exportação sem cartões/dimensões erradas');

// importar projeto.json de volta (simula outro aparelho)
await page.click('#backBtn');await page.waitForTimeout(400);
await page.setInputFiles('#portableInputHome','projeto-fase12.json');
await page.waitForFunction(()=>window.__fenix.proj?.clips.length===1&&document.getElementById('status').textContent.includes('importado'),{timeout:10000});
await page.waitForTimeout(500);
st=await page.evaluate(()=>({name:window.__fenix.proj.name,clips:window.__fenix.proj.clips.map(c=>c.name),text:window.__fenix.proj.text.value,cap:window.__fenix.proj.captions[0]?.text,intro:window.__fenix.proj.intro,reconnect:window.__fenix.reconnectState(),status:document.getElementById('status').textContent,cardVisible:!document.getElementById('reconnectCard').classList.contains('hidden')}));
console.log('IMPORTADO',JSON.stringify(st));
if(st.text!=='Teste Fase 12'||st.cap!=='Legenda portátil'||!st.cardVisible)throw new Error('importação portátil não preservou/reconectou');

// share target: manifest + POST pelo service worker
const manifest=await page.evaluate(async()=>await (await fetch('manifest.webmanifest')).json());
console.log('SHARE_MANIFEST',JSON.stringify(manifest.share_target));
if(manifest.share_target?.method!=='POST'||!manifest.share_target.params.files[0].accept.includes('video/*'))throw new Error('share_target ausente');
await page.evaluate(async()=>{
  await navigator.serviceWorker.ready;
  const blob=await (await fetch('teste/amostra1.mp4')).blob();
  const fd=new FormData();fd.append('video',new File([blob],'compartilhado.mp4',{type:'video/mp4'}));fd.append('title','Teste');
  const r=await fetch('index.html?compartilhado=1',{method:'POST',body:fd});
  if(!r.ok)throw new Error('POST share '+r.status);
});
await page.goto('http://127.0.0.1:8798/index.html?compartilhado=1');
await page.waitForFunction(()=>window.__fenix.proj?.clips.length===1&&window.__fenix.proj.clips[0].name==='compartilhado.mp4',{timeout:15000});
await page.waitForTimeout(700);
const shared=await page.evaluate(()=>({name:window.__fenix.proj.name,clips:window.__fenix.proj.clips.map(c=>c.name),feedback:document.getElementById('importFeedback').textContent,overflow:document.documentElement.scrollWidth-innerWidth}));
console.log('COMPARTILHADO',JSON.stringify(shared));
await page.screenshot({path:'../capturas/fase12-compartilhado-celular.png'});
console.log('ERROS_JS',errors.length,errors.slice(0,5));
await browser.close();srv.close();
if(shared.overflow>0||errors.length)process.exit(1);
console.log('TESTE_FASE12_OK');
