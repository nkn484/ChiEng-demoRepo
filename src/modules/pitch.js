export function analyzePitch({x,sr}){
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
