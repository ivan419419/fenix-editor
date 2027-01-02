'use strict';
const $=id=>document.getElementById(id);
/* Utilitários usados pela importação ficam NESTE arquivo, definidos cedo:
   importar da galeria não pode depender de extras.js (arquivo posterior)
   ter carregado sem erro. */
function fmtBytes(bytes){const n=Number(bytes)||0;
  if(n<1024)return n+' B';
  const units=['KB','MB','GB'];let v=n/1024,i=0;
  while(v>=1024&&i<units.length-1){v/=1024;i++}
  return v.toLocaleString('pt-BR',{minimumFractionDigits:v<10?1:0,maximumFractionDigits:v<10?1:2})+' '+units[i]}
function ensurePreset(){if(!proj)return;if(!proj.clipDefaults)proj.clipDefaults={filter:'nenhum',transition:'corte',speed:1,volume:1};if(proj.preset===undefined)proj.preset=''}
const stage=$('stage'),ctx=stage.getContext('2d'),player=$('player'),musicEl=$('music');
const DIMS={'9:16':{720:[720,1280],1080:[1080,1920]},'16:9':{720:[1280,720],1080:[1920,1080]},'1:1':{720:[720,720],1080:[1080,1080]},'4:5':{720:[720,900],1080:[1080,1350]}};
const FILTERS={nenhum:'none',quente:'sepia(.45) saturate(1.5) hue-rotate(-12deg)',frio:'saturate(1.1) hue-rotate(18deg) brightness(1.05)',retro:'sepia(.7) contrast(1.1) brightness(.95)',pb:'grayscale(1) contrast(1.1)',neon:'saturate(2.2) contrast(1.25)',fenix:'sepia(.35) saturate(1.9) hue-rotate(-18deg) contrast(1.15)'};
const FILTER_NAMES={nenhum:'Nenhum',quente:'Quente',frio:'Frio',retro:'Retrô',pb:'Preto e branco',neon:'Neon',fenix:'Fênix 🔥'};
let W=720,H=1280,seq=0,playing=false,paused=false,stopFlag=false,exporting=false,cancelExport=false;
let exportStartAt=0,exportStageLabel='',exportPctShown=0;
let files=new Map(); // clipId -> {file,url,thumb}
let musicFile=null;  // {file,url}
let selectedId=null,selectedCapId=null,undoStack=[],redoStack=[],lastExportBlob=null,lastExportName='';
let playheadT=0,tlZoom=1,activePanel='cortar';
let proj=null;
const FONTS={system:'system-ui,Arial,sans-serif',verdana:'Verdana,Geneva,sans-serif',trebuchet:'"Trebuchet MS",Arial,sans-serif',georgia:'Georgia,serif',impacto:'Impact,"Arial Black",sans-serif'};
const fontStack=()=>FONTS[proj?.fontFamily]||FONTS.system;
const PROFILE_KEY='fenixEditorProfile';
const PROFILE_DEFAULT={ratio:'9:16',quality:'720',fontFamily:'system',captionPos:'bottom',captionColor:'#ffffff',captionBg:'#000000',captionBgOn:true,captionSize:44,captionHighlightOn:false,captionHighlightColor:'#ffc233',captionHighlightMode:'palavra',musicVolume:.35,filter:'nenhum',silenceAutoDetect:false,silenceAutoApply:false,silenceThresholdDb:-35,silenceMinDur:.6,silenceMargin:.1,intro:{enabled:false,text:'Fênix Blast apresenta',duration:2},outro:{enabled:false,text:'Até o próximo vídeo',duration:2},cta:{enabled:false,text:'Se inscreva para continuar aprendendo',duration:3}};
function loadProfile(){try{const p=JSON.parse(localStorage.getItem(PROFILE_KEY)||'{}');
  const pf={...PROFILE_DEFAULT,...p,intro:{...PROFILE_DEFAULT.intro,...(p.intro||{})},outro:{...PROFILE_DEFAULT.outro,...(p.outro||{})},cta:{...PROFILE_DEFAULT.cta,...(p.cta||{})}};
  pf.silenceAutoDetect=!!pf.silenceAutoDetect;pf.silenceAutoApply=!!pf.silenceAutoApply;
  pf.silenceThresholdDb=Math.max(-60,Math.min(-15,+pf.silenceThresholdDb||-35));
  pf.silenceMinDur=Math.max(.3,Math.min(5,+pf.silenceMinDur||.6));
  pf.silenceMargin=Math.max(0,Math.min(1,+pf.silenceMargin||0));
  return pf}catch(e){return JSON.parse(JSON.stringify(PROFILE_DEFAULT))}}
function saveProfile(p){try{localStorage.setItem(PROFILE_KEY,JSON.stringify(p))}catch(e){}}
function ensureCards(){if(!proj)return;const pf=loadProfile();
  if(!proj.intro)proj.intro={...pf.intro};if(!proj.outro)proj.outro={...pf.outro};
  if(!proj.cta)proj.cta={...pf.cta};
  if(!proj.fontFamily)proj.fontFamily=pf.fontFamily||'system'}
const introDur=()=>proj?.intro?.enabled?Math.max(0,+proj.intro.duration||0):0;
const outroDur=()=>proj?.outro?.enabled?Math.max(0,+proj.outro.duration||0):0;
const sequenceDur=()=>introDur()+totalDur()+outroDur();
const fmt=s=>(Math.round(s*10)/10).toString().replace('.',',')+'s';
const esc=s=>String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const clipDur=c=>Math.max(0,(c.end-c.start)/(c.speed||1));
const mainDur=()=>proj?proj.clips.reduce((a,c)=>a+clipDur(c),0):0;
const totalDur=()=>proj?Math.max(mainDur(),typeof tracksEnd==='function'?tracksEnd():0):0;
const selClip=()=>proj?proj.clips.find(c=>c.id===selectedId):null;
const isFoto=c=>c&&(c.kind==='foto'||c.kind==='image'||c.kind==='auto');
const clipReady=c=>!!c&&(files.has(c.id)||!!c.autoScene);
function ensureClipFx(c){if(!c)return c;if(!c.kind)c.kind='video';
  c.rotate=[0,90,180,270].includes(+c.rotate)?+c.rotate:0;c.flipH=!!c.flipH;c.flipV=!!c.flipV;
  c.zoom=Math.max(1,Math.min(3,+c.zoom||1));c.panX=Math.max(-50,Math.min(50,+c.panX||0));c.panY=Math.max(-50,Math.min(50,+c.panY||0));
  c.adjust={brightness:100,contrast:100,saturation:100,temperature:0,...(c.adjust||{})};
  ['brightness','contrast','saturation'].forEach(k=>c.adjust[k]=Math.max(0,Math.min(200,+c.adjust[k]||100)));
  c.adjust.temperature=Math.max(-100,Math.min(100,+c.adjust.temperature||0));return c}
function clipFilterCss(c){ensureClipFx(c);const a=c.adjust,base=FILTERS[c.filter||'nenhum']||'none';
  const temp=a.temperature>0?`sepia(${(a.temperature/100*.55).toFixed(2)}) hue-rotate(${(-a.temperature*.12).toFixed(1)}deg)`
    :a.temperature<0?`hue-rotate(${(-a.temperature*.25).toFixed(1)}deg) saturate(${(1-a.temperature/100*.15).toFixed(2)})`:'';
  return [base==='none'?'':base,`brightness(${a.brightness/100})`,`contrast(${a.contrast/100})`,`saturate(${a.saturation/100})`,temp].filter(Boolean).join(' ')||'none'}

function newProject(name,ratio,quality,tpl){
  const pf=loadProfile();
  proj={id:'p'+Date.now(),name:name||'Meu vídeo',ratio:ratio||pf.ratio,quality:quality||pf.quality,updated:Date.now(),clips:[],fontFamily:pf.fontFamily,
    intro:{...pf.intro},outro:{...pf.outro},
    text:{value:'',start:0,end:0,pos:tpl==='youtube'?'top':'bottom',x:.5,y:tpl==='youtube'?.14:.86,size:54,color:'#ffffff',bg:'#000000',bgOn:true},
    music:{name:'',volume:pf.musicVolume,fadeIn:1,fadeOut:1.5},captions:[],captionStyle:{size:pf.captionSize,color:pf.captionColor,bg:pf.captionBg,bgOn:pf.captionBgOn,pos:pf.captionPos,highlightOn:!!pf.captionHighlightOn,highlightColor:pf.captionHighlightColor||'#ffc233',highlightMode:pf.captionHighlightMode||'palavra'},cta:{...pf.cta},preset:'',clipDefaults:{filter:pf.filter,transition:'corte',speed:1,volume:1}};
  files=new Map();musicFile=null;selectedId=null;undoStack=[];redoStack=[];playheadT=0;tlZoom=1;$('tlZoomLabel').textContent='1x';
  if(typeof ensureTracks==='function')ensureTracks();
  applyDims();syncTextUI();syncMusicUI();syncCaptionUI();syncCardsUI();show('editor');refreshUI();drawPlaceholder();
  $('status').textContent='Projeto criado. Toque em Mídia ou no botão da prévia para importar.';const _fb=$('importFeedback');if(_fb)_fb.textContent='';
}
function applyDims(){[W,H]=DIMS[proj.ratio][proj.quality];stage.width=W;stage.height=H;stage.style.aspectRatio=W+'/'+H;
  stage.classList.toggle('wide',W>H);if(W>H)stage.style.width='min(100%,560px)';else stage.style.width='min(100%,420px)';
  $('projMeta').textContent=`${proj.ratio} · ${proj.quality}p · ${W}×${H} · rascunho salvo neste aparelho`;
  $('expDims').textContent=`${W}×${H}`;$('projName').value=proj.name;}
function show(which){['home','new','editor'].forEach(s=>$(s+'Screen').classList.toggle('hidden',s!==which));
  document.body.classList.toggle('editing',which==='editor');window.scrollTo(0,0)}
function setPanel(name){activePanel=name;
  document.querySelectorAll('[data-panel-btn]').forEach(b=>b.classList.toggle('on',b.dataset.panelBtn===name));
  document.querySelectorAll('[data-panel]').forEach(el=>el.classList.toggle('panelOff',!el.dataset.panel.split(' ').includes(name)));}
document.querySelectorAll('[data-panel-btn]').forEach(b=>b.onclick=()=>{setPanel(b.dataset.panelBtn);
  /* Exportar vai direto ao cartão de exportação: o primeiro cartão do painel
     é Abertura/CTA, e parar nele escondia o botão de exportar (relato do Ivan). */
  const el=b.dataset.panelBtn==='exportar'?$('exportCard'):document.querySelector(`[data-panel~="${b.dataset.panelBtn}"]`);
  if(el)el.scrollIntoView({behavior:'smooth',block:'start'})});
function snapshot(){if(!proj)return;undoStack.push(JSON.stringify(proj));if(undoStack.length>30)undoStack.shift();redoStack=[];syncUndoBtns()}
function syncUndoBtns(){$('undoBtn').disabled=!undoStack.length;const r=$('redoBtn');if(r)r.disabled=!redoStack.length}
function restoreSnap(s){proj=JSON.parse(s);ensureCaptions();ensurePreset();ensureCards();if(typeof ensureTracks==='function')ensureTracks();
  if(!proj.clips.find(c=>c.id===selectedId))selectedId=proj.clips[0]?.id||null;
  applyDims();syncTextUI();syncMusicUI();syncCaptionUI();syncCardsUI();saveDraft();refreshUI();previewSelected();syncUndoBtns()}
function saveDraft(){if(!proj)return;if(typeof ensureTracks==='function')ensureTracks();proj.updated=Date.now();
  try{const all=JSON.parse(localStorage.getItem('fenixEditorProjects')||'[]').filter(p=>p.id!==proj.id);
  all.unshift(proj);localStorage.setItem('fenixEditorProjects',JSON.stringify(all.slice(0,12)))}catch(e){}}
function mutate(fn){snapshot();fn();saveDraft();refreshUI()}

/* ---------- tela inicial ---------- */
function renderRecent(){
  let all=[];try{all=JSON.parse(localStorage.getItem('fenixEditorProjects')||'[]')}catch(e){}
  const box=$('recentList');
  if(!all.length){box.innerHTML='<p class="hint">Nenhum projeto salvo ainda.</p>';return}
  box.innerHTML='';
  all.forEach(p=>{
    const d=document.createElement('div');d.className='proj';
    const durP=(p.clips||[]).reduce((a,c)=>a+Math.max(0,(c.end-c.start)/(c.speed||1)),0);
    d.innerHTML=`<div class="projThumb" aria-hidden="true">🎬</div><div class="projBody"><b>${esc(p.name)}</b><div class="meta">${p.ratio} · ${p.quality}p · ${p.clips.length} clipe(s) · ${fmt(durP)} · ${new Date(p.updated).toLocaleString('pt-BR')}</div>
      <div class="row"><button class="gold" data-a="open">Abrir</button><button class="ghost" data-a="del">Apagar rascunho</button></div></div>`;
    d.querySelector('[data-a=open]').onclick=()=>openProject(p);
    d.querySelector('[data-a=del]').onclick=()=>{
      const rest=JSON.parse(localStorage.getItem('fenixEditorProjects')||'[]').filter(x=>x.id!==p.id);
      localStorage.setItem('fenixEditorProjects',JSON.stringify(rest));renderRecent();};
    box.appendChild(d);
  });
}
function openProject(p){
  proj=JSON.parse(JSON.stringify(p));files=new Map();musicFile=null;undoStack=[];redoStack=[];
  selectedId=proj.clips[0]?.id||null;
  ensureCaptions();ensurePreset();ensureCards();if(typeof ensureTracks==='function')ensureTracks();applyDims();syncTextUI();syncMusicUI();syncCaptionUI();syncCardsUI();show('editor');refreshUI();drawPlaceholder();
  playheadT=0;const faltam=reconnectState().filter(x=>!x.ok).length;
  $('status').textContent=!proj.clips.length?'Rascunho aberto, ainda sem vídeo. Toque no botão “＋ Importar vídeo da galeria” na prévia.'
    :faltam?'Rascunho aberto. Toque no botão dourado “Reconectar” na prévia, aqui mesmo, e selecione os vídeos pelo nome.'
    :'Rascunho aberto e pronto.';
}
$('newBtn').onclick=()=>{const pf=loadProfile();$('npRatio').value=pf.ratio;$('npQuality').value=pf.quality;updateNpDims();show('new')};
$('npBack').onclick=()=>{renderRecent();show('home')};
function updateNpDims(){const[r,q]=[$('npRatio').value,$('npQuality').value];const[w,h]=DIMS[r][q];
  $('npDims').textContent=`Exportação: ${w}×${h} (${r}, ${q}p)`}
['npRatio','npQuality'].forEach(id=>$(id).addEventListener('change',updateNpDims));
$('npCreate').onclick=()=>{newProject($('npName').value.trim(),$('npRatio').value,$('npQuality').value);saveDraft();promptImport()};
document.querySelectorAll('[data-tpl]').forEach(b=>b.onclick=()=>{
  const t=b.dataset.tpl;
  if(t==='tiktok')newProject('Vídeo vertical','9:16','720',t);
  if(t==='youtube')newProject('Vídeo YouTube','16:9','1080',t);
  if(t==='quadrado')newProject('Vídeo quadrado','1:1','720',t);
  saveDraft();promptImport();});
$('backBtn').onclick=()=>{stopPlayback();saveDraft();renderRecent();show('home')};
$('projName').addEventListener('input',e=>{proj.name=e.target.value;saveDraft()});
$('undoBtn').onclick=()=>{const s=undoStack.pop();if(!s)return;redoStack.push(JSON.stringify(proj));restoreSnap(s);$('status').textContent='Desfeito. Toque ↪ para refazer.'};
$('redoBtn').onclick=()=>{const s=redoStack.pop();if(!s)return;undoStack.push(JSON.stringify(proj));restoreSnap(s);$('status').textContent='Refeito.'};

/* ---------- desenho ---------- */
function roundRect(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function wrapLines(text,maxW){const words=text.split(/\s+/).filter(Boolean),lines=[];let line='';
  for(const w of words){const t=line?line+' '+w:w;if(ctx.measureText(t).width>maxW&&line){lines.push(line);line=w}else line=t}
  if(line)lines.push(line);return lines.slice(0,4)}
function drawPlaceholder(){
  const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#3b1450');g.addColorStop(.55,'#1c0f2b');g.addColorStop(1,'#0d0714');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.textAlign='center';
  ctx.fillStyle='#ffc233';ctx.font=`900 ${Math.round(W*.085)}px ${fontStack()}`;
  ctx.fillText('🔥 FÊNIX EDITOR',W/2,H*.44);
  ctx.fillStyle='#fff7ea';ctx.font=`700 ${Math.round(W*.045)}px ${fontStack()}`;
  wrapLines(proj?.clips?.some(c=>!files.has(c.id))?'Falta religar os vídeos do projeto':'Importe um vídeo para ver a prévia aqui',W*.82).forEach((l,i)=>ctx.fillText(l,W/2,H*.44+W*.09+i*W*.06));
  drawOverlayText(0);drawCaptionText(proj?.captions?.[0]?.start||0);
}
function drawCard(kind,progress=1){
  ensureCards();
  const card=kind==='intro'?proj.intro:proj.outro;
  const g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,'#2b0f3f');g.addColorStop(.55,'#160a24');g.addColorStop(1,'#09050f');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  const fade=Math.max(0,Math.min(1,progress*5,(1-progress)*5));
  ctx.save();ctx.globalAlpha=.25+.75*fade;ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle='#ff7a1a';ctx.beginPath();ctx.arc(W/2,H*.34,Math.min(W,H)*.16,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#ffc233';ctx.font=`900 ${Math.round(Math.min(W,H)*.18)}px ${fontStack()}`;
  ctx.fillText('🔥',W/2,H*.34);
  ctx.fillStyle='#fff7ea';const size=Math.max(34,Math.min(76,W*.085));
  ctx.font=`900 ${size}px ${fontStack()}`;
  const lines=wrapLines((card?.text||'').trim()||(kind==='intro'?'Fênix Blast apresenta':'Até o próximo vídeo'),W*.84);
  lines.forEach((l,i)=>ctx.fillText(l,W/2,H*.55+(i-(lines.length-1)/2)*size*1.2));
  ctx.fillStyle='#ffc233';ctx.font=`800 ${Math.max(20,W*.035)}px ${fontStack()}`;
  ctx.fillText(kind==='intro'?'FÊNIX BLAST':'FÊNIX EDITOR',W/2,H*.78);
  ctx.restore();
}
function syncCardsUI(){ensureCards();if(!proj)return;
  $('introOn').checked=!!proj.intro.enabled;$('introText').value=proj.intro.text||'';$('introDur').value=proj.intro.duration||2;
  $('outroOn').checked=!!proj.outro.enabled;$('outroText').value=proj.outro.text||'';$('outroDur').value=proj.outro.duration||2;
  $('cardsInfo').textContent=`Abertura ${proj.intro.enabled?fmt(introDur()):'desligada'} · clipes ${fmt(totalDur())} · encerramento ${proj.outro.enabled?fmt(outroDur()):'desligado'} · total ${fmt(sequenceDur())}.`;
  syncCtaUI();
}
function syncCtaUI(){ensureCards();if(!proj)return;const cta=proj.cta;
  const set=(id,v)=>{const el=$(id);if(el&&el.value!==String(v))el.value=v};
  $('ctaOn').checked=!!cta.enabled;set('ctaText',cta.text||'');set('ctaDur',cta.duration||3);
  $('ctaInfo').textContent=cta.enabled
    ?`📣 “${cta.text}” aparece nos últimos ${fmt(Math.max(.5,+cta.duration||3))} dos clipes.`
    :'Chamada desligada. Ligue ou toque num preset para aparecer no fim do vídeo.';
}
function drawCaptionText(globalT){
  const caps=proj?.captions||[];const c=caps.find(x=>globalT>=x.start&&globalT<x.end);
  if(!c||!c.text.trim())return;
  const st=proj.captionStyle||{size:44,color:'#ffffff',bg:'#000000',bgOn:true,pos:'bottom'};
  const size=st.size*(W/720);ctx.font=`800 ${size}px ${fontStack()}`;ctx.textAlign='center';ctx.textBaseline='middle';
  const lines=wrapLines(c.text,W*.86),lh=size*1.18,blockH=lines.length*lh+size*.5;
  let cy=st.pos==='top'?H*.09+blockH/2:st.pos==='center'?H/2:H*.93-blockH/2;
  if(st.bgOn){const w=Math.min(W*.94,Math.max(...lines.map(l=>ctx.measureText(l).width))+size*.8);
    ctx.save();ctx.globalAlpha=.68;ctx.fillStyle=st.bg;roundRect(W/2-w/2,cy-blockH/2,w,blockH,size*.4);ctx.fill();ctx.restore()}
  ctx.shadowColor='#000c';ctx.shadowBlur=8;ctx.shadowOffsetY=3;
  if(!st.highlightOn){
    ctx.fillStyle=st.color;
    lines.forEach((l,i)=>ctx.fillText(l,W/2,cy-blockH/2+size*.25+lh*(i+.5)));
  }else{
    /* Destaque: 'palavra' acende a palavra do momento (progresso dentro da
       legenda); 'frase' acende a legenda inteira. Cor configurável. */
    const hl=st.highlightColor||'#ffc233';
    const totalWords=lines.reduce((a,l)=>a+l.split(/\s+/).filter(Boolean).length,0);
    const prog=c.end>c.start?Math.max(0,Math.min(.999,(globalT-c.start)/(c.end-c.start))):0;
    const atual=Math.floor(prog*totalWords);
    const spaceW=ctx.measureText(' ').width;
    let wi=0;
    lines.forEach((l,i)=>{
      const words=l.split(/\s+/).filter(Boolean);
      const widths=words.map(w=>ctx.measureText(w).width);
      const lineW=widths.reduce((a,w)=>a+w,0)+spaceW*Math.max(0,words.length-1);
      let x=W/2-lineW/2;const y=cy-blockH/2+size*.25+lh*(i+.5);
      ctx.textAlign='left';
      words.forEach((w,k)=>{
        const acesa=st.highlightMode==='frase'||wi===atual;
        if(acesa&&st.highlightMode!=='frase'){
          ctx.save();ctx.shadowBlur=0;ctx.shadowOffsetY=0;ctx.globalAlpha=.92;ctx.fillStyle=hl;
          roundRect(x-size*.14,y-size*.52,widths[k]+size*.28,size*1.04,size*.3);ctx.fill();ctx.restore();
          ctx.fillStyle='#2a1400';
        }else ctx.fillStyle=acesa?hl:st.color;
        ctx.fillText(w,x,y);
        x+=widths[k]+spaceW;wi++;
      });
      ctx.textAlign='center';
    });
  }
  ctx.shadowBlur=0;ctx.shadowOffsetY=0;
}
function drawCTA(globalT){
  ensureCards();
  const cta=proj?.cta;if(!cta||!cta.enabled||!String(cta.text||'').trim())return;
  const total=totalDur(),dur=Math.max(.5,+cta.duration||3);
  if(total<=0||globalT<total-dur||globalT>total)return;
  const entra=Math.min(1,(globalT-(total-dur))/.35);           // sobe suave
  const pulso=1+Math.sin(globalT*6)*.015;
  const size=Math.max(26,Math.min(54,W*.062))*pulso;
  ctx.save();ctx.font=`900 ${size}px ${fontStack()}`;ctx.textAlign='center';ctx.textBaseline='middle';
  const lines=wrapLines(cta.text.trim(),W*.8),lh=size*1.15,blockH=lines.length*lh+size*.7;
  const w=Math.min(W*.94,Math.max(...lines.map(l=>ctx.measureText(l).width))+size*1.5);
  const cy=H*.76+(1-entra)*size*1.6;
  ctx.globalAlpha=entra;
  const g=ctx.createLinearGradient(W/2-w/2,0,W/2+w/2,0);g.addColorStop(0,'#ffc233');g.addColorStop(1,'#ff7a1a');
  ctx.shadowColor='#000a';ctx.shadowBlur=18;ctx.shadowOffsetY=6;
  ctx.fillStyle=g;roundRect(W/2-w/2,cy-blockH/2,w,blockH,blockH/2);ctx.fill();
  ctx.shadowBlur=0;ctx.shadowOffsetY=0;ctx.fillStyle='#2a1400';
  lines.forEach((l,i)=>ctx.fillText(l,W/2,cy-blockH/2+size*.35+lh*(i+.5)));
  ctx.restore();
}
function drawOverlayText(globalT){
  const t=proj?.text;if(!t||!t.value.trim())return;
  if(globalT<t.start||(t.end>0&&globalT>t.end))return;
  const size=t.size*(W/720);ctx.font=`900 ${size}px ${fontStack()}`;ctx.textAlign='center';ctx.textBaseline='middle';
  const lines=wrapLines(t.value,W*.86),lh=size*1.18,blockH=lines.length*lh+size*.5;
  const livre=isFinite(t.x)&&isFinite(t.y);
  let cx=livre?t.x*W:W/2;
  let cy=livre?t.y*H:(t.pos==='top'?H*.09+blockH/2:t.pos==='center'?H/2:H*.9-blockH/2);
  cy=Math.max(blockH/2+4,Math.min(H-blockH/2-4,cy));
  if(t.bgOn){const w=Math.min(W*.92,Math.max(...lines.map(l=>ctx.measureText(l).width))+size*.8);
    cx=Math.max(w/2+4,Math.min(W-w/2-4,cx));
    ctx.save();ctx.globalAlpha=.62;ctx.fillStyle=t.bg;roundRect(cx-w/2,cy-blockH/2,w,blockH,size*.45);ctx.fill();ctx.restore()}
  const anim=t.anim||'nenhuma',durAnim=Math.max(.1,(t.end>0?t.end:globalT+1)-t.start),progAnim=Math.max(0,Math.min(1,(globalT-t.start)/Math.min(1,durAnim)));
  ctx.save();if(anim==='surgir')ctx.globalAlpha=progAnim;if(anim==='subir')cy+=(1-progAnim)*H*.04;if(anim==='pulsar'){const sc=1+Math.sin(globalT*6)*.04;ctx.translate(cx,cy);ctx.scale(sc,sc);ctx.translate(-cx,-cy)}
  ctx.fillStyle=t.color;ctx.shadowColor=t.shadow===false?'transparent':'#000c';ctx.shadowBlur=t.shadow===false?0:8;ctx.shadowOffsetY=t.shadow===false?0:3;
  lines.forEach((l,i)=>{const y=cy-blockH/2+size*.25+lh*(i+.5);
    if(t.stroke){ctx.lineWidth=Math.max(2,size*.09);ctx.strokeStyle=t.strokeColor||'#000000';ctx.strokeText(l,cx,y)}
    ctx.fillText(l,cx,y)});
  ctx.restore();ctx.shadowBlur=0;ctx.shadowOffsetY=0;
}
function drawAutoScene(clip,clipT){
  const a=clip.autoScene||{},dur=Math.max(.1,clipDur(clip)),prog=Math.max(0,Math.min(1,clipT/dur));
  const pal=a.palette||['#2b0f3f','#7b2ff7','#ffc233'];
  const g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,pal[0]);g.addColorStop(.58,pal[1]);g.addColorStop(1,'#09050f');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  const zoom=1+prog*.14*(a.zoomDir||1),cx=W/2,cy=H*.39;
  ctx.save();ctx.translate(cx,cy);ctx.scale(zoom,zoom);ctx.translate(-cx,-cy);
  ctx.globalAlpha=.24;ctx.fillStyle=pal[2];
  for(let i=0;i<7;i++){const x=W*(.08+i*.14),y=H*(.12+((i*37)%29)/100)+Math.sin(prog*6+i)*10;
    ctx.beginPath();ctx.arc(x,y,W*(.025+(i%3)*.012),0,Math.PI*2);ctx.fill()}
  ctx.globalAlpha=.16;ctx.strokeStyle='#ffffff';ctx.lineWidth=Math.max(3,W*.006);
  for(let i=0;i<4;i++){ctx.beginPath();ctx.arc(cx,cy,W*(.18+i*.11)+prog*W*.025,0,Math.PI*2);ctx.stroke()}
  ctx.restore();
  ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font=`900 ${Math.round(W*.16)}px ${fontStack()}`;ctx.shadowColor='#000a';ctx.shadowBlur=22;
  ctx.fillText(a.icon||'✨',W/2,H*.34+Math.sin(prog*Math.PI*2)*8);
  ctx.shadowBlur=10;ctx.fillStyle='#fff7ea';
  const size=Math.max(34,Math.min(66,W*.082));ctx.font=`900 ${size}px ${fontStack()}`;
  const lines=wrapLines(a.headline||'Fênix Editor',W*.84);
  lines.forEach((l,i)=>ctx.fillText(l,W/2,H*.52+(i-(lines.length-1)/2)*size*1.18));
  ctx.fillStyle=pal[2];ctx.font=`900 ${Math.max(19,W*.032)}px ${fontStack()}`;
  ctx.fillText((a.kicker||'FÊNIX EDITOR').toUpperCase(),W/2,H*.68);
  ctx.restore();
  if(clip.transition==='fade'&&clipT<.45){ctx.save();ctx.globalAlpha=1-Math.max(0,clipT/.45);ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);ctx.restore()}
  if(clip.transition==='flash'&&clipT<.35){ctx.save();ctx.globalAlpha=1-clipT/.35;ctx.fillStyle='#fff7d6';ctx.fillRect(0,0,W,H);ctx.restore()}
}
function drawFrame(clip,globalT,clipT){
  ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);
  if(clip)ensureClipFx(clip);
  const f=clip?files.get(clip.id):null;
  if(clip?.autoScene){drawAutoScene(clip,clipT);drawOverlayText(globalT);drawCaptionText(globalT);drawCTA(globalT);return}
  const src=isFoto(clip)?f?.img:player;
  const vw=isFoto(clip)?(f?.img?.naturalWidth||f?.width||0):player.videoWidth;
  const vh=isFoto(clip)?(f?.img?.naturalHeight||f?.height||0):player.videoHeight;
  if(src&&vw&&vh){
    const rot=clip?.rotate||0,swap=rot===90||rot===270;
    const ew=swap?vh:vw,eh=swap?vw:vh;
    const s=Math.max(W/ew,H/eh)*(clip?.zoom||1),w=vw*s,h=vh*s;
    ctx.save();ctx.filter=clipFilterCss(clip||{});
    if(clip&&clip.transition==='fade'&&clipT<0.45)ctx.globalAlpha=Math.max(0,clipT/0.45);
    ctx.translate(W/2+(clip?.panX||0)/100*W,H/2+(clip?.panY||0)/100*H);
    ctx.rotate(rot*Math.PI/180);ctx.scale(clip?.flipH?-1:1,clip?.flipV?-1:1);
    ctx.drawImage(src,-w/2,-h/2,w,h);ctx.restore();
    if(clip&&clip.transition==='flash'&&clipT<0.35){ctx.save();ctx.globalAlpha=1-clipT/0.35;ctx.fillStyle='#fff7d6';ctx.fillRect(0,0,W,H);ctx.restore()}
  }
  if(typeof drawTrackLayers==='function')drawTrackLayers(globalT);
  drawOverlayText(globalT);drawCaptionText(globalT);drawCTA(globalT);
}

/* ---------- timeline / UI ---------- */
function refreshUI(){
  if(!proj)return;
  const ready=proj.clips.some(c=>clipReady(c));
  $('playRow').classList.toggle('hidden',!ready);
  $('playBtn').disabled=!ready||playing;$('exportBtn').disabled=!ready||playing;
  $('exportTopBtn').disabled=!ready||playing;if(typeof updateExportFormatHint==='function')updateExportFormatHint();
  $('pauseBtn').disabled=!playing;$('stopBtn').disabled=!playing;
  $('totalInfo').textContent=`Duração final: ${fmt(sequenceDur())} (abertura ${fmt(introDur())} + clipes ${fmt(totalDur())} + encerramento ${fmt(outroDur())}) · ${proj.clips.length} clipe(s)`;syncCardsUI();
  const missing=proj.clips.filter(c=>!clipReady(c));
  const sa=$('stageAction'),sr=$('stageReconnect');
  document.querySelector('.previewCard').classList.toggle('missing',missing.length>0);
  /* Rótulos estáticos e separados: o de importar nunca muda for/texto por JS,
     então usa exatamente o mesmo caminho nativo do botão laranja abaixo. */
  sa.classList.toggle('hidden',ready||missing.length>0);
  if(sr)sr.classList.toggle('hidden',ready||!missing.length);
  if(!ready)$('textDrag').classList.add('hidden');
  $('missingHint').textContent=missing.length?`⚠ ${missing.length} clipe(s) sem arquivo ligado (${missing.map(c=>c.name).join(', ')}). Toque no botão dourado “Reconectar” na prévia e reselecione os mesmos arquivos.`:'';
  renderTimeline();renderClipTools();renderCaptionList();renderReconnect();updateTextDrag();setPanel(activePanel);
  if(typeof renderTrackInspector==='function')renderTrackInspector();
}
function fmtClock(t){const m=Math.floor(t/60),sec=Math.floor(t%60);return m>0?m+':'+String(sec).padStart(2,'0'):sec+'s'}
function playheadLeftPct(){const total=Math.max(totalDur(),0.1);return Math.max(0,Math.min(100,100*playheadT/total))}
function positionPlayhead(){
  const ph=document.getElementById('playhead');if(!ph)return;
  ph.style.left=`calc(66px + (100% - 66px) * ${playheadLeftPct()/100})`;
  $('playheadLabel').textContent='Cursor: '+fmt(playheadT)+' / '+fmt(totalDur());
}
function setPlayhead(t){playheadT=Math.max(0,Math.min(totalDur(),t||0));positionPlayhead()}
async function seekGlobal(t){
  if(!proj||(playing&&!paused))return;
  if(proj&&totalDur()>0){let accS=0;const bounds=[0];proj.clips.forEach(c=>{accS+=clipDur(c);bounds.push(accS)});
    const near=bounds.find(b=>Math.abs(b-t)<Math.max(.12,totalDur()*.008));if(near!==undefined)t=near}
  setPlayhead(t);
  let acc=0;
  for(let i=0;i<proj.clips.length;i++){
    const c=proj.clips[i],d=clipDur(c);
    if(t<acc+d||i===proj.clips.length-1){
      selectedId=c.id;
      const off=Math.max(0,Math.min(d,t-acc));
      const f=files.get(c.id);
      refreshUI();
      if((f||c.autoScene)&&isFoto(c)){drawFrame(c,acc+off,off);setPlayhead(acc+off);return}
      if(f){
        if(player.src!==f.url){player.src=f.url;await new Promise(r=>player.onloadedmetadata=r)}
        player.playbackRate=c.speed;player.volume=c.volume;
        await seekTo(c.start+off*(c.speed||1));
        drawFrame(c,acc+off,off);
      }else drawPlaceholder();
      setPlayhead(acc+off);
      return;
    }
    acc+=d;
  }
  ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);
  if(typeof drawTrackLayers==='function')drawTrackLayers(t);
  drawOverlayText(t);drawCaptionText(t);drawCTA(t);
}
function splitAtCursor(){
  if(!proj||!proj.clips.length){$('status').textContent='Importe um vídeo primeiro.';return false}
  let acc=0;
  for(let i=0;i<proj.clips.length;i++){
    const c=proj.clips[i],d=clipDur(c);
    if(playheadT>acc+0.05&&playheadT<acc+d-0.05){
      const at=+(c.start+(playheadT-acc)*(c.speed||1)).toFixed(3);
      mutate(()=>{
        const n={...c,id:'c'+(++seq)+Date.now(),start:at};
        c.end=at;proj.clips.splice(i+1,0,n);
        if(files.has(c.id))files.set(n.id,files.get(c.id));
        selectedId=n.id;
      });
      $('status').textContent='✂ Dividido no cursor ('+fmt(playheadT)+'). Agora são '+proj.clips.length+' clipes.';
      seekGlobal(playheadT);
      return true;
    }
    acc+=d;
  }
  $('status').textContent='Mova o cursor dourado para dentro de um clipe (toque na régua) e divida de novo.';
  return false;
}
/* forma de onda simples: picos do áudio decodificado, guardados só na sessão */
async function computeWave(file){
  try{
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;
    const ac=computeWave._ac||(computeWave._ac=new AC());
    const buf=await ac.decodeAudioData(await file.arrayBuffer());
    const ch=buf.getChannelData(0),N=160,per=Math.floor(ch.length/N)||1,peaks=[];
    for(let i=0;i<N;i++){let m=0;for(let j=0;j<per;j+=Math.max(1,Math.floor(per/200))){const v=Math.abs(ch[i*per+j]||0);if(v>m)m=v}peaks.push(+m.toFixed(3))}
    return peaks;
  }catch(e){return null}
}
function drawWave(cv,peaks,color){
  if(!cv||!peaks?.length)return;
  const w=cv.width=cv.clientWidth*2||300,h=cv.height=cv.clientHeight*2||44,x=cv.getContext('2d');
  x.clearRect(0,0,w,h);x.fillStyle=color||'#ffc233';
  const bw=w/peaks.length;
  peaks.forEach((p,i)=>{const bh=Math.max(2,p*h);x.fillRect(i*bw,(h-bh)/2,Math.max(1,bw*.7),bh)});
}
function paintWaves(root=document){
  root.querySelectorAll('canvas[data-wave]').forEach(cv=>{
    const key=cv.dataset.wave;
    const peaks=key==='music'?musicFile?.wave:files.get(key)?.wave;
    if(peaks)drawWave(cv,peaks,key==='music'?'#7ee0a3':'#ffc233');
    else cv.style.display='none';
  });
}
function renderTimeline(){
  const box=$('timeline');const total=Math.max(totalDur(),0.1);
  // régua de tempo
  const steps=[0.5,1,2,5,10,15,30,60,120];
  const step=steps.find(st=>total/st<=28)||120;
  let ruler='';
  for(let t=0;t<=total+0.001;t+=step){
    ruler+=`<div class="tick" style="left:${100*t/total}%"><span>${fmtClock(t)}</span></div>`;
  }
  let html=`<div class="tlInner" style="width:${100*tlZoom}%"><div class="ruler" id="tlRuler" title="Toque para mover o cursor">${ruler}</div>`;
  html+='<div class="track"><div class="trackName">VÍDEO</div><div class="lane" id="videoLane">';
  if(!proj.clips.length)html+='<span class="hint" style="padding:8px">sem clipes</span>';
  proj.clips.forEach((c,i)=>{
    const pct=Math.max(6,100*clipDur(c)/total);
    const sel=c.id===selectedId;
    const th=files.get(c.id)?.thumb;
    html+=`<div class="blk vid ${sel?'sel':''} ${clipReady(c)?'':'miss'}" data-id="${c.id}" style="flex:${pct} 1 0" title="${esc(c.name)}">${th?`<img class="blkThumb" alt="" src="${th}">`:''}${sel?'<span class="handle l" data-h="l"></span>':''}${c.autoScene?'✨':isFoto(c)?'🖼️':'🎬'} ${i+1}. ${esc(c.name)} · ${fmt(clipDur(c))}${c.speed!==1?' · '+c.speed+'x':''}${i>0&&c.transition&&c.transition!=='corte'?` <span class="badge">${c.transition==='fade'?'⇄ fade':'⚡ flash'}</span>`:''}${isFoto(c)?'':`<canvas class="wave" data-wave="${c.id}"></canvas>`}${sel?'<span class="handle r" data-h="r"></span>':''}</div>`;
  });
  html+='</div></div>';
  html+=`<div class="track"><div class="trackName">ÁUDIO</div><div class="lane">${proj.music.name?`<div class="blk aud" style="flex:1">🎵 ${esc(proj.music.name)}${musicFile?'':' ⚠'}<canvas class="wave" data-wave="music"></canvas></div>`:'<span class="hint" style="padding:8px">sem música/narração</span>'}</div></div>`;
  const t=proj.text;
  html+=`<div class="track"><div class="trackName">TEXTO</div><div class="lane">${t.value.trim()?`<div class="blk txtb" style="margin-left:${Math.min(80,100*t.start/total)}%;flex:1">“${esc(t.value)}” ${fmt(t.start)}→${t.end>0?fmt(t.end):'fim'}</div>`:'<span class="hint" style="padding:8px">sem texto</span>'}</div></div>`;
  const caps=proj.captions||[];
  html+='<div class="track"><div class="trackName">LEGENDA</div><div class="lane">';
  if(!caps.length)html+='<span class="hint" style="padding:8px">sem legendas — importe .srt/.vtt</span>';
  caps.forEach(c=>{
    const left=Math.min(96,100*c.start/total),wid=Math.max(4,Math.min(100-left,100*(c.end-c.start)/total));
    html+=`<div class="blk cap ${c.id===selectedCapId?'sel':''}" data-cap="${c.id}" style="left:${left}%;width:${wid}%" title="${esc(c.text)}">${esc(c.text)}</div>`;
  });
  html+='</div></div>';
  html+='<div id="playhead"></div></div>';
  box.innerHTML=html;
  if(typeof renderTrackRows==='function')renderTrackRows(box,total);
  positionPlayhead();requestAnimationFrame(()=>paintWaves(box));
  box.querySelectorAll('.blk.cap').forEach(b=>b.onclick=()=>{selectedCapId=b.dataset.cap;refreshUI();syncCaptionUI();previewCaption()});
  // régua: tocar/arrastar move o cursor
  const rulerEl=box.querySelector('#tlRuler'),lane=box.querySelector('#videoLane');
  const timeFromEvent=e=>{
    const r=lane.getBoundingClientRect();
    return Math.max(0,Math.min(total,total*(e.clientX-r.left)/Math.max(1,r.width)));
  };
  let scrubbing=false;
  rulerEl.addEventListener('pointerdown',e=>{scrubbing=true;rulerEl.setPointerCapture(e.pointerId);seekGlobal(timeFromEvent(e))});
  rulerEl.addEventListener('pointermove',e=>{if(scrubbing)seekGlobal(timeFromEvent(e))});
  rulerEl.addEventListener('pointerup',()=>scrubbing=false);
  // blocos: selecionar, arrastar p/ reordenar, alças p/ cortar
  box.querySelectorAll('.blk.vid').forEach(b=>{
    const c=proj.clips.find(x=>x.id===b.dataset.id);
    b.addEventListener('pointerdown',e=>{
      const handle=e.target.dataset&&e.target.dataset.h;
      const x0=e.clientX;let moved=false,mode=handle?'trim':'maybe-drag',snapDone=false;
      const orig={start:c.start,end:c.end};
      b.setPointerCapture(e.pointerId);
      const laneW=Math.max(1,lane.getBoundingClientRect().width);
      const onMove=ev=>{
        const dx=ev.clientX-x0;
        if(Math.abs(dx)>6)moved=true;
        if(!moved)return;
        if(mode==='trim'){
          if(!snapDone){snapshot();snapDone=true}
          const dt=dx/laneW*total*(c.speed||1);
          if(handle==='l')c.start=Math.max(0,Math.min(orig.end-0.1,orig.start+dt));
          else c.end=Math.min(c.duration,Math.max(orig.start+0.1,orig.end+dt));
          b.style.flex=Math.max(6,100*clipDur(c)/total)+' 1 0';
          $('status').textContent=`Cortando: ${fmt(c.start)} → ${fmt(c.end)} (trecho ${fmt(clipDur(c))})`;
        }else if(mode==='maybe-drag'&&Math.abs(dx)>34){
          mode='drag';b.classList.add('dragging');
          $('status').textContent='Solte onde quer deixar o clipe.';
        }
      };
      const onUp=ev=>{
        b.removeEventListener('pointermove',onMove);b.removeEventListener('pointerup',onUp);
        b.classList.remove('dragging');
        if(mode==='trim'&&moved){saveDraft();refreshUI();previewSelected();
          $('status').textContent=`Trecho cortado: ${fmt(c.start)} → ${fmt(c.end)}.`;return}
        if(mode==='drag'){
          const blocks=[...box.querySelectorAll('.blk.vid')];
          let target=blocks.length-1;
          for(let i=0;i<blocks.length;i++){
            const r=blocks[i].getBoundingClientRect();
            if(ev.clientX<r.left+r.width/2){target=i;break}
          }
          const from=proj.clips.indexOf(c);
          if(target!==from){mutate(()=>{proj.clips.splice(from,1);proj.clips.splice(target,0,c);selectedId=c.id});
            $('status').textContent='Clipe movido para a posição '+(target+1)+'.'}
          else{selectedId=c.id;refreshUI()}
          previewSelected();return;
        }
        selectedId=c.id;refreshUI();previewSelected();
      };
      b.addEventListener('pointermove',onMove);b.addEventListener('pointerup',onUp);
    });
  });
}
function renderClipTools(){
  const c=selClip(),box=$('clipTools');if(c)ensureClipFx(c);
  if(!c){$('clipTitle').textContent='Clipe selecionado';box.innerHTML='<p class="hint">Nenhum clipe ainda.</p><label class="fileBtn primary importAlways" for="fileInput" data-import-video>＋ Importar vídeo agora</label>';bindImportButtons(box);return}
  const i=proj.clips.indexOf(c);
  $('clipTitle').textContent=`Clipe ${i+1} de ${proj.clips.length}`;
  const f=files.get(c.id);
  box.innerHTML=`
    <div class="clipHead">${f?.thumb?`<img class="thumb" alt="" src="${f.thumb}">`:'<div class="thumb"></div>'}
      <div style="flex:1;min-width:0"><b>${esc(c.name)}</b><div class="hint">${isFoto(c)?'Foto · tempo na tela '+fmt(clipDur(c)):'Original '+fmt(c.duration)+' · trecho '+fmt(clipDur(c))}${f?'':' · ⚠ arquivo não ligado'}</div></div></div>
    <div class="toolbar" style="margin-top:12px">
      <button data-a="up">↑ Antes</button><button data-a="down">↓ Depois</button>
      <button data-a="dup">⧉ Duplicar</button><button data-a="del">✕ Apagar</button>
      <button data-a="split">✂ Dividir no meio</button><button data-a="splitAt">✂ Dividir em…</button>
      <button data-a="full">↺ Trecho inteiro</button><button data-a="prev">▶ Ver clipe</button>
    </div>
    <div class="grid2">
      <div><label>Início (s)</label><input type="number" data-k="startN" min="0" max="${c.duration}" step="0.1" value="${c.start.toFixed(1)}"></div>
      <div><label>Fim (s)</label><input type="number" data-k="endN" min="0" max="${c.duration}" step="0.1" value="${c.end.toFixed(1)}"></div>
    </div>
    <label>Início: <b>${fmt(c.start)}</b></label><input type="range" data-k="startR" min="0" max="${c.duration}" step="0.1" value="${c.start}">
    <label>Fim: <b>${fmt(c.end)}</b></label><input type="range" data-k="endR" min="0" max="${c.duration}" step="0.1" value="${c.end}">
    <label>Velocidade</label><div class="transCards">${[0.5,1,1.5,2].map(v=>`<button data-sp="${v}" class="${c.speed===v?'on':''}">${String(v).replace('.',',')}x</button>`).join('')}</div>
    <label>Transição de entrada</label><div class="transCards">${[['corte','✂ Corte'],['fade','⇄ Fade'],['flash','⚡ Flash']].map(([v,n])=>`<button data-tr="${v}" class="${c.transition===v?'on':''}">${n}</button>`).join('')}</div>
    <label>Volume do clipe: <b>${Math.round(c.volume*100)}%</b></label>
    <input type="range" data-k="volume" min="0" max="1" step="0.05" value="${c.volume}">
    <label>Filtro</label>
    <div class="filterCards">${Object.keys(FILTERS).map(k=>`<button data-f="${k}" class="${c.filter===k?'on':''}"><span class="sw"></span>${FILTER_NAMES[k]}</button>`).join('')}</div>
    ${isFoto(c)?`<label>Tempo da foto na tela (s)</label><input type="number" data-k="fotoDur" min="0.5" max="60" step="0.5" value="${clipDur(c).toFixed(1)}">`:''}
    <label>Girar e inverter</label>
    <div class="toolbar">
      <button data-t="rot">⟳ Girar 90° (${c.rotate||0}°)</button>
      <button data-t="flipH" class="${c.flipH?'on':''}">⇋ Inverter horizontal</button>
      <button data-t="flipV" class="${c.flipV?'on':''}">⇵ Inverter vertical</button>
      <button data-t="resetFx">↺ Zerar ajustes</button>
    </div>
    <label>Zoom / enquadramento: <b>${(c.zoom||1).toFixed(2).replace('.',',')}x</b></label>
    <input type="range" data-k="zoom" min="1" max="3" step="0.05" value="${c.zoom||1}">
    <div class="grid2">
      <div><label>Mover ↔ (${c.panX||0})</label><input type="range" data-k="panX" min="-50" max="50" step="1" value="${c.panX||0}"></div>
      <div><label>Mover ↕ (${c.panY||0})</label><input type="range" data-k="panY" min="-50" max="50" step="1" value="${c.panY||0}"></div>
    </div>
    <label>Brilho: <b>${c.adjust.brightness}%</b></label><input type="range" data-k="brightness" min="0" max="200" step="1" value="${c.adjust.brightness}">
    <label>Contraste: <b>${c.adjust.contrast}%</b></label><input type="range" data-k="contrast" min="0" max="200" step="1" value="${c.adjust.contrast}">
    <label>Saturação: <b>${c.adjust.saturation}%</b></label><input type="range" data-k="saturation" min="0" max="200" step="1" value="${c.adjust.saturation}">
    <label>Temperatura: <b>${c.adjust.temperature>0?'quente +'+c.adjust.temperature:c.adjust.temperature<0?'fria '+c.adjust.temperature:'neutra'}</b></label>
    <input type="range" data-k="temperature" min="-100" max="100" step="1" value="${c.adjust.temperature}">
    ${isFoto(c)?'':'<label>Forma de onda do áudio do clipe</label><canvas class="waveBig" data-wave="'+c.id+'"></canvas>'}`;
  box.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>clipAction(b.dataset.a,c,i));
  box.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>mutate(()=>{
    ensureClipFx(c);const t=b.dataset.t;
    if(t==='rot')c.rotate=((c.rotate||0)+90)%360;
    if(t==='flipH')c.flipH=!c.flipH;
    if(t==='flipV')c.flipV=!c.flipV;
    if(t==='resetFx'){c.rotate=0;c.flipH=false;c.flipV=false;c.zoom=1;c.panX=0;c.panY=0;c.adjust={brightness:100,contrast:100,saturation:100,temperature:0}}
    previewSelected();
  }));
  requestAnimationFrame(()=>paintWaves(box));
  box.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>mutate(()=>{c.filter=b.dataset.f;previewSelected()}));
  box.querySelectorAll('[data-tr]').forEach(b=>b.onclick=()=>mutate(()=>{c.transition=b.dataset.tr;previewSelected()}));
  box.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>mutate(()=>{c.speed=+b.dataset.sp;previewSelected()}));
  box.querySelectorAll('input,select').forEach(inp=>{
    inp.addEventListener('change',()=>snapshot());
    inp.addEventListener('input',()=>{
      const k=inp.dataset.k;let v=parseFloat(inp.value);
      ensureClipFx(c);
      if(k==='fotoDur'){const d=Math.max(.5,Math.min(60,v||3));c.start=0;c.end=d;c.duration=d}
      else if(k==='zoom')c.zoom=Math.max(1,Math.min(3,v||1));
      else if(k==='panX')c.panX=v||0;else if(k==='panY')c.panY=v||0;
      else if(['brightness','contrast','saturation','temperature'].includes(k))c.adjust[k]=v||0;
      else if(k==='speed')c.speed=v;else if(k==='transition')c.transition=inp.value;
      else if(k==='volume')c.volume=v;
      else if(k.startsWith('start'))c.start=Math.min(Math.max(0,v||0),c.end-0.1);
      else if(k.startsWith('end'))c.end=Math.max(Math.min(c.duration,v||0),c.start+0.1);
      saveDraft();refreshUI();previewSelected();
    });
  });
}
function clipAction(a,c,i){
  if(a==='prev'){previewSelected(true);return}
  mutate(()=>{
    if(a==='del'){proj.clips.splice(i,1);selectedId=proj.clips[Math.min(i,proj.clips.length-1)]?.id||null}
    if(a==='up'&&i>0)[proj.clips[i-1],proj.clips[i]]=[proj.clips[i],proj.clips[i-1]];
    if(a==='down'&&i<proj.clips.length-1)[proj.clips[i+1],proj.clips[i]]=[proj.clips[i],proj.clips[i+1]];
    if(a==='dup'){const n={...c,adjust:{...(c.adjust||{})},id:'c'+(++seq)+Date.now()};proj.clips.splice(i+1,0,n);
      if(files.has(c.id))files.set(n.id,files.get(c.id));selectedId=n.id}
    if(a==='full'){c.start=0;c.end=c.duration}
    if(a==='split'||a==='splitAt'){
      let at=(c.start+c.end)/2;
      if(a==='splitAt'){const v=parseFloat(prompt('Dividir em quantos segundos do vídeo original?',at.toFixed(1)));
        if(isNaN(v)||v<=c.start+0.1||v>=c.end-0.1){$('status').textContent='Ponto de divisão fora do trecho.';return}at=v}
      const n={...c,id:'c'+(++seq)+Date.now(),start:at};
      c.end=at;proj.clips.splice(i+1,0,n);
      if(files.has(c.id))files.set(n.id,files.get(c.id));selectedId=n.id;
      $('status').textContent='Clipe dividido em '+fmt(at)+'.';
    }
  });
  previewSelected();
}

/* ---------- zoom e ações rápidas da timeline ---------- */
function setZoom(z){tlZoom=Math.max(1,Math.min(4,Math.round(z*2)/2));
  $('tlZoomLabel').textContent=String(tlZoom).replace('.',',')+'x';renderTimeline()}
$('tlZoomIn').onclick=()=>setZoom(tlZoom+0.5);
$('tlZoomOut').onclick=()=>setZoom(tlZoom-0.5);
$('qaSplit').onclick=()=>splitAtCursor();
$('qaDup').onclick=()=>{const c=selClip();if(c)clipAction('dup',c,proj.clips.indexOf(c))};
$('qaDel').onclick=()=>{const c=selClip();if(c)clipAction('del',c,proj.clips.indexOf(c))};
$('qaLeft').onclick=()=>{const c=selClip();if(c)clipAction('up',c,proj.clips.indexOf(c))};
$('qaRight').onclick=()=>{const c=selClip();if(c)clipAction('down',c,proj.clips.indexOf(c))};

/* ---------- reconectar arquivos ---------- */
function reconnectState(){
  const byName=new Map();
  (proj?.clips||[]).forEach(c=>{
    const e=byName.get(c.name)||{name:c.name,kind:isFoto(c)?'foto':'vídeo',clips:0,ok:false};
    e.clips++;if(files.has(c.id))e.ok=true;byName.set(c.name,e);
  });
  if(typeof extraClips==='function')extraClips().forEach(({clip})=>{
    if(clip.kind==='text')return;
    const e=byName.get(clip.name)||{name:clip.name,kind:clip.kind==='audio'?'áudio extra':isFoto(clip)?'foto':'vídeo',clips:0,ok:false};
    e.clips++;if(files.has(clip.id))e.ok=true;byName.set(clip.name,e);
  });
  const list=[...byName.values()];
  if(proj?.music?.name)list.push({name:proj.music.name,kind:'música',clips:0,ok:!!musicFile});
  return list;
}
function renderReconnect(){
  const card=$('reconnectCard');if(!card||!proj)return;
  const list=reconnectState(),missing=list.filter(x=>!x.ok);
  if(!list.length||!missing.length){card.classList.add('hidden');return}
  card.classList.remove('hidden');
  $('reconnectSummary').innerHTML=`<b>${list.length-missing.length} encontrado(s)</b> · <b>${missing.length} faltando</b> — o rascunho guardou os ajustes, não os vídeos.`;
  $('reconnectList').innerHTML=list.map(x=>
    `<div class="fileRow"><span>${x.kind==='música'?'🎵':x.kind==='foto'?'🖼️':'🎬'} ${esc(x.name)}${x.clips>1?' ('+x.clips+' clipes)':''}</span><span class="st ${x.ok?'ok':'no'}">${x.ok?'✓ ligado':'✕ faltando'}</span></div>`).join('');
}
$('reconnectInput').addEventListener('change',async e=>{
  const input=e.target,list=Array.from(input.files||[]);
  if(pendingPicker&&pendingPicker.id===input.id){pendingPicker.got=true;clearTimeout(pendingPicker.timer);pendingPicker=null}
  if(!list.length){input.value='';return}
  $('status').textContent='Reconectando arquivos…';
  let ligou=0;
  for(const file of list){
    if(proj.music.name&&file.name===proj.music.name&&!musicFile){
      musicFile={file,url:URL.createObjectURL(file)};musicEl.src=musicFile.url;computeWave(file).then(w=>{if(musicFile)musicFile.wave=w;paintWaves()});ligou++;continue;
    }
    const extraOrphans=(typeof extraClips==='function'?extraClips().map(x=>x.clip):[]).filter(c=>c.kind!=='text'&&!files.has(c.id)&&c.name===file.name);
    const orphans=proj.clips.filter(c=>!files.has(c.id)&&c.name===file.name);
    if(!orphans.length&&extraOrphans.length){
      try{
        const isAud=extraOrphans[0].kind==='audio';
        const foto=!isAud&&isImageFile(file);
        const p=isAud?await probeAudio(file):foto?await probeImage(file):await probe(file);
        extraOrphans.forEach(c=>{files.set(c.id,{file,...p});if(!isAud)c.kind=foto?'foto':'video'});
        ligou++;
      }catch(err){$('status').textContent=err.message}
      continue;
    }
    if(!orphans.length)continue;
    try{const foto=isImageFile(file);const p=foto?await probeImage(file):await probe(file);
      if(!foto)computeWave(file).then(w=>{p.wave=w;files.forEach(e=>{if(e.file===file)e.wave=w});paintWaves();refreshUI()});
      orphans.forEach(c=>{files.set(c.id,{file,...p});c.kind=foto?'foto':'video';
        if(!foto){c.duration=p.duration;c.end=Math.min(c.end,p.duration)}});
      ligou++;
    }catch(err){$('status').textContent=err.message}
  }
  const missing=reconnectState().filter(x=>!x.ok);
  saveDraft();refreshUI();previewSelected();
  $('status').textContent=missing.length
    ?`Reconectei ${ligou} arquivo(s). Ainda faltam: ${missing.map(x=>x.name).join(', ')}.`
    :`✓ Todos os arquivos reconectados (${ligou}). Projeto pronto para editar e exportar.`;
  input.value='';
});

/* ---------- texto arrastável no preview ---------- */
function textXY(){
  const t=proj.text;
  if(isFinite(t.x)&&isFinite(t.y))return{x:t.x,y:t.y};
  return{x:.5,y:t.pos==='top'?.14:t.pos==='center'?.5:.86};
}
function updateTextDrag(){
  const el=$('textDrag');if(!el||!proj)return;
  const t=proj.text;
  if(!t.value.trim()||exporting||!proj.clips.some(c=>files.has(c.id))){el.classList.add('hidden');return}
  const{x,y}=textXY();
  el.classList.remove('hidden');
  el.textContent=t.value;
  el.style.left=(x*100)+'%';el.style.top=(y*100)+'%';
  el.style.color='transparent'; // o texto visível é o desenhado no canvas; aqui só a caixa de seleção
  el.style.background='transparent';
  const scale=stage.clientWidth/Math.max(1,W);
  el.style.fontSize=Math.max(11,t.size*(W/720)*scale)+'px';
}
(function(){
  const el=$('textDrag');let drag=null;
  el.addEventListener('pointerdown',e=>{
    if(!proj)return;e.preventDefault();snapshot();
    drag={id:e.pointerId};el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const r=stage.getBoundingClientRect();
    proj.text.x=Math.max(.06,Math.min(.94,(e.clientX-r.left)/r.width));
    proj.text.y=Math.max(.05,Math.min(.95,(e.clientY-r.top)/r.height));
    proj.text.pos='livre';$('pos').value='livre';
    updateTextDrag();previewSelected();
  });
  const end=e=>{if(drag&&e.pointerId===drag.id){drag=null;saveDraft();refreshUI();previewSelected();
    $('status').textContent='Texto posicionado. Essa posição vale na exportação.'}};
  el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
})();

/* ---------- importar ---------- */
function setImportFeedback(msg){const el=$('importFeedback');if(el)el.textContent=msg;$('status').textContent=msg}
/* Galeria Android: alguns navegadores voltam do seletor de fotos sem disparar
   change quando o clique é programático num input quase invisível. Caminho
   principal agora é <label for> nativo; aqui só armamos o estado para não
   deixar o status preso em "abrindo" se voltar sem arquivo. */
let pendingPicker=null;
function armPicker(input,msg){
  if(!input)return;
  setImportFeedback(msg);
  pendingPicker={id:input.id,at:Date.now(),got:false,timer:null};
  clearTimeout(pendingPicker.timer);
  pendingPicker.timer=setTimeout(()=>{
    if(pendingPicker&&pendingPicker.id===input.id&&!pendingPicker.got&&document.visibilityState==='visible')
      pickerReturnedEmpty(input,'demorou');
  },180000);
}
function pickerReturnedEmpty(input,why){
  if(!pendingPicker||pendingPicker.id!==input.id||pendingPicker.got)return;
  clearTimeout(pendingPicker.timer);pendingPicker=null;
  const box=$('visiblePicker');if(box)box.classList.remove('hidden');
  setImportFeedback('⚠️ Voltou da galeria sem entregar arquivo ao editor'+(why==='cancel'?' (seleção cancelada)':'')+'. Toque no seletor direto que abri abaixo (“Escolher arquivos”) ou no botão dourado “todos os arquivos”.');
  if(box)box.scrollIntoView({behavior:'smooth',block:'center'});
}
function pickerFocusReturn(){
  const p=pendingPicker;if(!p||p.got)return;
  const input=$(p.id);if(!input)return;
  // dá uma folga: em alguns Android o change chega logo depois do foco
  setTimeout(()=>{
    if(!pendingPicker||pendingPicker!==p||p.got)return;
    if(input.files&&input.files.length){window.__fenixImportChange(input);return}
    if(Date.now()-p.at>700)pickerReturnedEmpty(input,'sem-arquivo');
  },1200);
}
window.addEventListener('focus',pickerFocusReturn);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')pickerFocusReturn()});
function promptImport(){
  /* Sem input.click() programático: em alguns Android ele volta da galeria
     sem disparar change. Aponta para o botão laranja (label nativo). */
  const _fb=$('importFeedback');if(_fb)_fb.textContent='Toque no botão laranja da prévia e escolha da galeria.';
  const b=$('importBelowPreview');if(b)b.scrollIntoView({behavior:'smooth',block:'center'});
}
function fileDetail(f){const ext=(f.name.split('.').pop()||'').toLowerCase();return f.name+' · extensão: '+(ext||'sem extensão')+' · '+fmtBytes(f.size)+' · tipo: '+(f.type||'não informado pelo aparelho')}
function codecHint(f){const ext=(f.name.split('.').pop()||'').toLowerCase(),t=(f.type||'').toLowerCase();
  if(ext==='mov'||t.includes('quicktime'))return 'Este é um .MOV (muitas vezes HEVC/H.265 do celular), que o navegador pode não abrir. Converta para MP4 H.264 e importe de novo.';
  if(ext==='mkv'||t.includes('matroska'))return 'Este é um .MKV, que o navegador geralmente não abre. Converta para MP4 H.264 e importe de novo.';
  if(ext==='avi')return 'Este é um .AVI, que o navegador geralmente não abre. Converta para MP4 H.264 e importe de novo.';
  if(t.includes('hevc')||t.includes('h265')||t.includes('265'))return 'Este vídeo parece HEVC/H.265, que o navegador pode não abrir. Converta para MP4 H.264 e importe de novo.';
  if(ext==='mp4'||ext==='m4v')return 'Se este MP4 foi gravado em HEVC/H.265, o navegador pode não abrir: converta para MP4 H.264 e tente de novo.';
  return 'Converta para MP4 H.264 e tente de novo.'}
function bindImportButtons(root=document){
  root.querySelectorAll('[data-import-video]').forEach(b=>{
    b.addEventListener('click',()=>armPicker($('fileInput'),'Abrindo vídeos e fotos do aparelho… escolha um ou vários e toque em Concluir.'));
  });
}
$('importBelowPreview').addEventListener('click',()=>armPicker($('fileInput'),'Abrindo vídeos e fotos do aparelho… escolha um ou vários e toque em Concluir.'));
const _iga=$('importGalleryAll');if(_iga)_iga.addEventListener('click',()=>armPicker($('fileInputAll'),'Abrindo todos os arquivos… escolha o vídeo ou foto e toque em Concluir.'));
$('importTimelineTop').addEventListener('click',()=>armPicker($('fileInput'),'Abrindo vídeos e fotos do aparelho… escolha um ou vários e toque em Concluir.'));
$('stageAction').addEventListener('click',()=>armPicker($('fileInput'),'Abrindo vídeos e fotos do aparelho… escolha um ou vários e toque em Concluir.'));
const _sr=$('stageReconnect');if(_sr)_sr.addEventListener('click',()=>armPicker($('reconnectInput'),'Escolha os mesmos vídeos do projeto para religar.'));
const _rb=$('reconnectBtn');if(_rb)_rb.addEventListener('click',()=>armPicker($('reconnectInput'),'Escolha os mesmos vídeos do projeto para religar.'));
const _icam=$('importCamera');if(_icam)_icam.addEventListener('click',()=>armPicker($('fileInputCamera'),'Abrindo a câmera… grave o vídeo e confirme para importar.'));
bindImportButtons();
window.addEventListener('error',ev=>{try{setImportFeedback('❌ Erro: '+(ev.message||'algo falhou')+'. Toque em Importar e tente outro vídeo.')}catch(e){}});
function waitEvent(el,events,ms){
  return new Promise((res,rej)=>{
    const to=setTimeout(()=>{cleanup();rej(new Error('tempo esgotado'))},ms);
    const ok=()=>{cleanup();res()},bad=()=>{cleanup();rej(new Error('erro de leitura'))};
    const cleanup=()=>{clearTimeout(to);events.forEach(ev=>el.removeEventListener(ev,ok));el.removeEventListener('error',bad)};
    events.forEach(ev=>el.addEventListener(ev,ok));el.addEventListener('error',bad);
  });
}
async function probe(file){
  const url=URL.createObjectURL(file);
  const v=document.createElement('video');
  v.muted=true;v.defaultMuted=true;v.playsInline=true;v.preload='auto';v.src=url;
  try{
    // Alguns Android demoram/nunca disparam loadedmetadata sozinhos: tenta play mudo curto como empurrão.
    const meta=waitEvent(v,['loadedmetadata','loadeddata','canplay'],file.size>100*1024*1024?30000:12000);
    v.load();
    try{const pr=v.play();if(pr)pr.catch(()=>{})}catch(e){}
    await meta;
  }catch(e){
    URL.revokeObjectURL(url);
    throw new Error('Não consegui abrir '+file.name+' ('+fmtBytes(file.size)+', tipo: '+(file.type||'não informado')+') neste navegador. Se for .mov/HEVC ou vídeo muito grande, converta para MP4 (H.264) e tente de novo.');
  }
  try{v.pause()}catch(e){}
  let duration=v.duration;
  if(!isFinite(duration)||!(duration>0)){
    // duração infinita (webm/gravação): busca o fim com prazo curto, sem travar a importação
    try{v.currentTime=1e7;await waitEvent(v,['seeked','durationchange'],2500);duration=v.duration}catch(e){}
  }
  if(!isFinite(duration)||!(duration>0))duration=10; // último recurso: clipe entra e Ivan ajusta o corte
  let thumb='';
  try{
    const alvo=Math.min(0.5,Math.max(0,duration/2));
    if(Math.abs(v.currentTime-alvo)>0.05){v.currentTime=alvo;await waitEvent(v,['seeked'],1800)}
    if(v.videoWidth&&v.videoHeight){
      const cnv=document.createElement('canvas');cnv.width=100;cnv.height=128;const x=cnv.getContext('2d');
      const sc=Math.max(100/v.videoWidth,128/v.videoHeight);
      x.drawImage(v,(100-v.videoWidth*sc)/2,(128-v.videoHeight*sc)/2,v.videoWidth*sc,v.videoHeight*sc);
      thumb=cnv.toDataURL('image/jpeg',.7);
    }
  }catch(e){thumb=''} // miniatura é opcional: nunca bloqueia importar
  return{url,thumb,duration,width:v.videoWidth||0,height:v.videoHeight||0};
}
function isImageFile(file){const ext=(file.name.split('.').pop()||'').toLowerCase();
  return (file.type&&file.type.startsWith('image/'))||['jpg','jpeg','png','webp','gif','bmp','avif'].includes(ext)}
async function probeImage(file){
  const url=URL.createObjectURL(file);
  const img=new Image();
  await new Promise((res,rej)=>{const to=setTimeout(()=>rej(new Error('tempo esgotado')),12000);
    img.onload=()=>{clearTimeout(to);res()};img.onerror=()=>{clearTimeout(to);rej(new Error('erro'))};img.src=url});
  let thumb='';
  try{const cnv=document.createElement('canvas');cnv.width=100;cnv.height=128;const x=cnv.getContext('2d');
    const sc=Math.max(100/img.naturalWidth,128/img.naturalHeight);
    x.drawImage(img,(100-img.naturalWidth*sc)/2,(128-img.naturalHeight*sc)/2,img.naturalWidth*sc,img.naturalHeight*sc);
    thumb=cnv.toDataURL('image/jpeg',.7)}catch(e){}
  return{url,img,thumb,duration:3,width:img.naturalWidth,height:img.naturalHeight,kind:'foto'};
}
async function importVideoFiles(list){
  list=[...(list||[])];
  if(!list.length){setImportFeedback('Nenhum vídeo foi escolhido. Toque em “Importar vídeos do aparelho” e tente de novo.');return}
  setImportFeedback('⏳ Recebi '+list.length+' arquivo(s): '+list.map(fileDetail).join(' | ')+'. Lendo…');snapshot();
  let ok=0;const erros=[],novosVideos=[];
  for(const file of list){
    try{
      const ext=(file.name.split('.').pop()||'').toLowerCase();
      const foto=isImageFile(file);
      if(!foto&&file.type&&!file.type.startsWith('video/')&&!['mp4','mov','m4v','webm','mkv','avi','3gp','3gpp'].includes(ext))throw new Error(file.name+' não parece ser vídeo nem foto.');
      setImportFeedback('⏳ Lendo '+fileDetail(file)+'…'+(file.size>200*1024*1024?' Arquivo grande, pode demorar; mantenha o editor aberto.':''));
      const p=foto?await probeImage(file):await probe(file);
      if(!foto)computeWave(file).then(w=>{p.wave=w;files.forEach(e=>{if(e.file===file)e.wave=w});paintWaves();refreshUI()});
      // religa clipe de rascunho com mesmo nome e sem arquivo
      const orphan=proj.clips.find(c=>!files.has(c.id)&&c.name===file.name);
      if(orphan){files.set(orphan.id,{file,...p});orphan.kind=foto?'foto':'video';
        if(!foto){orphan.duration=p.duration;orphan.end=Math.min(orphan.end,p.duration)}
        selectedId=orphan.id}
      else{const c={id:'c'+(++seq)+Date.now(),name:file.name,kind:foto?'foto':'video',duration:p.duration,start:0,end:p.duration,
        rotate:0,flipH:false,flipV:false,zoom:1,panX:0,panY:0,adjust:{brightness:100,contrast:100,saturation:100,temperature:0},
        speed:proj.clipDefaults?.speed||1,volume:proj.clipDefaults?.volume??1,filter:proj.clipDefaults?.filter||'nenhum',transition:proj.clipDefaults?.transition||'corte'};
        proj.clips.push(c);files.set(c.id,{file,...p});selectedId=c.id;if(!foto)novosVideos.push(c.id)}
      ok++;
    }catch(err){erros.push('❌ '+fileDetail(file)+' — '+(err.message||'não consegui ler')+' '+codecHint(file))}
  }
  saveDraft();refreshUI();await previewSelected();
  if(ok){setImportFeedback('✅ '+ok+' arquivo(s) importado(s): '+list.map(fileDetail).join(' | ')+'. Agora está na prévia e na linha do tempo.'+(erros.length?' Não entrou: '+erros.join(' '):''));
    $('timelineCard').scrollIntoView({behavior:'smooth',block:'start'});}
  else setImportFeedback('❌ Não consegui importar: '+list.map(fileDetail).join(' | ')+'. '+erros.join(' '));
  const pf=loadProfile();
  if(ok&&novosVideos.length&&pf.silenceAutoDetect){
    setImportFeedback('🔇 Detectando silêncios automaticamente no vídeo importado…');
    for(const id of novosVideos){
      if(!proj.clips.some(c=>c.id===id))continue;
      selectedId=id;refreshUI();
      const r=await detectAndRemoveSilences({confirm:!pf.silenceAutoApply,fromImport:true});
      window.__lastAutoSilenceResult=r;
      if(r?.msg)setImportFeedback(r.msg);
    }
  }
  return ok;
}
window.__fenixImportReal=async input=>{
  if(!input||input.dataset.importando==='1')return;
  const list=Array.from(input.files||[]); // cópia antes de qualquer reset
  if(pendingPicker&&pendingPicker.id===input.id){pendingPicker.got=true;clearTimeout(pendingPicker.timer);pendingPicker=null}
  if(!list.length){input.value='';setImportFeedback('⚠️ Nenhum arquivo chegou ao editor. Use o seletor direto abaixo ou o botão dourado “todos os arquivos”.');const box=$('visiblePicker');if(box)box.classList.remove('hidden');return}
  input.dataset.importando='1';
  try{if(!proj)newProject('Meu vídeo');await importVideoFiles(list)}
  finally{input.dataset.importando='';input.value=''} // limpa só depois de processar: permite reimportar o mesmo arquivo
};
/* Handler real registrado: libera o caminho direto e processa o que a
   fila precoce (inline no <head>) guardou enquanto os scripts carregavam. */
window.__fenixImportReady=true;
(async()=>{const fila=(window.__fenixImportQueue||[]).splice(0);
  for(const item of fila){
    if(item.files&&item.files.length){
      try{if(!proj)newProject('Meu vídeo');await importVideoFiles(item.files)}catch(e){}
      if(item.input)item.input.value='';
    }else if(item.input)await window.__fenixImportReal(item.input);
  }})();
['fileInput','fileInputAll','fileInputVisible','fileInputCamera','reconnectInput'].forEach(id=>{
  const el=$(id);if(!el)return;
  el.addEventListener('cancel',()=>pickerReturnedEmpty(el,'cancel'));
});
const _ivt=$('importVisibleToggle');if(_ivt)_ivt.onclick=()=>{const box=$('visiblePicker');box.classList.toggle('hidden');
  if(!box.classList.contains('hidden')){armPicker($('fileInputVisible'),'Seletor direto aberto abaixo dos botões: toque em “Escolher arquivos”, pegue o vídeo/foto da galeria e toque em Concluir.');box.scrollIntoView({behavior:'smooth',block:'center'})}};
const _fiv=$('fileInputVisible');if(_fiv)_fiv.addEventListener('click',()=>armPicker(_fiv,'Abrindo o seletor direto… escolha o vídeo/foto e toque em Concluir.'));
$('musicInput').addEventListener('change',e=>{
  const file=e.target.files[0];if(!file)return;
  if(musicFile)URL.revokeObjectURL(musicFile.url);
  musicFile={file,url:URL.createObjectURL(file)};musicEl.src=musicFile.url;
  computeWave(file).then(w=>{if(musicFile)musicFile.wave=w;paintWaves();refreshUI()});
  mutate(()=>{proj.music.name=file.name});syncMusicUI();
  $('status').textContent='Música adicionada: '+file.name;
});
function syncMusicUI(){
  $('musVol').value=proj.music.volume;$('musFadeIn').value=proj.music.fadeIn;$('musFadeOut').value=proj.music.fadeOut;
  $('musicInfo').textContent=proj.music.name?('🎵 '+proj.music.name+(musicFile?'':' — reselecione o arquivo de música para ouvir/exportar')):'Sem música. A música entra na prévia e na exportação quando o navegador permite.';
}
['musVol','musFadeIn','musFadeOut'].forEach(id=>$(id).addEventListener('input',()=>{
  proj.music.volume=+$('musVol').value;proj.music.fadeIn=+$('musFadeIn').value||0;proj.music.fadeOut=+$('musFadeOut').value||0;
  saveDraft();refreshUI();
}));

/* ---------- narração pelo microfone ---------- */
let micRecorder=null,micStream=null,micChunks=[],micStartedAt=0;
async function startNarration(){
  const info=$('narrationInfo');
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){
    info.textContent='❌ Este navegador não grava pelo microfone aqui. Use o Chrome do Android ou do Mint.';return false}
  try{
    micStream=await navigator.mediaDevices.getUserMedia({audio:true});
  }catch(e){
    info.textContent='❌ Microfone não liberado. Toque em Permitir quando o aparelho pedir, ou libere o microfone nas permissões do navegador e tente de novo.';return false}
  micChunks=[];
  const mime=['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg;codecs=opus'].find(m=>MediaRecorder.isTypeSupported(m))||'';
  micRecorder=new MediaRecorder(micStream,mime?{mimeType:mime}:undefined);
  micRecorder.ondataavailable=e=>e.data.size&&micChunks.push(e.data);
  micRecorder.onstop=async()=>{
    micStream?.getTracks().forEach(t=>t.stop());micStream=null;
    const type=micRecorder.mimeType||mime||'audio/webm';
    const ext=type.includes('mp4')?'m4a':type.includes('ogg')?'ogg':'webm';
    const file=new File(micChunks,'narracao-ivan.'+ext,{type});
    if(musicFile)URL.revokeObjectURL(musicFile.url);
    musicFile={file,url:URL.createObjectURL(file)};musicEl.src=musicFile.url;
    computeWave(file).then(w=>{if(musicFile)musicFile.wave=w;paintWaves();refreshUI()});
    mutate(()=>{proj.music.name=file.name});syncMusicUI();refreshUI();
    $('narrationInfo').textContent='✅ Narração gravada ('+fmt((Date.now()-micStartedAt)/1000)+') e colocada na faixa de áudio. Ela entra na prévia e na exportação; ajuste o volume acima.';
    $('status').textContent='🎙️ Narração pronta na faixa de áudio.';
    $('recBtn').classList.remove('hidden');$('recStopBtn').classList.add('hidden');
  };
  micStartedAt=Date.now();micRecorder.start(250);
  $('recBtn').classList.add('hidden');$('recStopBtn').classList.remove('hidden');
  info.textContent='🔴 Gravando sua voz… fale e toque em Parar gravação.';
  return true;
}
function stopNarration(){if(micRecorder&&micRecorder.state!=='inactive')micRecorder.stop()}
$('recBtn').onclick=startNarration;
$('recStopBtn').onclick=stopNarration;

/* ---------- texto ---------- */
function syncTextUI(){ensureCards();const t=proj.text;$('txt').value=t.value;$('txtStart').value=t.start;$('txtEnd').value=t.end;$('txtFont').value=proj.fontFamily||'system';
  $('pos').value=t.pos;$('txtSize').value=t.size;$('txtSizeVal').textContent=t.size;
  $('txtColor').value=t.color;$('bgColor').value=t.bg;$('bgOn').checked=t.bgOn}
[['txt','value'],['txtColor','color'],['bgColor','bg']].forEach(([id,k])=>
  $(id).addEventListener('input',e=>{proj.text[k]=e.target.value;saveDraft();refreshUI();previewSelected()}));
$('pos').addEventListener('input',e=>{
  proj.text.pos=e.target.value;
  if(e.target.value!=='livre'){proj.text.x=.5;
    proj.text.y=e.target.value==='top'?.14:e.target.value==='center'?.5:.86}
  saveDraft();refreshUI();previewSelected()});
$('txtStart').addEventListener('input',e=>{proj.text.start=Math.max(0,+e.target.value||0);saveDraft();refreshUI();previewSelected()});
$('txtEnd').addEventListener('input',e=>{proj.text.end=Math.max(0,+e.target.value||0);saveDraft();refreshUI();previewSelected()});
$('txtSize').addEventListener('input',e=>{proj.text.size=+e.target.value;$('txtSizeVal').textContent=e.target.value;saveDraft();previewSelected()});
$('bgOn').addEventListener('change',e=>{proj.text.bgOn=e.target.checked;saveDraft();previewSelected()});
$('txtFont').addEventListener('change',e=>{proj.fontFamily=e.target.value;saveDraft();previewSelected();drawCard('intro',.5)});

/* ---------- legendas (.srt) ---------- */
function ensureCaptions(){if(!proj)return;if(!Array.isArray(proj.captions))proj.captions=[];
  if(!proj.captionStyle)proj.captionStyle={size:44,color:'#ffffff',bg:'#000000',bgOn:true,pos:'bottom'};
  const st=proj.captionStyle;
  if(st.highlightOn===undefined)st.highlightOn=false;
  if(!st.highlightColor)st.highlightColor='#ffc233';
  if(!['palavra','frase'].includes(st.highlightMode))st.highlightMode='palavra'}
const selCap=()=>proj?.captions?.find(c=>c.id===selectedCapId)||null;
function srtTimeToSec(t){const m=String(t).trim().match(/(\d+):(\d{2}):(\d{2})[,.](\d{1,3})/);if(!m)return null;
  return (+m[1])*3600+(+m[2])*60+(+m[3])+(+m[4].padEnd(3,'0'))/1000}
function secToSrtTime(s){s=Math.max(0,s);const h=Math.floor(s/3600),mi=Math.floor(s%3600/60),se=Math.floor(s%60),ms=Math.round((s-Math.floor(s))*1000);
  const p=(n,l=2)=>String(n).padStart(l,'0');return `${p(h)}:${p(mi)}:${p(se)},${p(ms,3)}`}
function parseSRT(text){
  const blocks=String(text).replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').split(/\n\s*\n/);
  const out=[];
  for(const b of blocks){
    const lines=b.split('\n').filter(l=>l.trim()!=='');if(!lines.length)continue;
    const ti=lines.findIndex(l=>l.includes('-->'));if(ti<0)continue;
    const [a,z]=lines[ti].split('-->');const start=srtTimeToSec(a),end=srtTimeToSec(z);
    const txt=lines.slice(ti+1).join(' ').replace(/<[^>]+>/g,'').trim();
    if(start===null||end===null||end<=start||!txt)continue;
    out.push({id:'cap'+Date.now()+'_'+out.length,start:+start.toFixed(3),end:+end.toFixed(3),text:txt});
  }
  return out.sort((x,y)=>x.start-y.start);
}
function vttTimeToSec(t){const m=String(t).trim().match(/(?:(\d+):)?(\d{1,2}):(\d{2})[,.](\d{1,3})/);if(!m)return null;
  return (+(m[1]||0))*3600+(+m[2])*60+(+m[3])+(+m[4].padEnd(3,'0'))/1000}
function secToVttTime(s){return secToSrtTime(s).replace(',','.')}
function parseVTT(text){
  const clean=String(text).replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')
    .replace(/^WEBVTT[^\n]*\n/,'').replace(/^(NOTE|STYLE|REGION)[^\n]*(\n[^\n]*)*?(?=\n\n|$)/gm,'');
  const out=[];
  for(const b of clean.split(/\n\s*\n/)){
    const lines=b.split('\n').filter(l=>l.trim()!=='');if(!lines.length)continue;
    const ti=lines.findIndex(l=>l.includes('-->'));if(ti<0)continue;
    const [a,z]=lines[ti].split('-->');
    const start=vttTimeToSec(a),end=vttTimeToSec(String(z).trim().split(/\s+/)[0]);
    const txt=lines.slice(ti+1).join(' ').replace(/<[^>]+>/g,'').trim();
    if(start===null||end===null||end<=start||!txt)continue;
    out.push({id:'cap'+Date.now()+'_'+out.length,start:+start.toFixed(3),end:+end.toFixed(3),text:txt});
  }
  return out.sort((x,y)=>x.start-y.start);
}
function parseCaptions(text,name){
  return (/\.vtt$/i.test(name||'')||/^\s*WEBVTT/.test(String(text)))?parseVTT(text):parseSRT(text);
}
function captionsToVTT(caps){
  return 'WEBVTT\n\n'+caps.slice().sort((a,b)=>a.start-b.start).map(c=>
    `${secToVttTime(c.start)} --> ${secToVttTime(c.end)}\n${c.text.trim()}\n`).join('\n');
}
function captionsToSRT(caps){
  return caps.slice().sort((a,b)=>a.start-b.start).map((c,i)=>
    `${i+1}\n${secToSrtTime(c.start)} --> ${secToSrtTime(c.end)}\n${c.text.trim()}\n`).join('\n');
}
function syncCaptionUI(){ensureCaptions();if(!proj)return;const st=proj.captionStyle;
  $('capPos').value=st.pos;$('capColor').value=st.color;$('capBg').value=st.bg;
  $('capSize').value=st.size;$('capSizeVal').textContent=st.size;$('capBgOn').checked=st.bgOn;
  $('capHlOn').checked=!!st.highlightOn;$('capHlColor').value=st.highlightColor||'#ffc233';
  $('capHlMode').value=st.highlightMode||'palavra';
  const c=selCap();$('capEditor').classList.toggle('hidden',!c);
  if(c){$('capText').value=c.text;$('capStart').value=c.start;$('capEnd').value=c.end}
  renderCaptionList();
}
function renderCaptionList(){
  const box=$('capList');if(!box||!proj)return;ensureCaptions();
  const caps=proj.captions;
  $('capInfo').textContent=caps.length?`${caps.length} legenda(s). Toque numa para editar; elas queimam no vídeo exportado.`:'Nenhuma legenda ainda.';
  box.innerHTML=caps.map(c=>`<div class="capItem ${c.id===selectedCapId?'sel':''}" data-cap="${c.id}"><b>${fmt(c.start)} → ${fmt(c.end)}</b> · ${esc(c.text)}</div>`).join('');
  box.querySelectorAll('.capItem').forEach(el=>el.onclick=()=>{selectedCapId=el.dataset.cap;syncCaptionUI();refreshUI();previewCaption()});
}
function previewCaption(){
  const c=selCap();if(!c||playing)return;
  const total=totalDur();let acc=0,idx=0;
  for(let i=0;i<proj.clips.length;i++){if(c.start<acc+clipDur(proj.clips[i])){idx=i;break}acc+=clipDur(proj.clips[i])}
  const clip=proj.clips[idx];
  if(clip&&files.has(clip.id)){selectedId=clip.id;previewSelected().then(()=>{drawFrame(clip,c.start+0.01,0.6)});refreshUI()}
  else drawPlaceholder();
}
$('srtInput').addEventListener('change',async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  try{const caps=parseCaptions(await file.text(),file.name);
    if(!caps.length){$('status').textContent='Não achei legendas válidas nesse arquivo (.srt/.vtt).';return}
    mutate(()=>{proj.captions=caps;selectedCapId=caps[0].id});
    syncCaptionUI();previewCaption();
    $('status').textContent=`${caps.length} legenda(s) importadas de ${file.name}. Confira na prévia.`;
  }catch(err){$('status').textContent='Erro ao ler a legenda: '+err.message}
});
$('capAdd').onclick=()=>{
  ensureCaptions();const last=proj.captions[proj.captions.length-1];
  const start=last?+(last.end+0.2).toFixed(1):0;
  const c={id:'cap'+Date.now(),start,end:+(start+2).toFixed(1),text:'Nova legenda'};
  mutate(()=>{proj.captions.push(c);proj.captions.sort((a,b)=>a.start-b.start);selectedCapId=c.id});
  syncCaptionUI();previewCaption();$('capText').focus();$('capText').select();
};
$('capDel').onclick=()=>{const c=selCap();if(!c)return;
  mutate(()=>{proj.captions=proj.captions.filter(x=>x.id!==c.id);selectedCapId=proj.captions[0]?.id||null});
  syncCaptionUI();previewSelected();$('status').textContent='Legenda apagada.'};
$('capText').addEventListener('input',e=>{const c=selCap();if(!c)return;c.text=e.target.value;saveDraft();renderCaptionList();renderTimeline();previewCaption()});
[['capStart','start'],['capEnd','end']].forEach(([id,k])=>$(id).addEventListener('input',e=>{
  const c=selCap();if(!c)return;const v=Math.max(0,+e.target.value||0);
  c[k]=k==='end'?Math.max(c.start+0.1,v):Math.min(v,Math.max(0,c.end-0.1));
  proj.captions.sort((a,b)=>a.start-b.start);saveDraft();renderCaptionList();renderTimeline();previewCaption()}));
[['capPos','pos'],['capColor','color'],['capBg','bg']].forEach(([id,k])=>$(id).addEventListener('input',e=>{
  ensureCaptions();proj.captionStyle[k]=e.target.value;saveDraft();previewCaption()}));
$('capSize').addEventListener('input',e=>{ensureCaptions();proj.captionStyle.size=+e.target.value;
  $('capSizeVal').textContent=e.target.value;saveDraft();previewCaption()});
$('capBgOn').addEventListener('change',e=>{ensureCaptions();proj.captionStyle.bgOn=e.target.checked;saveDraft();previewCaption()});
$('capHlOn').addEventListener('change',e=>{ensureCaptions();proj.captionStyle.highlightOn=e.target.checked;saveDraft();previewCaption();
  $('status').textContent=e.target.checked?'✨ Destaque da legenda ligado: a palavra falada acende na cor escolhida.':'Destaque da legenda desligado.'});
[['capHlColor','highlightColor'],['capHlMode','highlightMode']].forEach(([id,k])=>$(id).addEventListener('input',e=>{
  ensureCaptions();proj.captionStyle[k]=e.target.value;saveDraft();previewCaption()}));
$('srtExport').onclick=()=>{
  ensureCaptions();
  if(!proj.captions.length){$('status').textContent='Nenhuma legenda para exportar ainda.';return}
  const srt=captionsToSRT(proj.captions);
  window.__lastSrt=srt;
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([srt],{type:'text/plain;charset=utf-8'}));
  a.download=(proj.name||'fenix-editor').replace(/[^\w\- ]+/g,'').trim().replace(/\s+/g,'-').toLowerCase()+'-legendas.srt';
  document.body.appendChild(a);a.click();a.remove();
  $('status').textContent='Arquivo .srt baixado com '+proj.captions.length+' legenda(s).';
};

$('vttExport').onclick=()=>{
  ensureCaptions();
  if(!proj.captions.length){$('status').textContent='Nenhuma legenda para exportar ainda.';return}
  const vtt=captionsToVTT(proj.captions);window.__lastVtt=vtt;
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([vtt],{type:'text/vtt;charset=utf-8'}));
  a.download=(proj.name||'fenix-editor').replace(/[^\w\- ]+/g,'').trim().replace(/\s+/g,'-').toLowerCase()+'-legendas.vtt';
  document.body.appendChild(a);a.click();a.remove();
  $('status').textContent='Arquivo .vtt baixado com '+proj.captions.length+' legenda(s).';
};

/* ---------- cortes de cena (.json) ---------- */
// Formato Fênix: {"formato":"fenix-cortes","versao":1,"video":"nome.mp4","duracao":12.3,"cortes":[2.5,5.0]}
// Tempos em segundos do vídeo ORIGINAL. Também aceita: [2.5,5.0],
// {"cortes":[{"tempo":2.5}]}, {"cenas":[{"inicio":0,"fim":2.5},{"inicio":2.5,"fim":5}]}.
function parseCortes(data){
  let arr=null;
  if(Array.isArray(data))arr=data;
  else if(data&&Array.isArray(data.cortes))arr=data.cortes;
  else if(data&&Array.isArray(data.cenas)){
    arr=[];data.cenas.forEach((c,i)=>{if(i>0&&isFinite(+c.inicio))arr.push(+c.inicio);
      else if(i>0&&isFinite(+data.cenas[i-1].fim))arr.push(+data.cenas[i-1].fim)});
  }
  if(!arr)return null;
  const tempos=arr.map(x=>{
    if(typeof x==='number')return x;
    if(x&&typeof x==='object'){
      if(isFinite(+x.tempo))return +x.tempo;
      if(isFinite(+x.time))return +x.time;
      if(isFinite(+x.inicio))return +x.inicio;
      if(isFinite(+x.start))return +x.start;
    }
    return NaN;
  }).filter(t=>isFinite(t)&&t>0).sort((a,b)=>a-b);
  const limpos=[];
  tempos.forEach(t=>{if(!limpos.length||t-limpos[limpos.length-1]>0.05)limpos.push(+t.toFixed(3))});
  return limpos;
}
function applyCortes(tempos){
  const c=selClip();if(!c)return{ok:false,msg:'Selecione um clipe primeiro.'};
  const dentro=tempos.filter(t=>t>c.start+0.1&&t<c.end-0.1);
  const fora=tempos.length-dentro.length;
  if(!dentro.length)return{ok:false,msg:`Nenhum corte cai dentro do trecho selecionado (${fmt(c.start)} a ${fmt(c.end)}). Nada foi alterado.`};
  const resumo=`Aplicar ${dentro.length} corte(s) de cena no clipe “${c.name}”?\n\n`+
    `Tempos: ${dentro.map(t=>fmt(t)).join(', ')}\n`+
    `O clipe vira ${dentro.length+1} clipes na linha do tempo.`+
    (fora?`\n${fora} tempo(s) fora do trecho serão ignorados.`:'')+
    `\nDá para desfazer com o botão ↩.`;
  if(!confirm(resumo))return{ok:false,msg:'Importação de cortes cancelada. Nada foi alterado.'};
  const i=proj.clips.indexOf(c),pontos=[c.start,...dentro,c.end],novos=[];
  mutate(()=>{
    for(let k=0;k<pontos.length-1;k++){
      const n={...c,id:k===0?c.id:'c'+(++seq)+Date.now()+'_'+k,start:pontos[k],end:pontos[k+1]};
      novos.push(n);
      if(files.has(c.id))files.set(n.id,files.get(c.id));
    }
    proj.clips.splice(i,1,...novos);selectedId=novos[0].id;
  });
  previewSelected();
  return{ok:true,cortes:dentro.length,clipes:novos.length,fora,
    msg:`✂ ${dentro.length} corte(s) aplicado(s): o clipe virou ${novos.length} clipes (${dentro.map(t=>fmt(t)).join(', ')}).`};
}
$('cutsInput').addEventListener('change',async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  if(!selClip()){$('cutsInfo').textContent='Importe um vídeo e selecione o clipe antes de importar os cortes.';return}
  try{
    const data=JSON.parse(await file.text());
    const tempos=parseCortes(data);
    if(!tempos||!tempos.length)throw new Error('não achei tempos válidos. Esperado {"cortes":[2.5,5.0]} em segundos.');
    const r=applyCortes(tempos);
    $('cutsInfo').textContent=r.msg;$('status').textContent=r.msg;
    window.__lastCortesResult=r;
  }catch(err){
    $('cutsInfo').textContent='Erro ao ler o cortes.json: '+err.message;
    $('status').textContent='Erro ao ler o cortes.json: '+err.message;
  }
});
$('cutsExport').onclick=()=>{
  const c=selClip();
  if(!c){$('cutsInfo').textContent='Selecione um clipe para exportar os cortes dele.';return}
  // cortes atuais = fronteiras entre clipes vizinhos do mesmo vídeo original
  const cortes=[];
  proj.clips.forEach((x,i)=>{
    const prev=proj.clips[i-1];
    if(prev&&x.name===c.name&&prev.name===c.name&&Math.abs(prev.end-x.start)<0.06)cortes.push(+x.start.toFixed(3));
  });
  const data={formato:'fenix-cortes',versao:1,video:c.name,duracao:+c.duration.toFixed(3),cortes};
  const txt=JSON.stringify(data,null,2);
  window.__lastCortes=txt;
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([txt],{type:'application/json'}));
  a.download='cortes.json';document.body.appendChild(a);a.click();a.remove();
  $('cutsInfo').textContent=cortes.length
    ?`cortes.json baixado com ${cortes.length} corte(s) do vídeo “${c.name}”: ${cortes.map(t=>fmt(t)).join(', ')}.`
    :'cortes.json baixado sem cortes (este vídeo ainda não foi dividido). Importe um cortes.json do detector de cenas para dividir.';
};

/* ---------- remover silêncios (.json) ---------- */
// Formato Fênix: {"formato":"fenix-silencios","versao":1,"video":"nome.mp4",
//   "duracao":62.4,"silencios":[{"inicio":3.2,"fim":5.8}]}
// Tempos em segundos do vídeo ORIGINAL. Também aceita {"silences":[{"start":3.2,"end":5.8}]},
// {"trechos":[...]} e lista pura [[3.2,5.8]] ou [{"inicio":3.2,"fim":5.8}].
function parseSilencios(data){
  let arr=null;
  if(Array.isArray(data))arr=data;
  else if(data&&Array.isArray(data.silencios))arr=data.silencios;
  else if(data&&Array.isArray(data.silences))arr=data.silences;
  else if(data&&Array.isArray(data.trechos))arr=data.trechos;
  if(!arr)return null;
  const pares=arr.map(x=>{
    if(Array.isArray(x)&&x.length>=2)return{inicio:+x[0],fim:+x[1]};
    if(x&&typeof x==='object'){
      const ini=isFinite(+x.inicio)?+x.inicio:isFinite(+x.start)?+x.start:NaN;
      const fim=isFinite(+x.fim)?+x.fim:isFinite(+x.end)?+x.end:NaN;
      return{inicio:ini,fim};
    }
    return{inicio:NaN,fim:NaN};
  }).filter(p=>isFinite(p.inicio)&&isFinite(p.fim)&&p.fim>p.inicio&&p.fim>0)
    .map(p=>({inicio:Math.max(0,+p.inicio.toFixed(3)),fim:+p.fim.toFixed(3)}))
    .sort((a,b)=>a.inicio-b.inicio);
  const limpos=[];
  pares.forEach(p=>{
    const ult=limpos[limpos.length-1];
    if(ult&&p.inicio<=ult.fim+0.05)ult.fim=Math.max(ult.fim,p.fim);
    else limpos.push({...p});
  });
  return limpos;
}
function applySilencios(pares,margem,options={}){
  const c=selClip();if(!c)return{ok:false,msg:'Selecione um clipe primeiro.'};
  if(isFoto(c))return{ok:false,msg:'Foto não tem silêncio para remover. Selecione um clipe de vídeo.'};
  margem=Math.max(0,Math.min(1,+margem||0));
  // intersecta com o trecho do clipe e mantém a folga em cada ponta
  const dentro=[];
  pares.forEach(p=>{
    const ini=Math.max(c.start,p.inicio)+margem, fim=Math.min(c.end,p.fim)-margem;
    if(fim-ini>=0.15)dentro.push({inicio:+ini.toFixed(3),fim:+fim.toFixed(3)});
  });
  if(!dentro.length)return{ok:false,msg:`Nenhum silêncio cai dentro do trecho selecionado (${fmt(c.start)} a ${fmt(c.end)}), já descontando a folga. Nada foi alterado.`};
  // trechos que sobram = complemento dos silêncios dentro do clipe
  const sobram=[];let cursor=c.start;
  dentro.forEach(p=>{if(p.inicio-cursor>=0.1)sobram.push([cursor,p.inicio]);cursor=Math.max(cursor,p.fim)});
  if(c.end-cursor>=0.1)sobram.push([cursor,c.end]);
  if(!sobram.length)return{ok:false,msg:'Os silêncios cobrem o clipe inteiro; não sobraria nada. Nada foi alterado.'};
  const removido=dentro.reduce((a,p)=>a+(p.fim-p.inicio),0);
  const resumo=`Remover ${dentro.length} trecho(s) silencioso(s) do clipe “${c.name}”?\n\n`+
    dentro.map(p=>`🔇 ${fmt(p.inicio)} → ${fmt(p.fim)}`).join('\n')+
    `\n\nSaem ${fmt(removido)} de silêncio; o clipe vira ${sobram.length} pedaço(s) juntados na linha do tempo.`+
    `\nLegendas já importadas não se reajustam sozinhas.`+
    `\nDá para desfazer com o botão ↩.`;
  if(options.confirm!==false&&!confirm(resumo))return{ok:false,cancelled:true,msg:'Remoção de silêncios cancelada. Nada foi alterado.'};
  const i=proj.clips.indexOf(c),novos=[];
  mutate(()=>{
    sobram.forEach(([a,b],k)=>{
      const n={...c,id:k===0?c.id:'c'+(++seq)+Date.now()+'_s'+k,start:+a.toFixed(3),end:+b.toFixed(3)};
      novos.push(n);
      if(files.has(c.id))files.set(n.id,files.get(c.id));
    });
    proj.clips.splice(i,1,...novos);selectedId=novos[0].id;
  });
  previewSelected();
  return{ok:true,silencios:dentro.length,removido:+removido.toFixed(2),clipes:novos.length,
    msg:`🔇 ${dentro.length} silêncio(s) removido(s): saíram ${fmt(removido)} e o clipe virou ${novos.length} pedaço(s). Confira na prévia.`};
}
/* ---------- detectar silêncios no próprio navegador ---------- */
let silenceDetecting=false;
function silenceSettingsFromUI(){
  const pf=loadProfile();
  const thresholdDb=Math.max(-60,Math.min(-15,+$('silThreshold')?.value||pf.silenceThresholdDb||-35));
  const minDur=Math.max(.3,Math.min(5,+$('silMinDur')?.value||pf.silenceMinDur||.6));
  const margin=Math.max(0,Math.min(1,+$('silMargin')?.value||0));
  return{thresholdDb,minDur,margin,autoDetect:!!$('silAutoOnImport')?.checked,autoApply:!!$('silAutoApply')?.checked};
}
function syncSilenceUI(){
  const pf=loadProfile();
  if($('silThreshold'))$('silThreshold').value=pf.silenceThresholdDb;
  if($('silMinDur'))$('silMinDur').value=pf.silenceMinDur;
  if($('silMargin'))$('silMargin').value=pf.silenceMargin;
  if($('silAutoOnImport'))$('silAutoOnImport').checked=!!pf.silenceAutoDetect;
  if($('silAutoApply'))$('silAutoApply').checked=!!pf.silenceAutoApply;
}
function saveSilenceSettingsFromUI(){
  const st=silenceSettingsFromUI(),pf=loadProfile();
  pf.silenceThresholdDb=st.thresholdDb;pf.silenceMinDur=st.minDur;pf.silenceMargin=st.margin;
  pf.silenceAutoDetect=st.autoDetect;pf.silenceAutoApply=st.autoApply;
  saveProfile(pf);if(typeof syncProfileUI==='function')syncProfileUI();
  return pf;
}
function setSilenceProgress(pct,stage){
  const box=$('silProgress');if(!box)return;
  pct=Math.max(0,Math.min(100,Math.round(pct)));
  box.classList.remove('hidden');
  $('silProgressBar').value=pct;$('silProgressPct').textContent=pct+'%';
  if(stage)$('silProgressStage').textContent=stage;
}
async function detectSilencesInClip(clip,settings,onProgress){
  const entry=files.get(clip.id);
  if(!entry?.file)throw new Error('o arquivo deste clipe não está ligado. Reconecte o vídeo e tente de novo.');
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)throw new Error('este navegador não oferece análise de áudio (WebAudio). Use o silencios.json do Mint/Kaggle.');
  onProgress?.(5,'Lendo o arquivo do clipe…');
  const bytes=await entry.file.arrayBuffer();
  onProgress?.(12,'Decodificando o áudio no aparelho…');
  const ac=computeWave._ac||(computeWave._ac=new AC());
  let buffer;
  try{buffer=await ac.decodeAudioData(bytes.slice(0))}
  catch(e){throw new Error('não consegui decodificar o áudio deste vídeo neste navegador. Ele pode não ter trilha de áudio ou usar codec não suportado; o silencios.json continua como alternativa.')}
  const sr=buffer.sampleRate,channels=[];
  for(let ch=0;ch<buffer.numberOfChannels;ch++)channels.push(buffer.getChannelData(ch));
  const start=Math.max(0,clip.start||0),end=Math.min(buffer.duration,clip.end||buffer.duration);
  if(end-start<.2)throw new Error('o trecho selecionado é curto demais para analisar.');
  const winSec=.02,win=Math.max(1,Math.round(sr*winSec));
  const first=Math.floor(start*sr),last=Math.min(buffer.length,Math.ceil(end*sr));
  const totalWins=Math.max(1,Math.ceil((last-first)/win));
  const threshold=Math.pow(10,settings.thresholdDb/20);
  const silent=[];
  for(let w=0;w<totalWins;w++){
    const a=first+w*win,b=Math.min(last,a+win);
    let sum=0,n=0;
    // Amostragem dentro da janela: rápida em vídeo longo e suficiente para RMS.
    const step=Math.max(1,Math.floor((b-a)/240));
    for(let i=a;i<b;i+=step){
      let peak=0;
      for(const data of channels)peak=Math.max(peak,Math.abs(data[i]||0));
      sum+=peak*peak;n++;
    }
    const rms=n?Math.sqrt(sum/n):0;
    silent.push(rms<threshold);
    if(w%250===0||w===totalWins-1){
      onProgress?.(15+80*(w+1)/totalWins,'Analisando o volume do clipe…');
      if(w%1000===0)await new Promise(r=>setTimeout(r,0));
    }
  }
  // Fecha microinterrupções sonoras menores que 0,15s dentro de uma pausa.
  const bridge=Math.max(1,Math.round(.15/winSec));
  for(let i=0;i<silent.length;){
    if(silent[i]){i++;continue}
    let j=i;while(j<silent.length&&!silent[j])j++;
    if(i>0&&j<silent.length&&j-i<=bridge)for(let k=i;k<j;k++)silent[k]=true;
    i=j;
  }
  const pares=[];let runStart=null;
  for(let i=0;i<=silent.length;i++){
    if(i<silent.length&&silent[i]&&runStart===null)runStart=i;
    if((i===silent.length||!silent[i])&&runStart!==null){
      const ini=start+runStart*winSec,fim=Math.min(end,start+i*winSec);
      if(fim-ini>=settings.minDur)pares.push({inicio:+ini.toFixed(3),fim:+fim.toFixed(3)});
      runStart=null;
    }
  }
  onProgress?.(100,'Análise concluída.');
  return pares;
}
async function detectAndRemoveSilences(options={}){
  const c=selClip();
  const finish=r=>{window.__lastSilenceResult=r;if($('silInfo'))$('silInfo').textContent=r.msg;$('status').textContent=r.msg;return r};
  if(silenceDetecting)return finish({ok:false,msg:'Já estou analisando os silêncios. Aguarde a porcentagem terminar.'});
  if(!c)return finish({ok:false,msg:'Importe um vídeo e selecione o clipe antes de detectar os silêncios.'});
  if(isFoto(c))return finish({ok:false,msg:'Foto não tem silêncio para remover. Selecione um clipe de vídeo.'});
  const pf=options.fromImport?loadProfile():saveSilenceSettingsFromUI();
  const settings={thresholdDb:pf.silenceThresholdDb,minDur:pf.silenceMinDur,margin:pf.silenceMargin};
  silenceDetecting=true;
  const btn=$('silAutoBtn');if(btn)btn.disabled=true;
  setSilenceProgress(0,'Preparando a análise…');
  if($('silInfo'))$('silInfo').textContent='🔇 Analisando o áudio do clipe selecionado aqui no aparelho…';
  try{
    const pares=await detectSilencesInClip(c,settings,setSilenceProgress);
    window.__lastDetectedSilences=pares;
    if(!pares.length)return finish({ok:false,detected:0,msg:`Nenhum silêncio de pelo menos ${fmt(settings.minDur)} abaixo de ${settings.thresholdDb} dB foi encontrado neste trecho. Nada foi alterado.`});
    const r=applySilencios(pares,settings.margin,{confirm:options.confirm!==false});
    return finish({...r,detected:pares.length,pares});
  }catch(err){
    setSilenceProgress(100,'Não foi possível analisar.');
    return finish({ok:false,msg:'❌ Não consegui detectar os silêncios: '+(err.message||err)});
  }finally{
    silenceDetecting=false;if(btn)btn.disabled=false;
  }
}
['silThreshold','silMinDur','silMargin','silAutoOnImport','silAutoApply'].forEach(id=>{
  const el=$(id);if(el)el.addEventListener('change',()=>{
    const pf=saveSilenceSettingsFromUI();
    $('silInfo').textContent=pf.silenceAutoDetect
      ?'✓ Salvo em Meu padrão: ao importar vídeo, detecto os silêncios '+(pf.silenceAutoApply?'e aplico sem confirmar.':'e peço sua confirmação antes de cortar.')
      :'✓ Ajustes de silêncio salvos em Meu padrão. Detecção ao importar desligada.';
  });
});
if($('silAutoBtn'))$('silAutoBtn').onclick=()=>detectAndRemoveSilences({confirm:true});
syncSilenceUI();

$('silInput').addEventListener('change',async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  if(!selClip()){$('silInfo').textContent='Importe um vídeo e selecione o clipe antes de importar os silêncios.';return}
  try{
    const data=JSON.parse(await file.text());
    const pares=parseSilencios(data);
    if(!pares||!pares.length)throw new Error('não achei trechos válidos. Esperado {"silencios":[{"inicio":3.2,"fim":5.8}]} em segundos.');
    const r=applySilencios(pares,+$('silMargin').value);
    $('silInfo').textContent=r.msg;$('status').textContent=r.msg;
    window.__lastSilenceResult=r;
  }catch(err){
    $('silInfo').textContent='Erro ao ler o silencios.json: '+err.message;
    $('status').textContent='Erro ao ler o silencios.json: '+err.message;
  }
});


/* ---------- progresso da exportação (porcentagem grande) ---------- */
function fmtRelogio(s){s=Math.max(0,Math.round(s));const m=Math.floor(s/60),r=s%60;
  return m>0?m+':'+String(r).padStart(2,'0'):r+'s'}
function setExportStage(label){exportStageLabel=label;
  const el=$('exportStage');if(el&&exporting)el.textContent=label}
function showExportProgress(total){
  exportStartAt=performance.now();exportPctShown=0;
  const box=$('exportProgress');if(box)box.classList.remove('hidden');
  const pct=$('exportPct'),bar=$('exportBar'),times=$('exportTimes');
  if(pct)pct.textContent='0%';if(bar)bar.style.width='0%';
  setExportStage('Preparando a exportação…');
  if(times)times.textContent=total?`Vídeo de ${fmt(total)} · a gravação é em tempo real`:'';
  if(box)box.scrollIntoView({behavior:'smooth',block:'center'});
}
function updateExportProgress(seqT,total){
  if(!exporting||!total)return;
  /* Durante a gravação o teto é 99%: 100% só quando o arquivo fecha. */
  const pct=Math.max(exportPctShown,Math.min(99,Math.floor(100*Math.max(0,seqT)/total)));
  exportPctShown=pct;
  const pctEl=$('exportPct'),bar=$('exportBar'),times=$('exportTimes'),stageEl=$('exportStage');
  if(pctEl)pctEl.textContent=pct+'%';
  if(bar)bar.style.width=pct+'%';
  if(stageEl&&exportStageLabel)stageEl.textContent=exportStageLabel;
  const decorrido=exportStartAt?(performance.now()-exportStartAt)/1000:0;
  const restante=pct>=3?decorrido*(100-pct)/pct:Math.max(0,total-seqT);
  if(times)times.textContent=`Decorrido ${fmtRelogio(decorrido)} · faltam ~${fmtRelogio(restante)} · ${fmt(Math.min(seqT,total))} de ${fmt(total)} do vídeo`;
}
function finishExportProgress(ok){
  const pctEl=$('exportPct'),bar=$('exportBar'),times=$('exportTimes'),stageEl=$('exportStage');
  const decorrido=exportStartAt?(performance.now()-exportStartAt)/1000:0;
  if(ok){exportPctShown=100;
    if(pctEl)pctEl.textContent='100%';if(bar)bar.style.width='100%';
    if(stageEl)stageEl.textContent='✅ Exportação concluída!';
    if(times)times.textContent=`Levou ${fmtRelogio(decorrido)} · vídeo pronto para baixar ou compartilhar`;
  }else{
    if(stageEl)stageEl.textContent=`Exportação cancelada em ${exportPctShown}%`;
    if(times)times.textContent=`Decorrido ${fmtRelogio(decorrido)} · nenhum arquivo foi gerado`;
  }
}
function setSeqProgress(seqT,total){
  $('prog').value=total?100*seqT/total:0;
  updateExportProgress(seqT,total);
}

/* ---------- reprodução ---------- */
function seekTo(t){return new Promise(res=>{
  if(Math.abs(player.currentTime-t)<0.03&&player.readyState>=2)return res();
  const done=()=>{player.removeEventListener('seeked',done);res()};
  player.addEventListener('seeked',done);player.currentTime=t;setTimeout(done,1200)})}
async function previewSelected(playIt){
  const c=selClip();if(!c||playing)return;
  const f=files.get(c.id);if(!f&&!c.autoScene){drawPlaceholder();return}
  if(isFoto(c)){const before=proj.clips.slice(0,proj.clips.indexOf(c)).reduce((a,x)=>a+clipDur(x),0);
    drawFrame(c,before,0.6);setPlayhead(before);
    if(playIt)playSequence(proj.clips.indexOf(c));return}
  if(player.src!==f.url){player.src=f.url;await new Promise(r=>player.onloadedmetadata=r)}
  player.playbackRate=c.speed;player.volume=c.volume;
  await seekTo(c.start);
  const before=proj.clips.slice(0,proj.clips.indexOf(c)).reduce((a,x)=>a+clipDur(x),0);
  drawFrame(c,before,0.6);setPlayhead(before);
  if(playIt)playSequence(proj.clips.indexOf(c));
}
let audioCtx=null,playerGain=null,musicGain=null,exportDest=null;
function ensureAudio(){
  if(audioCtx)return true;
  try{
    audioCtx=new(window.AudioContext||window.webkitAudioContext)();
    const ps=audioCtx.createMediaElementSource(player);
    playerGain=audioCtx.createGain();ps.connect(playerGain);playerGain.connect(audioCtx.destination);
    const ms=audioCtx.createMediaElementSource(musicEl);
    musicGain=audioCtx.createGain();ms.connect(musicGain);musicGain.connect(audioCtx.destination);
    if(typeof prepareTrackAudio==='function')prepareTrackAudio();
    return true;
  }catch(e){return false}
}
function musicVolumeAt(t,total){
  const m=proj.music;let v=m.volume;
  if(m.fadeIn>0&&t<m.fadeIn)v*=t/m.fadeIn;
  if(m.fadeOut>0&&t>total-m.fadeOut)v*=Math.max(0,(total-t)/m.fadeOut);
  return Math.min(1,Math.max(0,v));
}
async function playClip(c,before,total,seqBefore=before){
  const f=files.get(c.id);if(!f&&!c.autoScene)return;
  if(isFoto(c)){
    const dur=clipDur(c);let elapsed=0,last=performance.now();
    await new Promise(res=>{
      const tick=now=>{
        const dt=Math.min(.1,(now-last)/1000);last=now;
        if(stopFlag)return res();
        if(!paused)elapsed+=dt;
        const clipT=Math.min(dur,elapsed),gt=before+clipT,seqT=seqBefore+clipT;
        drawFrame(c,gt,clipT);setPlayhead(gt);
        if(musicFile&&!musicEl.paused){const mv=musicVolumeAt(seqT,total);
          if(musicGain)musicGain.gain.value=mv;else musicEl.volume=mv}
        setSeqProgress(seqT,total);
        if(stopFlag||elapsed>=dur)return res();
        requestAnimationFrame(tick);
      };requestAnimationFrame(tick);
    });
    return;
  }
  if(player.src!==f.url){player.src=f.url;await new Promise(r=>player.onloadedmetadata=r)}
  await seekTo(c.start);
  player.playbackRate=c.speed;player.volume=Math.min(1,c.volume);
  if(playerGain)playerGain.gain.value=c.volume;
  await player.play();
  await new Promise(res=>{
    const tick=()=>{
      if(stopFlag){player.pause();return res()}
      if(paused){requestAnimationFrame(tick);return}
      const clipT=Math.max(0,(Math.min(c.end,player.currentTime)-c.start)/(c.speed||1));
      const gt=before+clipT,seqT=seqBefore+clipT;
      drawFrame(c,gt,clipT);setPlayhead(gt);
      if(musicFile&&!musicEl.paused){
        const mv=musicVolumeAt(seqT,total);
        if(musicGain)musicGain.gain.value=mv;else musicEl.volume=mv;
      }
      setSeqProgress(seqT,total);
      if(stopFlag||player.currentTime>=c.end-0.03||player.ended){player.pause();return res()}
      requestAnimationFrame(tick);
    };tick();
  });
}
async function playCard(kind,seqStart,total){
  const dur=kind==='intro'?introDur():outroDur();if(dur<=0)return;
  $('status').textContent=(exporting?'Exportando':'Tocando')+(kind==='intro'?' abertura…':' encerramento…');
  if(exporting)setExportStage(kind==='intro'?'Gravando a abertura…':'Gravando o encerramento…');
  let elapsed=0,last=performance.now();
  await new Promise(res=>{
    const tick=now=>{
      const dt=Math.min(.1,(now-last)/1000);last=now;
      if(!paused)elapsed+=dt;
      const seqT=seqStart+Math.min(dur,elapsed);
      drawCard(kind,dur?elapsed/dur:1);
      if(musicFile&&!musicEl.paused){const mv=musicVolumeAt(seqT,total);
        if(musicGain)musicGain.gain.value=mv;else musicEl.volume=mv}
      setSeqProgress(seqT,total);
      if(stopFlag||elapsed>=dur)return res();
      requestAnimationFrame(tick);
    };requestAnimationFrame(tick);
  });
}
async function playSequence(fromIdx=0){
  if(!proj.clips.length||playing)return;
  updateTextDrag();
  playing=true;paused=false;stopFlag=false;refreshUI();
  $('pauseBtn').textContent='⏸ Pausar';
  const total=sequenceDur();
  let before=proj.clips.slice(0,fromIdx).reduce((a,c)=>a+clipDur(c),0);
  let seqBefore=(fromIdx===0?introDur():0)+before;
  if(musicFile){musicEl.currentTime=seqBefore;musicEl.volume=musicVolumeAt(seqBefore,total);
    if(musicGain)musicGain.gain.value=musicVolumeAt(seqBefore,total);
    musicEl.play().catch(()=>{})}
  try{
    if(fromIdx===0&&!stopFlag)await playCard('intro',0,total);
    for(let i=fromIdx;i<proj.clips.length;i++){
      if(stopFlag)break;
      selectedId=proj.clips[i].id;refreshUI();
      $('status').textContent=(exporting?'Exportando':'Tocando')+` clipe ${i+1} de ${proj.clips.length}…`;
      if(exporting)setExportStage(`Gravando o clipe ${i+1} de ${proj.clips.length}…`);
      await playClip(proj.clips[i],before,total,seqBefore);before+=clipDur(proj.clips[i]);seqBefore+=clipDur(proj.clips[i]);
    }
    if(!stopFlag&&totalDur()>mainDur()){
      const tailStart=mainDur(),tailDur=totalDur()-mainDur();let elapsed=0,last=performance.now();
      await new Promise(res=>{
        const tick=now=>{
          const dt=Math.min(.1,(now-last)/1000);last=now;
          if(stopFlag)return res();
        if(!paused)elapsed+=dt;
          const gt=tailStart+Math.min(tailDur,elapsed);
          ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);
          if(typeof drawTrackLayers==='function')drawTrackLayers(gt);
          drawOverlayText(gt);drawCaptionText(gt);drawCTA(gt);
          setPlayhead(gt);setSeqProgress(introDur()+gt,total);
          if(stopFlag||elapsed>=tailDur)return res();
          requestAnimationFrame(tick);
        };requestAnimationFrame(tick);
      });
    }
    if(!stopFlag)await playCard('outro',introDur()+totalDur(),total);
    if(!stopFlag)$('prog').value=100;
    $('status').textContent=stopFlag?(exporting?'Exportação cancelada.':'Parado.'):(exporting?'Exportação terminando…':'Prévia terminada.');
  }catch(err){$('status').textContent='Erro ao tocar: '+err.message}
  musicEl.pause();playing=false;paused=false;refreshUI();
}
function stopPlayback(){stopFlag=true;player.pause();musicEl.pause();if(typeof pauseTrackMedia==='function')pauseTrackMedia()}
$('playBtn').onclick=async()=>{ensureAudio();if(audioCtx)await audioCtx.resume().catch(()=>{});playSequence(0)};
$('pauseBtn').onclick=()=>{paused=!paused;
  if(paused){player.pause();musicEl.pause();if(typeof pauseTrackMedia==='function')pauseTrackMedia();$('pauseBtn').textContent='▶ Continuar'}
  else{player.play().catch(()=>{});if(musicFile)musicEl.play().catch(()=>{});$('pauseBtn').textContent='⏸ Pausar'}};
$('stopBtn').onclick=stopPlayback;



/* O restante do editor (presets, Meu padrão, projeto portátil, PWA, capa
   e exportação) vive em extras.js, carregado logo depois deste arquivo.
   A divisão é só pelo limite de upload por arquivo do conector Vercel;
   a ordem e o escopo são os mesmos de um arquivo único. */
