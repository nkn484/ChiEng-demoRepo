"use strict";

/* =====================================================================
   PRACTICE: speaking (record + tone analysis) and writing (dictation,
   translation, composition, handwriting photo) with feedback.
   ===================================================================== */
// The static app keeps AI controls disabled until a backend gateway is available.
let SAMPLE=null;
const SAMPLE_IMG=null;
function aiErr(e){const c=e&&e.code;if(c==='not_granted'||c==='sampling_disabled'||c==='not_declared'||c==='capability_disabled'){SAMPLE=null;document.body.classList.remove('has-ai');return 'Chức năng chấm bằng Claude chưa được cho phép trong lần mở này. Bạn vẫn dùng được phần chấm tự động.'}if(c==='rate_limited')return 'Đã gửi quá nhiều yêu cầu. Hãy chờ một lát rồi bấm lại.';if(c==='session_expired')return 'Phiên đăng nhập đã hết hạn, hãy đăng nhập lại Claude.';if(c==='cancelled')return '';if(c==='image_rejected')return 'Ảnh không đọc được hoặc quá lớn. Hãy chụp lại (JPG/PNG) rồi gửi.';if(c==='images_unavailable')return 'Chấm ảnh chưa dùng được trong lần mở này.';return 'Chưa nhận được góp ý (lỗi kết nối). Hãy bấm lại sau.'}

/* ---------- pinyin → tones ---------- */
const TONE_CH={'ā':['a',1],'á':['a',2],'ǎ':['a',3],'à':['a',4],'ē':['e',1],'é':['e',2],'ě':['e',3],'è':['e',4],'ī':['i',1],'í':['i',2],'ǐ':['i',3],'ì':['i',4],'ō':['o',1],'ó':['o',2],'ǒ':['o',3],'ò':['o',4],'ū':['u',1],'ú':['u',2],'ǔ':['u',3],'ù':['u',4],'ǖ':['v',1],'ǘ':['v',2],'ǚ':['v',3],'ǜ':['v',4],'ü':['v',0]};
const SYLRE=/(?:zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])?(?:iang|iong|uang|ueng|iao|ian|uai|uan|van|ang|eng|ing|ong|ai|ei|ao|ou|an|en|in|un|vn|ia|ie|iu|ua|uo|ui|ve|ue|er|a|o|e|i|u|v)(?:r(?![aeiouv]))?/g;
function pyTones(py){
  const out=[];String(py||'').normalize('NFC').toLowerCase().split(/[^a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]+/).forEach(w=>{
    if(!w)return;let base='';const tn=[];for(const ch of w){const m=TONE_CH[ch];base+=m?m[0]:ch;tn.push(m?m[1]:0)}
    SYLRE.lastIndex=0;let m;while((m=SYLRE.exec(base))){let t=5;for(let k=m.index;k<m.index+m[0].length;k++)if(tn[k]){t=tn[k];break}out.push(t)}
  });
  for(let i=out.length-2;i>=0;i--){} // keep citation tones; sandhi applied below
  const res=out.slice();for(let i=0;i<res.length-1;i++)if(out[i]===3&&out[i+1]===3)res[i]=2;
  return {cit:out,real:res};
}
const TONE_NAME={1:'thanh 1 (cao, ngang)',2:'thanh 2 (đi lên)',3:'thanh 3 (thấp)',4:'thanh 4 (rơi mạnh)',5:'thanh nhẹ'};

/* ---------- audio helpers ---------- */
let _ac=null;function AC(){if(!_ac){const C=window.AudioContext||window.webkitAudioContext;_ac=new C()}return _ac}
function decodeAB(ab){return new Promise((res,rej)=>{try{const p=AC().decodeAudioData(ab,res,rej);if(p&&p.then)p.then(res,rej)}catch(e){rej(e)}})}
const _tb={};function trackBuffer(bk,tr){const k=bk+'/'+tr;if(!_tb[k])_tb[k]=fetch(trackUrl(bk,tr)).then(r=>r.arrayBuffer()).then(decodeAB);return _tb[k]}
/* PITCH-START */
const _pcache={};function loadPitch(d){if(!_pcache[d])_pcache[d]=fetch(`data/pitch-${d}.json`).then(r=>r.ok?r.json():{}).catch(()=>({}));return _pcache[d]}
function unpackPitch(r){return{f0:r[0].map(v=>v/10),rms:r[1].map(v=>v/1e5),med:r[2]/10,thr:r[3]/1e5,a:r[4],b:r[5],hop:0.01}}
async function nativePitch(bk,tr,seg){const k=`${tr}|${(+seg[0]).toFixed(2)}|${(+seg[1]).toFixed(2)}`;
  if(IS_PKG){const pc=await loadPitch(bk);if(pc[k])return unpackPitch(pc[k])}
  try{const nat=await trackBuffer(bk,tr);return analyzePitch(monoSlice(nat,seg[0],seg[1]))}
  catch(e){if(!IS_PKG){const pc=await loadPitch(bk);if(pc[k])return unpackPitch(pc[k])}throw e}}
/* PITCH-END */
function monoSlice(buf,t0,t1){const sr=buf.sampleRate,f=Math.max(1,Math.round(sr/16000)),s=Math.max(0,Math.floor((t0||0)*sr)),e=Math.min(buf.length,t1==null?buf.length:Math.floor(t1*sr));const n=Math.max(0,Math.floor((e-s)/f)),x=new Float32Array(n),ch=buf.numberOfChannels;for(let c=0;c<ch;c++){const d=buf.getChannelData(c);for(let i=0;i<n;i++){let a=0;for(let k=0;k<f;k++)a+=d[s+i*f+k]||0;x[i]+=a/f/ch}}return{x,sr:sr/f}}
function playBuf(buf){try{AC().resume();A.pause();stopTA();speechSynthesis.cancel()}catch(e){}const src=AC().createBufferSource();src.buffer=buf;src.connect(AC().destination);src.start();return src}

/* ---------- pitch analysis (YIN) ---------- */
function analyzePitch({x,sr}){
  const hop=Math.round(sr*0.01),W=Math.round(sr*0.032),minL=Math.floor(sr/450),maxL=Math.floor(sr/65);
  const n=Math.max(0,Math.floor((x.length-W-maxL)/hop));const f0=new Float32Array(n),rms=new Float32Array(n),cf=new Float32Array(n);const d=new Float32Array(maxL+2);
  for(let i=0;i<n;i++){const o=i*hop;let e=0;for(let k=0;k<W;k++)e+=x[o+k]*x[o+k];rms[i]=Math.sqrt(e/W)}
  const rs=Array.from(rms).sort((p,q)=>p-q),rtop=rs[Math.floor(n*0.95)]||0;
  for(let i=0;i<n;i++){f0[i]=0;if(rms[i]<Math.max(2e-4,rtop*0.04))continue;const o=i*hop;
    let run=0;d[0]=1;for(let t=1;t<=maxL+1;t++){let s=0;for(let k=0;k<W;k++){const v=x[o+k]-x[o+k+t];s+=v*v}run+=s;d[t]=run?s*t/run:1}
    let best=-1;for(let t=minL;t<=maxL;t++){if(d[t]<0.2){while(t+1<=maxL&&d[t+1]<d[t])t++;best=t;break}}
    if(best<0){let mi=minL;for(let t=minL;t<=maxL;t++)if(d[t]<d[mi])mi=t;if(d[mi]<0.4)best=mi}
    if(best>0){const a0=d[best-1],b0=d[best],c0=d[best+1];const den=a0-2*b0+c0;const sh=den?0.5*(a0-c0)/den:0;f0[i]=sr/(best+(Math.abs(sh)<1?sh:0));cf[i]=1-d[best]}}
  // clean: drop isolated frames, fix octave jumps by continuity, 5-point median
  for(let i=1;i<n-1;i++)if(f0[i]&&!f0[i-1]&&!f0[i+1])f0[i]=0;
  let prev=0,pi=-9;for(let i=0;i<n;i++){let v=f0[i];if(!v)continue;if(prev&&i-pi<=4){if(v/prev>1.8)v/=2;else if(v/prev<0.56)v*=2}f0[i]=v;prev=v;pi=i}
  const g=Array.from(f0);for(let i=2;i<n-2;i++){if(!f0[i])continue;const w=[f0[i-2],f0[i-1],f0[i],f0[i+1],f0[i+2]].filter(v=>v>0).sort((a,b)=>a-b);if(w.length>=3)g[i]=w[w.length>>1]}
  const voiced=g.filter(v=>v>0).sort((a,b)=>a-b);const med=voiced.length?voiced[voiced.length>>1]:0;
  const mr=Array.from(rms).sort((a,b)=>a-b);const floor=mr[Math.floor(n*0.1)]||0,top=mr[Math.floor(n*0.95)]||0;const thr=Math.min(Math.max(floor*2.5,top*0.08),top*0.35);
  let a=0,b=n-1;while(a<n&&rms[a]<thr)a++;while(b>a&&rms[b]<thr)b--;
  return{f0:g,rms:Array.from(rms),med,thr,a,b,hop:0.01};
}
const st=(f,m)=>f>0&&m>0?12*Math.log2(f/m):null;
function contour(P){const out=[];for(let i=P.a;i<=P.b;i++)out.push(st(P.f0[i],P.med));
  // interpolate gaps
  let last=null;for(let i=0;i<out.length;i++){if(out[i]==null){let j=i;while(j<out.length&&out[j]==null)j++;const nx=j<out.length?out[j]:last;for(let k=i;k<j;k++)out[k]=last==null?nx:(nx==null?last:last+(nx-last)*(k-i+1)/(j-i+1));i=j-1}else last=out[i]}
  return out.map(v=>v==null?0:v)}
function resample(arr,N){const o=[];for(let i=0;i<N;i++){const p=i*(arr.length-1)/(N-1);const a=Math.floor(p),f=p-a;o.push(arr[a]*(1-f)+(arr[Math.min(arr.length-1,a+1)])*f)}return o}
function dtwDist(A1,B1){const n=A1.length,m=B1.length,W=Math.round(n*0.2),INF=1e9;let prev=new Float64Array(m+1).fill(INF);prev[0]=0;for(let i=1;i<=n;i++){const cur=new Float64Array(m+1).fill(INF);for(let j=Math.max(1,i-W);j<=Math.min(m,i+W);j++){const c=Math.abs(A1[i-1]-B1[j-1]);cur[j]=c+Math.min(prev[j],cur[j-1],prev[j-1])}prev=cur}return prev[m]/(n+m)}
function segmentSyllables(P,N){
  // syllable boundaries: most Mandarin initials are voiceless, so voicing gaps mark boundaries; split long voiced runs at energy dips
  const a=P.a,b=P.b;if(b-a<5||N<1)return null;
  let runs=[];for(let i=a;i<=b;){if(P.f0[i]>0){let j=i;while(j+1<=b&&P.f0[j+1]>0)j++;runs.push([i,j]);i=j+1}else i++}
  runs=runs.filter(r=>r[1]-r[0]>=3);if(!runs.length)return null;
  const E=i=>{let s=0,c=0;for(let k=-2;k<=2;k++){const v=P.rms[i+k];if(v!=null){s+=v;c++}}return s/c};
  while(runs.length>N){let bi=0,bg=1e9;for(let k=0;k<runs.length-1;k++){const g=runs[k+1][0]-runs[k][1];if(g<bg){bg=g;bi=k}}runs.splice(bi,2,[runs[bi][0],runs[bi+1][1]])}
  while(runs.length<N){let bi=0;runs.forEach((r,k)=>{if(r[1]-r[0]>runs[bi][1]-runs[bi][0])bi=k});const[r0,r1]=runs[bi],L=r1-r0;if(L<8)break;
    let mi=r0+Math.floor(L*0.3);for(let i=r0+Math.floor(L*0.3);i<=r1-Math.floor(L*0.3);i++)if(E(i)<E(mi))mi=i;runs.splice(bi,1,[r0,mi],[mi+1,r1])}
  if(runs.length!==N){const bd=[a];for(let k=1;k<N;k++)bd.push(a+Math.round((b-a+1)*k/N));bd.push(b+1);return bd}
  const bd=[a];for(let k=1;k<N;k++)bd.push(runs[k][0]);bd.push(b+1);return bd;
}
function sylFeat(P,s0,s1){const L=s1-s0,i0=s0+Math.floor(L*0.12),i1=s1-Math.floor(L*0.12);const v=[];for(let i=i0;i<i1;i++){const x=st(P.f0[i],P.med);if(x!=null)v.push(x)}
  if(v.length<3)return null;const k=Math.max(1,Math.floor(v.length/3));const avg=a=>a.reduce((p,q)=>p+q,0)/a.length;
  const start=avg(v.slice(0,k)),end=avg(v.slice(-k)),level=avg(v),min=Math.min(...v),mi=v.indexOf(min);const dip=mi>v.length*0.2&&mi<v.length*0.8&&min<start-1&&min<end-1;
  return{start,end,level,min,dip,d:end-start,dur:L*0.01}}
function detectTone(f){if(!f)return 0;if(f.dip||(f.level<-1.6&&f.d>-2.5&&f.d<2))return 3;if(f.d>=1.8)return 2;if(f.d<=-2.2)return f.level<-1.8&&f.start<0.5?3:4;return f.level>=-0.6?1:3}
function toneOK(exp,f,isLast){if(!f)return null;if(exp===5)return true;const d=f.d;
  if(exp===1)return Math.abs(d)<2.6&&f.level>-1.2;
  if(exp===2)return d>=1.1||(f.dip&&f.end>f.start);
  if(exp===3)return f.level<=-0.4||f.dip||(isLast&&f.dip)||(f.min<f.start-1.5);
  if(exp===4)return d<=-1.4&&f.start>-1;return true}
function toneHint(exp,got){
  const m={1:'giữ giọng cao và bằng từ đầu đến cuối, không lên không xuống',2:'bắt đầu ở mức trung bình rồi kéo giọng lên cao, như khi hỏi lại “hả?”',3:'hạ giọng xuống thật thấp (giống thanh hỏi nhưng trầm hơn); khi đứng cuối câu thì hơi cao lên ở cuối',4:'bắt đầu cao rồi rơi dứt khoát xuống thấp, giống thanh huyền nhưng mạnh và nhanh'};
  const g={1:'giọng bằng (giống thanh 1)',2:'giọng đi lên (giống thanh 2)',3:'giọng thấp (giống thanh 3)',4:'giọng rơi xuống (giống thanh 4)'};
  return `${got?'bạn đọc '+g[got]+'; ':''}cần ${m[exp]||'đọc nhẹ, ngắn'}`}

function frameFeats(P){const c=[],e=[],v=[];let rmax=1e-9;for(let i=P.a;i<=P.b;i++)rmax=Math.max(rmax,P.rms[i]);const cc=contour(P);
  for(let i=P.a;i<=P.b;i++){e.push(Math.max(-2.5,Math.log10((P.rms[i]+1e-9)/rmax)));v.push(P.f0[i]>0?1:0)}return{c:cc,e,v}}
function dtwPath(A,B){const n=A.c.length,m=B.c.length,INF=1e18,band=Math.max(20,Math.round(Math.max(n,m)*0.3));
  const D=new Float64Array((n+1)*(m+1)).fill(INF),ix=(i,j)=>i*(m+1)+j;D[0]=0;
  for(let i=1;i<=n;i++){const jc=Math.round(i*m/n),j0=Math.max(1,jc-band),j1=Math.min(m,jc+band);for(let j=j0;j<=j1;j++){
    const cost=(A.v[i-1]&&B.v[j-1]?Math.min(3,Math.abs(A.c[i-1]-B.c[j-1]))/3:0.35)+Math.abs(A.e[i-1]-B.e[j-1])*0.5+(A.v[i-1]!==B.v[j-1]?0.4:0);
    D[ix(i,j)]=cost+Math.min(D[ix(i-1,j)],D[ix(i,j-1)],D[ix(i-1,j-1)])}}
  const path=[];let i=n,j=m;if(D[ix(n,m)]>=INF)return null;while(i>0&&j>0){path.push([i-1,j-1]);const d=D[ix(i-1,j-1)],u=D[ix(i-1,j)],l=D[ix(i,j-1)];if(d<=u&&d<=l){i--;j--}else if(u<l)i--;else j--}
  return path.reverse()}
function sandhi(han,tones){const t=tones.slice();for(let k=0;k<han.length-1;k++){const nx=t[k+1];if(han[k]==='不'&&t[k]===4&&nx===4)t[k]=2;if(han[k]==='一'&&t[k]===1&&k>0&&!/[第十]/.test(han[k-1])){if(nx===4)t[k]=2;else if(nx>=1&&nx<=3)t[k]=4}}return t}
async function assess(bk,line,seg,buf){
  const NP=await nativePitch(bk,line.track,seg);const LP=analyzePitch(monoSlice(buf,0,null));
  const han=[...line.zh].filter(c=>/[\u3400-\u9fff]/.test(c));const PT=pyTones(line.py);const tones=sandhi(han,PT.real);
  const nd=(NP.b-NP.a)*0.01,ld=(LP.b-LP.a)*0.01;
  if(ld<0.25||LP.f0.slice(LP.a,LP.b+1).filter(v=>v>0).length<8)return{empty:true};
  const FA=frameFeats(NP),FB=frameFeats(LP);const path=dtwPath(FA,FB);
  // pitch difference along the alignment (semitones, each voice relative to its own median)
  let sd=0,sc=0;const n2l=new Array(FA.c.length).fill(null).map(()=>[]),l2n=new Array(FB.c.length).fill(null).map(()=>[]);
  (path||[]).forEach(([i,j])=>{n2l[i].push(j);l2n[j].push(i);if(FA.v[i]&&FB.v[j]){sd+=Math.min(6,Math.abs(FA.c[i]-FB.c[j]));sc++}});
  const md=sc?sd/sc:4;const sim=Math.max(0,Math.min(100,Math.round(100-Math.max(0,md-0.7)*20)));
  const ratio=ld/Math.max(0.2,nd);const tempo=ratio>=0.8&&ratio<=1.35?100:Math.max(30,Math.round(100-Math.abs(Math.log(ratio)/Math.log(1.35)-Math.sign(Math.log(ratio)))*45));
  const pauses=P=>{let c=0,run=0;for(let i=P.a;i<=P.b;i++){if(P.rms[i]<P.thr){run++}else{if(run>=35)c++;run=0}}return c};const extraPause=Math.max(0,pauses(LP)-pauses(NP));
  let syl=null,toneScore=null;
  if(han.length&&tones.length===han.length){const nb=segmentSyllables(NP,han.length);
    if(nb){const map=fi=>{const k=Math.min(n2l.length-1,Math.max(0,fi-NP.a));const js=n2l[k];return LP.a+(js&&js.length?js[0]:Math.round(k*FB.c.length/FA.c.length))};
      const lb=nb.map((x,k)=>k===nb.length-1?LP.b+1:map(x));
      syl=han.map((ch,k)=>{const last=k===han.length-1,exp=tones[k];const fN=sylFeat(NP,nb[k],nb[k+1]),fL=sylFeat(LP,lb[k],Math.max(lb[k]+3,lb[k+1]));
        let ok=null;if(fL){const rule=toneOK(exp,fL,last);
          if(fN){const tol=Math.max(2.4,Math.abs(fN.d)*0.55);let match=Math.abs(fL.d-fN.d)<tol&&Math.abs(fL.level-fN.level)<2.6;if(Math.abs(fN.d)>2.5&&Math.sign(fL.d)!==Math.sign(fN.d))match=false;ok=match||(rule&&toneOK(exp,fN,last))}else ok=rule}
        return{ch,exp,cit:PT.cit[k],ok,got:detectTone(fL),fN,fL,t0:(lb[k]-LP.a)/(LP.b-LP.a+1),t1:(Math.max(lb[k]+1,lb[k+1])-LP.a)/(LP.b-LP.a+1)}});
      const judged=syl.filter(s=>s.ok!=null&&s.exp!==5);toneScore=judged.length?Math.round(judged.filter(s=>s.ok).length/judged.length*100):null}}
  const fluency=Math.max(40,100-extraPause*15);
  const total=toneScore!=null?Math.round(toneScore*0.5+sim*0.3+tempo*0.12+fluency*0.08):Math.round(sim*0.6+tempo*0.25+fluency*0.15);
  // curves on the learner's timeline: learner pitch and the native pitch warped onto it
  const lc=FB.c.map((v,j)=>FB.v[j]?v:null),nc=l2n.map(is=>{const vs=is.filter(i=>FA.v[i]).map(i=>FA.c[i]);return vs.length?vs.reduce((p,q)=>p+q,0)/vs.length:null});
  return{total,toneScore,sim,tempo,ratio,fluency,extraPause,syl,nc,lc,nd,ld};
}
function drawPitch(cv,R){const W=cv.width=cv.clientWidth*2||600,H=cv.height=180*2;const c=cv.getContext('2d');const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  c.clearRect(0,0,W,H);c.fillStyle=css('--card');c.fillRect(0,0,W,H);const all=[...R.nc,...R.lc].filter(v=>v!=null);const lo=Math.min(-8,...all)-1,hi=Math.max(6,...all)+1;const top=48,bot=14,y=v=>top+(hi-v)/(hi-lo)*(H-top-bot);
  c.strokeStyle=css('--line');c.lineWidth=1;for(const v of[-6,0,6]){c.beginPath();c.moveTo(0,y(v));c.lineTo(W,y(v));c.stroke()}
  if(R.syl){c.font=`${26}px ${css('--f-han')||'serif'}`;c.textAlign='center';R.syl.forEach((s,i)=>{const x0=s.t0*W,x1=s.t1*W;if(i){c.strokeStyle=css('--line');c.setLineDash([4,6]);c.beginPath();c.moveTo(x0,0);c.lineTo(x0,H);c.stroke();c.setLineDash([])}c.fillStyle=s.ok==null||s.exp===5?css('--muted'):s.ok?css('--ok'):css('--bad');c.fillText(s.ch,(x0+x1)/2,30)})}
  const line=(arr,col,w)=>{c.strokeStyle=col;c.lineWidth=w;c.lineJoin='round';c.lineCap='round';c.beginPath();let pen=false;arr.forEach((v,i)=>{if(v==null){pen=false;return}const x=i/(arr.length-1)*W,yy=y(Math.max(-9,Math.min(9,v)));pen?c.lineTo(x,yy):c.moveTo(x,yy);pen=true});c.stroke()};
  c.globalAlpha=.55;line(R.nc,css('--muted'),9);c.globalAlpha=1;line(R.lc,css('--jade'),4)}
function feedbackText(R){const out=[];
  if(R.content!=null)out.push(R.content>=90?'Nội dung: máy nghe đúng câu mẫu – phát âm rõ ràng!':R.content>=60?`Nội dung: máy nghe gần đúng; các chữ chưa rõ: ${(R.missing||[]).join(' ')||'–'}. Hãy phát âm rõ phụ âm đầu và vần của các chữ này.`:'Nội dung: máy chưa nhận ra câu mẫu. Hãy đọc đúng và đủ câu, phát âm rõ từng chữ, nói gần micro hơn.');
  if(R.toneScore!=null){const bad=R.syl.filter(s=>s.ok===false);if(!bad.length)out.push('Thanh điệu: các âm tiết đều đúng hướng. Rất tốt!');else{out.push(`Thanh điệu: cần sửa ${bad.length} âm tiết:`);bad.slice(0,6).forEach(s=>out.push(`${s.ch} – ${TONE_NAME[s.exp]}: ${toneHint(s.exp,s.got)}.`))}}
  else out.push('Câu này có số hoặc chữ cái nên chỉ so sánh ngữ điệu tổng thể với giọng mẫu.');
  out.push(R.sim>=75?'Ngữ điệu cả câu rất gần giọng mẫu.':R.sim>=55?'Ngữ điệu cả câu khá gần giọng mẫu; nghe lại và nhại theo độ lên xuống của câu.':'Ngữ điệu cả câu còn khác giọng mẫu nhiều; hãy nghe mẫu 2–3 lần, nói chậm từng cụm từ rồi nối lại.');
  if(R.ratio>1.35)out.push(`Tốc độ: bạn nói chậm hơn mẫu khoảng ${R.ratio.toFixed(1)} lần – luyện nói liền mạch từng cụm từ.`);else if(R.ratio<0.8)out.push('Tốc độ: bạn nói nhanh hơn mẫu – hãy nói chậm lại để rõ thanh điệu.');else out.push('Tốc độ: phù hợp với giọng mẫu.');
  if(R.extraPause)out.push(`Độ trôi chảy: có ${R.extraPause} chỗ ngắt dài không cần thiết.`);
  return out}

/* ---------- live microphone (raw PCM, silence auto-stop) + file fallback ---------- */
const MIC={ok:!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia)&&micPolicy()!==false,err:'',busy:false,stop:null};
/* claude.ai shows the page inside a frame; some frames are not allowed to use the microphone */
function micPolicy(){try{const p=document.permissionsPolicy||document.featurePolicy;if(p&&p.allowsFeature)return p.allowsFeature('microphone')}catch(e){}return null}
const IN_FRAME=(()=>{try{return window.top!==window}catch(e){return true}})();
function standaloneUrl(bi){let u='';try{if(/^https?:/.test(location.href))u=location.href;else if(/^https?:/.test(document.baseURI))u=document.baseURI}catch(e){}
  if(!u)return '';u=u.split('#')[0];if(S.lesson&&S.book!=null)u+=`#/${S.book}/${S.li}`+(bi!=null?`/${bi}`:'');return u}
async function micStream(){
  if(micPolicy()===false){const e=new Error('policy');e.name='PolicyBlocked';throw e}
  return navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1}});
}
let activeRecognition=null;
function cancelRecognition(){
  const rec=activeRecognition;
  if(!rec)return;
  activeRecognition=null;
  try{rec.abort()}catch{try{rec.stop()}catch{}}
}
function stopActiveRecording(){cancelRecognition();MIC.stop?.()}
function micErrText(e){const n=e&&e.name||'';
  if(n==='PolicyBlocked'||(IN_FRAME&&(n==='NotAllowedError'||n==='SecurityError')))return 'Khung hiển thị bài giảng trong ứng dụng Claude không được phép dùng micro. Hãy bấm “Mở bài giảng ở tab riêng” (micro dùng được ngay), hoặc “Ghi âm bằng máy” rồi máy sẽ chấm điểm như bình thường.';
  if(n==='NotAllowedError'||n==='SecurityError')return 'Micro đang bị chặn. Hãy bấm biểu tượng ổ khóa / micro trên thanh địa chỉ, chọn “Cho phép” micro rồi bấm lại. Nếu trang vẫn không được dùng micro, hãy dùng nút “Tải tệp ghi âm”.';
  if(n==='NotFoundError')return 'Không tìm thấy micro trên thiết bị này. Hãy cắm tai nghe có micro hoặc dùng nút “Tải tệp ghi âm”.';
  return 'Không mở được micro ('+(n||'lỗi')+'). Hãy dùng nút “Tải tệp ghi âm”.'}
/* optional content check: browser speech recognition (Chrome/Edge/Safari). Runs alongside the recording; silently absent elsewhere. */
const SRC=window.SpeechRecognition||window.webkitSpeechRecognition;
const MOBILE=/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
const recogOn=()=>!!SRC&&prefs.recognitionConsent===true;
function startRecog(){if(!recogOn()||MIC.busy)return null;cancelRecognition();let rec,out=null,fin;const p=new Promise(r=>fin=r);
  try{rec=new SRC();rec.lang='zh-CN';rec.interimResults=false;rec.continuous=true;rec.maxAlternatives=4;
    rec.onresult=e=>{if(activeRecognition!==rec)return;const alts=[];for(const r of e.results){const a=[...r].map(x=>x.transcript);alts.push(a)}out=alts};
    rec.onerror=e=>{if(e&&(e.error==='not-allowed'||e.error==='service-not-allowed'))MIC.recogErr=true;fin(out)};rec.onend=()=>{if(activeRecognition===rec)activeRecognition=null;fin(out)};
    activeRecognition=rec;rec.start()}catch(e){if(activeRecognition===rec)activeRecognition=null;fin(null)}
  return {p,stop:()=>{try{rec&&rec.stop()}catch(e){}},async result(ms=2500){this.stop();return await Promise.race([p,sleep(ms).then(()=>out)])}}}
const DIGZ='零一二三四五六七八九';
const zhNorm=t=>String(t||'').replace(/[0-9]/g,d=>DIGZ[d]).replace(/幺/g,'一').replace(/[她它]/g,'他').replace(/[^㐀-鿿]/g,'');
function lcsLen(a,b){const m=b.length;let prev=new Array(m+1).fill(0);for(const x of a){const cur=[0];for(let j=1;j<=m;j++)cur[j]=x===b[j-1]?prev[j-1]+1:Math.max(prev[j],cur[j-1]);prev=cur}return prev[m]}
/* compare recognised text with target: returns {score,heard,missing[]} */
function contentScore(target,alts){if(!alts||!alts.length)return null;const T=zhNorm(target);if(!T.length)return null;
  // try best alternative for each result segment (greedy), joined
  const cands=[alts.map(a=>a[0]).join(''),...alts[0].map((x,i)=>alts.map(a=>a[i]||a[0]).join(''))];
  let best=null;for(const c of cands){const H=zhNorm(c);if(!H.length)continue;const l=lcsLen([...T],[...H]);const sc=Math.round(100*(2*l)/(T.length+Math.max(T.length,H.length)));if(!best||sc>best.score)best={score:sc,heard:c}}
  if(!best)return {score:0,heard:'',missing:[...T]};
  const H=zhNorm(best.heard);best.missing=[...T].filter(ch=>!H.includes(ch));return best}
function applyContent(R,target,alts){const c=contentScore(target,alts);if(!c)return R;R.content=c.score;R.heard=c.heard;R.missing=c.missing;
  R.total=Math.round(R.total*0.6+c.score*0.4);if(c.score<50)R.total=Math.min(R.total,c.score+10);return R}
/* record until the speaker stops (≈1 s of silence after speech) or maxSec; returns AudioBuffer */
async function recordLive({maxSec=14,onLevel,onState,signal}={}){
  if(MIC.busy)throw new Error('Microphone is already recording');
  let stream,finishCapture,cancelled=false;
  let notifyStop;
  const stopped=new Promise(resolve=>{notifyStop=resolve});
  const release=()=>{stream?.getTracks().forEach(track=>track.stop());stream=null};
  const stop=()=>{cancelled=true;release();notifyStop();finishCapture?.()};
  MIC.busy=true;
  MIC.stop=stop;
  if(signal)signal.stop=stop;

  try{
    stream=await micStream();
    const ctx=AC();
    const sr=ctx.sampleRate;
    if(!cancelled)await Promise.race([ctx.resume(),stopped]);
    if(cancelled)return {buf:ctx.createBuffer(1,1,sr),spoke:false};
    const src=ctx.createMediaStreamSource(stream);
    const proc=ctx.createScriptProcessor(2048,1,1);
    const mute=ctx.createGain();
    mute.gain.value=0;

    return await new Promise(resolve=>{
      const chunks=[];
      let n=0,started=false,silent=0,noise=0,frames=0,done=false;
      const finish=()=>{
        if(done)return;
        done=true;
        clearTimeout(timeout);
        try{src.disconnect();proc.disconnect();mute.disconnect()}catch(e){}
        const buf=ctx.createBuffer(1,Math.max(1,n),sr);
        const data=buf.getChannelData(0);
        let offset=0;
        for(const chunk of chunks){data.set(chunk,offset);offset+=chunk.length}
        resolve({buf,spoke:started});
      };
      const timeout=setTimeout(finish,(maxSec+1)*1000);
      finishCapture=finish;
      proc.onaudioprocess=ev=>{
        if(done)return;
        const x=ev.inputBuffer.getChannelData(0);
        chunks.push(new Float32Array(x));
        n+=x.length;
        let e=0;
        for(let i=0;i<x.length;i++)e+=x[i]*x[i];
        const r=Math.sqrt(e/x.length);
        frames++;
        if(frames<=6)noise=Math.max(noise,r);
        onLevel?.(Math.min(1,r/0.25),n/sr);
        if(r>Math.max(0.012,noise*2.5)){
          if(!started){started=true;onState?.('speaking')}
          silent=0;
        }else if(started){silent+=x.length/sr}
        if((started&&silent>1.1)||n/sr>maxSec||(!started&&n/sr>6))finish();
      };
      src.connect(proc);
      proc.connect(mute);
      mute.connect(ctx.destination);
      onState?.('listening');
    });
  }finally{
    release();
    MIC.busy=false;
    MIC.stop=null;
    if(signal)delete signal.stop;
  }
}
function trimSilence(buf){const d=buf.getChannelData(0),sr=buf.sampleRate,w=Math.round(sr*0.02);let mx=0;const en=[];for(let i=0;i+w<=d.length;i+=w){let e=0;for(let k=0;k<w;k++)e+=d[i+k]*d[i+k];e=Math.sqrt(e/w);en.push(e);mx=Math.max(mx,e)}
  const thr=mx*0.06;let a=0,b=en.length-1;while(a<b&&en[a]<thr)a++;while(b>a&&en[b]<thr)b--;a=Math.max(0,a-8);b=Math.min(en.length-1,b+10);
  const out=AC().createBuffer(1,Math.max(1,(b-a+1)*w),sr);out.getChannelData(0).set(d.subarray(a*w,Math.min(d.length,(b+1)*w)));return out}
/* recorder widget: big live-mic button with level meter, plus file upload; calls onAudio(AudioBuffer) */
function recorderUI(onAudio,{label='Bấm để nói'}={}){
  const w=h(`<div class="rec"><button class="btn pri mic" data-r="mic" type="button">${IC.mic}<span>${label}</span></button><span class="lvl" aria-hidden="true"><i></i></span><span class="note rtime"></span><label class="btn sm ghost" data-r="file">${IC.cards}<span>Tải tệp ghi âm</span><input type="file" accept="audio/*" hidden></label><input type="file" accept="audio/*" capture data-r="cap" hidden><div class="note rstat" role="status"></div><div class="mic-help" hidden></div></div>`);
  const mb=w.querySelector('[data-r=mic]'),stat=w.querySelector('.rstat'),inp=w.querySelector('input'),lv=w.querySelector('.lvl i'),tm=w.querySelector('.rtime'),cap=w.querySelector('[data-r=cap]'),help=w.querySelector('.mic-help');
  const showHelp=()=>{const bi=(w.closest('[data-bi]')||{}).dataset?.bi;const url=standaloneUrl(bi);help.hidden=false;
    help.innerHTML=`<b>Micro chưa dùng được trong khung này.</b> Chọn một cách:<div class="tools">${url?`<button class="btn sm pri" data-h="tab">↗ Mở bài giảng ở tab riêng (dùng micro)</button>`:''}<button class="btn sm" data-h="cap">🎙 Ghi âm bằng máy</button></div><div class="note">“Ghi âm bằng máy” mở trình ghi âm của điện thoại (hoặc chọn tệp ghi âm trên máy tính); ghi xong máy chấm điểm ngay.</div><div class="note mh-link"></div>`;
    const tb=help.querySelector('[data-h=tab]');if(tb)tb.onclick=()=>{let ok=null;try{ok=window.open(url,'_blank')}catch(e){}if(!ok){help.querySelector('.mh-link').innerHTML=`Trình duyệt chặn mở tab. Hãy sao chép liên kết sau và dán vào thanh địa chỉ:<br><input class="inp" readonly value="${esc(url)}" style="width:100%">`;const i=help.querySelector('.mh-link input');i.select();try{navigator.clipboard.writeText(url)}catch(e){}}};
    help.querySelector('[data-h=cap]').onclick=()=>cap.click()};
  if(!MIC.ok||micPolicy()===false){stat.textContent=micPolicy()===false?'':'Trình duyệt này không hỗ trợ thu âm trực tiếp.';showHelp()}
  const ctl={};
  const run=async()=>{
    if(mb.classList.contains('recording')){ctl.stop&&ctl.stop();return}
    if(!MIC.ok||micPolicy()===false){if(MOBILE)cap.click();else showHelp();return}
    try{AC().resume();A.pause();stopTA();speechSynthesis.cancel()}catch(e){}
    mb.classList.add('recording');mb.querySelector('span').textContent='Đang nghe… (bấm để dừng)';stat.textContent='Hãy nói câu mẫu. Máy tự dừng khi bạn nói xong.';
    const rg=startRecog();
    try{const {buf,spoke}=await recordLive({onLevel:(l,t)=>{lv.style.width=Math.round(l*100)+'%';tm.textContent=t.toFixed(1)+' s'},signal:ctl});
      const alts=rg?await rg.result():null;
      if(!spoke){stat.textContent='Chưa nghe thấy giọng nói. Hãy nói to hơn, gần micro hơn rồi bấm lại.'}else{stat.textContent='';onAudio(trimSilence(buf),alts)}}
    catch(e){rg&&rg.stop();MIC.err=micErrText(e);stat.textContent=MIC.err;if(e&&(e.name==='PolicyBlocked'||e.name==='NotAllowedError'||e.name==='NotFoundError'||e.name==='SecurityError'))showHelp()}
    finally{mb.classList.remove('recording');mb.querySelector('span').textContent='Nói lại';lv.style.width='0';tm.textContent=''}
  };
  mb.onclick=run;w.start=run;
  const fileIn=async(el)=>{const f=el.files&&el.files[0];el.value='';if(!f)return;stat.textContent='Đang đọc bản ghi…';
    try{const buf=await decodeAB(await f.arrayBuffer());stat.textContent='';onAudio(trimSilence(buf))}
    catch(e){stat.textContent='Không đọc được bản ghi này (định dạng '+(f.type||f.name.split('.').pop())+'). Hãy ghi âm định dạng m4a / mp3 / wav.'}};
  cap.onchange=()=>fileIn(cap);
  inp.onchange=async()=>{const f=inp.files&&inp.files[0];inp.value='';if(!f)return;stat.textContent='Đang đọc tệp…';
    try{const buf=await decodeAB(await f.arrayBuffer());stat.textContent='';onAudio(trimSilence(buf))}
    catch(e){stat.textContent='Không đọc được tệp này (định dạng '+(f.type||f.name.split('.').pop())+'). Hãy dùng thu âm trực tiếp, hoặc ghi âm định dạng m4a / mp3 / wav.'}};
  return w}

/* ---------- speaking block ---------- */
function lessonDialogs(L){const out=[];L.blocks.forEach((b,bi)=>{if(b.type==='dialog'&&b.seg)out.push({b,bi})});return out}
function scoreHTML(R){return `<div class="scorebar"><div class="sbig ${R.total>=80?'good':R.total>=60?'mid':'low'}">${R.total}</div><div class="sdet"><span>Thanh điệu <b>${R.toneScore!=null?R.toneScore:'–'}</b></span><span>Ngữ điệu <b>${R.sim}</b></span><span>Tốc độ <b>${R.tempo}</b></span><span>Trôi chảy <b>${R.fluency}</b></span>${R.content!=null?`<span>Nội dung <b>${R.content}</b></span>`:''}</div></div>${R.content!=null?`<div class="heard">Máy nghe được: <b>${esc(R.heard||'(không rõ)')}</b>${R.missing&&R.missing.length?` · thiếu/sai: <span class="miss">${esc(R.missing.join(' '))}</span>`:' · đúng nội dung'}</div>`:''}`}
function playNative(d,i){return new Promise(r=>playTrack(d.track,{title:d.title,seg:d.seg[i],onEnd:r}))}
R.speakrec=(b,bi)=>{
  const L=S.lesson,bk=S.book;const dls=lessonDialogs(L);if(!dls.length)return null;
  const el=blk(b,bi,`<p class="note">Chọn bài hội thoại và vai của bạn. Có 2 cách luyện:<br>① <b>Từng câu</b>: nghe mẫu → bấm <b>“Bấm để nói”</b> → xem điểm và góp ý ngay.<br>② <b>Hội thoại liên tục</b>: máy đọc lời nhân vật kia bằng ghi âm gốc, đến lượt bạn thì micro tự bật, bạn nói xong máy tự chấm và đi tiếp.<br>Máy so sánh cao độ, trường độ giọng bạn với giọng mẫu Bắc Kinh; trên trình duyệt có nhận dạng giọng nói (Chrome, Edge, Safari) máy còn kiểm tra <b>nội dung</b> bạn nói. Nói ở nơi yên tĩnh.</p>
  <label class="note recog-t" style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" data-k="recog"> Bật nhận dạng giọng nói. Trình duyệt có thể gửi âm thanh tới dịch vụ nhận dạng.</label>
  <div class="tools"><select class="sel" data-k="dl" aria-label="Chọn bài hội thoại">${dls.map((d,i)=>`<option value="${i}">${esc(d.b.title)}</option>`).join('')}</select><select class="sel" data-k="role" aria-label="Chọn vai"></select><button class="btn sm pri" data-k="flow">${IC.play}Hội thoại liên tục</button></div>
  <div class="coach" hidden></div><div class="srec"></div><div class="result srsum" hidden></div>`);
  const host=el.querySelector('.srec'),selD=el.querySelector('[data-k=dl]'),selR=el.querySelector('[data-k=role]'),sum=el.querySelector('.srsum'),coach=el.querySelector('.coach'),flowBtn=el.querySelector('[data-k=flow]');
  const scores={};let rows=[];let flowTok=0;
  const rc=el.querySelector('[data-k=recog]');if(!SRC)rc.closest('label').hidden=true;else{rc.checked=recogOn();rc.onchange=()=>{prefs.recognitionConsent=rc.checked;if(!rc.checked){cancelRecognition();stopDictation()}store.set('prefs',prefs)}}
  const updSum=()=>{const vals=Object.values(scores);if(!vals.length)return;const avg=Math.round(vals.reduce((a,c)=>a+c,0)/vals.length);sum.hidden=false;sum.className='result srsum '+(avg>=80?'good':avg>=60?'mid':'low');sum.textContent=`Điểm nói trung bình ${vals.length} câu: ${avg}/100 ${avg>=80?'– Rất tốt!':avg>=60?'– Khá, luyện thêm các chữ đỏ.':'– Hãy nghe mẫu nhiều lần rồi nói chậm từng cụm.'}`;
    const p=P(S.book,S.lesson.num);p.sc[bi]=Math.max(p.sc[bi]||0,avg);saveProg();if(vals.length>=3)markDone(bi)};
  async function evaluate(d,i,l,res,buf,alts){
    res.hidden=false;res.innerHTML='<div class="coach"><span class="ring"></span>Đang chấm giọng của bạn…</div>';
    try{const R=await assess(bk,{...l,track:d.track},d.seg[i],buf);
      if(!R.empty)applyContent(R,l.zh,alts);
      if(R.empty){res.innerHTML='<p class="note" style="color:var(--bad)">Bản ghi quá ngắn hoặc quá nhỏ. Hãy nói to, rõ và trọn câu rồi thử lại.</p>';return null}
      scores[selD.value+':'+i]=R.total;
      res.innerHTML=`${scoreHTML(R)}<canvas class="pitch" aria-label="Đường cao độ: xám là giọng mẫu, xanh là giọng bạn"></canvas><div class="note">Đường xám: giọng mẫu · đường xanh: giọng bạn · chữ đỏ: âm tiết sai thanh</div><ul class="fb">${feedbackText(R).map(t=>`<li${/^[㐀-鿿] –/.test(t)?' class="sub"':''}>${esc(t)}</li>`).join('')}</ul>
        <div class="tools"><button class="btn sm" data-me>${IC.play}Nghe lại giọng bạn</button><button class="btn sm" data-nat>${IC.play}Nghe giọng mẫu</button><button class="btn sm ai-only" data-ai>Góp ý chi tiết (Claude)</button></div><div class="aibox" hidden></div>`;
      drawPitch(res.querySelector('canvas'),R);
      res.querySelector('[data-me]').onclick=()=>playBuf(buf);res.querySelector('[data-nat]').onclick=()=>playNative(d,i);
      res.querySelector('[data-ai]').onclick=async ev=>{const box=res.querySelector('.aibox');box.hidden=false;box.textContent='Claude đang xem kết quả…';ev.target.disabled=true;
        const syl=R.syl?R.syl.map(s=>`${s.ch}: cần ${TONE_NAME[s.exp]} → ${s.ok==null?'không đo được':s.ok?'đúng':'sai, nghe giống '+(TONE_NAME[s.got]||'?')}`).join('; '):'không tách được âm tiết';
        const prompt=`Bạn là giáo viên tiếng Trung phổ thông (giọng chuẩn Bắc Kinh) dạy người Việt trình độ sơ cấp. Học viên vừa đọc câu: ${l.zh} (${l.py}) – nghĩa: ${l.vi||''}.\nKết quả phân tích âm học tự động (có thể sai số): điểm tổng ${R.total}/100;${R.content!=null?` nhận dạng giọng nói nghe được: "${R.heard}" (khớp nội dung ${R.content}/100);`:''} thanh điệu ${R.toneScore??'không đo'}; độ giống ngữ điệu giọng mẫu ${R.sim}; tỉ lệ thời lượng so với mẫu ${R.ratio.toFixed(2)}; số chỗ ngắt thừa ${R.extraPause}.\nTừng âm tiết: ${syl}.\nHãy viết góp ý bằng tiếng Việt, tối đa 120 từ, giọng khích lệ: 1) điểm làm tốt; 2) 2–3 lỗi quan trọng nhất và cách sửa cụ thể (vị trí lưỡi, môi, mẹo so sánh với thanh tiếng Việt, biến điệu nếu có); 3) một bài tập ngắn để luyện tiếp. Không dùng định dạng markdown.`;
        try{await SAMPLE(prompt,{modelTier:'quick',onText:({text})=>{box.textContent=text}})}catch(e){box.textContent=(e&&e.text)||aiErr(e)}finally{ev.target.disabled=false}};
      updSum();return R}
    catch(err){res.innerHTML='<p class="note" style="color:var(--bad)">Không phân tích được bản ghi này. Hãy thu lại.</p>';return null}
  }
  function render(){
    flowTok++;coach.hidden=true;
    const d=dls[+selD.value].b;const sp=[...new Set(d.lines.map(l=>l.s).filter(Boolean))];
    if(selR.dataset.for!==selD.value){selR.innerHTML=`<option value="">Cả bài (mọi câu)</option>`+sp.map(s=>`<option value="${esc(s)}">Vai ${esc(s)}</option>`).join('');selR.dataset.for=selD.value}
    const role=selR.value;host.innerHTML='';rows=[];
    d.lines.forEach((l,i)=>{const mine=!role||l.s===role;
      const row=h(`<div class="srow ${mine?'':'other'}"><div class="ln" style="cursor:default"><span class="sp">${esc(l.s||'')}</span><div><div class="py xp">${esc(l.py)}</div><div class="zh">${esc(l.zh)}</div><div class="vi xv">${esc(l.vi||'')}</div></div><button class="mini" data-play aria-label="Nghe mẫu">${IC.spk}</button></div>${mine?'<div class="sctl"></div><div class="sres" hidden></div>':''}</div>`);
      row.querySelector('[data-play]').onclick=()=>playNative(d,i);
      const r={row,mine,l,i};
      if(mine){const res=row.querySelector('.sres');r.res=res;r.rec=recorderUI((buf,alts)=>evaluate(d,i,l,res,buf,alts));row.querySelector('.sctl').appendChild(r.rec)}
      rows.push(r);host.appendChild(row)});
  }
  flowBtn.onclick=async()=>{
    const my=++flowTok,activity=ACT_TOK;MIC.err='';const d=dls[+selD.value].b;const role=selR.value||null;
    if(!role){coach.hidden=false;coach.innerHTML='Hãy chọn <b>vai của bạn</b> ở ô bên cạnh trước khi luyện hội thoại liên tục.';selR.focus();return}
    for(const r of rows){
      if(my!==flowTok||activity!==ACT_TOK)return;rows.forEach(x=>x.row.classList.remove('cur'));r.row.classList.add('cur');r.row.scrollIntoView({block:'center',behavior:'smooth'});
      if(!r.mine){coach.hidden=false;coach.innerHTML=`<span class="ring"></span>Nghe ${esc(r.l.s||'')} nói…`;await playNative(d,r.i);await sleep(300);continue}
      coach.hidden=false;coach.innerHTML=`<span class="ring"></span>Đến lượt bạn (vai ${esc(role)}): hãy nói câu được đánh dấu…`;
      if(MIC.ok&&!MIC.err){const rg=startRecog();try{const {buf,spoke}=await recordLive({});const alts=rg?await rg.result():null;if(my!==flowTok||activity!==ACT_TOK)return;if(spoke){await evaluate(d,r.i,r.l,r.res,trimSilence(buf),alts)}else{r.res.hidden=false;r.res.innerHTML='<p class="note">Bạn chưa nói câu này – bấm “Bấm để nói” để thử lại sau.</p>'}}
        catch(e){rg&&rg.stop();MIC.err=micErrText(e);coach.innerHTML=esc(MIC.err)+' Hội thoại sẽ tiếp tục, bạn tự nói theo nhé.';await sleep(Math.max(2500,(d.seg[r.i][1]-d.seg[r.i][0])*1700))}}
      else{await sleep(Math.max(2500,(d.seg[r.i][1]-d.seg[r.i][0])*1700))}
      await sleep(250);
    }
    if(my===flowTok&&activity===ACT_TOK){rows.forEach(x=>x.row.classList.remove('cur'));coach.innerHTML='Hoàn thành hội thoại! Xem điểm từng câu bên dưới, bấm “Nói lại” ở câu điểm thấp để luyện thêm.'}
  };
  selD.onchange=render;selR.onchange=render;render();return el;
};

/* ---------- handwriting on touch screen: stroke-by-stroke grading + free board ---------- */
function handwritingPane(host,lines,bi){
  if(!host)return;const L=S.lesson;
  const words=allWords(L).filter(w=>!w.proper&&hanOnly(w.zh).length);
  const items=[...lines.map(l=>({zh:l.zh,py:l.py,vi:l.vi||''})),...words.map(w=>({zh:w.zh.split(/[ /（(]/)[0],py:w.py,vi:String(w.vi||'').split(/\s+[–—-]\s+/)[0]}))];
  const uniq=[...new Map(items.filter(x=>hanOnly(x.zh).length).map(x=>[hanOnly(x.zh),x])).values()];
  host.innerHTML=`<p class="note">Viết bằng <b>ngón tay, bút cảm ứng hoặc chuột</b> trực tiếp lên ô. Máy kiểm tra <b>từng nét</b>: đúng hình, đúng hướng, đúng thứ tự. Nét sai sẽ không được nhận; sai 3 lần máy hiện gợi ý.</p>
  <div class="tools"><select class="sel hw-pick" aria-label="Chọn câu hoặc từ để viết">${uniq.map((x,i)=>`<option value="${i}">${esc(x.zh)}${x.vi?' – '+esc(x.vi.slice(0,40)):''}</option>`).join('')}</select>
  <select class="sel hw-mode" aria-label="Mức độ"><option value="trace">Mức 1: tô theo nét mờ</option><option value="hint">Mức 2: chỉ hiện gợi ý khi sai</option><option value="recall">Mức 3: viết thuộc lòng (theo pinyin và nghĩa)</option></select></div>
  <div class="hw-target"></div><div class="hw-row" aria-label="Tiến độ từng chữ"></div>
  <div class="hw-stage"><div class="grid hw-pad"></div><div class="hw-side"><div class="hw-msg note" role="status"></div><div class="tools"><button class="btn sm" data-h="show">${IC.play}Xem mẫu</button><button class="btn sm" data-h="redo">Viết lại chữ này</button><button class="btn sm" data-h="skip">Chữ tiếp →</button></div></div></div>
  <div class="result hw-res" hidden></div>
  <details class="hw-free"><summary class="btn sm">✍ Bảng viết tự do (viết cả câu, nhờ Claude chấm)</summary>
   <p class="note">Viết cả câu lên bảng. Bấm “So với mẫu” để hiện chữ mẫu mờ phía sau và tự so sánh${SAMPLE_IMG?', hoặc “Claude chấm” để được nhận xét chữ viết tay':''}.</p>
   <div class="board-wrap"><canvas class="board"></canvas><div class="board-ref han" hidden></div></div>
   <div class="tools"><button class="btn sm" data-b="undo">↶ Hoàn tác</button><button class="btn sm" data-b="clear">Xoá</button><button class="btn sm" data-b="ref">So với mẫu</button>${SAMPLE_IMG?'<button class="btn sm pri" data-b="ai">Claude chấm</button>':''}</div><div class="aibox" hidden></div></details>`;
  const pick=host.querySelector('.hw-pick'),mode=host.querySelector('.hw-mode'),tgt=host.querySelector('.hw-target'),row=host.querySelector('.hw-row'),pad=host.querySelector('.hw-pad'),msg=host.querySelector('.hw-msg'),res=host.querySelector('.hw-res');
  const col=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  let chars=[],ci=0,writer=null,results=[],tok=0;
  async function start(){
    const it=uniq[+pick.value];chars=[...hanOnly(it.zh)];ci=0;results=[];res.hidden=true;tok++;
    const m=mode.value;
    tgt.innerHTML=`${m!=='recall'?`<div class="han" style="font-size:24px">${esc(it.zh)}</div>`:''}<div class="py">${esc(it.py)}</div><div class="note">${esc(it.vi)}</div><button class="mini" aria-label="Nghe">${IC.spk}</button>`;
    tgt.querySelector('button').onclick=()=>say(it.zh);
    drawRow();await show();
  }
  function drawRow(){row.innerHTML=chars.map((c,i)=>{const r=results[i];return `<span class="hw-c ${i===ci?'on':''} ${r?(r.mist<=1?'ok':r.mist<=4?'mid':'bad'):''}" data-i="${i}">${r||mode.value!=='recall'?esc(c):'?'}</span>`}).join('');
    row.querySelectorAll('.hw-c').forEach(x=>x.onclick=()=>{ci=+x.dataset.i;drawRow();show()})}
  async function show(){
    const my=++tok;const ch=chars[ci];pad.innerHTML='';msg.textContent='';
    const data=(await loadChars(S.book))[ch];if(my!==tok)return;
    if(!data||!window.HanziWriter){pad.innerHTML=`<span style="font-size:120px">${esc(ch)}</span>`;msg.textContent='Chữ này chưa có dữ liệu nét – hãy tập trên “Bảng viết tự do”.';return}
    const sz=pad.clientWidth||260;const m=mode.value;
    writer=HanziWriter.create(pad,ch,{width:sz,height:sz,padding:14,showCharacter:false,showOutline:m==='trace',showHintAfterMisses:m==='recall'?4:3,highlightOnComplete:true,drawingWidth:Math.max(14,sz/18),strokeColor:col('--ink'),outlineColor:col('--line'),drawingColor:col('--jade'),highlightColor:col('--ok'),charDataLoader:(c,done)=>done(data)});
    msg.textContent=`Chữ ${ci+1}/${chars.length} · ${data.strokes.length} nét. Hãy viết nét thứ nhất.`;
    writer.quiz({
      onMistake:s=>{msg.textContent=`Nét ${s.strokeNum+1} chưa đúng (sai ${s.mistakesOnStroke} lần) – chú ý hướng và vị trí nét.`},
      onCorrectStroke:s=>{msg.textContent=`Đúng nét ${s.strokeNum+1}/${s.strokeNum+1+s.strokesRemaining}`},
      onComplete:s=>{results[ci]={ch,mist:s.totalMistakes,n:data.strokes.length};msg.textContent=s.totalMistakes===0?'Tuyệt vời! Không sai nét nào.':`Xong chữ ${ch} – sai ${s.totalMistakes} lần.`;
        drawRow();if(results.filter(Boolean).length===chars.length)finish();else setTimeout(()=>{if(my!==tok)return;let k=results.findIndex((r,i)=>!r&&i>ci);if(k<0)k=results.findIndex(r=>!r);if(k<0)k=chars.findIndex((c,i)=>!results[i]);ci=k<0?0:k;drawRow();show()},900)}});
  }
  function finish(){
    const tot=results.reduce((a,r)=>a+r.n,0),mis=results.reduce((a,r)=>a+r.mist,0);const sc=Math.max(0,Math.round(100*(1-mis/Math.max(tot,1)*0.7)));
    const bad=results.filter(r=>r.mist>=3).map(r=>r.ch);
    res.hidden=false;res.className='result hw-res '+(sc>=80?'good':sc>=60?'mid':'low');
    res.innerHTML=`Điểm viết tay: ${sc}/100 · sai ${mis} lần trên ${tot} nét. ${bad.length?`Cần luyện thêm: <span class="han" style="font-size:20px">${esc(bad.join(' '))}</span>. Hãy bấm vào chữ đó ở hàng trên để viết lại.`:'Bạn viết đúng thứ tự nét rất tốt!'}${mode.value!=='recall'?' Thử nâng lên mức khó hơn nhé.':''}`;
    const p=P(S.book,S.lesson.num);p.sc[bi]=Math.max(p.sc[bi]||0,sc);saveProg();markDone(bi);
  }
  host.querySelector('[data-h=show]').onclick=()=>{writer&&writer.cancelQuiz&&writer.cancelQuiz();writer&&writer.animateCharacter({onComplete:()=>setTimeout(show,700)})};
  host.querySelector('[data-h=redo]').onclick=()=>{results[ci]=null;drawRow();show()};
  host.querySelector('[data-h=skip]').onclick=()=>{ci=(ci+1)%chars.length;drawRow();show()};
  pick.onchange=start;mode.onchange=start;
  // start lazily when the tab is first shown (pad needs a size)
  const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();start();initBoard()}});io.observe(host);
  /* free board */
  function initBoard(){
    const cv=host.querySelector('.board'),wrap=host.querySelector('.board-wrap'),ref=host.querySelector('.board-ref');const strokes=[];let cur=null;
    const fit=()=>{const r=wrap.getBoundingClientRect();const dpr=window.devicePixelRatio||1;cv.width=Math.max(300,r.width)*dpr;cv.height=Math.max(180,r.width*0.45)*dpr;cv.style.height=Math.max(180,r.width*0.45)+'px';redraw()};
    const ctx=cv.getContext('2d');
    function redraw(){const dpr=window.devicePixelRatio||1;ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle=col('--card');ctx.fillRect(0,0,cv.width,cv.height);
      const cell=cv.height;ctx.strokeStyle=col('--grid');ctx.lineWidth=1;for(let x=0;x<cv.width;x+=cell){ctx.strokeRect(x+.5,.5,cell-1,cv.height-1);ctx.setLineDash([6,6]);ctx.beginPath();ctx.moveTo(x+cell/2,0);ctx.lineTo(x+cell/2,cv.height);ctx.moveTo(x,cv.height/2);ctx.lineTo(x+cell,cv.height/2);ctx.stroke();ctx.setLineDash([])}
      ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=col('--ink');
      strokes.forEach(st=>{ctx.beginPath();st.forEach((pt,i)=>{ctx.lineWidth=Math.max(3,cell/22)*(0.6+pt.p*0.8);i?ctx.lineTo(pt.x*dpr,pt.y*dpr):ctx.moveTo(pt.x*dpr,pt.y*dpr)});ctx.stroke()})}
    const pos=e=>{const r=cv.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top,p:e.pressure&&e.pointerType==='pen'?e.pressure:0.5}};
    cv.addEventListener('pointerdown',e=>{e.preventDefault();cv.setPointerCapture(e.pointerId);cur=[pos(e)];strokes.push(cur);redraw()});
    cv.addEventListener('pointermove',e=>{if(!cur)return;e.preventDefault();cur.push(pos(e));redraw()});
    const up=()=>{cur=null};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
    cv.style.touchAction='none';
    host.querySelector('[data-b=undo]').onclick=()=>{strokes.pop();redraw()};
    host.querySelector('[data-b=clear]').onclick=()=>{strokes.length=0;redraw()};
    host.querySelector('[data-b=ref]').onclick=()=>{const it=uniq[+pick.value];ref.textContent=hanOnly(it.zh);ref.style.fontSize=(cv.clientHeight*0.78)+'px';ref.style.letterSpacing=(cv.clientHeight*0.22)+'px';ref.hidden=!ref.hidden};
    const ai=host.querySelector('[data-b=ai]');if(ai)ai.onclick=async()=>{const it=uniq[+pick.value];const box=host.querySelector('.hw-free .aibox');box.hidden=false;if(!strokes.length){box.textContent='Hãy viết lên bảng trước.';return}
      box.textContent='Claude đang xem chữ viết của bạn…';ai.disabled=true;
      const blob=await new Promise(r=>cv.toBlob(r,'image/png'));
      try{await SAMPLE(`Ảnh là chữ Hán học viên người Việt (sơ cấp) viết tay trên màn hình cảm ứng, cần viết: “${hanOnly(it.zh)}” (${it.py}). Hãy: 1) cho biết đọc được những chữ nào; 2) chỉ ra chữ viết sai, thiếu/thừa nét, sai bộ phận, tỉ lệ chưa cân đối; 3) góp ý cách viết đẹp hơn (thứ tự nét, khoảng cách); 4) chấm điểm /10. Viết tiếng Việt, ngắn gọn, khích lệ, không dùng markdown.`,{images:blob,modelTier:'default',onText:({text})=>{box.textContent=text}})}
      catch(e){box.textContent=(e&&e.text)||aiErr(e)}finally{ai.disabled=false}};
    host.querySelector('.hw-free').addEventListener('toggle',fit);window.addEventListener('resize',()=>{if(host.querySelector('.hw-free').open)fit()});
  }
}

/* ---------- writing block ---------- */
function lcs(a,b){const n=a.length,m=b.length,D=Array.from({length:n+1},()=>new Uint16Array(m+1));for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)D[i][j]=a[i]===b[j]?D[i+1][j+1]+1:Math.max(D[i+1][j],D[i][j+1]);
  const ops=[];let i=0,j=0;while(i<n&&j<m){if(a[i]===b[j]){ops.push(['=',a[i]]);i++;j++}else if(D[i+1][j]>=D[i][j+1]){ops.push(['-',a[i]]);i++}else{ops.push(['+',b[j]]);j++}}while(i<n)ops.push(['-',a[i++]]);while(j<m)ops.push(['+',b[j++]]);return{ops,common:D[0][0]}}
const charsOf=s=>[...String(s)].filter(c=>/[\u3400-\u9fff0-9a-zA-Z]/.test(c));
function diffHTML(ref,got){const{ops,common}=lcs(charsOf(ref),charsOf(got));return{html:ops.map(([t,c])=>t==='='?`<span class="d-ok">${esc(c)}</span>`:t==='-'?`<span class="d-miss" title="thiếu">${esc(c)}</span>`:`<span class="d-extra" title="thừa / sai">${esc(c)}</span>`).join(''),score:Math.round(common/Math.max(charsOf(ref).length,charsOf(got).length,1)*100)}}
function pyScore(ref,got){const a=normPy(ref).replace(/[^a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]/g,''),b=normPy(got).replace(/[^a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]/g,'');const strip=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'');if(a===b)return 100;if(strip(a)===strip(b))return 70;const{common}=lcs([...strip(a)],[...strip(b)]);return Math.round(common/Math.max(a.length,b.length,1)*60)}
R.writing=(b,bi)=>{
  const L=S.lesson,bk=S.book;const dls=lessonDialogs(L);const lines=[];dls.forEach(d=>d.b.lines.forEach((l,i)=>{if(hanOnly(l.zh).length>=2)lines.push({...l,track:d.b.track,seg:d.b.seg[i]})}));
  if(!lines.length)return null;
  const uniq=[...new Map(lines.map(l=>[hanOnly(l.zh),l])).values()];
  const dict=shuffle(uniq).slice(0,Math.min(8,uniq.length)),trans=shuffle(uniq.filter(l=>l.vi)).slice(0,Math.min(6,uniq.length));
  const words=[...new Set(allWords(L).filter(w=>!w.proper).map(w=>w.zh.split(/[ /]/)[0].replace(/[…，,.].*$/,'')).filter(Boolean))];
  const draftKey='draft-'+bk+'-'+L.num;
  const el=blk(b,bi,`<div class="wtabs" role="tablist"><button class="chip" aria-pressed="true" data-t="0">Nghe – viết</button><button class="chip" aria-pressed="false" data-t="1">Dịch Việt → Trung</button><button class="chip" aria-pressed="false" data-t="2">Viết đoạn hội thoại</button><button class="chip" aria-pressed="false" data-t="4">✍ Viết tay trên màn hình</button><button class="chip img-only" aria-pressed="false" data-t="3">Chụp ảnh bài viết tay</button></div>
  <div class="wpane" data-p="0"><p class="note">Bấm ▶ nghe câu trong bài hội thoại (ghi âm gốc), rồi viết lại bằng <b>chữ Hán</b> (hoặc pinyin có dấu/số nếu chưa có bộ gõ). Bấm “Chấm điểm” để xem chữ đúng (xanh), chữ thiếu (đỏ), chữ thừa/sai (gạch).</p>
    <div class="qs">${dict.map((l,i)=>`<div class="q"><span class="qn">${i+1}</span><div><div class="fillrow"><button class="mini" data-p="${i}" aria-label="Nghe">${IC.spk}</button><input class="winp" id="wd${bi}-${i}" placeholder="Viết câu bạn nghe được…" autocomplete="off" style="flex:1;min-width:10em;width:auto"></div><div class="wfb" hidden></div></div></div>`).join('')}</div>
    <div class="tools" style="margin-top:10px"><button class="btn sm pri" data-c="0">Chấm điểm</button></div></div>
  <div class="wpane" data-p="1" hidden><p class="note">Dịch các câu sau sang tiếng Trung (chữ Hán). Hệ thống so với câu trong bài; nếu bạn viết cách khác, bấm “Claude chấm & góp ý” để được đánh giá câu đúng ngữ pháp hay không và giải thích lỗi.</p>
    <div class="qs">${trans.map((l,i)=>`<div class="q"><span class="qn">${i+1}</span><div><div class="qtext">${esc(l.vi)}</div><textarea class="winp" id="wt${bi}-${i}" rows="2" placeholder="Viết bằng chữ Hán…"></textarea><div class="wfb" hidden></div></div></div>`).join('')}</div>
    <div class="tools" style="margin-top:10px"><button class="btn sm pri" data-c="1">Chấm điểm</button><button class="btn sm ai-only" data-ai="1">Claude chấm & góp ý</button></div><div class="aibox" hidden></div></div>
  <div class="wpane" data-p="2" hidden><p class="note">Dựa vào bài hội thoại, hãy viết một đoạn hội thoại (4–8 câu) giữa bạn và một người bạn theo chủ đề <b>“${esc(L.vi)}”</b>. Cố gắng dùng ít nhất 4 từ mới dưới đây (từ đã dùng sẽ sáng lên).</p>
    <div class="wchips">${words.map(w=>`<span class="wc" data-w="${esc(w)}">${esc(w)}</span>`).join('')}</div>
    <textarea class="winp" id="wc${bi}" rows="7" placeholder="A：你好！……&#10;B：……"></textarea>
    <div class="note wcount"></div>
    <div class="tools" style="margin-top:10px"><button class="btn sm pri ai-only" data-ai="2">Claude chấm & góp ý</button><button class="btn sm" data-c="2">Tự kiểm tra</button></div><div class="aibox" hidden></div></div>
  <div class="wpane" data-p="4" hidden><div class="hw-host"></div></div>
  <div class="wpane" data-p="3" hidden><p class="note">Viết tay 3–5 câu của bài hội thoại ra giấy, chụp ảnh rồi gửi. Claude sẽ đọc chữ viết tay, chỉ ra chữ sai, thiếu nét hoặc viết chưa cân đối và góp ý.</p>
    <label class="btn sm">${IC.cards}<span>Chụp / chọn ảnh bài viết</span><input type="file" accept="image/*" capture="environment" hidden data-img></label><div class="imgprev"></div>
    <div class="tools" style="margin-top:10px"><button class="btn sm pri" data-ai="3" disabled>Claude chấm chữ viết tay</button></div><div class="aibox" hidden></div></div>`);
  const tabs=[...el.querySelectorAll('.wtabs .chip')],panes=[...el.querySelectorAll('.wpane')];
  handwritingPane(el.querySelector('.hw-host'),lines,bi);
  tabs.forEach(t=>t.onclick=()=>{tabs.forEach(x=>x.setAttribute('aria-pressed',x===t));panes.forEach(p=>p.hidden=p.dataset.p!==t.dataset.t)});
  if(!SAMPLE_IMG)el.querySelector('.img-only').hidden=true;else if(SAMPLE_IMG.mediaTypes)el.querySelector('[data-img]').accept=SAMPLE_IMG.mediaTypes.join(',');
  const paneRes=(k,sc,txt)=>{const pn=el.querySelector(`.wpane[data-p="${k}"]`);let r=pn.querySelector(':scope > .result');if(!r){r=h('<div class="result"></div>');pn.querySelector('.tools').before(r)}r.className='result '+(sc>=80?'good':sc>=50?'mid':'low');r.textContent=txt+(sc>=80?' – Rất tốt!':sc>=50?' – Khá, xem phần sửa bên trên.':' – Cần luyện thêm, xem phần sửa bên trên.')};
  const record=sc=>{const p=P(S.book,S.lesson.num);p.sc[bi]=Math.max(p.sc[bi]||0,sc);saveProg();markDone(bi)};
  // dictation
  el.querySelectorAll('[data-p]').forEach(bt=>{if(bt.tagName==='BUTTON'&&bt.closest('.wpane[data-p="0"]'))bt.onclick=()=>{const l=dict[+bt.dataset.p];playTrack(l.track,{title:'Nghe – viết',seg:l.seg})}});
  el.querySelector('[data-c="0"]').onclick=()=>{let tot=0;dict.forEach((l,i)=>{const inp=el.querySelector(`#wd${bi}-${i}`),fb=inp.closest('.q').querySelector('.wfb');const v=inp.value.trim();let sc,html;
    if(/[\u3400-\u9fff]/.test(v)){const r=diffHTML(l.zh,v);sc=r.score;html=`<div class="diff han">${r.html}</div>`}else{sc=v?pyScore(l.py,v):0;html=`<div class="py" style="color:var(--ink)">${esc(l.py)}</div>`}
    fb.hidden=false;fb.innerHTML=`${html}<div class="note">Đáp án: <span class="han" style="font-size:17px">${esc(l.zh)}</span> · ${sc}%${sc===70&&!/[\u3400-\u9fff]/.test(v)?' (đúng âm, sai/thiếu thanh điệu)':''}</div>`;tot+=sc});
    const avg=Math.round(tot/dict.length);paneRes(0,avg,`Nghe – viết: độ chính xác ${avg}%`);record(avg)};
  // translation
  el.querySelector('[data-c="1"]').onclick=()=>{let tot=0;trans.forEach((l,i)=>{const inp=el.querySelector(`#wt${bi}-${i}`),fb=inp.closest('.q').querySelector('.wfb');const r=diffHTML(l.zh,inp.value);tot+=r.score;fb.hidden=false;fb.innerHTML=`<div class="diff han">${r.html}</div><div class="note">Câu trong bài: <span class="han" style="font-size:17px">${esc(l.zh)}</span> · giống ${r.score}%</div>`});const avg=Math.round(tot/trans.length);paneRes(1,avg,`Độ giống câu trong bài: ${avg}%${avg<100&&SAMPLE?' – nếu bạn dịch cách khác, bấm “Claude chấm & góp ý”':''}`);record(avg)};
  // composition
  const ta=el.querySelector(`#wc${bi}`),cnt=el.querySelector('.wcount');try{ta.value=localStorage.getItem('hanyu.'+draftKey)||''}catch(e){}
  const upd=()=>{const v=ta.value;let used=0;el.querySelectorAll('.wc').forEach(c=>{const on=v.includes(c.dataset.w);c.classList.toggle('on',on);if(on)used++});cnt.textContent=`${charsOf(v).length} chữ · ${v.split(/[。！？!?\n]/).filter(x=>hanOnly(x).length>1).length} câu · dùng ${used} từ mới`;try{localStorage.setItem('hanyu.'+draftKey,v)}catch(e){}};ta.oninput=upd;upd();
  el.querySelector('[data-c="2"]').onclick=()=>{const v=ta.value;const n=v.split(/[。！？!?\n]/).filter(x=>hanOnly(x).length>1).length;const used=[...el.querySelectorAll('.wc.on')].length;const sc=Math.min(100,Math.round(Math.min(n,6)/6*50+Math.min(used,4)/4*50));const box=el.querySelector('[data-p="2"] .aibox');box.hidden=false;box.innerHTML=`<b>Tự kiểm tra: ${sc}/100</b><br>${n<4?'• Hãy viết ít nhất 4 câu.<br>':''}${used<4?'• Hãy dùng thêm từ mới của bài (ít nhất 4 từ).<br>':''}• Kiểm tra lại: trật tự S + (thời gian/nơi chốn) + V + O; lượng từ trước danh từ; dấu câu “，。？！”.<br>${SAMPLE?'• Bấm “Claude chấm & góp ý” để được sửa lỗi chi tiết.':''}`;record(sc)};
  // AI grading
  const runAI=async(kind,btn)=>{if(!SAMPLE)return;const pane=btn.closest('.wpane'),box=pane.querySelector('.aibox');box.hidden=false;box.innerHTML='<div class="coach"><span class="ring"></span>Claude đang chấm bài… (lần đầu có thể cần bạn cho phép)</div>';btn.disabled=true;
    try{
      if(kind===1){const items=trans.map((l,i)=>({vi:l.vi,mau:l.zh,bai_lam:el.querySelector(`#wt${bi}-${i}`).value.trim()}));
        const r=await SAMPLE.json(`Bạn là giáo viên tiếng Trung chấm bài dịch Việt→Trung của học viên người Việt trình độ sơ cấp (Bài ${L.num}: ${L.zh} – ${L.vi}). Với mỗi câu, đánh giá bài làm (có thể khác câu mẫu nhưng phải đúng nghĩa, đúng ngữ pháp, dùng từ tự nhiên). Trả về CHỈ một mảng JSON, mỗi phần tử: {"diem":0-10,"dung":true/false,"cau_sua":"câu đúng bằng chữ Hán","loi":"giải thích lỗi bằng tiếng Việt, ngắn gọn; nếu đúng thì khen ngắn"}.\nDữ liệu: ${JSON.stringify(items)}`,{modelTier:'default'});
        const arr=Array.isArray(r)?r:[];let tot=0;box.innerHTML=arr.map((x,i)=>{tot+=+x.diem||0;return`<div class="aiitem"><b>Câu ${i+1}: ${+x.diem||0}/10 ${x.dung?'✓':'✗'}</b><div class="han" style="font-size:18px">${esc(x.cau_sua||'')}</div><div>${esc(x.loi||'')}</div></div>`}).join('')||'Không có kết quả.';
        if(arr.length){const sc=Math.round(tot/arr.length*10);box.insertAdjacentHTML('afterbegin',`<div class="result ${sc>=80?'good':sc>=50?'mid':'low'}">Claude chấm: ${sc}/100</div>`);record(sc)}}
      if(kind===2){const v=ta.value.trim();if(hanOnly(v).length<8){box.textContent='Hãy viết ít nhất vài câu bằng chữ Hán trước khi chấm.';return}
        const ref=dls.map(d=>d.b.lines.map(l=>l.zh).join(' ')).join('\n').slice(0,2500);
        const r=await SAMPLE.json(`Bạn là giáo viên tiếng Trung phổ thông chấm bài viết của học viên người Việt trình độ sơ cấp. Chủ đề: "${L.vi}" (Bài ${L.num}: ${L.zh}). Từ mới của bài: ${words.join('、')}. Bài hội thoại mẫu tham khảo:\n${ref}\n\nBài viết của học viên:\n${v}\n\nChấm theo 4 tiêu chí, mỗi tiêu chí 0-25: noi_dung (đúng chủ đề, đủ ý), ngu_phap (trật tự câu, lượng từ, trợ từ…), tu_vung (dùng từ mới, dùng từ đúng), chu_han (viết đúng chữ, dấu câu). Trả về CHỈ một JSON: {"noi_dung":n,"ngu_phap":n,"tu_vung":n,"chu_han":n,"tong":n,"ban_sua":"toàn bài đã sửa bằng chữ Hán","loi":[{"goc":"đoạn sai","sua":"đoạn đúng","giai_thich":"tiếng Việt"}],"nhan_xet":"2-3 câu tiếng Việt khích lệ, nêu điểm mạnh","goi_y":"1-2 gợi ý để viết hay hơn"}`,{modelTier:'default'});
        const sc=Math.max(0,Math.min(100,+r.tong||((+r.noi_dung||0)+(+r.ngu_phap||0)+(+r.tu_vung||0)+(+r.chu_han||0))));
        box.innerHTML=`<div class="result ${sc>=80?'good':sc>=50?'mid':'low'}">Điểm: ${sc}/100</div><div class="sdet" style="margin:8px 0"><span>Nội dung <b>${+r.noi_dung||0}</b>/25</span><span>Ngữ pháp <b>${+r.ngu_phap||0}</b>/25</span><span>Từ vựng <b>${+r.tu_vung||0}</b>/25</span><span>Chữ Hán <b>${+r.chu_han||0}</b>/25</span></div>${(r.loi||[]).length?`<div class="sub-h">Lỗi cần sửa</div>${r.loi.map(x=>`<div class="aiitem"><span class="d-extra han">${esc(x.goc||'')}</span> → <span class="d-ok han">${esc(x.sua||'')}</span><div>${esc(x.giai_thich||'')}</div></div>`).join('')}`:''}${r.ban_sua?`<div class="sub-h">Bài đã sửa</div><div class="han" style="font-size:18px;white-space:pre-wrap">${esc(r.ban_sua)}</div>`:''}<div class="sub-h">Nhận xét</div><p>${esc(r.nhan_xet||'')}</p>${r.goi_y?`<p><b>Gợi ý:</b> ${esc(r.goi_y)}</p>`:''}`;record(sc)}
      if(kind===3){const f=el._img;if(!f){box.textContent='Hãy chọn ảnh trước.';return}const ref=dls.map(d=>d.b.lines.map(l=>l.zh).join(' ')).join('\n').slice(0,1500);
        await SAMPLE(`Ảnh là bài viết tay chữ Hán của học viên người Việt sơ cấp, chép lại các câu trong bài hội thoại sau:\n${ref}\n\nHãy: 1) chép lại những gì bạn đọc được; 2) liệt kê các chữ viết sai, thiếu/thừa nét, sai bộ, hoặc khó đọc, kèm chữ đúng; 3) nhận xét về độ cân đối, thứ tự và tỉ lệ các bộ phận; 4) chấm điểm /10. Viết bằng tiếng Việt, rõ ràng, không dùng markdown.`,{images:f,modelTier:'default',onText:({text})=>{box.textContent=text}});record(80)}
    }catch(e){box.textContent=(e&&e.text)||aiErr(e)}finally{btn.disabled=false}};
  el.querySelectorAll('[data-ai]').forEach(bt=>bt.onclick=()=>runAI(+bt.dataset.ai,bt));
  const im=el.querySelector('[data-img]');im.onchange=()=>{const f=im.files&&im.files[0];if(!f)return;el._img=f;const u=URL.createObjectURL(f);el.querySelector('.imgprev').innerHTML=`<img src="${u}" alt="Ảnh bài viết tay" style="max-height:260px;border-radius:10px;margin-top:8px">`;el.querySelector('[data-ai="3"]').disabled=false};
  return el;
};
