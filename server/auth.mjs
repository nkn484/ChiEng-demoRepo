import { z } from 'zod';
import { randomUUID } from 'node:crypto';
import { cookie,digest,fail,passwordHash,requireUser,token,verifyPassword } from './security.mjs';
const credentials=z.object({email:z.string().email().max(254).transform(s=>s.toLowerCase()),password:z.string().min(12).max(128)});
export async function authRoutes(app,db,config){
 const dummy=await passwordHash(token());
 async function session(reply,user){
  const raw=token(),csrf=token();
  await db.query("INSERT INTO sessions(id,user_id,csrf,expires_at) VALUES($1,$2,$3,now()+interval '7 days')",[digest(raw),user.id,csrf]);
  cookie(reply,raw,config.production);return {user:{id:user.id,email:user.email,role:user.role,profile:user.profile},csrf};
 }
 app.post('/api/auth/register',{config:{rateLimit:{max:10,timeWindow:'1 hour'}}},async(req,reply)=>{
  const body=credentials.parse(req.body);const id=randomUUID();
  const hash=await passwordHash(body.password);
  const result=await db.query('INSERT INTO users(id,email,password) VALUES($1,$2,$3) ON CONFLICT(email) DO NOTHING RETURNING *',[id,body.email,hash]);
  if(!result.rows.length)fail(409,'Không thể đăng ký email này.');
  return session(reply,result.rows[0]);
 });
 app.post('/api/auth/login',{config:{rateLimit:{max:10,timeWindow:'1 minute'}}},async(req,reply)=>{
  const body=credentials.parse(req.body);
  const user=(await db.query('SELECT * FROM users WHERE email=$1',[body.email])).rows[0];
  const valid=await verifyPassword(body.password,user?.password||dummy);
  if(!user||!valid)fail(401,'Email hoặc mật khẩu không đúng.');
  if(req.cookies.session)await db.query('DELETE FROM sessions WHERE id=$1',[digest(req.cookies.session)]);
  return session(reply,user);
 });
 app.get('/api/auth/me',async req=>({user:req.user||null,csrf:req.csrf||null}));
 app.post('/api/auth/logout',async(req,reply)=>{await db.query('DELETE FROM sessions WHERE id=$1',[digest(req.cookies.session||'')]);reply.clearCookie('session',{path:'/'});return {ok:true};});
 app.post('/api/auth/refresh',async(req,reply)=>{const user=requireUser(req);await db.query('DELETE FROM sessions WHERE id=$1',[digest(req.cookies.session)]);return session(reply,user);});
 app.patch('/api/profile',async req=>{
  const user=requireUser(req);
  const profile=z.object({name:z.string().max(100),timezone:z.string().max(80).refine(s=>{try{new Intl.DateTimeFormat('en',{timeZone:s});return true;}catch{return false;}})}).parse(req.body);
  await db.query('UPDATE users SET profile=$1 WHERE id=$2',[JSON.stringify(profile),user.id]);return profile;
 });
 app.post('/api/auth/forgot',{config:{rateLimit:{max:5,timeWindow:'1 hour'}}},async req=>{
  const {email}=z.object({email:z.string().email()}).parse(req.body);
  // SMTP adapter is mandatory outside local development; tokens never enter HTTP responses or logs.
  if(!config.sendReset)fail(503,'Dịch vụ gửi email chưa được cấu hình.');
  const user=(await db.query('SELECT id FROM users WHERE email=$1',[email.toLowerCase()])).rows[0];
  if(user){const raw=token();await db.query("INSERT INTO reset_tokens VALUES($1,$2,now()+interval '15 minutes')",[digest(raw),user.id]);await config.sendReset(email,raw);}
  return {ok:true};
 });
 app.post('/api/auth/reset',async req=>{
  const body=z.object({token:z.string().length(64),password:z.string().min(12).max(128)}).parse(req.body);
  const hash=await passwordHash(body.password);
  await db.transaction(async tx=>{
   const result=await tx.query('DELETE FROM reset_tokens WHERE id=$1 AND expires_at>now() RETURNING user_id',[digest(body.token)]);
   if(!result.rows.length)fail(400,'Liên kết không hợp lệ hoặc hết hạn.');
   const id=result.rows[0].user_id;await tx.query('UPDATE users SET password=$1 WHERE id=$2',[hash,id]);await tx.query('DELETE FROM sessions WHERE user_id=$1',[id]);await tx.query('DELETE FROM reset_tokens WHERE user_id=$1',[id]);
  });return {ok:true};
 });
}
