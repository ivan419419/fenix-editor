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
await page.tap('[data-panel-btn="legenda"]');
await page.waitForTimeout(600);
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
