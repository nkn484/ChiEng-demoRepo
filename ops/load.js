import http from 'k6/http';
import {check,sleep} from 'k6';
import {SharedArray} from 'k6/data';
const profiles={smoke:[{duration:'30s',target:5}],average:[{duration:'15m',target:1000},{duration:'60m',target:1000},{duration:'10m',target:0}],stress:[{duration:'5m',target:1000},{duration:'5m',target:1500},{duration:'5m',target:2000}],spike:[{duration:'1m',target:100},{duration:'5m',target:1500},{duration:'10m',target:1500},{duration:'1m',target:100}],soak:[{duration:'15m',target:1000},{duration:'4h',target:1000}]};
const sessions=__ENV.SESSIONS_FILE?new SharedArray('sessions',()=>JSON.parse(open(__ENV.SESSIONS_FILE))):[];
export const options={stages:profiles[__ENV.PROFILE||'smoke'],thresholds:{http_req_failed:['rate<0.01'],'http_req_duration{kind:read}':['p(95)<500'],'http_req_duration{kind:progress}':['p(95)<800']}};
const uuid=()=> 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const n=Math.random()*16|0;return(c==='x'?n:(n&3)|8).toString(16);});
export default function(){
 const base=__ENV.BASE_URL||'http://localhost:3001';
 const r=http.get(base+'/api/content',{tags:{kind:'read'}});check(r,{'catalog available':r=>r.status===200&&r.json('books').length===4});
 const session=sessions[__VU-1];
 if(session){
  const params={headers:{Cookie:session.cookie,'X-CSRF-Token':session.csrf,'Content-Type':'application/json'},tags:{kind:'progress'}};
  const operation={id:uuid(),lessonId:'b1-1',blocks:['b1-1-block-0'],score:80};const payload=JSON.stringify({operations:[operation]});
  const result=http.post(base+'/api/progress/sync',payload,params);check(result,{'progress acknowledged':r=>r.status===200&&r.json('acknowledged')[0]===operation.id});
  if(__ITER%5===0){const retry=http.post(base+'/api/progress/sync',payload,params);check(retry,{'retry safe':r=>r.status===200});}
 }else if(__ENV.PROFILE&&__ENV.PROFILE!=='smoke'){throw new Error('Provide one seeded session per virtual user.');}
 if(__ITER%4===0){const media=http.get((__ENV.MEDIA_ORIGIN||base)+'/audio/b1/01-1.mp3',{headers:{Range:'bytes=0-8191'},tags:{kind:'media'}});check(media,{'range served':r=>r.status===206});}
 sleep(1+Math.random()*3);
}
