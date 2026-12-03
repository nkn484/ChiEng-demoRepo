"use strict";

/* cache-busting for data files (audio sprites have content-hash names) */
const BUILD='20261004c';{const _f=window.fetch.bind(window);window.fetch=(u,o)=>_f(typeof u==='string'&&/^data\//.test(u)?u+(u.includes('?')?'&':'?')+'v='+BUILD:u,o)}
/* OFFLINE-START */
const IS_FILE=location.protocol==='file:',IS_PKG=IS_FILE||document.querySelector('meta[name="chieng-package"]')?.content==='static';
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
  get(k,d){try{const v=localStorage.getItem('hanyu.'+k);return v?JSON.parse(v):d}catch(e){return d}},
  set(k,v){try{localStorage.setItem('hanyu.'+k,JSON.stringify(v))}catch(e){}}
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
let prog=store.get('progress',{});
const lkey=(bk,n)=>bk+'-'+n;
function P(bk,n){return prog[lkey(bk,n)]||(prog[lkey(bk,n)]={done:{},sc:{},test:null})}
function saveProg(){
  if(window.ChiEngProgress?.hasAccount()) window.ChiEngProgress.capture();
  else {store.set('progress',prog);window.ChiEngProgress?.guestChanged()}
}
function markDone(bi){if(!S.lesson)return;const p=P(S.book,S.lesson.num);if(p.done[bi])return;p.done[bi]=1;saveProg();const t=document.querySelector(`[data-bi="${bi}"] .tick`);if(t){t.classList.add('on');t.innerHTML=IC.check}const c=document.querySelector(`.toc [data-go="${bi}"]`);if(c)c.classList.add('done')}
