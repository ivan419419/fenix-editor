import { chromium } from 'playwright-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root=path.resolve('..');
const MIME={'.html':'text/html','.js':'text/javascript','.webmanifest':'application/manifest+json','.png':'image/png','.mp4':'video/mp4','.md':'text/markdown','.ipynb':'application/json','.py':'text/plain','.desktop':'text/plain'};
const srv=http.createServer((req,res)=>{const url=decodeURIComponent(req.url.split('?')[0]);
 const f=path.join(root,url==='/'?'index.html':url);
 fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(d)}})});
await new Promise(r=>srv.listen(8821,r));
const exe=process.env.HOME+'/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell';
const browser=await chromium.launch({executablePath:exe,args:['--autoplay-policy=no-user-gesture-required']});
const errors=[];
async function novaPagina(viewport,mobile){
  const ctx=await browser.newContext({viewport,hasTouch:mobile,isMobile:mobile});
  const page=await ctx.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.goto('http://127.0.0.1:8821/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__fenix&&window.__fenix.ensureTracks,{timeout:15000});
  return{ctx,page};
}
// ---- celular: projeto de prova completo ----
const{ctx,page}=await novaPagina({width:390,height:844},true);
await page.evaluate(()=>{localStorage.clear();window.__fenix.newProject('Prova multifaixas','9:16','720')});
await page.setInputFiles('#fileInput','/tmp/fenix-test/main.mp4');
await page.waitForFunction(()=>window.__fenix.proj.clips.length===1,{timeout:20000});
await page.setInputFiles('#overlayInput','/tmp/fenix-test/overlay.png');
await page.waitForFunction(()=>window.__fenix.extraClips().some(x=>x.track.type==='overlay'),{timeout:20000});
await page.setInputFiles('#audioTrackInput','/tmp/fenix-test/music.mp3');
await page.waitForFunction(()=>window.__fenix.extraClips().some(x=>x.clip.kind==='audio'),{timeout:20000});
await page.evaluate(()=>{window.__fenix.addTextTrackClip()});
const estado=await page.evaluate(()=>{
  const p=window.__fenix.proj;
  return{tracks:p.tracks.map(t=>({id:t.id,type:t.type,clips:t.clips.length})),
    extra:window.__fenix.extraClips().map(x=>({track:x.track.id,kind:x.clip.kind,start:x.clip.timelineStart,dur:x.clip.timelineDuration,x:x.clip.x,opacity:x.clip.opacity,volume:x.clip.volume})),
    total:window.__fenix.total,rows:document.querySelectorAll('#timeline .track').length,
    inspector:!!document.querySelector('#trackInspector h3')};
});
console.log('ESTADO',JSON.stringify(estado));
// prévia no meio: overlay vermelha sobre fundo azul -> pixel central avermelhado
await page.evaluate(async()=>{await window.__fenix.seekGlobal(1)});
await page.waitForTimeout(600);
const pixel=await page.evaluate(()=>{
  const c=document.getElementById('stage'),x=c.getContext('2d');
  const d=x.getImageData(Math.floor(c.width/2),Math.floor(c.height*.42),1,1).data;
  return[r=>r,d[0],d[1],d[2]].slice(1);
});
console.log('PIXEL_CENTRO',pixel);
await page.screenshot({path:'/tmp/fenix-test/celular.png',fullPage:false});
// exportação real (tempo real, ~4s)
await page.evaluate(()=>{document.getElementById('exportBtn').click()});
await page.waitForFunction(()=>window.__lastExport,{timeout:60000});
const exp=await page.evaluate(()=>window.__lastExport);
console.log('EXPORT',JSON.stringify(exp));
// salvamento: rascunho guarda tracks
const salvo=await page.evaluate(()=>{
  const all=JSON.parse(localStorage.getItem('fenixEditorProjects')||'[]');
  const p=all[0];
  return{tracks:p.tracks?.map(t=>t.id),overlay:p.tracks?.find(t=>t.id==='v2')?.clips.length,
    audio:p.tracks?.find(t=>t.id==='a2')?.clips.length,text:p.tracks?.find(t=>t.id==='t2')?.clips.length};
});
console.log('SALVO',JSON.stringify(salvo));
// projeto portátil ida e volta
const portatil=await page.evaluate(async()=>{
  const data=window.__fenix.portableProjectData();
  const ok=await window.__fenix.importPortableProjectFile(
    new File([JSON.stringify(data)],'projeto.json',{type:'application/json'}),null);
  return{ok,arquivos:data.arquivos.map(a=>a.nome),
    extra:window.__fenix.extraClips().map(x=>x.track.id+':'+x.clip.kind),
    reconnect:window.__fenix.reconnectState().map(x=>x.name+':'+x.ok)};
});
console.log('PORTATIL',JSON.stringify(portatil));
await ctx.close();
// ---- projeto antigo (sem tracks) migra sem perder ----
const{ctx:ctx2,page:page2}=await novaPagina({width:1280,height:900},false);
const migracao=await page2.evaluate(async()=>{
  const antigo={formato:'fenix-editor-projeto',versao:1,projeto:{name:'Antigo',ratio:'9:16',quality:'720',
    clips:[{id:'c1',name:'main.mp4',kind:'video',duration:4,start:0,end:4,speed:1,volume:1}],
    text:{value:'Olá',start:0,end:0,pos:'bottom',x:.5,y:.86,size:54,color:'#ffffff',bg:'#000000',bgOn:true},
    music:{name:'music.mp3',volume:.4,fadeIn:1,fadeOut:1},
    captions:[{id:'cap1',start:.5,end:2,text:'legenda'}]}};
  const ok=await window.__fenix.importPortableProjectFile(
    new File([JSON.stringify(antigo)],'antigo.json',{type:'application/json'}),null);
  const p=window.__fenix.proj;
  return{ok,tracks:p.tracks.map(t=>t.id+':'+t.clips.length),
    mainStart:p.clips[0].timelineStart,capStart:p.captions[0].timelineStart};
});
console.log('MIGRACAO',JSON.stringify(migracao));
await page2.screenshot({path:'/tmp/fenix-test/desktop.png'});
await ctx2.close();
console.log('ERROS',errors.length,errors.slice(0,5));
await browser.close();srv.close();
const okEstado=estado.tracks.length>=7&&estado.extra.length===3&&estado.rows>=7;
const okPixel=pixel[0]>150&&pixel[2]<120;
if(!okEstado||!okPixel||!exp.size||salvo.overlay!==1||salvo.audio!==1||salvo.text!==1||
   !portatil.ok||portatil.extra.length!==3||!migracao.ok||errors.length)process.exit(1);
console.log('TESTE_V21_OK');
