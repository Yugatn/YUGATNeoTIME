/* Domain layer: astronomical years (0 = 1 BCE); no Date/timezone dependence. */
(function(root){
'use strict';
function parseYear(value,era){const s=String(value).trim(); if(!/^\d{1,6}$/.test(s))return null; const n=Number(s); if(n<1||n>100000)return null; return era==='bce'?1-n:n;}
function formatYear(y){return y<=0?`${1-y} до н. э.`:`${y} н. э.`;}
function fromWorld(e){if(!e||!/^\d{4}-\d{2}-\d{2}$/.test(e.date||'')||!e.title)return null;return {id:e.id,year:Number(e.date.slice(0,4)),date:e.date,precision:e.datePrecision||'day',title:e.title,region:e.region||'',summary:e.summary||'',tags:Array.isArray(e.tags)?e.tags:[],sourceTitle:e.sourceTitle||'Источник',sourceUrl:e.sourceUrl||''};}
function fromSupplement(e){if(!Array.isArray(e)||!/^\d{4}-\d{2}-\d{2}$/.test(e[0]||'')||!e[2])return null;return {id:'supp-'+e[0]+'-'+e[2],year:Number(e[0].slice(0,4)),date:e[0],precision:'day',title:e[2],region:e[1]==='WORLD'?'Мировая история':(e[1]||''),summary:e[3]||'',tags:e[5]==='unclassified'?['Без тематической классификации']:[e[5]||''],sourceTitle:e[5]==='unclassified'?'Wikipedia contributors · CC BY-SA 4.0':'Источник',sourceUrl:e[4]||''};}
function filterEvents(events,start,end,query){const q=query.trim().toLocaleLowerCase('ru');return events.filter(e=>e.year>=start&&e.year<=end&&(!q||[e.title,e.region,e.summary,...e.tags].join(' ').toLocaleLowerCase('ru').includes(q))).slice().sort((a,b)=>a.year-b.year||a.date.localeCompare(b.date)||a.title.localeCompare(b.title,'ru'));}
const api={parseYear,formatYear,fromWorld,fromSupplement,filterEvents};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.AtlasCore=api;
})(typeof globalThis!=='undefined'?globalThis:this);
