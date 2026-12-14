'use strict';
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const sw=fs.readFileSync('service-worker.js','utf8');
const hashes=JSON.parse(sw.match(/const HASHES=(\{[^\n]+\});/)[1]);
for(const [path,hash] of Object.entries(hashes)){
 const actual=crypto.createHash('sha256').update(fs.readFileSync(path==='./'?'index.html':path)).digest('hex');
 assert.equal(actual,hash,'Empreinte invalide : '+path);
}
assert.equal(JSON.parse(fs.readFileSync('data/courses.json','utf8')).length,318);
console.log('PASS '+Object.keys(hashes).length+' empreintes SHA-256 ; 318 leçons présentes');
