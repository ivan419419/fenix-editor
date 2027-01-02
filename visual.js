'use strict';
/* Fênix Editor v25 — reorganização visual + Modo Estúdio.
   Clean room: organização de editor moderno com identidade própria.
   Não altera importação/exportação: só move painéis existentes e
   adiciona biblioteca, guias e gavetas. */
(function(){
const $v=id=>document.getElementById(id);
const TITLES={midia:'Mídia',audio:'Áudio',texto:'Texto',legendas:'Legendas',efeitos:'Efeitos',filtros:'Filtros',ajustar:'Ajustar',mais:'Mais e Exportar'};
let sheetOpen=false,mode=localStorage.getItem('fenixEditorMode')||(innerWidth>=900?'estudio':'simples');

/* ---------- presets da tela inicial dentro de Modelos ---------- */
(function(){
  const slot=$v('homePresetsSlot');if(!slot)return;
  const h=[...document.querySelectorAll('#homeConfig h2')].find(x=>x.textContent.includes('Meus presets'));
  if(h){const nodes=[];let n=h;
    while(n&&!(n.tagName==='H2'&&n!==h)){nodes.push(n);n=n.nextElementSibling}
    nodes.forEach(x=>slot.appendChild(x));}
})();

/* ---------- ações da tela inicial ---------- */
const shortBtn=$v('homeShortBtn');
if(shortBtn)shortBtn.onclick=()=>{const c=$v('shortCreator');c.classList.toggle('hidden');
  if(!c.classList.contains('hidden'))c.scrollIntoView({behavior:'smooth',block:'start'})};
const impBtn=$v('homeImportBtn');
if(impBtn)impBtn.onclick=()=>{newProject('Meu vídeo');saveDraft();setPanel('midia');
  const b=$v('importBelowPreview');if(b)b.scrollIntoView({behavior:'smooth',block:'center'})};
const recBtnHome=$v('homeRecBtn');
if(recBtnHome)recBtnHome.onclick=()=>{newProject('Narração');saveDraft();setPanel('audio');
  const r=$v('recBtn');if(r)r.scrollIntoView({behavior:'smooth',block:'center'})};

/* ---------- estilo extra do texto: contorno, sombra, animação ---------- */
(function(){
  const card=$v('textCard');if(!card||$v('txtAnim'))return;
  const div=document.createElement('div');
  div.innerHTML=`<div class="grid3">
    <div><label for="txtAnim">Animação</label><select id="txtAnim">
      <option value="nenhuma">Nenhuma</option><option value="surgir">Surgir suave</option>
      <option value="subir">Subir</option><option value="pulsar">Pulsar</option></select></div>
    <div><label for="txtStrokeColor">Cor do contorno</label><input id="txtStrokeColor" type="color" value="#000000"></div>
    <div><label>&nbsp;</label><label><input id="txtStroke" type="checkbox" style="width:22px;height:22px;vertical-align:-5px"> Contorno</label>
    <label><input id="txtShadow" type="checkbox" checked style="width:22px;height:22px;vertical-align:-5px"> Sombra</label></div>
  </div>`;
  card.appendChild(div);
  const sync=()=>{if(!proj)return;const t=proj.text;
    $v('txtAnim').value=t.anim||'nenhuma';$v('txtStroke').checked=!!t.stroke;
    $v('txtStrokeColor').value=t.strokeColor||'#000000';$v('txtShadow').checked=t.shadow!==false};
  const apply=()=>{if(!proj)return;proj.text.anim=$v('txtAnim').value;
    proj.text.stroke=$v('txtStroke').checked;proj.text.strokeColor=$v('txtStrokeColor').value;
    proj.text.shadow=$v('txtShadow').checked;saveDraft();previewSelected()};
  ['txtAnim','txtStroke','txtStrokeColor','txtShadow'].forEach(id=>$v(id).addEventListener('change',apply));
  setInterval(sync,1500);
})();

/* ---------- guias de área segura + tela cheia + tempo ---------- */
(function(){
  const wrap=document.querySelector('.stageWrap');if(!wrap||$v('safeGuides'))return;
  const g=document.createElement('div');g.id='safeGuides';g.className='hidden';
  g.innerHTML='<span class="sgTop">área segura</span><span class="sgSide">botões do app</span><span class="sgBottom">legenda do app</span>';
  wrap.appendChild(g);
  const bar=document.createElement('div');bar.className='row';bar.style.marginTop='10px';
  bar.innerHTML=`<button type="button" id="guidesBtn" class="ghost">▦ Guias</button>
    <button type="button" id="fsBtn" class="ghost">⛶ Tela cheia</button>
    <button type="button" id="modeBtn" class="ghost"></button>`;
  const playRow=$v('playRow');playRow.parentNode.insertBefore(bar,playRow.nextSibling);
  const time=document.createElement('p');time.id='previewTime';time.className='hint';
  time.style.cssText='text-align:center;font-weight:900;margin:8px 0 0';
  bar.parentNode.insertBefore(time,bar);
  $v('guidesBtn').onclick=()=>{g.classList.toggle('hidden');
    $v('guidesBtn').textContent=g.classList.contains('hidden')?'▦ Guias':'▦ Guias ligadas'};
  $v('fsBtn').onclick=()=>{const el=document.querySelector('.previewCard');
    if(document.fullscreenElement)document.exitFullscreen();
    else if(el.requestFullscreen)el.requestFullscreen().catch(()=>{})};
  const modeLabel=()=>{$v('modeBtn').textContent=mode==='estudio'?'🎛 Modo Estúdio':'✨ Modo Simples'};
  $v('modeBtn').onclick=()=>{mode=mode==='estudio'?'simples':'estudio';
    localStorage.setItem('fenixEditorMode',mode);applyMode();
modeLabel()};
  modeLabel();
  setInterval(()=>{if(!proj)return;
    time.textContent='⏱ '+fmtClock(playheadT)+' / '+fmtClock(totalDur())+' · '+proj.ratio;
  },300);
})();

/* ---------- biblioteca (coluna esquerda no Estúdio) ---------- */
function buildLibrary(){
  let lib=$v('libraryCard');
  if(!lib){
    lib=document.createElement('section');lib.className='card';lib.id='libraryCard';
    lib.innerHTML=`<h2>📚 Biblioteca</h2>
      <div class="libTabs">
        <button data-lib="midia" class="on">Mídia</button><button data-lib="audio">Áudio</button>
        <button data-lib="texto">Texto</button><button data-lib="legendas">Legendas</button>
        <button data-lib="efeitos">Efeitos</button><button data-lib="modelos">Modelos</button>
        <button data-lib="recentes">Recentes</button>
      </div><div id="libraryBody"></div>`;
    const grid=document.querySelector('.edGrid');
    grid.insertBefore(lib,grid.firstChild);
    lib.querySelectorAll('[data-lib]').forEach(b=>b.onclick=()=>{
      lib.querySelectorAll('[data-lib]').forEach(x=>x.classList.toggle('on',x===b));
      renderLibrary(b.dataset.lib)});
  }
  renderLibrary(lib.querySelector('[data-lib].on')?.dataset.lib||'midia');
}
function renderLibrary(tab){
  const body=$v('libraryBody');if(!body||!proj)return;
  if(tab==='midia'){
    const items=proj.clips.map((c,i)=>{
      const th=files.get(c.id)?.thumb;
      return `<div class="libItem">${th?`<img alt="" src="${th}">`:'<div class="libThumb">🎬</div>'}
        <div class="libMeta"><b>${i+1}. ${esc(c.name)}</b><span>${fmt(clipDur(c))}</span></div>
        <button data-lib-sel="${c.id}" title="Selecionar">＋</button></div>`}).join('');
    body.innerHTML=(items||'<p class="hint">Nenhuma mídia ainda.</p>')+
      '<label class="fileBtn primary importAlways" for="fileInput">＋ Importar da galeria</label>';
    body.querySelectorAll('[data-lib-sel]').forEach(b=>b.onclick=()=>{
      selectedId=b.dataset.libSel;refreshUI();previewSelected()});
    if(typeof bindImportButtons==='function')bindImportButtons(body);
    return;
  }
  if(tab==='recentes'){
    let all=[];try{all=JSON.parse(localStorage.getItem('fenixEditorProjects')||'[]')}catch(e){}
    body.innerHTML=all.length?all.map(p=>`<div class="libItem"><div class="libThumb">🎬</div>
      <div class="libMeta"><b>${esc(p.name)}</b><span>${p.ratio} · ${p.clips.length} clipe(s) · ${new Date(p.updated).toLocaleDateString('pt-BR')}</span></div>
      <button data-lib-open="${p.id}" title="Abrir">＋</button></div>`).join('')
      :'<p class="hint">Nenhum projeto recente.</p>';
    body.querySelectorAll('[data-lib-open]').forEach(b=>b.onclick=()=>{
      const p=all.find(x=>x.id===b.dataset.libOpen);if(p)openProject(p)});
    return;
  }
  const panel={audio:'audio',texto:'texto',legendas:'legendas',efeitos:'efeitos',modelos:'midia'}[tab]||'midia';
  body.innerHTML=`<p class="hint">Abre a ferramenta no inspetor.</p>
    <button class="gold" id="libGo">Abrir ${TITLES[panel]}</button>`;
  $v('libGo').onclick=()=>setPanel(panel);
}

/* ---------- modo Estúdio / Simples ---------- */
function applyMode(){
  document.body.classList.toggle('studio',mode==='estudio');
  document.body.classList.toggle('simple',mode!=='estudio');
  const tl=$v('timelineCard'),grid=document.querySelector('.edGrid');
  if(mode==='estudio'&&innerWidth>=900){buildLibrary();if(tl&&grid&&tl.parentNode!==grid)grid.appendChild(tl)}
  else if(tl&&grid&&tl.parentNode===grid){const col=grid.querySelector(':scope>div');if(col)col.insertBefore(tl,col.firstChild)}
  const lib=$v('libraryCard');if(lib)lib.classList.toggle('hidden',mode!=='estudio');
  window.setPanel(activePanel||'ajustar');
}

/* ---------- gaveta / inspetor ---------- */
const sheetBox=document.createElement('div');sheetBox.id='sheetBox';
document.body.appendChild(sheetBox);
const placeholders=new Map();
function returnCards(){
  [...sheetBox.children].forEach(el=>{
    const ph=placeholders.get(el);
    if(ph&&ph.parentNode)ph.parentNode.insertBefore(el,ph);
    el.classList.remove('sheetOn')});
}
window.setPanel=function(name,fromClick){
  if(name==='exportar')name='mais';
  if(name==='cortar'||name==='filtro')name=name==='cortar'?'ajustar':'filtros';
  if(name==='legenda')name='legendas';
  activePanel=name;
  document.querySelectorAll('[data-panel-btn]').forEach(b=>
    b.classList.toggle('on',b.dataset.panelBtn===name));
  const mobile=innerWidth<900;
  returnCards();
  document.querySelectorAll('[data-panel]').forEach(el=>{
    const on=el.dataset.panel.split(' ').includes(name);
    el.classList.toggle('panelOff',!on);
  });
  if(mobile&&(fromClick||sheetOpen)){
    sheetOpen=true;document.body.classList.add('sheetOpen');
    const t=$v('sheetTitle');if(t)t.textContent=TITLES[name]||'Ferramenta';
    const cards=[...document.querySelectorAll('[data-panel]')]
      .filter(el=>el.dataset.panel.split(' ').includes(name))
      .sort((a,b)=>(b.id==='exportCard')-(a.id==='exportCard'));
    cards.forEach(el=>{
      if(!placeholders.has(el)){const ph=document.createComment('panel');
        el.parentNode.insertBefore(ph,el);placeholders.set(el,ph)}
      el.classList.add('sheetOn');sheetBox.appendChild(el)});
    sheetBox.scrollTop=0;
  }
  if(!mobile){sheetOpen=false;document.body.classList.remove('sheetOpen')}
};
try{setPanel=window.setPanel}catch(e){}
document.querySelectorAll('[data-panel-btn]').forEach(b=>{
  b.onclick=()=>window.setPanel(b.dataset.panelBtn,true)});
const closeBtn=$v('sheetClose');
if(closeBtn)closeBtn.onclick=()=>{sheetOpen=false;returnCards();
  document.body.classList.remove('sheetOpen');
  document.querySelectorAll('[data-panel-btn]').forEach(b=>b.classList.remove('on'))};
const exportTop=$v('exportTopBtn');
if(exportTop){const old=exportTop.onclick;
  exportTop.onclick=()=>{window.setPanel('mais');
    const c=$v('exportCard');if(c)c.scrollIntoView({behavior:'smooth'});
    if(typeof doExport==='function')doExport()}}
addEventListener('resize',()=>{if(innerWidth>=900){sheetOpen=false;
  document.body.classList.remove('sheetOpen')}});

/* técnicos escondidos: Kaggle/cortes/silêncio/portátil em detalhes */
(function(){
  const cap=$v('captionCard');
  if(cap&&!$v('kaggleDetails')){
    const h=[...cap.querySelectorAll('h3,h2')].find(x=>/kaggle/i.test(x.textContent));
    if(h){const det=document.createElement('details');det.id='kaggleDetails';
      det.innerHTML='<summary>🤖 Legenda automática com IA (Kaggle)</summary>';
      h.parentNode.insertBefore(det,h);
      let n=h;const nodes=[];
      while(n&&!n.matches('#srtExport')&&!(n.classList&&n.classList.contains('row')&&n.querySelector('#srtExport'))){
        nodes.push(n);n=n.nextElementSibling}
      nodes.forEach(x=>det.appendChild(x));}
  }
})();

applyMode();
let _libCount=-1;
setInterval(()=>{const n=proj?proj.clips.length:-1;
  if(n!==_libCount){_libCount=n;if(mode==='estudio'&&proj)buildLibrary()}},800);
window.__fenixVisual={get mode(){return mode},get sheetOpen(){return sheetOpen},
  setPanel:window.setPanel,applyMode};
})();
