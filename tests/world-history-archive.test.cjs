'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict'),vm=require('node:vm');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'calendar/index.html'),'utf8');
const m=html.match(/const HISTORY_SHARDS=\[([^\]]+)\]/);assert(m);const shards=[...m[1].matchAll(/'([^']+)'/g)].map(x=>x[1]);assert.equal(shards.length,13);
const validator=html.match(/function historyShardValid\(j,c\)\{[^\n]+/)[0];
const names={RU:'',BY:'',UA:'',WORLD:''},cats={unclassified:'',science:'',technology:'',education:'',psychology:'',cybernetics:'',ai:'',philosophy:'',culture:'',war:'',state:'',biography:'',economy:'',health:''};
const valid=d=>{if(!/^\d{4}-\d\d-\d\d$/.test(d))return false;let x=new Date(d+'T00:00:00Z');return !isNaN(x)&&x.toISOString().slice(0,10)===d};
const check=vm.runInNewContext(validator+'; historyShardValid',{C:{valid},historyNames:names,historyCategories:cats,Object});
let count=0,moon=false;for(const c of shards){const j=JSON.parse(fs.readFileSync(path.join(root,'calendar/history',c+'.v1.json')));assert(check(j,c),'invalid shard '+c);for(const e of j.events){if(e[5]==='unclassified'){count++;assert.equal(e[1],'WORLD');assert(e[3].includes('CC BY-SA 4.0'));if(e[0]==='1969-07-20'&&/Apollo 11/i.test(e[6]||e[2]))moon=true;}}}
assert.equal(count,19199);assert(moon);assert(html.includes('id="history-WORLD" checked'));assert(html.includes("e[5]!=='unclassified'"));console.log('World history archive: '+count+' marked events, 13 valid shards');
