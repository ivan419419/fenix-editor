'use strict';
/* Fênix Editor — legenda automática via Kaggle (Whisper), cadastro único.
   O token fica SÓ neste aparelho (localStorage do navegador/PWA) e só é
   enviado para a API do Kaggle no teste de conexão. Nunca vai para o código,
   para o projeto nem para outro servidor.
   Limite real: a API do Kaggle não libera CORS para o navegador disparar
   upload/execução direto daqui. Então o fluxo honesto é: o Fênix prepara o
   pacote (áudio renomeado + caderno pronto + instruções), Ivan sobe com um
   toque no Kaggle, roda, baixa o .srt e importa aqui — a importação entra
   direto na faixa LEGENDA editável. */
const KAGGLE_TOKEN_KEY='fenixKaggleToken';
const KAGGLE_USER_KEY='fenixKaggleUser';
let kaggleAudioFile=null,kaggleCancel=false;
function kaggleToken(){try{return localStorage.getItem(KAGGLE_TOKEN_KEY)||''}catch(e){return ''}}
function kaggleUser(){try{return localStorage.getItem(KAGGLE_USER_KEY)||''}catch(e){return ''}}
function kaggleSetStatus(t){for(const id of ['kaggleStatus','kaggleTestStatus']){const el=$(id);if(el)el.textContent=t}}
function kaggleSyncUI(){
  const has=!!kaggleToken();
  const info=$('kaggleInfo');
  if(info)info.textContent=has
    ?`✅ Kaggle cadastrado neste aparelho${kaggleUser()?' ('+kaggleUser()+')':''}. Abrir o editor não pede conta nem senha.`
    :'Nenhum token cadastrado ainda. Cadastre uma vez e o editor lembra neste aparelho.';
  const inp=$('kaggleTokenInput');if(inp&&has)inp.placeholder='Token já cadastrado (cole outro para trocar)';
}
function kaggleSaveToken(){
  const inp=$('kaggleTokenInput'),userInp=$('kaggleUserInput');
  const tok=(inp?.value||'').trim();
  if(!tok){kaggleSetStatus('Cole o token do Kaggle no campo antes de salvar.');return}
  try{
    localStorage.setItem(KAGGLE_TOKEN_KEY,tok);
    const u=(userInp?.value||'').trim();if(u)localStorage.setItem(KAGGLE_USER_KEY,u);
  }catch(e){kaggleSetStatus('O navegador não deixou guardar neste aparelho: '+e.message);return}
  if(inp)inp.value='';
  kaggleSyncUI();
  kaggleSetStatus('Token guardado só neste aparelho. Da próxima vez que abrir o editor, já está cadastrado.');
}
function kaggleRemoveToken(){
  try{localStorage.removeItem(KAGGLE_TOKEN_KEY);localStorage.removeItem(KAGGLE_USER_KEY)}catch(e){}
  kaggleSyncUI();kaggleSetStatus('Token removido deste aparelho.');
}
async function kaggleTestConnection(timeoutMs){
  const btn=$('kaggleTestBtn');
  const typed=($('kaggleTokenInput')?.value||'').trim();
  const tok=typed||kaggleToken();
  if(!tok){kaggleSetStatus('Cadastre o token primeiro: cole no campo acima e toque em Salvar cadastro.');return 'sem-token'}
  if(btn&&btn.disabled)return 'ja-testando';
  const oldText=btn?btn.textContent:'';
  if(btn){btn.disabled=true;btn.textContent='⏳ Testando…';btn.setAttribute('aria-busy','true')}
  kaggleSetStatus('⏳ Testando a conexão com o Kaggle…');
  const ctrl=(typeof AbortController!=='undefined')?new AbortController():null;
  const limit=(typeof timeoutMs==='number'&&timeoutMs>0)?timeoutMs:8000;
  const timer=ctrl?setTimeout(()=>ctrl.abort(),limit):null;
  try{
    const res=await fetch('https://www.kaggle.com/api/v1/datasets/list?pageSize=1',{
      headers:{Authorization:'Bearer '+tok},
      signal:ctrl?ctrl.signal:undefined});
    if(res.status===401||res.status===403){
      kaggleSetStatus('⚠️ O Kaggle recusou o token (vencido ou revogado). Gere um novo em kaggle.com → Settings → API e cole aqui para trocar.');
      return 'recusado';
    }
    if(res.ok){kaggleSetStatus('✅ Conexão com o Kaggle funcionando.');return 'ok'}
    kaggleSetStatus('O Kaggle respondeu HTTP '+res.status+'. Tente de novo em instantes.');
    return 'http-'+res.status;
  }catch(e){
    if(e&&(e.name==='AbortError'||e.name==='TimeoutError')){
      kaggleSetStatus('⏱️ O Kaggle não respondeu em '+Math.max(1,Math.round(limit/1000))+'s, então parei o teste. Isso não prova token inválido; o cadastro continua guardado. Confira a internet e tente de novo.');
      return 'timeout';
    }
    /* CORS: o navegador bloqueia a leitura da resposta da API do Kaggle.
       Isso não prova token inválido; o cadastro continua guardado. */
    kaggleSetStatus('O navegador bloqueou a leitura da resposta do Kaggle (limite CORS da API deles), então não deu para confirmar daqui. Isso NÃO quer dizer token inválido. O cadastro continua guardado neste aparelho; a confirmação real é ao rodar o caderno no Kaggle.');
    return 'cors';
  }finally{
    if(timer)clearTimeout(timer);
    if(btn){btn.disabled=false;btn.textContent=oldText||'Testar conexão';btn.removeAttribute('aria-busy')}
  }
}
function kaggleDownload(blob,name){
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);
}
async function kagglePreparePackage(){
  if(!kaggleAudioFile){kaggleSetStatus('Escolha o áudio/vídeo da narração primeiro.');return}
  kaggleCancel=false;
  const prog=$('kaggleProgress'),bar=$('kaggleBar'),label=$('kaggleStage');
  const step=(pct,text)=>{if(prog)prog.classList.remove('hidden');if(bar)bar.style.width=pct+'%';if(label)label.textContent=text};
  step(20,'Preparando o áudio…');
  const ext=(kaggleAudioFile.name.split('.').pop()||'mp4').toLowerCase();
  kaggleDownload(kaggleAudioFile,'fenix-narracao.'+ext);
  if(kaggleCancel){step(0,'Cancelado.');return}
  step(55,'Baixando o caderno pronto do Whisper…');
  try{
    const nb=await fetch('kaggle/01-transcrever-whisper.ipynb');
    if(nb.ok)kaggleDownload(await nb.blob(),'fenix-legenda-whisper.ipynb');
  }catch(e){/* caderno também está no repo; segue com as instruções */}
  if(kaggleCancel){step(0,'Cancelado.');return}
  step(85,'Gerando as instruções…');
  const instr=[
    'Fênix Editor — legenda automática no Kaggle',
    '',
    '1. Entre em kaggle.com (já cadastrado, sem pedir senha de novo no editor).',
    '2. Code → New Notebook → File → Import Notebook → fenix-legenda-whisper.ipynb',
    '3. Add Data → Upload → fenix-narracao.'+ext+' (dataset privado).',
    '4. Run All. O Whisper transcreve em pt-BR e gera fenix-narracao.srt.',
    '5. Baixe o .srt e volte ao Fênix: Legendas → "Importar resultado do Kaggle".',
    '',
    'Limites honestos: sessão do Kaggle tem teto de horas; o arquivo fica',
    'temporariamente nos servidores do Kaggle — não envie material sensível.',
  ].join('\n');
  kaggleDownload(new Blob([instr],{type:'text/plain'}),'fenix-legenda-instrucoes.txt');
  step(100,'Pacote pronto: áudio + caderno + instruções baixados.');
  kaggleSetStatus('Pacote pronto. Um toque seu no Kaggle roda o Whisper; depois importe o .srt aqui e ele entra direto na faixa LEGENDA.');
}
function kaggleImportResultText(text,name){
  const caps=parseCaptions(text,name||'resultado.srt');
  if(!caps.length){kaggleSetStatus('Não achei legendas válidas nesse arquivo.');return 0}
  mutate(()=>{proj.captions=caps;selectedCapId=caps[0].id});
  if(typeof syncCaptionUI==='function')syncCaptionUI();
  if(typeof previewCaption==='function')previewCaption();
  kaggleSetStatus(`✅ ${caps.length} legenda(s) do Kaggle entraram na faixa LEGENDA. Confira e edite na prévia.`);
  return caps.length;
}
function kaggleInit(){
  if(!$('kaggleCard'))return;
  kaggleSyncUI();
  const userInp=$('kaggleUserInput');if(userInp&&kaggleUser())userInp.value=kaggleUser();
  $('kaggleSaveBtn')?.addEventListener('click',kaggleSaveToken);
  $('kaggleTestBtn')?.addEventListener('click',kaggleTestConnection);
  $('kaggleRemoveBtn')?.addEventListener('click',kaggleRemoveToken);
  $('kaggleAudioInput')?.addEventListener('change',e=>{
    kaggleAudioFile=e.target.files[0]||null;e.target.value='';
    kaggleSetStatus(kaggleAudioFile?('Áudio escolhido: '+kaggleAudioFile.name):'Nenhum áudio escolhido.');
  });
  $('kagglePrepareBtn')?.addEventListener('click',kagglePreparePackage);
  $('kaggleCancelBtn')?.addEventListener('click',()=>{kaggleCancel=true;kaggleSetStatus('Cancelado.')});
  $('kaggleResultInput')?.addEventListener('change',async e=>{
    const f=e.target.files[0];e.target.value='';if(!f)return;
    try{kaggleImportResultText(await f.text(),f.name)}
    catch(err){kaggleSetStatus('Erro ao ler o resultado: '+err.message)}
  });
}
window.FenixKaggle={kaggleToken,kaggleSaveToken,kaggleRemoveToken,kaggleTestConnection,
  kagglePreparePackage,kaggleImportResultText,kaggleSyncUI,
  get audioFile(){return kaggleAudioFile},set audioFile(f){kaggleAudioFile=f}};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',kaggleInit);
else kaggleInit();
