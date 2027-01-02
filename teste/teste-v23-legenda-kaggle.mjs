import { chromium } from 'playwright-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root=path.resolve('..');
const MIME={'.html':'text/html','.js':'text/javascript','.webmanifest':'application/manifest+json','.png':'image/png','.md':'text/markdown','.ipynb':'application/json'};
const srv=http.createServer((req,res)=>{const url=decodeURIComponent(req.url.split('?')[0]);
 const f=path.join(root,url==='/'?'index.html':url);
 fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(d)}})});
await new Promise(r=>srv.listen(8823,r));
const exe=process.env.HOME+'/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell';
const browser=await chromium.launch({executablePath:exe});
const errors=[];
const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
const page=await ctx.newPage();
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
await page.goto('http://127.0.0.1:8823/',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__fenix&&window.FenixKaggle,{timeout:15000});
await page.evaluate(()=>{localStorage.clear();window.__fenix.newProject('Prova legenda','9:16','720')});
await page.tap('[data-panel-btn="legendas"]');
await page.waitForTimeout(600);
await page.evaluate(()=>{const d=document.getElementById('kaggleDetails');if(d)d.open=true});
// cadastro único (token de prova, não é token real)
await page.fill('#kaggleUserInput','ivan-prova');
await page.fill('#kaggleTokenInput','token-de-prova-123');
await page.tap('#kaggleSaveBtn');
const saved=await page.evaluate(()=>({info:document.getElementById('kaggleInfo').textContent,
  stored:!!localStorage.getItem('fenixKaggleToken'),
  fieldCleared:document.getElementById('kaggleTokenInput').value===''}));
console.log('CADASTRO',JSON.stringify(saved));
if(!saved.stored||!saved.fieldCleared||!saved.info.includes('cadastrado'))throw new Error('Cadastro não salvou');
// reabertura: recarrega e não pede de novo
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.FenixKaggle,{timeout:15000});
const reopen=await page.evaluate(()=>document.getElementById('kaggleInfo').textContent);
console.log('REABERTURA',reopen);
if(!reopen.includes('cadastrado'))throw new Error('Reabertura pediu cadastro de novo');

// botão Testar conexão: feedback imediato e todos os desfechos (fetch mockado)
await page.evaluate(()=>{window.__fenix.newProject('Prova legenda','9:16','720')});
await page.tap('[data-panel-btn="legendas"]');
await page.waitForTimeout(400);
await page.evaluate(()=>{const d=document.getElementById('kaggleDetails');if(d)d.open=true});
await page.evaluate(()=>{
  window.__origFetch=window.fetch;
  window.__fetchMode='ok-lento';
  window.fetch=(url,opts)=>{
    if(!String(url).includes('kaggle.com/api'))return window.__origFetch(url,opts);
    const mode=window.__fetchMode;
    if(mode==='cors')return Promise.reject(new TypeError('Failed to fetch'));
    const delay=mode==='ok-lento'?600:(mode==='pendurado'?3000:50);
    return new Promise((resolve,reject)=>{
      const t=setTimeout(()=>resolve({ok:mode!=='recusado',status:mode==='recusado'?401:200}),delay);
      if(opts&&opts.signal)opts.signal.addEventListener('abort',()=>{clearTimeout(t);
        const e=new Error('aborted');e.name='AbortError';reject(e)});
    });
  };
});
await page.tap('#kaggleTestBtn');
await page.waitForTimeout(150);
const durante=await page.evaluate(()=>({btn:document.getElementById('kaggleTestBtn').textContent,
  disabled:document.getElementById('kaggleTestBtn').disabled,
  status:document.getElementById('kaggleTestStatus').textContent}));
console.log('TESTANDO',JSON.stringify(durante));
if(!durante.disabled||!durante.btn.includes('Testando')||!durante.status.includes('Testando'))
  throw new Error('Sem feedback imediato ao testar');
await page.waitForFunction(()=>document.getElementById('kaggleTestStatus').textContent.includes('funcionando'),{timeout:5000});
const depoisOk=await page.evaluate(()=>({btn:document.getElementById('kaggleTestBtn').textContent,
  disabled:document.getElementById('kaggleTestBtn').disabled}));
if(depoisOk.disabled||!depoisOk.btn.includes('Testar'))throw new Error('Botão não voltou ao normal');
for(const [mode,esperado] of [['recusado','recusou o token'],['cors','NÃO quer dizer token inválido']]){
  await page.evaluate(m=>{window.__fetchMode=m},mode);
  await page.tap('#kaggleTestBtn');
  await page.waitForFunction(e=>document.getElementById('kaggleTestStatus').textContent.includes(e),esperado,{timeout:5000});
  console.log('TESTE_'+mode.toUpperCase(),'ok');
}
await page.evaluate(()=>{window.__fetchMode='pendurado'});
const timeoutRes=await page.evaluate(()=>window.FenixKaggle.kaggleTestConnection(300));
const timeoutStatus=await page.evaluate(()=>document.getElementById('kaggleTestStatus').textContent);
console.log('TESTE_TIMEOUT',timeoutRes,timeoutStatus);
if(timeoutRes!=='timeout'||!timeoutStatus.includes('não respondeu'))throw new Error('Timeout sem feedback claro');
await page.evaluate(()=>{window.fetch=window.__origFetch});
// desktop: seção visível em tela grande
await page.setViewportSize({width:1280,height:900});
await page.evaluate(()=>document.getElementById('kaggleTestBtn').scrollIntoView({block:'center'}));
await page.waitForTimeout(300);
await page.screenshot({path:'/tmp/fenix-kaggle-desktop.png'});
await page.setViewportSize({width:390,height:844});
// fluxo até a faixa: resposta do Kaggle MOCKADA (SRT de prova), importação real
const srt='1\n00:00:00,000 --> 00:00:02,000\nPato Donald só queria um melzinho\n\n2\n00:00:02,200 --> 00:00:04,500\nVocê lembra desse desenho?\n';
const imported=await page.evaluate(t=>{window.__fenix.newProject('Prova legenda','9:16','720');
  const n=window.FenixKaggle.kaggleImportResultText(t,'fenix-narracao.srt');
  return{n,caps:window.__fenix.proj.captions.map(c=>c.text),
    status:document.getElementById('kaggleStatus').textContent}},srt);
console.log('IMPORTACAO_MOCK_KAGGLE',JSON.stringify(imported));
if(imported.n!==2)throw new Error('Legendas não entraram na faixa');
await page.screenshot({path:'/tmp/fenix-kaggle-celular.png'});
console.log('ERROS',JSON.stringify(errors));
if(errors.length)throw new Error('Erros de console: '+errors.join(' | '));
await browser.close();srv.close();
console.log('OK v23 legenda Kaggle (resposta do Kaggle mockada no teste)');
