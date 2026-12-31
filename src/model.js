export const STAGES = ['new','applied','interview','won','closed'];
export const TYPES = ['job','freelance'];
export const FIELDS = ['id','title','company','type','status','followUp','notes','createdAt'];
export const STORAGE_KEY = 'masar.opportunities.v1';
export const today = (date = new Date()) => [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
export function addDays(days, date = new Date()) {
  const result=new Date(date); result.setDate(result.getDate()+days); return today(result);
}
export function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date=new Date(value+'T12:00:00Z');
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0,10)===value;
}
export function normalize(item) {
  if(!item || typeof item !== 'object') throw new Error('invalid');
  const s=(k,max)=>String(item[k] ?? '').trim().slice(0,max);
  const title=s('title',120), company=s('company',120), type=s('type',15), status=s('status',20), followUp=s('followUp',10);
  if(!title||!company||!TYPES.includes(type)||!STAGES.includes(status)||(followUp&&!validDate(followUp))) throw new Error('invalid');
  return {id:s('id',100)||crypto.randomUUID(),title,company,type,status,followUp,notes:s('notes',1200),createdAt:validDate(s('createdAt',10))?s('createdAt',10):today()};
}
export function demo(date = new Date()) {
  return [
    {id:'demo-1',title:'Quality technician',company:'Atlas Components',type:'job',status:'interview',followUp:addDays(2,date),notes:'Prepare examples of quality checks and problem solving.',createdAt:addDays(-6,date)},
    {id:'demo-2',title:'Arabic–French catalogue design',company:'Studio Cedar',type:'freelance',status:'applied',followUp:addDays(-1,date),notes:'Send a short follow-up with the sample portfolio.',createdAt:addDays(-5,date)},
    {id:'demo-3',title:'Production operator',company:'Northline Manufacturing',type:'job',status:'new',followUp:addDays(4,date),notes:'Review role and tailor CV.',createdAt:addDays(-3,date)},
    {id:'demo-4',title:'Educational social media illustrations',company:'Bloom Learning',type:'freelance',status:'won',followUp:'',notes:'Project accepted; agree on next production milestone.',createdAt:addDays(-10,date)},
    {id:'demo-5',title:'Junior logistics assistant',company:'Harbor Logistics',type:'job',status:'closed',followUp:'',notes:'Role no longer available.',createdAt:addDays(-12,date)}
  ];
}
export function isActive(item){return !['won','closed'].includes(item.status);}
export function isDue(item, date=today()){return isActive(item) && !!item.followUp && item.followUp<=date;}
export function stats(items,date=today()){
  return {total:items.length,active:items.filter(isActive).length,due:items.filter(i=>isDue(i,date)).length,won:items.filter(i=>i.status==='won').length};
}
export function query(items,{search='',type='all',status='all',due=false,sort='recent'}={},date=today()){
  const needle=search.trim().toLocaleLowerCase();
  return items.filter(i=>(!needle||[i.title,i.company,i.notes].some(v=>v.toLocaleLowerCase().includes(needle)))&&(type==='all'||type===i.type)&&(status==='all'||status===i.status)&&(!due||isDue(i,date)))
    .sort((a,b)=>sort==='followUp'?(a.followUp||'9999').localeCompare(b.followUp||'9999'):b.createdAt.localeCompare(a.createdAt));
}
export function load(storage) {
  try {
    const raw=storage.getItem(STORAGE_KEY);
    if(raw===null)return [];
    const parsed=JSON.parse(raw);
    if(!Array.isArray(parsed))throw new Error('invalid');
    return parsed.map(normalize);
  } catch {return [];}
}
export function save(storage,items){storage.setItem(STORAGE_KEY,JSON.stringify(items));}
export function mergeItems(old,incoming){
  const entries=new Map(old.map(i=>[i.id,i]));
  for(const item of incoming)entries.set(item.id,item);
  return [...entries.values()];
}
// Prefix formula-like cell content with a single apostrophe before CSV quoting.
export function encodeCell(value){
  let text=String(value??'');
  if(/^[=+\-@\t\r\n]|^\s+[=+\-@]/.test(text))text="'"+text;
  return '"'+text.replaceAll('"','""')+'"';
}
export function toCsv(items){
  return '\uFEFF'+FIELDS.join(',')+'\r\n'+items.map(i=>FIELDS.map(k=>encodeCell(i[k])).join(',')).join('\r\n');
}
export function parseCsv(input){
  const s=String(input).replace(/^\uFEFF/,'');
  const rows=[]; let row=[], field='', quoted=false, afterQuote=false;
  const endField=()=>{row.push(field);field='';afterQuote=false;};
  const endRow=()=>{endField(); if(row.some(v=>v!==''))rows.push(row);row=[];};
  for(let i=0;i<s.length;i++){
    const c=s[i];
    if(quoted){if(c==='"'){if(s[i+1]==='"'){field+='"';i++;}else{quoted=false;afterQuote=true;}}else field+=c;continue;}
    if(c===','){endField();continue;}
    if(c==='\n'||c==='\r'){if(c==='\r'&&s[i+1]==='\n')i++;endRow();continue;}
    if(afterQuote)throw new Error('csv');
    if(c==='"'){if(field!=='')throw new Error('csv');quoted=true;}else field+=c;
  }
  if(quoted)throw new Error('csv');
  if(row.length||field!==''||afterQuote)endRow();
  return rows;
}
export function fromCsv(text) {
  if(String(text).length>5_000_000)throw new Error('tooLarge');
  const [header,...rows]=parseCsv(text);
  if(!header||header.length!==FIELDS.length||header.some((f,i)=>f!==FIELDS[i]))throw new Error('header');
  if(rows.length>5000)throw new Error('tooLarge');
  const ids=new Set();
  return rows.map(row=>{
    if(row.length!==FIELDS.length)throw new Error('csv');
    const obj=Object.fromEntries(FIELDS.map((k,i)=>[k,row[i].replace(/^'(?=[=+\-@\t\r\n]|\s+[=+\-@])/,'')]));
    const normalized=normalize(obj);
    if(ids.has(normalized.id))throw new Error('duplicate');
    ids.add(normalized.id);return normalized;
  });
}
