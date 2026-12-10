import { randomUUID,createHash } from 'node:crypto';
import { z } from 'zod';
import { requireRole,fail } from './security.mjs';
import { documentSchema } from './content.mjs';
export function cmsRoutes(app,db){
 const audit=(tx,actor,action,target)=>tx.query('INSERT INTO audit(id,actor,action,target) VALUES($1,$2,$3,$4)',[randomUUID(),actor,action,target]);
 app.get('/api/cms/drafts',async req=>{requireRole(req,['editor','reviewer','admin']);return (await db.query('SELECT * FROM drafts ORDER BY updated_at DESC')).rows;});
 app.post('/api/cms/drafts',async req=>{const user=requireRole(req,['editor','reviewer','admin']);const document=documentSchema.parse(req.body);const id=randomUUID();await db.query('INSERT INTO drafts(id,document,created_by) VALUES($1,$2,$3)',[id,JSON.stringify(document),user.id]);return {id,revision:1};});
 app.put('/api/cms/drafts/:id',async req=>{
  requireRole(req,['editor','reviewer','admin']);const b=z.object({revision:z.number().int(),document:documentSchema}).parse(req.body);
  const r=await db.query("UPDATE drafts SET document=$1,revision=revision+1,status='draft',updated_at=now() WHERE id=$2 AND revision=$3 AND status<>'published' RETURNING *",[JSON.stringify(b.document),req.params.id,b.revision]);if(!r.rows.length)fail(409,'Bản nháp đã thay đổi hoặc đã xuất bản.');return r.rows[0];
 });
 app.post('/api/cms/drafts/:id/review',async req=>{requireRole(req,['editor','reviewer','admin']);const r=await db.query("UPDATE drafts SET status='review',revision=revision+1 WHERE id=$1 AND status='draft' RETURNING *",[req.params.id]);if(!r.rows.length)fail(409,'Trạng thái không hợp lệ.');return r.rows[0];});
 app.post('/api/cms/drafts/:id/publish',async req=>{
  const user=requireRole(req,['reviewer','admin']);return db.transaction(async tx=>{
   const draft=(await tx.query("SELECT * FROM drafts WHERE id=$1 AND status='review' FOR UPDATE",[req.params.id])).rows[0];if(!draft)fail(409,'Bản nháp chưa qua review.');
   const doc=documentSchema.parse(draft.document),version=createHash('sha256').update(JSON.stringify(doc)).digest('hex');
   await tx.query('INSERT INTO publications(version,document) VALUES($1,$2) ON CONFLICT DO NOTHING',[version,JSON.stringify(doc)]);
   await tx.query("INSERT INTO settings(key,value) VALUES('published',$1) ON CONFLICT(key) DO UPDATE SET value=excluded.value",[JSON.stringify(version)]);
   await tx.query("UPDATE drafts SET status='published',revision=revision+1 WHERE id=$1",[draft.id]);await audit(tx,user.id,'publish',version);return {version};
  });
 });
 app.post('/api/cms/rollback',async req=>{
  const user=requireRole(req,['reviewer','admin']);const {version}=z.object({version:z.string().regex(/^[a-f0-9]{64}$/)}).parse(req.body);
  return db.transaction(async tx=>{if(!(await tx.query('SELECT version FROM publications WHERE version=$1',[version])).rows.length)fail(404,'Không tìm thấy phiên bản.');await tx.query("INSERT INTO settings(key,value) VALUES('published',$1) ON CONFLICT(key) DO UPDATE SET value=excluded.value",[JSON.stringify(version)]);await audit(tx,user.id,'rollback',version);return {version};});
 });
 app.delete('/api/cms/drafts/:id',async req=>{const user=requireRole(req,['editor','reviewer','admin']);return db.transaction(async tx=>{const row=await tx.query("DELETE FROM drafts WHERE id=$1 AND status='draft' RETURNING id",[req.params.id]);if(!row.rows.length)fail(409,'Chỉ xóa bản nháp chưa review.');await audit(tx,user.id,'delete-draft',req.params.id);return {ok:true};});});
 app.get('/api/cms/versions',async req=>{requireRole(req,['editor','reviewer','admin']);return (await db.query('SELECT * FROM publications ORDER BY created_at DESC LIMIT 100')).rows;});
 app.get('/api/cms/audit',async req=>{requireRole(req,['reviewer','admin']);return (await db.query('SELECT * FROM audit ORDER BY created_at DESC LIMIT 100')).rows;});
 app.get('/api/published',async()=>{const row=(await db.query("SELECT p.* FROM publications p JOIN settings s ON s.key='published' AND s.value=to_jsonb(p.version)")).rows[0];return row||null;});
}
