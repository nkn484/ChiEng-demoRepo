import {writeFile,mkdir} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {database} from '../server/db.mjs';
import {digest,token,passwordHash} from '../server/security.mjs';
if(process.env.ALLOW_LOAD_SEED!=='1'||process.env.NODE_ENV==='production')throw new Error('Set ALLOW_LOAD_SEED=1 on a dedicated non-production load environment.');
const count=Number(process.env.LOAD_USERS||5);if(!Number.isInteger(count)||count<1||count>2000)throw new Error('LOAD_USERS must be 1..2000');
const db=await database({url:process.env.DATABASE_URL,directory:process.env.DATA_DIR||'.local/db'});
const run=randomUUID(),records=[],hash=await passwordHash(token());
try{for(let i=0;i<count;i++){const id=randomUUID(),raw=token(),csrf=token();await db.transaction(async tx=>{await tx.query('INSERT INTO users(id,email,password) VALUES($1,$2,$3)',[id,`load-${run}-${i}@example.invalid`,hash]);await tx.query("INSERT INTO sessions VALUES($1,$2,$3,now()+interval '8 hours',now())",[digest(raw),id,csrf]);});records.push({cookie:'session='+raw,csrf});}
await mkdir('.local',{recursive:true});await writeFile('.local/load-sessions.json',JSON.stringify(records),{mode:0o600});console.log(`Created ${count} test sessions. Sensitive tokens saved only in .local/load-sessions.json. Cleanup namespace: load-${run}-`);
}finally{await db.close();}
