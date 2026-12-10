import {createHash} from 'node:crypto';
import {build} from 'vite';
import {cp,mkdir,writeFile,stat,readdir,readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
execFileSync(process.execPath,['scripts/import-content.mjs'],{stdio:'inherit'});
await build({build:{outDir:'dist',emptyOutDir:true,chunkSizeWarningLimit:500}});
for(const dir of ['audio','pics','lib','data','src'])await cp(dir,'dist/'+dir,{recursive:true});
for(const file of ['legacy.html','HUONG-DAN-SU-DUNG.html','sw.js','manifest.webmanifest'])await cp(file,'dist/'+file);
await mkdir('dist/reports',{recursive:true});
const report={createdAt:new Date().toISOString(),legacyHtmlBytes:(await stat('legacy.html')).size,sourceRuntimeBytes:(await stat('src/legacy-runtime.js')).size,note:'Build sizes only; not field Core Web Vitals.'};
await writeFile('dist/reports/build.json',JSON.stringify(report,null,2));

const assets=(await readdir('dist/assets')).map(name=>'/assets/'+name);
const sw=await readFile('dist/sw.js','utf8');
await writeFile('dist/sw.js',sw.replace("const SHELL='chieng-shell-v1'","const SHELL='chieng-shell-"+createHash('sha256').update(assets.join(',')).digest('hex').slice(0,16)+"'").replace(/const SHELL_PATHS=\[[^;]+;/, 'const SHELL_PATHS='+JSON.stringify(['/',...assets,'/lib/hanzi-writer.min.js'])+';'));
