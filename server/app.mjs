import Redis from 'ioredis';
import Fastify, {LogController} from 'fastify';
import cookie from '@fastify/cookie';
import rateLimit from '@fastify/rate-limit';
import serveStatic from '@fastify/static';
import { fileURLToPath } from 'node:url';
import { database } from './db.mjs';
import { authRoutes } from './auth.mjs';
import { contentRoutes,loadCatalog } from './content.mjs';
import { learningRoutes } from './learning.mjs';
import { cmsRoutes } from './cms.mjs';
import { uploadRoutes } from './uploads.mjs';
import { operationsRoutes } from './operations.mjs';
import { digest,fail } from './security.mjs';
export async function createApp(config={}){
 const db=config.db||await database({url:config.databaseUrl,directory:config.directory});
 const catalog=config.catalog||await loadCatalog();
 const app=Fastify({logger:config.logger||false,logController:new LogController({disableRequestLogging:true}),bodyLimit:256*1024,trustProxy:config.trustProxy||false});
 app.decorate('db',db);app.decorateRequest('user',null);app.decorateRequest('csrf',null);
 const redis=config.redisUrl?new Redis(config.redisUrl,{maxRetriesPerRequest:1}):undefined;
 if(redis)app.addHook('onClose',()=>redis.quit());
 await app.register(cookie);await app.register(rateLimit,{max:300,timeWindow:'1 minute',allowList:req=>!req.routeOptions.url?.startsWith('/api/'),...(redis?{redis}:{}),skipOnError:false});
 app.addHook('onRequest',async(req,reply)=>{
  reply.header('X-Content-Type-Options','nosniff').header('Referrer-Policy','same-origin').header('X-Frame-Options','DENY').header('Permissions-Policy','camera=(), microphone=(self)').header('X-Request-ID',req.id);
  // Legacy renderer still contains inline styles; all executable scripts are same-origin.
  reply.header('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'");
  if(config.production)reply.header('Strict-Transport-Security','max-age=31536000');
  if(req.url.startsWith('/api/'))reply.header('Cache-Control','no-store');
  if(req.cookies.session){const row=(await db.query('SELECT u.id,u.email,u.role,u.profile,s.csrf FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.id=$1 AND s.expires_at>now()',[digest(req.cookies.session)])).rows[0];if(row){req.csrf=row.csrf;const {csrf:_csrf,...user}=row;req.user=user;}}
  if(!['GET','HEAD','OPTIONS'].includes(req.method)&&req.url.startsWith('/api/')){
   if(req.headers.origin&&req.headers.origin!==config.origin)fail(403,'Origin không hợp lệ.');
   if(req.headers['sec-fetch-site']==='cross-site')fail(403,'Cross-site request bị từ chối.');
   if(req.user&&req.headers['x-csrf-token']!==req.csrf)fail(403,'CSRF token không hợp lệ.');
  }
 });
 app.addHook('onResponse',async(req,reply)=>{req.log.info({requestId:req.id,route:req.routeOptions.url,status:reply.statusCode,elapsedMs:reply.elapsedTime},'request completed');});
 app.setErrorHandler((error,req,reply)=>{
  if(error.name==='ZodError')return reply.code(400).send({error:'Dữ liệu không hợp lệ.',requestId:req.id});
  const status=error.statusCode||500;if(status>=500)req.log.error({code:error.code,requestId:req.id},'Request failed');
  reply.code(status).send({error:status>=500?'Dịch vụ tạm thời chưa sẵn sàng.':error.message,requestId:req.id});
 });
 app.get('/api/health',async()=>{await db.query('SELECT 1');return {ok:true,contentVersion:catalog.version};});
 await authRoutes(app,db,config);contentRoutes(app,catalog);learningRoutes(app,db,catalog);cmsRoutes(app,db);operationsRoutes(app,db,config);uploadRoutes(app,db,config);
 if(config.static!==false){
  const root=config.staticRoot||fileURLToPath(new URL('../',import.meta.url));
  for(const dir of ['audio','pics','lib','data','src',...(config.staticRoot?['assets']:[])])await app.register(serveStatic,{root:root+dir,prefix:`/${dir}/`,decorateReply:false,index:false,dotfiles:'deny',maxAge:dir==='src'?0:'1h'});
  // Never expose repository root, server source, local DB, secrets or tests as static files.
  await app.register(serveStatic,{root,serve:false});
  for(const file of ['index.html','legacy.html','HUONG-DAN-SU-DUNG.html','manifest.webmanifest','sw.js'])app.get('/'+(file==='index.html'?'':file),async(_req,reply)=>{if(file==='legacy.html')reply.header('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'");return reply.sendFile(file);});
 }
 app.addHook('onClose',()=>db.close());
 return app;
}
