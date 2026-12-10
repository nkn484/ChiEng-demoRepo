import {z} from 'zod';
import {randomUUID} from 'node:crypto';
import {requireRole,fail} from './security.mjs';
export function uploadRoutes(app,db,config){
 app.post('/api/cms/uploads',async req=>{
  const user=requireRole(req,['editor','reviewer','admin']);const b=z.object({type:z.enum(['image/jpeg','image/png','audio/mpeg']),size:z.number().int().min(1).max(20*1024*1024)}).parse(req.body);
  if(!config.storage)fail(503,'Object storage chưa được cấu hình.');
  const id=randomUUID(),key=`quarantine/${id}`;
  await db.query('INSERT INTO uploads(id,user_id,object_key,media_type,bytes) VALUES($1,$2,$3,$4,$5)',[id,user.id,key,b.type,b.size]);
  return {id,key,url:await config.storage.sign(key,b.type),expiresIn:300};
 });
 app.post('/api/cms/uploads/:id/complete',async req=>{
  const user=requireRole(req,['editor','reviewer','admin']);if(!config.storage)fail(503,'Object storage chưa được cấu hình.');
  const row=(await db.query('SELECT * FROM uploads WHERE id=$1 AND user_id=$2',[req.params.id,user.id])).rows[0];if(!row)fail(404,'Không tìm thấy upload.');
  const object=await config.storage.head(row.object_key);
  if(Number(object.ContentLength)!==Number(row.bytes)||object.ContentType!==row.media_type){await config.storage.remove(row.object_key);fail(400,'Tệp không khớp metadata đã khai báo.');}
  // Never publish unscanned media; a scanner must promote it out of quarantine.
  await db.query("UPDATE uploads SET status='pending_scan' WHERE id=$1",[row.id]);return {status:'pending_scan'};
 });
}
