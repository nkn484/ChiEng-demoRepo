import {createPractice} from './modules/practice.js';
import {createExerciseEngine} from './modules/exercise-engine.js';
import {createLesson} from './modules/lesson.js';
import {createAudio} from './modules/audio.js';
import { analyzePitchAsync } from './modules/speaking.js';
import { createPinyin } from './modules/pinyin.js';
import { createHsk } from './modules/hsk.js';
import { createGames } from './modules/games.js';

"use strict";
/* cache-busting for data files (audio sprites have content-hash names) */
const BUILD='20261004c';{const _f=window.fetch.bind(window);window.fetch=(u,o)=>_f(typeof u==='string'&&/^data\//.test(u)?u+(u.includes('?')?'&':'?')+'v='+BUILD:u,o)}
/* OFFLINE-START */
const IS_FILE=location.protocol==='file:',IS_PKG=IS_FILE||!!window.__PKG;
if(IS_PKG){const _f2=window.fetch.bind(window);const _ld={};window.__HD=window.__HD||{};
  window.fetch=(u,o)=>{const m=typeof u==='string'&&/^data\/([\w\-]+)\.json/.exec(u);if(!m)return _f2(u,o);const k=m[1];
    if(!_ld[k])_ld[k]=new Promise((res,rej)=>{if(window.__HD[k]!==undefined){res();return}const sc=document.createElement('script');sc.src=`data/js/${k}.js?v=${BUILD}`;sc.onload=()=>res();sc.onerror=()=>{delete _ld[k];rej(new TypeError('missing '+k))};document.head.appendChild(sc)});
    return _ld[k].then(()=>new Response(JSON.stringify(window.__HD[k]),{status:200,headers:{'Content-Type':'application/json'}}),()=>new Response('{}',{status:404}))}}
/* OFFLINE-END */
/* ---------- constants ---------- */
const LEVELS=[
 {id:'b',name:'Sơ cấp',zh:'初级汉语',books:[1,2,3,4]},
 {id:'m',name:'Trung cấp',zh:'中级汉语',books:[1,2,3,4]},
 {id:'h',name:'Cao cấp',zh:'高级汉语',books:[1,2,3,4]}];
const NUMZH=['零','一','二','三','四','五','六','七','八','九','十'];
const KIND={dialog:'Bài khóa',vocab:'Từ mới',grammar:'Kiến thức',table:'Bảng',repeat:'Nghe – đọc theo',pick:'Nghe – chọn',fill:'Nghe – điền',order:'Sắp xếp câu',mcq:'Trắc nghiệm',listen:'Nghe hiểu',speakrec:'Nói – chấm điểm',writing:'Viết – góp ý',speak:'Luyện nói',chars:'Viết chữ',radicals:'Bộ thủ',task:'Hoạt động',culture:'Văn hóa',reading:'Đọc hiểu',write:'Luyện viết'};
const IC={
 play:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5z"/></svg>',
 pause:'<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4.5" height="14" rx="1.2"/><rect x="13.5" y="5" width="4.5" height="14" rx="1.2"/></svg>',
 spk:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
 check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
 prev:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h2v14H6zM20 5.5v13a1 1 0 0 1-1.5.86L9 13.5v-3l9.5-5.86A1 1 0 0 1 20 5.5z"/></svg>',
 next:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16 5h2v14h-2zM4 5.5v13a1 1 0 0 0 1.5.86L15 13.5v-3L5.5 4.64A1 1 0 0 0 4 5.5z"/></svg>',
 close:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
 mic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>',
 cards:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="6" width="14" height="14" rx="2"/><path d="M7 6V4.5A1.5 1.5 0 0 1 8.5 3H19a2 2 0 0 1 2 2v10.5a1.5 1.5 0 0 1-1.5 1.5H17"/></svg>',
 auto:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4" width="19" height="13" rx="2"/><path d="M10 8.2v4.6l4-2.3z" fill="currentColor"/><path d="M8 21h8"/></svg>',
 test:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4h6v3H9z"/><path d="M15 5h2.5A1.5 1.5 0 0 1 19 6.5v13a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19.5v-13A1.5 1.5 0 0 1 6.5 5H9"/><path d="M8.5 13l2.2 2.2L15.5 10"/></svg>'
};

/* ---------- helpers ---------- */
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const md=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
const h=(html)=>{const t=document.createElement('template');t.innerHTML=html.trim();return t.content.firstElementChild};
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const sample=(a,n)=>shuffle(a).slice(0,n);
const fmt=t=>{t=Math.max(0,t|0);return (t/60|0)+':'+String(t%60).padStart(2,'0')};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const isHan=c=>/[\u3400-\u9fff]/.test(c);
const hanOnly=s=>[...s].filter(isHan).join('');
const store={
  get(k,d){try{const v=localStorage.getItem((window.__CH_USER?'chieng.user.'+window.__CH_USER+'.':'hanyu.')+k);return v?JSON.parse(v):d}catch(e){return d}},
  set(k,v){try{localStorage.setItem((window.__CH_USER?'chieng.user.'+window.__CH_USER+'.':'hanyu.')+k,JSON.stringify(v))}catch(e){}}
};
/* pinyin: number tones -> marks */
const TM={a:'āáǎàa',e:'ēéěèe',i:'īíǐìi',o:'ōóǒòo',u:'ūúǔùu','ü':'ǖǘǚǜü'};
function syl(s){
  const m=s.match(/^([a-zü]+)([1-5])$/);if(!m)return s;
  let w=m[1],t=+m[2]-1;
  let idx=w.search(/[ae]/);
  if(idx<0)idx=w.indexOf('ou');
  if(idx<0){for(let k=w.length-1;k>=0;k--){if('iouü'.includes(w[k])){idx=k;break}}}
  if(idx<0)return w;
  return w.slice(0,idx)+TM[w[idx]][t]+w.slice(idx+1);
}
function normPy(s){
  s=String(s).toLowerCase().trim().replace(/u:|v/g,'ü').replace(/[’'`\s\-]/g,'');
  s=s.replace(/([a-zü]+?)([1-5])/g,(m,a,b)=>syl(a+b));
  return s.normalize('NFC');
}
/* ---------- state ---------- */
const S={level:'b',book:null,books:{},chars:{},lesson:null,view:'home'};
const prefs=store.get('prefs',{py:true,vi:true});
function applyPrefs(){document.body.classList.toggle('hide-py',!prefs.py);document.body.classList.toggle('hide-vi',!prefs.vi);$('#t-py').setAttribute('aria-pressed',prefs.py);$('#t-vi').setAttribute('aria-pressed',prefs.vi)}
$('#t-py').onclick=()=>{prefs.py=!prefs.py;store.set('prefs',prefs);applyPrefs()};
$('#t-vi').onclick=()=>{prefs.vi=!prefs.vi;store.set('prefs',prefs);applyPrefs()};
$('#t-voice').onclick=()=>voicePanel();
applyPrefs();
const prog=store.get('progress',{});
const lkey=(bk,n)=>bk+'-'+n;
function P(bk,n){return prog[lkey(bk,n)]||(prog[lkey(bk,n)]={done:{},sc:{},test:null})}
function saveProg(){store.set('progress',prog);if(S.book&&S.lesson){const key=lkey(S.book,S.lesson.num),state=prog[key];if(state)window.dispatchEvent(new CustomEvent('chieng:progress',{detail:{id:crypto.randomUUID(),lessonId:key,blocks:Object.keys(state.done||{}).map(i=>`${key}-block-${i}`),score:Math.max(0,Math.min(100,state.test||0))}}))}}
function markDone(bi){if(!S.lesson)return;const p=P(S.book,S.lesson.num);if(p.done[bi])return;p.done[bi]=1;saveProg();const t=document.querySelector(`[data-bi="${bi}"] .tick`);if(t){t.classList.add('on');t.innerHTML=IC.check}const c=document.querySelector(`.toc [data-go="${bi}"]`);if(c)c.classList.add('done')}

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
  if(c)return new Promise(res=>{try{createAudioInstance.A.pause();createAudioInstance.segEnd=null;speechSynthesis.cancel()}catch(e){}stopTA();taRes=res;taEnd=c.t1;
    const abs=new URL(c.url,location.href).href;if(TA.src!==abs)TA.src=abs;
    TA.playbackRate=Math.max(0.5,Math.min(1.6,rate/0.9));try{TA.preservesPitch=true;TA.webkitPreservesPitch=true}catch(e){}
    const go=()=>{try{TA.currentTime=c.t0}catch(e){}TA.play().catch(()=>stopTA());cancelAnimationFrame(taRaf);const tick=()=>{if(taRes!==res)return;if(TA.currentTime>=taEnd){stopTA();return}taRaf=requestAnimationFrame(tick)};taRaf=requestAnimationFrame(tick)};
    if(TA.readyState>=1)go();else{TA.addEventListener('loadedmetadata',go,{once:true});TA.load()}
    setTimeout(()=>{if(taRes===res)stopTA()},15000)});
  return new Promise(res=>{if(!ZHV){res();return}try{createAudioInstance.A.pause();createAudioInstance.segEnd=null;stopTA();speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(String(text).replace(/_+/g,''));u.voice=ZHV;u.lang='zh-CN';u.rate=rate;u.pitch=1;u.onend=u.onerror=()=>res();speechSynthesis.speak(u);setTimeout(res,12000)}catch(e){res()}})}
function voicePanel(){
  const ov=overlay('Giọng đọc máy');ov.querySelector('.prog').remove();
  ov.stage.innerHTML=`<div style="max-width:560px;margin:0 auto"><p class="note">Bài khóa, hội thoại và bài nghe luôn dùng <b>file ghi âm gốc giọng chuẩn Bắc Kinh</b> của giáo trình. Từ mới, ví dụ ngữ pháp, chữ Hán và câu mẫu không có trong file ghi âm được đọc bằng <b>giọng chuẩn tạo sẵn</b> (giọng nữ phát thanh viên tiếng phổ thông), giống nhau trên mọi thiết bị.</p><label class="vw" style="grid-template-columns:auto 1fr;cursor:pointer;margin-bottom:12px"><input type="checkbox" id="vdev" ${prefs.devVoice?'checked':''}><span class="m"><b>Dùng giọng của thiết bị thay cho giọng chuẩn tạo sẵn</b><br><span class="note">Chỉ nên bật nếu bạn thích giọng khác, ví dụ Xiaoxiao Natural trên Edge.</span></span></label><p class="note">Giọng thiết bị (dự phòng) phụ thuộc máy: trên Windows nên mở bằng Edge (giọng <b>Xiaoxiao Natural</b> rất truyền cảm), trên Android chọn “Google 普通话”, trên iPhone/iPad chọn Tingting hoặc tải thêm giọng tiếng Trung trong Cài đặt › Trợ năng › Nội dung được đọc.</p>${ZHVS.length?`<div class="voc" id="vlist">${ZHVS.map((v,i)=>`<label class="vw" style="grid-template-columns:auto 1fr auto;cursor:pointer"><input type="radio" name="vsel" value="${i}" ${ZHV===v?'checked':''}><span class="m"><b>${esc(v.name)}</b><br><span class="note">${esc(v.lang)}${voiceScore(v)>=90?' · khuyên dùng':''}</span></span><button class="mini" data-try="${i}" aria-label="Nghe thử">${IC.spk}</button></label>`).join('')}</div></div>`:'<p class="note">Thiết bị này chưa có giọng đọc tiếng Trung (không ảnh hưởng: đã có giọng chuẩn tạo sẵn và file ghi âm gốc).</p>'}<div class="tools" style="margin-top:12px;align-items:center"><span class="note">Tốc độ đọc từ & câu mẫu</span><input type="range" id="vrate" min="0.6" max="1.1" step="0.05" value="${prefs.rate||0.9}" style="flex:1;accent-color:var(--jade)"><span id="vratev" class="note">${prefs.rate||0.9}×</span></div>`;
  ov.stage.querySelectorAll('input[name=vsel]').forEach(r=>r.onchange=()=>{ZHV=ZHVS[+r.value];prefs.voice=ZHV.name;store.set('prefs',prefs);say('你好！欢迎学习汉语。')});
  ov.stage.querySelectorAll('[data-try]').forEach(b=>b.onclick=e=>{e.preventDefault();const keep=ZHV;ZHV=ZHVS[+b.dataset.try];say('你好！很高兴认识你。').then(()=>{ZHV=keep})});
  const vd=ov.stage.querySelector('#vdev');vd.onchange=()=>{prefs.devVoice=vd.checked;store.set('prefs',prefs);say('你好！欢迎学习汉语。')};
  const r=ov.stage.querySelector('#vrate');if(r)r.oninput=()=>{prefs.rate=+r.value;store.set('prefs',prefs);ov.stage.querySelector('#vratev').textContent=r.value+'×'};
}

const createAudioInstance=createAudio({get $(){return $},get IC(){return IC},get stopTA(){return stopTA},get S(){return S},get fmt(){return fmt}});
/* ---------- data ---------- */
async function loadBook(bk){
  if(S.books[bk]!==undefined)return S.books[bk];
  try{const r=await fetch(`data/${bk}.json`);if(!r.ok)throw 0;S.books[bk]=await r.json()}catch(e){S.books[bk]=null}
  if(S.books[bk])loadTTS(bk);
  return S.books[bk];
}
async function loadChars(bk){
  if(S.chars[bk])return S.chars[bk];
  try{const r=await fetch(`data/${bk}-chars.json`);S.chars[bk]=await r.json()}catch(e){S.chars[bk]={}}
  return S.chars[bk];
}
function lessonPct(bk,L){const p=prog[lkey(bk,L.num)];if(!p)return 0;return Math.round(Object.keys(p.done).length/L.blocks.length*100)}

const createLessonInstance=createLesson({get S(){return S},get createAudioInstance(){return createAudioInstance},get $(){return $},get LEVELS(){return LEVELS},get esc(){return esc},get loadHSK(){return loadHSK},get hskBanner(){return hskBanner},get wireBanner(){return wireBanner},get renderHSK(){return renderHSK},get loadBook(){return loadBook},get h(){return h},get NUMZH(){return NUMZH},get lessonPct(){return lessonPct},get IC(){return IC},get prog(){return prog},get lkey(){return lkey},get glossary(){return glossary},get loadChars(){return loadChars},get P(){return P},get hanOnly(){return hanOnly},get md(){return md},get autoMode(){return autoMode},get finalTest(){return finalTest},get flashcards(){return flashcards},get markDone(){return markDone},get tagLessonVocab(){return tagLessonVocab},get gamesHub(){return gamesHub},get KIND(){return KIND},get say(){return say}});
/* dialog */
createLessonInstance.R.dialog=(b,bi)=>{
  const speakers=[...new Set(b.lines.map(l=>l.s).filter(Boolean))];
  const tools=`<button class="btn sm pri" data-act="all">${IC.play}Nghe cả bài</button>${b.seg?`<button class="btn sm" data-act="shadow">${IC.mic}Nghe – nói theo từng câu</button>${speakers.length>1?speakers.map(s=>`<button class="btn sm" data-act="role" data-role="${esc(s)}">Đóng vai ${esc(s)}</button>`).join(''):''}`:''}`;
  const el=createLessonInstance.blk(b,bi,`<div class="dl">${b.lines.map((l,i)=>`<div class="ln" data-i="${i}"><span class="sp">${esc(l.s||'')}</span><div><div class="py xp">${esc(l.py)}</div><div class="zh">${esc(l.zh)}</div><div class="vi xv">${esc(l.vi||'')}</div></div>${b.seg?createLessonInstance.segBtn():createLessonInstance.ttsBtn(l.zh)}</div>`).join('')}</div><div class="coach" hidden></div>`,tools);
  wireDialog(el,b,bi);return el;
};
function wireDialog(el,b,bi){
  const lines=[...el.querySelectorAll('.ln')];const coach=el.querySelector('.coach');
  const hlobj=b.seg?{seg:b.seg,els:lines}:null;
  let token=0;
  const stop=()=>{token++;coach.hidden=true;lines.forEach(x=>x.classList.remove('you','on'))};
  el.querySelector('[data-act="all"]').onclick=()=>{stop();createAudioInstance.playTrack(b.track,{title:b.title,hl:hlobj});createAudioInstance.endCb=()=>markDone(bi)};
  lines.forEach((ln,i)=>ln.onclick=()=>{stop();if(b.seg)createAudioInstance.playTrack(b.track,{title:b.title,seg:b.seg[i],hl:hlobj});else say(b.lines[i].zh)});
  const runner=async(role)=>{
    stop();const my=++token;
    for(let i=0;i<b.lines.length;i++){
      if(my!==token)return;
      const mine=role&&b.lines[i].s===role;
      lines[i].scrollIntoView({block:'nearest',behavior:'smooth'});
      const d=(b.seg[i][1]-b.seg[i][0])/createAudioInstance.RATES[createAudioInstance.rateI];
      if(mine){
        lines.forEach(x=>x.classList.remove('on'));lines[i].classList.add('you');
        coach.hidden=false;coach.innerHTML=`<span class="ring"></span>Đến lượt bạn: hãy nói câu của vai ${esc(role)}`;
        await sleep(d*1000*1.7+1200);lines[i].classList.remove('you');
        if(my!==token)return;
        coach.innerHTML='<span class="ring"></span>Nghe lại câu mẫu…';
        await new Promise(r=>createAudioInstance.playTrack(b.track,{title:b.title,seg:b.seg[i],hl:hlobj,onEnd:r}));
      }else{
        coach.hidden=role?false:true;if(role)coach.innerHTML='<span class="ring"></span>Nghe…';
        await new Promise(r=>createAudioInstance.playTrack(b.track,{title:b.title,seg:b.seg[i],hl:hlobj,onEnd:r}));
        if(!role){if(my!==token)return;lines[i].classList.add('you');coach.hidden=false;coach.innerHTML='<span class="ring"></span>Nhắc lại câu vừa nghe';await sleep(d*1000*1.6+900);lines[i].classList.remove('you')}
      }
    }
    if(my===token){coach.hidden=false;coach.innerHTML='Hoàn thành! Bạn có thể luyện lại hoặc đổi vai.';markDone(bi)}
  };
  const sh=el.querySelector('[data-act="shadow"]');if(sh)sh.onclick=()=>runner(null);
  el.querySelectorAll('[data-act="role"]').forEach(x=>x.onclick=()=>runner(x.dataset.role));
}
/* vocab */
createLessonInstance.R.vocab=(b,bi)=>{
  const row=(w,proper)=>`<div class="vw"><span class="han">${esc(w[0])}</span><span class="m"><span class="py" style="font-size:16px">${esc(w[1])}</span>${!proper&&w[2]?`<span class="pos">${esc(w[2])}</span>`:''}<br><span class="vi">${esc(proper?w[2]:w[3])}</span></span>${createLessonInstance.ttsBtn(w[0])}</div>`;
  const el=createLessonInstance.blk(b,bi,`<div class="voc">${b.words.map(w=>row(w)).join('')}</div>${b.proper&&b.proper.length?`<div class="sub-h">Danh từ riêng</div><div class="voc">${b.proper.map(w=>row(w,1)).join('')}</div>`:''}`,`<button class="btn sm" data-act="quiz">Che nghĩa để tự kiểm tra</button><button class="btn sm" data-act="cards">${IC.cards}Thẻ ghi nhớ</button>`);
  el.querySelector('[data-act="quiz"]').onclick=e=>{const on=!el.querySelector('.voc').classList.contains('quiz');el.querySelectorAll('.voc').forEach(v=>v.classList.toggle('quiz',on));e.target.textContent=on?'Hiện lại nghĩa':'Che nghĩa để tự kiểm tra'};
  el.addEventListener('click',e=>{const v=e.target.closest('.voc.quiz .vi');if(v)v.classList.toggle('peek')});
  el.querySelector('[data-act="cards"]').onclick=()=>flashcards([...b.words.map(x=>({zh:x[0],py:x[1],pos:x[2],vi:x[3]})),...(b.proper||[]).map(x=>({zh:x[0],py:x[1],vi:x[2]}))]);
  return el;
};
/* grammar */
createLessonInstance.R.grammar=(b,bi)=>createLessonInstance.blk(b,bi,`<div class="prose">${b.body.map(p=>`<p>${md(p)}</p>`).join('')}</div>${b.examples?`<div class="ex">${b.examples.map(x=>`<div class="exi"><div class="zh">${esc(x.zh)} ${createLessonInstance.ttsBtn(x.zh)}</div><div class="py xp">${esc(x.py)}</div><div class="vi xv">${esc(x.vi)}</div></div>`).join('')}</div>`:''}`);
createLessonInstance.R.table=(b,bi)=>createLessonInstance.blk(b,bi,`<div class="tbl-w"><table class="t">${b.head?`<tr>${b.head.map(x=>`<th>${esc(x)}</th>`).join('')}</tr>`:''}${b.rows.map(r=>`<tr>${r.map(x=>{const t=String(x).trim();const ok=/[\u3400-\u9fff]/.test(t)||/^[a-zü]*[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ][a-zü]*$/i.test(t);return ok?`<td class="tap" data-say="${esc(t)}">${esc(x)}</td>`:`<td>${esc(x)}</td>`}).join('')}</tr>`).join('')}</table></div>${b.note?`<p class="note">${md(b.note)}</p>`:''}`);
createLessonInstance.R.culture=(b,bi)=>createLessonInstance.blk(b,bi,`<div class="prose culture">${b.paras.map(p=>`<p>${md(p)}</p>`).join('')}</div>`);
createLessonInstance.R.task=(b,bi)=>{const p=P(S.book,S.lesson.num);const st=(p.task||{})[bi]||{};const el=createLessonInstance.blk(b,bi,`<ul class="tasks">${b.items.map((t,i)=>`<li><label><input type="checkbox" id="t${bi}-${i}" ${st[i]?'checked':''}><span>${md(t)}</span></label></li>`).join('')}</ul>`);el.addEventListener('change',e=>{const i=+e.target.id.split('-')[1];p.task=p.task||{};p.task[bi]=p.task[bi]||{};p.task[bi][i]=e.target.checked;saveProg()});return el};
createLessonInstance.R.radicals=(b,bi)=>createLessonInstance.blk(b,bi,`<div class="rads">${b.items.map(r=>`<div class="rad"><div class="grid">${esc(r.r.replace(/\(.*\)|（.*）/,''))}</div><div><b class="han">${esc(r.r)}</b> · <span class="py">${esc(r.name)}</span><div>${esc(r.vi)}</div><div class="note han">${esc(r.ex)}</div></div></div>`).join('')}</div>`);
/* repeat */
createLessonInstance.R.repeat=(b,bi)=>{
  const cls=b.cols===2?'c2':(b.items.some(x=>x.zh&&hanOnly(x.zh).length>5)?'wide':'');
  const el=createLessonInstance.blk(b,bi,`<div class="rp ${cls}">${b.items.map((x,i)=>`<button class="ri" data-i="${i}">${x.zh?`<div class="py xp">${esc(x.py)}</div><div class="zh">${esc(x.zh)}</div>`:`<div class="pyb">${esc(x.py)}</div>`}${x.vi?`<div class="vi xv">${esc(x.vi)}</div>`:''}</button>`).join('')}</div>`,b.track?`<button class="btn sm pri" data-act="all">${IC.play}Nghe cả bài</button>${b.seg?`<button class="btn sm" data-act="shadow">${IC.mic}Nghe – nhắc lại từng mục</button>`:''}`:`<span class="note tts">Bấm vào từng mục để nghe giọng đọc máy.</span>`);
  const items=[...el.querySelectorAll('.ri')];const hlobj=b.seg?{seg:b.seg,els:items}:null;let token=0;
  if(b.track){el.querySelector('[data-act="all"]').onclick=()=>{token++;createAudioInstance.playTrack(b.track,{title:b.title,hl:hlobj});createAudioInstance.endCb=()=>markDone(bi)}}
  items.forEach((it,i)=>it.onclick=()=>{token++;if(b.seg)createAudioInstance.playTrack(b.track,{title:b.title,seg:b.seg[i],hl:hlobj});else{say(b.items[i].zh||b.items[i].py);if(!b.track)markDone(bi)}});
  const sh=el.querySelector('[data-act="shadow"]');
  if(sh)sh.onclick=async()=>{const my=++token;for(let i=0;i<items.length;i++){if(my!==token)return;items[i].scrollIntoView({block:'nearest',behavior:'smooth'});await new Promise(r=>createAudioInstance.playTrack(b.track,{title:b.title,seg:b.seg[i],hl:hlobj,onEnd:r}));items[i].classList.add('on');await sleep(((b.seg[i][1]-b.seg[i][0])*1.5+0.8)*1000);items[i].classList.remove('on')}if(my===token)markDone(bi)};
  return el;
};
/* scoring helper */
function showResult(el,bi,ok,total,extra=''){
  const pct=Math.round(ok/total*100);let r=el.querySelector('.result');if(!r){r=h('<div class="result"></div>');el.querySelector('.body').appendChild(r)}
  r.className='result '+(pct>=80?'good':pct>=50?'mid':'low');
  r.innerHTML=`Đúng ${ok}/${total} (${pct}%) ${pct>=80?'– Rất tốt!':pct>=50?'– Khá, hãy nghe lại những câu sai.':'– Cần luyện thêm.'} ${extra}`;
  const p=P(S.book,S.lesson.num);p.sc[bi]=Math.max(p.sc[bi]||0,pct);saveProg();markDone(bi);
}
/* exercise audio helpers (mirror tts_build.exercise_texts) */
const BLANK=/（\s*）|\(\s*\)|_{2,}/;
const PYPAREN=/（[^）]*?[a-zA-Zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü][^）]*?）/;
const pureZh=t=>typeof t==='string'&&/[㐀-鿿]/.test(t)&&t.replace(/[㐀-鿿\s0-9A-Za-z，。！？、：；“”‘’（）《》…—,.!?;:()"·～~\-_/%+]/g,'')==='';
function fillBlank(q,a){if(typeof q!=='string'||typeof a!=='string'||!BLANK.test(q))return null;const r=q.replace(BLANK,()=>a);return pureZh(r)?r:null}
function ansSentence(type,it){
  if(type==='fill'){const ans=[].concat(it.ans||[]);if(!it.q||!ans.length)return null;if(PYPAREN.test(it.q)){const r=it.q.replace(PYPAREN,()=>ans[0]);return pureZh(r)?r:null}return fillBlank(it.q,ans[0])}
  if(type==='order'){const a=[].concat(it.ans)[0];return pureZh(a)?a:null}
  const a=it.opts&&it.opts[it.ans];if(!a)return null;return fillBlank(it.q||'',a)||(pureZh(a)?a:null)}
/* keep option order when it carries meaning (Đúng/Sai, tone rows, a shared word bank) */
function optOrder(b,it){const same=b.items.length>1&&b.items.every(x=>JSON.stringify(x.opts)===JSON.stringify(b.items[0].opts));
  if((b.seg&&b.type!=='listen')||same||it.opts.includes('Đúng')||it.opts.length<2)return it.opts.map((o,j)=>j);return shuffle(it.opts.map((o,j)=>j))}
const sayBtn=(t,cls='')=>t?`<button class="mini tts ${cls}" data-say="${esc(t)}" aria-label="Nghe câu">${IC.spk}</button>`:'';
const qSegBtn=i=>`<button class="mini qseg" data-seg="${i}" aria-label="Nghe câu ${i+1}">${IC.spk}</button>`;
function wireSeg(el,b){if(!b.seg)return;el.querySelectorAll('[data-seg]').forEach(x=>x.onclick=e=>{e.stopPropagation();createAudioInstance.playTrack(b.track,{title:b.title,seg:b.seg[+x.dataset.seg]})})}
function revealSay(el){el.querySelectorAll('.qsay').forEach(x=>x.hidden=false)}
const createExerciseEngineInstance=createExerciseEngine({get createLessonInstance(){return createLessonInstance},get qSegBtn(){return qSegBtn},get esc(){return esc},get optOrder(){return optOrder},get ansSentence(){return ansSentence},get sayBtn(){return sayBtn},get IC(){return IC},get wireSeg(){return wireSeg},get createAudioInstance(){return createAudioInstance},get revealSay(){return revealSay},get showResult(){return showResult},get pureZh(){return pureZh},get BLANK(){return BLANK},get md(){return md},get isHan(){return isHan},get h(){return h},get normPy(){return normPy},get hanOnly(){return hanOnly},get shuffle(){return shuffle}});
/* ---------- Activities: interactive hub (listen model · role-play · arrange · pictures · answer · brainstorm · chat) ---------- */
function assessRef(text,py,buf){const c=TTSM[ttsKey(text)];if(!c)return Promise.resolve(null);const m=/audio\/([^/]+)\/(.+)\.mp3$/.exec(c.url);if(!m)return Promise.resolve(null);
  return createPracticeInstance.assess(m[1],{zh:text,py:py||'',track:m[2]},[c.t0,c.t1],buf).catch(()=>null)}
/* one-shot dictation into a text box (browser speech recognition); hides the button when unsupported */
function dictateBtn(onText,onErr){const b=h(`<button class="btn sm mic-d" type="button" aria-label="Nói để nhập">${IC.mic}<span>Nói</span></button>`);
  if(!createPracticeInstance.SRC){b.hidden=true;return b}
  b.onclick=()=>{if(b._r){try{b._r.stop()}catch(e){}return}
    let r;try{r=new createPracticeInstance.SRC()}catch(e){b.hidden=true;return}
    r.lang='zh-CN';r.interimResults=true;r.continuous=false;r.maxAlternatives=1;b._r=r;b.classList.add('recording');b.querySelector('span').textContent='Đang nghe…';
    r.onresult=e=>{let t='';for(const x of e.results)t+=x[0].transcript;onText(t)};
    r.onerror=e=>{onErr&&onErr(e.error==='not-allowed'||e.error==='service-not-allowed'?'Trình duyệt chưa cho phép nhận dạng giọng nói – hãy gõ bằng bàn phím.':e.error==='no-speech'?'Chưa nghe thấy gì, hãy thử lại.':'Không nhận dạng được ('+e.error+').')};
    r.onend=()=>{b._r=null;b.classList.remove('recording');b.querySelector('span').textContent='Nói'};
    try{r.start()}catch(e){b._r=null;b.classList.remove('recording')}};
  return b}
const isTpl=l=>/_{2,}|…|\.{3}|（\s*）/.test(l.zh||'');
const tplClean=t=>String(t||'').replace(/_{2,}|（\s*）/g,'…');
function miniScore(R){if(!R)return '';const c=R.total>=80?'good':R.total>=60?'mid':'low';return `<span class="sbadge ${c}">${R.total}</span>`}
function miniFeedback(R){if(!R)return '';const f=createPracticeInstance.feedbackText(R).filter(t=>!/^Ngữ điệu|^Tốc độ|^Trôi chảy/.test(t)).slice(0,4);
  return `${R.content!=null?`<div class="heard">Máy nghe được: <b>${esc(R.heard||'(không rõ)')}</b>${R.missing&&R.missing.length?` · thiếu/sai: <span class="miss">${esc(R.missing.join(' '))}</span>`:' · đúng nội dung'}</div>`:''}<ul class="fb">${f.map(t=>`<li${/^[㐀-鿿] –/.test(t)?' class="sub"':''}>${esc(t)}</li>`).join('')}</ul>`}
/* words for brainstorming: Chinese chunks in the activity text + lesson words used there */
function actWords(b){const txt=[b.body||'',...(b.dialogs||[]).flat().map(l=>l.zh||''),...(b.prompts||[]).map(p=>p.task||'')].join(' ');
  const set=new Map();(String(b.body||'').match(/[㐀-鿿]{1,6}/g)||[]).forEach(w=>{if(!set.has(w))set.set(w,{zh:w})});
  createLessonInstance.allWords(S.lesson).forEach(w=>{const z=String(w.zh).split(/[ /（(]/)[0];if(z&&txt.includes(z)&&!set.has(z))set.set(z,{zh:z,py:w.py,vi:String(w.vi||'').split(/\s+[–—-]\s+/)[0]})});
  let arr=[...set.values()].filter(w=>hanOnly(w.zh).length);
  if(arr.length<6)createLessonInstance.allWords(S.lesson).slice(0,12).forEach(w=>{const z=String(w.zh).split(/[ /（(]/)[0];if(z&&!arr.some(x=>x.zh===z))arr.push({zh:z,py:w.py,vi:String(w.vi||'').split(/\s+[–—-]\s+/)[0]})});
  return arr.slice(0,18)}
function speakLines(b,bi){ // pinyin read-aloud rows
  let inner=`<p class="note">${md(b.body||'')}</p><div class="rp wide">${b.lines.map(l=>`<button class="ri" data-say="${esc(l)}"><div class="pyb">${esc(l)}</div></button>`).join('')}</div>`;
  inner+=`<div class="tools" style="margin-top:12px"><span class="note">Tự đánh giá sau khi luyện nói:</span><button class="btn sm" data-rate="1">Chưa tự tin</button><button class="btn sm" data-rate="2">Khá</button><button class="btn sm" data-rate="3">Tốt</button></div>`;
  const el=createLessonInstance.blk(b,bi,inner);
  el.querySelectorAll('[data-rate]').forEach(x=>x.onclick=()=>{el.querySelectorAll('[data-rate]').forEach(y=>y.classList.toggle('pri',y===x));const p=P(S.book,S.lesson.num);p.sc[bi]=[0,40,70,100][+x.dataset.rate];saveProg();markDone(bi)});
  return el}
createLessonInstance.R.speak=(b,bi)=>{
  if(b.lines&&!b.dialogs&&!b.prompts)return speakLines(b,bi);
  const L=S.lesson;const dls=(b.dialogs||[]).filter(d=>d&&d.length);
  const full=dls.filter(d=>d.length>=2&&d.some(l=>!isTpl(l)));
  const roleD=full.filter(d=>new Set(d.map(l=>l.s).filter(Boolean)).size>=2);
  const arrD=full.filter(d=>d.filter(l=>!isTpl(l)).length>=3&&new Set(d.map(l=>hanOnly(l.zh))).size>=3);
  const T=[];
  if(b.cards&&b.cards.length)T.push(['cards','🖼 Nhìn tranh nói']);
  if(dls.length)T.push(['model','🎧 Nghe mẫu']);
  if(roleD.length)T.push(['role','🎭 Nhập vai']);
  if(arrD.length)T.push(['arr','🧩 Sắp xếp hội thoại']);
  if(b.prompts&&b.prompts.length)T.push(['ans','💬 Trả lời']);
  T.push(['brain','⏱ Động não']);T.push(['chat','🤖 Trò chuyện với Claude']);
  const el=createLessonInstance.blk(b,bi,`<p class="note">${md(b.body||'')}</p>${b.img?`<figure class="actimg"><img src="${esc(b.img)}" alt="Tranh minh họa trong sách" loading="lazy"><figcaption class="note">Tranh trong sách – bấm để phóng to</figcaption></figure>`:''}
    <div class="wtabs act-tabs" role="tablist">${T.map(([k,n],i)=>`<button class="chip ${k==='chat'?'ai-only':''}" data-t="${k}" aria-pressed="${i===0}">${n}</button>`).join('')}</div>
    ${T.map(([k],i)=>`<div class="wpane" data-p="${k}" ${i?'hidden':''}></div>`).join('')}<div class="result actsum" hidden></div>`);
  const im=el.querySelector('.actimg img');if(im)im.onclick=()=>{const ov=overlay(b.title);ov.stage.innerHTML=`<img src="${esc(b.img)}" style="max-width:100%;display:block;margin:0 auto;border-radius:10px">`};
  const best={};const NAME={cards:'Nhìn tranh',role:'Nhập vai',arr:'Sắp xếp',ans:'Trả lời',brain:'Động não',chat:'Trò chuyện'};
  const report=(k,pct)=>{best[k]=Math.max(best[k]||0,Math.round(pct));const s=el.querySelector('.actsum');const vals=Object.values(best);const top=Math.max(...vals);
    s.hidden=false;s.className='result actsum '+(top>=80?'good':top>=50?'mid':'low');s.innerHTML='Kết quả hoạt động: '+Object.entries(best).map(([k,v])=>`${NAME[k]} <b>${v}%</b>`).join(' · ');
    const p=P(S.book,S.lesson.num);p.sc[bi]=Math.max(p.sc[bi]||0,top);saveProg();markDone(bi)};
  const built={};const build=k=>{if(built[k])return;built[k]=1;const pane=el.querySelector(`.wpane[data-p="${k}"]`);
    ({cards:paneCards,model:paneModel,role:paneRole,arr:paneArrange,ans:paneAnswer,brain:paneBrain,chat:paneChat})[k](pane,{b,bi,L,dls,roleD,arrD,report:pct=>report(k,pct)})};
  const tabs=[...el.querySelectorAll('.act-tabs .chip')],panes=[...el.querySelectorAll('.wpane')];
  tabs.forEach(t=>t.onclick=()=>{tabs.forEach(x=>x.setAttribute('aria-pressed',x===t));panes.forEach(p=>p.hidden=p.dataset.p!==t.dataset.t);build(t.dataset.t);stopAll()});
  build(T[0][0]);return el;
};
let ACT_TOK=0;function stopAll(){ACT_TOK++;try{stopTA();createAudioInstance.A.pause();speechSynthesis.cancel()}catch(e){}}
/* 🎧 model dialogs, read line by line */
function paneModel(pane,{dls}){
  pane.innerHTML=`<p class="note">Nghe mẫu từng câu (bấm 🔊) hoặc cả đoạn. Dòng có dấu “…” là <b>khung câu</b>: hãy tự thay bằng thông tin của bạn rồi nói to.</p>`+dls.map((d,di)=>`<div class="actd"><div class="tools"><button class="btn sm pri" data-pl="${di}">${IC.play}Nghe cả đoạn ${dls.length>1?di+1:''}</button></div><div class="dl">${d.map((l,i)=>`<div class="ln ${isTpl(l)?'tpl':''}" data-i="${i}" style="cursor:default"><span class="sp">${esc(l.s||'')}</span><div><div class="py xp">${esc(l.py||'')}</div><div class="zh">${esc(tplClean(l.zh))}</div>${l.vi?`<div class="vi xv">${esc(l.vi)}</div>`:''}${isTpl(l)?'<div class="note">↳ khung câu – tự điền rồi nói</div>':''}</div>${createLessonInstance.ttsBtn(l.zh.replace(/_+|（\s*）/g,''))}</div>`).join('')}</div></div>`).join('');
  pane.querySelectorAll('[data-pl]').forEach(btn=>btn.onclick=async()=>{const my=++ACT_TOK;const d=dls[+btn.dataset.pl];const rows=[...btn.closest('.actd').querySelectorAll('.ln')];
    for(let i=0;i<d.length;i++){if(my!==ACT_TOK)break;rows.forEach(r=>r.classList.remove('hl'));rows[i].classList.add('hl');await say(d[i].zh.replace(/_+|（\s*）/g,''));await sleep(350)}
    rows.forEach(r=>r.classList.remove('hl'))});
}
/* 🎭 role-play: partner lines are read aloud, your lines are hidden; speak, get scored, then see the line */
function paneRole(pane,{roleD,report}){
  pane.innerHTML=`<p class="note">Chọn đoạn hội thoại và vai. Máy đọc lời nhân vật kia; đến lượt bạn, câu của bạn bị <b>che đi</b> – hãy nhớ và nói ra. ${createPracticeInstance.MIC.ok?'Micro tự bật, nói xong máy chấm điểm và hiện câu đúng.':'Thiết bị không thu âm được: nói to rồi bấm “Tôi đã nói”, sau đó tự chấm.'}</p>
  <div class="tools"><select class="sel" data-k="d">${roleD.map((d,i)=>`<option value="${i}">Đoạn ${i+1}: ${esc(hanOnly(d[0].zh).slice(0,8))}…</option>`).join('')}</select><select class="sel" data-k="r"></select><select class="sel" data-k="h" aria-label="Mức gợi ý"><option value="0">Gợi ý: chỉ nghĩa / số chữ</option><option value="1" selected>Gợi ý: pinyin</option><option value="2">Gợi ý: chữ Hán mờ</option></select></div>
  <div class="tools"><button class="btn pri" data-k="go">${IC.play}Bắt đầu nhập vai</button><button class="btn sm" data-k="stop">Dừng</button></div>
  <div class="coach" hidden></div><div class="dl rpl"></div><div class="result" hidden></div>`;
  const sd=pane.querySelector('[data-k=d]'),sr=pane.querySelector('[data-k=r]'),sh=pane.querySelector('[data-k=h]'),host=pane.querySelector('.rpl'),coach=pane.querySelector('.coach'),res=pane.querySelector('.result');
  let rows=[],scores=[];
  const cue=(l,lv)=>{const n=hanOnly(l.zh).length;if(isTpl(l))return `<span class="note">Khung câu (tự điền):</span> <span class="han">${esc(tplClean(l.zh))}</span>`;
    if(lv>=2)return `<span class="zh ghost">${esc(l.zh)}</span>`;if(lv>=1)return `<span class="py">${esc(l.py||'')}</span>`;return `<span class="note">${l.vi?esc(l.vi)+' · ':''}${n} chữ</span>`};
  function render(){stopAll();res.hidden=true;coach.hidden=true;scores=[];const d=roleD[+sd.value];const sp=[...new Set(d.map(l=>l.s).filter(Boolean))];
    if(sr.dataset.for!==sd.value){sr.innerHTML=sp.map((s,i)=>`<option value="${esc(s)}" ${i===1?'selected':''}>Tôi là ${esc(s)}</option>`).join('');sr.dataset.for=sd.value}
    const role=sr.value,lv=+sh.value;host.innerHTML='';rows=[];
    d.forEach((l,i)=>{const mine=l.s===role;const row=h(`<div class="ln rrow ${mine?'mine':''}" style="cursor:default"><span class="sp">${esc(l.s||'')}</span><div class="rbody">${mine?`<div class="cue">${cue(l,lv)}</div><div class="full" hidden><div class="py xp">${esc(l.py||'')}</div><div class="zh">${esc(tplClean(l.zh))}</div></div><div class="rres"></div>`:`<div class="py xp">${esc(l.py||'')}</div><div class="zh">${esc(l.zh)}</div>${l.vi?`<div class="vi xv">${esc(l.vi)}</div>`:''}`}</div>${mine?`<button class="mini" data-peek aria-label="Xem câu">👁</button>`:createLessonInstance.ttsBtn(l.zh)}</div>`);
      if(mine)row.querySelector('[data-peek]').onclick=()=>{row.querySelector('.full').hidden=false;row.querySelector('.cue').hidden=true;row.dataset.peeked=1};
      rows.push({row,l,mine});host.appendChild(row)})}
  const reveal=r=>{r.row.querySelector('.full').hidden=false;r.row.querySelector('.cue').hidden=true};
  async function myTurn(r,my){const out=r.row.querySelector('.rres');
    if(createPracticeInstance.MIC.ok&&!createPracticeInstance.MIC.err){coach.innerHTML=`<span class="ring"></span>Đến lượt bạn – hãy nói câu của mình… <button class="btn sm" data-k="skip">Bỏ qua</button>`;
      const ctl={};coach.querySelector('[data-k=skip]').onclick=()=>ctl.stop&&ctl.stop();
      const rg=createPracticeInstance.startRecog();let got;try{got=await createPracticeInstance.recordLive({maxSec:12,signal:ctl})}catch(e){rg&&rg.stop();createPracticeInstance.MIC.err=createPracticeInstance.micErrText(e);coach.innerHTML=esc(createPracticeInstance.MIC.err);await sleep(1500);return myTurn(r,my)}
      const alts=rg?await rg.result():null;if(my!==ACT_TOK)return;
      reveal(r);if(!got.spoke){out.innerHTML='<span class="note">Bạn chưa nói câu này.</span>';scores.push(0);return}
      const buf=createPracticeInstance.trimSilence(got.buf);const pb=h(`<button class="mini" aria-label="Nghe lại giọng bạn">${IC.play}</button>`);pb.onclick=()=>createPracticeInstance.playBuf(buf);
      if(isTpl(r.l)){out.innerHTML='<span class="note">Câu tự do – nghe lại để tự kiểm tra.</span>';out.prepend(pb);scores.push(100);return}
      coach.innerHTML='<span class="ring"></span>Đang chấm…';let R=await assessRef(r.l.zh,r.l.py,buf);
      if(R&&!R.empty)createPracticeInstance.applyContent(R,r.l.zh,alts);else if(alts){const c=createPracticeInstance.contentScore(r.l.zh,alts);if(c)R={total:c.score,content:c.score,heard:c.heard,missing:c.missing,syl:[],toneScore:null,sim:0,tempo:0,fluency:0}}
      if(R&&!R.empty){scores.push(R.total);out.innerHTML=miniScore(R)+miniFeedback(R);out.prepend(pb)}else{out.innerHTML='<span class="note">Đã ghi âm (không chấm được câu này) – nghe lại để tự so sánh.</span>';out.prepend(pb);scores.push(70)}
      if(r.row.dataset.peeked)out.insertAdjacentHTML('beforeend','<div class="note">(Bạn đã xem gợi ý trước khi nói)</div>');
    }else{coach.innerHTML=`Đến lượt bạn – nói to câu của mình rồi bấm: <button class="btn sm pri" data-k="done">Tôi đã nói</button>`;
      await new Promise(ok=>coach.querySelector('[data-k=done]').onclick=ok);if(my!==ACT_TOK)return;reveal(r);await say(r.l.zh.replace(/_+|（\s*）/g,''));
      out.innerHTML='<span class="note">Bạn nói đúng chưa?</span> <button class="btn sm" data-s="1">✓ Đúng</button><button class="btn sm" data-s="0">✗ Chưa đúng</button>';
      const v=await new Promise(ok=>out.querySelectorAll('[data-s]').forEach(x=>x.onclick=()=>ok(+x.dataset.s)));out.innerHTML=v?'<span class="sbadge good">✓</span>':'<span class="sbadge low">✗</span>';scores.push(v?100:0)}}
  pane.querySelector('[data-k=go]').onclick=async()=>{render();const my=++ACT_TOK;createPracticeInstance.MIC.err='';coach.hidden=false;
    for(const r of rows){if(my!==ACT_TOK)return;rows.forEach(x=>x.row.classList.remove('hl'));r.row.classList.add('hl');r.row.scrollIntoView({block:'center',behavior:'smooth'});
      if(!r.mine){coach.innerHTML=`<span class="ring"></span>Nghe ${esc(r.l.s||'')} nói…`;await say(r.l.zh);await sleep(250);continue}
      await myTurn(r,my);await sleep(300)}
    if(my!==ACT_TOK)return;rows.forEach(x=>x.row.classList.remove('hl'));const avg=scores.length?scores.reduce((a,c)=>a+c,0)/scores.length:0;
    coach.innerHTML='Hoàn thành! Đổi vai hoặc giảm mức gợi ý để luyện khó hơn.';res.hidden=false;res.className='result '+(avg>=80?'good':avg>=50?'mid':'low');res.textContent=`Điểm nhập vai: ${Math.round(avg)}/100 (${scores.length} câu của bạn)`;report(avg)};
  pane.querySelector('[data-k=stop]').onclick=()=>{stopAll();createPracticeInstance.MIC.busy&&0;coach.hidden=true;rows.forEach(x=>x.row.classList.remove('hl'))};
  sd.onchange=render;sr.onchange=render;sh.onchange=render;render();
}
/* 🧩 put the lines of a dialog back in order */
function paneArrange(pane,{arrD,report}){
  pane.innerHTML=`<p class="note">Các câu của hội thoại bị xáo trộn. Bấm lần lượt các câu theo đúng thứ tự (bấm lại để bỏ ra). Sau đó chấm điểm và nghe lại cả đoạn.</p><div class="tools">${arrD.length>1?`<select class="sel" data-k="d">${arrD.map((d,i)=>`<option value="${i}">Đoạn ${i+1}</option>`).join('')}</select>`:''}<button class="btn sm" data-k="new">Xáo lại</button></div><ol class="arr-ans"></ol><div class="arr-pool"></div><div class="tools"><button class="btn sm pri" data-k="check">Chấm điểm</button><button class="btn sm" data-k="play" hidden>${IC.play}Nghe đúng thứ tự</button></div><div class="result" hidden></div>`;
  const sd=pane.querySelector('[data-k=d]'),ans=pane.querySelector('.arr-ans'),pool=pane.querySelector('.arr-pool'),res=pane.querySelector('.result'),pb=pane.querySelector('[data-k=play]');let d,locked=false;
  function deal(){stopAll();d=arrD[sd?+sd.value:0].filter(l=>!isTpl(l));locked=false;res.hidden=true;pb.hidden=true;ans.innerHTML='';pool.innerHTML='';
    let order=shuffle(d.map((l,i)=>i));if(order.every((v,i)=>v===i))order=order.reverse();
    order.forEach(i=>{const l=d[i];const c=h(`<button class="acard" data-i="${i}"><span class="han">${esc(l.zh)}</span><span class="py xp">${esc(l.py||'')}</span></button>`);pool.appendChild(c)})}
  pane.addEventListener('click',e=>{const c=e.target.closest('.acard');if(!c||locked)return;if(c.parentElement===pool){const li=document.createElement('li');li.appendChild(c);ans.appendChild(li)}else{const li=c.parentElement;pool.appendChild(c);li.remove()}});
  pane.querySelector('[data-k=check]').onclick=()=>{const got=[...ans.querySelectorAll('.acard')].map(c=>+c.dataset.i);if(got.length<d.length){res.hidden=false;res.className='result mid';res.textContent=`Hãy xếp đủ ${d.length} câu (còn ${d.length-got.length}).`;return}
    locked=true;let ok=0;[...ans.children].forEach((li,k)=>{const good=hanOnly(d[got[k]].zh)===hanOnly(d[k].zh);if(good)ok++;li.classList.toggle('right',good);li.classList.toggle('wrong',!good);if(!good)li.insertAdjacentHTML('beforeend',`<div class="fixline note">→ <span class="han">${esc(d[k].zh)}</span></div>`);li.querySelector('.acard').insertAdjacentHTML('afterbegin',`<b class="aspk">${esc(d[got[k]].s||'')}</b>`)});
    const pct=ok/d.length*100;res.hidden=false;res.className='result '+(pct>=80?'good':pct>=50?'mid':'low');res.textContent=`Đúng vị trí ${ok}/${d.length} câu. ${pct===100?'Tuyệt vời!':'Hãy nghe lại hội thoại theo đúng thứ tự.'}`;pb.hidden=false;report(pct)};
  pb.onclick=async()=>{const my=++ACT_TOK;for(const l of d){if(my!==ACT_TOK)break;await say(l.zh);await sleep(300)}};
  pane.querySelector('[data-k=new]').onclick=deal;if(sd)sd.onchange=deal;deal();
}
/* 💬 answer the prompts by voice or keyboard; Claude (or the sample) checks */
function paneAnswer(pane,{b,L,report}){
  const P2=b.prompts;const res={};
  pane.innerHTML=`<p class="note">Trả lời từng câu hỏi bằng tiếng Trung: gõ chữ Hán / pinyin bộ gõ, hoặc bấm <b>Nói</b> để máy chuyển giọng thành chữ. Sau đó bấm Kiểm tra.</p><div class="qs">${P2.map((p,i)=>`<div class="q ansq" data-i="${i}"><span class="qn">${i+1}</span><div style="flex:1;min-width:0"><div>${md(p.task)} ${pureZh(String(p.task).split(/[（(]/)[0])?createLessonInstance.ttsBtn(String(p.task).split(/[（(]/)[0]):''}</div><div class="brow"><textarea class="winp" rows="1" placeholder="Câu trả lời của bạn…"></textarea></div><div class="tools"><button class="btn sm pri" data-chk>Kiểm tra</button></div><div class="afb"></div>${p.sample?`<details class="smp"><summary class="note">Câu trả lời mẫu</summary>${[].concat(p.sample).map(s=>`<div class="exi"><div class="zh">${esc(s.zh)} ${createLessonInstance.ttsBtn(s.zh)}</div><div class="py xp">${esc(s.py||'')}</div><div class="vi xv">${esc(s.vi||'')}</div></div>`).join('')}</details>`:''}</div></div>`).join('')}</div>`;
  pane.querySelectorAll('.ansq').forEach(q=>{const i=+q.dataset.i,p=P2[i],ta=q.querySelector('textarea'),fb=q.querySelector('.afb');
    const db=dictateBtn(t=>{ta.value=t},m=>{fb.innerHTML=`<p class="note">${esc(m)}</p>`});q.querySelector('.brow').appendChild(db);
    q.querySelector('[data-chk]').onclick=async ev=>{const v=ta.value.trim();if(hanOnly(v).length<2){fb.innerHTML='<p class="note" style="color:var(--bad)">Hãy viết câu trả lời bằng chữ Hán (ít nhất 2 chữ).</p>';return}
      const smp=[].concat(p.sample||[]);const sd=q.querySelector('.smp');
      if(createPracticeInstance.SAMPLE){ev.target.disabled=true;fb.innerHTML='<div class="coach"><span class="ring"></span>Claude đang chấm…</div>';
        try{const r=await createPracticeInstance.SAMPLE.json(`Bạn là giáo viên tiếng Trung chấm câu trả lời nói/viết của học viên người Việt trình độ sơ cấp (Bài ${L.num}: ${L.zh}). Hoạt động: ${b.title}. ${b.body||''}\nYêu cầu: ${p.task}\nCâu mẫu tham khảo: ${smp.map(s=>s.zh).join(' / ')||'(không có)'}\nCâu trả lời của học viên: ${v}\nCâu trả lời có thể khác mẫu nhưng phải đúng yêu cầu, đúng ngữ pháp, tự nhiên. Chú ý câu có thể do nhận dạng giọng nói nên có thể sai chữ đồng âm – nếu chỉ sai chữ đồng âm thì coi như đúng và nhắc nhẹ.\nTrả về CHỈ JSON: {"diem":0-10,"dung":true/false,"cau_sua":"câu đúng/tự nhiên hơn bằng chữ Hán","pinyin":"pinyin của cau_sua","nhan_xet":"nhận xét ngắn bằng tiếng Việt: khen điểm tốt, chỉ lỗi cụ thể"}`,{modelTier:'quick'});
          const sc=Math.max(0,Math.min(10,+r.diem||0));res[i]=sc*10;fb.innerHTML=`<div class="aifb ${sc>=8?'good':sc>=5?'mid':'low'}"><b>${sc}/10</b> ${esc(r.nhan_xet||'')}${r.cau_sua?`<div class="zh" style="margin-top:4px">${esc(r.cau_sua)} ${createLessonInstance.ttsBtn(r.cau_sua)}</div><div class="py xp">${esc(r.pinyin||'')}</div>`:''}</div>`}
        catch(e){fb.innerHTML=`<p class="note">${esc((e&&e.text)||createPracticeInstance.aiErr(e))}</p>`;localCheck()}finally{ev.target.disabled=false}}
      else localCheck();
      if(sd)sd.open=true;const vals=Object.values(res);if(vals.length)report(vals.reduce((a,c)=>a+c,0)/P2.length);
      function localCheck(){const H=createPracticeInstance.zhNorm(v);let bestS=0,bestZ='';smp.forEach(s=>{const T=createPracticeInstance.zhNorm(s.zh);const l=createPracticeInstance.lcsLen([...T],[...H]);const r=2*l/(T.length+H.length);if(r>bestS){bestS=r;bestZ=s.zh}});
        const key=[...new Set(hanOnly(String(p.task)).split(''))].filter(c=>smp.every(s=>s.zh.includes(c)));const used=key.filter(c=>H.includes(c));
        const sc=smp.length?Math.round(Math.min(100,40+bestS*60)):70;res[i]=sc;
        fb.innerHTML=`<div class="aifb ${sc>=80?'good':sc>=60?'mid':'low'}">Câu của bạn giống câu mẫu ${Math.round(bestS*100)}%.${key.length?` Từ khóa của câu hỏi: ${key.map(c=>used.includes(c)?`<b class="ok">${esc(c)}</b>`:`<b class="miss">${esc(c)}</b>`).join(' ')}.`:''} So sánh với câu mẫu bên dưới – câu khác mẫu vẫn có thể đúng.<span class="ai-only"> Bật Claude để được chấm chi tiết.</span></div>`}}});
}
/* ⏱ brainstorm: as many sentences as possible in 2 minutes, using the word bank */
function paneBrain(pane,{b,L,report}){
  const words=actWords(b);const SEC=120;let list=[],timer=0,left=SEC,running=false;
  pane.innerHTML=`<p class="note"><b>Động não:</b> trong <b>2 phút</b>, nói hoặc viết <b>càng nhiều câu càng tốt</b> về chủ đề hoạt động. Dùng các từ gợi ý – từ nào đã dùng sẽ sáng lên. Mục tiêu: 6 câu đúng, dùng ≥ 6 từ.</p>
  <div class="bank">${words.map(w=>`<span class="bw" data-w="${esc(w.zh)}" title="${esc((w.py||'')+' '+(w.vi||''))}">${esc(w.zh)}</span>`).join('')}</div>
  <div class="tools"><button class="btn pri" data-k="go">⏱ Bắt đầu 2:00</button><span class="bclock" aria-live="polite"></span></div>
  <div class="brow"><input class="winp" placeholder="Gõ một câu rồi bấm Enter…" enterkeyhint="send"><button class="btn sm" data-k="add">Thêm</button></div><div class="bnote note"></div>
  <ol class="blist"></ol><div class="tools"><button class="btn sm pri ai-only" data-k="ai" hidden>Claude chấm các câu</button><button class="btn sm" data-k="reset">Làm lại</button></div><div class="aibox" hidden></div><div class="result" hidden></div>`;
  const inp=pane.querySelector('input'),ol=pane.querySelector('.blist'),clock=pane.querySelector('.bclock'),res=pane.querySelector('.result'),aiB=pane.querySelector('[data-k=ai]'),box=pane.querySelector('.aibox'),bn=pane.querySelector('.bnote');
  const db=dictateBtn(t=>{inp.value=t},m=>{bn.textContent=m});pane.querySelector('.brow').insertBefore(db,pane.querySelector('[data-k=add]'));
  db.addEventListener('click',()=>{const watch=setInterval(()=>{if(!db._r){clearInterval(watch);if(hanOnly(inp.value).length>=2)add()}},300)});
  const fmtc=s=>`${s/60|0}:${String(s%60).padStart(2,'0')}`;
  function paint(){ol.innerHTML=list.map((x,i)=>`<li class="${x.ok===true?'right':x.ok===false?'wrong':''}"><span class="han">${esc(x.zh)}</span> ${sayBtn(x.zh)}${x.fix?`<div class="note">→ <span class="han">${esc(x.fix)}</span> ${esc(x.why||'')}</div>`:''}</li>`).join('');
    const all=list.map(x=>x.zh).join('');pane.querySelectorAll('.bw').forEach(w=>w.classList.toggle('on',all.includes(w.dataset.w)));
    aiB.hidden=!list.length||!createPracticeInstance.SAMPLE}
  function add(){const v=inp.value.trim();inp.value='';if(!v)return;if(hanOnly(v).length<3){bn.textContent='Câu cần ít nhất 3 chữ Hán.';return}
    if(list.some(x=>hanOnly(x.zh)===hanOnly(v))){bn.textContent='Câu này đã có rồi – thử một câu khác!';return}bn.textContent='';list.push({zh:v});paint();if(!running&&!timer)bn.textContent='Mẹo: bấm “Bắt đầu 2:00” để tính giờ và tính điểm.'}
  inp.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();add()}});pane.querySelector('[data-k=add]').onclick=add;
  function finish(){running=false;clearInterval(timer);timer=0;clock.textContent='Hết giờ!';inp.disabled=false;
    const n=list.length,used=pane.querySelectorAll('.bw.on').length;const pct=Math.min(100,Math.round(Math.min(n,6)/6*75+Math.min(used,6)/6*25));
    res.hidden=false;res.className='result '+(pct>=80?'good':pct>=50?'mid':'low');res.textContent=`Bạn đặt được ${n} câu, dùng ${used}/${words.length} từ gợi ý. Điểm: ${pct}%.${createPracticeInstance.SAMPLE?' Bấm “Claude chấm các câu” để kiểm tra đúng sai.':''}`;report(pct)}
  pane.querySelector('[data-k=go]').onclick=()=>{if(running)return;running=true;left=SEC;res.hidden=true;clock.textContent=fmtc(left);inp.focus();
    timer=setInterval(()=>{left--;clock.textContent=fmtc(left);clock.classList.toggle('urgent',left<=15);if(left<=0)finish()},1000)};
  pane.querySelector('[data-k=reset]').onclick=()=>{clearInterval(timer);timer=0;running=false;list=[];box.hidden=true;res.hidden=true;clock.textContent='';paint()};
  aiB.onclick=async()=>{if(!createPracticeInstance.SAMPLE||!list.length)return;aiB.disabled=true;box.hidden=false;box.innerHTML='<div class="coach"><span class="ring"></span>Claude đang chấm…</div>';
    try{const r=await createPracticeInstance.SAMPLE.json(`Học viên người Việt trình độ sơ cấp tiếng Trung (Bài ${L.num}: ${L.zh}) làm bài động não cho hoạt động “${b.title}”: ${b.body||''}\nHọ đặt các câu sau (có thể nhập bằng nhận dạng giọng nói, chú ý chữ đồng âm):\n${list.map((x,i)=>`${i+1}. ${x.zh}`).join('\n')}\nVới mỗi câu, đánh giá đúng ngữ pháp và tự nhiên không. Trả về CHỈ JSON: {"cau":[{"dung":true/false,"sua":"câu đã sửa (nếu sai, chữ Hán)","ly_do":"giải thích ngắn tiếng Việt"}],"nhan_xet":"nhận xét chung 1-2 câu, gợi ý mẫu câu nên dùng thêm"}`,{modelTier:'default'});
      (r.cau||[]).forEach((c,i)=>{if(list[i]){list[i].ok=!!c.dung;if(!c.dung){list[i].fix=c.sua;list[i].why=c.ly_do}}});paint();
      const ok=list.filter(x=>x.ok).length;box.innerHTML=`<div class="aifb ${ok>=6?'good':ok>=3?'mid':'low'}"><b>${ok}/${list.length} câu đúng.</b> ${esc(r.nhan_xet||'')}</div>`;report(Math.min(100,ok/6*100))}
    catch(e){box.innerHTML=`<p class="note">${esc((e&&e.text)||createPracticeInstance.aiErr(e))}</p>`}finally{aiB.disabled=false}};
  paint();
}
/* 🤖 chat partner (Claude) – stays in the activity's situation, corrects gently */
function paneChat(pane,{b,L,dls,report}){
  pane.innerHTML=`<p class="note">Claude đóng vai người bạn Trung Quốc, trò chuyện đúng chủ đề hoạt động bằng câu ngắn, dễ hiểu; câu bạn sai sẽ được sửa nhẹ nhàng. Bạn có thể gõ hoặc bấm <b>Nói</b>. Bấm vào câu gợi ý để dùng.</p>
  <div class="chat"><div class="msgs" aria-live="polite"></div><div class="brow"><input class="winp" placeholder="Viết bằng tiếng Trung…" enterkeyhint="send"><button class="btn sm pri" data-k="send">Gửi</button></div><div class="tools"><button class="btn sm" data-k="start">Bắt đầu cuộc trò chuyện</button><label class="note" style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-k="auto" checked>Tự đọc câu của Claude</label></div></div>`;
  const msgs=pane.querySelector('.msgs'),inp=pane.querySelector('input'),auto=pane.querySelector('[data-k=auto]');let turns=[],busy=false,good=0,total=0;
  const db=dictateBtn(t=>{inp.value=t},m=>{note(m)});pane.querySelector('.brow').insertBefore(db,pane.querySelector('[data-k=send]'));
  const note=m=>msgs.insertAdjacentHTML('beforeend',`<p class="note">${esc(m)}</p>`);
  const ctx=`Hoạt động trong giáo trình (Bài ${L.num}: ${L.zh} – ${L.vi||''}): ${b.title}. ${b.body||''}\nHội thoại mẫu: ${dls.flat().slice(0,16).map(l=>(l.s?l.s+'：':'')+l.zh).join(' ')}\n${(b.prompts||[]).map(p=>'Câu hỏi: '+p.task).join('\n')}`;
  const SYS=`Bạn là người bạn Trung Quốc thân thiện đang trò chuyện bằng tiếng phổ thông với một học viên người Việt trình độ sơ cấp. Hãy đóng vai theo tình huống của hoạt động dưới đây, mỗi lượt chỉ 1–2 câu ngắn, dùng từ vựng sơ cấp (HSK 1–3), luôn kết thúc bằng một câu hỏi để học viên nói tiếp. Nếu câu của học viên có lỗi (ngữ pháp, từ, chữ đồng âm do nhận dạng giọng nói), ghi câu đúng vào "sua" kèm giải thích rất ngắn bằng tiếng Việt; nếu đúng để "sua" rỗng và đặt "dung": true.\n${ctx}\nMỗi lượt trả về CHỈ JSON: {"zh":"câu của bạn (chữ Hán)","py":"pinyin có dấu","vi":"nghĩa tiếng Việt","dung":true/false/null (null ở lượt mở đầu),"sua":"","goi_y":"một câu mẫu (chữ Hán) học viên có thể trả lời"}`;
  function bubble(who,o){const d=h(who==='me'?`<div class="msg me"><div class="zh">${esc(o)}</div></div>`:`<div class="msg bot">${o.sua?`<div class="corr">✎ ${esc(o.sua)}</div>`:o.dung===true?'<div class="corr ok">✓ Câu của bạn đúng!</div>':''}<div class="zh">${esc(o.zh||'')} ${createLessonInstance.ttsBtn(o.zh||'')}</div><div class="py xp">${esc(o.py||'')}</div><div class="vi xv">${esc(o.vi||'')}</div>${o.goi_y?`<button class="sug" type="button">💡 ${esc(o.goi_y)}</button>`:''}</div>`);
    const s=d.querySelector('.sug');if(s)s.onclick=()=>{inp.value=o.goi_y;inp.focus()};msgs.appendChild(d);d.scrollIntoView({block:'nearest',behavior:'smooth'});return d}
  async function ask(){if(!createPracticeInstance.SAMPLE){note('Cần cho phép Claude để dùng tính năng này.');return}busy=true;const wait=h('<div class="coach"><span class="ring"></span>Claude đang trả lời…</div>');msgs.appendChild(wait);
    try{const r=await createPracticeInstance.SAMPLE.json(turns,{modelTier:'quick',cache:false});wait.remove();turns.push({role:'assistant',content:JSON.stringify(r)});bubble('bot',r);
      if(r.dung===true||r.dung===false){total++;if(r.dung)good++;report(Math.min(100,good*15+total*5))}
      if(auto.checked&&r.zh)say(r.zh)}
    catch(e){wait.remove();note((e&&e.text)||createPracticeInstance.aiErr(e))}finally{busy=false}}
  pane.querySelector('[data-k=start]').onclick=()=>{if(busy)return;msgs.innerHTML='';turns=[{role:'user',content:SYS+'\n\nHãy mở đầu cuộc trò chuyện.'}];good=total=0;ask()};
  const send=()=>{const v=inp.value.trim();if(!v||busy)return;if(!turns.length){turns=[{role:'user',content:SYS+'\n\nHọc viên mở đầu bằng câu: '+v}];bubble('me',v);inp.value='';ask();return}
    if(turns.length>40){note('Cuộc trò chuyện đã dài – bấm “Bắt đầu cuộc trò chuyện” để bắt đầu lại.');return}
    bubble('me',v);inp.value='';turns.push({role:'user',content:'Học viên nói: '+v});ask()};
  pane.querySelector('[data-k=send]').onclick=send;inp.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();send()}});
}
/* 🖼 picture cards: look at the picture, say the question/answer, compare with the model */
function paneCards(pane,{b,report}){
  const C=b.cards;let i=0;const done={};
  pane.innerHTML=`<p class="note">Nhìn tranh, dựa vào gợi ý hãy <b>nói</b> (hoặc viết) câu hỏi – trả lời theo mẫu. Sau đó mở đáp án mẫu để so sánh và tự chấm.</p><div class="pcard"></div><div class="tools pnav"><button class="btn sm" data-k="prev">← Trước</button><span class="note pcount"></span><button class="btn sm" data-k="next">Tiếp →</button></div><div class="result" hidden></div>`;
  const host=pane.querySelector('.pcard'),cnt=pane.querySelector('.pcount'),res=pane.querySelector('.result');
  function show(){stopAll();const c=C[i];cnt.textContent=`Tranh ${i+1}/${C.length}`;
    host.innerHTML=`${c.img?`<img class="pimg" src="${esc(c.img)}" alt="Tranh ${i+1}" loading="lazy">`:''}<div class="pcue">${c.cue?`<b class="han">${esc(c.cue)}</b>`:''}${c.cuevi?` <span class="note">(${esc(c.cuevi)})</span>`:''}</div>
      ${c.lines.length>1&&c.lines[0].s?`<div class="tools" style="justify-content:center"><button class="btn sm pri" data-k="q">${IC.play}Nghe câu hỏi</button><span class="note">rồi tự trả lời</span></div>`:''}<div class="pact"></div><div class="brow"><input class="winp" placeholder="Hoặc gõ câu của bạn…"></div><div class="tools"><button class="btn sm" data-k="show">Xem đáp án mẫu</button><button class="btn sm ai-only img-only2" data-k="ai">Claude nhìn tranh chấm</button></div><div class="pfb"></div>
      <div class="pmodel" hidden>${c.lines.map(l=>`<div class="ln" style="cursor:default"><span class="sp">${esc(l.s||'')}</span><div><div class="py xp">${esc(l.py||'')}</div><div class="zh">${esc(l.zh)}</div><div class="vi xv">${esc(l.vi||'')}</div></div>${createLessonInstance.ttsBtn(l.zh)}</div>`).join('')}<div class="tools"><span class="note">Bạn nói đúng chưa?</span><button class="btn sm" data-s="1">✓ Đúng</button><button class="btn sm" data-s="0">✗ Chưa</button></div></div>`;
    const inp=host.querySelector('input'),fb=host.querySelector('.pfb');let lastAlts=null;
    const qb=host.querySelector('[data-k=q]');if(qb)qb.onclick=()=>say(c.lines[0].zh);
    host.querySelector('.pmodel').insertAdjacentHTML('afterbegin',`<div class="tools"><button class="btn sm" data-k="all">${IC.play}Nghe cả đoạn mẫu</button></div>`);
    host.querySelector('[data-k=all]').onclick=async()=>{const my=++ACT_TOK;for(const l of c.lines){if(my!==ACT_TOK)break;await say(l.zh);await sleep(300)}};
    const rec=createPracticeInstance.recorderUI(async(buf,alts)=>{lastAlts=alts;const tgt=c.lines.map(l=>l.zh).join('');const pb=h(`<button class="btn sm">${IC.play}Nghe lại giọng bạn</button>`);pb.onclick=()=>createPracticeInstance.playBuf(buf);fb.innerHTML='';fb.appendChild(pb);
      if(alts){const cs=createPracticeInstance.contentScore(tgt,alts);if(cs){fb.insertAdjacentHTML('beforeend',`<div class="heard">Máy nghe được: <b>${esc(cs.heard)}</b> – giống câu mẫu ${cs.score}%</div>`);if(!inp.value)inp.value=cs.heard}}},{label:'Bấm để nói'});
    host.querySelector('.pact').appendChild(rec);
    host.querySelector('[data-k=show]').onclick=()=>{host.querySelector('.pmodel').hidden=false;const v=inp.value.trim();if(v){const cs=createPracticeInstance.contentScore(c.lines.map(l=>l.zh).join(''),[[v]]);if(cs)fb.insertAdjacentHTML('beforeend',`<div class="note">Câu bạn viết giống mẫu ${cs.score}% (câu khác mẫu vẫn có thể đúng).</div>`)}};
    host.querySelectorAll('[data-s]').forEach(x=>x.onclick=()=>{done[i]=+x.dataset.s;const v=Object.values(done);report(v.reduce((a,c2)=>a+c2,0)/v.length*100);if(i<C.length-1){i++;show()}else{res.hidden=false;const ok=v.filter(Boolean).length;res.className='result '+(ok/C.length>=0.8?'good':'mid');res.textContent=`Bạn làm đúng ${ok}/${C.length} tranh.`}});
    const ai=host.querySelector('[data-k=ai]');if(!createPracticeInstance.SAMPLE_IMG||!c.img)ai.hidden=true;
    ai.onclick=async()=>{const v=inp.value.trim();if(hanOnly(v).length<2){fb.insertAdjacentHTML('beforeend','<p class="note">Hãy nói hoặc gõ câu của bạn trước.</p>');return}ai.disabled=true;const w=h('<div class="coach"><span class="ring"></span>Claude đang xem tranh…</div>');fb.appendChild(w);
      try{const blob=await (await fetch(c.img)).blob();const r=await createPracticeInstance.SAMPLE.json(`Ảnh đính kèm là tranh trong bài tập tiếng Trung sơ cấp “${b.title}”. Gợi ý: ${c.cue||''}. Câu mẫu: ${c.lines.map(l=>l.zh).join(' ')}. Học viên người Việt nói/viết: “${v}”. Câu có đúng với tranh, đúng ngữ pháp, tự nhiên không? Trả về CHỈ JSON {"diem":0-10,"nhan_xet":"tiếng Việt, ngắn","cau_sua":"câu đúng (chữ Hán)"}`,{modelTier:'default',images:[blob]});
        w.remove();fb.insertAdjacentHTML('beforeend',`<div class="aifb ${r.diem>=8?'good':r.diem>=5?'mid':'low'}"><b>${+r.diem||0}/10</b> ${esc(r.nhan_xet||'')}${r.cau_sua?`<div class="zh">${esc(r.cau_sua)} ${createLessonInstance.ttsBtn(r.cau_sua)}</div>`:''}</div>`)}
      catch(e){w.remove();fb.insertAdjacentHTML('beforeend',`<p class="note">${esc((e&&e.text)||createPracticeInstance.aiErr(e))}</p>`)}finally{ai.disabled=false}};
  }
  pane.querySelector('[data-k=prev]').onclick=()=>{if(i>0){i--;show()}};pane.querySelector('[data-k=next]').onclick=()=>{if(i<C.length-1){i++;show()}};show();
}

/* characters */
createLessonInstance.R.chars=(b,bi)=>{
  const el=createLessonInstance.blk(b,bi,`<p class="note">Chọn một chữ để xem thứ tự nét, sau đó bấm “Tập viết” và viết lên ô bằng ngón tay hoặc chuột.</p><div class="chs">${b.chars.map((c,i)=>`<button class="ch" data-i="${i}"><span class="grid" data-ch="${esc([...c[0]][0])}">${esc(c[0])}</span><span class="py">${esc(c[1])}</span><span class="vi">${esc(c[2])}</span></button>`).join('')}</div><div class="writer" hidden><div class="grid pad"></div><div class="winfo"><h3></h3><div class="py"></div><div class="msg"></div><div class="tools"><button class="btn sm pri" data-w="anim">${IC.play}Xem thứ tự nét</button><button class="btn sm" data-w="quiz">Tập viết</button><button class="btn sm" data-w="next">Chữ tiếp →</button></div></div></div>`);
  createLessonInstance.paintGrids(el);
  let cur=0,writer=null;const wbox=el.querySelector('.writer'),pad=el.querySelector('.pad'),msg=el.querySelector('.msg');
  const cards=[...el.querySelectorAll('.ch')];
  const col=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  async function show(i){
    cur=i;cards.forEach((c,k)=>c.classList.toggle('sel',k===i));const c=b.chars[i];const ch=[...c[0]][0];
    wbox.hidden=false;el.querySelector('.winfo h3').textContent=c[0];el.querySelector('.winfo .py').textContent=c[1]+' · '+c[2];
    const data=(await loadChars(S.book))[ch];pad.innerHTML='';
    if(!data||!window.HanziWriter){pad.textContent=ch;msg.textContent='Chưa có dữ liệu nét cho chữ này.';return}
    msg.textContent=`${data.strokes.length} nét`;
    const size=pad.clientWidth||220;
    writer=HanziWriter.create(pad,ch,{width:size,height:size,padding:12,showOutline:true,strokeColor:col('--ink'),outlineColor:col('--line'),drawingColor:col('--jade'),highlightColor:col('--jade'),radicalColor:col('--jade'),strokeAnimationSpeed:1,delayBetweenStrokes:250,charDataLoader:(c2,done)=>done(data)});
  }
  cards.forEach((c,i)=>c.onclick=()=>{show(i);wbox.scrollIntoView({block:'nearest',behavior:'smooth'})});
  el.querySelector('[data-w="anim"]').onclick=()=>{if(writer){writer.animateCharacter({onComplete:()=>markDone(bi)})}};
  el.querySelector('[data-w="quiz"]').onclick=()=>{if(!writer)return;msg.textContent='Viết từng nét theo đúng thứ tự…';writer.quiz({onMistake:s=>{msg.textContent=`Nét ${s.strokeNum+1} chưa đúng – thử lại (gợi ý sẽ hiện sau 3 lần sai).`},onCorrectStroke:s=>{msg.textContent=`Đúng nét ${s.strokeNum+1}/${s.strokeNum+1+s.strokesRemaining}`},onComplete:s=>{msg.textContent=`Hoàn thành! Số lần sai: ${s.totalMistakes}.`;markDone(bi)}})};
  el.querySelector('[data-w="next"]').onclick=()=>show((cur+1)%b.chars.length);
  return el;
};

/* ---------- flashcards ---------- */
function overlay(title){
  createAudioInstance.stopAudio();
  const ov=h(`<div class="ov" role="dialog" aria-modal="true"><div class="ov-top"><span class="tt">${esc(title)}</span><button class="mini" data-x aria-label="Đóng">${IC.close}</button></div><div class="prog"><i style="width:0"></i></div><div class="ov-body"><div class="stage"></div></div><div class="ov-bot"></div></div>`);
  document.body.appendChild(ov);document.body.style.overflow='hidden';
  const close=()=>{createAudioInstance.stopAudio();ov.remove();document.body.style.overflow='';ov.onclose&&ov.onclose()};
  ov.querySelector('[data-x]').onclick=close;ov.close=close;
  ov.stage=ov.querySelector('.stage');ov.bot=ov.querySelector('.ov-bot');ov.bar=ov.querySelector('.prog i');
  return ov;
}
function flashcards(words){
  if(!words.length)return;let deck=shuffle(words),i=0,known=0;
  const ov=overlay('Thẻ từ vựng');
  const draw=()=>{
    if(i>=deck.length){ov.stage.innerHTML=`<div class="s-title slide"><div class="han">好!</div><h2>Bạn nhớ ${known}/${deck.length} từ</h2><p class="note">Các từ chưa nhớ sẽ được xếp lại để ôn tiếp.</p></div>`;ov.bot.innerHTML='';const again=deck.filter(w=>!w.k);const b1=h(`<button class="btn pri">${again.length?'Ôn lại '+again.length+' từ chưa nhớ':'Ôn lại từ đầu'}</button>`);b1.onclick=()=>{deck=shuffle(again.length?again:words).map(w=>({...w,k:0}));i=0;known=0;draw()};ov.bot.appendChild(b1);ov.bar.style.width='100%';return}
    const w=deck[i];ov.bar.style.width=(i/deck.length*100)+'%';
    ov.stage.innerHTML=`<div class="fc slide"><div class="fc-in"><div class="fc-f"><div class="han">${esc(w.zh)}</div><div class="note">Chạm để lật thẻ</div></div><div class="fc-b"><div class="han" style="font-size:40px">${esc(w.zh)}</div><div class="py" style="font-size:24px">${esc(w.py)}</div><div style="font-size:19px">${esc(w.vi)}</div>${w.pos?`<div class="note">${esc(w.pos)}</div>`:''}${createLessonInstance.ttsBtn(w.zh)}</div></div></div>`;
    ov.stage.querySelector('.fc').onclick=e=>{if(e.target.closest('[data-say]'))return;e.currentTarget.classList.toggle('flip')};
    ov.bot.innerHTML='';const no=h('<button class="btn">Chưa nhớ</button>'),yes=h('<button class="btn pri">Đã nhớ</button>');
    no.onclick=()=>{w.k=0;i++;draw()};yes.onclick=()=>{w.k=1;known++;i++;draw()};ov.bot.append(no,yes);
  };draw();
}

/* ---------- glossary ---------- */
function glossary(bk){
  const rows=[];S.books[bk].forEach(L=>createLessonInstance.allWords(L).forEach(w=>rows.push({...w,l:L.num})));
  const ov=overlay('Từ vựng cả quyển · '+rows.length+' từ');ov.querySelector('.prog').remove();
  ov.stage.style.maxWidth='760px';ov.querySelector('.ov-body').style.display='block';
  ov.stage.innerHTML=`<div class="tools"><input id="gq" placeholder="Tìm chữ Hán, pinyin hoặc nghĩa…" style="flex:1;min-width:12em;font:inherit;padding:9px 12px;border-radius:10px;border:1.5px solid var(--line);background:var(--card);color:var(--ink)" aria-label="Tìm từ"></div><div class="voc" id="gl"></div>`;
  const strip=t=>String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const draw=q=>{const k=strip(q);const f=rows.filter(w=>!k||strip(w.zh+' '+w.py+' '+w.vi).includes(k));ov.stage.querySelector('#gl').innerHTML=f.map(w=>`<div class="vw"><span class="han">${esc(w.zh)}</span><span class="m"><span class="py" style="font-size:16px">${esc(w.py)}</span>${w.pos?`<span class="pos">${esc(w.pos)}</span>`:''}<span class="pos">Bài ${w.l}</span><br><span class="vi">${esc(w.vi)}</span></span>${createLessonInstance.ttsBtn(w.zh)}</div>`).join('')||'<p class="empty">Không tìm thấy từ phù hợp.</p>';ov.cur=f};
  ov.stage.querySelector('#gq').oninput=e=>draw(e.target.value);draw('');
  const fc=h(`<button class="btn pri">${IC.cards}Ôn bằng thẻ ghi nhớ</button>`);fc.onclick=()=>{const list=ov.cur.slice();ov.close();flashcards(list)};ov.bot.appendChild(fc);
}

/* ---------- auto presentation ---------- */
function buildSlides(L){
  const sl=[];
  sl.push({k:'title'});
  L.blocks.forEach((b,bi)=>{
    if(b.type==='dialog')sl.push({k:'dialog',b,bi});
    else if(b.type==='vocab'){b.words.forEach(w=>sl.push({k:'word',w:{zh:w[0],py:w[1],pos:w[2],vi:w[3]},title:b.title}));(b.proper||[]).forEach(w=>sl.push({k:'word',w:{zh:w[0],py:w[1],vi:w[2]},title:'Danh từ riêng'}))}
    else if(['grammar','culture','radicals','table'].includes(b.type))sl.push({k:'read',b,bi});
    else if(b.type==='repeat'&&b.track)sl.push({k:'repeat',b,bi});
    else if(b.type==='chars')b.chars.forEach(c=>sl.push({k:'char',c,title:b.title}));
  });
  sl.push({k:'end'});return sl;
}
async function autoMode(){
  const L=S.lesson;const slides=buildSlides(L);let i=0,paused=false,token=0;
  const ov=overlay(`Học tự động · Bài ${L.num}`);
  await loadChars(S.book);
  ov.bot.innerHTML=`<button class="btn" data-a="prev" aria-label="Lùi">${IC.prev}</button><button class="btn pri" data-a="pp" aria-label="Tạm dừng">${IC.pause}<span>Tạm dừng</span></button><button class="btn" data-a="next" aria-label="Tiếp">${IC.next}</button>`;
  const pp=ov.bot.querySelector('[data-a="pp"]');
  const setPP=()=>{pp.innerHTML=paused?`${IC.play}<span>Tiếp tục</span>`:`${IC.pause}<span>Tạm dừng</span>`};
  ov.bot.querySelector('[data-a="prev"]').onclick=()=>{go(Math.max(0,i-1))};
  ov.bot.querySelector('[data-a="next"]').onclick=()=>{go(i+1)};
  pp.onclick=()=>{paused=!paused;setPP();if(paused){createAudioInstance.A.pause();try{speechSynthesis.pause()}catch(e){}}else{if(createAudioInstance.A.src&&!createAudioInstance.A.ended&&createAudioInstance.A.currentTime>0&&slides[i].k!=='word')createAudioInstance.A.play().catch(()=>{});try{speechSynthesis.resume()}catch(e){}run(token)}};
  ov.onclose=()=>{token++};
  async function wait(ms,my){const step=100;let t=0;while(t<ms){if(my!==token)return false;if(!paused)t+=step;await sleep(step)}return my===token}
  async function waitAudio(my){return new Promise(res=>{const chk=setInterval(()=>{if(my!==token){clearInterval(chk);res(false)}},200);createAudioInstance.endCb=()=>{clearInterval(chk);res(my===token)}})}
  function go(n){token++;createAudioInstance.stopAudio();paused=false;setPP();i=n;run(token)}
  async function run(my){
    if(i>=slides.length){ov.close();return}
    ov.bar.style.width=(i/(slides.length-1)*100)+'%';
    const s=slides[i];const st=ov.stage;let ok=true;
    if(s.k==='title'){st.innerHTML=`<div class="s-title slide"><div class="eyebrow">Bài ${L.num}</div><div class="han">${esc(L.zh)}</div><div class="py" style="font-size:22px">${esc(L.py)}</div><h2 style="margin-top:6px">${esc(L.vi)}</h2><div class="goals" style="text-align:left;margin-top:20px"><b>Mục tiêu</b><ul>${L.goals.map(g=>`<li>${md(g)}</li>`).join('')}</ul></div></div>`;ok=await wait(7000,my)}
    else if(s.k==='dialog'){const b=s.b;st.innerHTML=`<div class="slide"><div class="s-h">${esc(b.title)}</div><div class="dl">${b.lines.map(l=>`<div class="ln"><span class="sp">${esc(l.s||'')}</span><div><div class="py xp">${esc(l.py)}</div><div class="zh" style="font-size:26px">${esc(l.zh)}</div><div class="vi xv">${esc(l.vi||'')}</div></div><span></span></div>`).join('')}</div></div>`;
      const els=[...st.querySelectorAll('.ln')];
      for(let rep=0;rep<2&&ok;rep++){createAudioInstance.playTrack(b.track,{title:b.title,hl:b.seg?{seg:b.seg,els}:null});ok=await waitAudio(my);if(ok)ok=await wait(1200,my)}
      if(ok)markDone(s.bi)}
    else if(s.k==='word'){const w=s.w;const multi=hanOnly(w.zh).length>1;st.innerHTML=`<div class="s-word slide"><div class="s-h">${esc(s.title)}</div><div class="grid ${multi?'multi':''}" ${multi?'':`data-ch="${esc(w.zh)}"`}>${esc(w.zh)}</div><div class="pyb">${esc(w.py)}</div><div class="vi">${esc(w.vi)}</div>${w.pos?`<div class="note">${esc(w.pos)}</div>`:''}</div>`;createLessonInstance.paintGrids(st);await say(w.zh);ok=await wait(1500,my);if(ok&&ZHV){await say(w.zh,0.7);ok=await wait(1200,my)}else if(ok)ok=await wait(2000,my)}
    else if(s.k==='read'){const host=document.createElement('div');host.className='slide';const el=createLessonInstance.R[s.b.type](s.b,s.bi);el.style.border='0';el.style.background='transparent';el.querySelector('.tick')?.remove();host.appendChild(el);st.innerHTML='';st.appendChild(host);const len=el.textContent.length;ok=await wait(Math.min(40000,Math.max(7000,len*55)),my);if(ok)markDone(s.bi)}
    else if(s.k==='repeat'){const b=s.b;st.innerHTML=`<div class="slide"><div class="s-h">${esc(b.title)}</div><div class="rp ${b.cols===2?'c2':''}">${b.items.map(x=>`<div class="ri">${x.zh?`<div class="py xp">${esc(x.py)}</div><div class="zh">${esc(x.zh)}</div>`:`<div class="pyb">${esc(x.py)}</div>`}${x.vi?`<div class="vi xv">${esc(x.vi)}</div>`:''}</div>`).join('')}</div><p class="note" style="text-align:center;margin-top:12px">Hãy đọc to theo băng.</p></div>`;const els=[...st.querySelectorAll('.ri')];createAudioInstance.playTrack(b.track,{title:b.title,hl:b.seg?{seg:b.seg,els}:null});ok=await waitAudio(my);if(ok){markDone(s.bi);ok=await wait(1000,my)}}
    else if(s.k==='char'){const c=s.c;const ch=[...c[0]][0];st.innerHTML=`<div class="s-word slide"><div class="s-h">${esc(s.title)}</div><div class="grid" id="aw"></div><div class="pyb">${esc(c[1])}</div><div class="vi">${esc(c[2])}</div></div>`;const data=S.chars[S.book][ch];const pad=st.querySelector('#aw');
      if(data&&window.HanziWriter){const col=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();const sz=pad.clientWidth;const w=HanziWriter.create(pad,ch,{width:sz,height:sz,padding:14,strokeColor:col('--ink'),outlineColor:col('--line'),showCharacter:false,strokeAnimationSpeed:1,delayBetweenStrokes:300,charDataLoader:(x,d)=>d(data)});say(ch);await new Promise(r=>w.animateCharacter({onComplete:r}));ok=await wait(1500,my)}else{pad.textContent=ch;ok=await wait(3000,my)}}
    else if(s.k==='end'){st.innerHTML=`<div class="s-title slide"><div class="han">完</div><h2>Bạn đã học xong phần trình bày của Bài ${L.num}</h2><p>Hãy làm các bài luyện tập trong bài và làm bài kiểm tra cuối bài để đánh giá kết quả.</p><div class="actions" style="justify-content:center"><button class="btn pri" id="end-test">${IC.test}Làm bài kiểm tra</button></div></div>`;st.querySelector('#end-test').onclick=()=>{ov.close();finalTest()};return}
    if(ok&&my===token){i++;run(my)}
  }
  run(token);
}

/* ---------- final test ---------- */
function lexicon(bk,uptoIdx){const set=new Map();S.books[bk].slice(0,uptoIdx+1).forEach(L=>createLessonInstance.allWords(L).forEach(w=>set.set(w.zh,w)));return set}
function segmentZh(s,lex){const out=[];const chars=[...s.replace(/[，。！？、：；“”…,.!?]/g,'')];let i=0;while(i<chars.length){let k=Math.min(6,chars.length-i);for(;k>1;k--){if(lex.has(chars.slice(i,i+k).join('')))break}out.push(chars.slice(i,i+k).join(''));i+=k}return out}
function genTest(L){
  const qs=[];const lex=lexicon(S.book,S.li);
  const shortVi=v=>String(v||'').split(/\s+[–—-]\s+/)[0].trim();
  const nPy=p=>String(p||'').normalize('NFC').toLowerCase().replace(/[^a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]/g,'');
  const nVi=v=>shortVi(v).toLowerCase();
  const W=w=>({...w,vs:shortVi(w.vi)});
  const words=createLessonInstance.allWords(L).filter(w=>!w.proper&&w.vi).map(W);
  const pool=[...lex.values()].filter(w=>!w.proper&&w.vi).map(W);
  // distractors must differ in meaning, in pinyin and in characters, so exactly one option is right
  const distract=(w,key,n=3)=>{const seen=new Set([key==='py'?nPy(w.py):key==='vs'?nVi(w.vi):w.zh]);const out=[];
    for(const x of shuffle(pool)){if(x.zh===w.zh||nPy(x.py)===nPy(w.py)||nVi(x.vi)===nVi(w.vi))continue;const k=key==='py'?nPy(x.py):key==='vs'?nVi(x.vi):x.zh;if(seen.has(k))continue;seen.add(k);out.push(x[key]);if(out.length===n)break}return out};
  sample(words,Math.min(4,words.length)).forEach(w=>{const d=distract(w,'vs');if(d.length>=2)qs.push({k:'mc',q:`Từ <span class="han" style="font-size:26px">${esc(w.zh)}</span> có nghĩa là gì?`,opts:shuffle([w.vs,...d]),a:w.vs,say:w.zh})});
  sample(words,Math.min(3,words.length)).forEach(w=>{const d=distract(w,'py');if(d.length>=2)qs.push({k:'mc',q:`Chọn phiên âm đúng của <span class="han" style="font-size:26px">${esc(w.zh)}</span>`,opts:shuffle([w.py,...d]),a:w.py,py:1,say:w.zh})});
  sample(words,Math.min(3,words.length)).forEach(w=>{const d=distract(w,'zh');if(d.length>=2)qs.push({k:'mc',q:`Từ nào có nghĩa là “${esc(w.vs)}”?`,opts:shuffle([w.zh,...d]),a:w.zh,han:1})});
  const dls=L.blocks.filter(b=>b.type==='dialog');const lines=[];dls.forEach(b=>b.lines.forEach((l,i)=>lines.push({...l,b,i})));
  const key=z=>hanOnly(z);
  const uniq=[...new Map(lines.filter(l=>key(l.zh).length>=2).map(l=>[key(l.zh),l])).values()];
  const others=(l,n)=>sample(uniq.filter(x=>key(x.zh)!==key(l.zh)),n).map(x=>x.zh);
  sample(uniq.filter(l=>l.b.seg),Math.min(3,uniq.length)).forEach(l=>{const o=others(l,3);if(o.length<2)return;qs.push({k:'mc',listen:{track:l.b.track,seg:l.b.seg[l.i]},q:'Nghe và chọn câu bạn nghe được',opts:shuffle([l.zh,...o]),a:l.zh,han:1})});
  sample(uniq.filter(l=>l.vi),Math.min(2,uniq.length)).forEach(l=>{const o=others(l,3);if(o.length<2)return;qs.push({k:'mc',q:`Câu nào có nghĩa: “${esc(l.vi)}”?`,opts:shuffle([l.zh,...o]),a:l.zh,han:1,sayA:l})});
  // word order: only single-sentence lines, so the Vietnamese meaning shown matches exactly
  const single=uniq.filter(l=>l.zh.replace(/[。！？!?]+$/,'').split(/[。！？!?]/).length===1);
  const ordC=single.map(l=>({l,seg:segmentZh(l.zh,lex)})).filter(x=>x.seg.length>=3&&x.seg.length<=7);
  sample(ordC,Math.min(2,ordC.length)).forEach(x=>qs.push({k:'ord',q:'Sắp xếp thành câu đúng'+(x.l.vi?` (${esc(x.l.vi)})`:''),w:x.seg,a:x.seg.join(''),line:x.l}));
  const chs=[];L.blocks.filter(b=>b.type==='chars').forEach(b=>b.chars.forEach(c=>chs.push(c)));
  sample(chs.filter(c=>[...c[0]].length===1),Math.min(2,chs.length)).forEach(c=>qs.push({k:'write',c}));
  return shuffle(qs.filter(q=>q.k!=='write')).concat(qs.filter(q=>q.k==='write'));
}
async function finalTest(){
  const L=S.lesson;const qs=genTest(L);let i=0,score=0;const log=[];
  const ov=overlay(`Kiểm tra cuối bài · Bài ${L.num}`);await loadChars(S.book);
  const next=()=>{i++;draw()};
  function draw(){
    ov.bar.style.width=(i/qs.length*100)+'%';ov.bot.innerHTML='';
    if(i>=qs.length)return finish();
    const q=qs[i];const st=ov.stage;
    if(q.k==='mc'){
      st.innerHTML=`<div class="test-q slide"><div class="note">Câu ${i+1}/${qs.length}</div><div class="qtext">${q.q}</div>${q.listen?`<div class="actions"><button class="btn pri" id="ql">${IC.play}Nghe câu</button></div>`:''}<div class="opts">${q.opts.map((o,j)=>`<button class="opt ${q.han?'han':q.py?'':'txt'}" data-j="${j}" style="${q.han?'font-size:21px':''}">${esc(o)}</button>`).join('')}</div></div>`;
      if(q.listen){const pl=()=>createAudioInstance.playTrack(q.listen.track,{title:'Kiểm tra',seg:q.listen.seg});st.querySelector('#ql').onclick=pl;pl()}
      st.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{if(st.dataset.done==i)return;st.dataset.done=i;const pick=q.opts[+b.dataset.j];const good=pick===q.a;if(good)score++;st.querySelectorAll('.opt').forEach(x=>{if(q.opts[+x.dataset.j]===q.a)x.classList.add('right');else if(x===b)x.classList.add('wrong')});log.push({q,good,pick});if(q.say)say(q.say);const n=h(`<button class="btn pri">${i<qs.length-1?'Câu tiếp →':'Xem kết quả'}</button>`);n.onclick=next;ov.bot.appendChild(n)});
    }else if(q.k==='ord'){
      st.innerHTML=`<div class="test-q slide ord"><div class="note">Câu ${i+1}/${qs.length}</div><div class="qtext">${q.q}</div><div class="ans"></div><div class="pool">${shuffle(q.w).map(w=>`<button class="wchip">${esc(w)}</button>`).join('')}</div></div>`;
      const box=st.querySelector('.ord');box.onclick=e=>{const c=e.target.closest('.wchip');if(!c||box.dataset.locked)return;const a=box.querySelector('.ans'),p=box.querySelector('.pool');(c.parentElement===p?a:p).appendChild(c)};
      const chk=h('<button class="btn pri">Kiểm tra</button>');chk.onclick=()=>{const got=[...box.querySelectorAll('.ans .wchip')].map(c=>c.textContent).join('');const good=got===q.a;if(good)score++;box.dataset.locked=1;box.querySelector('.ans').classList.add(good?'right':'wrong');if(!good)box.insertAdjacentHTML('beforeend',`<p class="fix han" style="font-size:20px">${esc(q.a)}</p>`);log.push({q,good,pick:got});ov.bot.innerHTML='';const n=h(`<button class="btn pri">${i<qs.length-1?'Câu tiếp →':'Xem kết quả'}</button>`);n.onclick=next;ov.bot.appendChild(n)};ov.bot.appendChild(chk);
    }else if(q.k==='write'){
      const c=q.c,ch=c[0];st.innerHTML=`<div class="test-q slide" style="text-align:center"><div class="note">Câu ${i+1}/${qs.length}</div><div class="qtext">Viết chữ Hán: <b class="py" style="font-size:22px;color:var(--ink)">${esc(c[1])}</b> – ${esc(c[2])}</div><div class="grid" id="tw" style="width:min(240px,70vw);height:min(240px,70vw);margin:0 auto"></div><p class="msg note"></p></div>`;
      const data=S.chars[S.book][ch];const pad=st.querySelector('#tw');const msg=st.querySelector('.msg');
      const skip=h('<button class="btn">Bỏ qua</button>');skip.onclick=()=>{log.push({q,good:false,pick:'(bỏ qua)'});next()};ov.bot.appendChild(skip);
      if(!data||!window.HanziWriter){pad.textContent=ch;return}
      const col=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();const sz=pad.clientWidth;
      const w=HanziWriter.create(pad,ch,{width:sz,height:sz,padding:12,showCharacter:false,showOutline:false,showHintAfterMisses:3,drawingColor:col('--jade'),strokeColor:col('--ink'),highlightColor:col('--jade'),charDataLoader:(x,d)=>d(data)});
      w.quiz({onMistake:()=>{msg.textContent='Chưa đúng nét, thử lại.'},onCorrectStroke:s=>{msg.textContent=`Đúng ${s.strokeNum+1}/${s.strokeNum+1+s.strokesRemaining} nét`},onComplete:s=>{const good=s.totalMistakes<=3;if(good)score++;msg.textContent=good?`Hoàn thành (sai ${s.totalMistakes} lần)`:`Hoàn thành nhưng sai ${s.totalMistakes} lần – cần luyện thêm`;log.push({q,good,pick:''});ov.bot.innerHTML='';const n=h(`<button class="btn pri">${i<qs.length-1?'Câu tiếp →':'Xem kết quả'}</button>`);n.onclick=next;ov.bot.appendChild(n)}});
    }
  }
  function finish(){
    const pct=Math.round(score/qs.length*100);const p=P(S.book,L.num);p.test=Math.max(p.test||0,pct);p.tests=(p.tests||0)+1;saveProg();
    const wrong=log.filter(x=>!x.good);
    ov.stage.innerHTML=`<div class="slide" style="max-width:640px;margin:0 auto"><div class="eyebrow" style="text-align:center">Kết quả</div><div class="big-score">${pct}%</div><p style="text-align:center">Đúng ${score}/${qs.length} câu · Điểm cao nhất: ${p.test}%<br>${pct>=85?'Xuất sắc! Bạn đã nắm vững bài này.':pct>=65?'Khá tốt. Ôn lại các câu sai rồi chuyển sang bài mới.':'Hãy học lại bài khóa, từ mới và làm lại bài kiểm tra.'}</p>${wrong.length?`<div class="sec-h">Cần xem lại</div><div class="review">${wrong.map(x=>`<div class="r">${x.q.k==='write'?`Viết chữ <span class="han" style="font-size:22px">${esc(x.q.c[0])}</span> (${esc(x.q.c[1])})`:`<div>${x.q.q}</div><div>Đáp án: <b class="${x.q.han||x.q.k==='ord'?'han':''}" style="color:var(--ok)">${esc(x.q.a)}</b>${x.pick?` · Bạn chọn: <span style="color:var(--bad)">${esc(x.pick)}</span>`:''}</div>`}</div>`).join('')}</div>`:''}</div>`;
    ov.bar.style.width='100%';ov.bot.innerHTML='';const again=h('<button class="btn">Làm bài mới</button>');again.onclick=()=>{ov.close();finalTest()};const back=h('<button class="btn pri">Về bài học</button>');back.onclick=()=>ov.close();ov.bot.append(again,back);
    ov.onclose=()=>{if(S.view==='lesson'){const b=$('#go-test');if(b)b.innerHTML=`${IC.test}Kiểm tra cuối bài · ${p.test}%`}};
  }
  draw();
}

const createPracticeInstance=createPractice({get claude(){return claude},get createAudioInstance(){return createAudioInstance},get IS_PKG(){return IS_PKG},get analyzePitchAsync(){return analyzePitchAsync},get stopTA(){return stopTA},get S(){return S},get prefs(){return prefs},get sleep(){return sleep},get h(){return h},get IC(){return IC},get esc(){return esc},get createLessonInstance(){return createLessonInstance},get store(){return store},get P(){return P},get saveProg(){return saveProg},get markDone(){return markDone},get hanOnly(){return hanOnly},get say(){return say},get loadChars(){return loadChars},get HanziWriter(){return HanziWriter},get normPy(){return normPy},get shuffle(){return shuffle}});
const {}=createPinyin({get prefs(){return prefs},get TTSM(){return TTSM},get ttsKey(){return ttsKey},get HAS_CLIPS(){return HAS_CLIPS},set HAS_CLIPS(value){HAS_CLIPS=value},get store(){return store},get say(){return say},get esc(){return esc},get sleep(){return sleep},get R(){return createLessonInstance.R},get blk(){return createLessonInstance.blk},get md(){return md},get IC(){return IC},get markDone(){return markDone},get sample(){return sample},get KIND(){return KIND}});
const {gamesHub}=createGames({get store(){return store},get allWords(){return createLessonInstance.allWords},get hanOnly(){return hanOnly},get S(){return S},get shuffle(){return shuffle},get prefs(){return prefs},get AC(){return createPracticeInstance.AC},get h(){return h},get esc(){return esc},get overlay(){return overlay},get ttsBtn(){return createLessonInstance.ttsBtn},get IC(){return IC},get sample(){return sample},get fmt(){return fmt},get say(){return say},get pyAlts(){return pyAlts},get pyTones(){return createPracticeInstance.pyTones}});
const {loadHSK,hskBanner,wireBanner,renderHSK,pyAlts,tagLessonVocab}=createHsk({get store(){return store},get TTSM(){return TTSM},get ttsKey(){return ttsKey},get HAS_CLIPS(){return HAS_CLIPS},set HAS_CLIPS(value){HAS_CLIPS=value},get esc(){return esc},get IC(){return IC},get stopAudio(){return createAudioInstance.stopAudio},get taRes(){return taRes},set taRes(value){taRes=value},get taEnd(){return taEnd},set taEnd(value){taEnd=value},get TA(){return TA},get stopTA(){return stopTA},get taRaf(){return taRaf},set taRaf(value){taRaf=value},get loadBook(){return loadBook},get S(){return S},get openLesson(){return createLessonInstance.openLesson},get $(){return $},get ttsBtn(){return createLessonInstance.ttsBtn},get sample(){return sample},get overlay(){return overlay},get shuffle(){return shuffle},get h(){return h},get say(){return say},get md(){return md},get HanziWriter(){return HanziWriter},get prefs(){return prefs},get fmt(){return fmt}});
$('#home-btn').onclick=()=>{try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}createLessonInstance.renderHome()};
let routeGeneration=0;
async function route(){
 const generation=++routeGeneration;
 const m=(location.hash||'').match(/^#\/(b[1-4])\/(\d+)(?:\/(\d+))?$/);
 if(m){S.level='b';const data=await loadBook(m[1]);if(generation!==routeGeneration)return;
  if(data&&data[+m[2]]){await createLessonInstance.openLesson(m[1],+m[2]);if(m[3])document.querySelector(`[data-bi="${m[3]}"]`)?.scrollIntoView({block:'start'});return;}
 }
 await createLessonInstance.renderHome();
}
window.addEventListener('hashchange',()=>route());
route();

window.addEventListener('chieng:remote-progress',event=>{
 for(const row of event.detail){const state=prog[row.lesson_id]||(prog[row.lesson_id]={done:{},sc:{},test:null});
  for(const id of Object.keys(row.state.done)){const match=id.match(/-block-(\d+)$/);if(match)state.done[match[1]]=1;}
  state.test=Math.max(state.test||0,row.state.score||0);
 }store.set('progress',prog);
});
