let session={user:null,csrf:null};
try{session.user=JSON.parse(localStorage.getItem('chieng.offline-identity')||'null');}catch{/* Storage may be disabled. */}
export const currentSession=()=>session;
export async function api(path,{method='GET',body,...options}={}){
 const response=await fetch('/api'+path,{method,credentials:'same-origin',headers:{...(body!==undefined?{'Content-Type':'application/json'}:{}),...(session.csrf?{'X-CSRF-Token':session.csrf}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{}),...options});
 const data=await response.json();if(!response.ok){const error=new Error(data.error||'Không thể kết nối.');error.status=response.status;throw error;}return data;
}
export async function refreshSession(){setSession(await api('/auth/me'));return session;}
export function setSession(value){session=value;try{if(value.user)localStorage.setItem('chieng.offline-identity',JSON.stringify({id:value.user.id,profile:value.user.profile}));else localStorage.removeItem('chieng.offline-identity');}catch{/* Offline identity is optional. */}}
