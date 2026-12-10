export function analyzePitchAsync({x,sr}){
 if(x.length>sr*60)return Promise.reject(new Error('Bản ghi tối đa 60 giây.'));
 return new Promise((resolve,reject)=>{
  const worker=new Worker(new URL('../workers/pitch.js',import.meta.url),{type:'module'});
  const timer=setTimeout(()=>{worker.terminate();reject(new Error('Phân tích quá lâu, hãy dùng bản ghi ngắn hơn.'));},15000);
  const finish=()=>{clearTimeout(timer);worker.terminate();};
  worker.onmessage=event=>{finish();event.data.error?reject(new Error(event.data.error)):resolve(event.data.result);};
  worker.onerror=()=>{finish();reject(new Error('Không thể phân tích bản ghi trên trình duyệt này.'));};
  worker.postMessage({x,sr},[x.buffer]);
 });
}
