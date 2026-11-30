"use strict";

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
function wireSeg(el,b){if(!b.seg)return;el.querySelectorAll('[data-seg]').forEach(x=>x.onclick=e=>{e.stopPropagation();playTrack(b.track,{title:b.title,seg:b.seg[+x.dataset.seg]})})}
function revealSay(el){el.querySelectorAll('.qsay').forEach(x=>x.hidden=false)}
/* pick */
R.pick=(b,bi)=>{
  const el=blk(b,bi,`${b.seg?'<p class="note">Bấm 🔊 ở từng câu để nghe riêng câu đó (nghe được nhiều lần), rồi chọn đáp án.</p>':''}<div class="qs">${b.items.map((it,i)=>`<div class="q" data-i="${i}"><span class="qn">${i+1}</span><div>${b.seg?`<div class="qtext">${qSegBtn(i)}</div>`:''}${it.q?`<div class="qtext han" style="font-size:19px">${esc(it.q)}</div>`:''}<div class="opts">${optOrder(b,it).map(j=>`<button class="opt ${b.han?'han':''}" data-j="${j}">${esc(it.opts[j])}</button>`).join('')}</div>${!b.seg&&ansSentence('pick',it)?`<div class="qsay note" hidden>${sayBtn(ansSentence('pick',it))}<span class="han">${esc(ansSentence('pick',it))}</span></div>`:''}</div></div>`).join('')}</div>`,`${b.track?`<button class="btn sm pri" data-act="all">${IC.play}Nghe cả bài</button>`:''}<button class="btn sm" data-act="check">Chấm điểm</button><button class="btn sm" data-act="reset">Làm lại</button>`);
  wireSeg(el,b);const sel={};
  el.querySelectorAll('.q').forEach(q=>q.addEventListener('click',e=>{const o=e.target.closest('.opt');if(!o||q.dataset.locked)return;q.querySelectorAll('.opt').forEach(x=>x.classList.remove('sel'));o.classList.add('sel');sel[q.dataset.i]=+o.dataset.j}));
  if(b.track)el.querySelector('[data-act="all"]').onclick=()=>playTrack(b.track,{title:b.title});
  el.querySelector('[data-act="check"]').onclick=()=>{let ok=0;el.querySelectorAll('.q').forEach(q=>{const i=+q.dataset.i,a=b.items[i].ans;q.dataset.locked=1;q.querySelectorAll('.opt').forEach(x=>{const j=+x.dataset.j;x.classList.remove('sel');if(j===a)x.classList.add('right');else if(sel[i]===j)x.classList.add('wrong')});if(sel[i]===a)ok++});revealSay(el);showResult(el,bi,ok,b.items.length)};
  el.querySelector('[data-act="reset"]').onclick=()=>{for(const k in sel)delete sel[k];el.querySelectorAll('.qsay').forEach(x=>x.hidden=true);el.querySelectorAll('.q').forEach(q=>{delete q.dataset.locked;q.querySelectorAll('.opt').forEach(x=>x.className=x.className.replace(/\b(sel|right|wrong)\b/g,'').trim())});const r=el.querySelector('.result');r&&r.remove()};
  return el;
};
/* mcq */
R.mcq=(b,bi)=>{
  const qa=it=>b.track&&pureZh(it.q)&&!BLANK.test(it.q);
  const el=blk(b,bi,`<div class="qs">${b.items.map((it,i)=>{const as=ansSentence('mcq',it);return `<div class="q" data-i="${i}"><span class="qn">${i+1}</span><div><div class="qtext">${qa(it)?sayBtn(it.q,'qread'):''}${md(it.q)}</div><div class="opts">${optOrder(b,it).map(j=>`<button class="opt ${isHan(it.opts[j])?'han':'txt'}" data-j="${j}">${esc(it.opts[j])}</button>`).join('')}</div>${as&&as!==it.q?`<div class="qsay note" hidden>${sayBtn(as)}<span class="han">${esc(as)}</span></div>`:''}${it.ex?`<div class="note exp" hidden>${md(it.ex)}</div>`:''}</div></div>`}).join('')}</div>`,`${b.track?`<button class="btn sm pri" data-act="all">${IC.play}Nghe</button>`:''}<button class="btn sm" data-act="check">Chấm điểm</button><button class="btn sm" data-act="reset">Làm lại</button>`);
  const sel={};
  el.querySelectorAll('.q').forEach(q=>q.addEventListener('click',e=>{const o=e.target.closest('.opt');if(!o||q.dataset.locked)return;q.querySelectorAll('.opt').forEach(x=>x.classList.remove('sel'));o.classList.add('sel');sel[q.dataset.i]=+o.dataset.j}));
  if(b.track)el.querySelector('[data-act="all"]').onclick=()=>playTrack(b.track,{title:b.title});
  el.querySelector('[data-act="check"]').onclick=()=>{let ok=0;el.querySelectorAll('.q').forEach(q=>{const i=+q.dataset.i,a=b.items[i].ans;q.dataset.locked=1;q.querySelectorAll('.opt').forEach(x=>{const j=+x.dataset.j;x.classList.remove('sel');if(j===a)x.classList.add('right');else if(sel[i]===j)x.classList.add('wrong')});const ex=q.querySelector('.exp');if(ex)ex.hidden=false;if(sel[i]===a)ok++});revealSay(el);showResult(el,bi,ok,b.items.length)};
  el.querySelector('[data-act="reset"]').onclick=()=>{for(const k in sel)delete sel[k];el.querySelectorAll('.qsay').forEach(x=>x.hidden=true);el.querySelectorAll('.q').forEach(q=>{delete q.dataset.locked;q.querySelectorAll('.opt').forEach(x=>x.classList.remove('sel','right','wrong'));const ex=q.querySelector('.exp');if(ex)ex.hidden=true});const r=el.querySelector('.result');r&&r.remove()};
  return el;
};
R.reading=(b,bi)=>{ // passage + questions
  const el=R.mcq({...b,items:b.qs||[]},bi);
  const pass=h(`<div class="dl" style="margin-bottom:14px">${b.text.map(l=>`<div class="ln" style="cursor:default"><span class="sp">${esc(l.s||'')}</span><div><div class="py xp">${esc(l.py||'')}</div><div class="zh">${esc(l.zh)}</div><div class="vi xv">${esc(l.vi||'')}</div></div>${ttsBtn(l.zh)}</div>`).join('')}</div>`);
  el.querySelector('.body').prepend(pass);return el;
};
/* fill */
R.fill=(b,bi)=>{
  const el=blk(b,bi,`${b.hint?`<p class="note">${esc(b.hint)}</p>`:''}<div class="qs">${b.items.map((it,i)=>`<div class="q"><span class="qn">${i+1}</span><div class="fillrow">${b.seg?qSegBtn(i):''}${it.q?`<span class="${isHan(it.q)?'han':''}" style="font-size:18px">${esc(it.q)}</span>`:''}${it.pre?`<span class="py" style="font-size:18px;color:var(--ink)">${esc(it.pre)}__</span>`:''}<input id="f${bi}-${i}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Câu ${i+1}" ${it.post?'style="width:4.5em"':''}>${it.post?`<span class="py" style="font-size:18px;color:var(--ink)">${esc(it.post)}</span>`:''}<span class="fix" hidden></span></div>${!b.seg&&ansSentence('fill',it)?`<div class="qsay note" hidden style="margin-left:34px">${sayBtn(ansSentence('fill',it))}<span class="han">${esc(ansSentence('fill',it))}</span></div>`:''}</div>`).join('')}</div>`,`${b.track?`<button class="btn sm pri" data-act="all">${IC.play}Nghe cả bài</button>`:''}<button class="btn sm" data-act="check">Chấm điểm</button>`);
  wireSeg(el,b);
  if(b.track)el.querySelector('[data-act="all"]').onclick=()=>playTrack(b.track,{title:b.title});
  const inputs=[...el.querySelectorAll('input')];
  inputs.forEach(inp=>inp.addEventListener('blur',()=>{if(/\d/.test(inp.value))inp.value=inp.value.replace(/([a-zA-ZüÜvV:]+)([1-5])/g,(m,a,c)=>normPy(a+c))}));
  el.querySelector('[data-act="check"]').onclick=()=>{let ok=0;b.items.forEach((it,i)=>{const inp=inputs[i];let v=inp.value;const answers=[].concat(it.ans);let good;
    if(it.post){good=answers.some(a=>normPy(v)===normPy(a)||normPy(v+it.post)===normPy(a+it.post))}
    else if(it.pre){const full=normPy(v).startsWith(normPy(it.pre))?normPy(v):normPy(it.pre+v);good=answers.some(a=>normPy(a)===full)}
    else good=answers.some(a=>(isHan(a)?hanOnly(v)===hanOnly(a):normPy(v)===normPy(a)));
    inp.classList.toggle('right',good);inp.classList.toggle('wrong',!good);const fx=inp.parentElement.querySelector('.fix');fx.hidden=good;fx.textContent='→ '+answers[0]+(it.post||'');if(good)ok++});revealSay(el);showResult(el,bi,ok,b.items.length)};
  return el;
};
/* order */
R.order=(b,bi)=>{
  const el=blk(b,bi,`<div class="qs">${b.items.map((it,i)=>`<div class="q ord" data-i="${i}"><span class="qn">${i+1}</span><div><div class="ans"></div><div class="pool">${shuffle(it.w.map((w,k)=>[w,k])).map(([w,k])=>`<button class="wchip" data-k="${k}">${esc(w)}</button>`).join('')}</div><div class="vi xv note fixline" hidden></div></div></div>`).join('')}</div>`,`<button class="btn sm" data-act="check">Chấm điểm</button><button class="btn sm" data-act="reset">Làm lại</button>`);
  el.querySelectorAll('.ord').forEach(q=>q.addEventListener('click',e=>{const c=e.target.closest('.wchip');if(!c||q.dataset.locked)return;const ans=q.querySelector('.ans'),pool=q.querySelector('.pool');(c.parentElement===pool?ans:pool).appendChild(c)}));
  el.querySelector('[data-act="check"]').onclick=()=>{let ok=0;el.querySelectorAll('.ord').forEach(q=>{const it=b.items[+q.dataset.i];const got=[...q.querySelectorAll('.ans .wchip')].map(c=>c.textContent).join('');const good=[].concat(it.ans).some(a=>hanOnly(a)===hanOnly(got));q.dataset.locked=1;const a=q.querySelector('.ans');a.classList.toggle('right',good);a.classList.toggle('wrong',!good);const fx=q.querySelector('.fixline');fx.hidden=false;fx.innerHTML=`${sayBtn(ansSentence('order',it))}<span class="han" style="color:var(--ok);font-size:17px">${esc([].concat(it.ans)[0])}</span>${it.vi?' – '+esc(it.vi):''}`;if(good)ok++});showResult(el,bi,ok,b.items.length)};
  el.querySelector('[data-act="reset"]').onclick=()=>{const fresh=R.order(b,bi);el.replaceWith(fresh)};
  return el;
};
/* listening comprehension */
R.listen=(b,bi)=>{
  const el=R.mcq({...b,items:b.qs},bi);
  const sc=h(`<div class="script" hidden><div class="dl">${b.lines.map((l,i)=>`<div class="ln" data-i="${i}"><span class="sp">${esc((l.s||'').slice(0,2))}</span><div><div class="py xp">${esc(l.py||'')}</div><div class="zh">${esc(l.zh)}</div><div class="vi xv">${esc(l.vi||'')}</div></div>${b.seg?segBtn():'<span></span>'}</div>`).join('')}</div></div>`);
  el.querySelector('.body').appendChild(sc);
  const tb=el.querySelector('.tools');const t=h('<button class="btn sm">Xem lời thoại</button>');t.onclick=()=>{sc.hidden=!sc.hidden;t.textContent=sc.hidden?'Xem lời thoại':'Ẩn lời thoại'};tb.appendChild(t);
  const lines=[...sc.querySelectorAll('.ln')];const hlobj=b.seg?{seg:b.seg,els:lines}:null;
  el.querySelector('[data-act="all"]').onclick=()=>playTrack(b.track,{title:b.title,hl:hlobj});
  lines.forEach((ln,i)=>ln.onclick=()=>{if(b.seg)playTrack(b.track,{title:b.title,seg:b.seg[i],hl:hlobj})});
  return el;
};
