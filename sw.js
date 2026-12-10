const SHELL='chieng-shell-v1';
const SHELL_PATHS=['/','/src/main.js','/src/legacy-runtime.js','/src/styles/app.css','/src/modules/platform.js','/src/modules/api.js','/src/modules/sync.js','/src/modules/exercises.js','/src/modules/review-tools.js','/src/modules/telemetry.js','/src/modules/games.js','/src/modules/audio.js','/src/modules/lesson.js','/src/modules/exercise-engine.js','/src/modules/practice.js','/src/modules/hsk.js','/src/modules/pinyin.js','/src/modules/speaking.js','/src/modules/pitch.js','/src/workers/pitch.js','/lib/hanzi-writer.min.js'];
self.addEventListener('install',event=>{event.waitUntil(caches.open(SHELL).then(cache=>cache.addAll(SHELL_PATHS)));});
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('message',event=>{
 if(event.data?.type==='REMOVE')event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('chieng-content-')&&k.endsWith('-'+(event.data.scope||'all'))).map(k=>caches.delete(k)))));
 if(event.data?.type==='DOWNLOAD')event.waitUntil((async()=>{
  const {version}=event.data,scope=event.data.scope||'all';
  const assets=event.data.assets||event.data.paths?.map(path=>({path}));
  if(!/^[a-f0-9]{24}$/.test(version)||!Array.isArray(assets)||!/^(all|b[1-4]-\d+)$/.test(scope))return;
  const name='chieng-content-'+version+'-'+scope,cache=await caches.open(name);let done=0;
  try{for(const asset of assets){const path=asset.path;
   if(!/^\/(audio|pics|data\/js|lib)\/[\w./-]+$/.test(path)||path.includes('..'))throw new Error('Đường dẫn không hợp lệ.');
   const response=await fetch(path);if(!response.ok)throw new Error('Không tải được '+path);
   if(asset.sha256){const bytes=await response.clone().arrayBuffer();const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(n=>n.toString(16).padStart(2,'0')).join('');if(hash!==asset.sha256)throw new Error('Nội dung đã thay đổi, hãy tải lại gói.');}
   await cache.put(path,response);done++;if(done<assets.length)event.ports[0]?.postMessage({done,total:assets.length});
  }
   await cache.put('/__complete',new Response('true'));event.ports[0]?.postMessage({done,total:assets.length});
  }catch(error){event.ports[0]?.postMessage({error:error.message,done,total:assets.length});}
 })());
});
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 if(event.request.method!=='GET'||url.origin!==self.location.origin||url.pathname.startsWith('/api/'))return;
 event.respondWith((async()=>{
  try{const response=await fetch(event.request);return response;}catch(error){
   let cached=await (await caches.open(SHELL)).match(url.pathname);
   if(!cached){for(const key of (await caches.keys()).reverse()){if(!key.startsWith('chieng-content-'))continue;const cache=await caches.open(key);if(!await cache.match('/__complete'))continue;cached=await cache.match(url.pathname);if(cached)break;}}
   if(!cached)throw error;
   const range=event.request.headers.get('range');
   if(range){const match=/^bytes=(\d+)-(\d*)$/.exec(range);if(!match)return new Response(null,{status:416});const data=await cached.arrayBuffer();const start=Number(match[1]),end=Math.min(match[2]?Number(match[2]):data.byteLength-1,data.byteLength-1);if(start>end)return new Response(null,{status:416});return new Response(data.slice(start,end+1),{status:206,headers:{'Content-Type':cached.headers.get('Content-Type')||'application/octet-stream','Content-Range':`bytes ${start}-${end}/${data.byteLength}`,'Accept-Ranges':'bytes','Content-Length':String(end-start+1)}});}
   return cached;
  }
 })());
});
