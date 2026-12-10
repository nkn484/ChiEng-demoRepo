import {enqueueRequest,sync} from './sync.js';
import {currentSession} from './api.js';
export function mountTelemetry(){
 const record=async(name,lessonId)=>{if(!currentSession().user)return;try{
  const version=localStorage.getItem('chieng.content-version');if(!version)return;
  await enqueueRequest('/events',{id:crypto.randomUUID(),name,properties:{schemaVersion:1,lessonId,contentVersion:version}});await sync();
 }catch{/* Learning is not blocked by telemetry delivery. */}};
 let last='';
 const observer=new MutationObserver(()=>{const route=location.hash.match(/^#\/(b[1-4])\/(\d+)/);if(!route)return;const lessonId=route[1]+'-'+(Number(route[2])+(route[1]==='b1'?0:1));if(lessonId!==last&&document.querySelector('.lhead')){last=lessonId;record('lesson_start',lessonId);}});
 observer.observe(document.querySelector('#app'),{childList:true});
 window.addEventListener('chieng:progress',e=>record('activity_complete',e.detail.lessonId));
}
