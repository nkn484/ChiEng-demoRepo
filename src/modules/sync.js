import { api,currentSession,refreshSession } from './api.js';
let dbPromise,running=null;
function database(){return dbPromise??=new Promise((resolve,reject)=>{const request=indexedDB.open('chieng-sync',1);request.onupgradeneeded=()=>request.result.createObjectStore('queue',{keyPath:'id'});request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});}
async function transaction(mode,fn){const db=await database();return new Promise((resolve,reject)=>{const tx=db.transaction('queue',mode);let result;fn(tx.objectStore('queue'),v=>{result=v;});tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}
export async function enqueue(operation){const user=currentSession().user;if(!user)return;await transaction('readwrite',store=>store.put({...operation,userId:user.id}));}
export async function pending(){return transaction('readonly',(store,done)=>{store.getAll().onsuccess=e=>done(e.target.result);});}
export async function enqueueRequest(path,payload){await enqueue({id:payload.id,path,payload});}
export async function sync(){
 if(running){await running;return sync();}
 if(!navigator.onLine||!currentSession().user)return;
 running=(async()=>{try{
  const owner=currentSession().user.id;
  const pendingOps=(await pending()).filter(op=>op.userId===owner);
  if(!pendingOps.length)return;
  await refreshSession();if(currentSession().user?.id!==owner)return;
  for(const job of pendingOps.filter(op=>op.path)){const result=await api(job.path,{method:'POST',body:job.payload});await transaction('readwrite',store=>store.delete(job.id));if(job.path==='/srs')window.dispatchEvent(new CustomEvent('chieng:srs-state',{detail:{itemId:job.payload.itemId,state:result}}));}
  const queue=pendingOps.filter(op=>!op.path);
  for(let i=0;i<queue.length;i+=20){const result=await api('/progress/sync',{method:'POST',body:{operations:queue.slice(i,i+20).map(({userId:_userId,...op})=>op)}});await transaction('readwrite',store=>result.acknowledged.forEach(id=>store.delete(id)));window.dispatchEvent(new CustomEvent('chieng:remote-progress',{detail:result.progress}));}
 }finally{running=null;}})();
 return running;
}
export async function importLegacy(){
 const legacy=JSON.parse(localStorage.getItem('hanyu.progress')||'{}');
 for(const [lessonId,state] of Object.entries(legacy)){
  if(!/^b[1-4]-\d+$/.test(lessonId))continue;
  await enqueue({id:crypto.randomUUID(),lessonId,blocks:Object.keys(state.done||{}).filter(key=>/^\d+$/.test(key)).map(key=>`${lessonId}-block-${key}`),score:Math.max(0,Math.min(100,state.test||0))});
 }
 await sync();
}
export function startSync(onError){
 let delay=1000;
 async function tick(){try{await sync();delay=1000;}catch(error){delay=Math.min(delay*2,60000);onError(error);}setTimeout(tick,delay);}
 window.addEventListener('online',()=>sync().catch(onError));tick();
}
