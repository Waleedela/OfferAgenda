import http from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
const files=new Set(['index.html','styles.css','src/app.js','src/model.js','src/i18n.js','sw.js','icon.svg','manifest.webmanifest','brand/icon-192.png','brand/icon-512.png']);
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.png':'image/png'};
const port=Number(process.env.PORT)||4173;
http.createServer(async(req,res)=>{
  const target=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
  if(!files.has(target)){res.writeHead(404);res.end('Not found');return;}
  try{const body=await readFile(path.join(root,target));res.writeHead(200,{'Content-Type':mime[path.extname(target)],'Cache-Control':'no-cache'});res.end(body);}catch{res.writeHead(500);res.end('Server error');}
}).listen(port,'127.0.0.1',()=>console.log('OfferAgenda: http://localhost:'+port));
