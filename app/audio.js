"use strict";

/* ---------- TTS (only for words/examples that have no native recording) ---------- */
let ZHV=null,ZHVS=[];
const VOICE_RANK=[/Xiaoxiao/i,/Xiaoyi|Yunxi|Yunyang|Xiaohan|Xiaomo|Xiaochen|Xiaorui|Yunjian|Xiaoxuan|Xiaoshuang/i,/Natural/i,/Google.*(普通话|Mandarin|中国大陆)/i,/Li-?mu|Yu-?shu|Lilian/i,/Tingting|婷婷/i,/Huihui|Yaoyao|Kangkang/i];
function voiceScore(v){if(!/^zh[-_](CN|Hans)/i.test(v.lang)&&!/^cmn/i.test(v.lang))return -1;for(let i=0;i<VOICE_RANK.length;i++)if(VOICE_RANK[i].test(v.name))return 100-i;return 10}
function pickVoice(){try{const vs=speechSynthesis.getVoices();ZHVS=vs.filter(v=>voiceScore(v)>=0).sort((a,b)=>voiceScore(b)-voiceScore(a));const want=prefs.voice&&ZHVS.find(v=>v.name===prefs.voice);ZHV=want||ZHVS[0]||null}catch(e){ZHV=null}document.body.classList.toggle('no-tts',!ZHV&&!HAS_CLIPS)}
document.body.classList.add('no-tts');
if('speechSynthesis' in window){pickVoice();speechSynthesis.onvoiceschanged=pickVoice;setTimeout(pickVoice,800)}
/* pre-generated standard-Mandarin clips (Baker broadcaster voice) for every word, example and drill without a textbook recording */
var TTSM={},HAS_CLIPS=false;
const ttsKey=t=>String(t).normalize('NFC').replace(/[\s_，。！？、,.!?;；:：“”"'‘’（）()…—\-·\/～~《》]/g,'').toLowerCase();
async function loadTTS(bk){if(TTSM['@'+bk])return;TTSM['@'+bk]=1;try{const r=await fetch(`data/${bk}-tts.json`);if(!r.ok)return;const d=await r.json();for(const k in d.m){const[fi,t0,t1]=d.m[k];if(!TTSM[k])TTSM[k]={url:`audio/${bk}/${d.f[fi]}.mp3`,t0,t1}}HAS_CLIPS=true;document.body.classList.remove('no-tts')}catch(e){}}
const TA=new Audio();TA.preload='auto';let taEnd=null,taRes=null,taRaf=0;
function stopTA(){try{if(!TA.paused)TA.pause()}catch(e){}taEnd=null;cancelAnimationFrame(taRaf);const r=taRes;taRes=null;r&&r()}
TA.addEventListener('ended',stopTA);
function clipFor(text){return prefs.devVoice&&ZHV?null:TTSM[ttsKey(text)]||null}
function say(text,rate){rate=rate||prefs.rate||0.9;let c=clipFor(text);if(!c&&/^[vc]:/.test(text)){text=text.slice(2).split('|')[0];c=clipFor(text)}
  if(c)return new Promise(res=>{try{A.pause();segEnd=null;speechSynthesis.cancel()}catch(e){}stopTA();taRes=res;taEnd=c.t1;
    const abs=new URL(c.url,location.href).href;if(TA.src!==abs)TA.src=abs;
    TA.playbackRate=Math.max(0.5,Math.min(1.6,rate/0.9));try{TA.preservesPitch=true;TA.webkitPreservesPitch=true}catch(e){}
    const go=()=>{try{TA.currentTime=c.t0}catch(e){}TA.play().catch(()=>stopTA());cancelAnimationFrame(taRaf);const tick=()=>{if(taRes!==res)return;if(TA.currentTime>=taEnd){stopTA();return}taRaf=requestAnimationFrame(tick)};taRaf=requestAnimationFrame(tick)};
    if(TA.readyState>=1)go();else{TA.addEventListener('loadedmetadata',go,{once:true});TA.load()}
    setTimeout(()=>{if(taRes===res)stopTA()},15000)});
  return new Promise(res=>{if(!ZHV){res();return}try{A.pause();segEnd=null;stopTA();speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(String(text).replace(/_+/g,''));u.voice=ZHV;u.lang='zh-CN';u.rate=rate;u.pitch=1;u.onend=u.onerror=()=>res();speechSynthesis.speak(u);setTimeout(res,12000)}catch(e){res()}})}
function voicePanel(){
  const ov=overlay('Giọng đọc máy');ov.querySelector('.prog').remove();
  ov.stage.innerHTML=`<div style="max-width:560px;margin:0 auto"><p class="note">Bài khóa, hội thoại và bài nghe luôn dùng <b>file ghi âm gốc giọng chuẩn Bắc Kinh</b> của giáo trình. Từ mới, ví dụ ngữ pháp, chữ Hán và câu mẫu không có trong file ghi âm được đọc bằng <b>giọng chuẩn tạo sẵn</b> (giọng nữ phát thanh viên tiếng phổ thông), giống nhau trên mọi thiết bị.</p><label class="vw" style="grid-template-columns:auto 1fr;cursor:pointer;margin-bottom:12px"><input type="checkbox" id="vdev" ${prefs.devVoice?'checked':''}><span class="m"><b>Dùng giọng của thiết bị thay cho giọng chuẩn tạo sẵn</b><br><span class="note">Chỉ nên bật nếu bạn thích giọng khác, ví dụ Xiaoxiao Natural trên Edge.</span></span></label><p class="note">Giọng thiết bị (dự phòng) phụ thuộc máy: trên Windows nên mở bằng Edge (giọng <b>Xiaoxiao Natural</b> rất truyền cảm), trên Android chọn “Google 普通话”, trên iPhone/iPad chọn Tingting hoặc tải thêm giọng tiếng Trung trong Cài đặt › Trợ năng › Nội dung được đọc.</p>${ZHVS.length?`<div class="voc" id="vlist">${ZHVS.map((v,i)=>`<label class="vw" style="grid-template-columns:auto 1fr auto;cursor:pointer"><input type="radio" name="vsel" value="${i}" ${ZHV===v?'checked':''}><span class="m"><b>${esc(v.name)}</b><br><span class="note">${esc(v.lang)}${voiceScore(v)>=90?' · khuyên dùng':''}</span></span><button class="mini" data-try="${i}" aria-label="Nghe thử">${IC.spk}</button></label>`).join('')}</div></div>`:'<p class="note">Thiết bị này chưa có giọng đọc tiếng Trung (không ảnh hưởng: đã có giọng chuẩn tạo sẵn và file ghi âm gốc).</p>'}<div class="tools" style="margin-top:12px;align-items:center"><span class="note">Tốc độ đọc từ & câu mẫu</span><input type="range" id="vrate" min="0.6" max="1.1" step="0.05" value="${prefs.rate||0.9}" style="flex:1;accent-color:var(--jade)"><span id="vratev" class="note">${prefs.rate||0.9}×</span></div>`;
  ov.stage.querySelectorAll('input[name=vsel]').forEach(r=>r.onchange=()=>{ZHV=ZHVS[+r.value];prefs.voice=ZHV.name;store.set('prefs',prefs);say('你好！欢迎学习汉语。')});
  ov.stage.querySelectorAll('[data-try]').forEach(b=>b.onclick=e=>{e.preventDefault();const keep=ZHV;ZHV=ZHVS[+b.dataset.try];say('你好！很高兴认识你。').then(()=>{ZHV=keep})});
  const vd=ov.stage.querySelector('#vdev');vd.onchange=()=>{prefs.devVoice=vd.checked;store.set('prefs',prefs);say('你好！欢迎学习汉语。')};
  const r=ov.stage.querySelector('#vrate');if(r)r.oninput=()=>{prefs.rate=+r.value;store.set('prefs',prefs);ov.stage.querySelector('#vratev').textContent=r.value+'×'};
}

/* ---------- audio engine ---------- */
const A=$('#aud');let segEnd=null,onSegEnd=null,curTrack=null,rafId=0;const RATES=[1,0.75,0.9,1.25];let rateI=0;
function trackUrl(bk,tr){return `audio/${bk}/${tr}.mp3`}
function setPlayIcon(){$('#a-play').innerHTML=A.paused?IC.play:IC.pause}
setPlayIcon();
function watch(){cancelAnimationFrame(rafId);const tick=()=>{if(segEnd!=null&&A.currentTime>=segEnd){A.pause();segEnd=null;const f=onSegEnd;onSegEnd=null;f&&f()}hl();if(!A.paused)rafId=requestAnimationFrame(tick)};rafId=requestAnimationFrame(tick)}
function playTrack(tr,opt={}){
  try{speechSynthesis.cancel()}catch(e){}stopTA();
  const bk=opt.bk||S.book;const url=trackUrl(bk,tr);
  $('#abar').hidden=false;
  $('#a-title').textContent=(opt.title||'Bài nghe')+' · '+tr;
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
A.addEventListener('timeupdate',()=>{if(!A.duration)return;$('#a-seek').value=A.currentTime/A.duration*1000;$('#a-time').textContent=fmt(A.currentTime)+' / '+fmt(A.duration)});
$('#a-play').onclick=()=>{if(A.paused){segEnd=null;A.play().catch(()=>{})}else A.pause()};
$('#a-seek').oninput=e=>{if(A.duration){segEnd=null;A.currentTime=e.target.value/1000*A.duration}};
$('#a-rate').onclick=()=>{rateI=(rateI+1)%RATES.length;A.playbackRate=RATES[rateI];$('#a-rate').textContent=RATES[rateI]+'×'};
$('#a-loop').onclick=e=>{A.loop=!A.loop;e.target.setAttribute('aria-pressed',A.loop)};
let ACT_TOK=0;
window.addEventListener('pagehide',stopAudio);
function stopAudio(){ACT_TOK++;stopActiveRecording();stopDictation();A.pause();segEnd=null;onSegEnd=null;endCb=null;stopTA();try{speechSynthesis.cancel()}catch(e){}}
