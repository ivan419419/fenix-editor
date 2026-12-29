import { chromium } from 'playwright-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root=path.resolve('..');
const MIME={'.html':'text/html','.js':'text/javascript','.webmanifest':'application/manifest+json','.png':'image/png','.mp4':'video/mp4','.json':'application/json','.vtt':'text/vtt','.py':'text/plain','.ipynb':'application/json','.md':'text/plain'};
const srv=http.createServer((req,res)=>{const url=decodeURIComponent(req.url.split('?')[0]);const f=path.join(root,url==='/'?'index.html':url);fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});res.end(d)}})});
await new Promise(r=>srv.listen(8802,r));
const exe=process.env.HOME+'/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell';
const browser=await chromium.launch({executablePath:exe,args:['--autoplay-policy=no-user-gesture-required']});
const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,acceptDownloads:true});
const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
let dialogMsg='';page.on('dialog',d=>{dialogMsg=d.message();d.accept()});
await page.goto('http://127.0.0.1:8802/');
await page.waitForFunction(()=>window.__fenix);
await page.evaluate(()=>localStorage.clear());await page.reload();await page.waitForFunction(()=>window.__fenix);

// parseSilencios: formatos aceitos
const parsed=await page.evaluate(()=>({
  fenix:window.__fenix.parseSilencios({formato:'fenix-silencios',silencios:[{inicio:2.12,fim:3.917},{inicio:6.114,fim:7.4}]}),
  lista:window.__fenix.parseSilencios([[1,2],[3.5,4]]),
  en:window.__fenix.parseSilencios({silences:[{start:1,end:2}]}),
  lixo:window.__fenix.parseSilencios({nada:1}),
}));
console.log('PARSE_SILENCIOS',JSON.stringify(parsed));
if(parsed.fenix.length!==2||parsed.lista.length!==2||parsed.en.length!==1||parsed.lixo!==null)
  throw new Error('parseSilencios falhou');

// importar vídeo com silêncios reais (tom 0-2s, silêncio 2-4s, tom 4-6s, silêncio 6-7.5s, tom 7.5-8.5s)
await page.click('#newBtn');
await page.click('#npCreate');await page.waitForTimeout(500);
const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.click('#importBelowPreview')]);
await chooser.setFiles(['amostra-silencio.mp4']);
await page.waitForFunction(()=>window.__fenix.proj?.clips.length===1,{timeout:20000});
const antes=await page.evaluate(()=>window.__fenix.total);
console.log('TOTAL_ANTES',antes);

// importar silencios.json gerado pelo script (detectar_silencios.py)
await page.evaluate(()=>window.__fenix.setPanel('cortar'));
const [silChooser]=await Promise.all([page.waitForEvent('filechooser'),page.click('label[for=silInput]')]);
await silChooser.setFiles(['silencios-amostra.json']);
await page.waitForFunction(()=>window.__lastSilenceResult?.ok===true,{timeout:10000});
const sil=await page.evaluate(()=>({r:window.__lastSilenceResult,clips:window.__fenix.proj.clips.map(c=>[c.start,c.end]),total:window.__fenix.total,
  info:document.getElementById('silInfo').textContent}));
console.log('SILENCIO',JSON.stringify(sil),'DIALOGO',JSON.stringify(dialogMsg.slice(0,120)));
if(sil.r.silencios!==2||sil.clips.length!==3)throw new Error('silêncios não removeram como esperado');
if(!(sil.total<antes-2.2&&sil.total>4.5))throw new Error('duração depois do corte fora do esperado: '+sil.total);
if(!dialogMsg.includes('Remover 2 trecho'))throw new Error('confirmação não mostrou o resumo');

// desfazer volta a 1 clipe, refazer volta a 3
await page.click('#undoBtn');
await page.waitForFunction(()=>window.__fenix.proj.clips.length===1);
await page.click('#redoBtn');
await page.waitForFunction(()=>window.__fenix.proj.clips.length===3);
console.log('UNDO_REDO_OK');

// legenda com destaque palavra por palavra, cor magenta para conferir pixel
await page.evaluate(()=>window.__fenix.setPanel('legenda'));
await page.click('#capAdd');
await page.fill('#capText','palavra destacada acende aqui');
await page.fill('#capStart','0.2');await page.fill('#capEnd','2');
await page.check('#capHlOn');
await page.evaluate(()=>{const el=document.getElementById('capHlColor');el.value='#ff00ff';el.dispatchEvent(new Event('input',{bubbles:true}))});
await page.waitForTimeout(300);
const hl=await page.evaluate(()=>{
  window.__fenix.drawCaptionText(1.1); // meio da legenda: palavra do meio acesa
  const cv=document.getElementById('stage'),g=cv.getContext('2d');
  const d=g.getImageData(0,0,cv.width,cv.height).data;let magenta=0;
  for(let i=0;i<d.length;i+=4)if(d[i]>200&&d[i+1]<90&&d[i+2]>200)magenta++;
  return{style:window.__fenix.proj.captionStyle,magenta};
});
console.log('DESTAQUE',JSON.stringify(hl));
if(!hl.style.highlightOn||hl.style.highlightColor!=='#ff00ff'||hl.magenta<200)
  throw new Error('destaque da legenda não desenhou');

// CTA preset inscrição + prévia no fim
await page.evaluate(()=>window.__fenix.setPanel('texto'));
await page.click('#ctaPresetInscricao');
await page.waitForTimeout(400);
const cta=await page.evaluate(()=>{
  const cv=document.getElementById('stage'),g=cv.getContext('2d');
  const d=g.getImageData(0,0,cv.width,cv.height).data;let ouro=0;
  for(let i=0;i<d.length;i+=4)if(d[i]>225&&d[i+1]>140&&d[i+1]<225&&d[i+2]<95)ouro++;
  return{cta:window.__fenix.proj.cta,ouro,info:document.getElementById('ctaInfo').textContent};
});
console.log('CTA',JSON.stringify(cta));
if(!cta.cta.enabled||!cta.cta.text.includes('inscreva')||cta.ouro<500)
  throw new Error('CTA não apareceu na prévia');

// capa PNG do quadro atual + título
await page.evaluate(()=>window.__fenix.setPanel('exportar'));
await page.fill('#coverTitle','Você lembra desse desenho?');
const [coverDl]=await Promise.all([page.waitForEvent('download'),page.click('#coverBtn')]);
await coverDl.saveAs('capa-v11.png');
const cover=await page.evaluate(()=>window.__lastCover);
const png=fs.readFileSync('capa-v11.png');
const pngW=png.readUInt32BE(16),pngH=png.readUInt32BE(20);
console.log('CAPA',JSON.stringify(cover),'PNG',pngW+'x'+pngH,png.length+'B');
if(png.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw new Error('capa não é PNG');
if(pngW!==720||pngH!==1280||png.length<5000)throw new Error('capa com tamanho/dimensão errados');
await page.screenshot({path:'../capturas/v11-silencio-capa-cta-celular.png'});

// exportar com tudo junto (silêncio removido + legenda destaque + CTA)
await page.click('#exportBtn');
await page.waitForFunction(()=>window.__lastExport&&window.__lastExport.size>1000,{timeout:90000});
const exp=await page.evaluate(()=>window.__lastExport);
console.log('EXPORT',JSON.stringify(exp));
if(Math.abs(exp.clipsDuration-sil.total)>0.3)throw new Error('duração exportada não bate com o corte de silêncio');
const [dl]=await Promise.all([page.waitForEvent('download'),page.click('#download')]);
await dl.saveAs('exportado-v11.'+exp.ext);
console.log('ERROS_JS',JSON.stringify(errors));
if(errors.length)throw new Error('erros JS: '+errors.join(' | '));
await browser.close();srv.close();
console.log('TESTE V11 OK');
