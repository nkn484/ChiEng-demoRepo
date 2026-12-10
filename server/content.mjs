import { readFile } from 'node:fs/promises';
import { z } from 'zod';
export const documentSchema=z.object({title:z.string().min(1).max(200),book:z.enum(['b1','b2','b3','b4']),blocks:z.array(z.object({id:z.string().min(1).max(100),type:z.enum(['reading','grammar','vocab','dialog']),text:z.string().max(20000)})).min(1).max(200)}).superRefine((d,ctx)=>{if(new Set(d.blocks.map(b=>b.id)).size!==d.blocks.length)ctx.addIssue({code:'custom',message:'Duplicate block IDs'});});
export async function loadCatalog(){return JSON.parse(await readFile(new URL('../content/catalog.json',import.meta.url),'utf8'));}
export function contentRoutes(app,catalog){
 app.get('/api/content',async()=>({version:catalog.version,books:catalog.books.map(b=>({id:b.id,lessons:b.lessons.map(l=>({id:l.id,zh:l.zh,vi:l.vi,blocks:l.blocks.length}))}))}));
 app.get('/api/content/manifest',async(req,reply)=>{const lessonId=req.query.lesson;const lesson=catalog.books.flatMap(b=>b.lessons).find(l=>l.id===lessonId);if(lessonId&&!lesson)return reply.code(404).send({error:'Không tìm thấy bài.'});const book=lessonId?.split('-')[0];return {version:catalog.version,scope:lessonId||'all',assets:catalog.assets.filter(a=>!book||a.path.startsWith('/data/')||a.path.startsWith('/lib/')||a.path.startsWith('/audio/'+book+'/')||a.path.startsWith('/pics/'))};});
 app.get('/api/content/:id',async(req,reply)=>{const lesson=catalog.books.flatMap(b=>b.lessons).find(l=>l.id===req.params.id);return lesson?{version:catalog.version,lesson}:reply.code(404).send({error:'Không tìm thấy bài.'});});
}

export async function loadVersion(version){if(!/^[a-f0-9]{24}$/.test(version))throw new Error('Invalid content version');return JSON.parse(await readFile(new URL(`../content/versions/${version}.json`,import.meta.url),'utf8'));}
