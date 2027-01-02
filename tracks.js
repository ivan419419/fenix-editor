'use strict';
/* Fênix Editor — Etapa 1: motor de múltiplas faixas (branch develop).
   Modelo: proj.tracks[] com clipes posicionados livremente no tempo.
   Compatibilidade: proj.clips/proj.music/proj.text/proj.captions continuam
   sendo a fonte das faixas principais (v1/a1/t1/legenda) e são religados
   às faixas a cada abertura, sem perder projetos antigos. As faixas novas
   (sobreposição v2+, áudio a2+, texto t2+) guardam os próprios clipes.
   O compositor (drawTrackLayers) é chamado dentro de drawFrame, o mesmo
   caminho da prévia e da exportação: o que aparece na prévia sai no vídeo. */
let selectedTrackClipId=null;
const trackMediaPool=new Map(); // clipId -> {el,gain,src,kind}
const TRACK_DEFS=[
  {id:'v1',type:'video',name:'VÍDEO 1'},
  {id:'v2',type:'overlay',name:'SOBREP.'},
  {id:'a1',type:'audio',name:'ÁUDIO 1'},
  {id:'a2',type:'audio',name:'ÁUDIO 2'},
  {id:'t1',type:'text',name:'TEXTO 1'},
  {id:'t2',type:'text',name:'TEXTO 2'},
  {id:'cap',type:'caption',name:'LEGENDA'}
];
function trackById(id){return proj?.tracks?.find(t=>t.id===id)||null}
function normTrackClip(c,track){
  if(!c||typeof c!=='object')return c;
  c.trackId=track.id;
  c.timelineStart=Math.max(0,+c.timelineStart||0);
  if(!(c.duration>0))c.duration=Math.max(.1,(+c.end||0)-(+c.start||0)||3);
  if(c.start===undefined)c.start=0;
  if(c.end===undefined)c.end=c.start+c.duration*(c.speed||1);
  c.timelineDuration=Math.max(.1,+c.timelineDuration||((c.end-c.start)/(c.speed||1))||c.duration);
  c.layer=+c.layer||0;
  c.x=isFinite(+c.x)?Math.max(0,Math.min(1,+c.x)):.5;
  c.y=isFinite(+c.y)?Math.max(0,Math.min(1,+c.y)):.5;
  c.scale=Math.max(.05,Math.min(1.5,+c.scale||.45));
  c.opacity=Math.max(0,Math.min(1,c.opacity===undefined?1:+c.opacity));
  c.volume=Math.max(0,Math.min(1,c.volume===undefined?1:+c.volume));
  if(!c.speed)c.speed=1;
  return c;
}
function ensureTracks(){
  if(!proj)return;
  if(!Array.isArray(proj.clips))proj.clips=[];
  if(!proj.music)proj.music={name:'',volume:.35,fadeIn:1,fadeOut:1.5};
  if(!proj.text)proj.text={value:'',start:0,end:0,pos:'bottom',x:.5,y:.86,size:54,color:'#ffffff',bg:'#000000',bgOn:true};
  if(!Array.isArray(proj.captions))proj.captions=[];
  const old=Array.isArray(proj.tracks)?proj.tracks:[];
  proj.tracks=TRACK_DEFS.map(d=>{
    const prev=old.find(t=>t&&t.id===d.id);
    return{id:d.id,type:d.type,name:prev?.name||d.name,clips:Array.isArray(prev?.clips)?prev.clips:[]};
  });
  // faixas extras criadas pelo usuário (v3, a3, t3...) são preservadas
  old.forEach(t=>{
    if(t&&t.id&&!proj.tracks.some(x=>x.id===t.id)&&['overlay','audio','text'].includes(t.type))
      proj.tracks.splice(Math.max(0,proj.tracks.length-1),0,{id:t.id,type:t.type,name:t.name||t.id.toUpperCase(),clips:Array.isArray(t.clips)?t.clips:[]});
  });
  // faixa principal religa nos clipes sequenciais (mesmos objetos)
  let acc=0;
  proj.clips.forEach((c,i)=>{ensureClipFx(c);c.trackId='v1';c.timelineStart=acc;c.timelineDuration=clipDur(c);c.layer=0;
    if(c.x===undefined)c.x=.5;if(c.y===undefined)c.y=.5;if(c.scale===undefined)c.scale=1;
    if(c.opacity===undefined)c.opacity=1;acc+=clipDur(c)});
  trackById('v1').clips=proj.clips;
  const mainDur=acc;
  // música/narração vira clipe da faixa ÁUDIO 1
  trackById('a1').clips=proj.music.name?[{id:'music-main',kind:'audio',name:proj.music.name,trackId:'a1',
    timelineStart:0,start:0,end:mainDur,duration:mainDur,timelineDuration:mainDur,layer:0,x:.5,y:.5,scale:1,opacity:1,
    volume:proj.music.volume,speed:1}]:[];
  // texto principal vira clipe da faixa TEXTO 1
  const t=proj.text;
  trackById('t1').clips=t.value&&t.value.trim()?[{id:'text-main',kind:'text',name:t.value,trackId:'t1',
    timelineStart:t.start||0,start:0,end:(t.end>0?t.end:mainDur),duration:Math.max(.1,(t.end>0?t.end:mainDur)-(t.start||0)),
    timelineDuration:Math.max(.1,(t.end>0?t.end:mainDur)-(t.start||0)),layer:0,x:t.x??.5,y:t.y??.86,scale:1,opacity:1,volume:0,speed:1}]:[];
  // legendas viram clipes da faixa LEGENDA (mesmos objetos)
  proj.captions.forEach(c=>{c.trackId='cap';c.timelineStart=c.start;c.timelineDuration=Math.max(.1,c.end-c.start);
    c.duration=c.timelineDuration;c.layer=0;if(c.x===undefined)c.x=.5;if(c.y===undefined)c.y=.9;
    if(c.scale===undefined)c.scale=1;if(c.opacity===undefined)c.opacity=1;if(c.volume===undefined)c.volume=0});
  trackById('cap').clips=proj.captions;
  // clipes das faixas novas: normaliza campos
  proj.tracks.forEach(tr=>{
    if(['v1','a1','t1','cap'].includes(tr.id))return;
    tr.clips=tr.clips.filter(c=>c&&c.id).map(c=>normTrackClip(c,tr));
  });
  proj.tracksVersion=1;
}
function extraTracks(){return (proj?.tracks||[]).filter(t=>!['v1','a1','t1','cap'].includes(t.id))}
function extraClips(){return extraTracks().flatMap(t=>t.clips.map(c=>({track:t,clip:c})))}
function findTrackClip(id){
  for(const t of proj?.tracks||[]){const c=t.clips.find(x=>x.id===id);if(c)return{track:t,clip:c}}
  return null;
}
function tracksEnd(){
  let end=0;
  extraClips().forEach(({clip})=>{end=Math.max(end,clip.timelineStart+clip.timelineDuration)});
  return end;
}
/* ---------- mídia das faixas (elementos sincronizados) ---------- */
function trackMediaEl(clip){
  const f=files.get(clip.id);if(!f||!f.url)return null;
  let m=trackMediaPool.get(clip.id);
  if(!m){
    const el=document.createElement(clip.kind==='audio'?'audio':'video');
    el.playsInline=true;el.preload='auto';el.crossOrigin='anonymous';
    m={el,gain:null,src:'',kind:clip.kind};
    trackMediaPool.set(clip.id,m);
  }
  if(m.src!==f.url){m.src=f.url;m.el.src=f.url}
  return m;
}
function prepareTrackAudio(){
  if(!audioCtx)return;
  extraClips().forEach(({clip})=>{
    if(clip.kind==='foto'||clip.kind==='text')return;
    const m=trackMediaEl(clip);if(!m||m.gain)return;
    try{
      const src=audioCtx.createMediaElementSource(m.el);
      m.gain=audioCtx.createGain();m.gain.gain.value=clip.volume;
      src.connect(m.gain);m.gain.connect(audioCtx.destination);
      m.el.volume=1;
    }catch(e){/* elemento já ligado ou sem permissão: usa volume direto */}
  });
}
function connectTrackAudio(dest){
  prepareTrackAudio();
  const gains=[];
  trackMediaPool.forEach(m=>{if(m.gain){try{m.gain.connect(dest);gains.push(m.gain)}catch(e){}}});
  return()=>gains.forEach(g=>{try{g.disconnect(dest)}catch(e){}});
}
function syncTrackMedia(globalT){
  extraClips().forEach(({clip})=>{
    if(clip.kind==='foto'||clip.kind==='text')return;
    const m=trackMediaEl(clip);if(!m)return;
    const local=globalT-clip.timelineStart;
    const active=local>=0&&local<clip.timelineDuration;
    if(m.gain)m.gain.gain.value=clip.volume;else m.el.volume=clip.volume;
    if(!active){if(!m.el.paused)m.el.pause();return}
    const alvo=(clip.start||0)+local*(clip.speed||1);
    if(Math.abs(m.el.currentTime-alvo)>.35&&m.el.readyState>=1){try{m.el.currentTime=alvo}catch(e){}}
    m.el.playbackRate=clip.speed||1;
    if(playing&&!paused&&!stopFlag){if(m.el.paused)m.el.play().catch(()=>{})}
    else if(!m.el.paused)m.el.pause();
  });
}
function pauseTrackMedia(){trackMediaPool.forEach(m=>{try{m.el.pause()}catch(e){}})}
/* ---------- compositor: mesmo caminho na prévia e na exportação ---------- */
function drawTrackLayers(globalT){
  if(!proj||!proj.tracks)return;
  syncTrackMedia(globalT);
  const overlays=extraClips()
    .filter(({track,clip})=>track.type==='overlay'&&globalT>=clip.timelineStart&&globalT<clip.timelineStart+clip.timelineDuration)
    .sort((a,b)=>(a.clip.layer||0)-(b.clip.layer||0));
  overlays.forEach(({clip})=>{
    const f=files.get(clip.id);if(!f)return;
    let src=null,vw=0,vh=0;
    if(isFoto(clip)){src=f.img;vw=f.img?.naturalWidth||f.width||0;vh=f.img?.naturalHeight||f.height||0}
    else{const m=trackMediaEl(clip);if(!m)return;src=m.el;vw=m.el.videoWidth;vh=m.el.videoHeight}
    if(!src||!vw||!vh)return;
    const w=W*clip.scale,h=w*vh/vw;
    ctx.save();
    ctx.globalAlpha=clip.opacity;
    ctx.filter=clipFilterCss(clip);
    ctx.translate(clip.x*W,clip.y*H);
    if(clip.rotate)ctx.rotate(clip.rotate*Math.PI/180);
    ctx.drawImage(src,-w/2,-h/2,w,h);
    ctx.restore();
  });
  // textos extras (faixas TEXTO 2+)
  extraClips()
    .filter(({track,clip})=>track.type==='text'&&clip.value&&globalT>=clip.timelineStart&&globalT<clip.timelineStart+clip.timelineDuration)
    .forEach(({clip})=>{
      const size=(clip.size||54)*(W/720);
      ctx.save();ctx.globalAlpha=clip.opacity;
      ctx.font=`900 ${size}px ${fontStack()}`;ctx.textAlign='center';ctx.textBaseline='middle';
      const lines=wrapLines(clip.value,W*.86),lh=size*1.18,blockH=lines.length*lh+size*.5;
      const cx=clip.x*W,cy=clip.y*H;
      if(clip.bgOn!==false){
        const w=Math.min(W*.92,Math.max(...lines.map(l=>ctx.measureText(l).width))+size*.8);
        ctx.save();ctx.globalAlpha=.62*clip.opacity;ctx.fillStyle=clip.bg||'#000000';
        roundRect(cx-w/2,cy-blockH/2,w,blockH,size*.45);ctx.fill();ctx.restore();
      }
      ctx.fillStyle=clip.color||'#ffffff';ctx.shadowColor='#000c';ctx.shadowBlur=8;ctx.shadowOffsetY=3;
      lines.forEach((l,i)=>ctx.fillText(l,cx,cy-blockH/2+size*.25+lh*(i+.5)));
      ctx.restore();
    });
}
/* ---------- interface das faixas ---------- */
function injectTrackUI(){
  if($('tracksCard'))return;
  const style=document.createElement('style');
  style.textContent=`
    .blk.ovl{background:linear-gradient(90deg,#00c2ff,#7b2ff7);color:#fff;position:absolute;top:5px;bottom:5px;touch-action:none}
    .blk.aud2{background:linear-gradient(90deg,#1d9e75,#00c2ff);color:#04240f;position:absolute;top:5px;bottom:5px;touch-action:none}
    .blk.txt2{background:linear-gradient(90deg,#ffc233,#ff7a1a);color:#2a1400;position:absolute;top:5px;bottom:5px;touch-action:none}
    .trackBtns{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px}
    @media(max-width:560px){.trackBtns{grid-template-columns:1fr}}
    .trackBtns button{padding:13px 8px;font-size:15px}
    #trackInspector .grid3{margin-top:6px}`;
  document.head.appendChild(style);
  const card=document.createElement('section');
  card.className='card';card.id='tracksCard';card.dataset.panel='efeitos audio texto midia';
  card.innerHTML=`
    <h2>🎞️ Faixas sobrepostas</h2>
    <p class="hint">Adicione imagem ou vídeo por cima do principal, outro áudio (música + narração juntas) e textos extras, cada um na sua faixa e no seu tempo. Arraste o bloco na linha do tempo para mudar o momento; toque nele para ajustar posição, tamanho e volume. Tudo entra na prévia e na exportação.</p>
    <div class="trackBtns">
      <label class="fileBtn gold" for="overlayInput">🖼️＋ Sobreposição</label>
      <label class="fileBtn ghost" for="audioTrackInput">🎵＋ Áudio extra</label>
      <button type="button" class="ghost" id="addTextClip">✍️＋ Texto extra</button>
    </div>
    <input id="overlayInput" type="file" accept="video/*,image/*" multiple>
    <input id="audioTrackInput" type="file" accept="audio/*" multiple>
    <div class="row" style="margin-top:10px">
      <button type="button" class="ghost" id="addOverlayTrack">＋ Nova faixa de sobreposição</button>
      <button type="button" class="ghost" id="addAudioTrack">＋ Nova faixa de áudio</button>
    </div>
    <div id="trackInspector"></div>`;
  const tl=$('timelineCard');
  tl.parentNode.insertBefore(card,tl.nextSibling);
  $('overlayInput').addEventListener('change',e=>{importOverlayFiles([...e.target.files]);e.target.value=''});
  $('audioTrackInput').addEventListener('change',e=>{importAudioTrackFiles([...e.target.files]);e.target.value=''});
  $('addTextClip').onclick=addTextTrackClip;
  $('addOverlayTrack').onclick=()=>addExtraTrack('overlay');
  $('addAudioTrack').onclick=()=>addExtraTrack('audio');
  // arrastar e soltar arquivos no editor (Linux Mint): vai para sobreposição
  document.addEventListener('dragover',e=>{if(proj)e.preventDefault()});
  document.addEventListener('drop',e=>{
    if(!proj||!e.dataTransfer?.files?.length)return;
    e.preventDefault();
    const list=[...e.dataTransfer.files];
    const audios=list.filter(f=>f.type.startsWith('audio/'));
    const medias=list.filter(f=>!f.type.startsWith('audio/'));
    if(medias.length)importOverlayFiles(medias);
    if(audios.length)importAudioTrackFiles(audios);
  });
  // atalhos básicos (Mint/teclado): espaço toca/pausa, setas movem o cursor
  document.addEventListener('keydown',e=>{
    if(!proj||/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||''))return;
    if(e.code==='Space'){e.preventDefault();(playing?$('pauseBtn'):$('playBtn')).click()}
    if(e.key==='ArrowRight')seekGlobal(Math.min(totalDur(),playheadT+1));
    if(e.key==='ArrowLeft')seekGlobal(Math.max(0,playheadT-1));
  });
}
function nextTrackId(prefix){
  let n=2;while(trackById(prefix+n))n++;
  return prefix+n;
}
function addExtraTrack(type){
  if(!proj)return;
  mutate(()=>{
    ensureTracks();
    const prefix=type==='overlay'?'v':type==='audio'?'a':'t';
    const id=nextTrackId(prefix);
    const name=(type==='overlay'?'SOBREPOSIÇÃO ':type==='audio'?'ÁUDIO ':'TEXTO ')+id.slice(1);
    const cap=proj.tracks.findIndex(t=>t.id==='cap');
    proj.tracks.splice(cap<0?proj.tracks.length:cap,0,{id,type,name,clips:[]});
  });
  $('status').textContent='Nova faixa criada. Adicione um arquivo nela pelos botões acima.';
}
function targetTrack(type){
  ensureTracks();
  const list=proj.tracks.filter(t=>t.type===type&&!['v1','a1','t1'].includes(t.id));
  return list[list.length-1]||null;
}
async function importOverlayFiles(list){
  if(!proj||!list.length)return;
  ensureTracks();
  const track=targetTrack('overlay');if(!track)return;
  snapshot();
  let ok=0;
  for(const file of list){
    try{
      const foto=isImageFile(file);
      const p=foto?await probeImage(file):await probe(file);
      const dur=foto?3:Math.min(p.duration,Math.max(1,totalDur()-playheadT)||p.duration);
      const clip=normTrackClip({id:'ov'+(++seq)+Date.now(),name:file.name,kind:foto?'foto':'video',
        duration:p.duration,start:0,end:dur,timelineStart:playheadT,timelineDuration:dur,
        x:.5,y:.42,scale:.45,opacity:1,volume:.8,layer:track.clips.length,
        rotate:0,flipH:false,flipV:false,zoom:1,panX:0,panY:0,
        adjust:{brightness:100,contrast:100,saturation:100,temperature:0},filter:'nenhum',speed:1},track);
      track.clips.push(clip);files.set(clip.id,{file,...p});selectedTrackClipId=clip.id;ok++;
    }catch(err){$('status').textContent='❌ '+err.message}
  }
  saveDraft();refreshUI();seekGlobal(playheadT);
  if(ok)$('status').textContent='✅ Sobreposição adicionada em '+fmt(playheadT)+'. Arraste o bloco na linha do tempo ou ajuste abaixo.';
}
async function probeAudio(file){
  const url=URL.createObjectURL(file);
  const el=document.createElement('audio');el.preload='metadata';el.src=url;
  await new Promise((res,rej)=>{const to=setTimeout(()=>rej(new Error('tempo esgotado')),12000);
    el.onloadedmetadata=()=>{clearTimeout(to);res()};el.onerror=()=>{clearTimeout(to);rej(new Error('erro'))}});
  let duration=el.duration;
  if(!isFinite(duration)||!(duration>0))duration=10;
  return{url,duration};
}
async function importAudioTrackFiles(list){
  if(!proj||!list.length)return;
  ensureTracks();
  const track=targetTrack('audio');if(!track)return;
  snapshot();
  let ok=0;
  for(const file of list){
    try{
      const p=await probeAudio(file);
      const clip=normTrackClip({id:'au'+(++seq)+Date.now(),name:file.name,kind:'audio',
        duration:p.duration,start:0,end:p.duration,timelineStart:playheadT,timelineDuration:p.duration,
        x:.5,y:.5,scale:1,opacity:1,volume:.8,layer:track.clips.length,speed:1},track);
      track.clips.push(clip);files.set(clip.id,{file,...p});selectedTrackClipId=clip.id;ok++;
      computeWave(file).then(w=>{const e=files.get(clip.id);if(e)e.wave=w;paintWaves()});
    }catch(err){$('status').textContent='❌ Não consegui ler o áudio '+file.name}
  }
  saveDraft();refreshUI();
  if(ok)$('status').textContent='✅ Áudio extra adicionado em '+fmt(playheadT)+', junto com a música/narração principal.';
}
function addTextTrackClip(){
  if(!proj)return;
  ensureTracks();
  const track=targetTrack('text');if(!track)return;
  mutate(()=>{
    const clip=normTrackClip({id:'tx'+(++seq)+Date.now(),name:'Novo texto',kind:'text',value:'Novo texto',
      duration:3,start:0,end:3,timelineStart:playheadT,timelineDuration:3,
      x:.5,y:.5,scale:1,opacity:1,volume:0,layer:track.clips.length,speed:1,
      size:54,color:'#ffffff',bg:'#000000',bgOn:true},track);
    track.clips.push(clip);selectedTrackClipId=clip.id;
  });
  seekGlobal(playheadT);
  $('status').textContent='✍️ Texto extra criado em '+fmt(playheadT)+'. Edite a frase e a posição abaixo.';
}
function renderTrackRows(box,total){
  if(!proj?.tracks)return;
  const inner=box.querySelector('.tlInner');if(!inner)return;
  const playhead=inner.querySelector('#playhead');
  extraTracks().forEach(track=>{
    const row=document.createElement('div');row.className='track';
    const cls=track.type==='overlay'?'ovl':track.type==='audio'?'aud2':'txt2';
    const icon=track.type==='overlay'?'🖼️':track.type==='audio'?'🎵':'✍️';
    let blocks='';
    if(!track.clips.length)blocks='<span class="hint" style="padding:8px">vazia</span>';
    track.clips.forEach(c=>{
      const left=Math.min(96,100*c.timelineStart/total);
      const wid=Math.max(5,Math.min(100-left,100*c.timelineDuration/total));
      const sel=c.id===selectedTrackClipId;
      const miss=c.kind!=='text'&&!files.has(c.id);
      blocks+=`<div class="blk ${cls} ${sel?'sel':''} ${miss?'miss':''}" data-track-clip="${c.id}" style="left:${left}%;width:${wid}%" title="${esc(c.name||c.value||'')}">${icon} ${esc(c.kind==='text'?c.value:c.name)} · ${fmt(c.timelineDuration)}</div>`;
    });
    row.innerHTML=`<div class="trackName">${esc(track.name)}</div><div class="lane">${blocks}</div>`;
    inner.insertBefore(row,playhead);
    row.querySelectorAll('[data-track-clip]').forEach(b=>{
      b.addEventListener('pointerdown',e=>{
        const found=findTrackClip(b.dataset.trackClip);if(!found)return;
        const clip=found.clip,lane=row.querySelector('.lane');
        const x0=e.clientX,origStart=clip.timelineStart;let moved=false,snapDone=false;
        selectedTrackClipId=clip.id;
        b.setPointerCapture(e.pointerId);
        const onMove=ev=>{
          const dx=ev.clientX-x0;
          if(Math.abs(dx)>6)moved=true;
          if(!moved)return;
          if(!snapDone){snapshot();snapDone=true}
          const dt=dx/Math.max(1,lane.getBoundingClientRect().width)*total;
          clip.timelineStart=Math.max(0,+(origStart+dt).toFixed(2));
          b.style.left=Math.min(96,100*clip.timelineStart/total)+'%';
          $('status').textContent=`${clip.name||clip.value}: começa em ${fmt(clip.timelineStart)}`;
        };
        const onUp=()=>{
          b.removeEventListener('pointermove',onMove);b.removeEventListener('pointerup',onUp);
          if(moved){saveDraft()}
          refreshUI();seekGlobal(Math.min(totalDur(),clip.timelineStart+.01));
        };
        b.addEventListener('pointermove',onMove);b.addEventListener('pointerup',onUp);
      });
    });
  });
}
function renderTrackInspector(){
  const box=$('trackInspector');if(!box)return;
  const found=selectedTrackClipId?findTrackClip(selectedTrackClipId):null;
  if(!found||['v1','a1','t1','cap'].includes(found.track.id)){
    box.innerHTML='<p class="hint">Nenhum item de faixa extra selecionado. Toque num bloco das faixas SOBREP., ÁUDIO 2 ou TEXTO 2.</p>';return;
  }
  const{track,clip}=found;
  const isText=clip.kind==='text',isAudio=clip.kind==='audio';
  box.innerHTML=`
    <h3 style="margin:14px 0 4px">${esc(track.name)} · ${esc(isText?clip.value:clip.name)}</h3>
    ${isText?`<label>Frase</label><input id="tcValue" type="text" maxlength="90" value="${esc(clip.value)}">`:''}
    <div class="grid3">
      <div><label>Começa em (s)</label><input id="tcStart" type="number" min="0" step="0.5" value="${clip.timelineStart}"></div>
      <div><label>Duração (s)</label><input id="tcDur" type="number" min="0.3" step="0.5" value="${clip.timelineDuration}"></div>
      ${isAudio?'':`<div><label>Opacidade</label><input id="tcOpacity" type="range" min="0" max="1" step="0.05" value="${clip.opacity}"></div>`}
    </div>
    ${isAudio?'':`<div class="grid3">
      <div><label>Posição ↔</label><input id="tcX" type="range" min="0" max="1" step="0.02" value="${clip.x}"></div>
      <div><label>Posição ↕</label><input id="tcY" type="range" min="0" max="1" step="0.02" value="${clip.y}"></div>
      ${isText?`<div><label>Tamanho</label><input id="tcSize" type="range" min="28" max="96" step="2" value="${clip.size||54}"></div>`
        :`<div><label>Tamanho</label><input id="tcScale" type="range" min="0.1" max="1.2" step="0.02" value="${clip.scale}"></div>`}
    </div>`}
    ${isText?'':`<label>Volume</label><input id="tcVolume" type="range" min="0" max="1" step="0.05" value="${clip.volume}">`}
    <div class="row" style="margin-top:10px">
      <button type="button" class="ghost" id="tcDup">⧉ Duplicar</button>
      <button type="button" class="ghost" id="tcDel">✕ Apagar</button>
    </div>`;
  const upd=(fn,redraw=true)=>{fn();normTrackClip(clip,track);saveDraft();refreshUI();
    if(redraw)seekGlobal(Math.min(totalDur(),Math.max(playheadT,clip.timelineStart+.01)))};
  const bind=(id,fn)=>{const el=$(id);if(el)el.addEventListener('input',e=>upd(()=>fn(e.target)))};
  bind('tcValue',el=>{clip.value=el.value;clip.name=el.value});
  bind('tcStart',el=>clip.timelineStart=Math.max(0,+el.value||0));
  bind('tcDur',el=>{clip.timelineDuration=Math.max(.3,+el.value||.3);clip.end=(clip.start||0)+clip.timelineDuration*(clip.speed||1)});
  bind('tcOpacity',el=>clip.opacity=+el.value);
  bind('tcX',el=>clip.x=+el.value);
  bind('tcY',el=>clip.y=+el.value);
  bind('tcScale',el=>clip.scale=+el.value);
  bind('tcSize',el=>clip.size=+el.value);
  bind('tcVolume',el=>clip.volume=+el.value);
  $('tcDup').onclick=()=>mutate(()=>{
    const copy=JSON.parse(JSON.stringify(clip));
    copy.id=clip.id.slice(0,2)+(++seq)+Date.now();
    copy.timelineStart=clip.timelineStart+clip.timelineDuration;
    copy.layer=(clip.layer||0)+1;
    track.clips.push(normTrackClip(copy,track));
    if(files.has(clip.id))files.set(copy.id,files.get(clip.id));
    selectedTrackClipId=copy.id;
  });
  $('tcDel').onclick=()=>mutate(()=>{
    track.clips=track.clips.filter(c=>c.id!==clip.id);
    const m=trackMediaPool.get(clip.id);if(m){try{m.el.pause()}catch(e){}trackMediaPool.delete(clip.id)}
    selectedTrackClipId=null;
  });
}
injectTrackUI();
if(window.__fenix){
  Object.assign(window.__fenix,{ensureTracks,extraClips,findTrackClip,drawTrackLayers,tracksEnd,
    importOverlayFiles,importAudioTrackFiles,addTextTrackClip,addExtraTrack,
    get selectedTrackClipId(){return selectedTrackClipId},
    set selectedTrackClipId(v){selectedTrackClipId=v}});
}
