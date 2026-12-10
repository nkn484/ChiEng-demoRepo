// Existing learning behavior, isolated behind explicit dependency accessors.
export function createAudio(runtime){
/* ---------- audio engine ---------- */
const A=runtime.$('#aud');let segEnd=null,onSegEnd=null,curTrack=null,rafId=0;const RATES=[1,0.75,0.9,1.25];let rateI=0;
function trackUrl(bk,tr){return `audio/${bk}/${tr}.mp3`}
function setPlayIcon(){runtime.$('#a-play').innerHTML=A.paused?runtime.IC.play:runtime.IC.pause}
setPlayIcon();
function watch(){cancelAnimationFrame(rafId);const tick=()=>{if(segEnd!=null&&A.currentTime>=segEnd){A.pause();segEnd=null;const f=onSegEnd;onSegEnd=null;f&&f()}hl();if(!A.paused)rafId=requestAnimationFrame(tick)};rafId=requestAnimationFrame(tick)}
function playTrack(tr,opt={}){
  try{speechSynthesis.cancel()}catch(e){}runtime.stopTA();
  const bk=opt.bk||runtime.S.book;const url=trackUrl(bk,tr);
  runtime.$('#abar').hidden=false;
  runtime.$('#a-title').textContent=(opt.title||'Bài nghe')+' · '+tr;
  if(curTrack!==url){A.src=url;curTrack=url}
  A.playbackRate=RATES[rateI];
  segEnd=opt.seg?opt.seg[1]:null;onSegEnd=opt.onEnd||null;
  const start=opt.seg?opt.seg[0]:(opt.from||0);
  const go=()=>{try{A.currentTime=start}catch(e){}A.play().catch(()=>{})};
  if(A.readyState>=1)go();else{A.addEventListener('loadedmetadata',go,{once:true});A.load()}
  curHL=opt.hl||null;
}
let curHL=null;
function hl(){
  if(!curHL)return;const t=A.currentTime;const {seg,els}=curHL;let k=-1;
  // the line being spoken: from its start until the next line starts (no flicker in pauses)
  for(let i=0;i<seg.length;i++){if(t>=seg[i][0]-0.12)k=i;else break}
  if(k>=0&&t>seg[k][1]+1.2&&(k===seg.length-1||t<seg[k+1][0]-0.12))k=-1;
  if(curHL.k!==k){curHL.k=k;els.forEach((e,i)=>e.classList.toggle('on',i===k));if(k>=0&&!A.paused&&curHL.scroll!==false)els[k].scrollIntoView({block:'nearest',behavior:'smooth'})}
}
A.addEventListener('play',()=>{setPlayIcon();watch()});
A.addEventListener('pause',()=>{setPlayIcon();if(curHL&&!A.ended)hl()});
A.addEventListener('ended',()=>{setPlayIcon();if(curHL){curHL.els.forEach(e=>e.classList.remove('on'))}const f=onSegEnd;onSegEnd=null;segEnd=null;if(f)f();else if(endCb){const c=endCb;endCb=null;c()}});
let endCb=null;
A.addEventListener('timeupdate',()=>{if(!A.duration)return;runtime.$('#a-seek').value=A.currentTime/A.duration*1000;runtime.$('#a-time').textContent=runtime.fmt(A.currentTime)+' / '+runtime.fmt(A.duration)});
runtime.$('#a-play').onclick=()=>{if(A.paused){segEnd=null;A.play().catch(()=>{})}else A.pause()};
runtime.$('#a-seek').oninput=e=>{if(A.duration){segEnd=null;A.currentTime=e.target.value/1000*A.duration}};
runtime.$('#a-rate').onclick=()=>{rateI=(rateI+1)%RATES.length;A.playbackRate=RATES[rateI];runtime.$('#a-rate').textContent=RATES[rateI]+'×'};
runtime.$('#a-loop').onclick=e=>{A.loop=!A.loop;e.target.setAttribute('aria-pressed',A.loop)};
function stopAudio(){A.pause();segEnd=null;onSegEnd=null;endCb=null;runtime.stopTA();try{speechSynthesis.cancel()}catch(e){}}


return {get A(){return A},get segEnd(){return segEnd},set segEnd(value){segEnd=value},get RATES(){return RATES},get rateI(){return rateI},get trackUrl(){return trackUrl},get playTrack(){return playTrack},get endCb(){return endCb},set endCb(value){endCb=value},get stopAudio(){return stopAudio}};
}
