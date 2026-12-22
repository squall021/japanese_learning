import http from 'node:http';
import {extname} from 'node:path';
import {watch} from 'node:fs';
import {prepareSite} from './scripts/package-site.mjs';

const types={'.svg':'image/svg+xml','.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.md':'text/markdown'};
let site=await prepareSite();
let dirty=false;
const server=http.createServer(async(req,res)=>{
  try{
    const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    if(dirty&&(pathname==='/'||pathname==='/index.html'||pathname==='/version.json')){
      dirty=false;
      try{site=await prepareSite();}catch(error){dirty=true;throw error;}
    }
    const name=pathname==='/'?'index.html':pathname.slice(1);
    const body=site.files.get(name);
    if(!body){res.writeHead(404);res.end('Not found');return;}
    res.writeHead(200,{'Content-Type':(types[extname(name)]||'application/octet-stream')+'; charset=utf-8','Cache-Control':'no-cache'});
    res.end(body);
  }catch{res.writeHead(500);res.end('Cannot load site');}
});
try{
  const watcher=watch('dist',{recursive:true},()=>{dirty=true;});
  watcher.on('error',()=>{dirty=true;watcher.close()});
  server.on('close',()=>watcher.close());
}catch{console.warn('Restart the preview server to load changed files.')}
server.listen(Number(process.env.PORT??5180),'127.0.0.1',()=>console.log('Local: http://127.0.0.1:'+server.address().port));

