import {mountTelemetry} from './telemetry.js';
import {mountReviewTools} from './review-tools.js';
import {mountExerciseSync} from './exercises.js';
import { api,refreshSession,setSession,currentSession } from './api.js';
import { importLegacy,startSync,sync,enqueue,enqueueRequest } from './sync.js';
const element=(tag,text)=>{const node=document.createElement(tag);if(text)node.textContent=text;return node;};
function button(text,action){const node=element('button',text);node.className='btn';node.type='button';node.onclick=action;return node;}
function modal(title){const dialog=element('dialog');dialog.className='platform-dialog';const heading=element('h2',title);dialog.append(heading);dialog.setAttribute('aria-label',title);const body=element('div');dialog.append(body,button('Đóng',()=>dialog.close()));dialog.addEventListener('close',()=>dialog.remove());document.body.append(dialog);dialog.showModal();return body;}
function message(body,text){let box=body.querySelector('[role=status]');if(!box){box=element('p');box.setAttribute('role','status');body.append(box);}box.textContent=text;}
function input(form,label,type='text'){const wrap=element('label',label);const node=element('input');node.type=type;node.required=true;wrap.append(node);form.append(wrap);return node;}
async function account(){
 const body=modal('Tài khoản và dữ liệu');
 if(!currentSession().user){
  const form=element('form');const email=input(form,'Email','email'),password=input(form,'Mật khẩu (ít nhất 12 ký tự)','password');password.minLength=12;password.autocomplete='current-password';
  const login=button('Đăng nhập',()=>{});login.type='submit';
  const perform=async mode=>{if(!form.reportValidity())return;try{setSession(await api('/auth/'+mode,{method:'POST',body:{email:email.value,password:password.value}}));message(body,'Đã đăng nhập. Bạn có thể nhập tiến độ cũ khi mở lại mục Tài khoản.');await sync();location.reload();}catch(e){message(body,e.message);}};
  form.onsubmit=e=>{e.preventDefault();perform('login');};form.append(login,button('Tạo tài khoản',()=>perform('register')));body.append(form);
  body.append(button('Quên mật khẩu',async()=>{try{await api('/auth/forgot',{method:'POST',body:{email:email.value}});message(body,'Nếu email hợp lệ, liên kết khôi phục sẽ được gửi.');}catch(e){message(body,e.message);}}));
 }else{
  body.append(element('p',currentSession().user.email));
  const profile=element('form');const name=input(profile,'Tên hiển thị'),timezone=input(profile,'Múi giờ');name.value=currentSession().user.profile?.name||'';timezone.value=currentSession().user.profile?.timezone||Intl.DateTimeFormat().resolvedOptions().timeZone;profile.append(button('Lưu hồ sơ',async()=>{try{await api('/profile',{method:'PATCH',body:{name:name.value,timezone:timezone.value}});message(body,'Đã lưu hồ sơ.');}catch(e){message(body,e.message);}}));body.append(profile);
  body.append(button('Nhập tiến độ demo cũ',async()=>{try{await importLegacy();message(body,'Đã nhập và đồng bộ; dữ liệu gốc vẫn được giữ.');}catch(e){message(body,e.message);}}));
  body.append(button('Tải dữ liệu của tôi',async()=>{try{const data=await api('/privacy/export');const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const link=element('a');link.href=url;link.download='chieng-data.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){message(body,e.message);}}));
  body.append(button('Đăng xuất',async()=>{try{await api('/auth/logout',{method:'POST'});setSession({user:null,csrf:null});location.reload();}catch(e){message(body,e.message);}}));
  body.append(button('Xóa tài khoản',()=>{const confirm=modal('Xác nhận xóa tài khoản');confirm.append(element('p','Thao tác xóa dữ liệu trên máy chủ không thể hoàn tác. Dữ liệu demo trong trình duyệt được giữ nguyên.'),button('Xóa vĩnh viễn',async()=>{try{await api('/privacy/account',{method:'DELETE',body:{confirm:'DELETE'}});setSession({user:null,csrf:null});message(confirm,'Đã xóa tài khoản.');}catch(e){message(confirm,e.message);}}));}));
 }
}
async function offline(){
 const body=modal('Nội dung ngoại tuyến');
 if(!('serviceWorker' in navigator)){message(body,'Trình duyệt không hỗ trợ học offline.');return;}
 const registration=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(new Error('Học offline chưa sẵn sàng. Hãy tải lại trang rồi thử lại.')),15000))]);
 const storage=await navigator.storage.estimate();body.append(element('p',`Đang dùng khoảng ${Math.round((storage.usage||0)/1048576)} MB trong trình duyệt.`));
 body.append(element('p','Chọn bài hoặc toàn bộ gói học. Các bài cùng quyển chia sẻ audio và dữ liệu; giữ cửa sổ mở đến khi tải xong.'));
 const select=element('select');select.setAttribute('aria-label','Bài tải ngoại tuyến');const all=element('option','Toàn bộ gói (khoảng 191 MB)');all.value='';select.append(all);for(const book of (await api('/content')).books)for(const lesson of book.lessons){const option=element('option',book.id+' · '+lesson.zh);option.value=lesson.id;select.append(option);}body.append(select);
 body.append(button('Tải gói học offline',async()=>{try{
  const manifest=await api('/content/manifest'+(select.value?'?lesson='+select.value:''));const channel=new MessageChannel();channel.port1.onmessage=e=>message(body,e.data.error||`Đã tải ${e.data.done}/${e.data.total} tệp.`);
  registration.active.postMessage({type:'DOWNLOAD',version:manifest.version,scope:manifest.scope,assets:manifest.assets},[channel.port2]);
 }catch(e){message(body,e.message);}}));
 body.append(button('Xóa gói offline',async()=>{registration.active.postMessage({type:'REMOVE',scope:select.value||'all'});message(body,'Đã yêu cầu xóa gói offline; tiến độ được giữ.');}));
}
async function cms(){
 const body=modal('Quản lý nội dung');
 try{
  const drafts=await api('/cms/drafts');const form=element('form');const title=input(form,'Tiêu đề');const text=element('textarea');text.setAttribute('aria-label','Nội dung bài đọc');text.required=true;form.append(text);
  form.append(button('Tạo bản nháp',async()=>{if(!form.reportValidity())return;try{await api('/cms/drafts',{method:'POST',body:{title:title.value,book:'b1',blocks:[{id:crypto.randomUUID(),type:'reading',text:text.value}]}});message(body,'Đã tạo. Mở lại CMS để xem.');}catch(e){message(body,e.message);}}));body.append(form);
  for(const draft of drafts){const row=element('section');row.append(element('h3',draft.document.title),element('p',`Trạng thái: ${draft.status} · revision ${draft.revision}`),element('p',draft.document.blocks.map(b=>b.text).join('\n')));
   for(const [name,path] of [['Gửi review','review'],['Xuất bản','publish']])row.append(button(name,async()=>{try{await api(`/cms/drafts/${draft.id}/${path}`,{method:'POST'});message(body,'Đã cập nhật trạng thái.');}catch(e){message(body,e.message);}}));row.append(button('Sửa bản nháp',()=>{const editor=modal('Sửa bản nháp');const form=element('form');const title=input(form,'Tiêu đề');title.value=draft.document.title;const text=element('textarea');text.setAttribute('aria-label','Nội dung');text.value=draft.document.blocks.map(b=>b.text).join('\n');form.append(text,button('Lưu phiên bản',async()=>{try{await api('/cms/drafts/'+draft.id,{method:'PUT',body:{revision:draft.revision,document:{...draft.document,title:title.value,blocks:[{id:draft.document.blocks[0].id,type:'reading',text:text.value}]}}});message(editor,'Đã lưu.');}catch(e){message(editor,e.message);}}));editor.append(form);}),button('Xóa bản nháp',async()=>{try{await api('/cms/drafts/'+draft.id,{method:'DELETE'});row.remove();}catch(e){message(body,e.message);}}));body.append(row);}
  const versions=await api('/cms/versions');for(const version of versions){const section=element('section');section.append(element('h3',version.document.title),element('p',new Date(version.created_at).toLocaleString('vi-VN')),button('Khôi phục phiên bản này',async()=>{try{await api('/cms/rollback',{method:'POST',body:{version:version.version}});message(body,'Đã khôi phục.');}catch(e){message(body,e.message);}}));body.append(section);}
 }catch(e){message(body,e.message);}
}
export async function mountPlatform(){
 const resetToken=new URLSearchParams(location.search).get('reset');
 if(resetToken){const body=modal('Đặt lại mật khẩu');const form=element('form');const password=input(form,'Mật khẩu mới','password');password.minLength=12;form.append(button('Lưu mật khẩu',async()=>{try{if(!form.reportValidity())return;await api('/auth/reset',{method:'POST',body:{token:resetToken,password:password.value}});history.replaceState(null,'',location.pathname);message(body,'Đã đổi mật khẩu. Hãy đăng nhập lại.');}catch(e){message(body,e.message);}}));body.append(form);}
 const bar=element('nav');bar.className='platform-bar';bar.setAttribute('aria-label','Tài khoản và đồng bộ');
 bar.append(button('Tài khoản',account),button('Ngoại tuyến',()=>offline().catch(e=>alert(e.message)))),bar.append(button('CMS',cms));
 const fallback=element('a','Bản demo gốc');fallback.href='/legacy.html'+location.hash;bar.append(fallback);document.querySelector('main')?.before(bar);
 mountReviewTools({bar,modal,button,element,message});mountTelemetry();
 try{localStorage.setItem('chieng.content-version',(await api('/content')).version);}catch{/* Keep known content version offline. */}
 try{const publication=await api('/published');if(publication)bar.append(button(publication.document.title,()=>{const body=modal(publication.document.title);for(const block of publication.document.blocks)body.append(element('p',block.text));}));}catch{/* Published extensions are optional when offline. */}
 const status=element('span');mountExerciseSync(text=>{status.textContent=text;});status.setAttribute('role','status');bar.append(status);
 try{await refreshSession();if(currentSession().user){window.dispatchEvent(new CustomEvent('chieng:remote-progress',{detail:await api('/progress')}));for(const [itemId,state]of Object.entries(await api('/srs')))window.dispatchEvent(new CustomEvent('chieng:srs-state',{detail:{itemId,state}}));}}catch{status.textContent='Đang dùng chế độ học cục bộ.';}
 window.addEventListener('chieng:record',async event=>{try{await enqueueRequest(event.detail.path,event.detail.payload);await sync();}catch(e){status.textContent=e.message;}});
 startSync(error=>{status.textContent=error.status===401?'Đăng nhập để đồng bộ.':'Tiến độ chờ đồng bộ khi có mạng.';});
 // The legacy renderer emits a typed event; persistence crosses the boundary explicitly.
 window.addEventListener('chieng:progress',async event=>{try{await enqueue(event.detail);await sync();status.textContent=currentSession().user?'Đã đồng bộ.':'Đã lưu trên thiết bị.';}catch(e){status.textContent=e.message;}});
 if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{status.textContent='Chưa bật được học offline.';});
}
