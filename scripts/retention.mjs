import {database} from '../server/db.mjs';
const db=await database({url:process.env.DATABASE_URL,directory:process.env.DATA_DIR||'.local/db'});
try{await db.transaction(async tx=>{
 await tx.query('DELETE FROM sessions WHERE expires_at<now()');
 await tx.query('DELETE FROM reset_tokens WHERE expires_at<now()');
 await tx.query("DELETE FROM events WHERE created_at<now()-interval '90 days'");
 await tx.query("DELETE FROM attempts WHERE created_at<now()-interval '12 months'");
 await tx.query("DELETE FROM audit WHERE created_at<now()-interval '12 months'");
 });console.log('Expired records removed.');}finally{await db.close();}
