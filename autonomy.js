'use strict';
(function(global){
 const DAY=86400000;
 const daySlot=t=>'day-'+(Math.floor(t/DAY)%7);
 const due=(previous,now,force=false)=>force||!previous||now-previous>=60000||daySlot(previous)!==daySlot(now);
 const slots=record=>['latest',daySlot(record.at)];
 function vault(idb,name){
  let opening;
  function open(){if(!idb)return Promise.reject(Error('IndexedDB indisponible'));if(!opening)opening=new Promise((resolve,reject)=>{let blocked=false;const r=idb.open(name,1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('snapshots'))r.result.createObjectStore('snapshots');};r.onsuccess=()=>{if(blocked){r.result.close();return;}r.result.onversionchange=()=>{r.result.close();opening=null;};resolve(r.result);};r.onerror=()=>reject(r.error||Error('Stockage indisponible'));r.onblocked=()=>{blocked=true;reject(Error('Stockage bloqué'));};}).catch(e=>{opening=null;throw e;});return opening;}
  async function put(record){const db=await open();return new Promise((resolve,reject)=>{const tx=db.transaction('snapshots','readwrite'),s=tx.objectStore('snapshots'),r=s.get('latest');r.onsuccess=()=>{if(!r.result||r.result.at<=record.at)for(const k of slots(record))s.put(record,k);};tx.oncomplete=()=>resolve();tx.onabort=tx.onerror=()=>reject(tx.error||Error('Copie impossible'));});}
  async function list(){const db=await open();return new Promise((resolve,reject)=>{const tx=db.transaction('snapshots','readonly'),r=tx.objectStore('snapshots').getAll();tx.oncomplete=()=>resolve([...new Map(r.result.sort((a,b)=>b.at-a.at).map(x=>[x.at,x])).values()]);tx.onabort=tx.onerror=()=>reject(tx.error||Error('Lecture impossible'));});}
  return {put,list};
 }
 const api={vault,due,slots,daySlot};if(typeof module!=='undefined'&&module.exports)module.exports=api;else global.ItaliaAutonomy=api;
})(typeof window==='undefined'?globalThis:window);
