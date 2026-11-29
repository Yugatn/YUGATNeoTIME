'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8'),html=read('calendar/index.html'),s=[...html.matchAll(/<script id="([^"]+)">([\s\S]*?)<\/script>/g)];
assert.equal(s.length,4);assert.equal(s.map(x=>x[1]).join(','),'embedded-calendar-engine,notes-core,notes-ui,free-notes-ui');for(const x of s)new vm.Script(x[2]);assert.equal(s[0][2].trim(),read('src/calendar-engine.js').trim());
const C=vm.runInNewContext(s[1][2]+'\nNotesCore'),E=vm.runInNewContext(s[0][2]+'\nMayaTime');
assert.equal(C.week('2026-11-29')[0],'2026-11-23');assert.equal(C.week('2026-12-01')[0],'2026-11-30');assert.equal(C.month('2026-11-29').length,42);assert.equal(C.moveMonth('2028-01-31',1),'2028-02-29');assert.equal(C.valid('2026-02-29'),false);
const n=(id,start,end)=>C.note({id,date:'2026-11-29',title:id,text:'',allDay:false,color:'mint',start,end});const ns=[n('a','08:00','11:00'),n('b','09:00','10:00'),n('c','11:00','12:00'),n('d','23:00','24:00')],l=C.layout(ns);assert.equal(l[0].columns,2);assert.equal(l[1].columns,2);assert.equal(l[2].columns,1);assert.equal(l[3].b,1440);assert.equal(C.normalize({version:1,notes:ns}).notes.length,4);assert.throws(()=>n('e','12:00','11:00'));assert.throws(()=>C.normalize({version:1,notes:[ns[0],ns[0]]}));
const era=d=>E.russianEraFromJdn(E.gregorianToJdn(d)).annoMundi;assert.equal(era('2026-11-29'),7535);assert.equal(era('2026-09-13'),7534);assert.equal(era('2026-09-14'),7535);
const ids=new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]));for(const m of s[2][2].matchAll(/\$\('([^']+)'\)/g))assert.ok(ids.has(m[1]),m[1]);
assert.match(read('index.html'),/href="\.\/calendar\/"/);assert.match(read('time-mini.html'),/href="\.\/calendar\/"/);assert.match(read('sw.js'),/'\.\/calendar\/index.html'/);assert.match(read('.github/workflows/publish-pages.yml'),/cp -R calendar site\//);
const W=vm.runInNewContext(s[1][2]+'\nWorldClock');
const t=(s,z)=>W.read(Date.parse(s),z);
assert.equal(t('2026-12-31T20:00:00Z','Europe/Moscow').time,'23:00:00');
assert.equal(t('2026-12-31T20:00:00Z','Europe/Moscow').untilYear.time,'01:00:00');
assert.equal(t('2026-12-31T20:00:00Z','Asia/Tokyo').date,'2027-01-01');
assert.equal(t('2026-03-29T00:00:00Z','Europe/Berlin').dayEnd,Date.parse('2026-03-29T22:00:00Z'));
assert.equal(t('2026-03-28T23:00:00Z','Europe/Berlin').untilDay.time,'23:00:00');
assert.equal(t('2026-10-24T22:00:00Z','Europe/Berlin').untilDay.days,1);
assert.equal(t('2026-10-24T22:00:00Z','Europe/Berlin').untilDay.time,'01:00:00');
assert.equal(t('2026-12-31T18:15:00Z','Asia/Kathmandu').date,'2027-01-01');
assert.equal(W.valid('Not/AZone'),false);
assert.match(html,/id="world-clock-v2"/);assert.match(html,/id="city-year-left"/);

const R=vm.runInNewContext(s[1][2]+'\nReminderCore');
const old=C.note(n('legacy','10:00','11:00'));assert.equal(old.priority,'normal');assert.equal(old.reminder,-1);assert.equal(old.pinned,false);
const important=C.note({...old,priority:'high',pinned:true,reminder:15});
const at=R.target(important);assert.equal(R.due(important,at-900001),false);assert.equal(R.due(important,at-900000),true);assert.equal(R.due(important,at+86400000),false);
assert.equal(R.text(important,at-90000).value,'00:01:30');assert.equal(R.text(important,at+1000).elapsed,true);
assert.equal(R.list([important,old],at-1000).length,1);assert.equal(R.list([old],at-1000,old.id).length,1);
const all=C.note({...old,allDay:true,allDayTime:'15:30',priority:'urgent',reminder:0});assert.equal(new Date(R.target(all)).getHours(),15);assert.equal(new Date(R.target(all)).getMinutes(),30);assert.equal(C.normalize({version:1,notes:[all]}).notes[0].priority,'urgent');
assert.match(html,/id="priority-panel"/);assert.match(html,/view=timers/);
console.log('Calendar notes, world clocks, priorities, reminders and countdowns passed');
// Actual event-handler smoke tests for the fixed workspace.
const scripts=s.map(x=>x[2]);

class Elem{constructor(){this.children=[];this.value='';this.textContent='';this.style={};this.hidden=false;this.checked=false;this.attrs={};this.classes=new Set();this.classList={add:c=>this.classes.add(c),toggle:(c,on)=>{if(on===undefined)on=!this.classes.has(c);if(on)this.classes.add(c);else this.classes.delete(c);return on},contains:c=>this.classes.has(c)};this.scrollTop=0;this.scrollLeft=0;this.listeners={}}addEventListener(k,fn){(this.listeners[k]??=[]).push(fn)}dispatch(k,event={}){for(const fn of this.listeners[k]||[])fn(event)}getAttribute(k){return this.attrs[k]??null}click(){this.onclick?.()}append(...n){this.children.push(...n)}replaceChildren(...n){this.children=n}setAttribute(k,v){this.attrs[k]=v}removeAttribute(k){delete this.attrs[k]}focus(){}showModal(){this.open=true}close(){this.open=false}querySelector(s){for(const n of this.children){if(n.className===s.slice(1))return n;const a=n.querySelector(s);if(a)return a}return null}}
function boot(search='',store={},mobile=false,confirmFn=()=>true,fetchFn=undefined,abortFn=undefined,nav={}){const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]),els=Object.fromEntries(ids.map(id=>[id,new Elem()])),body=new Elem(),events={};const doc={getElementById:id=>els[id],createElement:()=>new Elem(),body},storage={getItem:k=>store[k]??null,setItem:(k,v)=>store[k]=v};const fixed=new Date(2026,10,29,9,50).getTime();class FixedDate extends Date{constructor(...a){super(...(a.length?a:[fixed]))}static now(){return fixed}}const win={matchMedia:()=>({matches:mobile}),addEventListener:(n,fn)=>{const previous=events[n];events[n]=e=>{previous?.(e);fn(e)}}};let tick;new Function('document','localStorage','window','navigator','location','confirm','setInterval','URLSearchParams','Date','fetch','AbortController',scripts.join('\n'))(doc,storage,win,nav, {protocol:'https:',search},confirmFn,fn=>{tick=fn;return 0},URLSearchParams,FixedDate,fetchFn,abortFn);return{els,body,events,tick,store}}
function workspaceChecks(assert){const b=boot(),e=b.els;assert.equal(e['month-grid'].children.length,49);assert.equal(e['clock-toggle'].attrs['aria-expanded'],'true');e['clock-toggle'].onclick();assert.equal(b.body.classes.has('clocks-closed'),true);assert.equal(e['clock-panel'].inert,true);assert.equal(e['clock-toggle'].attrs['aria-expanded'],'false');assert.equal(JSON.parse(b.store['yugatneotime.calendar-layout.v4']).clockClosed,true);const restored=boot('',b.store);assert.equal(restored.els['clock-toggle'].attrs['aria-expanded'],'false');restored.els['clock-toggle'].onclick();assert.equal(restored.body.classes.has('clocks-closed'),false);assert.equal(boot('',{},true).els['clock-toggle'].attrs['aria-expanded'],'false');e['week-mode'].onclick();assert.equal(e['week-grid'].children.length,8);e['week-scroll'].scrollTop=540;e['week-scroll'].scrollLeft=100;e['next'].onclick();assert.equal(e['week-scroll'].scrollTop,540);assert.equal(e['week-scroll'].scrollLeft,100);e['show-agenda'].onclick();assert.equal(e['utility-tray'].hidden,false);assert.equal(e.agenda.hidden,false);assert.equal(e['priority-panel'].hidden,true);e['show-settings'].onclick();assert.equal(e['settings-panel'].hidden,false);assert.equal(e['calendar-settings-dialog'].open,true);assert.equal(e['utility-tray'].hidden,true);e['settings-done'].onclick();assert.equal(e['calendar-settings-dialog'].open,false);e['today'].onclick();e['add-note'].onclick();e['note-date'].value='2026-11-29';e['note-title'].value='Тест';e['all-day'].checked=false;e['all-day'].onchange();e.start.value='10:00';e.end.value='11:00';e['note-priority'].value='high';e['note-reminder'].value='15';e['note-form'].onsubmit({preventDefault(){}});const note=JSON.parse(b.store['yugatneotime.calendar-notes.v1']).notes[0];assert.equal(note.title,'Тест');assert.equal(e['show-timers'].textContent,'Таймеры · 1');e['show-timers'].onclick();assert.equal(e['priority-panel'].hidden,false);assert.equal(e['priority-list'].children[0].children[3].textContent,'00:10:00');const t=boot('?view=timers&note='+note.id,b.store);assert.equal(t.body.classes.has('timer-only'),true);assert.equal(t.els['priority-panel'].hidden,false);assert.equal(t.els['utility-tray'].hidden,false);assert.equal(t.els['priority-list'].children[0].children[3].textContent,'00:10:00');assert.equal(e['city-clock'].textContent.length,8);const broken={'yugatneotime.calendar-notes.v1':'{bad'};const k=boot('',broken);k.els['add-note'].onclick();k.els['note-title'].value='Новая';k.els['note-form'].onsubmit({preventDefault(){}});assert.equal(broken['yugatneotime.calendar-notes.v1'],'{bad');assert.match(k.els['workspace-status'].textContent,/не прочитано/)}

workspaceChecks(assert);
assert.match(html,/id="calendar-workspace"/);assert.match(html,/id="clock-toggle"/);assert.match(html,/height:100dvh/);console.log('Calendar fixed workspace, collapse, persistence, notes, timers and storage safety passed');


function toolsChecks(T,assert){
const state=T.blank(),n=new Date(2026,10,29,9,50).getTime();state.watch.start=n;assert.equal(T.elapsed(state.watch,n+125000),125000);assert.equal(T.display(125000),'00:02:05.00');assert.equal(T.display(12345),'00:00:12.34');assert.equal(T.display(365*86400000),'365 д · 00:00:00.00');state.watch.base=T.elapsed(state.watch,n+125000);state.watch.start=null;assert.equal(T.elapsed(state.watch,n+140000),125000);
state.timer={duration:60000,left:60000,end:n+60000};assert.equal(T.remaining(state.timer,n+20000),40000);assert.equal(T.advance(state,n+59999).length,0);assert.equal(T.advance(state,n+60000).length,1);assert.equal(state.timer.end,null);assert.equal(T.advance(state,n+90000).length,0);
const due=T.next('10:00',n);assert.equal(new Date(due).getHours(),10);assert.equal(new Date(due).getDate(),29);state.alarms.push({id:'a',time:'10:00',at:due,daily:false,on:true,label:'Встреча'},{id:'b',time:'10:00',at:due,daily:true,on:true,label:''});assert.equal(T.advance(state,due).length,2);assert.equal(state.alarms[0].on,false);assert.equal(state.alarms[1].on,true);assert.equal(new Date(state.alarms[1].at).getDate(),30);assert.equal(T.advance(state,due).length,0);assert.equal(T.normalize(JSON.parse(JSON.stringify(state))).signals.length,3);
const z=boot(),e=z.els;e['sw-start'].onclick();assert.equal(e['sw-start'].textContent,'Пауза');e['sw-lap'].onclick();assert.equal(e['sw-laps'].children.length,1);e['sw-reset'].onclick();assert.equal(e['sw-value'].textContent,'00:00:00.00');e['cd-h'].value='0';e['cd-m'].value='1';e['cd-s'].value='30';e['cd-start'].onclick();assert.equal(e['cd-value'].textContent,'00:01:30.00');assert.equal(e['cd-start'].textContent,'Пауза');e['cd-start'].onclick();assert.equal(e['cd-state'].textContent,'Готов к запуску');e['preset-25'].onclick();assert.equal(e['cd-value'].textContent,'00:25:00.00');e['alarm-time'].value='10:00';e['alarm-label'].value='Звонок';e['alarm-daily'].checked=true;e['alarm-add'].onclick();assert.equal(JSON.parse(z.store['yugatneotime.clock-tools.v1']).alarms.length,1);assert.equal(boot('',z.store).els['alarm-list'].children.length,1);
const expired=T.blank();expired.timer={duration:1000,left:1000,end:n-1000};const store={'yugatneotime.clock-tools.v1':JSON.stringify(expired)};const b=boot('',store);assert.equal(b.els['clock-signal'].hidden,false);assert.equal(b.els['cd-value'].textContent,'00:00:00.00');b.els['signal-ok'].onclick();assert.equal(b.els['clock-signal'].hidden,true);
}

toolsChecks(vm.runInNewContext(s[1][2]+'\nClockTools'),assert);assert.match(html,/id="clock-tools-v5"/);console.log('Clock tools regression passed');


function convertersChecks(V,assert){
assert.equal(V.convert('length','km','m',2),2000);assert.equal(V.convert('temp','C','F',100),212);assert.equal(V.convert('temp','F','C',32),0);assert.equal(Number.isNaN(V.convert('temp','K','C',-1)),true);assert.equal(V.convert('data','MiB','B',1),1048576);assert.equal(V.convert('time','h','s',2),7200);
const fiat={rates:{USD:1,RUB:100,EUR:.8}},crypto={TON:{price:5},BTC:{price:50000}};assert.equal(V.quote('USD','RUB',fiat,crypto),100);assert.equal(V.quote('TON','RUB',fiat,crypto),500);assert.equal(V.quote('BTC','TON',fiat,crypto),10000);assert.equal(Number.isNaN(V.quote('ETH','RUB',fiat,crypto)),true);assert.equal(V.pairs(['BTC/USD','bad']).length,3);
const z=boot(),e=z.els;assert.equal(e['tools-toggle'].attrs['aria-expanded'],'false');e['tools-toggle'].onclick();assert.equal(e['tools-toggle'].attrs['aria-expanded'],'true');assert.equal(boot('',z.store).els['tools-toggle'].attrs['aria-expanded'],'true');e['unit-value'].value='2';e['unit-value'].oninput();assert.equal(e['unit-result'].textContent,'0,002 км');e['unit-category'].value='temp';e['unit-category'].onchange();e['unit-value'].value='100';e['unit-value'].oninput();assert.equal(e['unit-result'].textContent,'212 °F');e['pair-0'].onclick();assert.equal(e['pair-editor'].open,true);e['pair-a-kind'].value='crypto';e['pair-a-kind'].onchange();assert.equal(e['pair-a'].children.some(x=>x.value==='BTC'),true);assert.equal(e['pair-a'].children.some(x=>x.value==='RUB'),false);e['pair-a'].value='BTC';e['pair-b'].value='USD';e['pair-save'].onclick();assert.equal(e['pair-name-0'].textContent,'BTC/USD');assert.equal(JSON.parse(z.store['yugatneotime.calendar-pairs.v6'])[0],'BTC/USD');assert.equal(boot('',z.store).els['pair-name-0'].textContent,'BTC/USD');
}

convertersChecks(vm.runInNewContext(s[1][2]+'\nCalendarConverters'),assert);assert.match(html,/id="calendar-fx-v6"/);console.log('Calendar converters, three currency pairs and independent drawer passed');

const b8=boot(), e8=b8.els;
assert.equal(e8['balance-left'].children.length,12);
e8['balance-open'].onclick();assert.equal(e8['balance-day'].open,true);
assert.equal(e8['balance-inputs'].children.length,9);
for(const l of e8['balance-inputs'].children){const sel=l.children[0].children[1];sel.value='7';sel.onchange()}
e8['balance-note'].value='Тестовая оценка';
e8['balance-save'].onclick();
const bk='yugatneotime.calendar-balance.v1', saved=JSON.parse(b8.store[bk])['2026-11-29|main'];
assert.equal(saved.values.length,9);assert.ok(saved.values.every(v=>v===7));assert.equal(saved.mode,'actual');assert.match(saved.svg,/<polygon/);
assert.equal(boot('',b8.store).els['balance-note'].value,'Тестовая оценка');
e8['pick-date'].value='2026-12-01';e8['pick-date'].onchange();
e8['balance-open'].onclick();assert.match(e8['balance-mode'].textContent,/План/);
for(const l of e8['balance-inputs'].children){const sel=l.children[0].children[1];sel.value='8';sel.onchange()}
e8['balance-save'].onclick();assert.equal(JSON.parse(b8.store[bk])['2026-12-01|main'].mode,'plan');
e8['cd-d'].value='365';e8['cd-h'].value='0';e8['cd-m'].value='0';e8['cd-s'].value='0';e8['cd-start'].onclick();assert.equal(e8['cd-value'].textContent,'365 д · 00:00:00.00');
e8['era-swap'].onclick();assert.equal(e8['era-blocks'].children[0],e8['era-reform']);
console.log('Daily balance wheels, dated goals, saved snapshots, long timer and era order passed');

const b9=boot(),e9=b9.els;
e9['calc-input'].value='1200 × 15%';e9['calc-input'].oninput();assert.equal(e9['calc-result'].textContent,'180');
e9['calc-input'].value='(2+3)*4';e9['calc-input'].oninput();assert.equal(e9['calc-result'].textContent,'20');
e9['calc-input'].value='1/0';e9['calc-input'].oninput();assert.equal(e9['calc-result'].textContent,'—');
e9['calc-input'].value='0,1+0,2';e9['calc-input'].oninput();assert.equal(e9['calc-result'].textContent,'0,3');
e9['balance-day-open'].onclick();assert.equal(e9['balance-day'].open,true);
assert.match(e9['balance-average'].textContent,/0 \/ 9/);
for(const l of e9['balance-inputs'].children){const sel=l.children[0].children[1];sel.value='6';sel.onchange()}
assert.match(e9['balance-average'].textContent,/6,0/);e9['balance-save'].onclick();
assert.match(e9['balance-month-summary'].textContent,/1 дн. с оценкой/);
e9['balance-progress-open'].onclick();assert.equal(e9['balance-progress'].open,true);assert.match(e9['balance-progress-summary'].textContent,/1 из 30 дней/);
assert.equal(e9['balance-trend'].hidden,false);
e9['pick-date'].value='2026-12-02';e9['pick-date'].onchange();assert.equal(e9['balance-day'].open,true);
assert.match(e9['balance-mode'].textContent,/План/);
console.log('Calculator arithmetic, day wheel, monthly progress and trends passed');

const b10=boot(),e10=b10.els;
assert.equal(Boolean(e10['balance-dialog'].open),false);
e10['balance-day-open'].onclick();assert.equal(e10['balance-dialog'].open,true);
assert.match(e10['balance-dialog-date'].textContent,/29/);
e10['balance-next'].onclick();assert.equal(e10['pick-date'].value,'2026-11-30');assert.match(e10['balance-mode'].textContent,/План/);
e10['balance-prev'].onclick();assert.equal(e10['pick-date'].value,'2026-11-29');
e10['balance-close'].onclick();assert.equal(e10['balance-dialog'].open,false);
e10['balance-agenda-progress'].onclick();assert.equal(e10['balance-dialog'].open,true);assert.equal(e10['balance-progress'].open,true);
e10['balance-dialog'].oncancel({preventDefault(){}});assert.equal(e10['balance-dialog'].open,false);
e10['pick-date'].value='2026-11-29';e10['pick-date'].onchange();assert.equal(e10['balance-dialog'].open,true);
console.log('Centered balance modal, date navigation, progress and close passed');

const b11=boot(),e11=b11.els;
e11['show-agenda'].onclick();assert.equal(e11['utility-tray'].attrs['data-view'],'agenda');
e11['agenda-add'].onclick();assert.equal(e11.editor.open,true);assert.match(e11['editor-date-caption'].textContent,/29/);
e11['note-date'].value='2026-12-05';e11['note-date'].onchange();assert.match(e11['editor-date-caption'].textContent,/5/);
e11['note-title'].value='Заметка в центре';e11['note-form'].onsubmit({preventDefault(){}});assert.equal(e11.editor.open,false);assert.equal(JSON.parse(b11.store['yugatneotime.calendar-notes.v1']).notes[0].date,'2026-12-05');
e11['balance-day-open'].onclick();e11['balance-add-note'].onclick();assert.equal(e11['balance-dialog'].open,false);assert.equal(e11.editor.open,true);assert.equal(e11['note-date'].value,'2026-12-05');
e11['editor-close'].onclick();assert.equal(e11.editor.open,false);
const protect=boot('',{},false,()=>false), ep=protect.els;ep['add-note'].onclick();ep['note-title'].value='Черновик';ep['editor-close'].onclick();assert.equal(ep.editor.open,true);ep.editor.oncancel({preventDefault(){}});assert.equal(ep.editor.open,true);
assert.match(html,/#editor\{position:fixed;inset:0;margin:auto/);
console.log('Centered note dialog, selected-day menu, cross-dialog navigation and draft protection passed');

assert.match(html,/#editor\{background:rgba\(0,0,0,\.76\);backdrop-filter:none/);
assert.match(html,/#editor::backdrop\{background:rgba\(0,0,0,\.16\);backdrop-filter:none/);
assert.match(html,/#editor input:not\(\[type=checkbox\]\),#editor select,#editor textarea\{background:rgba\(5,8,5,\.88\)/);
assert.match(html,/#utility-tray\[data-view="agenda"\] #agenda\{background:transparent\}/);
assert.match(html,/body:has\(#editor\[open\]\) #utility-tray\[data-view="agenda"\]\{visibility:hidden\}/);
assert.match(html,/@media\(prefers-contrast:more\)/);
console.log('Translucent note surfaces, readable controls and unobstructed calendar CSS checks passed');

assert.match(html,/<section id="tools-panel" class="panel"><div id="free-notes" class="clock-tools">/);assert.match(html,/<div id="balance-tools" class="clock-tools"><h2>Колёса баланса<\/h2>/);
const leftTools=html.slice(html.indexOf('<section id="tools-panel"'),html.indexOf('<div id="tools-rail-controls">'));assert.ok(leftTools.includes('id="selected-day-balance-open"'));assert.ok(leftTools.includes('id="balance-left"'));assert.ok(leftTools.includes('id="calc-panel"'));
assert.ok(!leftTools.includes('id="clock-tools-v5"'));
assert.ok(leftTools.indexOf('id="balance-left"')<leftTools.indexOf('id="calc-panel"'));
assert.ok(leftTools.indexOf('id="balance-left"')<leftTools.indexOf('id="unit-category"'));
assert.ok(leftTools.indexOf('id="free-notes"')<leftTools.indexOf('id="balance-tools"'));console.log('Standalone notes first; balance tools remain above calculators and converters');

const v14=boot(),v14e=v14.els,v14key='yugatneotime.calendar-view.v14';
v14e['three-mode'].onclick();assert.equal(v14e['three-mode'].attrs['aria-pressed'],'true');assert.equal(v14e['month-view'].hidden,true);assert.equal(v14e['week-view'].hidden,false);assert.equal(v14e['schedule-inner'].attrs['data-days'],'3');assert.equal(v14e['week-grid'].children.length,4);assert.equal(v14e['all-grid'].children.length,4);assert.equal(v14e['week-head'].children[1].textContent,'Вс 29.11');assert.equal(v14e['week-head'].children[2].textContent,'Пн 30.11');assert.equal(v14e['week-head'].children[3].textContent,'Вт 01.12');
v14e.next.onclick();assert.equal(v14e['pick-date'].value,'2026-12-02');v14e.prev.onclick();assert.equal(v14e['pick-date'].value,'2026-11-29');
assert.equal(JSON.parse(v14.store[v14key]).mode,'three');assert.equal(boot('',v14.store).els['week-grid'].children.length,4);
v14e['day-mode'].onclick();assert.equal(v14e['week-grid'].children.length,2);assert.equal(v14e['schedule-inner'].attrs['data-days'],'1');assert.match(v14e.period.textContent,/29/);
v14e.next.onclick();assert.equal(v14e['pick-date'].value,'2026-11-30');v14e['week-grid'].children[1].children[10].onclick();assert.equal(v14e.editor.open,true);assert.equal(v14e['note-date'].value,'2026-11-30');assert.equal(v14e.start.value,'10:00');v14e['editor-close'].onclick();
assert.equal(boot('',v14.store).els['day-mode'].attrs['aria-pressed'],'true');
v14e['remember-view'].checked=false;v14e['remember-view'].onchange();assert.equal(JSON.parse(v14.store[v14key]).remember,false);assert.equal(v14e['day-mode'].attrs['aria-pressed'],'true');assert.equal(boot('',v14.store).els['month-mode'].attrs['aria-pressed'],'true');
v14e['remember-view'].checked=true;v14e['remember-view'].onchange();assert.equal(boot('',v14.store).els['day-mode'].attrs['aria-pressed'],'true');
assert.equal(boot('',{[v14key]:'{"remember":true,"mode":"unknown"}'}).els['month-mode'].attrs['aria-pressed'],'true');
assert.match(html,/#schedule-inner\[data-days="3"\]/);
console.log('One-day and three-day calendar modes, dates, navigation, timed notes and view persistence passed');

const v15=boot(),v15e=v15.els,v15key='yugatneotime.calendar-fx-drawer.v15';
assert.equal(v15e['fx-drawer-toggle'].attrs['aria-expanded'],'false');assert.equal(v15e['fx-drawer-clip'].inert,true);
v15e['fx-drawer-toggle'].onclick();assert.equal(v15e['fx-drawer'].attrs['data-open'],'true');assert.equal(v15e['fx-drawer-clip'].inert,false);assert.equal(JSON.parse(v15.store[v15key]),true);assert.equal(boot('',v15.store).els['fx-drawer-toggle'].attrs['aria-expanded'],'true');
v15e['view-settings'].onclick();assert.equal(v15e['calendar-settings-dialog'].open,true);assert.equal(v15e['utility-tray'].hidden,true);v15e['three-mode'].onclick();assert.match(v15e['view-settings'].textContent,/3 дня/);assert.equal(v15e['calendar-settings-dialog'].open,true);
v15e['settings-fx-visible'].checked=false;v15e['settings-fx-visible'].onchange();assert.equal(v15e['fx-drawer-toggle'].attrs['aria-expanded'],'false');
v15e['settings-done'].onclick();assert.equal(v15e['calendar-settings-dialog'].open,false);
v15e['show-settings'].onclick();v15e['pick-date'].value='2026-12-05';v15e['pick-date'].onchange();assert.equal(v15e['calendar-settings-dialog'].open,false);assert.equal(v15e['balance-dialog'].open,true);
const workspace15=html.slice(html.indexOf('<section class="panel" id="calendar-workspace"'),html.indexOf('<aside id="clock-rail"'));
assert.ok(!workspace15.includes('id="history-controls"'));assert.ok(!workspace15.includes('id="pick-date"'));assert.ok(!workspace15.includes('id="calendar-mode-switch"'));assert.match(workspace15,/id="fx-drawer"/);
console.log('Compact workspace, central settings, remembered currency drawer and date navigation passed');

const Weather16=vm.runInNewContext(s[1][2]+'\nCalendarWeather');
const p16={name:'Тест',latitude:52.52,longitude:13.405};assert.equal(Weather16.place(p16),true);assert.equal(Weather16.place({...p16,latitude:91}),false);assert.match(Weather16.forecast(p16),/forecast_days=7/);assert.match(Weather16.code(71),/Снег/);
const j16={timezone:'Europe/Berlin',current:{temperature_2m:3},daily:{time:['2026-11-29','2026-11-30'],weather_code:[0,71],temperature_2m_min:[0,-2],temperature_2m_max:[5,1],precipitation_probability_max:[10,80]}};
assert.equal(Weather16.valid(j16),true);assert.equal(Weather16.valid({...j16,daily:{...j16.daily,temperature_2m_min:[]}}),false);
assert.equal(t('2026-11-29T12:00:00Z','UTC').dayPercent,50);
assert.equal(t('2026-03-28T23:00:00Z','Europe/Berlin').dayPercent,100);
assert.equal(t('2026-03-29T10:30:00Z','Europe/Berlin').dayPercent,50);
assert.equal(t('2026-10-25T10:30:00Z','Europe/Berlin').dayPercent,50);
assert.equal(t('2028-01-01T00:00:00Z','UTC').yearPercent,100);
assert.equal(t('2028-07-02T00:00:00Z','UTC').yearPercent,50);
const v16=boot('',{'yugatneotime.calendar-clock.v2':JSON.stringify({...p16,zone:'Europe/Berlin'}),'yugatneotime.calendar-weather.city.v16':JSON.stringify(p16),'yugatneotime.calendar-weather.cache.v16':JSON.stringify({place:p16,data:j16,savedAt:new Date(2026,10,29,9,30).getTime()})}),e16=v16.els;
assert.match(e16['weather-summary'].textContent,/Тест/);assert.equal(e16['weather-days'].children.length,2);assert.match(e16['weather-status'].textContent,/Сохранённый прогноз/);assert.ok(e16['local-day-bar'].style.width.endsWith('%'));assert.ok(e16['city-year-bar'].style.width.endsWith('%'));
assert.ok(html.indexOf('id="balance-tools"')<html.indexOf('id="calendar-weather"'));assert.ok(html.indexOf('id="calendar-weather"')<html.indexOf('id="clock-tools-v5"'));
console.log('Seven-day forecast validation, cached weather and timezone/DST/leap-year remaining percentages passed');

const H17={...j16,hourly:{time:['2026-11-29T08:00','2026-11-29T09:00','2026-11-29T10:00','2026-11-29T11:00'],temperature_2m:[1,2,3,4],precipitation_probability:[0,20,60,100]}};
const hrs17=Weather16.hours(H17,'2026-11-29T09:00',2);assert.equal(hrs17.length,2);assert.equal(hrs17[0].temp,2);assert.equal(hrs17[1].rain,60);assert.match(Weather16.chart(hrs17),/<path d=/);assert.match(Weather16.chart(hrs17),/Вероятность осадков/);assert.equal(Weather16.chart([]),'');
assert.match(Weather16.forecast(p16),/hourly=temperature_2m,precipitation_probability/);
assert.ok(!html.includes('id="local-day-percent"'));assert.match(html,/class="settings-gear"/);
const v17=boot('',{'yugatneotime.calendar-clock.v2':JSON.stringify({...p16,zone:'Europe/Berlin'}),'yugatneotime.calendar-weather.city.v16':JSON.stringify(p16),'yugatneotime.calendar-weather.cache.v16':JSON.stringify({place:p16,data:H17,savedAt:new Date(2026,10,29,9,30).getTime()})}),e17=v17.els;
e17['weather-details-open'].onclick();assert.equal(e17['weather-dialog'].open,true);assert.match(e17['weather-dialog-place'].textContent,/Тест/);assert.equal(e17['weather-dialog-days'].children.length,2);
e17['weather-chart-period'].value='48';e17['weather-chart-period'].onchange();e17['weather-dialog-done'].onclick();assert.equal(e17['weather-dialog'].open,false);
console.log('Compact rails, gear icon, bar-only countdown and detailed weather chart passed');

const w18=Weather16.dayWindow(H17,'2026-11-29',24);
assert.equal(w18.length,4);assert.match(Weather16.chart(w18,'2026-11-29T09:30'),/Сейчас 09:30/);
assert.match(Weather16.forecast(p16),/past_days=2/);assert.ok(!Weather16.chart(w18,'2026-12-01T09:30').includes('Сейчас'));
const v18=boot(),e18=v18.els;assert.ok(e18['game-select'].children.length>=40);e18['game-select'].value='tetris/';e18['game-open'].onclick();assert.equal(e18['game-dialog'].open,true);assert.equal(e18['game-frame'].src,'https://yugatn.github.io/YUGATNEO_GAME/tetris/');assert.match(e18['game-dialog-title'].textContent,/Tetris/);e18['game-close'].onclick();assert.equal(e18['game-dialog'].open,false);assert.equal(e18['game-frame'].src,'about:blank');assert.equal(boot('',v18.store).els['game-select'].value,'tetris/');
e18['game-select'].value='https://example.com';e18['game-open'].onclick();assert.equal(e18['game-dialog'].open,false);
assert.match(html,/#tools-panel #weather-details-open,#tools-panel #game-open\{width:100%;min-height:38px/);
console.log('Weather day timeline, current-time marker and existing game launcher passed');

const v19=boot(),e19=v19.els;assert.match(e19['weather-summary'].textContent,/Москва/);assert.equal(e19['weather-city'].value,'Москва');
const restored19=boot('',{'yugatneotime.calendar-clock.v2':JSON.stringify({name:'Берлин',zone:'Europe/Berlin',latitude:52.52,longitude:13.405}),'yugatneotime.calendar-weather.city.v16':JSON.stringify({name:'Москва',latitude:55.7558,longitude:37.6173})});
assert.match(restored19.els['weather-summary'].textContent,/Берлин/);assert.equal(restored19.els['weather-city'].value,'Берлин');assert.equal(JSON.parse(restored19.store['yugatneotime.calendar-weather.city.v16']).latitude,52.52);
restored19.els['custom-city'].value='Москва';restored19.els['zone-select'].value='Europe/Moscow';restored19.els['apply-zone'].onclick();assert.match(restored19.els['weather-summary'].textContent,/Москва/);assert.equal(JSON.parse(restored19.store['yugatneotime.calendar-clock.v2']).latitude,55.7558);
assert.match(html,/syncClockWeather\(\);\s*const GAME_CATALOG/);
console.log('Forecast initializes from saved clock city and changes with clock selection');

const timer20=vm.runInNewContext(s[1][2]+'\nClockTools');
assert.equal(timer20.remainingPercent({duration:10000,left:10000,end:null},1000),100);
assert.equal(timer20.remainingPercent({duration:10000,left:10000,end:11000},6000),50);
assert.equal(timer20.remainingPercent({duration:10000,left:5000,end:null},20000),50);
assert.equal(timer20.remainingPercent({duration:10000,left:10000,end:11000},12000),0);
assert.equal(timer20.remainingPercent({duration:10000,left:10000,end:11000},0),100);
const b20=boot(),e20=b20.els;assert.equal(e20['cd-progress-fill'].style.width,'100%');e20['cd-start'].onclick();assert.equal(e20['cd-progress'].attrs['data-state'],'running');e20['cd-reset'].onclick();assert.equal(e20['cd-progress'].attrs['data-state'],'ready');assert.equal(e20['cd-progress-fill'].style.width,'100%');
const mid20=timer20.blank();mid20.timer={duration:60000,left:15000,end:null};const paused20=boot('',{'yugatneotime.clock-tools.v1':JSON.stringify(mid20)});assert.equal(paused20.els['cd-progress-fill'].style.width,'25%');assert.equal(paused20.els['cd-progress'].attrs['data-state'],'paused');mid20.timer.left=0;const done20=boot('',{'yugatneotime.clock-tools.v1':JSON.stringify(mid20)});assert.equal(done20.els['cd-progress-fill'].style.width,'0%');
console.log('Countdown progress: start, pause, restore, reset, completion and ratio clamping passed');

const h21=boot('',{'yugatneotime.calendar-history.v7':JSON.stringify({RU:true,BY:true,UA:true})}),e21=h21.els;
e21['show-settings'].onclick();e21['pick-date'].value='1961-04-12';e21['pick-date'].onchange();assert.equal(e21['pick-date'].value,'1961-04-12');assert.equal(e21['balance-dialog'].open===true,false);assert.ok(e21['history-list'].children.some(x=>x.children.some(y=>String(y.textContent).includes('Первый полёт человека в космос'))));assert.ok(e21['history-list'].children.some(x=>x.children.some(y=>String(y.textContent).includes('лето 7469'))));
e21['pick-date'].value='2026-04-12';e21['pick-date'].onchange();assert.ok(!e21['history-list'].children.some(x=>x.children.some(y=>String(y.textContent).includes('Первый полёт человека в космос'))));
e21['history-mode'].value='both';e21['history-mode'].onchange();assert.ok(e21['history-list'].children.some(x=>x.children.some(y=>String(y.textContent).includes('годовщина'))));
e21['history-mode'].value='exact';e21['history-mode'].onchange();
e21['pick-date'].value='1242-04-12';e21['pick-date'].onchange();assert.equal(e21['pick-date'].value,'1242-04-12');assert.ok(e21['history-list'].children.some(x=>x.children.some(y=>String(y.textContent).includes('Ледовое побоище'))));
e21['pick-date'].value='0862-05-01';e21['pick-date'].onchange();assert.equal(e21['pick-date'].value,'0862-05-01');assert.ok(e21['history-list'].children.some(x=>x.children.some(y=>String(y.textContent).includes('точный день неизвестен'))));
assert.match(e21['history-year-open'].textContent,/862/);e21['history-year-open'].onclick();assert.equal(e21['history-reader'].open,true);e21['history-reader-settings'].onclick();assert.equal(e21['calendar-settings-dialog'].open,true);assert.equal(e21['history-controls'].open,true);
assert.equal(boot('',h21.store).els['history-mode'].value,'exact');
console.log('Historical date indexing, anniversary separation, era dates, early years and year-only records passed');

const history22Files=['1200','1700','1800','1900'],history22Data=Object.fromEntries(history22Files.map(c=>[c,JSON.parse(read('calendar/history/'+c+'.v1.json'))]));let history22Count=0;const history22Ids=new Set();for(const [c,j] of Object.entries(history22Data)){assert.equal(j.version,1);assert.equal(j.century,c);for(const e of j.events){assert.equal(e.length,6);assert.equal(e[0].slice(0,2),c.slice(0,2));assert.ok(e[0].length===4||C.valid(e[0]));assert.ok(e[4].startsWith('https://'));assert.ok(!history22Ids.has(e[0]+'|'+e[2]));history22Ids.add(e[0]+'|'+e[2]);history22Count++}}assert.equal(history22Count,18);
const history22Test=(async()=>{const requested=[],h=boot('',{'yugatneotime.calendar-history.v7':JSON.stringify({RU:true,BY:true,UA:true})},false,()=>true,async url=>{requested.push(url);const c=url.match(/history\/(\d{4})\.v1\.json/)?.[1];return {ok:!!history22Data[c],json:async()=>history22Data[c]}}),e=h.els;const contains=q=>e['history-list'].children.some(x=>x.children.some(y=>String(y.textContent).includes(q)));await Promise.resolve();await Promise.resolve();assert.equal(requested.length,0);e['pick-date'].value='1869-03-01';e['pick-date'].onchange();await new Promise(resolve=>setTimeout(resolve,0));assert.equal(requested.length,1);assert.match(requested[0],/1800/);assert.ok(contains('Таблица химических элементов Менделеева'));e['history-topic'].value='culture';e['history-topic'].onchange();assert.ok(!contains('Таблица химических элементов Менделеева'));e['history-topic'].value='all';e['history-topic'].onchange();assert.ok(contains('Таблица химических элементов Менделеева'));e['history-epoch'].value='1240-07-22';e['history-epoch'].onchange();await new Promise(resolve=>setTimeout(resolve,0));assert.ok(contains('Невская битва'));e['history-query'].value='Луноход';await e['history-search'].onclick();assert.ok(e['history-search-results'].children.some(x=>String(x.textContent).includes('Луноход-1')));assert.equal(requested.length,4);console.log('Historical shards, lazy loading, topic filtering, epoch navigation and search passed')})();history22Test.catch(e=>{console.error(e);process.exitCode=1});

const h23=boot('',{'yugatneotime.calendar-history.v7':JSON.stringify({RU:true,BY:true,UA:true})}),e23=h23.els;
const findYearDay=(e,d)=>e['year-grid'].children.flatMap(m=>m.children[1].children).find(b=>b.attrs['data-date']===d);
e23['year-mode'].onclick();assert.equal(e23['year-view'].hidden,false);assert.equal(e23['month-view'].hidden,true);assert.equal(e23['week-view'].hidden,true);assert.equal(e23['year-grid'].children.length,12);assert.equal(e23.period.textContent,'2026 год');assert.equal(e23['year-mode'].attrs['aria-pressed'],'true');assert.match(e23['year-era'].textContent,/7534 — 7535/);
assert.equal(e23['year-grid'].children.flatMap(m=>m.children[1].children).filter(b=>b.attrs['data-date']).length,365);assert.equal(boot('',h23.store).els['year-view'].hidden,false);
e23.prev.onclick();assert.equal(e23.period.textContent,'2025 год');e23.next.onclick();assert.equal(e23.period.textContent,'2026 год');
e23['pick-year'].value='1961';e23['go-year'].onclick();assert.equal(e23.period.textContent,'1961 год');const event23=findYearDay(e23,'1961-04-12');assert.match(event23.className,/year-exact/);assert.match(event23.attrs['aria-label'],/Первый полёт человека в космос/);event23.onclick();e23['day-popup-done'].onclick();assert.equal(e23['selected-day-tools'].hidden,false);e23['selected-day-full'].onclick();assert.equal(e23['history-reader'].open,true);e23['history-reader-done'].onclick();assert.equal(e23['pick-date'].value,'1961-04-12');assert.equal(e23['year-view'].hidden,false);assert.ok(e23['history-list'].children.some(x=>x.children.some(y=>String(y.textContent).includes('лето 7469'))));
e23['year-grid'].children[3].children[0].onclick();assert.equal(e23['month-view'].hidden,false);assert.equal(e23['pick-date'].value,'1961-04-01');
e23['pick-year'].value='2028';e23['go-year'].onclick();assert.ok(findYearDay(e23,'2028-02-29'));assert.equal(e23['year-grid'].children.flatMap(m=>m.children[1].children).filter(b=>b.attrs['data-date']).length,366);
e23['pick-year'].value='862';e23['go-year'].onclick();assert.equal(e23.period.textContent,'862 год');assert.equal(e23['year-history-context'].hidden,false);assert.ok(e23['year-context-list'].children.some(x=>x.children.some(y=>String(y.textContent).includes('Рюрика'))));
e23['history-mode'].value='off';e23['history-mode'].onchange();assert.equal(e23['year-history-context'].hidden,true);assert.ok(!findYearDay(e23,'0862-01-01').className.includes('year-exact'));
console.log('Annual view: twelve months, leap years, history markers, day and month navigation, era and persisted mode passed');
const year23Test=(async()=>{const requested=[],h=boot('',{'yugatneotime.calendar-history.v7':JSON.stringify({RU:true,BY:true,UA:true})},false,()=>true,async url=>{requested.push(url);const c=url.match(/history\/(\d{4})\.v1\.json/)?.[1];return {ok:!!history22Data[c],json:async()=>history22Data[c]}}),e=h.els;e['pick-year'].value='1869';e['go-year'].onclick();await new Promise(resolve=>setTimeout(resolve,0));assert.equal(requested.length,1);assert.match(requested[0],/1800/);assert.match(findYearDay(e,'1869-03-01').attrs['aria-label'],/Менделеева/);assert.match(findYearDay(e,'1869-03-01').className,/year-exact/);console.log('Annual historical dataset loading passed')})();year23Test.catch(e=>{console.error(e);process.exitCode=1});

const b24=boot(),e24=b24.els;assert.equal(e24['bottom-toggle'].attrs['aria-expanded'],'false');e24['bottom-toggle'].onclick();assert.equal(e24['bottom-toggle'].attrs['aria-expanded'],'true');assert.equal(e24['bottom-clip'].inert,false);assert.equal(boot('',b24.store).els['bottom-toggle'].attrs['aria-expanded'],'true');
e24['pythagoras-open'].onclick();assert.equal(e24['work-app-dialog'].open,true);assert.equal(e24['pythagoras-frame'].src,'https://yugatn.github.io/psy-tools/mini-apps/pythagoras/');assert.equal(e24['message-frame'].hidden,true);e24['work-app-close'].onclick();assert.equal(e24['work-app-dialog'].open,false);e24['message-open'].onclick();assert.equal(e24['message-frame'].src,'https://yugatn.github.io/psy-tools/mini-apps/message-builder/');assert.equal(e24['pythagoras-frame'].hidden,true);e24['work-app-close'].onclick();
e24['cloud-open'].onclick();assert.equal(e24['cloud-dialog'].open,true);assert.equal(e24['cloud-folder'].disabled,true);e24['cloud-settings'].onclick();assert.equal(e24['cloud-dialog'].open,false);assert.equal(e24['work-settings-dialog'].open,true);assert.ok(!e24['calendar-settings-dialog'].open);
e24['work-cloud-name'].value='Google Drive';e24['work-cloud-url'].value='https://drive.google.com/drive/folders/test';e24['work-mail-url'].value='test@example.com';e24['work-tg-url'].value='https://t.me/example';e24['work-save'].onclick();const work24=JSON.parse(b24.store['yugatneotime.calendar-work-links.v24']);assert.equal(work24.cloud,'https://drive.google.com/drive/folders/test');assert.equal(work24.mail,'mailto:test@example.com');assert.equal(work24.tg,'https://t.me/example');assert.equal(boot('',b24.store).els['cloud-open'].textContent,'☁ Google Drive');assert.equal(e24['cloud-folder'].disabled,false);
e24['work-cloud-url'].value='javascript:alert(1)';e24['work-save'].onclick();assert.equal(JSON.parse(b24.store['yugatneotime.calendar-work-links.v24']).cloud,work24.cloud);e24['work-cloud-url'].value='https://drive.google.com@evil.example/';e24['work-save'].onclick();assert.match(e24['work-status'].textContent,/Проверьте/);e24['work-cloud-url'].value=work24.cloud;e24['work-tg-url'].value='https://t.me.evil.example/example';e24['work-save'].onclick();assert.match(e24['work-status'].textContent,/Проверьте/);
e24['work-settings-done'].onclick();e24['cloud-open'].onclick();e24['cloud-files'].files=[{name:'notes.json'}];e24['cloud-files'].onchange();assert.equal(e24['cloud-file-info'].textContent,'notes.json');assert.match(e24['cloud-status'].textContent,/не отправляет/);e24['cloud-share'].onclick();assert.match(e24['cloud-status'].textContent,/недоступна/);e24['cloud-done'].onclick();assert.equal(e24['cloud-dialog'].open,false);
console.log('Bottom drawer, original app launcher, safe link persistence and cloud file fallback passed');

const b25=boot(),e25=b25.els;e25['work-settings-open'].onclick();assert.equal(e25['work-settings-dialog'].open,true);assert.ok(!e25['calendar-settings-dialog'].open);e25['work-settings-dialog'].oncancel({preventDefault(){}});assert.equal(e25['work-settings-dialog'].open,false);e25['show-settings'].onclick();assert.equal(e25['calendar-settings-dialog'].open,true);assert.equal(e25['work-settings-dialog'].open,false);e25['settings-done'].onclick();e25['mail-open'].onclick();assert.equal(e25['work-settings-dialog'].open,true);e25['work-settings-close'].onclick();e25['telegram-open'].onclick();assert.equal(e25['work-settings-dialog'].open,true);assert.ok(!e25['calendar-settings-dialog'].open);e25['work-settings-done'].onclick();
const settings25=html.slice(html.indexOf('<dialog id="calendar-settings-dialog"'),html.indexOf('</dialog>',html.indexOf('<dialog id="calendar-settings-dialog"')));assert.ok(!settings25.includes('id="work-cloud-url"'));assert.match(html,/<dialog id="work-settings-dialog"/);console.log('Separate work settings dialog, calendar settings and entry points passed');

const b26=boot(),e26=b26.els;
const rail26=html.slice(html.indexOf('id="clock-panel"'),html.indexOf('<aside id="utility-tray"'));assert.ok(rail26.indexOf('id="pythagoras-tools"')>rail26.indexOf('id="era-blocks"'));assert.match(rail26,/<button id="natal-open"[^>]*>[^<]*Натальная карта<\/button><\/div><\/section>/);
e26['natal-open'].onclick();assert.equal(e26['work-app-dialog'].open,true);assert.equal(e26['natal-frame'].src,'https://yugatn.github.io/psy-tools/mini-apps/natal-chart/');assert.equal(e26['natal-frame'].hidden,false);assert.equal(e26['pythagoras-frame'].hidden,true);assert.equal(e26['message-frame'].hidden,true);e26['work-app-close'].onclick();e26['pythagoras-open'].onclick();assert.equal(e26['natal-frame'].hidden,true);assert.equal(e26['pythagoras-frame'].hidden,false);e26['work-app-close'].onclick();e26['natal-open'].onclick();assert.equal(e26['natal-frame'].src,'https://yugatn.github.io/psy-tools/mini-apps/natal-chart/');assert.match(e26['work-app-caption'].textContent,/научной/);e26['work-app-close'].onclick();
console.log('Right rail bottom calculators and natal chart integration passed');

const m27=boot('',{},true),e27=m27.els;assert.equal(e27['three-mode'].attrs['aria-pressed'],'true');assert.equal(e27['schedule-inner'].attrs['data-days'],'3');assert.match(e27['view-settings'].textContent,/Вид: 3 дня/);assert.equal(e27['week-view'].hidden,false);assert.equal(e27['month-view'].hidden,true);
assert.equal(boot().els['month-mode'].attrs['aria-pressed'],'true');e27['view-settings'].onclick();assert.equal(e27['calendar-settings-dialog'].open,true);assert.equal(e27['view-settings'].attrs['aria-expanded'],'true');e27['year-mode'].onclick();e27['settings-done'].onclick();assert.equal(e27['view-settings'].attrs['aria-expanded'],'false');assert.equal(boot('',m27.store,true).els['year-mode'].attrs['aria-pressed'],'true');e27['remember-view'].checked=false;e27['remember-view'].onchange();assert.equal(boot('',m27.store,true).els['three-mode'].attrs['aria-pressed'],'true');assert.equal(boot('',m27.store).els['month-mode'].attrs['aria-pressed'],'true');
const bottom27=html.slice(html.indexOf('id="bottom-drawer"'),html.indexOf('<aside id="clock-rail"'));assert.ok(bottom27.includes('id="view-settings"'));assert.match(html,/#schedule-inner\[data-days="3"\]\{min-width:0;width:100%\}/);
console.log('Mobile initial three-day view, desktop month, saved mode, opt-out and persistent header chooser passed');

const p28={name:'Токио',latitude:35.6762,longitude:139.6503,zone:'Asia/Tokyo'},j28={...H17,timezone:'Asia/Tokyo',current:{temperature_2m:17,apparent_temperature:16,relative_humidity_2m:55,weather_code:0,wind_speed_10m:4}},time28=new Date(2026,10,29,9,30).getTime(),store28={'yugatneotime.calendar-clock.v2':JSON.stringify({...p16,zone:'Europe/Berlin'}),'yugatneotime.calendar-weather.cache.v16':JSON.stringify({place:p16,data:H17,savedAt:time28}),'yugatneotime.calendar-weather.local.v30':JSON.stringify(p28),'yugatneotime.calendar-weather.local-cache.v30':JSON.stringify({place:p28,data:j28,savedAt:time28})};
const b28=boot('',store28),e28=b28.els;assert.match(e28['weather-summary'].textContent,/Тест · 3°C/);assert.match(e28['weather-second-summary'].textContent,/Токио · 17°C/);assert.equal(e28['weather-second-days'].children.length,2);e28['weather-details-open'].onclick();assert.match(e28['weather-dialog-place'].textContent,/Токио \/ Тест/);assert.equal(e28['weather-second-dialog-days'].children.length,2);assert.equal(e28['weather-second-chart'].hidden,false);assert.equal(e28['weather-chart'].hidden,false);e28['weather-chart-period'].value='24';e28['weather-chart-period'].onchange();assert.equal(e28['weather-second-chart'].hidden,false);e28['weather-dialog-done'].onclick();
e28['custom-city'].value='Москва';e28['zone-select'].value='Europe/Moscow';e28['apply-zone'].onclick();assert.match(e28['weather-summary'].textContent,/Москва/);assert.match(e28['weather-second-summary'].textContent,/Токио · 17°C/);assert.equal(JSON.parse(b28.store['yugatneotime.calendar-weather.local.v30']).name,'Токио');assert.match(boot().els['weather-second-summary'].textContent,/не выбран/);
const b28wrong=boot('',{...store28,'yugatneotime.calendar-weather.local.v30':JSON.stringify({name:'Париж',latitude:48.8566,longitude:2.3522,zone:'Europe/Paris'})});assert.match(b28wrong.els['weather-second-summary'].textContent,/Париж/);assert.equal(b28wrong.els['weather-second-days'].children.length,0);
console.log('Dual city forecast: separate cache, independent city, two detailed charts and default city passed');



const loc30=boot(),l30=loc30.els;assert.match(l30['weather-second-summary'].textContent,/не выбран/);assert.equal(l30['weather-second-drawer'].open,true);l30['weather-local-locate'].onclick();assert.match(l30['weather-second-status'].textContent,/недоступна/);assert.match(l30['weather-summary'].textContent,/Москва/);
const geo30Test=(async()=>{let success,fail,calls=0;const b=boot('',{},false,()=>true,undefined,undefined,{geolocation:{getCurrentPosition:(s,f,o)=>{success=s;fail=f;calls++;assert.equal(o.enableHighAccuracy,false)}}});const e=b.els;assert.equal(calls,0);e['weather-local-locate'].onclick();assert.equal(calls,1);fail();assert.match(e['weather-second-status'].textContent,/не получено/);e['weather-local-locate'].onclick();await success({coords:{latitude:50.12345,longitude:8.67891}});const local=JSON.parse(b.store['yugatneotime.calendar-weather.local.v30']);assert.equal(local.latitude,50.12);assert.equal(local.longitude,8.68);assert.equal(local.source,'geo');assert.equal(JSON.parse(b.store['yugatneotime.calendar-weather.local-auto.v30']),true);assert.match(e['weather-summary'].textContent,/Москва/);assert.match(e['weather-second-summary'].textContent,/Текущее местоположение/);assert.ok(html.indexOf('id="weather-second-drawer"')<html.indexOf('id="weather-drawer"'));console.log('Local weather consent, denial, rounded coordinates and no arbitrary city passed')})();geo30Test.catch(e=>{console.error(e);process.exitCode=1});

const h31=boot('',{},true),e31=h31.els;assert.ok(!html.includes('id="app-header"'));assert.ok(!html.includes('id="header-drawer-toggle"'));assert.equal(e31['bottom-toggle'].textContent,'⌃ Меню · 3 дня');assert.equal(e31['bottom-clip'].inert,true);e31['bottom-toggle'].onclick();assert.equal(e31['bottom-clip'].inert,false);assert.equal(e31['bottom-toggle'].textContent,'⌄ Меню · 3 дня');e31['view-settings'].onclick();assert.equal(e31['calendar-settings-dialog'].open,true);e31['year-mode'].onclick();e31['settings-done'].onclick();assert.equal(e31['bottom-toggle'].textContent,'⌄ Меню · Год');e31['show-settings'].onclick();assert.equal(e31['calendar-settings-dialog'].open,true);e31['settings-done'].onclick();e31['work-settings-open'].onclick();assert.equal(e31['work-settings-dialog'].open,true);assert.equal(e31['calendar-settings-dialog'].open,false);e31['work-settings-done'].onclick();e31['show-agenda'].onclick();assert.equal(e31['agenda'].hidden,false);e31['show-timers'].onclick();assert.equal(e31['priority-panel'].hidden,false);e31['close-tray'].onclick();e31['bottom-toggle'].onclick();assert.equal(boot('',h31.store,true).els['bottom-toggle'].textContent,'⌃ Меню · Год');e31['fx-drawer-toggle'].onclick();assert.equal(e31['bottom-toggle'].attrs['aria-expanded'],'false');assert.equal(e31['fx-drawer-toggle'].attrs['aria-expanded'],'true');
for(const id of ['view-settings','show-settings','show-agenda','show-timers','work-settings-open','message-open','cloud-open','workspace-status'])assert.ok(bottom27.includes('id="'+id+'"'));
console.log('Unified bottom menu, removed top header, independent settings, modes and FX drawer passed');

const b32=boot(),e32=b32.els;const right32=html.slice(html.indexOf('id="clock-panel"'),html.indexOf('<aside id="utility-tray"'));assert.ok(right32.includes('id="clock-tools-v5"'));assert.ok(right32.indexOf('id="world-clock-v2"')<right32.indexOf('id="clock-tools-v5"'));assert.ok(right32.indexOf('id="clock-tools-v5"')<right32.indexOf('id="era-blocks"'));for(const id of ['sw-value','cd-value','alarm-list','cd-progress','sound-test'])assert.ok(right32.includes('id="'+id+'"'));e32['sw-start'].onclick();assert.equal(e32['sw-summary'].textContent,'00:00:00');e32['sw-reset'].onclick();assert.equal(e32['sw-summary'].textContent,'');e32['preset-25'].onclick();e32['cd-start'].onclick();assert.equal(e32['cd-summary'].textContent,'00:25:00');assert.equal(e32['cd-progress-fill'].style.width,'100%');assert.equal(boot('',b32.store).els['cd-summary'].textContent,'00:25:00');assert.match(html,/function fastDigits\(\)\{if\(!document.hidden&&!clockClosed&&!timerOnly\)/);
console.log('Right rail time tools, running summaries, preserved countdown and visibility passed');

assert.match(html,/:root\{color-scheme:dark;--bg:#000000;--panel:#080808;--line:#28623b/);assert.match(html,/--grid-line:#347c45/);assert.match(html,/#calendar-workspace,#tools-rail,#clock-rail\{background:#000\}/);assert.match(html,/\.mint\{background:#255640/);assert.match(html,/\.history-chip\.history-exact\{background:#57452a/);assert.match(html,/name="theme-color" content="#000000"/);console.log('Black and green calendar theme preserves note colors and translucent editor');

const b34=boot('',{'yugatneotime.calendar-history.v7':JSON.stringify({RU:true,BY:true,UA:true})}),e34=b34.els;assert.equal(e34['year-quick-nav'].hidden,true);e34['year-mode'].onclick();assert.equal(e34['year-quick-nav'].hidden,false);assert.equal(e34['year-quick-input'].value,'2026');assert.equal(e34.today.textContent,'Сегодня');assert.equal(e34.prev.attrs['aria-label'],'Предыдущий год');e34['year-back-ten'].onclick();assert.equal(e34.period.textContent,'2016 год');e34.prev.onclick();assert.equal(e34['year-quick-input'].value,'2015');e34['year-forward-ten'].onclick();assert.equal(e34.period.textContent,'2025 год');e34['year-quick-input'].value='1961';e34['year-quick-go'].onclick();assert.equal(e34['pick-date'].value,'1961-01-01');assert.match(findYearDay(e34,'1961-04-12').className,/year-exact/);e34['year-quick-input'].value='1242';e34['year-quick-input'].onkeydown({key:'Enter',preventDefault(){}});assert.equal(e34.period.textContent,'1242 год');e34['year-quick-input'].value='799';e34['year-quick-go'].onclick();assert.equal(e34.period.textContent,'1242 год');assert.equal(e34['year-nav-error'].hidden,false);e34['year-quick-input'].value='';e34['year-quick-go'].onclick();assert.equal(e34.period.textContent,'1242 год');e34['year-quick-input'].value='805';e34['year-quick-go'].onclick();e34['year-back-ten'].onclick();assert.equal(e34.period.textContent,'800 год');assert.equal(e34.prev.disabled,true);assert.equal(e34['year-back-ten'].disabled,true);e34['year-quick-input'].value='2398';e34['year-quick-go'].onclick();e34['year-forward-ten'].onclick();assert.equal(e34.period.textContent,'2400 год');assert.equal(e34.next.disabled,true);assert.equal(e34['year-forward-ten'].disabled,true);e34.today.onclick();assert.equal(e34.period.textContent,'2026 год');assert.equal(e34['year-nav-error'].hidden,true);assert.equal(e34['year-view'].scrollTop,0);e34['pick-date'].value='2024-02-29';e34['pick-date'].onchange();e34.next.onclick();assert.equal(e34['pick-date'].value,'2025-02-28');e34['month-mode'].onclick();assert.equal(e34['year-quick-nav'].hidden,true);assert.equal(e34.today.textContent,'Сегодня');assert.equal(e34.prev.disabled,false);
const mobile34=boot('',{},true).els;mobile34['year-mode'].onclick();assert.equal(mobile34['year-quick-nav'].hidden,false);assert.match(html,/id="period-heading"/);console.log('Direct year input, decade and single-year navigation, leap dates, bounds and mobile visibility passed');

const b35=boot('',{'yugatneotime.calendar-history.v7':JSON.stringify({RU:true,BY:true,UA:true})}),e35=b35.els;e35['year-mode'].onclick();if(e35['tools-toggle'].attrs['aria-expanded']==='true')e35['tools-toggle'].onclick();if(e35['clock-toggle'].attrs['aria-expanded']==='true')e35['clock-toggle'].onclick();assert.ok(b35.body.classes.has('tools-closed'));assert.ok(b35.body.classes.has('clocks-closed'));assert.equal(e35['year-grid'].children.length,12);assert.ok(e35['year-grid'].children.every(m=>m.children[1].children.length===49));assert.match(e35['year-grid'].children[0].children[0].attrs['aria-label'],/январь/i);assert.match(e35['year-grid'].children[5].children[0].attrs['aria-label'],/июнь/i);assert.match(e35['year-grid'].children[6].children[0].attrs['aria-label'],/июль/i);assert.match(e35['year-grid'].children[11].children[0].attrs['aria-label'],/декабрь/i);assert.match(html,/@container annual-calendar \(min-width:560px\)\{\s*#year-grid\{grid-template-columns:repeat\(6,minmax\(0,1fr\)\)/);assert.match(html,/@container annual-calendar \(min-width:840px\)/);assert.match(html,/grid-template-rows:16px repeat\(6,var\(--year-cell\)\)/);assert.match(html,/@container annual-calendar \(min-width:500px\)/);e35['year-quick-input'].value='1961';e35['year-quick-go'].onclick();assert.match(findYearDay(e35,'1961-04-12').className,/year-exact/);assert.equal(e35['year-grid'].children.length,12);
console.log('Annual symmetry: ordered 12 months, six equal week rows, responsive six-column rule and preserved history passed');

const b36=boot('',{'yugatneotime.calendar-history.v7':JSON.stringify({RU:true,BY:true,UA:true})}),e36=b36.els;e36['year-mode'].onclick();e36['year-quick-input'].value='1961';e36['year-quick-go'].onclick();
for(const [left,right] of [[false,false],[true,false],[false,true],[true,true]]){if((e36['tools-toggle'].attrs['aria-expanded']==='true')!==left)e36['tools-toggle'].onclick();if((e36['clock-toggle'].attrs['aria-expanded']==='true')!==right)e36['clock-toggle'].onclick();assert.equal(e36['tools-toggle'].attrs['aria-expanded'],String(left));assert.equal(e36['clock-toggle'].attrs['aria-expanded'],String(right));assert.equal(e36['year-grid'].children.length,12);assert.ok(e36['year-grid'].children.every(m=>m.children[1].children.length===49));assert.match(findYearDay(e36,'1961-04-12').className,/year-exact/)}
assert.match(html,/@container annual-calendar \(min-width:560px\)\{\s*#year-grid\{grid-template-columns:repeat\(6,minmax\(0,1fr\)\)/);assert.ok(!html.includes('body.tools-closed.clocks-closed #year-grid'));assert.match(html,/@container annual-calendar \(min-width:840px\)/);console.log('Annual grid independent of rail state, compact six-column layout and preserved dates passed');

const free=boot(),fe=free.els,freeKey='yugatneotime.calendar.free-text-notes.v1';
assert.equal(fe['tools-toggle'].attrs['aria-expanded'],'false');
fe['free-notes-quick'].onclick();
assert.equal(fe['tools-toggle'].attrs['aria-expanded'],'true');
assert.equal(fe['free-notes-drawer'].open,true);
assert.equal(fe['tools-panel'].scrollTop,0);
assert.equal(fe['free-notes-editor'].hidden,false);
assert.equal(fe['free-notes-text'].disabled,false);
assert.equal(free.store[freeKey],undefined);
fe['free-notes-title'].value='Идея';
fe['free-notes-title'].dispatch('input');
fe['free-notes-text'].value='Текст без даты';
fe['free-notes-text'].dispatch('input');
const firstFree=JSON.parse(free.store[freeKey])[0];
assert.equal(firstFree.title,'Идея');
assert.equal(firstFree.text,'Текст без даты');
assert.equal(free.store['yugatneotime.calendar-notes.v1'],undefined);
fe['free-notes-add'].onclick();
assert.equal(fe['free-notes-text'].value,'');
assert.equal(JSON.parse(free.store[freeKey]).length,1);
fe['free-notes-text'].value='Вторая запись';
fe['free-notes-text'].dispatch('input');
const freshFree=boot('',free.store).els;
assert.equal(freshFree['free-notes-text'].value,'Вторая запись');
freshFree['free-notes-list'].value=firstFree.id;freshFree['free-notes-list'].onchange();
assert.equal(freshFree['free-notes-title'].value,'Идея');
freshFree['free-notes-delete'].onclick();assert.equal(JSON.parse(free.store[freeKey]).length,1);
const brokenFree=boot('',{[freeKey]:'{bad'});
assert.equal(brokenFree.els['free-notes-add'].disabled,true);
assert.equal(brokenFree.store[freeKey],'{bad');
assert.match(html,/id="free-notes-drawer" open/);
assert.match(html,/id="free-notes-quick"/);
assert.match(html,/<textarea id="free-notes-text"/);
assert.ok(!html.includes('id="free-notes-editor" hidden'));
console.log('Independent text notes: visible rail shortcut, CRUD, autosave, reload, timestamp ties and damaged-storage protection passed');

const leftPrefsKey='yugatneotime.calendar.left-groups.v41',leftPref=boot(),lp=leftPref.els;
const groupIds=['left-balance-drawer','games-drawer','calc-panel','left-units-drawer','left-fx-drawer'];
for(const id of groupIds){
 assert.match(html,new RegExp('<details id="'+id+'"'));
 lp[id].open=true;lp[id].dispatch('toggle');
 assert.equal(JSON.parse(leftPref.store[leftPrefsKey])[id],true);
}
let restoredLeft=boot('',leftPref.store).els;
for(const id of groupIds)assert.equal(restoredLeft[id].open,true);
restoredLeft['calc-panel'].open=false;restoredLeft['calc-panel'].dispatch('toggle');
assert.equal(boot('',leftPref.store).els['calc-panel'].open,false);
assert.equal(boot('',{[leftPrefsKey]:'{bad'}).els['free-notes-editor'].hidden,false);
assert.match(html,/<section id="tools-panel" class="panel"><div id="free-notes"/);
console.log('Compact left tool groups: persisted expansion, independent notes and invalid preferences passed');

const dateBoot=boot(),de=dateBoot.els,clockKey42='yugatneotime.clock-tools.v1';
de['cd-selected'].onclick();assert.ok(timer20.parseLocal(de['cd-target'].value)>new Date(2026,10,29,9,50).getTime());
de['cd-target'].value='2026-11-30T12:30';de['cd-target'].onchange();de['cd-start'].onclick();
const deadline42=new Date(2026,10,30,12,30).getTime();
assert.equal(JSON.parse(dateBoot.store[clockKey42]).timer.end,deadline42);
assert.equal(JSON.parse(dateBoot.store[clockKey42]).timer.target,deadline42);
const restored42=boot('',dateBoot.store).els;assert.equal(restored42['cd-target'].value,'2026-11-30T12:30:00');
restored42['cd-start'].onclick();assert.equal(JSON.parse(dateBoot.store[clockKey42]).timer.end,null);
restored42['cd-start'].onclick();assert.equal(JSON.parse(dateBoot.store[clockKey42]).timer.end,deadline42);
restored42['cd-target'].value='2026-11-28T12:30';restored42['cd-until'].onclick();assert.equal(restored42['cd-date-status'].attrs['data-error'],'true');assert.equal(JSON.parse(dateBoot.store[clockKey42]).timer.end,deadline42);
assert.ok(Number.isNaN(timer20.parseLocal('2026-02-30T10:00')));
assert.ok(Number.isNaN(timer20.parseLocal('2026-11-29T25:00')));
restored42['cd-reset'].onclick();assert.equal(JSON.parse(dateBoot.store[clockKey42]).timer.target,undefined);
const noteTimer42=boot(),nt=noteTimer42.els,nk42='yugatneotime.calendar.free-text-notes.v1';
nt['free-notes-text'].value='Таймер заметки';nt['free-notes-text'].dispatch('input');
nt['free-notes-target'].value='2026-11-30T12:30';nt['free-notes-timer-start'].onclick();
assert.equal(JSON.parse(noteTimer42.store[nk42])[0].timerAt,deadline42);
nt['free-notes-title'].value='Срок';nt['free-notes-title'].dispatch('input');
assert.equal(JSON.parse(noteTimer42.store[nk42])[0].timerAt,deadline42);
nt['free-notes-add'].onclick();nt['free-notes-text'].value='Другая';nt['free-notes-text'].dispatch('input');
nt['free-notes-target'].value='2026-12-01T12:30';nt['free-notes-timer-start'].onclick();assert.equal(JSON.parse(noteTimer42.store[nk42]).length,2);
const ntReload=boot('',noteTimer42.store).els;
assert.equal(ntReload['free-notes-target'].value,'2026-12-01T12:30:00');assert.match(ntReload['free-notes-timer-count'].textContent,/2/);
ntReload['free-notes-timer-clear'].onclick();assert.equal(JSON.parse(noteTimer42.store[nk42])[1].timerAt,undefined);
const dueNote42={id:'due-note',title:'Срок',text:'',updated:1,timerAt:new Date(2026,10,29,9,49).getTime(),timerDone:false},dueStore42={[nk42]:JSON.stringify([dueNote42])};
const due42=boot('',dueStore42);assert.equal(JSON.parse(dueStore42[nk42])[0].timerDone,true);assert.match(due42.els['free-notes-timer-value'].textContent,/Срок наступил/);assert.equal(JSON.parse(dueStore42[clockKey42]).signals.length,1);boot('',dueStore42);assert.equal(JSON.parse(dueStore42[clockKey42]).signals.length,1);
console.log('Exact date countdown: local validation, current day, restart, restored deadline; independent note timers, persistence and completion passed');

const today43=boot(),te43=today43.els;
for(const mode of ['year','month','week','three','day']){
 te43[mode+'-mode'].onclick();te43.prev.onclick();
 assert.notEqual(te43['pick-date'].value,'2026-11-29');
 te43.today.onclick();
 assert.equal(te43['pick-date'].value,'2026-11-29');
 assert.equal(te43[mode+'-mode'].attrs['aria-pressed'],'true');
 assert.equal(te43.today.textContent,'Сегодня');
 assert.equal(te43.today.attrs['data-current'],'true');
 if(['week','three','day'].includes(mode))assert.equal(te43['week-scroll'].scrollTop,384);
}
assert.match(html,/<button id="today" type="button"/);
assert.match(html,/#calendar-workspace #today\{background:var\(--accent\)/);
console.log('Today shortcut: all five views, exact local date, schedule scroll and unchanged view mode passed');

const picker44=boot(),pe44=picker44.els;
pe44['cd-picker-open'].onclick();assert.equal(pe44['cd-picker-dialog'].open,true);
assert.equal(pe44['cd-picker-grid'].children.length,49);
const pick44=d=>pe44['cd-picker-grid'].children.find(x=>x.attrs['data-date']===d);
assert.equal(pick44('2026-11-28').disabled,true);
assert.equal(pick44('2026-11-29').attrs['aria-current'],'date');
pe44['cd-picker-next'].onclick();assert.equal(pe44['cd-picker-month'].value,'12');
pick44('2026-12-15').onclick();pe44['cd-picker-h'].value='14';pe44['cd-picker-m'].value='25';pe44['cd-picker-s'].value='30';pe44['cd-picker-s'].oninput();
assert.equal(pe44['cd-picker-apply'].disabled,false);pe44['cd-picker-apply'].onclick();
assert.equal(pe44['cd-picker-dialog'].open,false);assert.equal(pe44['cd-target'].value,'2026-12-15T14:25:30');
pe44['cd-until'].onclick();assert.equal(JSON.parse(picker44.store[clockKey42]).timer.target,new Date(2026,11,15,14,25,30).getTime());
pe44['cd-picker-open'].onclick();assert.equal(pick44('2026-12-15').attrs['aria-pressed'],'true');pe44['cd-picker-h'].value='25';pe44['cd-picker-h'].oninput();assert.equal(pe44['cd-picker-apply'].disabled,true);pe44['cd-picker-cancel'].onclick();assert.equal(pe44['cd-target'].value,'2026-12-15T14:25:30');
assert.match(html,/<input id="cd-target" type="hidden">/);
assert.match(html,/#cd-picker-grid\{display:grid;grid-template-columns:repeat\(7,minmax\(0,1fr\)\)/);
assert.ok(html.indexOf('id="cd-picker-dialog"')>html.indexOf('id="clock-rail"'));
console.log('Standalone countdown date picker: 7-column grid, future dates, time validation, apply/cancel and correct deadline passed');

const history45=boot('',{'yugatneotime.calendar-history.v7':JSON.stringify({RU:true,BY:true,UA:true})}),he45=history45.els;he45['year-mode'].onclick();he45['year-quick-input'].value='1864';he45['year-quick-go'].onclick();
assert.match(findYearDay(he45,'1864-01-13').className,/year-exact/);assert.match(findYearDay(he45,'1864-12-02').className,/year-exact/);
findYearDay(he45,'1864-12-02').onclick();he45['day-popup-done'].onclick();he45['selected-day-full'].onclick();assert.equal(he45['history-reader'].open,true);
assert.ok(he45['history-reader-list'].children.some(x=>x.children.some(y=>y.textContent==='Судебная реформа')));
he45['history-reader-year'].onclick();assert.ok(he45['history-reader-list'].children.some(x=>x.children.some(y=>y.textContent==='Земская реформа')));
he45['history-reader-next'].onclick();assert.equal(he45['pick-date'].value,'1865-01-01');he45['history-reader-prev'].onclick();assert.equal(he45['pick-date'].value,'1864-01-01');
he45['history-reader-notes'].onclick();assert.equal(he45['history-reader'].open,false);assert.equal(he45['agenda'].hidden,false);
assert.equal(history45.store['yugatneotime.calendar-notes.v1'],undefined);
console.log('Independent historical reader, daily and annual chronology, year navigation and personal note isolation passed');

const study46=boot('',{'yugatneotime.calendar-history.v7':JSON.stringify({RU:true,BY:true,UA:true})}),se46=study46.els;
se46['year-mode'].onclick();se46['year-quick-input'].value='1897';se46['year-quick-go'].onclick();
assert.match(findYearDay(se46,'1897-02-09').className,/year-exact/);
findYearDay(se46,'1897-02-09').onclick();se46['day-popup-done'].onclick();se46['selected-day-full'].onclick();
assert.ok(se46['history-reader-list'].children.some(x=>x.children.some(y=>y.textContent==='Первая всеобщая перепись населения Российской империи')));
const study46Test=(async()=>{await se46['history-event-next'].onclick();assert.equal(se46['pick-date'].value,'1898-10-26');await se46['history-event-prev'].onclick();assert.equal(se46['pick-date'].value,'1897-02-09');se46['history-reader-year-input'].value='1924';se46['history-reader-go'].onclick();assert.equal(se46['pick-date'].value,'1924-01-01');assert.ok(se46['history-reader-list'].children.some(x=>x.children.some(y=>String(y.textContent).includes('31.01.1924'))));se46['history-reader-current'].onclick();assert.equal(se46['pick-date'].value,'2026-11-29');assert.equal(se46['year-mode'].attrs['aria-pressed'],'true');console.log('History study navigation: skip empty dates, exact constitution date, direct year and today passed')})();study46Test.catch(e=>{console.error(e);process.exitCode=1});

const modern47=boot('',{'yugatneotime.calendar-history.v7':JSON.stringify({RU:true,BY:true,UA:true})}),me47=modern47.els;
me47['year-mode'].onclick();me47['year-quick-input'].value='1991';me47['year-quick-go'].onclick();
assert.match(findYearDay(me47,'1991-12-26').className,/year-exact/);
findYearDay(me47,'1991-12-26').onclick();me47['day-popup-done'].onclick();me47['selected-day-full'].onclick();
assert.ok(me47['history-reader-list'].children.some(x=>x.children.some(y=>String(y.textContent).includes('Распад СССР'))));
me47['history-reader-year'].onclick();assert.ok(me47['history-reader-list'].children.some(x=>x.children.some(y=>String(y.textContent).includes('25.12.1991'))));
me47['history-reader-year-input'].value='2022';me47['history-reader-go'].onclick();
assert.match(findYearDay(me47,'2022-04-06').className,/year-exact/);assert.match(findYearDay(me47,'2022-02-24').className,/year-exact/);
me47['history-reader-done'].onclick();findYearDay(me47,'2022-04-06').onclick();me47['day-popup-done'].onclick();me47['selected-day-full'].onclick();assert.ok(me47['history-reader-list'].children.some(x=>x.children.some(y=>y.textContent==='Смерть Владимира Жириновского')));
me47['history-reader-settings'].onclick();me47['history-topic'].value='biography';me47['history-topic'].onchange();
assert.match(findYearDay(me47,'2022-04-06').className,/year-exact/);assert.ok(!findYearDay(me47,'2022-02-24').className.includes('year-exact'));
const data47=JSON.parse(html.match(/const HISTORY_MODERN=(.*?);\n/)[1]);assert.equal(data47.length,31);assert.equal(new Set(data47.map(e=>e[0]+'|'+e[2])).size,31);for(const e of data47){assert.ok(e[0].length===4||C.valid(e[0]));assert.ok(e[4].startsWith('https://'))}
console.log('Modern history: USSR dissolution, public figures, conflict chronology, thematic filters and dataset integrity passed');

const side48=boot('',{'yugatneotime.calendar-history.v7':JSON.stringify({RU:true,BY:true,UA:true})}),si48=side48.els;
si48['year-mode'].onclick();si48['year-quick-input'].value='1986';si48['year-quick-go'].onclick();
findYearDay(si48,'1986-04-26').onclick();si48['day-popup-done'].onclick();assert.equal(si48['selected-day-tools'].hidden,false);assert.equal(si48['tools-toggle'].attrs['aria-expanded'],'false');assert.notEqual(si48['history-reader'].open,true);
assert.ok(si48['selected-day-content'].children.some(x=>x.children.some(y=>y.textContent==='Чернобыльская катастрофа')));
si48['selected-day-next'].onclick();assert.equal(si48['pick-date'].value,'1986-04-27');si48['selected-day-prev'].onclick();assert.equal(si48['pick-date'].value,'1986-04-26');
si48['selected-day-notes'].onclick();assert.match(si48['selected-day-content'].children[0].textContent,/нет личных заметок/);
si48['selected-day-add'].onclick();si48['note-title'].value='Моя запись';si48['note-text'].value='Личный текст';si48['all-day'].checked=true;si48['note-form'].onsubmit({preventDefault(){}});
assert.ok(si48['selected-day-content'].children.some(x=>x.children.some(y=>y.textContent==='Личный текст')));
si48['selected-day-history'].onclick();assert.ok(si48['selected-day-content'].children.some(x=>x.children.some(y=>y.textContent==='Чернобыльская катастрофа')));
si48['selected-day-full'].onclick();assert.equal(si48['history-reader'].open,true);si48['history-reader-done'].onclick();
si48['selected-day-hide'].onclick();assert.equal(si48['selected-day-tools'].hidden,true);si48['selected-day-quick'].onclick();assert.equal(si48['selected-day-tools'].hidden,false);
console.log('Selected day sidebar: history and personal notes separated, date navigation, add note, full history and quick access passed');

const skip49=boot('',{'yugatneotime.calendar-history.v7':JSON.stringify({RU:true,BY:true,UA:true})}),sk49=skip49.els;
sk49['year-mode'].onclick();sk49['year-quick-input'].value='1985';sk49['year-quick-go'].onclick();
findYearDay(sk49,'1985-03-11').onclick();sk49['day-popup-done'].onclick();
assert.ok(sk49['selected-day-content'].children.some(x=>x.children.some(y=>y.textContent==='Избрание Михаила Горбачёва генеральным секретарём')));
const skip49test=(async()=>{await sk49['selected-day-event-next'].onclick();assert.equal(sk49['pick-date'].value,'1986-04-26');await sk49['selected-day-event-prev'].onclick();assert.equal(sk49['pick-date'].value,'1985-03-11');sk49['selected-day-topic'].value='science';sk49['selected-day-topic'].onchange();assert.equal(sk49['history-topic'].value,'science');await sk49['selected-day-event-prev'].onclick();assert.equal(sk49['pick-date'].value,'1975-07-17');sk49['selected-day-notes'].onclick();assert.equal(sk49['selected-day-event-nav'].hidden,true);assert.equal(sk49['selected-day-topic-wrap'].hidden,true);assert.notEqual(sk49['history-reader'].open,true);console.log('Sidebar chronological skipping, topical filter, independent notes and additional sourced events passed')})();skip49test.catch(e=>{console.error(e);process.exitCode=1});

const search50=boot('',{'yugatneotime.calendar-history.v7':JSON.stringify({RU:true,BY:true,UA:true})}),ss50=search50.els;
ss50['selected-day-quick'].onclick();ss50['selected-day-history'].onclick();
const search50test=(async()=>{ss50['selected-day-search-input'].value='либерализация цен';await ss50['selected-day-search-go'].onclick();const hit=ss50['selected-day-search-results'].children.find(x=>x.textContent.includes('02.01.1992'));assert.ok(hit);hit.onclick();assert.equal(ss50['pick-date'].value,'1992-01-02');assert.ok(ss50['selected-day-content'].children.some(x=>x.children.some(y=>y.textContent==='Либерализация цен')));ss50['selected-day-search-input'].value='Горбачев';await ss50['selected-day-search-go'].onclick();assert.ok(ss50['selected-day-search-results'].children.some(x=>x.textContent.includes('Горбачёва')));ss50['selected-day-search-input'].value='09.02.1897';await ss50['selected-day-search-go'].onclick();assert.ok(ss50['selected-day-search-results'].children.some(x=>x.textContent.includes('перепись')));ss50['selected-day-notes'].onclick();assert.equal(ss50['selected-day-search-drawer'].hidden,true);console.log('Sidebar history search: words, ё/е, date format, direct navigation and notes isolation passed')})();search50test.catch(e=>{console.error(e);process.exitCode=1});
const data50=JSON.parse(html.match(/const HISTORY_STUDY_50=(.*?);\n/)[1]);assert.equal(data50.length,14);for(const e of data50){assert.ok(C.valid(e[0]));assert.ok(e[4].startsWith('https://'))}

const fav51=boot('',{'yugatneotime.calendar-history.v7':JSON.stringify({RU:true,BY:true,UA:true})}),fe51=fav51.els;
fe51['year-mode'].onclick();fe51['year-quick-input'].value='1852';fe51['year-quick-go'].onclick();findYearDay(fe51,'1852-02-17').onclick();fe51['day-popup-done'].onclick();
const fc51=fe51['selected-day-content'].children.find(x=>x.children.some(y=>y.textContent==='Открытие Нового Эрмитажа'));assert.ok(fc51);fc51.children.find(x=>x.className==='history-favorite-btn').onclick();
assert.equal(fe51['history-favorites-count'].textContent,'1');assert.equal(JSON.parse(fav51.store['yugatneotime.calendar-history-favorites.v51']).length,1);
const fr51=boot('',fav51.store).els;fr51['selected-day-quick'].onclick();fr51['selected-day-history'].onclick();assert.equal(fr51['history-favorites-count'].textContent,'1');fr51['history-favorites-list'].children[0].children[0].onclick();assert.equal(fr51['pick-date'].value,'1852-02-17');fr51['history-favorites-list'].children[0].children[1].onclick();assert.equal(fr51['history-favorites-count'].textContent,'0');
const fd51=boot('',{'yugatneotime.calendar-history-favorites.v51':'{broken'}),fde51=fd51.els;fde51['selected-day-quick'].onclick();fde51['selected-day-history'].onclick();assert.match(fde51['history-favorites-list'].children[0].textContent,/не удалось/i);assert.equal(fd51.store['yugatneotime.calendar-history-favorites.v51'],'{broken');
const d51=JSON.parse(html.match(/const HISTORY_STUDY_51=(.*?);\n/)[1]);assert.equal(d51.length,7);for(const e of d51)assert.ok(e[0].length===4||C.valid(e[0]));
console.log('History favorites: save, restore, jump, remove, damaged-storage protection and verified dataset passed');

const study52=boot('',{'yugatneotime.calendar-history.v7':JSON.stringify({RU:true,BY:true,UA:true})}),st52=study52.els;
st52['year-mode'].onclick();st52['year-quick-input'].value='1961';st52['year-quick-go'].onclick();findYearDay(st52,'1961-04-12').onclick();st52['day-popup-done'].onclick();
const card52=st52['selected-day-content'].children.find(x=>x.children.some(y=>y.textContent==='Первый полёт человека в космос'));
card52.children.find(x=>x.className==='history-study-btn').onclick();
assert.equal(st52['history-study-summary'].textContent,'1');assert.equal(JSON.parse(study52.store['yugatneotime.calendar-history-studied.v52']).length,1);
const restored52=boot('',study52.store).els;restored52['selected-day-quick'].onclick();restored52['selected-day-history'].onclick();assert.equal(restored52['history-study-summary'].textContent,'1');
const quiz52test=(async()=>{st52['history-study-scope'].value='studied';await st52['history-quiz-start'].onclick();assert.equal(st52['history-quiz-dialog'].open,true);assert.match(st52['history-quiz-question'].textContent,/Первый полёт человека/);const options=st52['history-quiz-answers'].children;assert.equal(options.length,4);assert.equal(new Set(options.map(x=>x.textContent)).size,4);options.find(x=>x.textContent==='1961').onclick();assert.equal(st52['history-quiz-feedback'].textContent,'Верно!');assert.ok(options.every(x=>x.disabled));st52['history-quiz-next'].onclick();assert.match(st52['history-quiz-question'].textContent,/1 из 1/);assert.equal(st52['history-study-summary'].textContent,'1');st52['history-quiz-done'].onclick();assert.equal(st52['history-quiz-dialog'].open,false);st52['selected-day-notes'].onclick();assert.equal(st52['history-study-drawer'].hidden,true);console.log('History study: persistence, epoch counts, unique quiz answers, scoring and note isolation passed')})();quiz52test.catch(e=>{console.error(e);process.exitCode=1});

const review53=boot('',{'yugatneotime.calendar-history.v7':JSON.stringify({RU:true,BY:true,UA:true}),'yugatneotime.calendar-history-studied.v52':JSON.stringify(['1961-04-12|первый полёт человека в космос'])}),rv53=review53.els;
rv53['selected-day-quick'].onclick();rv53['selected-day-history'].onclick();assert.match(rv53['history-review-summary'].textContent,/К повторению: 1/);
const review53test=(async()=>{await rv53['history-review-due'].onclick();assert.equal(rv53['history-quiz-dialog'].open,true);assert.match(rv53['history-quiz-question'].textContent,/Первый полёт/);rv53['history-quiz-answers'].children.find(x=>x.textContent!=='1961').onclick();const k='yugatneotime.calendar-history-review.v53';let r=JSON.parse(review53.store[k])[0][1];assert.equal(r.mistake,true);assert.equal(r.due,'2026-11-29');assert.match(rv53['history-review-summary'].textContent,/Ошибки: 1/);rv53['history-quiz-done'].onclick();
const again=boot('',review53.store).els;again['selected-day-quick'].onclick();again['selected-day-history'].onclick();assert.match(again['history-review-summary'].textContent,/Ошибки: 1/);await again['history-review-mistakes'].onclick();again['history-quiz-answers'].children.find(x=>x.textContent==='1961').onclick();r=JSON.parse(review53.store[k])[0][1];assert.deepEqual(r,{stage:1,due:'2026-11-30',mistake:false});assert.match(again['history-review-summary'].textContent,/К повторению: 0 · Ошибки: 0/);again['history-quiz-done'].onclick();await again['history-review-due'].onclick();assert.equal(again['history-quiz-dialog'].open,false);assert.match(again['history-study-status'].textContent,/Нет событий/);
again['history-study-scope'].value='studied';await again['history-quiz-start'].onclick();again['history-quiz-answers'].children.find(x=>x.textContent==='1961').onclick();r=JSON.parse(review53.store[k])[0][1];assert.deepEqual(r,{stage:2,due:'2026-12-02',mistake:false});assert.equal(JSON.parse(review53.store['yugatneotime.calendar-history-studied.v52']).length,1);console.log('History review: due dates, wrong-answer queue, persisted recovery, calendar-day intervals and independent studied marks passed')})();review53test.catch(e=>{console.error(e);process.exitCode=1});
const broken53=boot('',{'yugatneotime.calendar-history-review.v53':'{bad'}),br53=broken53.els;br53['selected-day-quick'].onclick();br53['selected-day-history'].onclick();assert.equal(br53['history-review-due'].disabled,true);assert.equal(broken53.store['yugatneotime.calendar-history-review.v53'],'{bad');

const data54=JSON.parse(html.match(/const HISTORY_STUDY_54=(.*?);\n/)[1]);assert.equal(data54.length,30);
const historyAll54=[...html.matchAll(/const (HISTORY(?:_[A-Z0-9]+)*)=(\[\[.*?\]\])(?:;|,)/g)].flatMap(x=>JSON.parse(x[2])).concat(Object.values(history22Data).flatMap(x=>x.events));
const historyKeys54=new Set();for(const e of historyAll54){const key=e[0]+'|'+e[2].trim().toLowerCase();assert.ok(!historyKeys54.has(key),'Duplicate historical entry: '+key);historyKeys54.add(key);assert.ok(e[0].length===4?/^\d{4}$/.test(e[0]):C.valid(e[0]));assert.ok(e[4].startsWith('https://'))}
const expand54=boot('',{'yugatneotime.calendar-history.v7':JSON.stringify({RU:true,BY:true,UA:true})}),ex54=expand54.els;
ex54['year-mode'].onclick();ex54['year-quick-input'].value='1939';ex54['year-quick-go'].onclick();
for(const d of ['1939-08-23','1939-09-01','1939-09-17','1939-09-28','1939-11-30'])assert.match(findYearDay(ex54,d).className,/year-exact/);
findYearDay(ex54,'1939-09-01').onclick();ex54['day-popup-done'].onclick();assert.ok(ex54['selected-day-content'].children.some(x=>x.children.some(y=>String(y.textContent).includes('Начало Второй мировой'))));
ex54['year-quick-input'].value='1097';ex54['year-quick-go'].onclick();assert.equal(ex54['year-history-context'].hidden,false);assert.ok(ex54['year-context-list'].children.some(x=>x.children.some(y=>String(y.textContent).includes('Любечский съезд'))));assert.ok(!findYearDay(ex54,'1097-01-01').className.includes('year-exact'));
console.log('Historical expansion: 30 new records, no duplicate keys across inline and external datasets, actual-day markers and year-only precision passed');

const popup55=boot('',{'yugatneotime.calendar-history.v7':JSON.stringify({RU:true,BY:true,UA:true})}),pu55=popup55.els;
pu55['year-mode'].onclick();pu55['year-quick-input'].value='1991';pu55['year-quick-go'].onclick();findYearDay(pu55,'1991-12-25').onclick();
assert.equal(pu55['day-popup'].open,true);assert.equal(pu55['day-popup-history-count'].textContent,'2');assert.ok(pu55['day-popup-history'].children.some(x=>x.children.some(y=>y.textContent.includes('Отставка Михаила Горбачёва'))));
pu55['day-popup-add'].onclick();assert.equal(pu55['day-popup'].open,false);assert.equal(pu55.editor.open,true);pu55['note-title'].value='Первая личная запись';pu55['note-text'].value='Полный текст первой записи';pu55['all-day'].checked=true;pu55['note-form'].onsubmit({preventDefault(){}});
findYearDay(pu55,'1991-12-25').onclick();pu55['day-popup-add'].onclick();pu55['note-title'].value='Вторая личная запись';pu55['note-text'].value='Полный текст второй записи';pu55['all-day'].checked=true;pu55['note-form'].onsubmit({preventDefault(){}});
findYearDay(pu55,'1991-12-25').onclick();assert.equal(pu55['day-popup-history-count'].textContent,'2');assert.equal(pu55['day-popup-notes-count'].textContent,'2');assert.ok(pu55['day-popup-notes'].children.some(x=>x.children.some(y=>y.textContent==='Полный текст второй записи')));
pu55['day-popup-next'].onclick();assert.equal(pu55['pick-date'].value,'1991-12-26');assert.equal(pu55['day-popup-history-count'].textContent,'1');assert.equal(pu55['day-popup-notes-count'].textContent,'0');pu55['day-popup-prev'].onclick();assert.equal(pu55['day-popup-notes-count'].textContent,'2');
pu55['day-popup'].oncancel({preventDefault(){}});assert.equal(pu55['day-popup'].open,false);assert.equal(pu55['selected-day-tools'].hidden,false);
pu55['month-mode'].onclick();const cell55=pu55['month-grid'].children.find(x=>x.attrs['data-date']==='1991-12-25');cell55.children[0].children[0].onclick();assert.equal(pu55['day-popup'].open,true);pu55['day-popup-done'].onclick();pu55['week-mode'].onclick();pu55['week-head'].children[1].onclick();assert.equal(pu55['day-popup'].open,true);pu55['day-popup-done'].onclick();
const mobile55=boot('',{'yugatneotime.calendar-history.v7':JSON.stringify({RU:true,BY:true,UA:true})},true).els;mobile55['year-mode'].onclick();mobile55['year-quick-input'].value='1991';mobile55['year-quick-go'].onclick();findYearDay(mobile55,'1991-12-25').onclick();assert.equal(mobile55['day-popup'].open,true);assert.equal(mobile55['tools-toggle'].attrs['aria-expanded'],'false');assert.equal(mobile55['day-popup-history-count'].textContent,'2');mobile55['day-popup-done'].onclick();assert.equal(mobile55['tools-toggle'].attrs['aria-expanded'],'false');
assert.match(html,/#day-popup\{[^}]*background:rgba\(8,17,11,\.86\)/);console.log('Desktop translucent day popup: all events and personal notes, date navigation, month/week/year, editor handoff, Escape and mobile dialog passed');

const popup56=boot('',{'yugatneotime.calendar-history.v7':JSON.stringify({RU:true,BY:true,UA:true})}),p56=popup56.els;
p56['year-mode'].onclick();p56['year-quick-input'].value='1991';p56['year-quick-go'].onclick();findYearDay(p56,'1991-12-25').onclick();
assert.equal(p56['day-popup-all'].attrs['aria-pressed'],'true');p56['day-popup-only-notes'].onclick();assert.equal(p56['day-popup-history-section'].hidden,true);assert.equal(p56['day-popup-notes-section'].hidden,false);p56['day-popup-only-history'].onclick();assert.equal(p56['day-popup-notes-section'].hidden,true);
const pc56=p56['day-popup-history'].children[0];pc56.children.find(x=>x.className==='history-favorite-btn').onclick();assert.equal(p56['history-favorites-count'].textContent,'1');assert.equal(p56['day-popup-history'].children[0].children.find(x=>x.className==='history-favorite-btn').attrs['aria-pressed'],'true');
p56['day-popup-history'].children[0].children.find(x=>x.className==='history-study-btn').onclick();assert.equal(p56['history-study-summary'].textContent,'1');assert.equal(p56['day-popup-history'].children[0].children.find(x=>x.className==='history-study-btn').attrs['aria-pressed'],'true');
const popup56test=(async()=>{await p56['day-popup-event-next'].onclick();assert.equal(p56['pick-date'].value,'1991-12-26');assert.equal(p56['day-popup-all'].attrs['aria-pressed'],'true');assert.equal(p56['day-popup'].open,true);await p56['day-popup-event-prev'].onclick();assert.equal(p56['pick-date'].value,'1991-12-25');p56['day-popup-done'].onclick();p56['year-quick-input'].value='1612';p56['year-quick-go'].onclick();assert.match(findYearDay(p56,'1612-11-01').className,/year-exact/);assert.ok(!findYearDay(p56,'1612-11-04').className.includes('year-exact'));console.log('Day popup tabs, history navigation, study and favorites synchronization, corrected historical date passed')})();popup56test.catch(e=>{console.error(e);process.exitCode=1});

const balance57=boot('',{'yugatneotime.calendar-history.v7':JSON.stringify({RU:true,BY:true,UA:true})}),ba57=balance57.els;
ba57['year-mode'].onclick();findYearDay(ba57,'2026-11-29').onclick();assert.equal(ba57['day-popup'].open,true);assert.match(ba57['day-popup-balance-open'].textContent,/Колесо баланса/);
ba57['day-popup-only-history'].onclick();assert.equal(ba57['day-popup-notes-section'].hidden,true);ba57['day-popup-balance-open'].onclick();assert.equal(ba57['day-popup'].open,false);assert.equal(ba57['balance-dialog'].open,true);assert.equal(ba57['balance-save'].disabled,false);
for(const l of ba57['balance-inputs'].children){const sel=l.children[0].children[1];sel.value='7';sel.onchange()}ba57['balance-note'].value='Оценка через окно дня';ba57['balance-save'].onclick();assert.equal(JSON.parse(balance57.store[bk])['2026-11-29|main'].note,'Оценка через окно дня');ba57['balance-close'].onclick();
findYearDay(ba57,'2026-11-29').onclick();assert.equal(ba57['day-popup-balance-count'].textContent,'1');assert.match(ba57['day-popup-balance-list'].children[0].textContent,/7,0/);ba57['day-popup-balance-list'].children[0].onclick();assert.equal(ba57['balance-dialog'].open,true);assert.equal(ba57['balance-note'].value,'Оценка через окно дня');ba57['balance-close'].onclick();
ba57['selected-day-balance-progress'].onclick();assert.equal(ba57['balance-dialog'].open,true);assert.equal(ba57['balance-progress'].open,true);ba57['balance-close'].onclick();
findYearDay(ba57,'2026-12-01').onclick();ba57['day-popup-balance-open'].onclick();assert.match(ba57['balance-mode'].textContent,/План/);assert.equal(ba57['balance-save'].disabled,false);ba57['balance-close'].onclick();
ba57['year-quick-input'].value='1961';ba57['year-quick-go'].onclick();findYearDay(ba57,'1961-04-12').onclick();assert.equal(ba57['day-popup-history-count'].textContent,'1');ba57['day-popup-balance-open'].onclick();assert.equal(ba57['balance-dialog'].open,true);assert.match(ba57['balance-mode'].textContent,/Архив/);assert.equal(ba57['balance-save'].disabled,true);ba57['balance-close'].onclick();
const mob57=boot('',{},true).els;mob57['year-mode'].onclick();findYearDay(mob57,'2026-11-29').onclick();mob57['day-popup-balance-open'].onclick();assert.equal(mob57['balance-dialog'].open,true);assert.equal(mob57['day-popup'].open,false);assert.equal(mob57['tools-toggle'].attrs['aria-expanded'],'false');
ba57['year-quick-input'].value='1762';ba57['year-quick-go'].onclick();findYearDay(ba57,'1762-07-09').onclick();assert.ok(ba57['day-popup-history'].children.some(x=>x.children.some(y=>y.textContent==='Восшествие Екатерины II на престол')));
const d57=JSON.parse(html.match(/const HISTORY_STUDY_57=(.*?);\n/)[1]);assert.equal(d57.length,10);
console.log('Daily balance restored in desktop popup and mobile sidebar: save, reopen, progress, future goals and historical archive; new chronology passed');

const early58=boot('',{'yugatneotime.calendar-history.v7':JSON.stringify({RU:true,BY:true,UA:true})}),ee58=early58.els;
ee58['year-mode'].onclick();ee58['year-quick-input'].value='882';ee58['year-quick-go'].onclick();assert.equal(ee58['year-history-context'].hidden,false);assert.ok(ee58['year-context-list'].children.some(x=>x.children.some(y=>String(y.textContent).includes('Утверждение князя Олега'))));assert.ok(!findYearDay(ee58,'0882-01-01').className.includes('year-exact'));
ee58['year-quick-input'].value='1530';ee58['year-quick-go'].onclick();findYearDay(ee58,'1530-09-04').onclick();assert.ok(ee58['day-popup-history'].children.some(x=>x.children.some(y=>y.textContent==='Рождение Ивана IV Грозного')));ee58['day-popup-done'].onclick();
const d58=JSON.parse(html.match(/const HISTORY_STUDY_58=(.*?);\n/)[1]);assert.equal(d58.length,19);for(const e of d58){assert.ok(e[0].length===4||C.valid(e[0]));assert.ok(e[4].startsWith('https://'))}
console.log('Early Rus and Muscovite chronology: year-only events, exact dates, desktop popup and preserved balance access passed');

const reflect59=boot(),re59=reflect59.els;re59['add-note'].onclick();
assert.equal(re59.editor.open,true);assert.equal(re59['note-reflection'].hidden,false);assert.equal(re59['note-balance-access'].hidden,false);assert.equal(re59['note-balance-open'].disabled,false);
re59['note-title'].value='Моя цель';re59['note-text'].value='Улучшить навыки и достичь результата';
re59['note-date'].value='2026-11-28';re59['note-date'].oninput();assert.equal(re59['note-balance-access'].hidden,true);assert.equal(re59['note-reflection'].hidden,true);re59['note-balance-open'].onclick();assert.notEqual(re59['balance-dialog'].open,true);
re59['note-date'].value='';re59['note-date'].oninput();assert.equal(re59['note-balance-open'].disabled,true);
re59['note-date'].value='2026-12-01';re59['note-date'].onchange();assert.equal(re59['note-balance-access'].hidden,false);assert.match(re59['note-balance-hint'].textContent,/План на будущее/);
re59['note-balance-open'].onclick();assert.equal(re59.editor.open,true);assert.equal(re59['balance-dialog'].open,true);assert.equal(re59['pick-date'].value,'2026-12-01');assert.equal(re59['balance-prev'].disabled,true);assert.equal(re59['balance-next'].disabled,true);assert.equal(re59['balance-today'].disabled,true);re59['balance-today'].onclick();assert.equal(re59['pick-date'].value,'2026-12-01');
for(const l of re59['balance-inputs'].children){const sel=l.children[0].children[1];sel.value='8';sel.onchange()}re59['balance-note'].value='Цель';re59['balance-save'].onclick();assert.equal(JSON.parse(reflect59.store[bk])['2026-12-01|main'].mode,'plan');re59['balance-add-note'].onclick();assert.equal(re59['balance-dialog'].open,false);assert.equal(re59.editor.open,true);assert.equal(re59['note-title'].value,'Моя цель');assert.equal(re59['note-text'].value,'Улучшить навыки и достичь результата');assert.equal(re59['note-date'].value,'2026-12-01');assert.match(re59['note-balance-hint'].textContent,/Сохранено колёс: 1/);assert.equal(re59['balance-today'].disabled,false);
re59['note-form'].onsubmit({preventDefault(){}});assert.equal(re59.editor.open,false);
const old59=boot('',{[bk]:JSON.stringify({'2026-11-28|main':{...JSON.parse(reflect59.store[bk])['2026-12-01|main'],date:'2026-11-28',mode:'actual'}})}).els;old59['add-note'].onclick();old59['note-date'].value='2026-11-28';old59['note-date'].onchange();assert.equal(old59['note-balance-access'].hidden,false);assert.equal(old59['note-balance-open'].textContent,'Просмотреть архив');old59['note-balance-open'].onclick();assert.equal(old59['balance-save'].disabled,true);old59['balance-close'].onclick();assert.equal(old59.editor.open,true);
assert.ok(html.includes('Что бы Вы хотели улучшить и какого результата достичь?'));
console.log('Date-aware note reflection and balance: today, future, past, invalid date, archival access, saved goal and retained unsaved note draft passed');

const mob60=boot('',{'yugatneotime.calendar-history.v7':JSON.stringify({RU:true,BY:true,UA:true})},true),m60=mob60.els;
assert.equal(m60['tools-toggle'].attrs['aria-expanded'],'false');m60['year-mode'].onclick();findYearDay(m60,'2026-11-29').onclick();assert.equal(m60['day-popup'].open,true);assert.equal(m60['tools-toggle'].attrs['aria-expanded'],'false');assert.equal(mob60.body.classes.has('tools-closed'),true);
m60['day-popup-next'].onclick();assert.equal(m60['pick-date'].value,'2026-11-30');assert.equal(m60['day-popup'].open,true);assert.equal(m60['tools-toggle'].attrs['aria-expanded'],'false');m60['day-popup-add'].onclick();assert.equal(m60.editor.open,true);assert.equal(m60['day-popup'].open,false);assert.equal(m60['note-reflection'].hidden,false);assert.equal(m60['note-balance-access'].hidden,false);m60['note-title'].value='Мобильная цель';m60['note-text'].value='План дня';m60['note-balance-open'].onclick();assert.equal(m60['balance-dialog'].open,true);assert.equal(m60.editor.open,true);m60['balance-close'].onclick();assert.equal(m60['note-text'].value,'План дня');m60['note-form'].onsubmit({preventDefault(){}});assert.equal(m60['tools-toggle'].attrs['aria-expanded'],'false');
m60['month-mode'].onclick();const c60=m60['month-grid'].children.find(x=>x.attrs['data-date']==='2026-11-30');c60.children[0].children[0].onclick();assert.equal(m60['day-popup'].open,true);assert.equal(m60['day-popup-notes-count'].textContent,'1');m60['day-popup-done'].onclick();
for(const mode of ['week','three','day']){m60[mode+'-mode'].onclick();m60['week-head'].children[1].onclick();assert.equal(m60['day-popup'].open,true);assert.equal(m60['tools-toggle'].attrs['aria-expanded'],'false');m60['day-popup-done'].onclick()}
m60['selected-day-quick'].onclick();assert.equal(m60['tools-toggle'].attrs['aria-expanded'],'true');m60['tools-toggle'].onclick();assert.equal(m60['tools-toggle'].attrs['aria-expanded'],'false');
const restored60=boot('',mob60.store,true).els;assert.equal(restored60['tools-toggle'].attrs['aria-expanded'],'false');
console.log('Mobile date taps: all five views use a compact dialog, sidebar stays closed, date navigation, note editor and balance retained, explicit sidebar toggle and persistence passed');

for(const mobile of [true,false])for(const initiallyOpen of [true,false]){
 const b=boot('',{'yugatneotime.calendar-tools.v6':JSON.stringify(!initiallyOpen)},mobile),e=b.els;
 const before=e['tools-toggle'].attrs['aria-expanded'],saved=b.store['yugatneotime.calendar-tools.v6'],right=e['clock-toggle'].attrs['aria-expanded'];
 e['year-mode'].onclick();findYearDay(e,'2026-11-29').onclick();
 assert.equal(e['day-popup'].open,true);assert.equal(e['tools-toggle'].attrs['aria-expanded'],before);assert.equal(e['clock-toggle'].attrs['aria-expanded'],right);assert.equal(b.store['yugatneotime.calendar-tools.v6'],saved);
 e['day-popup-next'].onclick();assert.equal(e['tools-toggle'].attrs['aria-expanded'],before);assert.equal(b.store['yugatneotime.calendar-tools.v6'],saved);e['day-popup-done'].onclick();assert.equal(e['tools-toggle'].attrs['aria-expanded'],before);
}
assert.match(html,/function calendarDayClick\(d,tab\)\{if\(openSelectedDay\(d,tab,false\)\)dayPopupOpen\(\)\}/);
assert.match(html,/id="calendar-release"[^>]*>v61</);
console.log('Device-independent date click preserves both rails and persisted preferences');
