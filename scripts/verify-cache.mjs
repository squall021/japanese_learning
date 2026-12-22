// This browser test switches servers' content under a single origin, with the same TTL as Pages.
import {createRequire} from 'node:module';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.HIYORI_PLAYWRIGHT||'playwright');
const [oldSite,newSite]=process.argv.slice(2);
assert.ok(oldSite&&newSite,'Expected paths to the previous and the newly packaged site');
let root=resolve(oldSite),browser;
const prefix='/japanese_learning/';
const server=createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://localhost');
    if(!url.pathname.startsWith(prefix))throw Error();
    const file=resolve(root,url.pathname.slice(prefix.length)||'index.html');
    if(!file.startsWith(root+sep))throw Error();
    const body=await readFile(file);
    const type={'.svg':'image/svg+xml','.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json'}[extname(file)];
    res.writeHead(200,{'Content-Type':(type||'text/plain')+'; charset=utf-8','Cache-Control':'max-age=600'});
    res.end(body);
  }catch{res.writeHead(404);res.end()}
});
try{
  server.listen(0,'127.0.0.1');await once(server,'listening');
  const site='http://127.0.0.1:'+server.address().port+prefix;
  browser=await chromium.launch({executablePath:process.env.HIYORI_BROWSER});
  const p=await browser.newPage({locale:'zh-TW'});
  const errors=[];
  p.on('pageerror',err=>errors.push(err.message));
  const sources=async()=>p.evaluate(()=>performance.getEntriesByType('resource').filter(r=>/\.(js|css)(\?|$)/.test(r.name)&&r.name.startsWith(location.origin)).map(r=>r.name));
  await p.goto(site+'#mine',{waitUntil:'domcontentloaded'});
  await p.selectOption('#goal','15');
  const raw=()=>p.evaluate(()=>localStorage.getItem('hiyori-v1'));
  const original=await raw(),old=await sources();
  assert.ok(original&&old.length>25);
  root=resolve(newSite);
  // Do not use routing, clear the cache or force reload in this test.
  await p.reload({waitUntil:'domcontentloaded'});
  await p.waitForSelector('#goal');
  const current=await sources();
  const repeated=current.filter(name=>old.includes(name));
  assert.equal(repeated.length,0,'Ordinary reload reused old paths: '+repeated.slice(0,3).join(', '));
  assert.equal(await raw(),original);assert.equal(await p.inputValue('#goal'),'15');
  await p.click('.sidebar [data-nav=grammar]');
  await p.locator('[data-glesson]').last().click();
  assert.ok(p.url().includes('#grammar/'));
  await p.click('.sidebar [data-nav=kana]');
  await p.locator('[data-kana]').first().click();await p.click('dialog [data-writing]');await p.waitForSelector('#hw-board');
  const rev=new URL(current.find(s=>s.endsWith('/app.js'))).pathname.split('/').slice(0,-1).join('/')+'/';
  const loaded=await sources();
  assert.ok(loaded.some(s=>s.endsWith('/handwriting/handwriting.js')));
  assert.ok(loaded.every(s=>new URL(s).pathname.startsWith(rev)));
  assert.deepEqual(errors,[]);
  console.log('PASS 600-second cache, ordinary reload, progress intact and all '+loaded.length+' JS/CSS paths use '+rev);
}finally{await browser?.close();server.close()}
