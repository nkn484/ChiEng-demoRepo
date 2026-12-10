import {currentSession} from './api.js';
import {enqueueRequest,sync} from './sync.js';
let contentVersion;
export function mountExerciseSync(report){
 document.addEventListener('click',async event=>{
  const check=event.target.closest('[data-act="check"]');if(!check||!currentSession().user)return;
  const block=check.closest('[data-bi]');if(!block)return;
  const route=location.hash.match(/^#\/(b[1-4])\/(\d+)/);if(!route)return;
  try{
   // Capture inputs before legacy grading replaces choice classes.
   const rows=[...block.querySelectorAll('.q')];
   const answers=rows.map(row=>{const selected=row.querySelector('.opt.sel');if(selected)return Number(selected.dataset.j);const input=row.querySelector('input');if(input)return input.value;const order=row.querySelector('.ans');if(order)return [...order.querySelectorAll('.wchip')].map(n=>n.textContent).join('');return '';});
   const lessonId=route[1]+'-'+(route[1]==='b1'?Number(route[2]):Number(route[2])+1);
   const source=window.__HD?.[route[1]]?.[Number(route[2])]?.blocks[Number(block.dataset.bi)];
   contentVersion=localStorage.getItem('chieng.content-version');if(!contentVersion||!source)return;
   for(let i=0;i<answers.length;i++)if(source.items?.[i]?.ans!==undefined)await enqueueRequest('/attempts',{id:crypto.randomUUID(),contentVersion,questionId:`${lessonId}-block-${block.dataset.bi}-q-${i}`,answer:answers[i],seed:0});
   await sync();
  }catch(error){report(error.message);}
 },true);
}
