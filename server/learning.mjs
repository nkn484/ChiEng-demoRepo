import {loadVersion} from './content.mjs';
import { z } from 'zod';
import { requireUser,fail } from './security.mjs';
const uuid=z.string().uuid();
export function mergeProgress(previous={done:{},score:0},incoming){
 return {done:{...previous.done,...Object.fromEntries(incoming.blocks.map(id=>[id,true]))},score:Math.max(previous.score||0,incoming.score||0)};
}
export function schedule(reviews){
 let interval=0,ease=2.5,repetitions=0,due=null;
 for(const r of reviews){if(r.grade<3){interval=1;repetitions=0;}else{interval=repetitions===0?1:repetitions===1?6:Math.round(interval*ease);repetitions++;}ease=Math.max(1.3,ease+0.1-(5-r.grade)*(0.08+(5-r.grade)*0.02));due=new Date(new Date(r.reviewed_at).getTime()+interval*86400000).toISOString();}
 return {interval,ease,repetitions,due};
}
export function grade(question,answer){const norm=x=>String(x).normalize('NFC').trim().replace(/[\s，。！？,.!?]/g,'').toLowerCase();const expected=Array.isArray(question.ans)?question.ans:[question.ans];return expected.some(x=>norm(x)===norm(answer))?100:0;}
export function shuffled(items,seed){let n=seed>>>0;const result=[...items];for(let i=result.length-1;i>0;i--){n=(Math.imul(n,1664525)+1013904223)>>>0;const j=n%(i+1);[result[i],result[j]]=[result[j],result[i]];}return result;}
export function learningRoutes(app,db,catalog){
 const lessonMap=new Map(catalog.books.flatMap(b=>b.lessons).map(l=>[l.id,l]));
 const questionMap=new Map(catalog.questions.map(q=>[q.id,q]));
 const archives=new Map([[catalog.version,questionMap]]);
 async function questions(version){if(!archives.has(version)){try{archives.set(version,new Map((await loadVersion(version)).questions.map(q=>[q.id,q])));}catch{fail(409,'Phiên bản nội dung chưa có trên máy chủ.');}}return archives.get(version);}
 const op=z.object({id:uuid,lessonId:z.string(),blocks:z.array(z.string()).max(300),score:z.number().int().min(0).max(100).optional()});
 app.get('/api/progress',async req=>(await db.query('SELECT lesson_id,state FROM progress WHERE user_id=$1',[requireUser(req).id])).rows);
 app.post('/api/progress/sync',async req=>{
  const user=requireUser(req);const {operations}=z.object({operations:z.array(op).min(1).max(20)}).parse(req.body);
  for(const operation of operations){const lesson=lessonMap.get(operation.lessonId);if(!lesson||operation.blocks.some(id=>!lesson.blocks.some(b=>b.id===id)))fail(400,'ID bài/block không hợp lệ.');}
  return db.transaction(async tx=>{
   // Serialize each user's batch so concurrent devices cannot overwrite completion.
   await tx.query('SELECT id FROM users WHERE id=$1 FOR UPDATE',[user.id]);
   for(const operation of operations){
    const old=(await tx.query('SELECT payload FROM operations WHERE user_id=$1 AND id=$2',[user.id,operation.id])).rows[0];
    if(old){if(JSON.stringify(old.payload)!==JSON.stringify(JSON.parse(JSON.stringify(operation)))){
      // JSONB key ordering is not significant.
      if(old.payload.lessonId!==operation.lessonId||JSON.stringify(old.payload.blocks)!==JSON.stringify(operation.blocks)||old.payload.score!==operation.score)fail(409,'Operation ID đã dùng với nội dung khác.');
    }continue;}
    await tx.query('INSERT INTO operations(user_id,id,payload) VALUES($1,$2,$3)',[user.id,operation.id,JSON.stringify(operation)]);
    const previous=(await tx.query('SELECT state FROM progress WHERE user_id=$1 AND lesson_id=$2',[user.id,operation.lessonId])).rows[0]?.state;
    const state=mergeProgress(previous,operation);
    await tx.query('INSERT INTO progress(user_id,lesson_id,state) VALUES($1,$2,$3) ON CONFLICT(user_id,lesson_id) DO UPDATE SET state=excluded.state,updated_at=now()',[user.id,operation.lessonId,JSON.stringify(state)]);
   }
   return {acknowledged:operations.map(o=>o.id),progress:(await tx.query('SELECT lesson_id,state FROM progress WHERE user_id=$1',[user.id])).rows};
  });
 });
 app.post('/api/attempts',async req=>{
  const user=requireUser(req);const body=z.object({id:uuid,contentVersion:z.string().regex(/^[a-f0-9]{24}$/),questionId:z.string(),answer:z.union([z.string().max(2000),z.number()]),seed:z.number().int().min(0).max(2147483647)}).parse(req.body);
  const question=(await questions(body.contentVersion)).get(body.questionId);if(!question)fail(404,'Không tìm thấy câu hỏi.');
  const result=await db.query('INSERT INTO attempts(id,user_id,content_version,question_id,answers,score,seed) VALUES($1,$2,$3,$4,$5,$6,$7) ON CONFLICT(user_id,id) DO NOTHING RETURNING *',[body.id,user.id,body.contentVersion,body.questionId,JSON.stringify(body.answer),grade(question,body.answer),body.seed]);
  const saved=result.rows[0]||(await db.query('SELECT * FROM attempts WHERE user_id=$1 AND id=$2',[user.id,body.id])).rows[0];
  if(saved.question_id!==body.questionId||JSON.stringify(saved.answers)!==JSON.stringify(body.answer)||saved.seed!==body.seed)fail(409,'Attempt ID đã dùng.');return saved;
 });
 app.get('/api/attempts',async req=>(await db.query('SELECT * FROM attempts WHERE user_id=$1 ORDER BY created_at DESC LIMIT 100',[requireUser(req).id])).rows);
 app.post('/api/srs',async req=>{
  const user=requireUser(req);const body=z.object({id:uuid,itemId:z.string().min(1).max(100),grade:z.number().int().min(0).max(5)}).parse(req.body);
  return db.transaction(async tx=>{
   await tx.query('SELECT id FROM users WHERE id=$1 FOR UPDATE',[user.id]);
   const saved=(await tx.query('SELECT item_id,grade FROM reviews WHERE user_id=$1 AND id=$2',[user.id,body.id])).rows[0];
   if(saved){if(saved.item_id!==body.itemId||saved.grade!==body.grade)fail(409,'Review ID đã dùng.');}
   else{
    const timezone=user.profile?.timezone||'Asia/Ho_Chi_Minh';
    const count=(await tx.query("SELECT count(*) AS n FROM reviews WHERE user_id=$1 AND (reviewed_at AT TIME ZONE $2)::date=(now() AT TIME ZONE $2)::date",[user.id,timezone])).rows[0].n;
    if(Number(count)>=200)fail(429,'Đã đạt giới hạn 200 lượt ôn hôm nay.');
    await tx.query('INSERT INTO reviews(user_id,id,item_id,grade) VALUES($1,$2,$3,$4)',[user.id,body.id,body.itemId,body.grade]);
   }
   return schedule((await tx.query('SELECT * FROM reviews WHERE user_id=$1 AND item_id=$2 ORDER BY reviewed_at,id',[user.id,body.itemId])).rows);
  });
 });
 app.get('/api/srs',async req=>{
  const rows=(await db.query('SELECT * FROM reviews WHERE user_id=$1 ORDER BY reviewed_at,id',[requireUser(req).id])).rows;
  const items=Object.groupBy(rows,r=>r.item_id);return Object.fromEntries(Object.entries(items).map(([key,value])=>[key,schedule(value)]));
 });
 app.post('/api/games',async req=>{
  const user=requireUser(req);const b=z.object({id:uuid,game:z.enum(['mem','bal','tone','tf','build','cloze']),score:z.number().int().min(0).max(100)}).parse(req.body);
  await db.query('INSERT INTO games(user_id,id,game,score) VALUES($1,$2,$3,$4) ON CONFLICT(user_id,id) DO NOTHING',[user.id,b.id,b.game,b.score]);
  const saved=(await db.query('SELECT game,score FROM games WHERE user_id=$1 AND id=$2',[user.id,b.id])).rows[0];if(saved.game!==b.game||saved.score!==b.score)fail(409,'Game ID đã dùng.');return {ok:true};
 });
 app.get('/api/games',async req=>(await db.query('SELECT game,max(score) AS best,count(*) AS attempts FROM games WHERE user_id=$1 GROUP BY game',[requireUser(req).id])).rows);
 app.post('/api/exams',async req=>{
  const user=requireUser(req);const b=z.object({id:uuid,lessonId:z.string(),seed:z.number().int().min(0).max(2147483647)}).parse(req.body);
  const ids=shuffled(catalog.questions.filter(q=>q.lessonId===b.lessonId),b.seed).slice(0,20).map(q=>q.id);if(!ids.length)fail(400,'Bài chưa có câu hỏi hỗ trợ.');
  const row=await db.query("INSERT INTO exams(user_id,id,content_version,question_ids,expires_at) VALUES($1,$2,$3,$4,now()+interval '30 minutes') ON CONFLICT(user_id,id) DO NOTHING RETURNING *",[user.id,b.id,catalog.version,JSON.stringify(ids)]);
  return row.rows[0]||(await db.query('SELECT * FROM exams WHERE user_id=$1 AND id=$2',[user.id,b.id])).rows[0];
 });
 app.get('/api/exams/:id',async req=>{const row=(await db.query('SELECT * FROM exams WHERE user_id=$1 AND id=$2',[requireUser(req).id,req.params.id])).rows[0];if(!row)fail(404,'Không tìm thấy đề.');return row;});
 app.post('/api/exams/:id',async req=>{
  const user=requireUser(req);const b=z.object({answers:z.record(z.string(),z.union([z.string().max(2000),z.number()])),submit:z.boolean()}).parse(req.body);
  return db.transaction(async tx=>{
   const exam=(await tx.query('SELECT * FROM exams WHERE user_id=$1 AND id=$2 FOR UPDATE',[user.id,req.params.id])).rows[0];if(!exam)fail(404,'Không tìm thấy đề.');if(exam.submitted_at)return exam;
   const expired=new Date(exam.expires_at)<=new Date();
   const answers=expired?exam.answers:b.answers;
   if(Object.keys(answers).some(id=>!exam.question_ids.includes(id)))fail(400,'Câu hỏi ngoài đề.');
   const examQuestions=await questions(exam.content_version);
   const score=Math.round(exam.question_ids.reduce((sum,id)=>sum+grade(examQuestions.get(id),answers[id]??''),0)/exam.question_ids.length);
   return (await tx.query('UPDATE exams SET answers=$1,score=$2,submitted_at=CASE WHEN $3 THEN now() ELSE NULL END WHERE user_id=$4 AND id=$5 RETURNING *',[JSON.stringify(answers),score,b.submit||expired,user.id,exam.id])).rows[0];
  });
 });
}
