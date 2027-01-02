'use strict';
/* Fênix Editor — parte 2 (presets, Meu padrão, projeto portátil, PWA,
   capa PNG e exportação). Carregado depois de app.js, mesmo escopo. */
/* ---------- presets pessoais do Ivan + biblioteca local ---------- */
const FENIX_PRESETS=[
 {id:'sofia',icon:'🦉',name:'Sofia — Português Fácil',desc:'9:16 · título em cima · legenda embaixo',projectName:'Sofia — Português Fácil',ratio:'9:16',quality:'720',
  text:{value:'Sofia, a menina filósofa',start:0,end:0,pos:'top',x:.5,y:.14,size:54,color:'#ffffff',bg:'#000000',bgOn:true},
  captionStyle:{size:44,color:'#ffffff',bg:'#000000',bgOn:true,pos:'bottom'},music:{volume:.25,fadeIn:.5,fadeOut:1},
  clipDefaults:{filter:'nenhum',transition:'fade',speed:1,volume:1}},
 {id:'desenhora',icon:'🕰️',name:'Desenhora',desc:'9:16 · “Você lembra desse desenho?” · retrô',projectName:'Desenhora',ratio:'9:16',quality:'720',
  text:{value:'Você lembra desse desenho?',start:0,end:0,pos:'top',x:.5,y:.14,size:56,color:'#ffffff',bg:'#000000',bgOn:true},
  captionStyle:{size:44,color:'#ffffff',bg:'#000000',bgOn:true,pos:'bottom'},music:{volume:.35,fadeIn:.5,fadeOut:1},
  clipDefaults:{filter:'retro',transition:'fade',speed:1,volume:1}},
 {id:'dica',icon:'💡',name:'Dica Clara',desc:'9:16 · legenda grande embaixo · quente',projectName:'Dica Clara',ratio:'9:16',quality:'720',
  text:{value:'Dica Clara',start:0,end:0,pos:'top',x:.5,y:.14,size:56,color:'#ffffff',bg:'#000000',bgOn:true},
  captionStyle:{size:48,color:'#ffffff',bg:'#000000',bgOn:true,pos:'bottom'},music:{volume:.3,fadeIn:.5,fadeOut:1},
  clipDefaults:{filter:'quente',transition:'fade',speed:1,volume:1}},
 {id:'achados',icon:'📼',name:'Achados Anos Dourados',desc:'9:16 · nostalgia · retrô',projectName:'Achados Anos Dourados',ratio:'9:16',quality:'720',
  text:{value:'Ali que está o ouro',start:0,end:0,pos:'top',x:.5,y:.14,size:54,color:'#ffe9a8',bg:'#000000',bgOn:true},
  captionStyle:{size:44,color:'#ffffff',bg:'#000000',bgOn:true,pos:'bottom'},music:{volume:.4,fadeIn:1,fadeOut:1.5},
  clipDefaults:{filter:'retro',transition:'fade',speed:1,volume:1}},
 {id:'jogo916',icon:'🎮',name:'Jogo Fênix Blast 9:16',desc:'9:16 · filtro fênix · flash',projectName:'Jogo Fênix Blast',ratio:'9:16',quality:'720',
  text:{value:'Fênix Blast 🔥',start:0,end:0,pos:'top',x:.5,y:.14,size:58,color:'#ffc233',bg:'#000000',bgOn:true},
  captionStyle:{size:42,color:'#ffffff',bg:'#000000',bgOn:true,pos:'bottom'},music:{volume:.45,fadeIn:.5,fadeOut:1},
  clipDefaults:{filter:'fenix',transition:'flash',speed:1,volume:1}},
 {id:'jogo169',icon:'🕹️',name:'Jogo Fênix Blast 16:9',desc:'16:9 · filtro fênix · flash',projectName:'Jogo Fênix Blast',ratio:'16:9',quality:'1080',
  text:{value:'Fênix Blast 🔥',start:0,end:0,pos:'top',x:.5,y:.14,size:58,color:'#ffc233',bg:'#000000',bgOn:true},
  captionStyle:{size:42,color:'#ffffff',bg:'#000000',bgOn:true,pos:'bottom'},music:{volume:.45,fadeIn:.5,fadeOut:1},
  clipDefaults:{filter:'fenix',transition:'flash',speed:1,volume:1}},
];
/* ensurePreset vive em app.js (definido cedo), pelo mesmo motivo. */
function applyPresetSettings(pr){
  proj.ratio=pr.ratio;proj.quality=pr.quality;proj.preset=pr.id||pr.name;
  proj.text={...proj.text,...JSON.parse(JSON.stringify(pr.text))};
  proj.captionStyle={highlightOn:false,highlightColor:'#ffc233',highlightMode:'palavra',...JSON.parse(JSON.stringify(pr.captionStyle))};
  if(['sofia','dica'].includes(pr.id)){proj.captionStyle.highlightOn=true;proj.captionStyle.highlightMode='palavra'}
  ensureCards();
  const ctaSug={sofia:'Se inscreva para continuar aprendendo',dica:'Se inscreva para continuar aprendendo',
    desenhora:'Comenta aí: você lembra?',achados:'Segue para não perder o próximo',
    jogo916:'Segue o Fênix Blast 🔥',jogo169:'Se inscreve no canal 🔥'}[pr.id];
  if(pr.cta)proj.cta={...proj.cta,...pr.cta};
  else if(ctaSug)proj.cta={enabled:true,text:ctaSug,duration:proj.cta.duration||3};
  proj.music={...proj.music,...pr.music};
  proj.clipDefaults={...pr.clipDefaults};
  ensureCards();
  const sug={sofia:['Sofia, a menina filósofa','Se inscreva para continuar aprendendo'],desenhora:['Desenhora','Você lembra desse desenho?'],dica:['Dica Clara','Se inscreva para continuar aprendendo'],achados:['Achados Anos Dourados','Ali que está o ouro'],jogo916:['Fênix Blast apresenta','Até o próximo jogo'],jogo169:['Fênix Blast apresenta','Até o próximo jogo']}[pr.id];
  if(pr.intro)proj.intro={...proj.intro,...pr.intro};else if(sug)proj.intro={...proj.intro,text:sug[0],duration:proj.intro.duration||2};
  if(pr.outro)proj.outro={...proj.outro,...pr.outro};else if(sug)proj.outro={...proj.outro,text:sug[1],duration:proj.outro.duration||2};
  if(pr.fontFamily)proj.fontFamily=pr.fontFamily;
  proj.clips.forEach(c=>{c.filter=pr.clipDefaults.filter;c.transition=pr.clipDefaults.transition});
}
function afterPreset(pr){
  ensureCaptions();ensureCards();applyDims();syncTextUI();syncMusicUI();syncCaptionUI();syncCardsUI();saveDraft();refreshUI();drawPlaceholder();
  const info=$('presetInfo');if(info)info.textContent='Preset aplicado: '+pr.name+' — formato, título, legenda e filtro prontos. Edite o que quiser.';
  $('status').textContent='⭐ Preset '+pr.name+' aplicado. '+(proj.clips.length?'Confira na prévia e exporte.':'Agora toque no botão laranja “Importar vídeos do aparelho”, logo abaixo da prévia.');
  if(!proj.clips.length){setImportFeedback('Preset pronto. Toque no botão laranja abaixo da prévia para escolher o vídeo.');
    document.querySelector('.previewCard')?.scrollIntoView({behavior:'smooth',block:'start'});}
}
function createFromPreset(pr){
  newProject(pr.projectName||pr.name,pr.ratio,pr.quality);
  applyPresetSettings(pr);afterPreset(pr);
}
function applyPresetCurrent(pr){
  if(!proj)return;
  mutate(()=>applyPresetSettings(pr));afterPreset(pr);previewSelected();
}
function renderPresetGrids(){
  const html=FENIX_PRESETS.map(pr=>`<button class="tpl" data-preset="${pr.id}"><b>${pr.icon} ${esc(pr.name)}</b><span>${esc(pr.desc)}</span></button>`).join('');
  $('presetGrid').innerHTML=html;$('presetGridEditor').innerHTML=html;
  $('presetGrid').querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>createFromPreset(FENIX_PRESETS.find(x=>x.id===b.dataset.preset)));
  $('presetGridEditor').querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>applyPresetCurrent(FENIX_PRESETS.find(x=>x.id===b.dataset.preset)));
}
/* biblioteca pessoal: textos e modelos favoritos, só neste aparelho */
function loadLibrary(){try{return JSON.parse(localStorage.getItem('fenixEditorLibrary')||'[]')}catch(e){return[]}}
function saveLibrary(list){try{localStorage.setItem('fenixEditorLibrary',JSON.stringify(list.slice(0,40)))}catch(e){}}
function addLibraryItem(item){
  const list=loadLibrary();list.unshift({id:'lib'+Date.now(),...item});saveLibrary(list);renderLibrary();
}
function renderLibrary(){
  const box=$('libList');if(!box)return;const list=loadLibrary();
  if(!list.length){box.innerHTML='<p class="hint">Nada salvo ainda. Salve um texto acima, ou no editor: “Salvar texto/modelo na biblioteca”.</p>';return}
  box.innerHTML='';
  list.forEach(item=>{
    const d=document.createElement('div');d.className='proj';
    d.innerHTML=`<b>${item.kind==='modelo'?'🎛️':'✍️'} ${esc(item.name)}</b><div class="meta">${item.kind==='modelo'?'modelo: '+esc(item.preset.ratio)+' · '+esc(item.preset.text.value||'sem título'):'texto favorito'}</div>
      <div class="row"><button class="gold" data-a="use">Usar</button><button class="ghost" data-a="del">Apagar</button></div>`;
    d.querySelector('[data-a=use]').onclick=()=>{
      if(item.kind==='modelo')createFromPreset(item.preset);
      else{newProject('Meu vídeo','9:16','720');proj.text={...proj.text,...JSON.parse(JSON.stringify(item.text))};
        syncTextUI();saveDraft();refreshUI();drawPlaceholder();
        $('status').textContent='✍️ Texto da biblioteca aplicado. Importe o vídeo na prévia.'}
    };
    d.querySelector('[data-a=del]').onclick=()=>{saveLibrary(loadLibrary().filter(x=>x.id!==item.id));renderLibrary()};
    box.appendChild(d);
  });
}
$('libAddText').onclick=()=>{
  const v=$('libText').value.trim();if(!v)return;
  addLibraryItem({kind:'texto',name:v,text:{value:v,start:0,end:0,pos:'bottom',x:.5,y:.86,size:54,color:'#ffffff',bg:'#000000',bgOn:true}});
  $('libText').value='';
};
$('saveTextFav').onclick=()=>{
  if(!proj||!proj.text.value.trim()){$('status').textContent='Escreva um texto primeiro (aba Texto) e salve de novo.';return}
  addLibraryItem({kind:'texto',name:proj.text.value.trim(),text:JSON.parse(JSON.stringify(proj.text))});
  $('status').textContent='📚 Texto salvo na sua biblioteca deste aparelho.';
};
$('saveModelFav').onclick=()=>{
  if(!proj)return;
  const name=(proj.name||'Meu modelo')+' (meu modelo)';
  addLibraryItem({kind:'modelo',name,preset:{id:'meu-'+Date.now(),name,projectName:proj.name,ratio:proj.ratio,quality:proj.quality,
    text:JSON.parse(JSON.stringify(proj.text)),captionStyle:JSON.parse(JSON.stringify(proj.captionStyle)),
    music:{volume:proj.music.volume,fadeIn:proj.music.fadeIn,fadeOut:proj.music.fadeOut},
    fontFamily:proj.fontFamily,intro:JSON.parse(JSON.stringify(proj.intro)),outro:JSON.parse(JSON.stringify(proj.outro)),cta:JSON.parse(JSON.stringify(proj.cta||{enabled:false,text:'Se inscreva para continuar aprendendo',duration:3})),
    clipDefaults:JSON.parse(JSON.stringify(proj.clipDefaults||{filter:'nenhum',transition:'corte',speed:1,volume:1}))}});
  $('status').textContent='📚 Ajustes salvos como seu modelo na biblioteca deste aparelho.';
};

/* ---------- Meu padrão + projeto portátil + cartões ---------- */
function syncProfileUI(){
  const pf=loadProfile();
  $('pfRatio').value=pf.ratio;$('pfQuality').value=pf.quality;$('pfFont').value=pf.fontFamily;
  $('pfCapPos').value=pf.captionPos;$('pfCapColor').value=pf.captionColor;$('pfCapBg').value=pf.captionBg;
  $('pfCapBgOn').checked=!!pf.captionBgOn;$('pfCapSize').value=pf.captionSize;
  $('pfMusicVol').value=pf.musicVolume;$('pfFilter').value=pf.filter;
  $('pfIntroOn').checked=!!pf.intro.enabled;$('pfIntroText').value=pf.intro.text;$('pfIntroDur').value=pf.intro.duration;
  $('pfOutroOn').checked=!!pf.outro.enabled;$('pfOutroText').value=pf.outro.text;$('pfOutroDur').value=pf.outro.duration;
  $('pfSilAuto').checked=!!pf.silenceAutoDetect;$('pfSilAutoApply').checked=!!pf.silenceAutoApply;
  $('pfSilThreshold').value=pf.silenceThresholdDb;$('pfSilMinDur').value=pf.silenceMinDur;$('pfSilMargin').value=pf.silenceMargin;
  if(typeof syncSilenceUI==='function')syncSilenceUI();
  $('pfInfo').textContent=`Atual: ${pf.ratio} · ${pf.quality}p · legenda ${pf.captionPos==='bottom'?'embaixo':pf.captionPos==='top'?'em cima':'no meio'} · música ${Math.round(pf.musicVolume*100)}% · filtro ${FILTER_NAMES[pf.filter]||pf.filter} · silêncios ao importar ${pf.silenceAutoDetect?(pf.silenceAutoApply?'automático sem confirmar':'automático com confirmação'):'desligado'}.`;
}
function profileFromUI(){const atual=loadProfile();return{...atual,ratio:$('pfRatio').value,quality:$('pfQuality').value,fontFamily:$('pfFont').value,
  captionPos:$('pfCapPos').value,captionColor:$('pfCapColor').value,captionBg:$('pfCapBg').value,captionBgOn:$('pfCapBgOn').checked,
  captionSize:+$('pfCapSize').value||44,musicVolume:+$('pfMusicVol').value,filter:$('pfFilter').value,
  intro:{enabled:$('pfIntroOn').checked,text:$('pfIntroText').value.trim()||'Fênix Blast apresenta',duration:Math.max(.5,Math.min(8,+$('pfIntroDur').value||2))},
  outro:{enabled:$('pfOutroOn').checked,text:$('pfOutroText').value.trim()||'Até o próximo vídeo',duration:Math.max(.5,Math.min(8,+$('pfOutroDur').value||2))},
  silenceAutoDetect:$('pfSilAuto').checked,silenceAutoApply:$('pfSilAutoApply').checked,
  silenceThresholdDb:Math.max(-60,Math.min(-15,+$('pfSilThreshold').value||-35)),
  silenceMinDur:Math.max(.3,Math.min(5,+$('pfSilMinDur').value||.6)),
  silenceMargin:Math.max(0,Math.min(1,+$('pfSilMargin').value||0))}}
$('pfSave').onclick=()=>{saveProfile(profileFromUI());syncProfileUI();
  $('pfInfo').textContent='✓ Meu padrão salvo neste aparelho. Todo projeto novo já nasce assim.'};
$('pfReset').onclick=()=>{saveProfile(JSON.parse(JSON.stringify(PROFILE_DEFAULT)));syncProfileUI();
  $('pfInfo').textContent='Meu padrão restaurado para 9:16, 720p, legenda embaixo e música 35%.'};
function bindCardsUI(){
  const upd=()=>{if(!proj)return;ensureCards();
    proj.intro={enabled:$('introOn').checked,text:$('introText').value.trim()||'Fênix Blast apresenta',duration:Math.max(.5,Math.min(8,+$('introDur').value||2))};
    proj.outro={enabled:$('outroOn').checked,text:$('outroText').value.trim()||'Até o próximo vídeo',duration:Math.max(.5,Math.min(8,+$('outroDur').value||2))};
    saveDraft();refreshUI()};
  ['introOn','introText','introDur','outroOn','outroText','outroDur'].forEach(id=>$(id).addEventListener('input',upd));
  $('previewIntro').onclick=()=>{upd();drawCard('intro',.5);$('status').textContent='Prévia da abertura. Ligue “Mostrar abertura” para entrar no vídeo.'};
  $('previewOutro').onclick=()=>{upd();drawCard('outro',.5);$('status').textContent='Prévia do encerramento. Ligue “Mostrar encerramento” para entrar no vídeo.'};
  const updCta=()=>{if(!proj)return;ensureCards();
    proj.cta={enabled:$('ctaOn').checked,text:$('ctaText').value.trim()||'Se inscreva para continuar aprendendo',
      duration:Math.max(1,Math.min(15,+$('ctaDur').value||3))};
    saveDraft();syncCtaUI();previewCtaFrame()};
  ['ctaOn','ctaText','ctaDur'].forEach(id=>$(id).addEventListener('input',updCta));
  const presetCta=(texto,msg)=>{if(!proj)return;ensureCards();
    proj.cta={enabled:true,text:texto,duration:Math.max(1,Math.min(15,+$('ctaDur').value||3))};
    saveDraft();syncCtaUI();previewCtaFrame();$('status').textContent=msg};
  $('ctaPresetInscricao').onclick=()=>presetCta('Se inscreva para continuar aprendendo','📣 Preset inscrição aplicado: chamada nos últimos segundos do vídeo.');
  $('ctaPresetSeguir').onclick=()=>presetCta('Segue para não perder o próximo','📣 Preset seguir aplicado.');
  $('ctaPresetComentar').onclick=()=>presetCta('Comenta aí o que você achou','📣 Preset comentar aplicado.');
  $('previewCta').onclick=()=>{updCta();$('status').textContent=proj.cta.enabled?'Prévia da chamada no fim do vídeo.':'Ligue “Mostrar chamada no fim” para ela entrar no vídeo.'};
}
function previewCtaFrame(){
  if(!proj||playing)return;
  const total=totalDur();if(total<=0){drawPlaceholder();drawCTA(0);return}
  let acc=0,clip=proj.clips[proj.clips.length-1];
  for(const c of proj.clips){if(total-0.5<acc+clipDur(c)){clip=c;break}acc+=clipDur(c)}
  if(clip&&files.has(clip.id)){selectedId=clip.id;drawFrame(clip,total-0.5,Math.max(0,total-0.5-acc));refreshUI()}
  else{drawPlaceholder();const keep=proj.cta.enabled;proj.cta.enabled=true;
    const fakeTotal=total;drawCTA(Math.max(0,fakeTotal-0.5));proj.cta.enabled=keep}
}
bindCardsUI();
function portableProjectData(){
  if(!proj)return null;ensureCaptions();ensurePreset();ensureCards();if(typeof ensureTracks==='function')ensureTracks();
  const arquivos=[];const seen=new Map();
  proj.clips.forEach(c=>{const e=seen.get(c.name)||{nome:c.name,tipo:isFoto(c)?'foto':'video',clipes:0};e.clipes++;seen.set(c.name,e)});
  arquivos.push(...seen.values());
  if(proj.music.name)arquivos.push({nome:proj.music.name,tipo:'musica',clipes:0});
  if(typeof extraClips==='function')extraClips().forEach(({clip})=>{
    if(clip.kind==='text')return;
    const e=seen.get(clip.name)||{nome:clip.name,tipo:clip.kind==='audio'?'audio-extra':isFoto(clip)?'foto':'video',clipes:0};
    if(!seen.has(clip.name))arquivos.push(e);
    e.clipes++;seen.set(clip.name,e);
  });
  return{formato:'fenix-editor-projeto',versao:1,exportadoEm:new Date().toISOString(),
    instrucoes:'Importe no Fênix Editor do celular ou do Mint e reconecte os mesmos vídeos/música pelo nome. Os arquivos pesados não vão dentro deste JSON.',
    arquivos,projeto:JSON.parse(JSON.stringify(proj))};
}
function downloadJSON(data,name){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);a.remove();
}
$('portableExport').onclick=()=>{
  const data=portableProjectData();if(!data)return;
  const slug=(proj.name||'projeto').replace(/[^\w\- ]+/g,'').trim().replace(/\s+/g,'-').toLowerCase()||'projeto';
  downloadJSON(data,slug+'-projeto.json');
  $('portableInfo').textContent='✓ projeto.json baixado. No Mint, guarde em ~/Videos/FenixEditor/Projetos e importe pelo mesmo editor.';
  $('status').textContent='🧳 Projeto portátil baixado.';
};
function sanitizeImportedProject(raw){
  const p=raw?.projeto||raw;
  if(!p||typeof p!=='object'||!Array.isArray(p.clips))throw new Error('Este arquivo não é um projeto.json do Fênix Editor.');
  const pf=loadProfile();
  const ratio=DIMS[p.ratio]?p.ratio:pf.ratio,quality=DIMS[ratio][p.quality]?String(p.quality):pf.quality;
  const num=(v,d,min,max)=>{v=+v;return isFinite(v)?Math.max(min,Math.min(max,v)):d};
  const out={id:'p'+Date.now(),name:String(p.name||'Projeto importado').slice(0,60),ratio,quality,updated:Date.now(),
    fontFamily:FONTS[p.fontFamily]?p.fontFamily:pf.fontFamily,
    intro:{enabled:!!p.intro?.enabled,text:String(p.intro?.text||pf.intro.text).slice(0,90),duration:num(p.intro?.duration,2,.5,8)},
    outro:{enabled:!!p.outro?.enabled,text:String(p.outro?.text||pf.outro.text).slice(0,90),duration:num(p.outro?.duration,2,.5,8)},
    clips:p.clips.map((c,i)=>{const dur=num(c.duration,10,.1,86400),start=num(c.start,0,0,dur-.05);
      return ensureClipFx({id:'cimp'+Date.now()+'_'+i,name:String(c.name||('video-'+(i+1)+'.mp4')).slice(0,180),
      kind:(c.kind==='foto'||c.kind==='image')?'foto':'video',duration:dur,start,
      end:num(c.end,dur,start+.05,Math.max(dur,start+.05)),speed:[.5,1,1.5,2].includes(+c.speed)?+c.speed:1,volume:num(c.volume,1,0,1),
      rotate:c.rotate,flipH:c.flipH,flipV:c.flipV,zoom:c.zoom,panX:c.panX,panY:c.panY,adjust:c.adjust,
      filter:FILTERS[c.filter]?c.filter:'nenhum',transition:['corte','fade','flash'].includes(c.transition)?c.transition:'corte'})}),
    text:{value:String(p.text?.value||'').slice(0,90),start:num(p.text?.start,0,0,86400),end:num(p.text?.end,0,0,86400),
      pos:['bottom','top','center','livre'].includes(p.text?.pos)?p.text.pos:'bottom',x:num(p.text?.x,.5,.05,.95),y:num(p.text?.y,.86,.05,.95),
      size:num(p.text?.size,54,20,120),color:/^#[0-9a-f]{6}$/i.test(p.text?.color||'')?p.text.color:'#ffffff',
      bg:/^#[0-9a-f]{6}$/i.test(p.text?.bg||'')?p.text.bg:'#000000',bgOn:p.text?.bgOn!==false},
    music:{name:String(p.music?.name||'').slice(0,180),volume:num(p.music?.volume,pf.musicVolume,0,1),fadeIn:num(p.music?.fadeIn,1,0,10),fadeOut:num(p.music?.fadeOut,1.5,0,10)},
    captions:Array.isArray(p.captions)?p.captions.filter(c=>c&&isFinite(+c.start)&&isFinite(+c.end)&&+c.end>+c.start).map((c,i)=>({id:'capimp'+Date.now()+'_'+i,start:+c.start,end:+c.end,text:String(c.text||'').slice(0,140)})):[],
    captionStyle:{size:num(p.captionStyle?.size,pf.captionSize,20,100),color:/^#[0-9a-f]{6}$/i.test(p.captionStyle?.color||'')?p.captionStyle.color:pf.captionColor,
      bg:/^#[0-9a-f]{6}$/i.test(p.captionStyle?.bg||'')?p.captionStyle.bg:pf.captionBg,bgOn:p.captionStyle?.bgOn!==false,
      pos:['bottom','top','center'].includes(p.captionStyle?.pos)?p.captionStyle.pos:pf.captionPos,
      highlightOn:!!p.captionStyle?.highlightOn,
      highlightColor:/^#[0-9a-f]{6}$/i.test(p.captionStyle?.highlightColor||'')?p.captionStyle.highlightColor:'#ffc233',
      highlightMode:['palavra','frase'].includes(p.captionStyle?.highlightMode)?p.captionStyle.highlightMode:'palavra'},
    cta:{enabled:!!p.cta?.enabled,text:String(p.cta?.text||'Se inscreva para continuar aprendendo').slice(0,70),
      duration:num(p.cta?.duration,3,1,15)},
    tracks:Array.isArray(p.tracks)?p.tracks.filter(t=>t&&['overlay','audio','text'].includes(t.type)&&!['v1','a1','t1','cap'].includes(t.id)).map(t=>({
      id:String(t.id).slice(0,12),type:t.type,name:String(t.name||t.id).slice(0,24),
      clips:(Array.isArray(t.clips)?t.clips:[]).filter(c=>c&&typeof c==='object').map((c,i)=>({
        id:String(c.id||('trk'+Date.now()+'_'+i)).slice(0,40),name:String(c.name||c.value||'item').slice(0,180),
        kind:['foto','image','video','audio','text'].includes(c.kind)?(c.kind==='image'?'foto':c.kind):(t.type==='audio'?'audio':t.type==='text'?'text':'video'),
        value:String(c.value||'').slice(0,90),
        duration:num(c.duration,3,.1,86400),start:num(c.start,0,0,86400),end:num(c.end,num(c.duration,3,.1,86400),0,86400),
        timelineStart:num(c.timelineStart,0,0,86400),timelineDuration:num(c.timelineDuration,num(c.duration,3,.1,86400),.1,86400),
        layer:num(c.layer,i,0,99),x:num(c.x,.5,0,1),y:num(c.y,.5,0,1),scale:num(c.scale,.45,.05,1.5),
        opacity:num(c.opacity,1,0,1),volume:num(c.volume,.8,0,1),speed:[.5,1,1.5,2].includes(+c.speed)?+c.speed:1,
        size:num(c.size,54,20,120),color:/^#[0-9a-f]{6}$/i.test(c.color||'')?c.color:'#ffffff',
        bg:/^#[0-9a-f]{6}$/i.test(c.bg||'')?c.bg:'#000000',bgOn:c.bgOn!==false,
        rotate:[0,90,180,270].includes(+c.rotate)?+c.rotate:0,flipH:!!c.flipH,flipV:!!c.flipV,
        zoom:num(c.zoom,1,1,3),panX:num(c.panX,0,-50,50),panY:num(c.panY,0,-50,50),
        adjust:c.adjust,filter:FILTERS[c.filter]?c.filter:'nenhum'}))})):undefined,
    preset:String(p.preset||''),clipDefaults:{filter:FILTERS[p.clipDefaults?.filter]?p.clipDefaults.filter:pf.filter,
      transition:['corte','fade','flash'].includes(p.clipDefaults?.transition)?p.clipDefaults.transition:'corte',
      speed:[.5,1,1.5,2].includes(+p.clipDefaults?.speed)?+p.clipDefaults.speed:1,volume:num(p.clipDefaults?.volume,1,0,1)}};
  return out;
}
async function importPortableProjectFile(file,infoEl){
  try{
    const imported=sanitizeImportedProject(JSON.parse(await file.text()));
    proj=imported;files=new Map();musicFile=null;undoStack=[];redoStack=[];selectedId=proj.clips[0]?.id||null;selectedCapId=proj.captions[0]?.id||null;
    playheadT=0;if(typeof ensureTracks==='function')ensureTracks();applyDims();syncTextUI();syncMusicUI();syncCaptionUI();syncCardsUI();saveDraft();show('editor');refreshUI();drawPlaceholder();
    const faltam=reconnectState().filter(x=>!x.ok);
    const msg=faltam.length?`🧳 Projeto “${proj.name}” importado. Agora reconecte ${faltam.length} arquivo(s) pelo nome: ${faltam.map(x=>x.name).join(', ')}.`
      :`🧳 Projeto “${proj.name}” importado. Importe um vídeo para começar.`;
    $('status').textContent=msg;if(infoEl)infoEl.textContent=msg;setImportFeedback(msg);
    return true;
  }catch(err){
    const msg='❌ Não consegui importar o projeto.json: '+err.message;
    if(infoEl)infoEl.textContent=msg;$('status').textContent=msg;return false;
  }
}
$('portableInputHome').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(f)await importPortableProjectFile(f,$('portableInfoHome'))});
$('portableInputEditor').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(f)await importPortableProjectFile(f,$('portableInfo'))});
$('portableHelpHome').onclick=()=>{$('portableInfoHome').textContent='1) No celular, abra o projeto e em Exportar toque “Baixar projeto.json”. 2) Envie o arquivo para o Mint e guarde em ~/Videos/FenixEditor/Projetos. 3) No Mint, abra o Fênix Editor e “Importar projeto.json”. 4) Reconecte os mesmos vídeos/música pelo nome.'};
async function handleSharedVideo(){
  const q=new URLSearchParams(location.search);
  if(!q.has('compartilhado'))return;
  try{
    const mr=await fetch('compartilhado/manifest.json',{cache:'no-store'});
    if(!mr.ok)throw new Error('nenhum vídeo compartilhado guardado');
    const manifest=await mr.json();
    const list=[];
    for(const item of manifest.arquivos||[]){
      const r=await fetch(item.url,{cache:'no-store'});if(!r.ok)continue;
      const blob=await r.blob();
      list.push(new File([blob],item.nome||'video-compartilhado.mp4',{type:item.tipo||blob.type||'video/mp4'}));
    }
    history.replaceState(null,'',location.pathname);
    if(!list.length)throw new Error('o compartilhamento veio sem vídeo');
    const pf=loadProfile();newProject('Vídeo compartilhado',pf.ratio,pf.quality);saveDraft();
    setImportFeedback('📲 Vídeo recebido pelo Compartilhar. Carregando no projeto…');
    await importVideoFiles(list);
    if('caches' in window)await caches.delete('fenix-editor-share-v1').catch(()=>{});
  }catch(err){
    history.replaceState(null,'',location.pathname);
    const pf=loadProfile();newProject('Vídeo compartilhado',pf.ratio,pf.quality);saveDraft();
    setImportFeedback('❌ Não consegui receber o vídeo compartilhado ('+err.message+'). Toque no botão laranja e importe pela galeria.');
  }
}

/* ---------- PWA: instalar + offline ---------- */
let fenixDeferredInstall=null;
window.addEventListener('beforeinstallprompt',e=>{
  e.preventDefault();fenixDeferredInstall=e;$('installBtn').classList.remove('hidden');
});
$('installBtn').onclick=async()=>{
  if(!fenixDeferredInstall)return;
  fenixDeferredInstall.prompt();
  const choice=await fenixDeferredInstall.userChoice.catch(()=>null);
  if(choice&&choice.outcome==='accepted')$('installHint').innerHTML='✓ Instalando… depois é só abrir pelo ícone <b>Fênix Editor</b> na tela inicial.';
  fenixDeferredInstall=null;$('installBtn').classList.add('hidden');
};
window.addEventListener('appinstalled',()=>{
  $('installHint').innerHTML='✓ <b>Fênix Editor instalado neste aparelho.</b> Abra pelo ícone; funciona offline.';
  $('installBtn').classList.add('hidden');
});
if(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)
  $('installHint').innerHTML='✓ Você já está usando o <b>Fênix Editor instalado</b> neste aparelho.';
if('serviceWorker' in navigator&&location.protocol.startsWith('http')){
  const tinhaControlador=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(r=>r.update()).catch(()=>{});
  // versão nova assumiu: recarrega uma vez para não misturar app velho com novo
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(!tinhaControlador)return;
    try{if(sessionStorage.getItem('fenix-sw-reload')==='14')return;sessionStorage.setItem('fenix-sw-reload','14')}catch(err){}
    location.reload();
  });
}

/* ---------- capa PNG do quadro atual ---------- */
function gerarCapa(){
  if(!proj)return null;
  const titulo=($('coverTitle').value.trim()||proj.text?.value?.trim()||proj.name||'Fênix Blast').slice(0,70);
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;
  const g=cv.getContext('2d');
  /* Quadro limpo: redesenha o quadro atual sem texto/legenda/CTA por cima,
     copia para a capa e restaura a prévia como estava. */
  const clip=selClip();
  const keep={cta:proj.cta?.enabled,txt:proj.text?.value,caps:proj.captions};
  if(proj.cta)proj.cta.enabled=false;
  if(proj.text)proj.text.value='';proj.captions=[];
  if(clip&&files.has(clip.id))drawFrame(clip,playheadT,0.6);else drawPlaceholder();
  g.drawImage(stage,0,0,W,H);
  if(proj.cta)proj.cta.enabled=keep.cta;
  if(proj.text)proj.text.value=keep.txt;proj.captions=keep.caps;
  if(clip&&files.has(clip.id))drawFrame(clip,playheadT,0.6);else drawPlaceholder();
  // faixa escura embaixo para o título ler em qualquer cena
  const grad=g.createLinearGradient(0,H*.52,0,H);
  grad.addColorStop(0,'rgba(10,4,18,0)');grad.addColorStop(.55,'rgba(10,4,18,.72)');grad.addColorStop(1,'rgba(10,4,18,.94)');
  g.fillStyle=grad;g.fillRect(0,0,W,H);
  // título grande, encolhendo até caber em até 3 linhas
  let size=Math.min(88,W*.115);
  g.textAlign='center';g.textBaseline='middle';
  const wrap=(text,maxW)=>{const words=text.split(/\s+/).filter(Boolean),lines=[];let line='';
    for(const w of words){const t=line?line+' '+w:w;
      if(g.measureText(t).width>maxW&&line){lines.push(line);line=w}else line=t}
    if(line)lines.push(line);return lines};
  let lines=[];
  while(size>30){g.font=`900 ${size}px ${fontStack()}`;lines=wrap(titulo,W*.88);
    if(lines.length<=3)break;size-=6}
  lines=lines.slice(0,3);
  const lh=size*1.14,blockH=lines.length*lh;
  const baseY=H*.925-blockH+lh/2;   // bloco inteiro acima da assinatura
  g.shadowColor='#000d';g.shadowBlur=14;g.shadowOffsetY=5;
  lines.forEach((l,i)=>{
    g.lineWidth=Math.max(4,size*.09);g.strokeStyle='#160a24';
    g.strokeText(l,W/2,baseY+lh*(i+.5));
    g.fillStyle=i===lines.length-1?'#ffc233':'#ffffff';
    g.fillText(l,W/2,baseY+lh*(i+.5));
  });
  g.shadowBlur=0;g.shadowOffsetY=0;
  g.font=`800 ${Math.max(20,W*.034)}px ${fontStack()}`;g.fillStyle='#ff7a1a';
  g.fillText('🔥 FÊNIX BLAST',W/2,H*.965);
  return{canvas:cv,titulo};
}
$('coverBtn').onclick=()=>{
  const r=gerarCapa();if(!r)return;
  r.canvas.toBlob(blob=>{
    if(!blob){$('coverInfo').textContent='Não consegui gerar a capa neste navegador.';return}
    const slug=(proj.name||'capa').replace(/[^\w\- ]+/g,'').trim().replace(/\s+/g,'-').toLowerCase()||'capa';
    const name='capa-'+slug+'.png';
    const a=$('coverDownload');a.href=URL.createObjectURL(blob);a.download=name;
    a.textContent=`⬇ Baixar capa pronta (${W}×${H}, ${fmtBytes(blob.size)})`;
    a.style.display='block';a.click();
    $('coverInfo').textContent=`🖼 Capa gerada: “${r.titulo}” · ${W}×${H} · ${fmtBytes(blob.size)}. Se o download não começar, toque no botão verde.`;
    $('status').textContent='🖼 Capa PNG pronta para baixar.';
    window.__lastCover={name,size:blob.size,width:W,height:H,title:r.titulo};
  },'image/png');
};

/* ---------- exportação ---------- */
/* Formato honesto: MP4 só quando o navegador confirma H.264 (avc1) + AAC (mp4a).
   O candidato genérico 'video/mp4' foi removido de propósito: o Chromium o aceita
   mas grava VP9+Opus dentro do .mp4, que muitos aparelhos/programas não abrem.
   Sem H.264/AAC confirmado, exporta WebM VP9/VP8+Opus com extensão .webm. */
const FENIX_EXPORT_FORMATS=[
  {mime:'video/mp4;codecs=avc1.640028,mp4a.40.2',ext:'mp4',label:'MP4 · H.264 + AAC'},
  {mime:'video/mp4;codecs=avc1.4D4028,mp4a.40.2',ext:'mp4',label:'MP4 · H.264 + AAC'},
  {mime:'video/mp4;codecs=avc1.42E01E,mp4a.40.2',ext:'mp4',label:'MP4 · H.264 + AAC'},
  {mime:'video/mp4;codecs=avc1,mp4a.40.2',ext:'mp4',label:'MP4 · H.264 + AAC'},
  /* Sem candidato MP4 só-vídeo (avc1 sozinho): o Chromium aceita e grava
     H.264 + Opus no .mp4, áudio incompatível com muitos aparelhos. */
  {mime:'video/webm;codecs=vp9,opus',ext:'webm',label:'WebM · VP9 + Opus'},
  {mime:'video/webm;codecs=vp8,opus',ext:'webm',label:'WebM · VP8 + Opus'},
  {mime:'video/webm',ext:'webm',label:'WebM'}
];
function pickExportFormat(){if(!window.MediaRecorder)return null;
  return FENIX_EXPORT_FORMATS.find(f=>{try{return MediaRecorder.isTypeSupported(f.mime)}catch(e){return false}})||null}
function pickMime(){return pickExportFormat()?.mime||''}
/* fmtBytes vive em app.js (definido cedo): a importação da galeria não
   pode depender deste arquivo posterior ter carregado. */
function exportFormatText(){const f=pickExportFormat();
  return f?`Formato neste navegador: ${f.label} (.${f.ext})${f.ext==='webm'?' — este navegador não confirmou MP4 H.264/AAC, então sai WebM com nome certo, sem fingir MP4':''}.`
    :'Este navegador não confirmou nenhum formato de gravação de vídeo.'}
function updateExportFormatHint(){const el=$('exportFormat');if(el)el.textContent=exportFormatText()}
async function doExport(){
  if(!proj.clips.length){$('status').textContent='Importe um vídeo ou foto antes de exportar.';return}
  if(playing){$('status').textContent='Pare a prévia antes de exportar.';return}
  if(!stage.captureStream||!window.MediaRecorder){
    $('status').textContent='Este navegador não grava vídeo (comum no Safari antigo). Tente no Chrome do Android ou no computador.';return}
  exporting=true;cancelExport=false;lastExportBlob=null;updateTextDrag();setPanel('mais');showExportProgress(sequenceDur());
  $('download').style.display='none';$('shareBtn').classList.add('hidden');$('exportInfo').textContent='';
  $('cancelBtn').classList.remove('hidden');
  let stream=stage.captureStream(30),audioOk=false;
  if(ensureAudio()){
    try{await audioCtx.resume();
      exportDest=audioCtx.createMediaStreamDestination();
      playerGain.connect(exportDest);musicGain.connect(exportDest);
      if(typeof connectTrackAudio==='function')window.__disconnectTrackAudio=connectTrackAudio(exportDest);
      exportDest.stream.getAudioTracks().forEach(t=>stream.addTrack(t));audioOk=true;
    }catch(e){audioOk=false}
  }
  let format=pickExportFormat();
  if(!format){exporting=false;finishExportProgress(false);$('cancelBtn').classList.add('hidden');updateTextDrag();
    $('status').textContent='Este navegador não confirmou formato de gravação (MP4 H.264/AAC nem WebM). Tente no Chrome do Android ou no computador.';refreshUI();return}
  $('exportInfo').textContent=`Exportando em ${format.label} (.${format.ext}) · ${W}×${H} · ${fmt(sequenceDur())}…`;
  $('status').textContent=`Exportando em ${format.label}… mantenha esta aba aberta.`;
  const recOpts=f=>({mimeType:f.mime,videoBitsPerSecond:proj.quality==='1080'?9000000:6000000,audioBitsPerSecond:128000});
  let rec=new MediaRecorder(stream,recOpts(format));
  /* Conferência final antes de gravar: se o navegador disser que vai gravar
     VP9/VP8/Opus dentro de MP4, troca para WebM em vez de entregar .mp4 incompatível. */
  if(format.ext==='mp4'&&/vp9|vp8|opus/i.test(rec.mimeType||'')){
    const webm=FENIX_EXPORT_FORMATS.find(f=>f.ext==='webm'&&MediaRecorder.isTypeSupported(f.mime));
    if(webm){format=webm;rec=new MediaRecorder(stream,recOpts(format));
      $('exportInfo').textContent=`Exportando em ${format.label} (.${format.ext}) · ${W}×${H} · ${fmt(sequenceDur())}…`}}
  const mime=format.mime;
  setExportStage('Gravando o vídeo… mantenha esta aba aberta');
  const chunks=[];rec.ondataavailable=e=>e.data.size&&chunks.push(e.data);
  const stopped=new Promise(r=>rec.onstop=r);
  rec.start(250);
  await playSequence(0);
  if(!stopFlag&&!cancelExport){setExportStage('Finalizando o arquivo…');updateExportProgress(sequenceDur(),sequenceDur())}
  if(rec.state!=='inactive')rec.stop();
  await stopped;
  exporting=false;$('cancelBtn').classList.add('hidden');updateTextDrag();
  if(exportDest){try{playerGain.disconnect(exportDest);musicGain.disconnect(exportDest)}catch(e){}try{window.__disconnectTrackAudio&&window.__disconnectTrackAudio()}catch(e){}window.__disconnectTrackAudio=null;exportDest=null}
  if(stopFlag||cancelExport){finishExportProgress(false);$('status').textContent='Exportação cancelada.';refreshUI();return}
  const ext=format.ext,type='video/'+ext;
  lastExportBlob=new Blob(chunks,{type});
  lastExportName=((proj.name||'fenix-editor').replace(/[^\w\- ]+/g,'').trim().replace(/\s+/g,'-').toLowerCase()||'fenix-editor')+'.'+ext;
  const a=$('download');a.href=URL.createObjectURL(lastExportBlob);a.download=lastExportName;
  a.textContent=`⬇ Baixar vídeo pronto (${format.label}, ${fmtBytes(lastExportBlob.size)})`;
  a.style.display='block';
  if(navigator.canShare&&navigator.canShare({files:[new File([lastExportBlob],lastExportName,{type})]}))
    $('shareBtn').classList.remove('hidden');
  $('exportInfo').textContent=`${lastExportName} · ${format.label} · ${W}×${H} · ${fmt(sequenceDur())} · ${fmtBytes(lastExportBlob.size)} · ${audioOk?'com áudio':'sem áudio (navegador não liberou)'}`;
  finishExportProgress(true);
  $('status').textContent=`Vídeo pronto para baixar ou compartilhar: ${lastExportName} (${format.label}, ${fmtBytes(lastExportBlob.size)}).`;
  window.__lastExport={type,mimeType:rec.mimeType||mime,format:format.label,size:lastExportBlob.size,sizeText:fmtBytes(lastExportBlob.size),name:lastExportName,ext,duration:sequenceDur(),clipsDuration:totalDur(),width:W,height:H};
  refreshUI();
}
$('exportBtn').onclick=doExport;
$('exportTopBtn').onclick=()=>{setPanel('mais');$('exportCard').scrollIntoView({behavior:'smooth'});doExport()};
$('cancelBtn').onclick=()=>{cancelExport=true;stopPlayback()};
$('shareBtn').onclick=async()=>{
  if(!lastExportBlob)return;
  try{await navigator.share({files:[new File([lastExportBlob],lastExportName,{type:lastExportBlob.type})],title:proj.name})}
  catch(e){if(e.name!=='AbortError')$('status').textContent='Compartilhar não funcionou aqui; use Baixar.'}
};
/* ---------- Criar Short automático · MVP gratuito ----------
   Fase 1 sem backend, sem chave e sem custo: modelos locais em pt-BR.
   O resultado usa as cenas procedurais salvas no próprio projeto e o
   editor/exportador que já existiam. Login/assinatura ficam para depois
   que houver receita; aqui não há trava nem marca d'água. */
let autoNiche='nostalgia',autoDuration=30;
const AUTO_NICHES={
  curiosidade:{label:'Curiosidade',icon:'🔎',kicker:'Você sabia?',palette:['#06283d','#0077b6','#90e0ef'],cta:'Segue para mais curiosidades',title:'Você sabia disso?',
    lines:t=>[`Você já parou para pensar em ${t}?`,'A resposta começa com um detalhe que quase ninguém percebe.','Primeiro, olhe para o que acontece logo no começo.','Depois, repare no que muda quando a gente presta atenção.','É esse detalhe que faz a história ficar interessante.','E o mais curioso é que ele estava na nossa frente o tempo todo.','Agora me conta: você já tinha percebido isso?','Segue para a próxima curiosidade.']},
  nostalgia:{label:'Nostalgia',icon:'📺',kicker:'Você lembra?',palette:['#2b0f3f','#7b2ff7','#ffc233'],cta:'Segue para mais nostalgia',title:'Você lembra disso?',
    lines:t=>[`Você lembra de ${t}?`,'Naquela época, a gente esperava o momento certo e não perdia um minuto.','Era simples, mas prendia a atenção do começo ao fim.','Cada detalhe virava assunto na escola, em casa e com os amigos.','Hoje a gente percebe que não era só o desenho.','Era a sensação de estar junto, sem pressa e sem celular na mão.','Qual é a sua lembrança mais forte dessa época?','Segue para lembrar de mais uma.']},
  portugues:{label:'Português',icon:'📚',kicker:'Português fácil',palette:['#063b2a','#0f9d76','#ffe66d'],cta:'Se inscreva para continuar aprendendo',title:'Português fácil',
    lines:t=>[`Hoje a dúvida é: ${t}`,'Calma, dá para entender com um exemplo bem simples.','Primeiro, olhe para a frase inteira, não só para uma palavra.','Depois, pergunte o que você quer dizer de verdade.','Quando o sentido fica claro, a escolha fica fácil.','Repete comigo e guarda esse exemplo.','Agora tenta montar uma frase sua nos comentários.','Se inscreva para continuar aprendendo.']},
  motivacao:{label:'Motivação',icon:'🔥',kicker:'Um passo de cada vez',palette:['#3d0c02','#d9480f','#ffd43b'],cta:'Segue para continuar firme',title:'Não desiste agora',
    lines:t=>[`Se o seu foco é ${t}, escuta isso.`,'Você não precisa resolver tudo hoje.','Precisa dar o próximo passo, mesmo que ele seja pequeno.','Quem continua aprende no caminho e fica mais forte.','Não compare o seu começo com o resultado dos outros.','Faça hoje o que o seu eu de amanhã vai agradecer.','Comenta qual vai ser o seu próximo passo.','Segue para continuar firme.']}
};
function autoCleanIdea(v){return String(v||'').trim().replace(/\s+/g,' ').replace(/[?.!]+$/,'').slice(0,150)}
function autoScriptLines(){
  const idea=autoCleanIdea($('autoIdea').value)||'esse assunto';
  const niche=AUTO_NICHES[autoNiche]||AUTO_NICHES.curiosidade;
  const wanted=Math.max(6,Math.min(12,Math.round(autoDuration/5)));
  let lines=niche.lines(idea);
  const extras=['Olha esse detalhe mais uma vez.','É aqui que a história ganha força.','Guarda essa parte, porque ela muda tudo.','E ainda tem um último ponto importante.'];
  while(lines.length<wanted)lines.splice(lines.length-2,0,extras[(lines.length)%extras.length]);
  return lines.slice(0,wanted);
}
function autoRenderScenes(lines){
  const box=$('autoScenes');if(!box)return;
  const each=autoDuration/Math.max(1,lines.length);
  box.innerHTML=lines.map((l,i)=>`<div class="autoScene"><b>Cena ${i+1} · ${fmt(each)}</b><span>${esc(l)}</span></div>`).join('');
}
function autoGenerateScript(){
  const lines=autoScriptLines();
  $('autoScript').value=lines.join('\n');
  const niche=AUTO_NICHES[autoNiche]||AUTO_NICHES.curiosidade;
  if(!$('autoTitle').value.trim()||Object.values(AUTO_NICHES).some(n=>n.title===$('autoTitle').value.trim()))$('autoTitle').value=niche.title;
  if(!$('autoCta').value.trim()||Object.values(AUTO_NICHES).some(n=>n.cta===$('autoCta').value.trim()))$('autoCta').value=niche.cta;
  autoRenderScenes(lines);
  $('autoInfo').textContent=`Roteiro pronto: ${lines.length} cenas em ${autoDuration} segundos. Se quiser, toque em Ajustar roteiro e troque as frases.`;
  return lines;
}
function autoThumb(niche,i){
  try{const cv=document.createElement('canvas');cv.width=180;cv.height=320;const g=cv.getContext('2d');
    const gr=g.createLinearGradient(0,0,180,320);gr.addColorStop(0,niche.palette[0]);gr.addColorStop(.6,niche.palette[1]);gr.addColorStop(1,'#09050f');
    g.fillStyle=gr;g.fillRect(0,0,180,320);g.textAlign='center';g.font='64px system-ui';g.fillText(niche.icon,90,145);
    g.fillStyle=niche.palette[2];g.font='900 22px system-ui';g.fillText('CENA '+(i+1),90,215);
    return cv.toDataURL('image/jpeg',.72)}catch(e){return ''}
}
function autoBuildShort(){
  const idea=autoCleanIdea($('autoIdea').value);
  if(!idea){$('autoInfo').textContent='Escreva primeiro qual vídeo você quer criar.';$('autoIdea').focus();return null}
  let lines=$('autoScript').value.split(/\n+/).map(x=>x.trim()).filter(Boolean).slice(0,14);
  if(lines.length<3)lines=autoGenerateScript();
  const niche=AUTO_NICHES[autoNiche]||AUTO_NICHES.curiosidade;
  const title=($('autoTitle').value.trim()||niche.title).slice(0,70);
  const ctaText=($('autoCta').value.trim()||niche.cta).slice(0,70);
  newProject(title,'9:16','720');
  const each=autoDuration/lines.length;let at=0;
  proj.clips=lines.map((line,i)=>{
    const dur=i===lines.length-1?autoDuration-at:each;
    const clip={id:'cauto'+Date.now()+'_'+i,name:'Cena '+(i+1)+' · '+niche.label,kind:'auto',
      autoScene:{headline:niche.kicker,kicker:niche.label,icon:niche.icon,palette:[...niche.palette],zoomDir:i%2?-1:1},
      duration:dur,start:0,end:dur,speed:1,volume:0,filter:'nenhum',transition:i===0?'corte':(i%3===0?'flash':'fade'),
      rotate:0,flipH:false,flipV:false,zoom:1,panX:0,panY:0,adjust:{brightness:100,contrast:100,saturation:100,temperature:0}};
    files.set(clip.id,{thumb:autoThumb(niche,i),width:720,height:1280,kind:'auto'});
    at+=dur;return clip;
  });
  at=0;proj.captions=lines.map((line,i)=>{const dur=clipDur(proj.clips[i]);const cap={id:'capauto'+Date.now()+'_'+i,start:+at.toFixed(2),end:+(at+dur).toFixed(2),text:line.slice(0,140)};at+=dur;return cap});
  proj.captionStyle={...proj.captionStyle,pos:'bottom',size:48,color:'#ffffff',bg:'#000000',bgOn:true,highlightOn:true,highlightMode:'palavra',highlightColor:'#ffc233'};
  proj.text={value:title,start:0,end:Math.min(4,autoDuration),pos:'top',x:.5,y:.12,size:58,color:'#ffffff',bg:'#000000',bgOn:true};
  proj.intro.enabled=false;proj.outro.enabled=false;
  proj.cta={enabled:true,text:ctaText,duration:3};
  proj.preset='short-automatico-mvp';proj.autoShort={idea,niche:autoNiche,duration:autoDuration,freeMvp:true};
  selectedId=proj.clips[0].id;selectedCapId=proj.captions[0]?.id||null;playheadT=0;
  applyDims();syncTextUI();syncMusicUI();syncCaptionUI();syncCardsUI();saveDraft();show('editor');refreshUI();previewSelected();
  $('status').textContent=`✨ Seu Short de ${autoDuration} segundos está pronto: ${lines.length} cenas com legenda. Toque em Tocar para assistir ou Exportar para baixar.`;
  $('autoInfo').textContent='Pronto! Seu Short foi montado na linha do tempo.';
  return proj;
}
document.querySelectorAll('[data-auto-niche]').forEach(b=>b.onclick=()=>{
  autoNiche=b.dataset.autoNiche;
  document.querySelectorAll('[data-auto-niche]').forEach(x=>x.classList.toggle('on',x===b));
  $('autoScript').value='';autoGenerateScript();
});
document.querySelectorAll('[data-auto-duration]').forEach(b=>b.onclick=()=>{
  autoDuration=+b.dataset.autoDuration||30;
  document.querySelectorAll('[data-auto-duration]').forEach(x=>x.classList.toggle('on',x===b));
  $('autoScript').value='';autoGenerateScript();
});
$('autoScriptBtn').onclick=autoGenerateScript;
$('autoBuildBtn').onclick=autoBuildShort;
autoGenerateScript();

window.__fenix={get proj(){return proj},get total(){return totalDur()},get sequenceTotal(){return sequenceDur()},get playhead(){return playheadT},parseSRT,captionsToSRT,parseVTT,captionsToVTT,parseCaptions,clipFilterCss,ensureClipFx,isFoto,computeWave,startNarration,stopNarration,get redoLen(){return redoStack.length},get undoLen(){return undoStack.length},drawCaptionText,drawCard,drawCTA,gerarCapa,parseCortes,applyCortes,parseSilencios,applySilencios,detectSilencesInClip,detectAndRemoveSilences,syncSilenceUI,seekGlobal,splitAtCursor,setPanel,reconnectState,setZoom,PRESETS:FENIX_PRESETS,createFromPreset,applyPresetCurrent,loadLibrary,addLibraryItem,loadProfile,saveProfile,syncProfileUI,portableProjectData,sanitizeImportedProject,importPortableProjectFile,importVideoFiles,newProject,autoGenerateScript,autoBuildShort,autoScriptLines,pickExportFormat,fmtBytes,exportFormatText};
renderRecent();renderPresetGrids();renderLibrary();syncProfileUI();updateNpDims();setPanel('ajustar');handleSharedVideo();
