// Migrated domain with explicit runtime dependencies; no global state.
export function createHsk(runtime) {
/* HSK-JS-START */
/* ---------- HSK 3.0 (2025) beginner standard: vocabulary, grammar, characters, mock tests, SRS ---------- */
const HSK={d:null,hw:null,idx:null,x:null,tab:'over',lv:0};
const hst=runtime.store.get('hsk',{srs:{},g:{},c:{},ex:{},nd:0,nn:0,np:10,front:'zh'});
const saveH=()=>runtime.store.set('hsk',hst);
const dayOf=value=>{const parts=new Intl.DateTimeFormat('en-CA',{timeZone:window.__CH_TIMEZONE||'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(value));const get=t=>Number(parts.find(p=>p.type===t).value);return Date.UTC(get('year'),get('month')-1,get('day'))/86400000};
const today=()=>dayOf(Date.now());
const POSV={'名':'danh từ','动':'động từ','形':'tính từ','副':'phó từ','代':'đại từ','量':'lượng từ','数':'số từ','助':'trợ từ','连':'liên từ','介':'giới từ','后缀':'hậu tố','前缀':'tiền tố','数量':'số lượng','叹':'thán từ'};
const posVi=p=>String(p||'').split('、').map(x=>{const o=/（/.test(x);const k=x.replace(/[（）]/g,'');return (o?'(':'')+(POSV[k]||k)+(o?')':'')}).join(', ');
const lesName=k=>k?`Sơ cấp ${k[1]} · Bài ${+k.slice(3)}`:'';
const wid=x=>x.w+'|'+x.py;
async function loadHSK(){
  if(HSK.d)return HSK.d;
  const r=await fetch('data/hsk.json');HSK.d=await r.json();loadHSKTTS();return HSK.d;
}
async function loadHSKTTS(){
  if(runtime.TTSM['@hsk'])return;runtime.TTSM['@hsk']=1;
  try{const d=await (await fetch('data/hsk-tts.json')).json();
    for(const k in d.m){const[fi,t0,t1]=d.m[k];const kk=runtime.ttsKey(k);if(!runtime.TTSM[kk])runtime.TTSM[kk]={url:`audio/hsk/${d.f[fi]}.mp3`,t0,t1}}
    HSK.x={};for(const lv in d.x)HSK.x[lv]=d.x[lv].map(([fi,t0,t1])=>({url:`audio/hsk/${d.f[fi]}.mp3`,t0,t1}));
    runtime.HAS_CLIPS=true;document.body.classList.remove('no-tts')}catch(e){}
}
async function loadHW(){if(HSK.hw)return HSK.hw;try{HSK.hw=await (await fetch('data/hsk-chars.json')).json()}catch(e){HSK.hw={}}return HSK.hw}
async function loadIdx(){if(HSK.idx)return HSK.idx;try{HSK.idx=await (await fetch('data/hsk-idx.json')).json()}catch(e){HSK.idx={}}return HSK.idx}
const wKey=x=>x.w.length===1?'v:'+x.w+'|'+x.py:x.w;   // single characters use their own pinyin-exact clip
const sayWBtn=x=>`<button class="mini tts" data-say="${runtime.esc(wKey(x))}" aria-label="Đọc ${runtime.esc(x.w)}">${runtime.IC.spk}</button>`;
/* play a long clip (exam listening) through the shared clip player */
function playSeg(c){return new Promise(res=>{runtime.stopAudio();runtime.taRes=res;runtime.taEnd=c.t1;
  const abs=new URL(c.url,location.href).href;if(runtime.TA.src!==abs)runtime.TA.src=abs;runtime.TA.playbackRate=1;
  const go=()=>{try{runtime.TA.currentTime=c.t0}catch(e){}runtime.TA.play().catch(()=>runtime.stopTA());cancelAnimationFrame(runtime.taRaf);const tick=()=>{if(runtime.taRes!==res)return;if(runtime.TA.currentTime>=runtime.taEnd){runtime.stopTA();return}runtime.taRaf=requestAnimationFrame(tick)};runtime.taRaf=requestAnimationFrame(tick)};
  if(runtime.TA.readyState>=1)go();else{runtime.TA.addEventListener('loadedmetadata',go,{once:true});runtime.TA.load()}
  setTimeout(()=>{if(runtime.taRes===res)runtime.stopTA()},(c.t1-c.t0+8)*1000)})}
async function openLes(k){const bk=k.slice(0,2),n=+k.slice(3);const data=await runtime.loadBook(bk);if(!data)return;const i=data.findIndex(L=>L.num===n);if(i<0)return;document.querySelectorAll('.ov').forEach(o=>o.close&&o.close());runtime.S.level='b';runtime.openLesson(bk,i)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-les]');if(b){e.preventDefault();e.stopPropagation();openLes(b.dataset.les)}});
/* SRS (simplified SM-2): intervals in days */
function srsDue(lv){const t=today();return HSK.d.vocab.filter(x=>(!lv||x.lv===lv)&&hst.srs[wid(x)]&&hst.srs[wid(x)].d<=t)}
function srsNew(lv){return HSK.d.vocab.filter(x=>(!lv||x.lv===lv)&&!hst.srs[wid(x)])}
function srsGrade(x,q){const k=wid(x);window.dispatchEvent(new CustomEvent('chieng:record',{detail:{path:'/srs',payload:{id:crypto.randomUUID(),itemId:k,grade:[0,2,4,5][q]}}}));const s=hst.srs[k]||{i:0,e:2.3,r:0};
  if(q===0){s.i=0;s.e=Math.max(1.3,s.e-0.2);s.r=0}
  else if(q===1){s.i=Math.max(1,Math.round((s.i||1)*1.2));s.e=Math.max(1.3,s.e-0.15);s.r++}
  else if(q===2){s.i=s.r?Math.round(Math.max(s.i,1)*s.e):1;s.r++}
  else{s.i=s.r?Math.round(Math.max(s.i,1)*s.e*1.3):3;s.e=Math.min(2.8,s.e+0.15);s.r++}
  s.d=today()+s.i;hst.srs[k]=s;saveH()}
window.addEventListener('chieng:srs-state',event=>{const {itemId,state}=event.detail;hst.srs[itemId]={i:state.interval,e:state.ease,r:state.repetitions,d:dayOf(state.due)};saveH();});
const wState=x=>{const s=hst.srs[wid(x)];return !s?0:s.i>=21?2:1};

/* ---------- entry points ---------- */
function hskBanner(){
  const due=HSK.d?srsDue(0).length:0;
  return `<section class="hskb"><div class="hskb-t"><div class="eyebrow">Chuẩn mới · HSK 3.0 (2025–2026)</div><h2>Chuẩn Sơ cấp HSK 1–3</h2><p>1.000 từ vựng chuẩn, 81 điểm ngữ pháp, 655 chữ Hán (250 chữ viết tay) và đề thi thử theo cấu trúc mới — đối chiếu với 40 bài giáo trình, có Hán Việt, mẹo nhớ và ôn tập ngắt quãng.</p></div>
  <div class="hskb-go">${[['over','Tổng quan & lộ trình'],['vocab','Từ vựng'],['gram','Ngữ pháp'],['chars','Chữ Hán'],['exam','Thi thử'],['srs','Ôn tập hôm nay'+(due?` · ${due}`:'')]].map(([k,t])=>`<button class="btn sm ${k==='srs'?'pri':''}" data-hsk="${k}">${t}</button>`).join('')}</div></section>`;
}
function wireBanner(root){root.querySelectorAll('[data-hsk]').forEach(b=>b.onclick=()=>renderHSK(b.dataset.hsk))}
async function renderHSK(tab){
  runtime.stopAudio();runtime.S.view='hsk';runtime.S.lesson=null;if(tab)HSK.tab=tab;
  runtime.$('#crumb').textContent='Chuẩn HSK 3.0 › Sơ cấp';
  const app=runtime.$('#app');window.scrollTo(0,0);
  app.innerHTML='<p class="empty">Đang tải dữ liệu chuẩn HSK…</p>';
  await loadHSK();
  const TABS=[['over','Tổng quan'],['vocab','Từ vựng'],['gram','Ngữ pháp'],['chars','Chữ Hán'],['exam','Thi thử'],['srs','Ôn tập'],['ref','Tài liệu tham khảo']];
  app.innerHTML=`<section class="hero hsk-hero"><div><div class="eyebrow">新HSK · 初等 (HSK 1–3) · chuẩn GF0025-2021 & đại cương 2025</div><h1>Chuẩn Sơ cấp HSK 3.0</h1><p>Tổng hợp từ đại cương HSK mới và các giáo trình hiện hành, đối chiếu với 40 bài Sơ cấp. Chọn cấp độ và mục để học.</p></div><div class="big">考</div></section>
  <div class="hsk-nav"><div class="levels" role="group" aria-label="Cấp độ">${['Tất cả','HSK 1','HSK 2','HSK 3'].map((t,i)=>`<button class="chip" data-hl="${i}" aria-pressed="${HSK.lv===i}">${t}</button>`).join('')}</div>
  <nav class="hsk-tabs" aria-label="Mục">${TABS.map(([k,t])=>`<button class="tab" data-t="${k}" aria-current="${HSK.tab===k}">${t}</button>`).join('')}</nav></div><div id="hskv"></div>`;
  app.querySelectorAll('[data-hl]').forEach(b=>b.onclick=()=>{HSK.lv=+b.dataset.hl;app.querySelectorAll('[data-hl]').forEach(x=>x.setAttribute('aria-pressed',x===b));drawTab()});
  app.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{HSK.tab=b.dataset.t;app.querySelectorAll('[data-t]').forEach(x=>x.setAttribute('aria-current',x===b));drawTab();b.scrollIntoView({block:'nearest',inline:'center'})});
  drawTab();
}
function drawTab(){const v=runtime.$('#hskv');if(!v)return;v.innerHTML='';({over:hOver,vocab:hVocab,gram:hGram,chars:hChars,exam:hExam,srs:hSRS,ref:hRef}[HSK.tab]||hOver)(v)}
const lvSel=a=>HSK.lv?a.filter(x=>x.lv===HSK.lv):a;

/* ---------- overview ---------- */
function hOver(v){
  const D=HSK.d,cov=D.cov;
  const card=lv=>{const c=cov[lv];const vs=D.vocab.filter(x=>x.lv===lv);const learned=vs.filter(x=>wState(x)).length;const gd=D.grammar.filter(g=>g.lv===lv&&hst.g[g.id]>=100).length;const ex=hst.ex[lv];
    return `<div class="lvc"><div class="lvc-h"><span class="han">${['','一','二','三'][lv]}级</span><b>HSK ${lv}</b></div>
    <div class="kv"><span>Từ vựng</span><b>${c.v}</b><span class="note">${c.vin} có trong giáo trình · ${c.v-c.vin} bổ sung</span></div>
    <div class="kv"><span>Ngữ pháp</span><b>${c.g}</b><span class="note">${c.gin} điểm đã có trong bài · ${c.g-c.gin} bổ sung</span></div>
    <div class="kv"><span>Chữ Hán</span><b>${c.c}</b><span class="note">nhận biết${c.w?` · ${c.w} chữ viết tay`:''}</span></div>
    <div class="lvc-p"><span>Đã học ${learned}/${c.v} từ</span><span class="bar"><i style="width:${Math.round(learned/c.v*100)}%"></i></span><span>Ngữ pháp đạt ${gd}/${c.g}</span><span class="bar"><i style="width:${Math.round(gd/c.g*100)}%"></i></span><span>Thi thử: ${ex?`<b class="score">${ex.best}%</b>`:'chưa làm'}</span></div></div>`};
  const B=D.books;
  v.innerHTML=`<div class="prose"><p><b>HSK 3.0</b> là hệ thống chuẩn trình độ tiếng Trung mới gồm <b>3 giai đoạn, 9 cấp</b> (Sơ – Trung – Cao), dựa trên “Tiêu chuẩn trình độ tiếng Trung trong giáo dục tiếng Trung quốc tế” (GF0025-2021). Kỳ thi HSK theo đại cương mới (bản 2025) chính thức áp dụng toàn cầu từ <b>ngày 13/12/2026</b>: lượng từ cấp 1–3 tăng lên <b>300 / 500 / 1.000 từ</b> (tích lũy, trước đây 150 / 300 / 600), có thêm yêu cầu <b>viết tay chữ Hán</b> và phần thi viết từ cấp 2.</p></div>
  <div class="lvcs">${[1,2,3].map(card).join('')}</div>
  <div class="sec-h">Lộ trình đề xuất</div>
  <ol class="road">
   <li><b>Học bài giáo trình</b> (Sơ cấp 1 → 4): nghe bài khóa gốc, từ mới, ngữ pháp, luyện nói có chấm điểm. Mỗi bài xong, làm bài kiểm tra cuối bài.</li>
   <li><b>Bổ sung chuẩn HSK</b> sau mỗi quyển: mở <a href="#" data-go-t="vocab">Từ vựng</a>, chọn “Bổ sung (ngoài giáo trình)” để học các từ chuẩn mà giáo trình chưa dạy; đọc các thẻ <a href="#" data-go-t="gram">Ngữ pháp</a> có nhãn “Bổ sung”.</li>
   <li><b>Ôn tập ngắt quãng 15 phút mỗi ngày</b> ở mục <a href="#" data-go-t="srs">Ôn tập</a>: máy tự xếp lịch, từ khó gặp lại sớm, từ dễ giãn dần (1 → 3 → 7 → 16 ngày…).</li>
   <li><b>Chữ Hán</b>: nhận mặt 655 chữ qua bộ thủ, Hán Việt và mẹo cấu tạo; tập viết tay đủ <b>250 chữ bắt buộc</b> (100 chữ cấp 1–2, 150 chữ cấp 3).</li>
   <li><b>Thi thử</b>: Sơ cấp 1–2 + phần bổ sung → làm đề HSK 1 rồi HSK 2; Sơ cấp 3–4 + phần bổ sung → đề HSK 3. Đạt từ 80% trở lên là sẵn sàng đăng ký thi.</li>
  </ol>
  <div class="sec-h">Giáo trình của bạn đối chiếu với chuẩn HSK</div>
  <div class="tbl-w"><table class="t cov"><tr><th>Quyển</th><th>Từ HSK 1</th><th>Từ HSK 2</th><th>Từ HSK 3</th><th>Ngữ pháp HSK 1/2/3</th></tr>${['b1','b2','b3','b4'].map(b=>`<tr><td>Sơ cấp ${b[1]}</td>${B[b].v.map(n=>`<td>${n}</td>`).join('')}<td>${B[b].g.join(' / ')}</td></tr>`).join('')}<tr><th>Bổ sung</th>${[1,2,3].map(l=>`<th>${cov[l].v-cov[l].vin}</th>`).join('')}<th>${[1,2,3].map(l=>cov[l].g-cov[l].gin).join(' / ')}</th></tr></table></div>
  <p class="note">Số từ/điểm ngữ pháp mà mỗi quyển dạy lần đầu (theo danh sách từ mới và phần ngữ pháp của bài). Dòng “Bổ sung” là phần chuẩn HSK chưa có trong giáo trình — đã được biên soạn đầy đủ ở đây kèm ví dụ, Hán Việt và âm thanh.</p>
  <div class="sec-h">Cấu trúc đề thi mới (mô phỏng trong mục Thi thử)</div>
  <div class="tbl-w"><table class="t fmt"><tr><th>Cấp</th><th>Phần thi</th><th>Số câu</th><th>Thời gian gợi ý</th></tr>${D.exams.map(e=>e.sections.map((s,i)=>`<tr>${i?'':`<td rowspan="${e.sections.length}">HSK ${e.level}</td>`}<td style="text-align:left">${runtime.esc(s.name)}<div class="note">${s.parts.map(p=>runtime.esc(p.title.replace(/^Phần \d+ – /,''))+' ('+p.items.length+')').join('; ')}</div></td><td>${s.parts.reduce((a,p)=>a+p.items.length,0)}</td><td>${s.min} phút</td></tr>`).join('')).join('')}</table></div>
  <div class="sec-h">Học nhanh – nhớ lâu</div>
  <div class="tips">
   <div class="tip"><b>Cầu nối Hán Việt</b><p>Mỗi từ đều ghi âm Hán Việt, nhiều từ gần như trùng nghĩa với tiếng Việt: 学习 <i>học tập</i>, 问题 <i>vấn đề</i>, 准备 <i>chuẩn bị</i>. Những từ này được đánh dấu <span class="pos cog">HV≈</span> — học rất nhanh.</p></div>
   <div class="tip"><b>Nhìn bộ đoán nghĩa, nhìn phần âm đoán đọc</b><p>Phần lớn chữ Hán là chữ hình thanh (phần nghĩa + phần âm): 妈 = 女 (nữ) + 马 (mǎ). Mục Chữ Hán giải thích cấu tạo từng chữ bằng tiếng Việt.</p></div>
   <div class="tip"><b>Học từ trong câu</b><p>Mỗi từ có một câu ví dụ có âm thanh, ưu tiên câu lấy từ chính bài khóa bạn đã học.</p></div>
   <div class="tip"><b>Nghe – nhại (shadowing)</b><p>Bấm nghe câu ví dụ, nói đuổi theo ngay 2–3 lần; bật “Mặt trước: âm thanh” ở mục Ôn tập để luyện nghe nhận từ.</p></div>
  </div>`;
  v.querySelectorAll('[data-go-t]').forEach(a=>a.onclick=e=>{e.preventDefault();renderHSK(a.dataset.goT)});
}

/* ---------- vocabulary ---------- */
function hVocab(v){
  const f=HSK.vf||(HSK.vf={q:'',src:'',st:''});
  v.innerHTML=`<div class="tools filt"><input class="inp" id="vq" placeholder="Tìm chữ Hán, pinyin, Hán Việt, nghĩa…" value="${runtime.esc(f.q)}" aria-label="Tìm từ">
   <select class="sel" id="vsrc" aria-label="Nguồn"><option value="">Tất cả</option><option value="in">Có trong giáo trình</option><option value="new">Bổ sung (ngoài giáo trình)</option><option value="cog">Từ Hán Việt gần nghĩa</option></select>
   <select class="sel" id="vst" aria-label="Trạng thái"><option value="">Mọi trạng thái</option><option value="0">Chưa học</option><option value="1">Đang học</option><option value="2">Đã thuộc</option></select></div>
   <div class="tools"><span class="note" id="vcount" style="flex:1;align-self:center"></span><button class="btn sm" id="vquiz">Kiểm tra nhanh</button><button class="btn sm pri" id="vcards">${runtime.IC.cards}Học các từ này</button></div>
   <div class="voc hv" id="vl"></div><div class="actions" style="justify-content:center;margin-top:10px"><button class="btn" id="vmore" hidden>Xem thêm</button></div>`;
  runtime.$('#vsrc').value=f.src;runtime.$('#vst').value=f.st;
  const strip=t=>String(t).normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').toLowerCase();
  let list=[],shown=0;
  const row=x=>`<div class="vw hvw" data-w="${runtime.esc(wid(x))}"><span class="han">${runtime.esc(x.w)}</span><span class="m"><span class="py" style="font-size:16px">${runtime.esc(x.py)}</span> <span class="hvn" title="Âm Hán Việt">${runtime.esc(x.hv||'')}</span>${x.cog?'<span class="pos cog" title="Từ Hán Việt có nghĩa gần tiếng Việt">HV≈</span>':''}<span class="pos">${runtime.esc(posVi(x.pos))}</span><span class="pos lvb">HSK${x.lv}</span>${x.les?`<button class="pos les" data-les="${x.les}" title="Mở bài học">${lesName(x.les)}</button>`:'<span class="pos add">Bổ sung</span>'}${['','<span class="dot l1" title="Đang học"></span>','<span class="dot l2" title="Đã thuộc"></span>'][wState(x)]}<br><span class="vi">${runtime.esc(x.vi)}</span></span>${sayWBtn(x)}<div class="wex" hidden><div class="zh han">${runtime.esc(x.ex.zh)} ${runtime.ttsBtn(x.ex.zh)}</div><div class="py xp">${runtime.esc(x.ex.py)}</div><div class="vi xv">${runtime.esc(x.ex.vi)}</div></div></div>`;
  const draw=()=>{const k=strip(f.q.trim());
    list=lvSel(HSK.d.vocab).filter(x=>(!k||strip(x.w+' '+x.py+' '+x.py.replace(/\s/g,'')+' '+x.hv+' '+x.vi).includes(k))&&(!f.src||(f.src==='in'?x.les:f.src==='new'?!x.les:x.cog))&&(f.st===''||String(wState(x))===f.st));
    runtime.$('#vcount').textContent=`${list.length} từ · chạm vào từ để xem câu ví dụ`;shown=0;runtime.$('#vl').innerHTML='';more()};
  const more=()=>{const n=Math.min(list.length,shown+80);runtime.$('#vl').insertAdjacentHTML('beforeend',list.slice(shown,n).map(row).join('')||'<p class="empty">Không có từ phù hợp.</p>');shown=n;runtime.$('#vmore').hidden=shown>=list.length};
  runtime.$('#vmore').onclick=more;
  runtime.$('#vq').oninput=e=>{f.q=e.target.value;draw()};runtime.$('#vsrc').onchange=e=>{f.src=e.target.value;draw()};runtime.$('#vst').onchange=e=>{f.st=e.target.value;draw()};
  runtime.$('#vl').onclick=e=>{if(e.target.closest('button'))return;const r=e.target.closest('.hvw');if(!r)return;const x=r.querySelector('.wex');x.hidden=!x.hidden;r.classList.toggle('open',!x.hidden)};
  runtime.$('#vcards').onclick=()=>srsSession(list.slice());
  runtime.$('#vquiz').onclick=()=>vocabQuiz(list.length>=8?list:lvSel(HSK.d.vocab));
  draw();
}
function vocabQuiz(pool){
  const qs=runtime.sample(pool,Math.min(10,pool.length));let i=0,ok=0;const wrong=[];
  const ov=runtime.overlay('Kiểm tra nhanh từ vựng');
  const opts=(x,k)=>{const same=HSK.d.vocab.filter(y=>y!==x&&y.lv===x.lv&&y[k]!==x[k]&&(k!=='vi'||y.pos===x.pos));const d=runtime.sample(same.length>=3?same:HSK.d.vocab.filter(y=>y!==x&&y[k]!==x[k]),3);return runtime.shuffle([x,...d])};
  const draw=()=>{
    if(i>=qs.length){const p=Math.round(ok/qs.length*100);ov.bar.style.width='100%';ov.stage.innerHTML=`<div class="s-title slide"><div class="han">${p>=80?'好!':'加油!'}</div><h2>Đúng ${ok}/${qs.length} (${p}%)</h2></div>${wrong.length?`<div class="voc" style="text-align:left;margin-top:12px">${wrong.map(x=>`<div class="vw"><span class="han">${runtime.esc(x.w)}</span><span class="m"><span class="py">${runtime.esc(x.py)}</span> <span class="hvn">${runtime.esc(x.hv)}</span><br><span class="vi">${runtime.esc(x.vi)}</span></span>${sayWBtn(x)}</div>`).join('')}</div>`:''}`;
      ov.bot.innerHTML='';const b=runtime.h('<button class="btn pri">Làm lượt mới</button>');b.onclick=()=>{ov.close();vocabQuiz(pool)};ov.bot.appendChild(b);if(wrong.length){const c=runtime.h('<button class="btn">Ôn các từ sai</button>');c.onclick=()=>{ov.close();srsSession(wrong)};ov.bot.appendChild(c)}return}
    const x=qs[i];ov.bar.style.width=(i/qs.length*100)+'%';const t=i%4;
    let q,o,lab;
    if(t===0){q=`<div class="han qbig">${runtime.esc(x.w)}</div><p class="note">Chọn nghĩa đúng</p>`;o=opts(x,'vi');lab=y=>runtime.esc(y.vi)}
    else if(t===1){q=`<button class="btn pri" data-play>${runtime.IC.spk}Nghe</button><p class="note">Nghe và chọn từ đúng</p>`;o=opts(x,'w');lab=y=>`<span class="han">${runtime.esc(y.w)}</span>`}
    else if(t===2){q=`<div class="qmean">${runtime.esc(x.vi)}</div><p class="note">Chọn chữ Hán đúng</p>`;o=opts(x,'w');lab=y=>`<span class="han">${runtime.esc(y.w)}</span>`}
    else{q=`<div class="han qbig">${runtime.esc(x.w)}</div><p class="note">Chọn phiên âm đúng</p>`;const alts=pyAlts(x.py);o=runtime.shuffle([x.py,...alts]).map(p=>({py:p,w:x.w,_ok:p===x.py}));lab=y=>`<span class="pyf">${runtime.esc(y.py)}</span>`}
    ov.stage.innerHTML=`<div class="slide qz">${q}<div class="qopts">${o.map((y,k)=>`<button class="opt txt big" data-k="${k}">${lab(y)}</button>`).join('')}</div><div class="qfb"></div></div>`;
    const pl=ov.stage.querySelector('[data-play]');if(pl){pl.onclick=()=>runtime.say(wKey(x));setTimeout(()=>runtime.say(wKey(x)),300)}
    ov.bot.innerHTML='';
    ov.stage.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{if(ov.stage.querySelector('.opt.right'))return;const y=o[+b.dataset.k];const good=t===3?y._ok:y===x;
      ov.stage.querySelectorAll('[data-k]').forEach((bb,k)=>{const yy=o[k];if(t===3?yy._ok:yy===x)bb.classList.add('right')});if(!good){b.classList.add('wrong');wrong.push(x)}else ok++;
      ov.stage.querySelector('.qfb').innerHTML=`<div class="result ${good?'good':'low'}">${good?'Đúng!':'Chưa đúng.'} <span class="han">${runtime.esc(x.w)}</span> <span class="py">${runtime.esc(x.py)}</span> · ${runtime.esc(x.hv||'')} — ${runtime.esc(x.vi)} ${sayWBtn(x)}</div>`;runtime.say(wKey(x));
      const n=runtime.h('<button class="btn pri">Tiếp →</button>');n.onclick=()=>{i++;draw()};ov.bot.appendChild(n)});
  };draw();
}
function pyAlts(py){ // plausible wrong-tone versions of a pinyin string
  const V='aeiouü',M={a:'āáǎà',e:'ēéěè',i:'īíǐì',o:'ōóǒò',u:'ūúǔù','ü':'ǖǘǚǜ'};const base=c=>{for(const k in M)if(M[k].includes(c))return[k,M[k].indexOf(c)];return null};
  const pos=[...py].map((c,i)=>[c,i]).filter(([c])=>base(c));const out=new Set();let guard=0;
  while(out.size<3&&guard++<60){const arr=[...py];const n=pos.length?1+(Math.random()*Math.min(2,pos.length)|0):0;for(const[c,i]of runtime.sample(pos,n)){const[b,t]=base(c);let nt=(t+1+(Math.random()*3|0))%4;arr[i]=M[b][nt]}const s=arr.join('');if(s!==py)out.add(s)}
  return [...out].slice(0,3);
}

/* ---------- SRS review ---------- */
function hSRS(v){
  const lv=HSK.lv,due=srsDue(lv),nw=srsNew(lv);const t=today();if(hst.nd!==t){hst.nd=t;hst.nn=0;saveH()}
  const left=Math.max(0,hst.np-hst.nn);const total=lvSel(HSK.d.vocab).length;const known=lvSel(HSK.d.vocab).filter(x=>wState(x)===2).length,learning=lvSel(HSK.d.vocab).filter(x=>wState(x)===1).length;
  v.innerHTML=`<div class="srs-top"><div class="stat"><b>${due.length}</b><span>từ đến hạn ôn</span></div><div class="stat"><b>${Math.min(left,nw.length)}</b><span>từ mới hôm nay</span></div><div class="stat"><b>${learning}</b><span>đang học</span></div><div class="stat"><b>${known}</b><span>đã thuộc (≥ 21 ngày)</span></div></div>
  <p class="note">Phạm vi: ${HSK.lv?'HSK '+HSK.lv:'HSK 1–3'} · ${total} từ. Ôn tập ngắt quãng: trả lời “Quên / Khó / Nhớ / Dễ”, máy tự hẹn ngày gặp lại từ đó. Mỗi ngày chỉ cần 10–15 phút.</p>
  <div class="tools"><label class="note">Từ mới mỗi ngày <select class="sel" id="snp">${[5,10,15,20,30].map(n=>`<option ${n===hst.np?'selected':''}>${n}</option>`).join('')}</select></label>
  <label class="note">Mặt trước thẻ <select class="sel" id="sfr"><option value="zh">Chữ Hán</option><option value="au">Âm thanh (luyện nghe)</option><option value="vi">Nghĩa tiếng Việt (luyện nhớ chữ)</option></select></label></div>
  <div class="actions"><button class="btn pri" id="sgo" ${due.length||Math.min(left,nw.length)?'':'disabled'}>Bắt đầu ôn tập (${due.length+Math.min(left,nw.length)} thẻ)</button><button class="btn" id="sreset">Xóa lịch ôn ${HSK.lv?'HSK '+HSK.lv:''}</button></div>
  ${!due.length&&!left?'<div class="result good">Hôm nay bạn đã hoàn thành! Hẹn gặp lại ngày mai.</div>':''}`;
  runtime.$('#sfr').value=hst.front;runtime.$('#sfr').onchange=e=>{hst.front=e.target.value;saveH()};
  runtime.$('#snp').onchange=e=>{hst.np=+e.target.value;saveH();drawTab()};
  runtime.$('#sgo').onclick=()=>srsSession([...due.sort((a,b)=>hst.srs[wid(a)].d-hst.srs[wid(b)].d),...nw.slice(0,Math.min(left,nw.length))],true);
  runtime.$('#sreset').onclick=()=>{if(!confirm('Xóa toàn bộ lịch ôn tập của phạm vi này?'))return;lvSel(HSK.d.vocab).forEach(x=>delete hst.srs[wid(x)]);saveH();drawTab()};
}
function srsSession(cards,daily){
  if(!cards.length)return;let q=cards.slice(),done=0;const n0=q.length;
  const ov=runtime.overlay('Ôn tập từ vựng');ov.onclose=()=>{if(runtime.S.view==='hsk')drawTab()};
  const draw=()=>{
    if(!q.length){ov.bar.style.width='100%';ov.stage.innerHTML=`<div class="s-title slide"><div class="han">好!</div><h2>Hoàn thành ${n0} thẻ</h2><p class="note">Lịch ôn đã được cập nhật. Quay lại vào ngày mai để ôn các từ đến hạn.</p></div>`;ov.bot.innerHTML='';const b=runtime.h('<button class="btn pri">Đóng</button>');b.onclick=()=>ov.close();ov.bot.appendChild(b);return}
    const x=q[0];ov.bar.style.width=(done/(done+q.length)*100)+'%';const fr=hst.front;const isNew=!hst.srs[wid(x)];
    const front=fr==='au'?`<button class="btn pri big" data-play>${runtime.IC.spk}Nghe lại</button><p class="note">Nghe và nhớ lại: chữ gì, nghĩa gì?</p>`:fr==='vi'?`<div class="qmean">${runtime.esc(x.vi)}</div><p class="note">Nhớ lại chữ Hán và cách đọc</p>`:`<div class="han qbig">${runtime.esc(x.w)}</div>`;
    ov.stage.innerHTML=`<div class="slide srs-card">${isNew?'<span class="pos add">Từ mới</span>':''}<span class="pos lvb">HSK${x.lv}</span>${front}<div class="srs-back" hidden>${fr!=='zh'?`<div class="han qbig">${runtime.esc(x.w)}</div>`:''}<div class="pyf">${runtime.esc(x.py)} ${sayWBtn(x)}</div><div class="hvl">Hán Việt: <b>${runtime.esc(x.hv||'—')}</b>${x.cog?' <span class="pos cog">HV≈</span>':''} · ${runtime.esc(posVi(x.pos))}</div><div class="qmean">${runtime.esc(x.vi)}</div><div class="exi"><div class="zh">${runtime.esc(x.ex.zh)} ${runtime.ttsBtn(x.ex.zh)}</div><div class="py xp">${runtime.esc(x.ex.py)}</div><div class="vi xv">${runtime.esc(x.ex.vi)}</div></div>${x.les?`<button class="pos les" data-les="${x.les}">${lesName(x.les)}</button>`:''}</div></div>`;
    const pl=ov.stage.querySelector('[data-play]');if(pl){pl.onclick=()=>runtime.say(wKey(x));runtime.say(wKey(x))}
    ov.bot.innerHTML='';const show=runtime.h('<button class="btn pri">Hiện đáp án</button>');ov.bot.appendChild(show);
    show.onclick=()=>{ov.stage.querySelector('.srs-back').hidden=false;runtime.say(wKey(x));ov.bot.innerHTML='';
      const nxt=s=>{const it=hst.srs[wid(x)];return s===0?'<1 ngày':!it||!it.r?(s===3?'3 ngày':'1 ngày'):Math.round(Math.max(it.i,1)*(s===1?1.2:s===2?it.e:it.e*1.3))+' ngày'};
      [['Quên',0,'bad'],['Khó',1,''],['Nhớ',2,'pri'],['Dễ',3,'']].forEach(([t,g,c])=>{const b=runtime.h(`<button class="btn ${c==='pri'?'pri':''} grade ${c}">${t}<small>${nxt(g)}</small></button>`);b.onclick=()=>{q.shift();if(isNew&&daily){hst.nn++;}srsGrade(x,g);if(g===0)q.splice(Math.min(3,q.length),0,x);else done++;draw()};ov.bot.appendChild(b)})};
  };draw();
}

/* ---------- grammar ---------- */
function hGram(v){
  const G=lvSel(HSK.d.grammar);const by={};G.forEach(g=>(by[g.lv]=by[g.lv]||[]).push(g));
  v.innerHTML=`<p class="note">Toàn bộ điểm ngữ pháp sơ cấp của đại cương HSK 3.0 (cấp 1–3), sắp theo trình tự học. Mỗi thẻ có công thức, giải thích, mẹo nhớ, câu ví dụ có âm thanh, lỗi người Việt hay mắc và bài trắc nghiệm.</p>`+
  Object.keys(by).map(lv=>`<div class="sec-h">HSK ${lv} · ${by[lv].length} điểm</div><div class="glist">${by[lv].map(g=>{const s=hst.g[g.id];return `<button class="gi" data-g="${g.id}"><span class="gid">${g.id}</span><span class="gt"><b>${runtime.esc(g.title)}</b><span class="note">${runtime.esc(g.cat)} · <span class="han">${runtime.esc(g.pat.length<60?g.pat:'')}</span></span></span><span class="gs">${s!=null?`<span class="score ${s>=100?'':'mid'}">${s}%</span>`:''}${g.les?`<span class="pos">${lesName(g.les)}</span>`:'<span class="pos add">Bổ sung</span>'}</span></button>`}).join('')}</div>`).join('');
  v.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>gramCard(G,G.findIndex(g=>g.id===b.dataset.g)));
}
function gramCard(G,i){
  const ov=runtime.overlay('Ngữ pháp HSK');ov.querySelector('.prog').remove();ov.onclose=()=>{if(runtime.S.view==='hsk'&&HSK.tab==='gram')drawTab()};
  const draw=()=>{const g=G[i];ov.querySelector('.tt').textContent=`Ngữ pháp HSK ${g.lv} · ${g.id}`;
    ov.stage.innerHTML=`<article class="gcard"><div class="eyebrow">${runtime.esc(g.cat)} · HSK ${g.lv} ${g.les?`· <button class="pos les" data-les="${g.les}">Đã học ở ${lesName(g.les)}</button>`:'· <span class="pos add">Bổ sung ngoài giáo trình</span>'}</div><h2>${runtime.esc(g.title)}</h2>
    <div class="pat">${runtime.esc(g.pat)}</div><div class="prose"><p>${runtime.md(g.exp)}</p></div><div class="tipbox"><b>Mẹo nhớ</b> ${runtime.md(g.tip)}</div>
    <div class="sub-h">Ví dụ</div><div class="ex">${g.ex.map(x=>`<div class="exi"><div class="zh">${runtime.esc(x.zh)} ${runtime.ttsBtn(x.zh)}</div><div class="py xp">${runtime.esc(x.py)}</div><div class="vi xv">${runtime.esc(x.vi)}</div></div>`).join('')}</div>
    ${g.err.length?`<div class="sub-h">Lỗi thường gặp của người Việt</div><div class="errs">${g.err.map(e=>`<div class="err"><div class="w">✗ <span class="han">${runtime.esc(e.w)}</span></div><div class="r">✓ <span class="han">${runtime.esc(e.r)}</span> ${runtime.ttsBtn(e.r)}</div><div class="note">${runtime.esc(e.why)}</div></div>`).join('')}</div>`:''}
    <div class="sub-h">Tự kiểm tra</div><div class="gq">${g.quiz.map((q,k)=>`<div class="q" data-q="${k}"><div class="qtext">${runtime.esc(q.q)}</div><div class="opts">${q.o.map((o,j)=>`<button class="opt ${/[㐀-鿿]/.test(o)?'han':'txt'}" data-j="${j}">${runtime.esc(o)}</button>`).join('')}</div></div>`).join('')}</div><div class="gres"></div>
    <p class="note" style="margin-top:14px">Thuật ngữ trong đại cương: <span class="han">${runtime.esc(g.items)}</span></p></article>`;
    let ans=0,right=0;
    ov.stage.querySelectorAll('.q').forEach(qe=>{const q=g.quiz[+qe.dataset.q];qe.querySelectorAll('[data-j]').forEach(b=>b.onclick=()=>{if(qe.dataset.done)return;qe.dataset.done=1;ans++;const j=+b.dataset.j;qe.querySelectorAll('[data-j]')[q.a].classList.add('right');if(j===q.a)right++;else b.classList.add('wrong');
      if(ans===g.quiz.length){const p=Math.round(right/ans*100);hst.g[g.id]=Math.max(hst.g[g.id]||0,p);saveH();ov.stage.querySelector('.gres').innerHTML=`<div class="result ${p>=100?'good':p>=50?'mid':'low'}">Đúng ${right}/${ans}${p>=100?' — đã nắm vững điểm ngữ pháp này!':' — đọc lại phần giải thích rồi thử lại nhé.'}</div>`}})});
    ov.bot.innerHTML='';const p=runtime.h(`<button class="btn" ${i?'':'disabled'}>← Trước</button>`),n=runtime.h(`<button class="btn pri" ${i<G.length-1?'':'disabled'}>Tiếp →</button>`);p.onclick=()=>{i--;draw();ov.querySelector('.ov-body').scrollTo(0,0)};n.onclick=()=>{i++;draw();ov.querySelector('.ov-body').scrollTo(0,0)};ov.bot.append(p,n);
  };draw();
}

/* ---------- characters ---------- */
function hChars(v){
  const f=HSK.cf||(HSK.cf={q:'',w:false});
  v.innerHTML=`<p class="note">Chữ nhận biết theo đại cương HSK mới. Chữ có dấu ✍ thuộc danh sách <b>chữ phải viết tay</b> (cấp 1–2: 100 chữ; cấp 3: 150 chữ). Chạm vào chữ để xem thứ tự nét, cấu tạo, mẹo nhớ và tập viết.</p>
  <div class="tools filt"><input class="inp" id="cq" placeholder="Tìm chữ, pinyin, Hán Việt, nghĩa…" value="${runtime.esc(f.q)}" aria-label="Tìm chữ"><label class="chip" style="display:inline-flex;gap:6px;align-items:center"><input type="checkbox" id="cw" ${f.w?'checked':''}>Chỉ chữ viết tay</label></div>
  <div class="note" id="ccount"></div><div class="cgrid" id="cg"></div>`;
  const strip=t=>String(t).normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').toLowerCase();
  let list=[];
  const draw=()=>{const k=strip(f.q.trim());list=lvSel(HSK.d.chars).filter(c=>(!f.w||c.w)&&(!k||strip(c.c+' '+c.py+' '+c.hv+' '+c.vi).includes(k)));
    const wr=list.filter(c=>hst.c[c.c]).length;
    runtime.$('#ccount').textContent=`${list.length} chữ · đã tập viết ${wr}`;
    runtime.$('#cg').innerHTML=list.map((c,i)=>`<button class="ct ${hst.c[c.c]?'done':''}" data-i="${i}"><span class="han">${runtime.esc(c.c)}</span><span class="py">${runtime.esc(c.py.split(/[,/]/)[0])}</span><span class="hvc">${runtime.esc(c.hv||'')}</span>${c.w?'<span class="wmark" title="Chữ viết tay">✍</span>':''}</button>`).join('')||'<p class="empty">Không có chữ phù hợp.</p>'};
  runtime.$('#cq').oninput=e=>{f.q=e.target.value;draw()};runtime.$('#cw').onchange=e=>{f.w=e.target.checked;draw()};
  runtime.$('#cg').onclick=e=>{const b=e.target.closest('[data-i]');if(b)charCard(list,+b.dataset.i)};
  draw();loadHW();
}
async function charCard(list,i){
  const ov=runtime.overlay('Chữ Hán HSK');ov.querySelector('.prog').remove();ov.onclose=()=>{if(runtime.S.view==='hsk'&&HSK.tab==='chars')drawTab()};
  const hw=await loadHW();const col=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  let writer=null;
  const draw=()=>{const c=list[i];const data=hw[c.c];
    const words=c.words.map(w=>HSK.d.vocab.find(x=>x.w===w)).filter(Boolean);
    ov.querySelector('.tt').textContent=`Chữ Hán HSK ${c.lv} · ${i+1}/${list.length}`;
    ov.stage.innerHTML=`<div class="ccard"><div class="cpad-w"><div class="grid cpad"></div><div class="tools" style="justify-content:center;margin-top:8px"><button class="btn sm pri" data-a="anim">${runtime.IC.play}Thứ tự nét</button><button class="btn sm" data-a="quiz">✍ Tập viết</button><button class="btn sm" data-a="recall">Viết thuộc lòng</button></div><div class="cmsg note" role="status">${data?data.strokes.length+' nét':''}</div></div>
    <div class="cinfo"><div class="cbig"><span class="han">${runtime.esc(c.c)}</span><span><span class="pyf">${runtime.esc(c.py)}</span> ${runtime.ttsBtn('c:'+c.c)}<br><span class="hvl">Hán Việt: <b>${runtime.esc(c.hv||'—')}</b></span></span></div>
    <div class="qmean">${runtime.esc(c.vi||'')}</div>
    <div class="kvs"><div><span class="note">Bộ thủ</span><b class="han">${runtime.esc(c.rad||'')}</b> ${runtime.esc(radName(c.rad))}</div><div><span class="note">Cấu tạo</span>${runtime.esc(c.mn||'')}</div>${c.hint?`<div class="tipbox"><b>Mẹo nhớ</b> ${runtime.esc(c.hint)}</div>`:''}<div><span class="note">Cấp</span>HSK ${c.lv}${c.w?` · <b>chữ phải viết tay</b> (nhóm ${c.w==='1-2'?'cấp 1–2':'cấp 3'})`:''}</div></div>
    ${words.length?`<div class="sub-h">Từ thường gặp</div><div class="voc">${words.map(x=>`<div class="vw"><span class="han">${runtime.esc(x.w)}</span><span class="m"><span class="py">${runtime.esc(x.py)}</span> <span class="hvn">${runtime.esc(x.hv)}</span><br><span class="vi">${runtime.esc(x.vi)}</span></span>${sayWBtn(x)}</div>`).join('')}</div>`:''}</div></div>`;
    const pad=ov.stage.querySelector('.cpad'),msg=ov.stage.querySelector('.cmsg');writer=null;
    if(data&&window.HanziWriter){const size=pad.clientWidth||240;writer=runtime.HanziWriter.create(pad,c.c,{width:size,height:size,padding:14,showOutline:true,strokeColor:col('--ink'),outlineColor:col('--line'),drawingColor:col('--jade'),highlightColor:col('--jade'),radicalColor:col('--jade'),strokeAnimationSpeed:1,delayBetweenStrokes:250,charDataLoader:(c2,done)=>done(data)})}
    else{pad.textContent=c.c;msg.textContent='Chưa có dữ liệu nét cho chữ này.'}
    const quiz=recall=>{if(!writer)return;if(recall){writer.hideCharacter();writer.hideOutline()}else{writer.showOutline()}msg.textContent=recall?'Viết thuộc lòng (không có nét mờ)…':'Tô theo nét mờ, đúng thứ tự…';
      writer.quiz({showHintAfterMisses:recall?4:3,onMistake:s=>{msg.textContent=`Nét ${s.strokeNum+1} chưa đúng – thử lại.`},onCorrectStroke:s=>{msg.textContent=`Đúng nét ${s.strokeNum+1}/${s.strokeNum+1+s.strokesRemaining}`},onComplete:s=>{msg.textContent=`Hoàn thành! Số lần sai: ${s.totalMistakes}.`;hst.c[c.c]=1;saveH();if(recall)writer.showOutline()}})};
    ov.stage.querySelector('[data-a="anim"]').onclick=()=>{if(writer){writer.showOutline();writer.animateCharacter()}runtime.say('c:'+c.c)};
    ov.stage.querySelector('[data-a="quiz"]').onclick=()=>quiz(false);
    ov.stage.querySelector('[data-a="recall"]').onclick=()=>quiz(true);
    ov.bot.innerHTML='';const p=runtime.h(`<button class="btn" ${i?'':'disabled'}>← Trước</button>`),n=runtime.h(`<button class="btn pri" ${i<list.length-1?'':'disabled'}>Tiếp →</button>`);p.onclick=()=>{i--;draw()};n.onclick=()=>{i++;draw()};ov.bot.append(p,n);
  };draw();
}
const RADV={"亻":"nhân đứng – người","人":"nhân – người","氵":"ba chấm thủy – nước","扌":"tài gảy – tay","艹":"thảo đầu – cỏ","口":"khẩu – miệng","女":"nữ – phụ nữ","子":"tử – con","木":"mộc – cây","日":"nhật – mặt trời","月":"nguyệt/nhục – trăng, thịt","目":"mục – mắt","讠":"ngôn – lời nói","纟":"mịch – tơ","钅":"kim – kim loại","饣":"thực – ăn","忄":"tâm đứng – lòng","心":"tâm – tim","辶":"sước – bước đi","足":"túc – chân","疒":"nạch – bệnh","宀":"miên – mái nhà","广":"nghiễm – mái hiên","门":"môn – cửa","土":"thổ – đất","火":"hỏa – lửa","灬":"hỏa – lửa","雨":"vũ – mưa","⺮":"trúc – tre","竹":"trúc – tre","衤":"y – áo","衣":"y – áo","礻":"thị – thần","贝":"bối – tiền của","车":"xa – xe","马":"mã – ngựa","鸟":"điểu – chim","鱼":"ngư – cá","虫":"trùng – sâu bọ","犭":"khuyển – thú","米":"mễ – gạo","田":"điền – ruộng","石":"thạch – đá","王":"vương/ngọc – ngọc","刂":"đao đứng – dao","刀":"đao – dao","力":"lực – sức","又":"hựu – tay","寸":"thốn – tấc","工":"công – việc","巾":"cân – khăn","山":"sơn – núi","大":"đại – to","小":"tiểu – nhỏ","十":"thập – mười","八":"bát – tám","一":"nhất – một","冫":"băng – nước đá","阝":"phụ/ấp – gò, thành","厂":"hán – sườn núi","彳":"xích – bước chân","夂":"tri – đi chậm","攵":"phộc – đánh","欠":"khiếm – há miệng","页":"hiệt – đầu","见":"kiến – thấy","皿":"mãnh – bát đĩa","耳":"nhĩ – tai","白":"bạch – trắng","立":"lập – đứng","穴":"huyệt – hang","禾":"hòa – lúa","方":"phương – vuông","文":"văn – chữ","父":"phụ – cha","止":"chỉ – dừng","尸":"thi – thân người","戈":"qua – giáo","斤":"cân – rìu","户":"hộ – cửa","舌":"thiệt – lưỡi","身":"thân – thân mình","酉":"dậu – bình rượu","青":"thanh – xanh","音":"âm – âm thanh","风":"phong – gió","自":"tự – tự mình","老":"lão – già","士":"sĩ – học trò","夕":"tịch – buổi tối","儿":"nhi – trẻ con","几":"kỷ – ghế","冖":"mịch – trùm","勹":"bao – bọc","爫":"trảo – móng vuốt","囗":"vi – vây quanh","弓":"cung – cung","毛":"mao – lông","气":"khí – hơi","牛":"ngưu – trâu bò","羊":"dương – dê","手":"thủ – tay","水":"thủy – nước","言":"ngôn – lời","食":"thực – ăn","金":"kim – kim loại","示":"thị – báo hiệu","走":"tẩu – chạy","丶":"chủ – chấm","丿":"phiệt – nét phẩy","乙":"ất","亠":"đầu","二":"nhị – hai","匕":"chủy – thìa","卜":"bốc – bói","厶":"khư – riêng","廾":"củng – chắp tay","尢":"uông – què","己":"kỷ – bản thân","干":"can – khiên","幺":"yêu – nhỏ","彡":"sam – lông","戶":"hộ – cửa","支":"chi – cành","比":"tỷ – so","氏":"thị – họ","爪":"trảo – móng","片":"phiến – mảnh","犬":"khuyển – chó","玉":"ngọc","瓜":"qua – dưa","瓦":"ngõa – ngói","甘":"cam – ngọt","生":"sinh – sống","用":"dụng – dùng","疋":"thất – đơn vị vải","癶":"bát – gạt ngược","皮":"bì – da","矢":"thỉ – tên","网":"võng – lưới","罒":"võng – lưới","羽":"vũ – lông vũ","而":"nhi","耂":"lão – già","聿":"duật – bút","臣":"thần","至":"chí – đến","臼":"cữu – cối","舟":"chu – thuyền","色":"sắc – màu","西":"tây","覀":"á – che","角":"giác – sừng","谷":"cốc – thung lũng","豆":"đậu – hạt đậu","赤":"xích – đỏ","里":"lý – làng","长":"trường – dài","非":"phi – không phải","面":"diện – mặt","首":"thủ – đầu","香":"hương – thơm","高":"cao","黑":"hắc – đen","齿":"xỉ – răng","丨":"cổn – nét sổ","亅":"quyết – nét móc","冂":"quynh – vùng biên","凵":"khảm – há miệng","匚":"phương – hộp","卩":"tiết – đốt tre","入":"nhập – vào","口口":"khẩu"};
const radName=r=>RADV[r]||'';

/* ---------- mock exams ---------- */
function hExam(v){
  const E=HSK.d.exams.filter(e=>!HSK.lv||e.level===HSK.lv);
  v.innerHTML=`<p class="note">Đề luyện mô phỏng cấu trúc bài thi HSK cấp 1–3 theo đại cương mới (thi chính thức từ 13/12/2026): nghe hiểu, đọc hiểu và (từ cấp 2) viết. Phần nghe có âm thanh, được nghe tối đa 2 lần mỗi câu như khi thi thật; có tính giờ từng phần. Điểm hiển thị theo tỉ lệ % câu đúng — thang điểm chính thức có thể khác.</p>
  <div class="exams">${E.map(e=>{const n=e.sections.reduce((a,s)=>a+s.parts.reduce((b,p)=>b+p.items.length,0),0);const m=e.sections.reduce((a,s)=>a+s.min,0);const r=hst.ex[e.level];
   return `<div class="exc"><div class="han exl">HSK ${e.level}</div><b>${runtime.esc(e.title)}</b><div class="note">${n} câu · ${m} phút · ${e.sections.map(s=>runtime.esc(s.name.split(' ')[0]+' '+s.name.split(' ')[1])).join(' · ')}</div>${r?`<div>Lần gần nhất: <b>${r.last}%</b> · Cao nhất: <b class="score">${r.best}%</b></div>`:''}<div class="tools"><button class="btn pri" data-ex="${e.level}">Bắt đầu thi</button><button class="btn" data-pr="${e.level}">Luyện không tính giờ</button></div></div>`}).join('')}</div>`;
  v.querySelectorAll('[data-ex]').forEach(b=>b.onclick=()=>examRun(HSK.d.exams.find(e=>e.level===+b.dataset.ex),true));
  v.querySelectorAll('[data-pr]').forEach(b=>b.onclick=()=>examRun(HSK.d.exams.find(e=>e.level===+b.dataset.pr),false));
}
function examRun(E,timed){
  // flatten: pages = parts, keep listening index for audio
  const pages=[];let li=0;
  E.sections.forEach((s,si)=>s.parts.forEach((p,pi)=>{const items=p.items.map(it=>({...it,li:it.s?li++:-1,ans:null,plays:0}));pages.push({s,si,p,pi,items})}));
  let pg=0,secStart=Date.now(),curSec=0,timer=0,finished=false;
  const ov=runtime.overlay(E.title);const showPy=E.pinyin&&runtime.prefs.py;
  const tEl=runtime.h('<span class="ex-timer"></span>');ov.querySelector('.ov-top').insertBefore(tEl,ov.querySelector('[data-x]'));
  const oldClose=ov.close;ov.close=ov.querySelector('[data-x]').onclick=()=>{if(!finished&&!confirm('Thoát bài thi? Kết quả sẽ không được lưu.'))return;clearInterval(timer);oldClose()};
  const secPages=si=>pages.filter(x=>x.si===si);
  const tick=()=>{if(!timed){tEl.textContent='';return}const s=E.sections[curSec];const left=s.min*60-(Date.now()-secStart)/1000;tEl.textContent=`⏱ ${runtime.fmt(left)}`;tEl.classList.toggle('warn',left<60);
    if(left<=0){const nx=pages.findIndex(x=>x.si>curSec);alert(`Hết giờ phần ${s.name}.`);if(nx<0)finish();else go(nx)}};
  if(timed)timer=setInterval(tick,1000);
  const ptxt=(t,p)=>`<span class="han">${runtime.esc(t)}</span>${p&&showPy?`<div class="py xp">${runtime.esc(p)}</div>`:''}`;
  const go=n=>{runtime.stopAudio();pg=n;if(pages[pg].si!==curSec){curSec=pages[pg].si;secStart=Date.now()}draw();ov.querySelector('.ov-body').scrollTo(0,0)};
  function itemHTML(P,it,k){
    const t=P.p.type;let head='';
    if(it.s)head=`<button class="btn sm lis" data-play="${k}">${runtime.IC.spk}Nghe <small>(còn ${2-it.plays} lượt)</small></button>`;
    if(it.t)head+=`<div class="qtext">${ptxt(it.t,it.tp)}</div>`;
    if(it.q&&t!=='write')head+=`<div class="qtext ${t==='tf'?'tfq':''}">${t==='tf'?'★ ':''}${ptxt(it.q,it.qp)}</div>`;
    let body='';
    if(t==='pic')body=`<div class="pics">${it.o.map((o,j)=>`<button class="pic ${it.ans===j?'sel':''}" data-j="${j}" aria-label="Tranh ${'ABC'[j]}"><span class="emo">${o}</span><span class="lab">${'ABC'[j]}</span></button>`).join('')}</div>`;
    else if(t==='mc')body=`<div class="opts col">${it.o.map((o,j)=>`<button class="opt ${/[㐀-鿿]/.test(o)?'han':'txt'} ${it.ans===j?'sel':''}" data-j="${j}"><b>${'ABC'[j]}</b> ${runtime.esc(o)}${it.op&&showPy?`<span class="py xp"> ${runtime.esc(it.op[j])}</span>`:''}</button>`).join('')}</div>`;
    else if(t==='tf')body=`<div class="opts"><button class="opt big ${it.ans===0?'sel':''}" data-j="0">✓ 对 Đúng</button><button class="opt big ${it.ans===1?'sel':''}" data-j="1">✗ 错 Sai</button></div>`;
    else if(t==='write')body=`<div class="qtext"><span class="han">${runtime.esc(it.q)}</span></div><div class="tools"><input class="inp han wr" data-w="${k}" value="${runtime.esc(it.ans||'')}" maxlength="4" placeholder="Viết chữ Hán" aria-label="Đáp án"><button class="btn sm" data-hw="${k}">✍ Viết tay</button></div>`;
    else if(t==='order'){const used=it.ans||[];body=`<div class="ord-a han">${used.map(j=>`<button class="opt han" data-u="${j}">${runtime.esc(it.w[j])}</button>`).join('')||'<span class="note">Chạm các từ bên dưới theo đúng thứ tự</span>'}</div><div class="opts">${it.w.map((w,j)=>used.includes(j)?'':`<button class="opt han" data-o="${j}">${runtime.esc(w)}</button>`).join('')}</div>`}
    return `<div class="exq" data-k="${k}"><div class="qn">${k+1+pages.slice(0,pg).filter(x=>x.si===P.si).reduce((a,x)=>a+x.items.length,0)}</div><div class="qb">${head}${body}</div></div>`;
  }
  function draw(){
    const P=pages[pg];ov.bar.style.width=(pg/pages.length*100)+'%';tick();
    ov.stage.innerHTML=`<div class="exam"><div class="eyebrow">${runtime.esc(P.s.name)}</div><h2>${runtime.esc(P.p.title)}</h2><div class="exl-items">${P.items.map((it,k)=>itemHTML(P,it,k)).join('')}</div></div>`;
    const st=ov.stage;
    st.querySelectorAll('.exq').forEach(q=>{const it=P.items[+q.dataset.k];const t=P.p.type;
      const re=()=>{const k=+q.dataset.k;q.outerHTML=itemHTML(P,it,k);bind(st.querySelector(`.exq[data-k="${k}"]`))};
      const bind=q=>{
        const pl=q.querySelector('[data-play]');if(pl)pl.onclick=async()=>{const c=HSK.x&&HSK.x[E.level]&&HSK.x[E.level][it.li];if(!c){for(const x of it.s)await runtime.say(x[1]);return}if(it.plays>=2&&timed)return;it.plays++;pl.querySelector('small').textContent=`(còn ${Math.max(0,2-it.plays)} lượt)`;pl.disabled=true;await playSeg(c);pl.disabled=timed&&it.plays>=2};
        if(pl&&timed&&it.plays>=2)pl.disabled=true;
        q.querySelectorAll('[data-j]').forEach(b=>b.onclick=()=>{it.ans=+b.dataset.j;q.querySelectorAll('[data-j]').forEach(x=>x.classList.toggle('sel',x===b))});
        const wi=q.querySelector('[data-w]');if(wi)wi.oninput=()=>{it.ans=wi.value.trim()};
        const hb=q.querySelector('[data-hw]');if(hb)hb.onclick=()=>hwAnswer(it.a,ch=>{it.ans=ch;wi.value=ch});
        q.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{it.ans=[...(it.ans||[]),+b.dataset.o];re()});
        q.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>{it.ans=(it.ans||[]).filter(j=>j!==+b.dataset.u);if(!it.ans.length)it.ans=null;re()});
      };bind(q)});
    ov.bot.innerHTML='';
    const prevOk=pg>0&&(!timed||pages[pg-1].si===curSec);
    const pb=runtime.h(`<button class="btn" ${prevOk?'':'disabled'}>← Phần trước</button>`);pb.onclick=()=>go(pg-1);
    const last=pg===pages.length-1;const nextSec=pages[pg+1]&&pages[pg+1].si!==P.si;
    const nb=runtime.h(`<button class="btn pri">${last?'Nộp bài':nextSec?'Sang phần thi tiếp →':'Phần tiếp →'}</button>`);
    nb.onclick=()=>{const un=P.items.filter(it=>it.ans==null||it.ans==='').length;if(last){const all=pages.reduce((a,x)=>a+x.items.filter(it=>it.ans==null||it.ans==='').length,0);if(all&&!confirm(`Còn ${all} câu chưa trả lời. Nộp bài?`))return;finish()}else if(nextSec&&timed){if(!confirm(`Chuyển sang ${pages[pg+1].s.name}? Bạn sẽ không quay lại phần ${P.s.name} được.${un?` (Còn ${un} câu chưa làm ở trang này.)`:''}`))return;go(pg+1)}else go(pg+1)};
    ov.bot.append(pb,nb);
  }
  const norm=s=>String(s||'').replace(/[\s，。！？、,.!?]/g,'');
  const correct=(P,it)=>P.p.type==='write'?norm(it.ans)===norm(it.a):P.p.type==='order'?Array.isArray(it.ans)&&norm(it.ans.map(j=>it.w[j]).join(''))===norm(it.a):it.ans===it.a;
  function finish(){
    finished=true;clearInterval(timer);runtime.stopAudio();tEl.textContent='';ov.querySelector('.ov-body').scrollTo(0,0);
    const secs=E.sections.map((s,si)=>{const its=secPages(si).flatMap(P=>P.items.map(it=>[P,it]));const r=its.filter(([P,it])=>correct(P,it)).length;return {name:s.name,r,n:its.length}});
    const R=secs.reduce((a,s)=>a+s.r,0),N=secs.reduce((a,s)=>a+s.n,0),pct=Math.round(R/N*100);
    if(timed){const o=hst.ex[E.level]||{best:0};hst.ex[E.level]={best:Math.max(o.best,pct),last:pct,date:today()};saveH()}
    ov.bar.style.width='100%';
    const lvl=pct>=80?['good','Rất tốt! Bạn đã sẵn sàng cho kỳ thi.']:pct>=60?['mid','Đạt mức khá — ôn thêm các câu sai rồi thi lại.']:['low','Cần ôn thêm — xem lại từ vựng và ngữ pháp của cấp này.'];
    ov.stage.innerHTML=`<div class="exam"><div class="s-title"><div class="han">${pct>=60?'及格':'加油'}</div><h2>${R}/${N} câu đúng · ${pct}%</h2></div><div class="result ${lvl[0]}">${lvl[1]}</div>
    <div class="tbl-w"><table class="t"><tr><th>Phần thi</th><th>Đúng</th><th>%</th></tr>${secs.map(s=>`<tr><td style="text-align:left">${runtime.esc(s.name)}</td><td>${s.r}/${s.n}</td><td>${Math.round(s.r/s.n*100)}%</td></tr>`).join('')}</table></div>
    <div class="sub-h">Xem lại đáp án</div><div class="rev">${pages.map(P=>`<div class="sub-h">${runtime.esc(P.s.name)} · ${runtime.esc(P.p.title)}</div>`+P.items.map((it,k)=>{const ok=correct(P,it);const t=P.p.type;const A=t==='write'||t==='order'?it.a:t==='tf'?['对 Đúng','错 Sai'][it.a]:t==='pic'?it.o[it.a]:it.o[it.a];const U=it.ans==null||it.ans===''?'—':t==='write'?it.ans:t==='order'?it.ans.map(j=>it.w[j]).join(''):t==='tf'?['对','错'][it.ans]:it.o[it.ans];
      return `<div class="rv ${ok?'ok':'no'}"><span class="mk">${ok?'✓':'✗'}</span><div>${it.s?`<div class="scr">${it.s.map(([sp,z])=>`<div><span class="note">${sp?sp+'：':''}</span><span class="han">${runtime.esc(z)}</span></div>`).join('')}</div>${HSK.x&&HSK.x[E.level]?`<button class="btn sm" data-rp="${it.li}">${runtime.IC.spk}Nghe lại</button>`:''}`:''}${it.t?`<div class="han">${runtime.esc(it.t)}</div>`:''}${it.q?`<div class="han note">${runtime.esc(it.q)}</div>`:''}${t==='order'?`<div class="note han">${runtime.esc(it.w.join(' / '))}</div>`:''}<div>Đáp án: <b class="${t==='pic'?'emo':'han'}">${runtime.esc(A)}</b>${ok?'':` · Bạn chọn: <span class="${t==='pic'?'emo':'han'}">${runtime.esc(U)}</span>`}</div></div></div>`}).join('')).join('')}</div></div>`;
    ov.stage.querySelectorAll('[data-rp]').forEach(b=>b.onclick=()=>playSeg(HSK.x[E.level][+b.dataset.rp]));
    ov.bot.innerHTML='';const a=runtime.h('<button class="btn">Làm lại</button>'),c=runtime.h('<button class="btn pri">Đóng</button>');a.onclick=()=>{oldClose();examRun(E,timed)};c.onclick=()=>{oldClose();if(runtime.S.view==='hsk'&&HSK.tab==='exam')drawTab()};ov.bot.append(a,c);
  }
  draw();
}
async function hwAnswer(target,cb){ // handwriting pad for a one-character answer, no outline, no hints
  const hw=await loadHW();const ch=[...target][0];const data=hw[ch];
  const m=runtime.h(`<div class="hwm" role="dialog" aria-label="Viết tay"><div class="hwm-in"><div class="note">Viết chữ vào ô (không có nét mờ). Máy kiểm tra từng nét.</div><div class="grid hwm-pad"></div><div class="hwm-msg note" role="status"></div><div class="tools" style="justify-content:center"><button class="btn sm" data-r>Viết lại</button><button class="btn sm" data-c>Đóng</button></div></div></div>`);
  document.body.appendChild(m);const pad=m.querySelector('.hwm-pad'),msg=m.querySelector('.hwm-msg');
  const close=()=>m.remove();m.querySelector('[data-c]').onclick=close;
  if(!data||!window.HanziWriter){msg.textContent='Thiết bị chưa tải được dữ liệu nét – hãy gõ đáp án.';return}
  const col=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  let w=null;const start=()=>{pad.innerHTML='';w=runtime.HanziWriter.create(pad,ch,{width:pad.clientWidth||240,height:pad.clientWidth||240,padding:12,showOutline:false,showCharacter:false,drawingColor:col('--jade'),strokeColor:col('--ink'),charDataLoader:(c,d)=>d(data)});let miss=0;const n=data.strokes.length;
    msg.textContent='Bắt đầu viết…';
    w.quiz({showHintAfterMisses:false,onMistake:()=>{miss++;msg.textContent=`Nét chưa khớp (${miss}).`;if(miss>=Math.max(4,n*2)){w.cancelQuiz();msg.textContent='Chữ viết chưa đúng. Có thể bạn nhớ nhầm chữ – hãy thử lại hoặc gõ đáp án.';cb('✗')}},onCorrectStroke:s=>{msg.textContent=`Nét ${s.strokeNum+1} khớp`},onComplete:s=>{const ok=s.totalMistakes<=Math.max(2,Math.ceil(n/2));msg.textContent=ok?'Đã nhận chữ viết tay.':'Viết chưa chuẩn (sai nhiều nét).';cb(ok?ch:'✗');setTimeout(close,700)}})};
  m.querySelector('[data-r]').onclick=start;start();
}

/* ---------- references ---------- */
function hRef(v){v.innerHTML=REFS_HTML}
async function tagLessonVocab(root){const idx=await loadIdx();root.querySelectorAll('.blk .voc .vw').forEach(r=>{if(r.querySelector('.lvb'))return;const z=r.querySelector('.han');if(!z)return;const k=z.textContent.trim();const e=idx[k];if(!e)return;const m=r.querySelector('.m');const br=m&&m.querySelector('br');if(!br)return;br.insertAdjacentHTML('beforebegin',`<span class="pos lvb" title="Thuộc từ vựng chuẩn HSK ${e[0]}">HSK${e[0]}</span>${e[1]?`<span class="hvn" title="Âm Hán Việt"> ${runtime.esc(e[1])}</span>`:''}`)})}

/* ---------- references (Tài liệu tham khảo) ---------- */
const REFS=[
 ['Chuẩn trình độ và đại cương thi',[
  ['《国际中文教育中文水平等级标准》(GF 0025-2021) — Tiêu chuẩn trình độ tiếng Trung trong giáo dục tiếng Trung quốc tế. Bộ Giáo dục và Ủy ban Công tác Ngôn ngữ Văn tự Quốc gia Trung Quốc ban hành 3/2021, hiệu lực từ 1/7/2021. Khung “3 giai đoạn – 9 cấp” làm cơ sở cho HSK 3.0.',''],
  ['《中文水平考试 HSK 考试大纲》(bản mới 2025) — Đại cương thi HSK mới: danh mục từ vựng, chữ Hán (nhận biết và viết tay), ngữ pháp cấp 1–9. 中外语言交流合作中心 (Trung tâm Hợp tác Giao lưu Ngôn ngữ Trung Quốc – Nước ngoài) phát hành 11/2025.','https://hsk.cn-bj.ufileos.com/3.0/%E6%96%B0%E7%89%88HSK%E8%80%83%E8%AF%95%E5%A4%A7%E7%BA%B21219.pdf'],
  ['Thông báo “3.0版HSK将于12月13日正式开考” — HSK 3.0 chính thức thi toàn cầu từ 13/12/2026. 神州学人网, 9/2026.','http://www.chisa.edu.cn/general/202609/t20260909_2111519112.html'],
  ['“HSK 3.0 to Officially Launch Worldwide on December 13” — Shanghai Municipal Education Commission, 15/9/2026.','https://edu.sh.gov.cn/study_en_news/20260915/f7034aa15cad4a92a6183abeea104895.html'],
  ['Instituto Confucio de Barcelona — “HSK 3.0 将于 2026 年 12 月在全球范围内正式推出” (lượng từ cấp 1–3: 300 / 500 / 1.000; thay đổi cấu trúc).','https://www.confuciobarcelona.cat/zh/exams/cambios-hsk']]],
 ['Giáo trình tham chiếu',[
  ['《新HSK教程》(New HSK Course) — 23 cuốn, đối chiếu đại cương HSK mới; 外语教学与研究出版社 (FLTRP) phối hợp 中外语言交流合作中心 và 汉考国际 biên soạn, ra mắt 15/11/2025; 《新HSK教程1》 phát hành đầu năm 2026.','https://www.fltrp.com/c/2025-11-15/540051.shtml'],
  ['“《新HSK教程1》正式上市：对标HSK3.0” — 外研社 高等英语教育出版分社.','https://heep.fltrp.com/contents/475469828451340288?type=1'],
  ['“AI助教‘小语’伴学《新HSK教程1》出版” — 中华读书报 (光明网), 18/3/2026.','https://epaper.gmw.cn/zhdsb/html/content/202603/18/content_9303.html'],
  ['《HSK标准教程》1–3 — 姜丽萍 chủ biên, 北京语言大学出版社 (BLCUP).',''],
  ['《发展汉语》(第二版 & 第三版) — 北京语言大学出版社; bản thứ ba biên soạn theo chuẩn trình độ mới.','https://www.blcup.com/EnCommon/RedirSubjectZ/1083'],
  ['《汉语教程》(第三版) — 杨寄洲 chủ biên, 北京语言大学出版社, 2016.',''],
  ['《博雅汉语·初级起步篇》I–II (第三版) — 李晓琪 chủ biên; 任雪梅, 徐晶凝 biên soạn; 北京大学出版社. ISBN 978-7-301-34496-5 (tập I).','http://gs.tsxcfw.com/bookshow.asp?id=2615350'],
  ['《速通汉语》Sơ cấp 1–4 — giáo trình gốc của bài giảng này (bài khóa, từ mới, bài tập, file nghe gốc), do người học cung cấp.','']]],
 ['Từ điển và nghiên cứu Hán Việt',[
  ['Thiều Chửu — Hán Việt tự điển (1942); âm Hán Việt đã được hiệu đính theo cách đọc phổ thông hiện nay (ví dụ 说 thuyết, 找 trảo, 读 độc).',''],
  ['Kirby, J. & Alves, M. (2021). “Exploring statistical regularities in the syllable canon of Sino-Vietnamese loanmorph phonology” — dữ liệu âm Hán Việt (evotone/sinov).','https://github.com/evotone/sinov'],
  ['Phùng, R. — chinese-hanviet-cognates: danh sách từ tiếng Trung hiện đại có từ Hán Việt đồng nguyên (dùng cho nhãn HV≈).','https://github.com/ryanphung/chinese-hanviet-cognates']]],
 ['Dữ liệu số hóa đại cương HSK',[
  ['uranbekanarbaev — hsk-3.0-vocabulary-dataset: danh sách từ HSK 1–9 theo đại cương 11/2025 (CSV/JSON).','https://github.com/uranbekanarbaev/hsk-3.0-vocabulary-dataset'],
  ['leonsilicon — hsk3.1 (từ becky82/mteh): đại cương bản 2025 dạng JSON — từ, chữ, ngữ pháp.','https://github.com/leonsilicon/hsk3.1'],
  ['krmanik — HSK-3.0: danh sách chữ Hán, chữ viết tay, từ và ngữ pháp HSK 3.0.','https://github.com/krmanik/HSK-3.0']]],
 ['Bài viết tổng quan về HSK 3.0',[
  ['“2026年推出新版HSK 3.0：有哪些变化？你应该学习哪个版本？” — StudyCLI.','https://studycli.org/hsk/the-new-hsk/'],
  ['“一文读懂‘中文水平考试HSK’：168个国家近80万人参考，听说读写译一样都不少” — 腾讯新闻, 20/12/2025.','https://news.qq.com/rain/a/20251220A04M1B00'],
  ['“HSK3.0发布，《新HSK教程》全球首发” — 新读报, 18/11/2025.','https://www.xindb.com/static/content/TGGJ/2025-11-18/1440380853687181312.html']]],
 ['Công cụ dùng trong bài giảng',[
  ['Make Me a Hanzi (Shaunak Kishore) — dữ liệu nét chữ, bộ thủ và cấu tạo chữ (hình thanh, hội ý, tượng hình).','https://github.com/skishore/makemeahanzi'],
  ['audio-cmn (Hugo Lopez, INALCO) — ghi âm người bản ngữ, giấy phép CC BY-SA: toàn bộ âm tiết tiếng phổ thông do Chen Wang đọc (bảng phát âm Bài 1, chữ Hán đọc rời) và từ vựng HSK do Yue Tan đọc (bộ Shtooka) — dùng cho phần đọc từ mới khi có bản ghi đạt kiểm tra.','https://github.com/hugolpz/audio-cmn'],
  ['Chinese Standard Mandarin Speech Corpus — 标贝科技 (DataBaker): 10.000 câu của một nữ phát thanh viên chuẩn tiếng phổ thông; dữ liệu huấn luyện giọng đọc dùng cho mọi từ, câu và âm tiết do máy đọc trong bài giảng.','https://www.data-baker.com/open_source.html'],
  ['Hanzi Writer (David Chanin) — hoạt họa thứ tự nét và chấm từng nét khi tập viết.','https://hanziwriter.org'],
  ['sherpa-onnx (k2-fsa) — mô hình Matcha-TTS huấn luyện trên dữ liệu giọng nữ chuẩn 标贝 (Baker): giọng đọc tạo sẵn cho từ, câu ví dụ, chữ Hán, âm tiết và đề thi thử. Phiên âm đưa vào giọng đọc theo đúng pinyin của giáo trình (biến điệu thanh 3, 一, 不, chữ đa âm); mỗi đoạn được kiểm tra lại bằng nhận dạng giọng nói (Paraformer). Giọng nam trong đề thi thử: Kokoro (giọng zh số 93).','https://github.com/k2-fsa/sherpa-onnx'],
  ['pypinyin — tham khảo khi chuyển chữ Hán sang pinyin; phiên âm cuối cùng được hiệu đính theo từ điển đại cương HSK và quy tắc biến điệu của 一, 不, thanh nhẹ.','https://github.com/mozillazg/python-pinyin']]]
];
const REFS_HTML=`<div class="prose"><p>Phần <b>Chuẩn Sơ cấp HSK 3.0</b> được tổng hợp từ đại cương thi HSK mới (2025) và tiêu chuẩn GF 0025-2021, đối chiếu với cách trình bày của các giáo trình hiện hành dưới đây. Nghĩa tiếng Việt, câu ví dụ bổ sung, giải thích ngữ pháp, mẹo nhớ, cấu tạo chữ và đề thi thử là nội dung biên soạn mới cho người Việt tự học; đề thi thử <b>không phải đề thi chính thức</b>.</p></div>`+
REFS.map(([t,items])=>`<div class="sec-h">${t}</div><ol class="refs">${items.map(([s,u])=>`<li>${runtime.esc(s)}${u?` <a href="${u}" target="_blank" rel="noopener">${runtime.esc(u.replace(/^https?:\/\//,'').replace(/[?#].*$/,'').slice(0,60))}${u.replace(/^https?:\/\//,'').length>60?'…':''}</a>`:''}</li>`).join('')}</ol>`).join('');

/* HSK-JS-END */
return {loadHSK,hskBanner,wireBanner,renderHSK,pyAlts,tagLessonVocab};
}
