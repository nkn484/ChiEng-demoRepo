import {api,currentSession} from './api.js';
export function mountReviewTools({bar,modal,button,element,message}){
 bar.append(button('Bài kiểm tra đồng bộ',async()=>{
  const body=modal('Kiểm tra 30 phút');
  try{
   if(!currentSession().user)throw new Error('Đăng nhập để lưu và tiếp tục bài kiểm tra.');
   const catalog=await api('/content');const select=element('select');select.setAttribute('aria-label','Chọn bài');
   for(const book of catalog.books)for(const lesson of book.lessons){const option=element('option',`${book.id} · ${lesson.zh}`);option.value=lesson.id;select.append(option);}body.append(select);
   const key='chieng.exam.'+currentSession().user.id;
   async function run(existing){
    const exam=existing||await api('/exams',{method:'POST',body:{id:crypto.randomUUID(),lessonId:select.value,seed:crypto.getRandomValues(new Uint32Array(1))[0]%2147483647}});localStorage.setItem(key,exam.id);
    const lessonId=exam.question_ids[0].split('-block-')[0],content=await api('/content/'+lessonId);
    const questions=new Map(content.lesson.blocks.flatMap(b=>b.items||[]).map(q=>[q.id,q]));
    body.replaceChildren();const timer=element('p');timer.setAttribute('role','status');body.append(timer);const answers={...exam.answers};
    const form=element('form');
    for(const id of exam.question_ids){const q=questions.get(id);const row=element('label',q.q||q.vi||q.pre||'Chọn đáp án');const input=q.opts?element('select'):element('input');input.setAttribute('aria-label',q.q||id);
     if(q.opts){const blank=element('option','Chọn đáp án');blank.value='';input.append(blank);q.opts.forEach((text,i)=>{const o=element('option',text);o.value=String(i);input.append(o);});}
     input.value=String(answers[id]??'');input.disabled=!!exam.submitted_at;
     input.onchange=async()=>{answers[id]=q.opts?Number(input.value):input.value;try{await api('/exams/'+exam.id,{method:'POST',body:{answers,submit:false}});}catch(e){message(body,'Chưa lưu được: '+e.message);}};
     row.append(input);form.append(row);
    }body.append(form);
    let finished=!!exam.submitted_at,busy=false;
    const submit=async()=>{if(finished||busy)return;busy=true;try{const result=await api('/exams/'+exam.id,{method:'POST',body:{answers,submit:true}});finished=true;form.querySelectorAll('input,select').forEach(n=>n.disabled=true);message(body,`Điểm: ${result.score}%. Bạn có thể mở lại để xem câu trả lời đã lưu.`);}catch(e){message(body,e.message);}finally{busy=false;}};
    body.append(button('Nộp bài',submit));if(finished)message(body,`Điểm: ${exam.score}%.`);
    const tick=setInterval(()=>{if(!body.isConnected){clearInterval(tick);return;}const seconds=Math.max(0,Math.ceil((new Date(exam.expires_at)-Date.now())/1000));timer.textContent=finished?'Đã nộp bài':`Còn ${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;if(!seconds&&!finished)submit();},1000);
   }
   body.append(button('Bắt đầu',()=>run().catch(e=>message(body,e.message))));
   if(localStorage.getItem(key))body.append(button('Tiếp tục bài gần nhất',async()=>{try{await run(await api('/exams/'+localStorage.getItem(key)));}catch(e){message(body,e.message);}}));
  }catch(e){message(body,e.message);}
 }));
 bar.append(button('Góp ý bài viết',()=>{
  const body=modal('Góp ý bài viết bằng AI');const kind=element('select');kind.setAttribute('aria-label','Loại góp ý');for(const [value,label]of [['feedback','Góp ý câu trả lời'],['translation','Kiểm tra bản dịch'],['composition','Góp ý đoạn văn'],['handwriting','Góp ý chữ viết tay']]){const o=element('option',label);o.value=value;kind.append(o);}const file=element('input');file.type='file';file.accept='image/png,image/jpeg';file.setAttribute('aria-label','Ảnh chữ viết tay (tối đa 130 KB)');body.append(kind,file);const text=element('textarea');text.maxLength=4000;text.setAttribute('aria-label','Bài viết tiếng Trung');const label=element('label','Tôi đồng ý gửi bài viết cho dịch vụ AI để nhận góp ý.');const consent=element('input');consent.type='checkbox';label.prepend(consent);body.append(text,label,button('Gửi bài',async()=>{try{if(!consent.checked)throw new Error('Cần đồng ý trước khi gửi.');let image;if(file.files[0]){const f=file.files[0];if(f.size>130000||!['image/jpeg','image/png'].includes(f.type))throw new Error('Chọn ảnh JPG/PNG tối đa 130 KB.');const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(f);});image={type:f.type,base64:data.split(',')[1]};}const result=await api('/ai/feedback',{method:'POST',body:{text:text.value,task:kind.value,image,consent:true}});message(body,result.feedback+(result.score==null?'':` · Điểm: ${result.score}`));}catch(e){message(body,e.message);}}));
 }));
 bar.append(button('Thống kê',async()=>{const body=modal('Thống kê học tập');try{const attempts=await api('/attempts');body.append(element('p',`Đã lưu ${attempts.length} bài làm gần nhất.`));for(const a of attempts.slice(0,20))body.append(element('p',`${a.question_id}: ${a.score}%`));if(currentSession().user?.role==='admin'){const stats=await api('/analytics');for(const row of stats.funnel)body.append(element('p',`${row.name}: ${row.users} người, ${row.events} lượt`));}}catch(e){message(body,e.message);}}));
 bar.append(button('Quyền riêng tư',()=>{const body=modal('Dữ liệu của bạn');const consentLabel=element('label','Cho phép nhận dạng giọng nói bằng dịch vụ trình duyệt trong phiên này.');const speech=element('input');speech.type='checkbox';speech.checked=sessionStorage.getItem('chieng.speech-consent')==='yes';speech.onchange=()=>sessionStorage.setItem('chieng.speech-consent',speech.checked?'yes':'no');consentLabel.prepend(speech);body.append(consentLabel);body.append(element('p','Tiến độ khách lưu trên thiết bị. Khi đăng nhập, hoạt động học được đồng bộ với tài khoản; dữ liệu khách chỉ nhập khi bạn chọn. Audio luyện nói được xử lý cục bộ, không lưu lên máy chủ. Nhận dạng giọng nói có thể sử dụng dịch vụ của trình duyệt. Chỉ gửi bài cho AI khi bạn đồng ý. Bạn có thể tải dữ liệu hoặc xóa tài khoản trong mục Tài khoản.'));}));
}
