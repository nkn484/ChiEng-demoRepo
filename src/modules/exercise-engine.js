// Existing learning behavior, isolated behind explicit dependency accessors.
export function createExerciseEngine(runtime){
/* pick */
runtime.createLessonInstance.R.pick=(b,bi)=>{
  const el=runtime.createLessonInstance.blk(b,bi,`${b.seg?'<p class="note">Bấm 🔊 ở từng câu để nghe riêng câu đó (nghe được nhiều lần), rồi chọn đáp án.</p>':''}<div class="qs">${b.items.map((it,i)=>`<div class="q" data-i="${i}"><span class="qn">${i+1}</span><div>${b.seg?`<div class="qtext">${runtime.qSegBtn(i)}</div>`:''}${it.q?`<div class="qtext han" style="font-size:19px">${runtime.esc(it.q)}</div>`:''}<div class="opts">${runtime.optOrder(b,it).map(j=>`<button class="opt ${b.han?'han':''}" data-j="${j}">${runtime.esc(it.opts[j])}</button>`).join('')}</div>${!b.seg&&runtime.ansSentence('pick',it)?`<div class="qsay note" hidden>${runtime.sayBtn(runtime.ansSentence('pick',it))}<span class="han">${runtime.esc(runtime.ansSentence('pick',it))}</span></div>`:''}</div></div>`).join('')}</div>`,`${b.track?`<button class="btn sm pri" data-act="all">${runtime.IC.play}Nghe cả bài</button>`:''}<button class="btn sm" data-act="check">Chấm điểm</button><button class="btn sm" data-act="reset">Làm lại</button>`);
  runtime.wireSeg(el,b);const sel={};
  el.querySelectorAll('.q').forEach(q=>q.addEventListener('click',e=>{const o=e.target.closest('.opt');if(!o||q.dataset.locked)return;q.querySelectorAll('.opt').forEach(x=>x.classList.remove('sel'));o.classList.add('sel');sel[q.dataset.i]=+o.dataset.j}));
  if(b.track)el.querySelector('[data-act="all"]').onclick=()=>runtime.createAudioInstance.playTrack(b.track,{title:b.title});
  el.querySelector('[data-act="check"]').onclick=()=>{let ok=0;el.querySelectorAll('.q').forEach(q=>{const i=+q.dataset.i,a=b.items[i].ans;q.dataset.locked=1;q.querySelectorAll('.opt').forEach(x=>{const j=+x.dataset.j;x.classList.remove('sel');if(j===a)x.classList.add('right');else if(sel[i]===j)x.classList.add('wrong')});if(sel[i]===a)ok++});runtime.revealSay(el);runtime.showResult(el,bi,ok,b.items.length)};
  el.querySelector('[data-act="reset"]').onclick=()=>{for(const k in sel)delete sel[k];el.querySelectorAll('.qsay').forEach(x=>x.hidden=true);el.querySelectorAll('.q').forEach(q=>{delete q.dataset.locked;q.querySelectorAll('.opt').forEach(x=>x.className=x.className.replace(/\b(sel|right|wrong)\b/g,'').trim())});const r=el.querySelector('.result');r&&r.remove()};
  return el;
};
/* mcq */
runtime.createLessonInstance.R.mcq=(b,bi)=>{
  const qa=it=>b.track&&runtime.pureZh(it.q)&&!runtime.BLANK.test(it.q);
  const el=runtime.createLessonInstance.blk(b,bi,`<div class="qs">${b.items.map((it,i)=>{const as=runtime.ansSentence('mcq',it);return `<div class="q" data-i="${i}"><span class="qn">${i+1}</span><div><div class="qtext">${qa(it)?runtime.sayBtn(it.q,'qread'):''}${runtime.md(it.q)}</div><div class="opts">${runtime.optOrder(b,it).map(j=>`<button class="opt ${runtime.isHan(it.opts[j])?'han':'txt'}" data-j="${j}">${runtime.esc(it.opts[j])}</button>`).join('')}</div>${as&&as!==it.q?`<div class="qsay note" hidden>${runtime.sayBtn(as)}<span class="han">${runtime.esc(as)}</span></div>`:''}${it.ex?`<div class="note exp" hidden>${runtime.md(it.ex)}</div>`:''}</div></div>`}).join('')}</div>`,`${b.track?`<button class="btn sm pri" data-act="all">${runtime.IC.play}Nghe</button>`:''}<button class="btn sm" data-act="check">Chấm điểm</button><button class="btn sm" data-act="reset">Làm lại</button>`);
  const sel={};
  el.querySelectorAll('.q').forEach(q=>q.addEventListener('click',e=>{const o=e.target.closest('.opt');if(!o||q.dataset.locked)return;q.querySelectorAll('.opt').forEach(x=>x.classList.remove('sel'));o.classList.add('sel');sel[q.dataset.i]=+o.dataset.j}));
  if(b.track)el.querySelector('[data-act="all"]').onclick=()=>runtime.createAudioInstance.playTrack(b.track,{title:b.title});
  el.querySelector('[data-act="check"]').onclick=()=>{let ok=0;el.querySelectorAll('.q').forEach(q=>{const i=+q.dataset.i,a=b.items[i].ans;q.dataset.locked=1;q.querySelectorAll('.opt').forEach(x=>{const j=+x.dataset.j;x.classList.remove('sel');if(j===a)x.classList.add('right');else if(sel[i]===j)x.classList.add('wrong')});const ex=q.querySelector('.exp');if(ex)ex.hidden=false;if(sel[i]===a)ok++});runtime.revealSay(el);runtime.showResult(el,bi,ok,b.items.length)};
  el.querySelector('[data-act="reset"]').onclick=()=>{for(const k in sel)delete sel[k];el.querySelectorAll('.qsay').forEach(x=>x.hidden=true);el.querySelectorAll('.q').forEach(q=>{delete q.dataset.locked;q.querySelectorAll('.opt').forEach(x=>x.classList.remove('sel','right','wrong'));const ex=q.querySelector('.exp');if(ex)ex.hidden=true});const r=el.querySelector('.result');r&&r.remove()};
  return el;
};
runtime.createLessonInstance.R.reading=(b,bi)=>{ // passage + questions
  const el=runtime.createLessonInstance.R.mcq({...b,items:b.qs||[]},bi);
  const pass=runtime.h(`<div class="dl" style="margin-bottom:14px">${b.text.map(l=>`<div class="ln" style="cursor:default"><span class="sp">${runtime.esc(l.s||'')}</span><div><div class="py xp">${runtime.esc(l.py||'')}</div><div class="zh">${runtime.esc(l.zh)}</div><div class="vi xv">${runtime.esc(l.vi||'')}</div></div>${runtime.createLessonInstance.ttsBtn(l.zh)}</div>`).join('')}</div>`);
  el.querySelector('.body').prepend(pass);return el;
};
/* fill */
runtime.createLessonInstance.R.fill=(b,bi)=>{
  const el=runtime.createLessonInstance.blk(b,bi,`${b.hint?`<p class="note">${runtime.esc(b.hint)}</p>`:''}<div class="qs">${b.items.map((it,i)=>`<div class="q"><span class="qn">${i+1}</span><div class="fillrow">${b.seg?runtime.qSegBtn(i):''}${it.q?`<span class="${runtime.isHan(it.q)?'han':''}" style="font-size:18px">${runtime.esc(it.q)}</span>`:''}${it.pre?`<span class="py" style="font-size:18px;color:var(--ink)">${runtime.esc(it.pre)}__</span>`:''}<input id="f${bi}-${i}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Câu ${i+1}" ${it.post?'style="width:4.5em"':''}>${it.post?`<span class="py" style="font-size:18px;color:var(--ink)">${runtime.esc(it.post)}</span>`:''}<span class="fix" hidden></span></div>${!b.seg&&runtime.ansSentence('fill',it)?`<div class="qsay note" hidden style="margin-left:34px">${runtime.sayBtn(runtime.ansSentence('fill',it))}<span class="han">${runtime.esc(runtime.ansSentence('fill',it))}</span></div>`:''}</div>`).join('')}</div>`,`${b.track?`<button class="btn sm pri" data-act="all">${runtime.IC.play}Nghe cả bài</button>`:''}<button class="btn sm" data-act="check">Chấm điểm</button>`);
  runtime.wireSeg(el,b);
  if(b.track)el.querySelector('[data-act="all"]').onclick=()=>runtime.createAudioInstance.playTrack(b.track,{title:b.title});
  const inputs=[...el.querySelectorAll('input')];
  inputs.forEach(inp=>inp.addEventListener('blur',()=>{if(/\d/.test(inp.value))inp.value=inp.value.replace(/([a-zA-ZüÜvV:]+)([1-5])/g,(m,a,c)=>runtime.normPy(a+c))}));
  el.querySelector('[data-act="check"]').onclick=()=>{let ok=0;b.items.forEach((it,i)=>{const inp=inputs[i];let v=inp.value;const answers=[].concat(it.ans);let good;
    if(it.post){good=answers.some(a=>runtime.normPy(v)===runtime.normPy(a)||runtime.normPy(v+it.post)===runtime.normPy(a+it.post))}
    else if(it.pre){const full=runtime.normPy(v).startsWith(runtime.normPy(it.pre))?runtime.normPy(v):runtime.normPy(it.pre+v);good=answers.some(a=>runtime.normPy(a)===full)}
    else good=answers.some(a=>(runtime.isHan(a)?runtime.hanOnly(v)===runtime.hanOnly(a):runtime.normPy(v)===runtime.normPy(a)));
    inp.classList.toggle('right',good);inp.classList.toggle('wrong',!good);const fx=inp.parentElement.querySelector('.fix');fx.hidden=good;fx.textContent='→ '+answers[0]+(it.post||'');if(good)ok++});runtime.revealSay(el);runtime.showResult(el,bi,ok,b.items.length)};
  return el;
};
/* order */
runtime.createLessonInstance.R.order=(b,bi)=>{
  const el=runtime.createLessonInstance.blk(b,bi,`<div class="qs">${b.items.map((it,i)=>`<div class="q ord" data-i="${i}"><span class="qn">${i+1}</span><div><div class="ans"></div><div class="pool">${runtime.shuffle(it.w.map((w,k)=>[w,k])).map(([w,k])=>`<button class="wchip" data-k="${k}">${runtime.esc(w)}</button>`).join('')}</div><div class="vi xv note fixline" hidden></div></div></div>`).join('')}</div>`,`<button class="btn sm" data-act="check">Chấm điểm</button><button class="btn sm" data-act="reset">Làm lại</button>`);
  el.querySelectorAll('.ord').forEach(q=>q.addEventListener('click',e=>{const c=e.target.closest('.wchip');if(!c||q.dataset.locked)return;const ans=q.querySelector('.ans'),pool=q.querySelector('.pool');(c.parentElement===pool?ans:pool).appendChild(c)}));
  el.querySelector('[data-act="check"]').onclick=()=>{let ok=0;el.querySelectorAll('.ord').forEach(q=>{const it=b.items[+q.dataset.i];const got=[...q.querySelectorAll('.ans .wchip')].map(c=>c.textContent).join('');const good=[].concat(it.ans).some(a=>runtime.hanOnly(a)===runtime.hanOnly(got));q.dataset.locked=1;const a=q.querySelector('.ans');a.classList.toggle('right',good);a.classList.toggle('wrong',!good);const fx=q.querySelector('.fixline');fx.hidden=false;fx.innerHTML=`${runtime.sayBtn(runtime.ansSentence('order',it))}<span class="han" style="color:var(--ok);font-size:17px">${runtime.esc([].concat(it.ans)[0])}</span>${it.vi?' – '+runtime.esc(it.vi):''}`;if(good)ok++});runtime.showResult(el,bi,ok,b.items.length)};
  el.querySelector('[data-act="reset"]').onclick=()=>{const fresh=runtime.createLessonInstance.R.order(b,bi);el.replaceWith(fresh)};
  return el;
};
/* listening comprehension */
runtime.createLessonInstance.R.listen=(b,bi)=>{
  const el=runtime.createLessonInstance.R.mcq({...b,items:b.qs},bi);
  const sc=runtime.h(`<div class="script" hidden><div class="dl">${b.lines.map((l,i)=>`<div class="ln" data-i="${i}"><span class="sp">${runtime.esc((l.s||'').slice(0,2))}</span><div><div class="py xp">${runtime.esc(l.py||'')}</div><div class="zh">${runtime.esc(l.zh)}</div><div class="vi xv">${runtime.esc(l.vi||'')}</div></div>${b.seg?runtime.createLessonInstance.segBtn():'<span></span>'}</div>`).join('')}</div></div>`);
  el.querySelector('.body').appendChild(sc);
  const tb=el.querySelector('.tools');const t=runtime.h('<button class="btn sm">Xem lời thoại</button>');t.onclick=()=>{sc.hidden=!sc.hidden;t.textContent=sc.hidden?'Xem lời thoại':'Ẩn lời thoại'};tb.appendChild(t);
  const lines=[...sc.querySelectorAll('.ln')];const hlobj=b.seg?{seg:b.seg,els:lines}:null;
  el.querySelector('[data-act="all"]').onclick=()=>runtime.createAudioInstance.playTrack(b.track,{title:b.title,hl:hlobj});
  lines.forEach((ln,i)=>ln.onclick=()=>{if(b.seg)runtime.createAudioInstance.playTrack(b.track,{title:b.title,seg:b.seg[i],hl:hlobj})});
  return el;
};

return {};
}
