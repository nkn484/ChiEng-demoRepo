// Existing learning behavior, isolated behind explicit dependency accessors.
export function createLesson(runtime){
/* ---------- views: home ---------- */
async function renderHome(){
  runtime.S.view='home';runtime.S.lesson=null;runtime.createAudioInstance.stopAudio();runtime.$('#crumb').textContent='';
  const app=runtime.$('#app');
  const lv=runtime.LEVELS.find(l=>l.id===runtime.S.level);
  app.innerHTML=`<section class="hero"><div><div class="eyebrow">Giáo trình ${runtime.esc(lv.zh)} · có file nghe</div><h1>Học tiếng phổ thông Trung Quốc theo từng bài</h1><p>Mỗi bài gồm bài khóa có file nghe gốc, từ mới, ngữ âm – ngữ pháp giải thích bằng tiếng Việt, bài tập nghe – nói – đọc – viết, tập viết chữ theo thứ tự nét và bài kiểm tra chấm điểm.</p></div><div class="big">学</div></section>
  <div class="levels">${runtime.LEVELS.map(l=>`<button class="chip" data-lv="${l.id}" aria-pressed="${l.id===runtime.S.level}">${l.name}</button>`).join('')}</div>
  ${runtime.S.level==='b'?'<div id="hskb"></div>':''}<div class="books" id="books"></div><div id="blist"></div><div class="home-foot"><button class="btn sm" id="refs-btn">📚 Tài liệu tham khảo</button></div>`;
  if(runtime.S.level==='b'){const hb=runtime.$('#hskb');runtime.loadHSK().then(()=>{if(!hb.isConnected)return;hb.innerHTML=runtime.hskBanner();runtime.wireBanner(hb)});hb.innerHTML=runtime.hskBanner();runtime.wireBanner(hb)}
  runtime.$('#refs-btn').onclick=()=>runtime.renderHSK('ref');
  app.querySelectorAll('[data-lv]').forEach(b=>b.onclick=()=>{runtime.S.level=b.dataset.lv;runtime.S.book=null;renderHome()});
  const wrap=runtime.$('#books');
  for(const n of lv.books){
    const bk=lv.id+n;const data=await runtime.loadBook(bk);
    const el=runtime.h(`<button class="book" ${data?'':'disabled'}><span class="n">${runtime.NUMZH[n]}</span><span class="t">${lv.name} – Quyển ${n}</span><span class="s">${data?data.filter(L=>L.num).length+' bài'+(data.some(L=>!L.num)?' + mở đầu':''):'Đang biên soạn'}</span>${data?`<span class="bar"><i style="width:${Math.round(data.reduce((s,L)=>s+runtime.lessonPct(bk,L),0)/data.length)}%"></i></span>`:''}</button>`);
    if(data)el.onclick=()=>{runtime.S.book=bk;renderBookList()};
    wrap.appendChild(el);
  }
  if(!runtime.S.book){const first=lv.books.map(n=>lv.id+n).find(b=>runtime.S.books[b]);if(first)runtime.S.book=first}
  if(runtime.S.book&&runtime.S.book[0]===runtime.S.level)renderBookList();
}
function renderBookList(){
  const bk=runtime.S.book,data=runtime.S.books[bk];if(!data)return;
  const lv=runtime.LEVELS.find(l=>l.id===bk[0]);
  document.querySelectorAll('.book').forEach((b,i)=>b.classList.toggle('sel',lv.id+lv.books[i]===bk));
  runtime.$('#blist').innerHTML=`<div class="sec-h" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><span style="flex:1">${lv.name} – Quyển ${bk.slice(1)}</span><button class="btn sm" id="gloss">${runtime.IC.cards}Từ vựng cả quyển</button></div><div class="lessons">${data.map((L,i)=>{const p=runtime.prog[runtime.lkey(bk,L.num)];const pct=runtime.lessonPct(bk,L);return `<button class="lrow" data-i="${i}"><span class="lnum">${L.num?`Bài<b>${L.num}</b>`:`Mở<b>đầu</b>`}</span><span class="ltit"><span class="han">${runtime.esc(L.zh)}</span><br><span class="vi">${runtime.esc(L.vi)}</span></span><span class="lmeta">${p&&p.test!=null?`<span class="score">${p.test}%</span><br>`:''}<span>${pct}% đã học</span></span></button>`}).join('')}</div>`;
  runtime.$('#blist').querySelectorAll('.lrow').forEach(b=>b.onclick=()=>openLesson(bk,+b.dataset.i));
  runtime.$('#gloss').onclick=()=>runtime.glossary(bk);
}

/* ---------- views: lesson ---------- */
async function openLesson(bk,i){
  runtime.createAudioInstance.stopAudio();runtime.S.book=bk;runtime.S.lesson=runtime.S.books[bk][i];runtime.S.li=i;runtime.S.view='lesson';
  const L=runtime.S.lesson;const lv=runtime.LEVELS.find(l=>l.id===bk[0]);
  runtime.$('#crumb').textContent=`${lv.name} ${bk.slice(1)} › ${L.num?'Bài '+L.num:'Mở đầu'}`;
  runtime.loadChars(bk);
  const app=runtime.$('#app');window.scrollTo(0,0);
  const p=runtime.P(bk,L.num);
  app.innerHTML=`<section class="lhead"><div class="grid" data-ch="${runtime.esc(runtime.hanOnly(L.zh)[0]||'')}">${runtime.esc(runtime.hanOnly(L.zh)[0]||'')}</div><div><div class="eyebrow">${L.num?`Bài ${L.num} · 第${runtime.NUMZH[L.num]||L.num}课`:'Phần mở đầu'}</div><h1>${runtime.esc(L.zh)}</h1><div class="py xp">${runtime.esc(L.py)}</div><div class="vi">${runtime.esc(L.vi)}</div></div></section>
  <div class="goals"><b>Mục tiêu bài học</b><ul>${L.goals.map(g=>`<li>${runtime.md(g)}</li>`).join('')}</ul></div>
  <div class="actions"><button class="btn pri" id="go-auto">${runtime.IC.auto}Học tự động</button>${L.num?`<button class="btn" id="go-test">${runtime.IC.test}Kiểm tra cuối bài${p.test!=null?` · ${p.test}%`:''}</button><button class="btn" id="go-cards">${runtime.IC.cards}Thẻ từ vựng</button>`:''}</div>
  <nav class="toc" aria-label="Mục lục bài">${L.blocks.map((b,bi)=>`<button class="chip ${p.done[bi]?'done':''}" data-go="${bi}">${runtime.esc(shortTitle(b))}</button>`).join('')}</nav>
  <div id="blocks"></div>
  <div class="actions" style="justify-content:space-between;margin-top:20px">${i>0?`<button class="btn" id="prev-l">← Bài ${runtime.S.books[bk][i-1].num}</button>`:'<span></span>'}${i<runtime.S.books[bk].length-1?`<button class="btn pri" id="next-l">Bài ${runtime.S.books[bk][i+1].num} →</button>`:''}</div>`;
  paintGrids(app.querySelector('.lhead'),bk);
  runtime.$('#go-auto').onclick=()=>runtime.autoMode();
  if(runtime.$('#go-test'))runtime.$('#go-test').onclick=()=>runtime.finalTest();
  if(runtime.$('#go-cards'))runtime.$('#go-cards').onclick=()=>runtime.flashcards(allWords(L));
  if(runtime.$('#prev-l'))runtime.$('#prev-l').onclick=()=>openLesson(bk,i-1);
  if(runtime.$('#next-l'))runtime.$('#next-l').onclick=()=>openLesson(bk,i+1);
  app.querySelectorAll('[data-go]').forEach(c=>c.onclick=()=>document.querySelector(`[data-bi="${c.dataset.go}"]`).scrollIntoView({behavior:'smooth'}));
  const host=runtime.$('#blocks');
  L.blocks.forEach((b,bi)=>{const el=renderBlock(b,bi);if(el)host.appendChild(el)});
  // passive blocks count as studied once read
  const passive=new Set(['grammar','table','culture','radicals','vocab','task']);
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){const bi=+e.target.dataset.bi;if(passive.has(L.blocks[bi].type)){setTimeout(()=>{if(e.target.isConnected)runtime.markDone(bi)},2500)}io.unobserve(e.target)}}),{threshold:.6});
  host.querySelectorAll('.blk').forEach(b=>io.observe(b));
  runtime.tagLessonVocab(host);
  runtime.gamesHub(bk,L,host);
}
function shortTitle(b){return b.title.replace(/^Bài tập \d+\.\s*/,'BT: ').replace(/^Luyện tập:\s*/,'LT: ').replace(/^Ngữ pháp \d+\.\s*/,'NP: ').slice(0,34)}
function allWords(L){const w=[];L.blocks.forEach(b=>{if(b.type==='vocab'){b.words.forEach(x=>w.push({zh:x[0],py:x[1],pos:x[2],vi:x[3]}));(b.proper||[]).forEach(x=>w.push({zh:x[0],py:x[1],vi:x[2],proper:1}))}});return w}
function blk(b,bi,inner,tools=''){
  const p=runtime.P(runtime.S.book,runtime.S.lesson.num);
  const el=runtime.h(`<section class="blk" data-bi="${bi}" id="b${bi}"><div class="blk-h"><span class="tick ${p.done[bi]?'on':''}">${p.done[bi]?runtime.IC.check:''}</span><h2>${runtime.esc(b.title)}</h2><span class="kind">${runtime.KIND[b.type]||''}</span>${b.track?`<span class="kind">🎧 ${b.track}</span>`:''}</div>${tools?`<div class="tools">${tools}</div>`:''}<div class="body"></div></section>`);
  const body=el.querySelector('.body');if(typeof inner==='string')body.innerHTML=inner;else if(inner)body.appendChild(inner);
  return el;
}
function strokeSVG(d){return d&&d.strokes?`<svg class="hz" viewBox="0 0 1024 1024" aria-hidden="true"><g transform="translate(0,900) scale(1,-1)">${d.strokes.map(p=>`<path d="${p}"/>`).join('')}</g></svg>`:''}
async function paintGrids(root,bk){const cd=await runtime.loadChars(bk||runtime.S.book);root.querySelectorAll('.grid[data-ch]').forEach(g=>{const d=cd[g.dataset.ch];if(d&&!g.querySelector('.hz')){g.setAttribute('role','img');g.setAttribute('aria-label',g.dataset.ch);g.innerHTML=strokeSVG(d)}})}
const segBtn=()=>`<button class="mini" aria-label="Nghe câu này (ghi âm gốc)">${runtime.IC.spk}</button>`;
const ttsBtn=(t)=>`<button class="mini tts" data-say="${runtime.esc(t)}" aria-label="Đọc">${runtime.IC.spk}</button>`;
document.addEventListener('click',e=>{const b=e.target.closest('[data-say]');if(b){e.stopPropagation();runtime.say(b.dataset.say)}});

function renderBlock(b,bi){
  const f=R[b.type];if(!f)return null;return f(b,bi);
}
const R={};

return {get renderHome(){return renderHome},get openLesson(){return openLesson},get allWords(){return allWords},get blk(){return blk},get paintGrids(){return paintGrids},get segBtn(){return segBtn},get ttsBtn(){return ttsBtn},get R(){return R}};
}
