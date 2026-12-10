import {database} from '../server/db.mjs';
const [email,role]=process.argv.slice(2);
if(!email||!['learner','editor','reviewer','admin'].includes(role))throw new Error('Usage: node scripts/admin.mjs EMAIL ROLE');
const db=await database({url:process.env.DATABASE_URL,directory:process.env.DATA_DIR||'.local/db'});
try{const r=await db.query('UPDATE users SET role=$1 WHERE email=$2 RETURNING id',[role,email]);if(!r.rows.length)throw new Error('Account not found; register first.');console.log('Role updated for one account.');}finally{await db.close();}
