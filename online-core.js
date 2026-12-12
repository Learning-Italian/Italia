'use strict';
// Online policy: a cached page or navigator.onLine alone is not proof of reachability.
(function(root){
 const routes=new Set(['daily','voice','listening','shadowing','practice','pilot','adaptivepractice','assessment']);
 const marker='ITALIA_ONLINE_V1';
 const required=route=>routes.has(route);
 function create({fetch:fetcher,online,base,now=()=>Date.now(),timeout=4500,ttl=10000}){
  let status='unknown',checkedAt=0,pending=null,generation=0,controller=null,sequence=0;
  const current=()=>online()===false?'offline':status;
  function invalidate(){generation++;controller?.abort();controller=null;pending=null;checkedAt=0;status=online()===false?'offline':'unknown';}
  async function check(force=false){
   if(online()===false){invalidate();return false;}
   if(!force&&status==='online'&&now()-checkedAt<ttl)return true;
   if(pending)return pending;
   const id=++generation,c=new AbortController();controller=c;
   const url=new URL('online-check.json',base);url.searchParams.set('probe',String(now())+'-'+(++sequence));
   const task=(async()=>{let ok=false,timer;try{
    const work=(async()=>{const r=await fetcher(url.href,{cache:'no-store',credentials:'same-origin',redirect:'error',signal:c.signal});if(!r.ok||r.redirected)return false;const text=await r.text();return text.length<256&&JSON.parse(text).marker===marker;})();
    const limit=new Promise(resolve=>{timer=setTimeout(()=>{c.abort();resolve(false);},timeout);});ok=await Promise.race([work,limit]);
   }catch{}finally{clearTimeout(timer);}
   if(id!==generation)return false;
   status=ok&&online()!==false?'online':'offline';checkedAt=now();pending=null;controller=null;return status==='online';})();
   pending=task;return task;
  }
  return {status:current,check,invalidate,ready:()=>current()==='online',async require(){if(!await check())throw Error('network');}};
 }
 const api={required,create,marker};
 if(typeof module==='object'&&module.exports)module.exports=api;
 else {root.ItaliaOnlineCore=api;root.ItaliaOnline=create({fetch:(...a)=>root.fetch(...a),online:()=>root.navigator.onLine,base:new URL('./',root.location.href)});}
})(typeof window!=='undefined'?window:globalThis);
