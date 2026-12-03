"use strict";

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

function bookPct(bk, data){return Math.round(data.reduce((sum,L)=>sum+lessonPct(bk,L),0)/data.length)}

/* ---------- views: home ---------- */
async function renderHome(){
  S.view='home';S.lesson=null;stopAudio();$('#crumb').textContent='';
  const app=$('#app');
  const lv=LEVELS.find(l=>l.id===S.level);
  app.innerHTML=`<section class="hero"><div><div class="eyebrow">Giáo trình ${esc(lv.zh)} · có file nghe</div><h1>Học tiếng phổ thông Trung Quốc theo từng bài</h1><p>Mỗi bài gồm bài khóa có file nghe gốc, từ mới, ngữ âm – ngữ pháp giải thích bằng tiếng Việt, bài tập nghe – nói – đọc – viết, tập viết chữ theo thứ tự nét và bài kiểm tra chấm điểm.</p></div><div class="big">学</div></section>
  <div class="levels">${LEVELS.map(l=>`<button class="chip" data-lv="${l.id}" aria-pressed="${l.id===S.level}">${l.name}</button>`).join('')}</div>
  ${S.level==='b'?'<div id="hskb"></div>':''}<div class="books" id="books"></div><div id="blist"></div><div class="home-foot"><button class="btn sm" id="refs-btn">📚 Tài liệu tham khảo</button></div>`;
  if(S.level==='b'){const hb=$('#hskb');loadHSK().then(()=>{if(!hb.isConnected)return;hb.innerHTML=hskBanner();wireBanner(hb)});hb.innerHTML=hskBanner();wireBanner(hb)}
  $('#refs-btn').onclick=()=>renderHSK('ref');
  app.querySelectorAll('[data-lv]').forEach(b=>b.onclick=()=>{S.level=b.dataset.lv;S.book=null;renderHome()});
  const wrap=$('#books');
  for(const n of lv.books){
    const bk=lv.id+n;const data=await loadBook(bk);
    if (!wrap.isConnected) return;
    const el=h(`<button class="book" ${data?'':'disabled'}><span class="n">${NUMZH[n]}</span><span class="t">${lv.name} – Quyển ${n}</span><span class="s">${data?data.filter(L=>L.num).length+' bài'+(data.some(L=>!L.num)?' + mở đầu':''):'Đang biên soạn'}</span>${data?`<span class="bar"><i style="width:${bookPct(bk,data)}%"></i></span>`:''}</button>`);
    if(data)el.onclick=()=>{S.book=bk;renderBookList()};
    wrap.appendChild(el);
  }
  if(!S.book){const first=lv.books.map(n=>lv.id+n).find(b=>S.books[b]);if(first)S.book=first}
  if(S.book&&S.book[0]===S.level)renderBookList();
}
function renderBookList(){
  const bk=S.book,data=S.books[bk];if(!data)return;
  const lv=LEVELS.find(l=>l.id===bk[0]);
  document.querySelectorAll('.book').forEach((b,i)=>b.classList.toggle('sel',lv.id+lv.books[i]===bk));
  $('#blist').innerHTML=`<div class="sec-h" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><span style="flex:1">${lv.name} – Quyển ${bk.slice(1)}</span><button class="btn sm" id="gloss">${IC.cards}Từ vựng cả quyển</button></div><div class="lessons">${data.map((L,i)=>{const p=prog[lkey(bk,L.num)];const pct=lessonPct(bk,L);return `<button class="lrow" data-i="${i}"><span class="lnum">${L.num?`Bài<b>${L.num}</b>`:`Mở<b>đầu</b>`}</span><span class="ltit"><span class="han">${esc(L.zh)}</span><br><span class="vi">${esc(L.vi)}</span></span><span class="lmeta">${p&&p.test!=null?`<span class="score">${p.test}%</span><br>`:''}<span>${pct}% đã học</span></span></button>`}).join('')}</div>`;
  $('#blist').querySelectorAll('.lrow').forEach(b=>b.onclick=()=>navigateToLesson(bk,+b.dataset.i));
  $('#gloss').onclick=()=>glossary(bk);
}

/* ---------- views: lesson ---------- */
async function openLesson(bk,i){
  stopAudio();S.book=bk;S.lesson=S.books[bk][i];S.li=i;S.view='lesson';
  const L=S.lesson;const lv=LEVELS.find(l=>l.id===bk[0]);
  $('#crumb').textContent=`${lv.name} ${bk.slice(1)} › ${L.num?'Bài '+L.num:'Mở đầu'}`;
  loadChars(bk);
  const app=$('#app');window.scrollTo(0,0);
  const p=P(bk,L.num);
  app.innerHTML=`<section class="lhead"><div class="grid" data-ch="${esc(hanOnly(L.zh)[0]||'')}">${esc(hanOnly(L.zh)[0]||'')}</div><div><div class="eyebrow">${L.num?`Bài ${L.num} · 第${NUMZH[L.num]||L.num}课`:'Phần mở đầu'}</div><h1>${esc(L.zh)}</h1><div class="py xp">${esc(L.py)}</div><div class="vi">${esc(L.vi)}</div></div></section>
  <div class="goals"><b>Mục tiêu bài học</b><ul>${L.goals.map(g=>`<li>${md(g)}</li>`).join('')}</ul></div>
  <div class="actions"><button class="btn pri" id="go-auto">${IC.auto}Học tự động</button>${L.num?`<button class="btn" id="go-test">${IC.test}Kiểm tra cuối bài${p.test!=null?` · ${p.test}%`:''}</button><button class="btn" id="go-cards">${IC.cards}Thẻ từ vựng</button>`:''}</div>
  <nav class="toc" aria-label="Mục lục bài">${L.blocks.map((b,bi)=>`<button class="chip ${p.done[bi]?'done':''}" data-go="${bi}">${esc(shortTitle(b))}</button>`).join('')}</nav>
  <div id="blocks"></div>
  <div class="actions" style="justify-content:space-between;margin-top:20px">${i>0?`<button class="btn" id="prev-l">← Bài ${S.books[bk][i-1].num}</button>`:'<span></span>'}${i<S.books[bk].length-1?`<button class="btn pri" id="next-l">Bài ${S.books[bk][i+1].num} →</button>`:''}</div>`;
  paintGrids(app.querySelector('.lhead'),bk);
  $('#go-auto').onclick=()=>autoMode();
  if($('#go-test'))$('#go-test').onclick=()=>finalTest();
  if($('#go-cards'))$('#go-cards').onclick=()=>flashcards(allWords(L));
  if($('#prev-l'))$('#prev-l').onclick=()=>navigateToLesson(bk,i-1);
  if($('#next-l'))$('#next-l').onclick=()=>navigateToLesson(bk,i+1);
  app.querySelectorAll('[data-go]').forEach(c=>c.onclick=()=>document.querySelector(`[data-bi="${c.dataset.go}"]`).scrollIntoView({behavior:'smooth'}));
  const host=$('#blocks');
  L.blocks.forEach((b,bi)=>{const el=renderBlock(b,bi);if(el)host.appendChild(el)});
  // passive blocks count as studied once read
  const passive=new Set(['grammar','table','culture','radicals','vocab','task']);
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){const bi=+e.target.dataset.bi;if(passive.has(L.blocks[bi].type)){setTimeout(()=>{if(e.target.isConnected)markDone(bi)},2500)}io.unobserve(e.target)}}),{threshold:.6});
  host.querySelectorAll('.blk').forEach(b=>io.observe(b));
  tagLessonVocab(host);
  gamesHub(bk,L,host);
}
function shortTitle(b){return b.title.replace(/^Bài tập \d+\.\s*/,'BT: ').replace(/^Luyện tập:\s*/,'LT: ').replace(/^Ngữ pháp \d+\.\s*/,'NP: ').slice(0,34)}
function allWords(L){const w=[];L.blocks.forEach(b=>{if(b.type==='vocab'){b.words.forEach(x=>w.push({zh:x[0],py:x[1],pos:x[2],vi:x[3]}));(b.proper||[]).forEach(x=>w.push({zh:x[0],py:x[1],vi:x[2],proper:1}))}});return w}
function blk(b,bi,inner,tools=''){
  const p=P(S.book,S.lesson.num);
  const el=h(`<section class="blk" data-bi="${bi}" id="b${bi}"><div class="blk-h"><span class="tick ${p.done[bi]?'on':''}">${p.done[bi]?IC.check:''}</span><h2>${esc(b.title)}</h2><span class="kind">${KIND[b.type]||''}</span>${b.track?`<span class="kind">🎧 ${b.track}</span>`:''}</div>${tools?`<div class="tools">${tools}</div>`:''}<div class="body"></div></section>`);
  const body=el.querySelector('.body');if(typeof inner==='string')body.innerHTML=inner;else if(inner)body.appendChild(inner);
  return el;
}
function strokeSVG(d){return d&&d.strokes?`<svg class="hz" viewBox="0 0 1024 1024" aria-hidden="true"><g transform="translate(0,900) scale(1,-1)">${d.strokes.map(p=>`<path d="${p}"/>`).join('')}</g></svg>`:''}
async function paintGrids(root,bk){const cd=await loadChars(bk||S.book);root.querySelectorAll('.grid[data-ch]').forEach(g=>{const d=cd[g.dataset.ch];if(d&&!g.querySelector('.hz')){g.setAttribute('aria-label',g.dataset.ch);g.innerHTML=strokeSVG(d)}})}
const segBtn=()=>`<button class="mini" aria-label="Nghe câu này (ghi âm gốc)">${IC.spk}</button>`;
const ttsBtn=(t)=>`<button class="mini tts" data-say="${esc(t)}" aria-label="Đọc">${IC.spk}</button>`;
document.addEventListener('click',e=>{const b=e.target.closest('[data-say]');if(b){e.stopPropagation();say(b.dataset.say)}});

function renderBlock(b,bi){
  const f=R[b.type];if(!f)return null;return f(b,bi);
}
const R={};
/* dialog */
R.dialog=(b,bi)=>{
  const speakers=[...new Set(b.lines.map(l=>l.s).filter(Boolean))];
  const tools=`<button class="btn sm pri" data-act="all">${IC.play}Nghe cả bài</button>${b.seg?`<button class="btn sm" data-act="shadow">${IC.mic}Nghe – nói theo từng câu</button>${speakers.length>1?speakers.map(s=>`<button class="btn sm" data-act="role" data-role="${esc(s)}">Đóng vai ${esc(s)}</button>`).join(''):''}`:''}`;
  const el=blk(b,bi,`<div class="dl">${b.lines.map((l,i)=>`<div class="ln" data-i="${i}"><span class="sp">${esc(l.s||'')}</span><div><div class="py xp">${esc(l.py)}</div><div class="zh">${esc(l.zh)}</div><div class="vi xv">${esc(l.vi||'')}</div></div>${b.seg?segBtn():ttsBtn(l.zh)}</div>`).join('')}</div><div class="coach" hidden></div>`,tools);
  wireDialog(el,b,bi);return el;
};
function wireDialog(el,b,bi){
  const lines=[...el.querySelectorAll('.ln')];const coach=el.querySelector('.coach');
  const hlobj=b.seg?{seg:b.seg,els:lines}:null;
  let token=0;
  const stop=()=>{token++;coach.hidden=true;lines.forEach(x=>x.classList.remove('you','on'))};
  el.querySelector('[data-act="all"]').onclick=()=>{stop();playTrack(b.track,{title:b.title,hl:hlobj});endCb=()=>markDone(bi)};
  lines.forEach((ln,i)=>ln.onclick=()=>{stop();if(b.seg)playTrack(b.track,{title:b.title,seg:b.seg[i],hl:hlobj});else say(b.lines[i].zh)});
  const runner=async(role)=>{
    stop();const my=++token;
    for(let i=0;i<b.lines.length;i++){
      if(my!==token)return;
      const mine=role&&b.lines[i].s===role;
      lines[i].scrollIntoView({block:'nearest',behavior:'smooth'});
      const d=(b.seg[i][1]-b.seg[i][0])/RATES[rateI];
      if(mine){
        lines.forEach(x=>x.classList.remove('on'));lines[i].classList.add('you');
        coach.hidden=false;coach.innerHTML=`<span class="ring"></span>Đến lượt bạn: hãy nói câu của vai ${esc(role)}`;
        await sleep(d*1000*1.7+1200);lines[i].classList.remove('you');
        if(my!==token)return;
        coach.innerHTML='<span class="ring"></span>Nghe lại câu mẫu…';
        await new Promise(r=>playTrack(b.track,{title:b.title,seg:b.seg[i],hl:hlobj,onEnd:r}));
      }else{
        coach.hidden=role?false:true;if(role)coach.innerHTML='<span class="ring"></span>Nghe…';
        await new Promise(r=>playTrack(b.track,{title:b.title,seg:b.seg[i],hl:hlobj,onEnd:r}));
        if(!role){if(my!==token)return;lines[i].classList.add('you');coach.hidden=false;coach.innerHTML='<span class="ring"></span>Nhắc lại câu vừa nghe';await sleep(d*1000*1.6+900);lines[i].classList.remove('you')}
      }
    }
    if(my===token){coach.hidden=false;coach.innerHTML='Hoàn thành! Bạn có thể luyện lại hoặc đổi vai.';markDone(bi)}
  };
  const sh=el.querySelector('[data-act="shadow"]');if(sh)sh.onclick=()=>runner(null);
  el.querySelectorAll('[data-act="role"]').forEach(x=>x.onclick=()=>runner(x.dataset.role));
}
/* vocab */
R.vocab=(b,bi)=>{
  const row=(w,proper)=>`<div class="vw"><span class="han">${esc(w[0])}</span><span class="m"><span class="py" style="font-size:16px">${esc(w[1])}</span>${!proper&&w[2]?`<span class="pos">${esc(w[2])}</span>`:''}<br><span class="vi">${esc(proper?w[2]:w[3])}</span></span>${ttsBtn(w[0])}</div>`;
  const el=blk(b,bi,`<div class="voc">${b.words.map(w=>row(w)).join('')}</div>${b.proper&&b.proper.length?`<div class="sub-h">Danh từ riêng</div><div class="voc">${b.proper.map(w=>row(w,1)).join('')}</div>`:''}`,`<button class="btn sm" data-act="quiz">Che nghĩa để tự kiểm tra</button><button class="btn sm" data-act="cards">${IC.cards}Thẻ ghi nhớ</button>`);
  el.querySelector('[data-act="quiz"]').onclick=e=>{const on=!el.querySelector('.voc').classList.contains('quiz');el.querySelectorAll('.voc').forEach(v=>v.classList.toggle('quiz',on));e.target.textContent=on?'Hiện lại nghĩa':'Che nghĩa để tự kiểm tra'};
  el.addEventListener('click',e=>{const v=e.target.closest('.voc.quiz .vi');if(v)v.classList.toggle('peek')});
  el.querySelector('[data-act="cards"]').onclick=()=>flashcards([...b.words.map(x=>({zh:x[0],py:x[1],pos:x[2],vi:x[3]})),...(b.proper||[]).map(x=>({zh:x[0],py:x[1],vi:x[2]}))]);
  return el;
};
/* grammar */
R.grammar=(b,bi)=>blk(b,bi,`<div class="prose">${b.body.map(p=>`<p>${md(p)}</p>`).join('')}</div>${b.examples?`<div class="ex">${b.examples.map(x=>`<div class="exi"><div class="zh">${esc(x.zh)} ${ttsBtn(x.zh)}</div><div class="py xp">${esc(x.py)}</div><div class="vi xv">${esc(x.vi)}</div></div>`).join('')}</div>`:''}`);
R.table=(b,bi)=>blk(b,bi,`<div class="tbl-w"><table class="t">${b.head?`<tr>${b.head.map(x=>`<th>${esc(x)}</th>`).join('')}</tr>`:''}${b.rows.map(r=>`<tr>${r.map(x=>{const t=String(x).trim();const ok=/[\u3400-\u9fff]/.test(t)||/^[a-zü]*[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ][a-zü]*$/i.test(t);return ok?`<td class="tap" data-say="${esc(t)}">${esc(x)}</td>`:`<td>${esc(x)}</td>`}).join('')}</tr>`).join('')}</table></div>${b.note?`<p class="note">${md(b.note)}</p>`:''}`);
R.culture=(b,bi)=>blk(b,bi,`<div class="prose culture">${b.paras.map(p=>`<p>${md(p)}</p>`).join('')}</div>`);
R.task=(b,bi)=>{const p=P(S.book,S.lesson.num);const st=(p.task||{})[bi]||{};const el=blk(b,bi,`<ul class="tasks">${b.items.map((t,i)=>`<li><label><input type="checkbox" id="t${bi}-${i}" ${st[i]?'checked':''}><span>${md(t)}</span></label></li>`).join('')}</ul>`);el.addEventListener('change',e=>{const i=+e.target.id.split('-')[1];p.task=p.task||{};p.task[bi]=p.task[bi]||{};p.task[bi][i]=e.target.checked;saveProg()});return el};
R.radicals=(b,bi)=>blk(b,bi,`<div class="rads">${b.items.map(r=>`<div class="rad"><div class="grid">${esc(r.r.replace(/\(.*\)|（.*）/,''))}</div><div><b class="han">${esc(r.r)}</b> · <span class="py">${esc(r.name)}</span><div>${esc(r.vi)}</div><div class="note han">${esc(r.ex)}</div></div></div>`).join('')}</div>`);
/* repeat */
R.repeat=(b,bi)=>{
  const cls=b.cols===2?'c2':(b.items.some(x=>x.zh&&hanOnly(x.zh).length>5)?'wide':'');
  const el=blk(b,bi,`<div class="rp ${cls}">${b.items.map((x,i)=>`<button class="ri" data-i="${i}">${x.zh?`<div class="py xp">${esc(x.py)}</div><div class="zh">${esc(x.zh)}</div>`:`<div class="pyb">${esc(x.py)}</div>`}${x.vi?`<div class="vi xv">${esc(x.vi)}</div>`:''}</button>`).join('')}</div>`,b.track?`<button class="btn sm pri" data-act="all">${IC.play}Nghe cả bài</button>${b.seg?`<button class="btn sm" data-act="shadow">${IC.mic}Nghe – nhắc lại từng mục</button>`:''}`:`<span class="note tts">Bấm vào từng mục để nghe giọng đọc máy.</span>`);
  const items=[...el.querySelectorAll('.ri')];const hlobj=b.seg?{seg:b.seg,els:items}:null;let token=0;
  if(b.track){el.querySelector('[data-act="all"]').onclick=()=>{token++;playTrack(b.track,{title:b.title,hl:hlobj});endCb=()=>markDone(bi)}}
  items.forEach((it,i)=>it.onclick=()=>{token++;if(b.seg)playTrack(b.track,{title:b.title,seg:b.seg[i],hl:hlobj});else{say(b.items[i].zh||b.items[i].py);if(!b.track)markDone(bi)}});
  const sh=el.querySelector('[data-act="shadow"]');
  if(sh)sh.onclick=async()=>{const my=++token;for(let i=0;i<items.length;i++){if(my!==token)return;items[i].scrollIntoView({block:'nearest',behavior:'smooth'});await new Promise(r=>playTrack(b.track,{title:b.title,seg:b.seg[i],hl:hlobj,onEnd:r}));items[i].classList.add('on');await sleep(((b.seg[i][1]-b.seg[i][0])*1.5+0.8)*1000);items[i].classList.remove('on')}if(my===token)markDone(bi)};
  return el;
};
