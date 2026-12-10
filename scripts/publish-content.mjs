import {S3Client,PutObjectCommand} from '@aws-sdk/client-s3';
import {createReadStream} from 'node:fs';
import {readFile} from 'node:fs/promises';
const catalog=JSON.parse(await readFile('content/catalog.json','utf8'));
if(!process.argv.includes('--publish')){console.log(JSON.stringify({dryRun:true,version:catalog.version,objects:catalog.assets.length+1}));}
else{
 if(!process.env.S3_BUCKET)throw new Error('S3_BUCKET required');
 const client=new S3Client({region:process.env.S3_REGION||'auto',endpoint:process.env.S3_ENDPOINT,forcePathStyle:process.env.S3_FORCE_PATH_STYLE==='true'});
 for(const asset of catalog.assets){const type=asset.path.endsWith('.mp3')?'audio/mpeg':asset.path.endsWith('.jpg')?'image/jpeg':'text/javascript';
  await client.send(new PutObjectCommand({Bucket:process.env.S3_BUCKET,Key:catalog.version+asset.path,Body:createReadStream('.'+asset.path),ContentLength:asset.bytes,ContentType:type,CacheControl:'public,max-age=31536000,immutable',ChecksumSHA256:Buffer.from(asset.sha256,'hex').toString('base64')}));
 }
 await client.send(new PutObjectCommand({Bucket:process.env.S3_BUCKET,Key:'manifest.json',Body:JSON.stringify({version:catalog.version,assets:catalog.assets.map(a=>({...a,path:catalog.version+a.path}))}),ContentType:'application/json',CacheControl:'public,max-age=60'}));
 console.log('Published manifest after all versioned assets.');
}
