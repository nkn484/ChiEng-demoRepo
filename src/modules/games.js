// Migrated domain with explicit runtime dependencies; no global state.
export function createGames(runtime) {
/* GM-JS-START */
/* ---------- games: 玩中学 (learn by playing) ---------- */
const GM={data:{}};
const GSTAR='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6 6.5.8-4.8 4.5 1.2 6.5L12 17.3l-5.8 3.1 1.2-6.5L2.6 9.4l6.5-.8z"/></svg>';
const GHEART='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5l-1.3-1.2C5.6 14.7 2.5 11.9 2.5 8.4 2.5 5.6 4.7 3.5 7.4 3.5c1.6 0 3.2.8 4.6 2.2 1.4-1.4 3-2.2 4.6-2.2 2.7 0 4.9 2.1 4.9 4.9 0 3.5-3.1 6.3-8.2 10.9z"/></svg>';
const GAMES=[
 {id:'mem',seal:'记',c:'--gm-2',name:'Lật thẻ ghép đôi',desc:'Lật hai thẻ, ghép chữ Hán với nghĩa tiếng Việt.',tag:'Từ mới',ok:x=>x.words.length>=4},
 {id:'bal',seal:'飞',c:'--gm-1',name:'Bóng bay chữ Hán',desc:'Đọc nghĩa hoặc nghe từ, chạm đúng quả bóng trước khi nó bay mất.',tag:'Từ mới · Nghe',ok:x=>x.words.length>=4},
 {id:'tone',seal:'声',c:'--gm-3',name:'Bắt thanh điệu',desc:'Nghe giọng bản ngữ, chọn phiên âm đúng thanh.',tag:'Phát âm',ok:x=>gToneWords(x.words).length>=4},
 {id:'tf',seal:'对',c:'--gm-6',name:'Đúng hay sai?',desc:'45 giây phản xạ: từ và nghĩa này có khớp không?',tag:'Từ mới',ok:x=>x.words.length>=4},
 {id:'build',seal:'句',c:'--gm-5',name:'Xếp câu',desc:'Xếp các mảnh thành câu đúng trật tự ngữ pháp.',tag:'Ngữ pháp',ok:x=>x.gd.s.length>=3},
 {id:'cloze',seal:'填',c:'--gm-4',name:'Điền từ nhanh',desc:'Chọn từ còn thiếu trong câu trước khi hết giờ.',tag:'Ngữ pháp · Từ vựng',ok:x=>x.gd.c.length>=4}
];
async function loadGames(bk){if(GM.data[bk]!==undefined)return GM.data[bk];try{const r=await fetch(`data/games-${bk}.json`);GM.data[bk]=r.ok?await r.json():{}}catch(e){GM.data[bk]={}}return GM.data[bk]}
const gRec=()=>runtime.store.get('games',{});
function gSave(k,score,stars){const r=gRec();const o=r[k]||{b:0,s:0,n:0};const rec=score>o.b;o.b=Math.max(o.b,score);o.s=Math.max(o.s,stars);o.n++;r[k]=o;runtime.store.set('games',r);return rec}
const shortVi=v=>{v=String(v||'');let s=v.replace(/（[^）]*）|\([^)]*\)/g,'').split(/[;；]/)[0];const c=s.replace(/[\s,，:：–—\-]*[\u3400-\u9fff].*$/,'');if(c.trim())s=c;return s.replace(/\s+/g,' ').trim()||v};
function gWordList(L){const out=[],seen=new Set();runtime.allWords(L).forEach(w=>{if(w.proper)return;const z=String(w.zh||'').trim();if(!z||seen.has(z)||/[…_／/]/.test(z)||!w.vi)return;const n=runtime.hanOnly(z).length;if(n<1||n>6||n!==z.length)return;seen.add(z);out.push({zh:z,py:w.py||'',vi:w.vi,sv:shortVi(w.vi),pos:w.pos||''})});return out}
function gWords(bk,L,min){const out=gWordList(L);const ls=runtime.S.books[bk]||[];let i=ls.indexOf(L);const have=new Set(out.map(w=>w.zh));for(let k=i-1;k>=0&&out.length<min;k--){for(const w of gWordList(ls[k])){if(out.length>=min)break;if(!have.has(w.zh)){have.add(w.zh);out.push({...w,rev:1})}}}return out}
function gPool(bk){const all=[],seen=new Set();(runtime.S.books[bk]||[]).forEach(L=>gWordList(L).forEach(w=>{if(!seen.has(w.zh)){seen.add(w.zh);all.push(w)}}));return all}
function gToneWords(ws){return ws.filter(w=>/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/.test(w.py)&&!/[…\/]/.test(w.py))}
function gDistract(t,pool,n,extra){const sameLen=y=>runtime.hanOnly(y.zh).length===runtime.hanOnly(t.zh).length;const ok=y=>y.zh!==t.zh&&y.sv!==t.sv&&(!extra||extra(y));let c=runtime.shuffle(pool.filter(y=>ok(y)&&sameLen(y)));if(c.length<n)c=c.concat(runtime.shuffle(pool.filter(y=>ok(y)&&!sameLen(y))));const out=[],used=new Set();for(const y of c){if(out.length>=n)break;if(used.has(y.zh))continue;used.add(y.zh);out.push(y)}return out}
function sfx(k){if(runtime.prefs.sfx===false)return;try{const ac=runtime.AC();if(ac.state==='suspended')ac.resume();const t=ac.currentTime+.01;
  const tone=(f,st,d,type,v)=>{const o=ac.createOscillator(),g=ac.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t+st);g.gain.setValueAtTime(0.0001,t+st);g.gain.exponentialRampToValueAtTime(v||.13,t+st+.012);g.gain.exponentialRampToValueAtTime(.0001,t+st+d);o.connect(g);g.connect(ac.destination);o.start(t+st);o.stop(t+st+d+.03)};
  if(k==='ok'){tone(784,0,.12);tone(1175,.08,.18)}
  else if(k==='bad'){tone(233,0,.2,'triangle',.16);tone(185,.09,.24,'triangle',.14)}
  else if(k==='pop'){tone(1400,0,.05,'square',.05);tone(700,.02,.09,'triangle',.1)}
  else if(k==='flip'){tone(520,0,.05,'triangle',.06)}
  else if(k==='win'){[523,659,784,1047].forEach((f,i)=>tone(f,i*.1,.28,'sine',.12))}
  else if(k==='end'){[392,330,262].forEach((f,i)=>tone(f,i*.12,.25,'triangle',.1))}
 }catch(e){}}
function gStarsHTML(n,cls){return `<span class="${cls||'gm-stars'}" aria-label="${n}/3 sao">${[0,1,2].map(i=>GSTAR.replace('<svg',`<svg class="${i<n?'on':''}"`)).join('')}</span>`}

/* ---- hub inside the lesson page ---- */
async function gamesHub(bk,L,host){
  if(!L||!L.num)return;
  const all=await loadGames(bk);if(runtime.S.lesson!==L||!host.isConnected)return;
  const gd=all[L.num]||{s:[],c:[]};gd.s=gd.s||[];gd.c=gd.c||[];
  const ctx={bk,L,n:L.num,words:gWords(bk,L,8),gd,pool:gPool(bk)};
  const avail=GAMES.filter(g=>g.ok(ctx));if(!avail.length)return;
  const old=document.getElementById('games');if(old)old.remove();
  const sec=runtime.h(`<section class="blk gm-hub" id="games" aria-labelledby="gm-h"><div class="gm-head"><div><h2 id="gm-h">Góc trò chơi<span class="zh">玩中学</span></h2><p class="gm-lead">Chơi mà học: ôn từ mới và mẫu câu của chính bài này. Mỗi lượt chơi chỉ 1–2 phút, đạt càng nhiều sao càng nhớ lâu.</p></div><div class="gm-meta"><span class="gm-total"></span><button class="btn sm" data-sfx></button></div></div><div class="gm-grid"></div></section>`);
  const grid=sec.querySelector('.gm-grid');
  const paint=()=>{const r=gRec();let tot=0;grid.innerHTML='';let firstNew=true;
    avail.forEach(g=>{const o=r[`${bk}.${L.num}.${g.id}`];tot+=o?o.s:0;const isNew=!o&&firstNew;if(!o)firstNew=false;
      const c=runtime.h(`<button class="gm-card" style="--gc:var(${g.c})" data-g="${g.id}"><span class="gm-seal" aria-hidden="true">${g.seal}</span><span class="nm">${runtime.esc(g.name)}</span><span class="ds">${runtime.esc(g.desc)}</span><span class="ft"><span class="gm-tag">${runtime.esc(g.tag)}</span>${o?gStarsHTML(o.s)+`<span class="gm-best">Kỷ lục ${o.b}</span>`:isNew?'<span class="gm-new">Chơi thử</span>':gStarsHTML(0)}</span></button>`);
      c.onclick=()=>startGame(g.id,ctx,paint);grid.appendChild(c)});
    sec.querySelector('.gm-total').innerHTML=`${GSTAR}${tot}/${avail.length*3} sao`;
    const sb=sec.querySelector('[data-sfx]');sb.textContent=runtime.prefs.sfx===false?'Âm hiệu: Tắt':'Âm hiệu: Bật';sb.setAttribute('aria-pressed',runtime.prefs.sfx!==false)};
  sec.querySelector('[data-sfx]').onclick=()=>{runtime.prefs.sfx=runtime.prefs.sfx===false;runtime.store.set('prefs',runtime.prefs);paint();sfx('ok')};
  paint();host.appendChild(sec);
  const act=document.querySelector('#app .actions');
  if(act&&!act.querySelector('#go-games')){const b=runtime.h(`<button class="btn" id="go-games"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="7" width="19" height="11" rx="5.5"/><path d="M7 11v3M5.5 12.5h3"/><circle cx="15.5" cy="11.5" r="1" fill="currentColor"/><circle cx="17.5" cy="13.5" r="1" fill="currentColor"/></svg>Trò chơi</button>`);b.onclick=()=>sec.scrollIntoView({behavior:'smooth'});act.appendChild(b)}
  const toc=document.querySelector('#app .toc');
  if(toc&&!toc.querySelector('[data-games]')){const c=runtime.h('<button class="chip" data-games>Trò chơi</button>');c.onclick=()=>sec.scrollIntoView({behavior:'smooth'});toc.appendChild(c)}
}

/* ---- shared game frame ---- */
function gShell(g,ctx,onDone){
  const ov=runtime.overlay(`${g.name} · Bài ${ctx.n}`);ov.classList.add('gm-ov');
  const G={g,ctx,ov,alive:true,score:0,combo:0,right:0,total:0,miss:[],tm:[],kd:null,onDone};
  ov.onclose=()=>{G.alive=false;G.tm.forEach(clearTimeout);cancelAnimationFrame(G.raf);if(G.kd)document.removeEventListener('keydown',G.kd);onDone&&onDone()};
  G.later=(f,ms)=>{const id=setTimeout(()=>{if(G.alive)f()},ms);G.tm.push(id);return id};
  G.key=f=>{if(G.kd)document.removeEventListener('keydown',G.kd);G.kd=e=>{if(!G.alive||e.metaKey||e.ctrlKey||e.altKey)return;f(e)};document.addEventListener('keydown',G.kd)};
  ov.stage.innerHTML=`<div class="gm"><div class="gm-hud"><span class="sc"><small>Điểm</small><b>0</b></span><span class="cb" aria-live="polite"></span><span class="rt"></span></div><div class="gm-play"></div></div>`;
  G.play=ov.stage.querySelector('.gm-play');G.rt=ov.stage.querySelector('.rt');G.cb=ov.stage.querySelector('.cb');G.scEl=ov.stage.querySelector('.sc b');
  G.add=(p)=>{G.score+=p;G.scEl.textContent=G.score};
  G.hit=(base)=>{G.combo++;G.right++;const bonus=G.combo>=3?Math.min(5,G.combo-1)*10:0;G.add(base+bonus);G.cb.textContent=G.combo>=3?`Chuỗi ×${G.combo}`:'';G.cb.classList.toggle('on',G.combo>=3);sfx('ok')};
  G.fail=(item)=>{G.combo=0;G.cb.classList.remove('on');if(item)G.miss.push(item);sfx('bad')};
  G.prog=(i,n)=>{ov.bar.style.width=(Math.min(1,i/n)*100)+'%'};
  ov.bot.innerHTML='';
  return G;
}
function gTimer(G,host,secs,onEnd,onTick){
  const bar=runtime.h('<div class="gm-tbar" role="progressbar" aria-label="Thời gian"><i></i></div>');host.prepend(bar);const fill=bar.firstChild;
  const t0=performance.now();let stopped=false;
  const step=()=>{if(stopped||!G.alive)return;const el=(performance.now()-t0)/1000;const f=Math.max(0,1-el/secs);fill.style.transform=`scaleX(${f})`;bar.classList.toggle('low',f<.3);onTick&&onTick(secs-el);if(f<=0){stopped=true;onEnd();return}G.raf=requestAnimationFrame(step)};
  G.raf=requestAnimationFrame(step);
  return {stop(){stopped=true;cancelAnimationFrame(G.raf);return Math.max(0,secs-(performance.now()-t0)/1000)},bar};
}
function gFinish(G,acc,extra){
  if(!G.alive)return;G.alive=false;G.tm.forEach(clearTimeout);cancelAnimationFrame(G.raf);if(G.kd)document.removeEventListener('keydown',G.kd);
  const {ctx,g,ov}=G;const stars=acc>=.9?3:acc>=.7?2:acc>=.4?1:0;
  window.dispatchEvent(new CustomEvent('chieng:record',{detail:{path:'/games',payload:{id:crypto.randomUUID(),game:g.id,score:Math.round(Math.max(0,Math.min(1,acc))*100)}}}));
  const rec=gSave(`${ctx.bk}.${ctx.n}.${g.id}`,G.score,stars);const best=(gRec()[`${ctx.bk}.${ctx.n}.${g.id}`]||{}).b||G.score;
  ov.bar.style.width='100%';sfx(stars>=2?'win':'end');
  const head=stars===3?['太棒了！','Xuất sắc!']:stars===2?['很好！','Rất tốt!']:stars===1?['加油！','Cố lên, chơi lại để thêm sao!']:['再来一次！','Chơi lại nhé, lần sau sẽ tốt hơn!'];
  const miss=[];const seen=new Set();G.miss.forEach(m=>{if(!seen.has(m.zh)){seen.add(m.zh);miss.push(m)}});
  ov.stage.innerHTML=`<div class="gm-res slide">${gStarsHTML(stars,'big-stars')}<div class="han">${head[0]}</div><h2>${head[1]}</h2>${rec&&G.score>0?'<span class="gm-rec">KỶ LỤC MỚI</span>':''}<div class="nums"><div><b>${G.score}</b><span>Điểm</span></div><div><b>${Math.round(acc*100)}%</b><span>Chính xác</span></div><div><b>${best}</b><span>Kỷ lục</span></div>${extra||''}</div>${miss.length?`<div class="gm-miss"><h3>Cần ôn lại (${miss.length})</h3>${miss.slice(0,12).map(m=>`<div class="row"><span class="han">${runtime.esc(m.zh)}</span><span class="m">${m.py?`<span class="py">${runtime.esc(m.py)}</span>`:''}${runtime.esc(m.vi||'')}</span>${runtime.ttsBtn(m.zh)}</div>`).join('')}</div>`:''}</div>`;
  ov.bot.innerHTML='';const again=runtime.h('<button class="btn pri">Chơi lại</button>'),back=runtime.h('<button class="btn">Chọn trò khác</button>');
  again.onclick=()=>{const d=G.onDone;G.onDone=null;ov.onclose=null;ov.close();d&&d();startGame(g.id,ctx,d)};back.onclick=()=>ov.close();ov.bot.append(back,again);
  ov.onclose=()=>{G.onDone&&G.onDone()};
  if(stars===3&&!matchMedia('(prefers-reduced-motion: reduce)').matches){const cf=runtime.h('<div class="gm-conf" aria-hidden="true"></div>');const cols=['--gm-1','--gm-2','--gm-3','--gm-4','--gm-5','--gm-6'];for(let i=0;i<46;i++){const p=document.createElement('i');p.style.left=(Math.random()*100)+'%';p.style.background=`var(${cols[i%6]})`;p.style.animationDelay=(Math.random()*.5)+'s';p.style.animationDuration=(1.4+Math.random()*1.2)+'s';cf.appendChild(p)}document.body.appendChild(cf);setTimeout(()=>cf.remove(),3200)}
  again.focus();
}
function startGame(id,ctx,onDone){const g=GAMES.find(x=>x.id===id);const G=gShell(g,ctx,onDone);({mem:gameMem,bal:gameBal,tone:gameTone,tf:gameTF,build:gameBuild,cloze:gameCloze})[id](G,ctx)}
const gHearts=(n,max)=>`<span class="hearts" aria-label="Còn ${n} mạng">${Array.from({length:max},(_,i)=>GHEART.replace('<svg',`<svg class="${i<n?'':'off'}"`)).join('')}</span>`;
const gSayBtn=(label)=>`<button class="gm-say" data-rep>${runtime.IC.spk}${label||'Nghe lại'}</button>`;

/* 1. memory pairs */
function gameMem(G,ctx){
  const pairs=Math.min(6,ctx.words.length);const ws=runtime.sample(ctx.words.slice(0,Math.max(pairs,ctx.words.filter(w=>!w.rev).length)),pairs);
  const cards=runtime.shuffle(ws.flatMap((w,i)=>[{i,t:'zh',w},{i,t:'vi',w}]));
  let open=[],done=0,moves=0,lock=false;const t0=performance.now();
  G.rt.innerHTML='<span class="mv">0 lượt</span> · <span class="tm">0:00</span>';
  const clock=setInterval(()=>{if(!G.alive){clearInterval(clock);return}G.rt.querySelector('.tm').textContent=runtime.fmt((performance.now()-t0)/1000)},500);
  G.play.innerHTML=`<p class="note" style="text-align:center;margin:0">Tìm ${pairs} cặp: chữ Hán ↔ nghĩa. Lật sai thì thẻ úp lại.</p><div class="mm-grid">${cards.map((c,k)=>`<button class="mm" data-k="${k}" aria-label="Thẻ ${k+1}, đang úp"><span class="mm-in"><span class="mm-f">汉</span><span class="mm-b">${c.t==='zh'?`<span><span class="han">${runtime.esc(c.w.zh)}</span><span class="py" hidden>${runtime.esc(c.w.py)}</span></span>`:`<span class="vi">${runtime.esc(c.w.sv)}</span>`}</span></span></button>`).join('')}</div>`;
  const els=[...G.play.querySelectorAll('.mm')];G.prog(0,pairs);
  els.forEach(el=>el.onclick=()=>{if(lock)return;const k=+el.dataset.k,c=cards[k];if(el.classList.contains('open')||el.classList.contains('done'))return;
    el.classList.add('open');el.setAttribute('aria-label',c.t==='zh'?c.w.zh:c.w.sv);sfx('flip');if(c.t==='zh')runtime.say(c.w.zh);open.push(k);
    if(open.length<2)return;moves++;G.rt.querySelector('.mv').textContent=moves+' lượt';const [a,b]=open;open=[];
    if(cards[a].i===cards[b].i){lock=true;G.later(()=>{[a,b].forEach(x=>{els[x].classList.remove('open');els[x].classList.add('done');const p=els[x].querySelector('.py');if(p)p.hidden=false});done++;G.hit(100);G.prog(done,pairs);lock=false;
        if(done===pairs){clearInterval(clock);const sec=(performance.now()-t0)/1000;G.add(Math.max(0,Math.round(120-sec)));const acc=Math.min(1,pairs/Math.max(moves,1)*1.35);G.later(()=>gFinish(G,acc,`<div><b>${moves}</b><span>Lượt lật</span></div><div><b>${runtime.fmt(sec)}</b><span>Thời gian</span></div>`),650)}},350)}
    else{lock=true;G.combo=0;G.cb.classList.remove('on');const w1=cards[a].w,w2=cards[b].w;G.later(()=>{[a,b].forEach(x=>{els[x].classList.add('miss')});sfx('bad')},250);G.later(()=>{[a,b].forEach(x=>{els[x].classList.remove('open','miss');els[x].setAttribute('aria-label','Thẻ đang úp')});lock=false},1050);
      if(G.miss.length<20){G.miss.push(w1);if(w2!==w1)G.miss.push(w2)}}
  });
}

/* 2. balloon pop */
function gameBal(G,ctx){
  const ROUNDS=10;let lives=3,round=0,dur=7.5;const base=ctx.words.filter(w=>!w.rev);const targets=[];
  while(targets.length<ROUNDS){targets.push(...runtime.shuffle(base.length>=4?base:ctx.words))}targets.length=ROUNDS;
  const wide=matchMedia('(min-width:600px)').matches;const N=wide?4:3;
  const colors=['#d4553b','#2a8aa0','#c48a12','#7b5cb8','#2c8a68','#c4466f'];
  G.play.innerHTML=`<div class="bl-prompt" aria-live="polite"></div><div class="bl-sky"><div class="ground"></div></div><p class="note" style="text-align:center;margin:0">Lượt chẵn đọc nghĩa, lượt lẻ nghe giọng đọc. Bóng đúng bay mất sẽ mất một mạng.</p>`;
  const sky=G.play.querySelector('.bl-sky'),pr=G.play.querySelector('.bl-prompt');
  const lifeUI=()=>{G.rt.innerHTML=gHearts(lives,3)};lifeUI();
  let balls=[],active=false,last=0,cur=null;
  const next=()=>{if(!G.alive)return;if(round>=ROUNDS||lives<=0){gFinish(G,G.right/ROUNDS,`<div><b>${lives}</b><span>Mạng còn lại</span></div>`);return}
    G.prog(round,ROUNDS);cur=targets[round];const mode=round%2?'audio':'vi';round++;
    pr.innerHTML=mode==='vi'?`<span class="mean">${runtime.esc(cur.sv)}</span>`:gSayBtn('Nghe từ');if(mode==='audio'){runtime.say(cur.zh);pr.querySelector('[data-rep]').onclick=()=>runtime.say(cur.zh)}
    sky.querySelectorAll('.bal,.bl-msg').forEach(e=>e.remove());
    const opts=runtime.shuffle([cur,...gDistract(cur,ctx.pool.length>=6?ctx.pool:ctx.words,N-1)]);
    const W=sky.clientWidth,H=sky.clientHeight,lane=W/opts.length;
    balls=opts.map((w,i)=>{const n=runtime.hanOnly(w.zh).length;const el=runtime.h(`<button class="bal" aria-label="${runtime.esc(w.zh)}"><span class="bb ${n>=4?'s4':n===3?'s3':''}" style="--bc:${colors[(round+i)%6]}">${runtime.esc(w.zh)}</span><span class="str"></span></button>`);sky.appendChild(el);
      const b={w,el,x:Math.max(4,Math.min(W-96,lane*i+lane/2-46+(Math.random()*20-10))),y:H+20+Math.random()*90,ph:Math.random()*6,dead:false,ok:w===cur};
      b.sp=(b.y+160)/dur;el.onclick=()=>tap(b);return b});
    active=true;last=performance.now();cancelAnimationFrame(G.raf);G.raf=requestAnimationFrame(loop)};
  const loop=(now)=>{if(!G.alive||!active)return;const dt=Math.min(.05,(now-last)/1000);last=now;
    for(const b of balls){if(b.dead)continue;b.y-=b.sp*dt;const sx=Math.sin(now/650+b.ph)*9;b.el.style.transform=`translate(${b.x+sx}px,${b.y}px)`;
      if(b.y<-160){b.dead=true;if(b.ok){escape();return}}}
    G.raf=requestAnimationFrame(loop)};
  const reveal=(w,txt)=>{const m=runtime.h(`<div class="bl-msg">${txt}<div class="han">${runtime.esc(w.zh)}</div><div class="py">${runtime.esc(w.py)} · ${runtime.esc(w.sv)}</div></div>`);sky.appendChild(m)};
  const escape=()=>{active=false;lives--;lifeUI();G.fail(cur);reveal(cur,'Bóng đúng đã bay mất!');runtime.say(cur.zh);G.later(next,1700)};
  const tap=(b)=>{if(!active||b.dead)return;
    if(b.ok){active=false;b.el.classList.add('pop');sfx('pop');G.hit(100);dur=Math.max(4.2,dur-.35);runtime.say(cur.zh);balls.forEach(x=>{if(x!==b)x.el.style.opacity='.35'});G.later(next,900)}
    else{b.dead=true;b.el.classList.add('bad');lives--;lifeUI();G.fail(cur);if(lives<=0){active=false;reveal(cur,'Đáp án đúng');G.later(next,1600)}}};
  G.key(e=>{const k=+e.key;if(k>=1&&k<=balls.length&&active){const s=[...balls].sort((a,b)=>a.x-b.x);tap(s[k-1])}});
  G.later(next,350);
}

/* 3. tone catcher */
function gameTone(G,ctx){
  const pool=gToneWords(ctx.words);const N=Math.min(8,pool.length);const qs=runtime.sample(pool,N);let i=0;
  const draw=()=>{if(!G.alive)return;if(i>=N){gFinish(G,G.right/N);return}G.prog(i,N);const w=qs[i];
    const alts=runtime.pyAlts(w.py).filter(p=>p!==w.py);const opts=runtime.shuffle([w.py,...alts.slice(0,3)]);
    G.rt.textContent=`${i+1}/${N}`;
    G.play.innerHTML=`<div class="gm-q gm-in"><div class="han">${runtime.esc(w.zh)}</div><div class="sub">${runtime.esc(w.sv)}</div></div><div style="text-align:center">${gSayBtn()}</div><div class="gm-opts">${opts.map((p,k)=>`<button class="gm-opt" data-p="${runtime.esc(p)}"><span class="k">${k+1}</span><span class="pyf">${runtime.esc(p)}</span></button>`).join('')}</div><div class="gm-fb" aria-live="polite"></div>`;
    G.play.querySelector('[data-rep]').onclick=()=>runtime.say(w.zh);runtime.say(w.zh);
    let done=false;const tmr=gTimer(G,G.play,10,()=>answer(null));
    const answer=(btn)=>{if(done)return;done=true;const left=tmr.stop();const right=btn&&btn.dataset.p===w.py;
      G.play.querySelectorAll('.gm-opt').forEach(b=>{b.disabled=true;if(b.dataset.p===w.py)b.classList.add('ok')});
      if(right){G.hit(50+Math.round(left*5));G.play.querySelector('.gm-fb').innerHTML=`<b class="ok">Chính xác!</b> ${runtime.esc(pyTonesLabel(w.py))}`}
      else{if(btn)btn.classList.add('bad');G.fail(w);G.play.querySelector('.gm-fb').innerHTML=`<b class="bad">${btn?'Chưa đúng.':'Hết giờ!'}</b> Đáp án: ${runtime.esc(w.py)} · ${runtime.esc(pyTonesLabel(w.py))}`;runtime.say(w.zh)}
      i++;G.later(draw,right?1100:2100)};
    G.play.querySelectorAll('.gm-opt').forEach(b=>b.onclick=()=>answer(b));
    G.key(e=>{const k=+e.key;const bs=G.play.querySelectorAll('.gm-opt');if(k>=1&&k<=bs.length)answer(bs[k-1]);if(e.key===' '){e.preventDefault();runtime.say(w.zh)}})};
  draw();
}
function pyTonesLabel(py){let t=[];try{t=runtime.pyTones(py).cit}catch(e){}return t.length?'Thanh '+t.map(x=>x===5||!x?'nhẹ':x).join(' – '):''}

/* 4. true or false */
function gameTF(G,ctx){
  const SECS=45;let cur=null,isTrue=false,busy=false,n=0;const base=ctx.words;const deck=[];
  const refill=()=>deck.push(...runtime.shuffle(base));
  G.play.innerHTML=`<div class="tf-card"><span class="han"></span><span class="eq">nghĩa là</span><span class="vi"></span></div><div class="tf-btns"><button class="tf-btn no" data-a="0"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>Sai <span class="k">←</span></button><button class="tf-btn yes" data-a="1"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>Đúng <span class="k">→</span></button></div><div class="gm-fb" aria-live="polite">Trả lời càng nhanh, chuỗi càng dài, điểm càng cao.</div>`;
  const card=G.play.querySelector('.tf-card'),fb=G.play.querySelector('.gm-fb');
  const deal=()=>{if(!deck.length)refill();cur=deck.shift();isTrue=Math.random()<.5;const shown=isTrue?cur:(gDistract(cur,ctx.pool.length>=6?ctx.pool:base,1)[0]||cur);if(shown===cur)isTrue=true;
    card.className='tf-card gm-in';card.querySelector('.han').textContent=cur.zh;card.querySelector('.vi').textContent=shown.sv;card.dataset.sv=shown.sv;void card.offsetWidth;runtime.say(cur.zh)};
  const answer=(a)=>{if(busy||!G.alive)return;busy=true;n++;const right=(a===1)===isTrue;card.classList.remove('gm-in');card.classList.add(right?'ok':'bad');
    if(right){G.hit(10);fb.innerHTML=`<b class="ok">Đúng!</b> ${runtime.esc(cur.zh)} ${runtime.esc(cur.py)} = ${runtime.esc(cur.sv)}`}else{G.fail(cur);card.classList.add('gm-shake');fb.innerHTML=`<b class="bad">Sai rồi.</b> ${runtime.esc(cur.zh)} ${runtime.esc(cur.py)} = ${runtime.esc(cur.sv)}`}
    G.later(()=>{busy=false;deal()},right?380:1100)};
  G.play.querySelectorAll('.tf-btn').forEach(b=>b.onclick=()=>answer(+b.dataset.a));
  G.key(e=>{if(e.key==='ArrowLeft'){e.preventDefault();answer(0)}else if(e.key==='ArrowRight'){e.preventDefault();answer(1)}});
  const tmr=gTimer(G,G.play,SECS,()=>{busy=true;const acc=n?G.right/n:0;const quant=Math.min(1,G.right/14);gFinish(G,Math.min(acc,.35+quant*.65),`<div><b>${G.right}/${n}</b><span>Câu đúng</span></div>`)},left=>{G.rt.textContent=Math.ceil(left)+' giây'});
  deal();
}

/* 5. sentence builder */
function gameBuild(G,ctx){
  const all=ctx.gd.s;const gram=runtime.shuffle(all.filter(x=>x.k==='g'||x.k==='o')),dial=runtime.shuffle(all.filter(x=>x.k==='d'));
  const N=Math.min(6,all.length);const qs=runtime.shuffle([...gram.slice(0,4),...dial].slice(0,N));let i=0,score=0;
  const draw=()=>{if(!G.alive)return;if(i>=N){gFinish(G,G.right/N);return}G.prog(i,N);const it=qs[i];G.rt.textContent=`Câu ${i+1}/${N}`;
    const target=it.t.join(''),okSet=new Set([target,...(it.a||[])]);
    let order=runtime.shuffle(it.t.map((t,k)=>({t,k})));for(let g=0;g<5&&order.map(o=>o.t).join('')===target;g++)order=runtime.shuffle(order);
    let placed=[],tries=0,hints=0,listened=false,done=false;
    G.play.innerHTML=`<div class="sb-cue gm-in">${it.g?`<span class="gtag">Mẫu câu: ${runtime.esc(it.g)}</span>`:''}<span class="vi">${runtime.esc(it.vi)}</span>${gSayBtn('Nghe gợi ý')}</div><div class="sb-line" aria-label="Câu của bạn"><span class="ph">Chạm các mảnh bên dưới theo đúng thứ tự</span></div><div class="sb-py"></div><div class="sb-bank">${order.map((o,k)=>`<button class="sb-tile" data-b="${k}">${runtime.esc(o.t)}</button>`).join('')}</div><div class="sb-tools"><button class="btn sm" data-hint>Gợi ý một mảnh</button><button class="btn sm" data-clear>Xếp lại</button></div><div class="gm-fb" aria-live="polite"></div>`;
    const line=G.play.querySelector('.sb-line'),bank=[...G.play.querySelectorAll('.sb-bank .sb-tile')],fb=G.play.querySelector('.gm-fb');
    G.play.querySelector('[data-rep]').onclick=()=>{listened=true;runtime.say(it.zh)};
    const paintLine=()=>{line.innerHTML=placed.length?placed.map((b,k)=>`<button class="sb-tile" data-p="${k}">${runtime.esc(order[b].t)}</button>`).join('')+`<span class="end">${runtime.esc(it.e||'')}</span>`:'<span class="ph">Chạm các mảnh bên dưới theo đúng thứ tự</span>';
      line.querySelectorAll('[data-p]').forEach(el=>el.onclick=()=>{if(done)return;const k=+el.dataset.p;bank[placed[k]].classList.remove('used');placed.splice(k,1);line.classList.remove('bad');paintLine()});
      bank.forEach((el,k)=>el.classList.toggle('used',placed.includes(k)));
      if(placed.length===order.length)check()};
    const check=()=>{const s=placed.map(b=>order[b].t).join('');
      if(okSet.has(s)){done=true;line.classList.add('ok');const pts=Math.max(30,100-hints*30-(listened?20:0)-tries*25);G.hit(pts);fb.innerHTML=`<b class="ok">Chính xác!</b> ${runtime.esc(it.vi)}`;G.play.querySelector('.sb-py').textContent=it.py;runtime.say(it.zh);i++;G.later(draw,2300)}
      else{tries++;line.classList.add('bad','gm-shake');G.later(()=>line.classList.remove('gm-shake'),400);
        if(tries>=2){done=true;G.fail({zh:it.zh,py:it.py,vi:it.vi});fb.innerHTML=`<b class="bad">Chưa đúng.</b> Câu đúng là:`;line.classList.remove('bad');paintLineFinal();G.play.querySelector('.sb-py').textContent=it.py;runtime.say(it.zh);i++;G.later(draw,3600)}
        else{sfx('bad');fb.innerHTML='<b class="bad">Chưa đúng trật tự.</b> Chạm vào mảnh trong câu để gỡ ra, rồi thử lại.'}}};
    const paintLineFinal=()=>{line.innerHTML=it.t.map(t=>`<span class="sb-tile">${runtime.esc(t)}</span>`).join('')+`<span class="end">${runtime.esc(it.e||'')}</span>`;bank.forEach(el=>el.classList.add('used'))};
    bank.forEach((el,k)=>el.onclick=()=>{if(done||placed.includes(k))return;placed.push(k);sfx('flip');paintLine()});
    G.play.querySelector('[data-clear]').onclick=()=>{if(done)return;placed=[];line.classList.remove('bad');paintLine();fb.textContent=''};
    G.play.querySelector('[data-hint]').onclick=()=>{if(done)return;
      // keep the longest correct prefix, then add the next correct tile
      let p=0;while(p<placed.length&&order[placed[p]].t===it.t[p])p++;placed=placed.slice(0,p);if(p>=it.t.length)return;
      const k=order.findIndex((o,kk)=>o.t===it.t[p]&&!placed.includes(kk));if(k>=0){placed.push(k);hints++;fb.textContent=`Đã gợi ý ${hints} mảnh (mỗi gợi ý trừ 30 điểm).`;line.classList.remove('bad');paintLine()}};
    G.key(e=>{const k=+e.key;if(k>=1&&k<=9){const free=bank.map((el,kk)=>kk).filter(kk=>!placed.includes(kk));if(free[k-1]!==undefined)bank[free[k-1]].click()}else if(e.key==='Backspace'&&placed.length&&!done){placed.pop();paintLine()}});
  };
  draw();
}

/* 6. fill the gap, against the clock */
function gameCloze(G,ctx){
  const all=ctx.gd.c;const gen=runtime.shuffle(all.filter(x=>x.k!=='sgk')),sgk=runtime.shuffle(all.filter(x=>x.k==='sgk'));
  const N=Math.min(8,all.length);const qs=runtime.shuffle([...gen.slice(0,5),...sgk,...gen.slice(5)].slice(0,N));let i=0;
  const draw=()=>{if(!G.alive)return;if(i>=N){gFinish(G,G.right/N);return}G.prog(i,N);const it=qs[i];G.rt.textContent=`${i+1}/${N}`;
    const opts=runtime.shuffle([it.a,...it.d.slice(0,3)]);const parts=it.q.split('＿');
    G.play.innerHTML=`<div class="cz-tag">${runtime.esc(it.g||'')}</div><div class="cz-sent gm-in">${runtime.esc(parts[0])}<span class="cz-gap">？</span>${runtime.esc(parts.slice(1).join('＿'))}</div><div class="gm-opts">${opts.map((o,k)=>`<button class="gm-opt" data-o="${runtime.esc(o)}"><span class="k">${k+1}</span><span class="han">${runtime.esc(o)}</span></button>`).join('')}</div><div class="cz-after" aria-live="polite"></div>`;
    const gap=G.play.querySelector('.cz-gap'),after=G.play.querySelector('.cz-after');let done=false;
    const tmr=gTimer(G,G.play,12,()=>answer(null));
    const answer=(btn)=>{if(done)return;done=true;const left=tmr.stop();const right=btn&&btn.dataset.o===it.a;
      G.play.querySelectorAll('.gm-opt').forEach(b=>{b.disabled=true;if(b.dataset.o===it.a)b.classList.add('ok')});gap.textContent=it.a;gap.classList.add(right?'ok':'bad');
      if(right)G.hit(60+Math.round(left*4));else{if(btn)btn.classList.add('bad');G.fail({zh:it.f,py:it.py||'',vi:it.vi||''})}
      after.innerHTML=`${right?'<b class="ok" style="color:var(--ok)">Chính xác!</b>':`<b style="color:var(--bad)">${btn?'Chưa đúng.':'Hết giờ!'}</b> Đáp án: <span class="han">${runtime.esc(it.a)}</span>`}${it.py?`<span class="py">${runtime.esc(it.py)}</span>`:''}${it.vi?runtime.esc(it.vi):''}`;
      runtime.say(it.f);i++;G.later(draw,right?2000:3000)};
    G.play.querySelectorAll('.gm-opt').forEach(b=>b.onclick=()=>answer(b));
    G.key(e=>{const k=+e.key;const bs=G.play.querySelectorAll('.gm-opt');if(k>=1&&k<=bs.length)answer(bs[k-1])})};
  draw();
}

/* GM-JS-END */
return {gamesHub};
}
