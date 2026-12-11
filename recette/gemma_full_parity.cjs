'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {compare}=require('./gemma_full_core.cjs');const root=process.argv[2];
const data=JSON.parse(fs.readFileSync(path.join(root,'cases.json'),'utf8'));
function read(name){const b=fs.readFileSync(path.join(root,name));assert.equal(b.length%8,0);return new Float64Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));}
let mismatches=0,max=0;
for(const c of data){const a=read(c.a),b=read(c.b);const got=compare(a,b,c.model);max=Math.max(max,Math.abs(got.p-c.p));if(got.decision!==c.decision)mismatches++;const swapped=compare(b,a,c.model);assert.ok(Math.abs(got.p+swapped.p-1)<1e-12);assert.equal(got.writeProgress,false);const equal=compare(a,a,c.model);assert.equal(equal.decision,'abstain');}
assert.throws(()=>compare(new Float64Array(2000),new Float64Array(2000),data[0].model));
console.log(JSON.stringify({cases:data.length,mismatches,max_probability_delta:max,order_reversal_test:true,silence_rejected:true,write_progress:false}));
