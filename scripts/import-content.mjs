import { readFile,readdir,mkdir,writeFile,stat } from 'node:fs/promises';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
const root=new URL('../',import.meta.url);const datasets={};
for(const file of (await readdir(new URL('data/js/',root))).sort()){
 if(!file.endsWith('.js'))continue;
 const context={window:{}};vm.runInNewContext(await readFile(new URL(`data/js/${file}`,root),'utf8'),context,{timeout:5000});
 Object.assign(datasets,context.window.__HD);
}
const books = ['b1','b2','b3','b4'].map(id => ({
  id,
  lessons: datasets[id].map(lesson => ({
    ...lesson, id: `${id}-${lesson.num}`,
    blocks: lesson.blocks.map((block,i) => ({
      ...block, id: `${id}-${lesson.num}-block-${i}`,
      items: (block.items||block.qs)?.map((item,j) => item && typeof item==='object' && !Array.isArray(item) ? ({...item, id: `${id}-${lesson.num}-block-${i}-q-${j}`}) : item)
    }))
  }))
}));
const questions=books.flatMap(book=>book.lessons.flatMap(lesson=>lesson.blocks.flatMap(block=>(block.items||[]).filter(item=>item.ans!==undefined).map(item=>({...item,lessonId:lesson.id,type:block.type})))));
const assets=[];
async function walk(dir){for(const entry of await readdir(new URL(dir,root),{withFileTypes:true})){const path=`${dir}${entry.name}`;if(entry.isDirectory())await walk(path+'/');else{const data=await readFile(new URL(path,root));assets.push({path:'/'+path,bytes:data.length,sha256:createHash('sha256').update(data).digest('hex')});}}}
await walk('audio/');await walk('pics/');await walk('data/js/');await walk('lib/');
// Explicit literal references and track references are validated before publication.
const missing=[];
async function exists(path){try{await stat(new URL(path,root));}catch{missing.push(path);}}
async function inspect(value,book){
 if(typeof value==='string'){for(const match of value.matchAll(/(?:pics|audio)\/[\w./-]+\.(?:jpg|png|mp3)/g))await exists(match[0]);}
 else if(Array.isArray(value)){for(const item of value)await inspect(item,book);}
 else if(value&&typeof value==='object'){if(value.track&&book)await exists(`audio/${book}/${value.track}.mp3`);for(const item of Object.values(value))await inspect(item,book);}
}
for(const book of books)await inspect(book.lessons,book.id);
if(missing.length)throw new Error('Broken asset references: '+[...new Set(missing)].join(', '));
const payload={schemaVersion:1,books,questions,datasets,assets};
const version=createHash('sha256').update(JSON.stringify(payload)).digest('hex').slice(0,24);
await mkdir(new URL('content/',root),{recursive:true});
await mkdir(new URL('content/versions/',root),{recursive:true});
await writeFile(new URL(`content/versions/${version}.json`,root),JSON.stringify({...payload,version}));
await writeFile(new URL('content/catalog.json',root),JSON.stringify({...payload,version}));
console.log(JSON.stringify({version,books:books.length,questions:questions.length,assets:assets.length}));
