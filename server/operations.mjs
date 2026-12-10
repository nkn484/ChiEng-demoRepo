import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { requireUser,requireRole,fail,digest } from './security.mjs';
export function operationsRoutes(app,db,config){
 app.post('/api/ai/feedback',{config:{rateLimit:{max:10,timeWindow:'1 minute'}}},async req=>{
  const user=requireUser(req);const body=z.object({text:z.string().min(1).max(4000),task:z.enum(['feedback','translation','composition','handwriting']).default('feedback'),image:z.object({type:z.enum(['image/png','image/jpeg']),base64:z.string().max(180000).regex(/^[A-Za-z0-9+/]+={0,2}$/)}).optional(),consent:z.literal(true)}).parse(req.body);
  if(!config.aiProvider||!config.aiQuota)fail(503,'AI chưa được bật. Bạn vẫn học và làm bài bình thường.');
  const allowed=await db.query('INSERT INTO ai_usage(user_id,day,calls) VALUES($1,current_date,1) ON CONFLICT(user_id,day) DO UPDATE SET calls=ai_usage.calls+1 WHERE ai_usage.calls<$2 RETURNING calls',[user.id,config.aiQuota]);
  if(!allowed.rows.length)fail(429,'Đã hết lượt AI hôm nay.');
  const result=await config.aiProvider(body.text,AbortSignal.timeout(15000),{task:body.task,image:body.image});
  return z.object({feedback:z.string().max(8000),score:z.number().min(0).max(100).nullable()}).parse(result);
 });
 app.post('/api/events',async req=>{
  const user=requireUser(req);const body=z.object({id:z.string().uuid(),name:z.enum(['lesson_start','activity_complete','lesson_complete']),properties:z.object({schemaVersion:z.literal(1),lessonId:z.string().regex(/^b[1-4]-\d+$/),contentVersion:z.string().max(64)})}).parse(req.body);
  await db.query('INSERT INTO events(id,user_id,name,properties) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING',[body.id,user.id,body.name,JSON.stringify(body.properties)]);return {ok:true};
 });
 app.get('/api/analytics',async req=>{
  requireRole(req,['admin']);return {funnel:(await db.query('SELECT name,count(*) AS events,count(DISTINCT user_id) AS users FROM events GROUP BY name')).rows,retention:(await db.query("WITH days AS (SELECT DISTINCT user_id,created_at::date AS day FROM events), cohorts AS (SELECT user_id,min(day) AS day FROM days GROUP BY user_id) SELECT c.day,count(*) AS users,count(d1.user_id) AS day1,count(d7.user_id) AS day7 FROM cohorts c LEFT JOIN days d1 ON d1.user_id=c.user_id AND d1.day=c.day+1 LEFT JOIN days d7 ON d7.user_id=c.user_id AND d7.day=c.day+7 GROUP BY c.day ORDER BY c.day DESC LIMIT 30")).rows,ai:(await db.query('SELECT day,sum(calls) AS calls FROM ai_usage GROUP BY day ORDER BY day DESC LIMIT 30')).rows};
 });
 app.get('/api/privacy/export',async req=>{
  const user=requireUser(req),out={profile:user};
  for(const table of ['progress','attempts','reviews','games','exams','events','ai_usage'])out[table]=(await db.query(`SELECT * FROM ${table} WHERE user_id=$1`,[user.id])).rows;
  return out;
 });
 app.delete('/api/privacy/account',async(req,reply)=>{
  const user=requireUser(req);z.object({confirm:z.literal('DELETE')}).parse(req.body);
  await db.transaction(async tx=>{await tx.query('INSERT INTO deletion_tombstones(user_hash) VALUES($1) ON CONFLICT DO NOTHING',[digest(user.id)]);await tx.query('DELETE FROM users WHERE id=$1',[user.id]);});reply.clearCookie('session',{path:'/'});return {ok:true};
 });
 app.post('/api/admin/retention',async req=>{
  requireRole(req,['admin']);
  await db.transaction(async tx=>{
   await tx.query('DELETE FROM sessions WHERE expires_at<now()');await tx.query('DELETE FROM reset_tokens WHERE expires_at<now()');
   await tx.query("DELETE FROM events WHERE created_at<now()-interval '90 days'");
   await tx.query("DELETE FROM attempts WHERE created_at<now()-interval '12 months'");
   await tx.query("DELETE FROM audit WHERE created_at<now()-interval '12 months'");
   await tx.query('INSERT INTO audit(id,actor,action,target) VALUES($1,$2,$3,$4)',[randomUUID(),req.user.id,'retention','expired-data']);
  });return {ok:true};
 });
}
