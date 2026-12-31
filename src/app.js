import {STAGES,TYPES,STORAGE_KEY,today,normalize,demo,stats,query,isDue,load,save,mergeItems,toCsv,fromCsv} from './model.js';
import {translations} from './i18n.js';
const $=id=>document.getElementById(id);
// Some Android content:// viewers use a wide, desktop-style layout viewport.
// Keep touch layouts at the real device width when that happens.
function fitTouchViewport(){
 const width=window.innerWidth, screenWidth=window.screen.width;
 const scale=window.visualViewport?.scale??1;
 const deviceWidth=(width>800 && scale<0.8)?Math.round(width*scale):screenWidth;
 const compact=matchMedia('(pointer: coarse)').matches && deviceWidth>=280 && deviceWidth<=600 && width/deviceWidth>1.25;
 document.documentElement.classList.toggle('touch-compact',compact);
 document.documentElement.style.setProperty('--touch-scale',compact?String(width/deviceWidth):'1');
}
fitTouchViewport();window.addEventListener('resize',fitTouchViewport);
let language='en';
try {const cached=localStorage.getItem('masar.language');if(cached in translations)language=cached;}catch{}
let storage;
try {storage=window.localStorage;}catch{}
let items=storage?load(storage):[], editId=null, timer, lastFocus=null;
const tr=k=>translations[language][k] ?? k;
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const formatNum=n=>new Intl.NumberFormat(language).format(n);
const formatDate=v=>new Intl.DateTimeFormat(language,{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(v+'T12:00:00Z'));
const stageColor=s=>({new:'var(--new)',applied:'var(--applied)',interview:'var(--interview)',won:'var(--won)',closed:'var(--closed)'})[s];
function toast(key,error=false){const t=$('toast');t.textContent=tr(key);t.className='toast show'+(error?' error':'');clearTimeout(timer);timer=setTimeout(()=>t.className='toast',4500);}
function persist(){try{if(!storage)throw new Error('storage');save(storage,items);return true;}catch{toast('storageError',true);return false;}}
function optionSelect(id, entries){const target=$(id),selected=target.value;target.replaceChildren(...entries.map(([v,key])=>{const o=el('option','',tr(key));o.value=v;return o;}));if([...target.options].some(o=>o.value===selected))target.value=selected;}
function translate(){
  document.documentElement.lang=language;document.documentElement.dir=language==='ar'?'rtl':'ltr';
  document.title='OfferAgenda | '+tr('tagline');
  $('language').value=language;
  document.querySelectorAll('[data-i18n]').forEach(n=>n.textContent=tr(n.dataset.i18n));
  document.querySelectorAll('[data-placeholder]').forEach(n=>n.placeholder=tr(n.dataset.placeholder));
  document.querySelectorAll('[data-label]').forEach(n=>n.setAttribute('aria-label',tr(n.dataset.label)));
  optionSelect('typeFilter',[['all','allTypes'],...TYPES.map(s=>[s,s])]);
  optionSelect('stageFilter',[['all','allStages'],...STAGES.map(s=>[s,s])]);
  optionSelect('sort',[['recent','recent'],['followUp','followUp']]);
  optionSelect('formType',TYPES.map(s=>[s,s]));
  optionSelect('formStatus',STAGES.map(s=>[s,s]));
  render();
}
function render(){
  const scores=stats(items);
  const icons={total:['M5 5h14v14H5z','M8 9h8M8 13h8M8 16h5'],active:['M5 17l12-12','M9 5h8v8'],due:['M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16','M12 8v4l3 2'],won:['M5 12l4 4L19 6']};
  const iconSvg=paths=>{const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.9');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');svg.setAttribute('aria-hidden','true');for(const d of paths){const path=document.createElementNS(ns,'path');path.setAttribute('d',d);svg.append(path);}return svg;};
  $('stats').replaceChildren(...Object.entries(scores).map(([key,value])=>{
    const box=el('article','stat'), top=el('div','stat-top'), icon=el('span','stat-icon');icon.append(iconSvg(icons[key]));icon.setAttribute('aria-hidden','true');top.append(el('span','',tr(key)),icon);box.append(top,el('strong','',formatNum(value)));return box;
  }));
  $('pipeline-total').textContent=formatNum(items.length)+' '+tr('count');
  $('bar').replaceChildren(...STAGES.map(s=>{
    const count=items.filter(i=>i.status===s).length,n=el('div');n.style.width=(items.length?count/items.length*100:0)+'%';n.style.background=stageColor(s);if(!count)n.hidden=true;return n;
  }));
  $('legend').replaceChildren(...STAGES.map(s=>{
    const count=items.filter(i=>i.status===s).length,b=el('button',$('stageFilter').value===s?'active':'');b.type='button';b.setAttribute('aria-pressed',String($('stageFilter').value===s));const i=el('i');i.style.background=stageColor(s);b.append(i,el('span','',tr(s)),el('b','',formatNum(count)));b.addEventListener('click',()=>{$('stageFilter').value=$('stageFilter').value===s?'all':s;render();});return b;
  }));
  const filtered=query(items,{search:$('search').value,type:$('typeFilter').value,status:$('stageFilter').value,due:$('due').checked,sort:$('sort').value});
  $('entries').replaceChildren(...filtered.map(row));
  $('empty').hidden=filtered.length>0;
  const noItems=items.length===0;
  $('empty-title').textContent=tr(noItems?'emptyStart':'empty');
  $('empty-hint').textContent=tr(noItems?'emptyStartHint':'emptyHint');
  $('empty-add').hidden=!noItems;
  $('count').textContent=formatNum(filtered.length)+' / '+formatNum(items.length)+' '+tr('count');
}
function row(item){
  const trNode=el('tr'), title=el('td'), status=el('td'), due=el('td','date'), actions=el('td');
  const titleWrap=el('div','entry-title'), avatar=el('div','entry-avatar '+item.type,Array.from(item.company)[0]?.toUpperCase()||'•');avatar.setAttribute('aria-hidden','true');
  const main=el('div','entry-main'), name=el('strong','',item.title), company=el('small','',item.company+' · ');name.dir='auto';company.dir='auto';company.append(el('span','',tr(item.type)));main.append(name,company);titleWrap.append(avatar,main);title.append(titleWrap);
  const badge=el('span','badge '+item.status);badge.append(el('i'),el('span','',tr(item.status)));status.append(badge);
  due.append(el('span','',item.followUp?formatDate(item.followUp):tr('noDate')));
  if(isDue(item))due.append(el('strong','',tr(item.followUp===today()?'today':'overdue')));
  const buttons=el('div','row-actions');
  for(const [key,fn] of [['edit',()=>openEditor(item)],['remove',()=>remove(item)]]){
    const b=el('button',key,tr(key));b.type='button';b.setAttribute('aria-label',tr(key)+': '+item.title);b.addEventListener('click',fn);buttons.append(b);
  }
  actions.append(buttons);trNode.append(title,status,due,actions);return trNode;
}
function openEditor(item){
  editId=item?.id??null;lastFocus=document.activeElement;
  $('dialog-title').textContent=tr(item?'editTitle':'addTitle');
  const form=$('form');form.reset();
  for(const field of form.elements)field.setCustomValidity?.('');
  for(const k of ['title','company','type','status','followUp','notes'])if(item)form.elements[k].value=item[k];
  $('editor').showModal();form.elements.title.focus();
}
function closeEditor(){$('editor').close();}
function remove(item){if(!confirm(tr('confirmDelete')))return;items=items.filter(i=>i.id!==item.id);const ok=persist();render();if(ok)toast('removed');}
$('form').addEventListener('submit',e=>{
  e.preventDefault();
  const form=$('form'), raw=Object.fromEntries(new FormData(form)), current=items.find(i=>i.id===editId);
  if(!raw.title.trim()||!raw.company.trim()){
    const field=!raw.title.trim()?form.elements.title:form.elements.company;field.setCustomValidity(tr('formHelp'));field.reportValidity();return;
  }
  const normalized=normalize({...raw,id:editId??(globalThis.crypto?.randomUUID?.()??('local-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2))),createdAt:current?.createdAt??today()});
  items=current?items.map(i=>i.id===editId?normalized:i):[normalized,...items];const ok=persist();closeEditor();render();if(ok)toast('saved');
});
$('form').addEventListener('input',e=>e.target.setCustomValidity?.(''));
$('editor').addEventListener('close',()=>lastFocus?.focus());
$('add').addEventListener('click',()=>openEditor());
$('empty-add').addEventListener('click',()=>openEditor());
document.querySelectorAll('[data-route]').forEach(button=>{
  button.addEventListener('click',event=>{
    event.preventDefault();
    const route=button.dataset.route;
    if(route==='add'){openEditor();return;}
    $('search').value='';$('typeFilter').value='all';$('stageFilter').value='all';$('due').checked=route==='due';$('sort').value=route==='due'?'followUp':'recent';render();
    document.querySelectorAll('.mobile-tab').forEach(t=>{t.classList.toggle('current',t.dataset.route===route);if(t.dataset.route===route)t.setAttribute('aria-current','page');else t.removeAttribute('aria-current');});
    document.querySelectorAll('.nav-link').forEach(t=>t.classList.toggle('current',t.dataset.route===route));
    document.querySelector('.nav-current')?.classList.toggle('inactive',route!=='home');
    let target=route==='home'?$('main'):$('opportunities');
    target.focus({preventScroll:true});target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
  });
});
$('cancel').addEventListener('click',closeEditor);$('close').addEventListener('click',closeEditor);
$('language').addEventListener('change',e=>{language=e.target.value;try{localStorage.setItem('masar.language',language);}catch{}translate();});
$('search').addEventListener('input',render);
for(const id of ['typeFilter','stageFilter','due','sort'])$(id).addEventListener('change',render);
$('clear').addEventListener('click',()=>{$('search').value='';$('typeFilter').value='all';$('stageFilter').value='all';$('due').checked=false;$('sort').value='recent';render();});
$('demo').addEventListener('click',()=>{if(confirm(tr('confirmDemo'))){items=demo();const ok=persist();render();if(ok)toast('demoLabel');}});
$('export').addEventListener('click',()=>{
  const url=URL.createObjectURL(new Blob([toCsv(items)],{type:'text/csv;charset=utf-8'}));const link=el('a');link.href=url;link.download='offeragenda-'+today()+'.csv';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
$('import').addEventListener('click',()=>$('file').click());
$('file').addEventListener('change',async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  try{if(file.size>5_000_000)throw Error();const incoming=fromCsv(await file.text());if(!confirm(tr('confirmImport')))return;items=mergeItems(items,incoming);const ok=persist();render();if(ok)toast('imported');}
  catch{toast('invalidImport',true);}
});
translate();
if('serviceWorker' in navigator && ['https:','http:'].includes(location.protocol))navigator.serviceWorker.register('./sw.js').catch(()=>{});
