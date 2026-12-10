import { PGlite } from '@electric-sql/pglite';
import pg from 'pg';
import { readFile,mkdir } from 'node:fs/promises';
export async function database({ url, directory } = {}) {
  if(!url&&directory)await mkdir(directory,{recursive:true});
  const driver = url ? new pg.Pool({ connectionString:url, max:10 }) : new PGlite(directory);
  const sql=await readFile(new URL('../migrations/001.sql',import.meta.url),'utf8');
  if(url){const client=await driver.connect();try{await client.query('BEGIN');await client.query('SELECT pg_advisory_xact_lock(484001)');await client.query(sql);await client.query('COMMIT');}catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}}else await driver.exec(sql);
  return {
    query:(sql,params=[])=>driver.query(sql,params),
    async transaction(fn) {
      if (!url) return driver.transaction(tx=>fn({query:(s,p=[])=>tx.query(s,p)}));
      const client=await driver.connect();
      try { await client.query('BEGIN'); const value=await fn(client); await client.query('COMMIT'); return value; }
      catch(error){ await client.query('ROLLBACK'); throw error; } finally { client.release(); }
    },
    close:()=>url?driver.end():driver.close()
  };
}
