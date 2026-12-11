'use strict';
const fs=require('node:fs/promises'),http2=require('node:http2'),path=require('node:path');
const root=path.resolve(process.argv[2]);
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png','.txt':'text/plain; charset=utf-8'};
(async()=>{
 const server=http2.createSecureServer({key:await fs.readFile(process.argv[3]),cert:await fs.readFile(process.argv[4]),allowHTTP1:false,settings:{maxConcurrentStreams:256}});
 server.on('stream',async(stream,headers)=>{
  stream.on('error',()=>{});
  try{
   const url=new URL(headers[':path'],'https://127.0.0.1');
   let name=path.resolve(root,'.'+decodeURIComponent(url.pathname));
   if(!name.startsWith(root+path.sep))throw Error('path');
   if((await fs.stat(name)).isDirectory())name=path.join(name,'index.html');
   const b=await fs.readFile(name);
   if(stream.destroyed)return;
   stream.respond({':status':200,'content-type':types[path.extname(name)]||'application/octet-stream','content-length':b.length,'cache-control':'no-store'});
   stream.end(b);
   console.error('HTTP2',url.pathname,200,b.length);
  }catch(e){if(!stream.destroyed){try{stream.respond({':status':404});stream.end('Not found')}catch{}}console.error('HTTP2_FAIL',headers[':path'],e.message);}
 });
 server.on('sessionError',e=>console.error('SESSION_ERROR',e.message));
 server.listen(0,'127.0.0.1',()=>console.log(server.address().port));
})().catch(e=>{console.error(e);process.exit(1)});
