import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {readFile} from 'node:fs/promises';
test('local server serves every offline shell and manifest icon asset',async()=>{
 const port=4195, origin='http://127.0.0.1:'+port;
 const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:String(port)},stdio:'ignore'});
 try{
  let ready=false;
  for(let i=0;i<50;i++){try{ready=(await fetch(origin)).ok;if(ready)break;}catch{}await new Promise(r=>setTimeout(r,100));}
  assert.ok(ready,'server started');
  const manifest=await (await fetch(origin+'/manifest.webmanifest')).json();
  const sw=await readFile('sw.js','utf8');
  const assets=[...new Set([...JSON.parse(sw.match(/const SHELL=(\[[^\]]+\])/)[1].replaceAll("'",'"')), ...manifest.icons.map(x=>x.src)])];
  for(const asset of assets){const res=await fetch(new URL(asset,origin+'/'));assert.equal(res.status,200,asset);if(asset.endsWith('.png'))assert.equal(res.headers.get('content-type'),'image/png');assert.ok((await res.arrayBuffer()).byteLength>0,asset);}
 }finally{server.kill();}
});
