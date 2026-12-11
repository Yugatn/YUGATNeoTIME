'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),C=require('../calendar/atlas/core.js');
const root=path.join(__dirname,'..'),hist=path.join(root,'calendar/history'),html=fs.readFileSync(path.join(root,'calendar/index.html'),'utf8');
const src=new Set(fs.readFileSync(path.join(hist,'archive/upstream-events.jsonl'),'utf8').trim().split('\n').map(JSON.parse).filter(x=>x.category==='history').map(x=>x.date+'|'+x.event.trim()));
const files=fs.readdirSync(hist).filter(x=>/^(?:\d{4}|early)\.v1\.json$/.test(x));let count=0;let first;
for(const file of files){let d=JSON.parse(fs.readFileSync(path.join(hist,file)));for(const r of d.events){if(r[5]!=='unclassified')continue;count++;assert.equal(r.length,7);assert(/[а-яё]/i.test(r[2]));assert(r[3].includes('Машинный перевод'));assert(src.has(r[0]+'|'+r[6]));assert.match(r[4],/^https:\/\/en\.wikipedia\.org\/wiki\//);first||=r;}}
assert.equal(count,19680);const m=html.match(/function historyKeyOf\(e\)\{[^\n]+\}/);assert(m);const key=vm.runInNewContext('('+m[0]+')');assert.equal(key(first),first[0]+'|'+first[6].trim().toLowerCase());
const item=C.fromSupplement(first);assert.equal(item.originalTitle,first[6]);assert.equal(C.filterEvents([item],item.year,item.year,first[6].slice(0,12)).length,1);assert.equal(C.filterEvents([item],item.year,item.year,first[2].slice(0,12)).length,1);
console.log('Russian history: 19,680 translations, originals, sources and previous identifiers validated');
