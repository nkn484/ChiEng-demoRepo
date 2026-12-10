import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createApp} from '../server/app.mjs';
import {loadCatalog} from '../server/content.mjs';
import {mergeProgress,schedule,shuffled,grade} from '../server/learning.mjs';
let app,catalog,user,other;
const authHeaders=u=>({cookie:u.cookie,'x-csrf-token':u.csrf});
async function register(email){const r=await app.inject({method:'POST',url:'/api/auth/register',payload:{email,password:'Long-enough-password-123'}});assert.equal(r.statusCode,200,r.body);return {...r.json(),cookie:r.cookies[0].name+'='+r.cookies[0].value};}
async function request(method,url,payload,u=user){return app.inject({method,url,headers:authHeaders(u),payload});}
before(async()=>{catalog=await loadCatalog();app=await createApp({static:false,catalog,databaseUrl:process.env.TEST_DATABASE_URL});user=await register('alice@example.com');other=await register('bob@example.com');});
after(async()=>{await app.close();});
test('health and content catalog',async()=>{assert.equal((await app.inject('/api/health')).statusCode,200);assert.equal((await app.inject('/api/content')).json().books.length,4);assert.ok(catalog.questions.length>=1187);});
test('CSRF and origin isolation',async()=>{
 assert.equal((await app.inject({method:'POST',url:'/api/progress/sync',headers:{cookie:user.cookie},payload:{operations:[]}})).statusCode,403);
 assert.equal((await app.inject({method:'POST',url:'/api/auth/login',headers:{origin:'https://evil.example'},payload:{}})).statusCode,403);
 assert.equal((await app.inject('/api/progress')).statusCode,401);
});
test('progress retry, conflict, cross-user separation and concurrent merge',async()=>{
 const first={id:randomUUID(),lessonId:'b1-1',blocks:['b1-1-block-0'],score:80};
 assert.equal((await request('POST','/api/progress/sync',{operations:[first]})).statusCode,200);
 assert.equal((await request('POST','/api/progress/sync',{operations:[first]})).statusCode,200);
 assert.equal((await request('POST','/api/progress/sync',{operations:[{...first,score:100}]})).statusCode,409);
 const ops=[1,2].map(i=>({id:randomUUID(),lessonId:'b1-1',blocks:[`b1-1-block-${i}`],score:50}));
 for(const result of await Promise.all(ops.map(op=>request('POST','/api/progress/sync',{operations:[op]}))))assert.equal(result.statusCode,200,result.body);
 const state=(await request('GET','/api/progress')).json()[0].state;assert.equal(state.score,80);assert.equal(Object.keys(state.done).length,3);
 assert.deepEqual((await request('GET','/api/progress',undefined,other)).json(),[]);
 assert.equal((await request('POST','/api/progress/sync',{operations:[{...first,id:randomUUID(),blocks:['b2-1-block-0']}]})).statusCode,400);
});
test('attempts score from answer, retry does not duplicate',async()=>{
 const q=catalog.questions.find(q=>q.type==='mcq');const body={id:randomUUID(),questionId:q.id,contentVersion:catalog.version,answer:q.ans,seed:42};
 const a=await request('POST','/api/attempts',body);assert.equal(a.statusCode,200,a.body);assert.equal(a.json().score,100);
 await request('POST','/api/attempts',body);assert.equal((await request('GET','/api/attempts')).json().length,1);
 assert.equal((await request('POST','/api/attempts',{...body,answer:'wrong'})).statusCode,409);
 assert.deepEqual((await request('GET','/api/attempts',undefined,other)).json(),[]);
});
test('SRS events and games idempotency',async()=>{
 const review={id:randomUUID(),itemId:'你好',grade:4};const a=await request('POST','/api/srs',review);assert.equal(a.statusCode,200,a.body);assert.equal(a.json().interval,1);
 const b=await request('POST','/api/srs',review);assert.equal(b.json().repetitions,1);
 assert.equal((await request('POST','/api/srs',{...review,grade:1})).statusCode,409);
 const game={id:randomUUID(),game:'mem',score:90};await request('POST','/api/games',game);await request('POST','/api/games',game);
 assert.equal(Number((await request('GET','/api/games')).json()[0].attempts),1);
});
test('timed exam autosave, resume, submit and user isolation',async()=>{
 const id=randomUUID();const r=await request('POST','/api/exams',{id,lessonId:'b1-2',seed:5});assert.equal(r.statusCode,200,r.body);
 const exam=r.json(),answers=Object.fromEntries(exam.question_ids.map(id=>[id,catalog.questions.find(q=>q.id===id).ans]));
 // Only scalar supported answers are submitted through this endpoint.
 for(const [key,value]of Object.entries(answers))if(Array.isArray(value))answers[key]=value[0];
 const saved=await request('POST','/api/exams/'+id,{answers,submit:false});assert.equal(saved.statusCode,200,saved.body);
 assert.equal((await request('GET','/api/exams/'+id)).json().submitted_at,null);
 assert.equal((await request('GET','/api/exams/'+id,undefined,other)).statusCode,404);
 const done=await request('POST','/api/exams/'+id,{answers,submit:true});assert.equal(done.json().score,100);
 assert.equal((await request('POST','/api/exams/'+id,{answers:{},submit:true})).json().score,100);
});
test('CMS roles, revision conflict, review, publication and audit',async()=>{
 assert.equal((await request('GET','/api/cms/drafts')).statusCode,403);
 await app.db.query("UPDATE users SET role='editor' WHERE id=$1",[user.user.id]);
 const document={title:'Bài thử',book:'b1',blocks:[{id:'intro',type:'reading',text:'你好'}]};
 const result=await request('POST','/api/cms/drafts',document);assert.equal(result.statusCode,200,result.body);const id=result.json().id;
 assert.equal((await request('PUT','/api/cms/drafts/'+id,{revision:99,document})).statusCode,409);
 assert.equal((await request('POST',`/api/cms/drafts/${id}/publish`)).statusCode,403);
 await app.db.query("UPDATE users SET role='reviewer' WHERE id=$1",[other.user.id]);
 assert.equal((await request('POST',`/api/cms/drafts/${id}/publish`,undefined,other)).statusCode,409);
 assert.equal((await request('POST',`/api/cms/drafts/${id}/review`)).statusCode,200);
 const published=await request('POST',`/api/cms/drafts/${id}/publish`,undefined,other);assert.equal(published.statusCode,200,published.body);
 assert.equal((await app.inject('/api/published')).json().document.title,'Bài thử');
 assert.equal((await request('POST','/api/cms/rollback',{version:published.json().version},other)).statusCode,200);
 assert.equal((await request('GET','/api/cms/audit',undefined,other)).json().length,2);
});
test('AI disabled, telemetry whitelist, export/delete',async()=>{
 assert.equal((await request('POST','/api/ai/feedback',{text:'你好',consent:true})).statusCode,503);
 assert.equal((await request('POST','/api/events',{id:randomUUID(),name:'raw_email',properties:{}})).statusCode,400);
 const exp=await request('GET','/api/privacy/export');assert.equal(exp.statusCode,200);assert.ok(!('password' in exp.json().profile));
 const temp=await register('delete@example.com');assert.equal((await request('DELETE','/api/privacy/account',{confirm:'DELETE'},temp)).statusCode,200);
 assert.equal((await request('GET','/api/progress',undefined,temp)).statusCode,401);
});
test('session expiry and logout revoke access',async()=>{
 const temp=await register('session@example.com');const refreshed=await request('POST','/api/auth/refresh',undefined,temp);assert.equal(refreshed.statusCode,200);
 assert.equal((await request('GET','/api/progress',undefined,temp)).statusCode,401);
 const renewed={...refreshed.json(),cookie:'session='+refreshed.cookies[0].value};
 await app.db.query("UPDATE sessions SET expires_at=now()-interval '1 minute' WHERE user_id=$1",[temp.user.id]);
 assert.equal((await request('GET','/api/progress',undefined,renewed)).statusCode,401);
});
test('pure conflict, shuffle, grading and review rules',()=>{
 assert.deepEqual(mergeProgress({done:{a:true},score:90},{blocks:['b'],score:50}),{done:{a:true,b:true},score:90});
 assert.deepEqual(shuffled([1,2,3,4,5],42),shuffled([1,2,3,4,5],42));
 assert.equal(grade({ans:'你好'},'你 好。'),100);
 assert.equal(schedule([{grade:4,reviewed_at:'2026-01-01'},{grade:4,reviewed_at:'2026-01-02'}]).interval,6);
});

test('pitch regression: silence and a 220Hz tone',async()=>{
 const {analyzePitch}=await import('../src/modules/pitch.js');const sr=16000;
 const silence=analyzePitch({x:new Float32Array(sr),sr});assert.equal(silence.med,0);
 const x=Float32Array.from({length:sr},(_,i)=>Math.sin(2*Math.PI*220*i/sr)*0.5);
 const result=analyzePitch({x,sr});assert.ok(Math.abs(result.med-220)<3,`Expected 220Hz, got ${result.med}`);
});

test('reset token is one-use and revokes sessions; AI validates outputs and quota',async()=>{
 let resetToken;
 const isolated=await createApp({static:false,catalog,sendReset:async(_email,token)=>{resetToken=token;},aiQuota:1,aiProvider:async()=>({feedback:'Thử lại cấu trúc câu.',score:60})});
 try{
  const reg=await isolated.inject({method:'POST',url:'/api/auth/register',payload:{email:'reset@example.com',password:'Initial-password-123'}});
  const headers={cookie:'session='+reg.cookies[0].value,'x-csrf-token':reg.json().csrf};
  const ask=()=>isolated.inject({method:'POST',url:'/api/ai/feedback',headers,payload:{text:'你好',consent:true}});
  assert.equal((await ask()).json().score,60);assert.equal((await ask()).statusCode,429);
  const forgot=await isolated.inject({method:'POST',url:'/api/auth/forgot',payload:{email:'reset@example.com'}});assert.equal(forgot.statusCode,200);assert.ok(resetToken);assert.ok(!forgot.body.includes(resetToken));
  const reset=()=>isolated.inject({method:'POST',url:'/api/auth/reset',payload:{token:resetToken,password:'Changed-password-123'}});
  assert.equal((await reset()).statusCode,200);assert.equal((await reset()).statusCode,400);
  assert.equal((await isolated.inject({url:'/api/progress',headers})).statusCode,401);
  const login=await isolated.inject({method:'POST',url:'/api/auth/login',payload:{email:'reset@example.com',password:'Changed-password-123'}});assert.equal(login.statusCode,200);
 }finally{await isolated.close();}
});

test('static requests do not exhaust the API request budget',async()=>{
 for(let i=0;i<310;i++){const response=await app.inject('/not-a-route');assert.equal(response.statusCode,404);}
 assert.equal((await app.inject('/api/health')).statusCode,200);
});
