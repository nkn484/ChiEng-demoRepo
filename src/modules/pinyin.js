// Migrated domain with explicit runtime dependencies; no global state.
export function createPinyin(runtime) {
/* PY-JS-START */
/* ---------- Pinyin lab (Book 1, Lesson 1): syllable structure, initials, finals, tones, syllable builder ---------- */
const PY={att:null,ok:false,p:null,maps:{}};
function regPY(){const v=runtime.prefs.pyv==='std'||!PY.maps.human?'std':'human';const t=PY.maps[v];if(!t)return;
  for(const k in t.m){const[fi,t0,t1]=t.m[k];runtime.TTSM[runtime.ttsKey(k)]={url:`audio/b1/${t.f[fi]}.mp3`,t0,t1}}
  for(const[h,p]of [['妈','mā'],['麻','má'],['马','mǎ'],['骂','mà']])if(runtime.TTSM[runtime.ttsKey(p)])runtime.TTSM[runtime.ttsKey(h)]=runtime.TTSM[runtime.ttsKey(p)];
  document.querySelectorAll('.pyv-sel').forEach(x=>x.value=v)}
function loadPY(){return PY.p||(PY.p=(async()=>{
  try{const[a,t,hm]=await Promise.all([fetch('data/py.json').then(r=>r.json()),fetch('data/py-tts.json').then(r=>r.json()),fetch('data/py-tts-h.json').then(r=>r.ok?r.json():null).catch(()=>null)]);PY.att=a.att;PY.maps.std=t;if(hm)PY.maps.human=hm;
    regPY();PY.ok=true;runtime.HAS_CLIPS=true;document.body.classList.remove('no-tts')}catch(e){PY.att=PY.att||{}}
})())}
const pyVoiceSel=()=>`<label class="pyv"><span class="note">Giọng đọc</span><select class="sel pyv-sel" aria-label="Giọng đọc phần phát âm"><option value="human">Giọng người thật (ghi âm bản ngữ)</option><option value="std">Giọng phát thanh viên (tổng hợp)</option></select></label>`;
document.addEventListener('change',e=>{const x=e.target.closest('.pyv-sel');if(!x)return;runtime.prefs.pyv=x.value;runtime.store.set('prefs',runtime.prefs);regPY();runtime.say(pyMark('ma',1))});
const PYM={a:'āáǎà',e:'ēéěè',i:'īíǐì',o:'ōóǒò',u:'ūúǔù','ü':'ǖǘǚǜ'};
function pyMark(s,t){if(!t||t>4)return s;for(const v of 'ae')if(s.includes(v))return s.replace(v,PYM[v][t-1]);if(s.includes('ou'))return s.replace('o',PYM.o[t-1]);for(let k=s.length-1;k>=0;k--)if('iouü'.includes(s[k]))return s.slice(0,k)+PYM[s[k]][t-1]+s.slice(k+1);return s}
const RETRO=['zh','ch','sh','r','z','c','s'];
function pySpell(ini,fin){ // canonical initial + final -> standard spelling (ü kept), or null
  if(fin==='-i')return RETRO.includes(ini)?ini+'i':null;
  if(fin==='ê')return null;if(fin==='er')return ini?null:'er';
  if(!ini){if(fin==='i'||fin==='in'||fin==='ing')return 'y'+fin;if(fin[0]==='i')return 'y'+fin.slice(1);if(fin==='u')return 'wu';if(fin[0]==='u')return 'w'+fin.slice(1);if(fin[0]==='ü')return 'yu'+fin.slice(1);return fin}
  if(RETRO.includes(ini)&&fin==='i')return null;
  let f=fin.replace('iou','iu').replace('uei','ui').replace('uen','un');
  if(['j','q','x'].includes(ini)&&f[0]==='ü')f='u'+f.slice(1);
  return ini+f;
}
const pyEx=(s,t)=>PY.att&&PY.att[s+t]||'';
const pyHas=(s,t)=>!!(PY.att&&(s+t) in PY.att);
const pyBtn=(s,lab,cls='')=>`<button class="pyb ${cls}" data-say="${runtime.esc(s)}">${lab||runtime.esc(s)}</button>`;
async function sayList(list,gap=250){for(const s of list){await runtime.say(s);await runtime.sleep(gap)}}
const TONEC=['','t1','t2','t3','t4'];

/* syllable structure: colour-coded examples */
runtime.R.pyparts=(b,bi)=>{
  const el=runtime.blk(b,bi,`<p class="note">${runtime.md(b.intro||'')}</p><div class="pyleg"><span class="c-ini">Thanh mẫu</span><span class="c-fin">Vận mẫu</span><span class="c-ton">Thanh điệu</span></div>
  <div class="pyparts">${b.items.map(([ini,fin,t,ch,note],i)=>{const sp=pySpell(ini,fin);const m=pyMark(sp,t);const fp=m.slice(ini.length);
    return `<div class="pp"><button class="pp-big" data-say="${runtime.esc(m)}" aria-label="Nghe ${runtime.esc(m)}"><span class="c-ini">${runtime.esc(ini)}</span><span class="c-fin">${[...fp].map(c=>/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/.test(c)?`<span class="c-ton">${c}</span>`:runtime.esc(c)).join('')}</span></button><div class="pp-ch han">${runtime.esc(ch)}</div>
    <div class="pp-parts"><span class="tag c-ini">${ini?runtime.esc(ini):'∅ (không có)'}</span>+<span class="tag c-fin">${runtime.esc(fin)}</span>+<span class="tag c-ton">thanh ${t}</span></div>${note?`<div class="note">${runtime.md(note)}</div>`:''}
    <div class="pp-4">${[1,2,3,4].map(k=>pyHas(sp,k)?`<button class="pyb sm ${TONEC[k]}" data-say="${runtime.esc(pyMark(sp,k))}">${runtime.esc(pyMark(sp,k))}</button>`:'').join('')}</div></div>`}).join('')}</div>`,
  `<button class="btn sm pri" data-act="all">${runtime.IC.play}Nghe lần lượt</button>${pyVoiceSel()}`);
  loadPY().then(regPY);
  loadPY().then(()=>{el.querySelectorAll('.pp').forEach((p,i)=>{const[ini,fin,t]=b.items[i];const sp=pySpell(ini,fin);p.querySelector('.pp-4').innerHTML=[1,2,3,4].map(k=>pyHas(sp,k)?`<button class="pyb sm ${TONEC[k]}" data-say="${runtime.esc(pyMark(sp,k))}">${runtime.esc(pyMark(sp,k))}</button>`:'').join('')})});
  el.querySelector('[data-act="all"]').onclick=async()=>{for(const[ini,fin,t]of b.items){await runtime.say(pyMark(pySpell(ini,fin),t));await runtime.sleep(450)}runtime.markDone(bi)};
  return el;
};

/* initials grouped by place of articulation */
runtime.R.pyinit=(b,bi)=>{
  let heard=new Set();
  const el=runtime.blk(b,bi,`<p class="note">${runtime.md(b.intro||'')}</p>${b.groups.map((g,gi)=>`<div class="pyg"><div class="pyg-h"><b>${runtime.esc(g.name)}</b><button class="mini" data-g="${gi}" aria-label="Nghe cả nhóm">${runtime.IC.spk}</button></div><div class="pyg-row">${g.items.map(([c,read,ex,exch,tip])=>`<div class="pyc"><button class="pyc-k" data-say="${runtime.esc(read)}" data-c="${runtime.esc(c)}"><span class="lt">${runtime.esc(c)}</span><span class="rd">đọc: ${runtime.esc(read)}</span></button><div class="pyc-ex">${pyBtn(ex,`${runtime.esc(ex)} <span class="han">${runtime.esc(exch)}</span>`)}</div><div class="pyc-tip">${runtime.md(tip)}</div></div>`).join('')}</div></div>`).join('')}
  <div class="sub-h">${runtime.esc(b.pairsTitle)}</div><p class="note">${runtime.md(b.pairsNote)}</p><div class="pairs">${b.pairs.map(([a,ac,bb,bc,lab])=>`<div class="pair"><span class="note">${runtime.esc(lab)}</span>${pyBtn(a,`${runtime.esc(a)} <span class="han">${runtime.esc(ac)}</span>`)}<span class="vs">–</span>${pyBtn(bb,`${runtime.esc(bb)} <span class="han">${runtime.esc(bc)}</span>`)}<button class="mini" data-pr="${runtime.esc(a)}|${runtime.esc(bb)}" aria-label="Nghe cặp">${runtime.IC.play}</button></div>`).join('')}</div>`,
  `<button class="btn sm pri" data-act="all">${runtime.IC.play}Nghe cả bảng</button>${pyVoiceSel()}`);
  loadPY();
  el.addEventListener('click',e=>{const k=e.target.closest('.pyc-k');if(k){heard.add(k.dataset.c);el.querySelectorAll('.pyc-k').forEach(x=>{if(heard.has(x.dataset.c))x.classList.add('heard')});if(heard.size>=12)runtime.markDone(bi)}
    const p=e.target.closest('[data-pr]');if(p)sayList(p.dataset.pr.split('|'),400);
    const g=e.target.closest('[data-g]');if(g)hlPlay(el.querySelectorAll('.pyg')[+g.dataset.g].querySelectorAll('.pyc-k'))});
  async function hlPlay(btns){for(const x of btns){x.classList.add('on');await runtime.say(x.dataset.say);await runtime.sleep(300);x.classList.remove('on')}}
  el.querySelector('[data-act="all"]').onclick=async()=>{await hlPlay(el.querySelectorAll('.pyc-k'));runtime.markDone(bi)};
  return el;
};

/* finals grouped, each with standalone spelling + example word */
runtime.R.pyfinal=(b,bi)=>{
  const el=runtime.blk(b,bi,`<p class="note">${runtime.md(b.intro||'')}</p>${b.groups.map((g,gi)=>`<div class="pyg"><div class="pyg-h"><b>${runtime.esc(g.name)}</b><button class="mini" data-g="${gi}" aria-label="Nghe cả nhóm">${runtime.IC.spk}</button></div>${g.note?`<div class="note">${runtime.md(g.note)}</div>`:''}<div class="pyg-row">${g.items.map(([f,solo,ex,exch,tip])=>`<div class="pyc"><button class="pyc-k" ${solo?`data-say="${runtime.esc(solo)}"`:'disabled'}><span class="lt">${runtime.esc(f)}</span><span class="rd">${solo?'đọc: '+runtime.esc(solo):'không đứng một mình'}</span></button><div class="pyc-ex">${pyBtn(ex,`${runtime.esc(ex)} <span class="han">${runtime.esc(exch)}</span>`)}</div><div class="pyc-tip">${runtime.md(tip)}</div></div>`).join('')}</div></div>`).join('')}
  ${b.rules?`<div class="sub-h">Quy tắc viết vận mẫu</div><ul class="pyrules">${b.rules.map(r=>`<li>${runtime.md(r)}</li>`).join('')}</ul>`:''}`,
  `<button class="btn sm pri" data-act="all">${runtime.IC.play}Nghe cả bảng</button>${pyVoiceSel()}`);
  loadPY();
  async function hlPlay(btns){for(const x of btns){if(!x.dataset.say)continue;x.classList.add('on');await runtime.say(x.dataset.say);await runtime.sleep(300);x.classList.remove('on')}}
  el.addEventListener('click',e=>{const g=e.target.closest('[data-g]');if(g)hlPlay(el.querySelectorAll('.pyg')[+g.dataset.g].querySelectorAll('.pyc-k'))});
  el.querySelector('[data-act="all"]').onclick=async()=>{await hlPlay(el.querySelectorAll('.pyc-k'));runtime.markDone(bi)};
  return el;
};

/* tones: pitch chart, tone grid, listen-and-identify quiz */
runtime.R.pytone=(b,bi)=>{
  const PTS={1:[[0,5],[1,5]],2:[[0,3],[1,5]],3:[[0,2],[.45,1],[1,4]],4:[[0,5],[1,1]]};
  const X=(i,x)=>40+i*62+x*44,Y=v=>14+(5-v)*28;
  const svg=`<svg class="tone-svg" viewBox="0 0 300 140" role="img" aria-label="Đường nét 4 thanh điệu trên thang 5 bậc"><g class="ax">${[1,2,3,4,5].map(v=>`<line x1="30" x2="292" y1="${Y(v)}" y2="${Y(v)}"/><text x="18" y="${Y(v)+4}">${v}</text>`).join('')}</g>${[1,2,3,4].map(t=>`<g class="tn ${TONEC[t]}" data-t="${t}"><path d="M${PTS[t].map(([x,v])=>X(t-1,x)+' '+Y(v)).join(' L')}" /><text x="${X(t-1,.5)}" y="136">${t}</text></g>`).join('')}</svg>`;
  const rows=b.grid;
  const el=runtime.blk(b,bi,`<div class="tone-top">${svg}<div class="tone-btns">${b.tones.map(([t,name,num,vi])=>`<button class="tbtn ${TONEC[t]}" data-tt="${t}"><b>${runtime.esc(name)}</b><span>${runtime.esc(num)}</span><small>${runtime.esc(vi)}</small></button>`).join('')}</div></div>
  <div class="sub-h">Bảng luyện 4 thanh — chạm để nghe</div><div class="tbl-w"><table class="t tgrid"><tr><th></th>${[1,2,3,4].map(t=>`<th class="${TONEC[t]}">Thanh ${t}</th>`).join('')}<th></th></tr>${rows.map(s=>`<tr data-s="${runtime.esc(s)}"><th>${runtime.esc(s)}</th>${[1,2,3,4].map(t=>`<td class="tc" data-t="${t}"></td>`).join('')}<td><button class="mini" data-row="${runtime.esc(s)}" aria-label="Nghe 4 thanh">${runtime.IC.play}</button></td></tr>`).join('')}</table></div>
  <div class="sub-h">Nghe và đoán thanh điệu</div><div class="tquiz"><p class="note">Máy đọc một âm tiết, bạn chọn thanh 1, 2, 3 hay 4. Mỗi lượt 10 câu.</p><div class="tq-stage"><button class="btn pri" data-q="start">${runtime.IC.play}Bắt đầu</button></div></div>`);
  loadPY().then(()=>{el.querySelectorAll('tr[data-s]').forEach(tr=>{const s=tr.dataset.s;tr.querySelectorAll('.tc').forEach(td=>{const t=+td.dataset.t;const m=pyMark(s,t);td.innerHTML=pyHas(s,t)?`<button class="pyb ${TONEC[t]}" data-say="${runtime.esc(m)}">${runtime.esc(m)} <span class="han">${runtime.esc(pyEx(s,t))}</span></button>`:'<span class="note">—</span>'})})});
  const demo=b.demo||'ma';
  el.querySelectorAll('[data-tt]').forEach(x=>x.onclick=()=>{const t=+x.dataset.tt;const g=el.querySelector(`.tn[data-t="${t}"]`);g.classList.add('on');runtime.say(pyMark(demo,t)).then(()=>g.classList.remove('on'))});
  el.querySelectorAll('.tn').forEach(g=>g.onclick=()=>el.querySelector(`[data-tt="${g.dataset.t}"]`).click());
  el.addEventListener('click',e=>{const r=e.target.closest('[data-row]');if(r){const s=r.dataset.row;sayList([1,2,3,4].filter(t=>pyHas(s,t)).map(t=>pyMark(s,t)),350)}});
  // quiz
  const st=el.querySelector('.tq-stage');
  const pool=()=>Object.keys(PY.att).filter(k=>/^[a-zü]+[1-4]$/.test(k)&&b.quizBase.includes(k.slice(0,-1)));
  st.onclick=async e=>{
    if(!e.target.closest('[data-q="start"]'))return;
    await loadPY();const P=pool();if(!P.length)return;let i=0,ok=0;const qs=runtime.sample(P,10);
    const ask=()=>{if(i>=qs.length){st.innerHTML=`<div class="result ${ok>=8?'good':ok>=5?'mid':'low'}">Đúng ${ok}/10. ${ok>=8?'Tai nghe thanh điệu rất tốt!':'Nghe lại bảng 4 thanh rồi thử lại nhé.'}</div><button class="btn pri" data-q="start" style="margin-top:8px">${runtime.IC.play}Làm lượt mới</button>`;if(ok>=6)runtime.markDone(bi);return}
      const k=qs[i],s=k.slice(0,-1),t=+k.slice(-1),m=pyMark(s,t);
      st.innerHTML=`<div class="tq"><span class="note">Câu ${i+1}/10</span><button class="btn" data-again>${runtime.IC.spk}Nghe lại</button><div class="tq-opts">${[1,2,3,4].map(x=>`<button class="tbtn ${TONEC[x]}" data-a="${x}"><b>Thanh ${x}</b><span>${['','ˉ','ˊ','ˇ','ˋ'][x]}</span></button>`).join('')}</div><div class="tq-fb"></div></div>`;
      runtime.say(m);st.querySelector('[data-again]').onclick=()=>runtime.say(m);
      st.querySelectorAll('[data-a]').forEach(x=>x.onclick=()=>{if(st.querySelector('.tq-fb').textContent)return;const a=+x.dataset.a;if(a===t)ok++;x.classList.add(a===t?'right':'wrong');st.querySelector(`[data-a="${t}"]`).classList.add('right');
        st.querySelector('.tq-fb').innerHTML=`<div class="result ${a===t?'good':'low'}">${a===t?'Đúng':'Chưa đúng'}: <b>${runtime.esc(m)}</b> <span class="han">${runtime.esc(pyEx(s,t))}</span> – thanh ${t}</div>`;setTimeout(()=>{i++;ask()},1300)});
    };ask()};
  return el;
};

/* syllable builder */
runtime.R.pybuild=(b,bi)=>{
  const INI=['','b','p','m','f','d','t','n','l','g','k','h','j','q','x','zh','ch','sh','r','z','c','s'];
  const FIN=b.finals;let ini='m',fin='a',tone=1,used=0;
  const el=runtime.blk(b,bi,`<p class="note">${runtime.md(b.intro||'')}</p>
  <div class="pyb-sec"><div class="sub-h">1. Thanh mẫu</div><div class="chipset" data-k="ini">${INI.map(x=>`<button class="chip" data-v="${x}">${x||'∅'}</button>`).join('')}</div></div>
  <div class="pyb-sec"><div class="sub-h">2. Vận mẫu</div><div class="chipset" data-k="fin">${FIN.map(x=>`<button class="chip" data-v="${x}">${x}</button>`).join('')}</div></div>
  <div class="pyb-sec"><div class="sub-h">3. Thanh điệu</div><div class="chipset" data-k="tone">${[1,2,3,4].map(x=>`<button class="chip ${TONEC[x]}" data-v="${x}">Thanh ${x} ${['','ˉ','ˊ','ˇ','ˋ'][x]}</button>`).join('')}</div></div>
  <div class="pyb-out" aria-live="polite"></div>`);
  const out=el.querySelector('.pyb-out');
  function draw(){
    el.querySelectorAll('.chipset').forEach(cs=>{const k=cs.dataset.k;cs.querySelectorAll('.chip').forEach(c=>{const v=c.dataset.v;const on=k==='ini'?v===ini:k==='fin'?v===fin:+v===tone;c.setAttribute('aria-pressed',on);
      if(k==='fin'){const sp=pySpell(ini,v);c.classList.toggle('dim',!sp||![1,2,3,4].some(t=>pyHas(sp,t)))}
      if(k==='ini'){const sp=pySpell(v,fin);c.classList.toggle('dim',!sp||![1,2,3,4].some(t=>pyHas(sp,t)))}
      if(k==='tone'){const sp=pySpell(ini,fin);c.classList.toggle('dim',!sp||!pyHas(sp,+v))}})});
    const sp=pySpell(ini,fin);
    if(!sp||!pyHas(sp,tone)){const any=sp&&[1,2,3,4].filter(t=>pyHas(sp,t));
      out.innerHTML=`<div class="pyb-res none"><div class="big">${ini||'∅'} + ${fin} + ${tone}</div><div>${!sp?'Tiếng phổ thông không có tổ hợp này.':any.length?`Âm tiết <b>${runtime.esc(sp.replace('ü','ü'))}</b> không có thanh ${tone} — thử thanh ${any.join(', ')}.`:'Tổ hợp này không có trong tiếng phổ thông.'}</div><div class="note">Các ô mờ là lựa chọn không ghép được.</div></div>`;return}
    const m=pyMark(sp,tone);const rules=[];
    if(!ini&&/^[iuü]/.test(fin))rules.push('Không có thanh mẫu: i → y, u → w, ü → yu.');
    if(ini&&/iou|uei|uen/.test(fin))rules.push(`Có thanh mẫu: ${fin} viết gọn thành ${fin.replace('iou','iu').replace('uei','ui').replace('uen','un')}.`);
    if(['j','q','x'].includes(ini)&&fin[0]==='ü')rules.push('Sau j, q, x: ü bỏ hai dấu chấm, viết thành u (nhưng vẫn đọc là ü).');
    if(fin==='-i')rules.push('-i sau zh, ch, sh, r, z, c, s không đọc là “i” mà là âm “ư”.');
    out.innerHTML=`<div class="pyb-res"><button class="pyb-big ${TONEC[tone]}" data-say="${runtime.esc(m)}"><span>${runtime.esc(m)}</span><small>${runtime.IC.spk}</small></button><div class="han pyb-ch">${runtime.esc(pyEx(sp,tone))}</div><div class="pyb-4">${[1,2,3,4].map(t=>pyHas(sp,t)?`<button class="pyb sm ${TONEC[t]}" data-say="${runtime.esc(pyMark(sp,t))}">${runtime.esc(pyMark(sp,t))} <span class="han">${runtime.esc(pyEx(sp,t))}</span></button>`:'').join('')}</div>${rules.length?`<ul class="pyrules">${rules.map(r=>`<li>${runtime.esc(r)}</li>`).join('')}</ul>`:''}</div>`;
  }
  el.querySelectorAll('.chipset').forEach(cs=>cs.addEventListener('click',e=>{const c=e.target.closest('.chip');if(!c)return;const k=cs.dataset.k;if(k==='ini')ini=c.dataset.v;else if(k==='fin')fin=c.dataset.v;else tone=+c.dataset.v;
    const sp=pySpell(ini,fin);if(sp&&!pyHas(sp,tone)){const t=[1,2,3,4].find(t=>pyHas(sp,t));if(t&&k!=='tone')tone=t}
    draw();const sp2=pySpell(ini,fin);if(sp2&&pyHas(sp2,tone)){runtime.say(pyMark(sp2,tone));if(++used>=8)runtime.markDone(bi)}}));
  draw();loadPY().then(draw);
  return el;
};
Object.assign(runtime.KIND,{pyparts:'Phát âm',pyinit:'Thanh mẫu',pyfinal:'Vận mẫu',pytone:'Thanh điệu',pybuild:'Ghép âm'});

/* PY-JS-END */
return {};
}
