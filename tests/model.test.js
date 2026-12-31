import {test} from 'node:test';
import assert from 'node:assert/strict';
import {demo,normalize,validDate,stats,query,toCsv,fromCsv,mergeItems,load,save,STORAGE_KEY} from '../src/model.js';
import {translations} from '../src/i18n.js';
const rows=demo(new Date('2026-12-29T12:00:00'));
test('stage counts and deadline logic',()=>{
 assert.deepEqual(stats(rows,'2026-12-29'),{total:5,active:3,due:1,won:1});
 assert.equal(query(rows,{due:true},'2026-12-29')[0].id,'demo-2');
 assert.equal(query(rows,{type:'job',status:'interview'}).length,1);
 assert.equal(query(rows,{search:'  CEDAR '})[0].id,'demo-2');
 assert.equal(query(rows,{sort:'followUp'})[0].id,'demo-2');
});
test('normalization and dates',()=>{
 assert.ok(validDate('2028-02-29'));assert.ok(!validDate('2027-02-29'));
 assert.throws(()=>normalize({...rows[0],status:'unknown'}));
 assert.throws(()=>normalize({...rows[0],followUp:'2030-02-30'}));
 assert.throws(()=>normalize({...rows[0],title:' '}));
 assert.equal(normalize({...rows[0],company:'  شركة هنا  '}).company,'شركة هنا');
});
test('CSV supports Arabic, commas, quotes, embedded newline and formula neutralization',()=>{
 const data=[{...rows[0],title:'فرصة, "جديدة"',notes:'ligne 1\nligne 2',company:'=1+1'}];
 const csv=toCsv(data);assert.match(csv,/"'=1\+1"/);assert.deepEqual(fromCsv(csv),data);
 assert.throws(()=>fromCsv('unexpected,header\n1,2'));
 assert.throws(()=>fromCsv(toCsv([rows[0],rows[0]])));
 assert.throws(()=>fromCsv(toCsv([{...rows[0],status:'bad'}])));
 assert.deepEqual(fromCsv(toCsv([])),[]);
});
test('merge by ID, not by titles',()=>{
 const updated={...rows[0],title:'Updated'};const merged=mergeItems(rows,[updated,{...rows[0],id:'new-id'}]);
 assert.equal(merged.length,6);assert.equal(merged[0].title,'Updated');
});
test('browser local persistence retains empty state without repopulation',()=>{
 const map=new Map();const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
 assert.equal(load(storage).length,0);save(storage,[]);assert.deepEqual(load(storage),[]);
 save(storage,rows);assert.deepEqual(load(storage),rows);
 map.set(STORAGE_KEY,'{bad');assert.deepEqual(load(storage),[]);
});
test('three languages have identical label coverage',()=>{
 const keys=Object.keys(translations.en).sort();
 for(const lang of ['ar','fr'])assert.deepEqual(Object.keys(translations[lang]).sort(),keys);
});
