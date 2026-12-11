'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),core=require('../calendar/atlas/core.js');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'calendar/index.html'),'utf8');
const files=['1800','1900','2000'].map(c=>JSON.parse(fs.readFileSync(path.join(root,'calendar/history',c+'.v1.json'))));
const expected={psychology:7,cybernetics:3,ai:10},rows=files.flatMap(x=>x.events).filter(e=>e[1]==='WORLD'&&Object.hasOwn(expected,e[5]));
for(const k of Object.keys(expected)){assert(rows.filter(r=>r[5]===k).length>=expected[k]);assert(html.includes(`value="${k}"`));}
for(const row of rows){assert.equal(row[1],'WORLD');assert.match(row[4],/^https:\/\//);const item=core.fromSupplement(row);assert(item);assert.equal(item.topic,row[5]);if(row[0].length===4){assert.equal(item.precision,'year');assert.equal(item.date,row[0])}else assert.equal(item.precision,'day');}
const year=rows.find(e=>e[2].includes('Вундта'));assert.equal(year[0],'1879');assert(core.filterEvents(rows.map(core.fromSupplement),1800,1900,'','psychology').length>=5);
assert(rows.some(e=>e[0]==='2017-06-12'&&e[5]==='ai'));assert(rows.some(e=>e[0]==='2022-11-30'&&e[5]==='ai'));
console.log('Science history: 20 records, three filters and year precision passed');
