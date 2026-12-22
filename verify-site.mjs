import assert from 'node:assert/strict';
import {prepareSite} from './scripts/package-site.mjs';
import {mkdtemp,writeFile,rm,rmdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const {files,revision}=await prepareSite();
const prefix='assets/'+revision+'/';
const html=files.get('index.html').toString();
assert.equal(JSON.parse(files.get('version.json')).revision,revision);
assert.ok(html.includes('src="./'+prefix+'app.js"'));
for(const [,name] of html.matchAll(/(?:src|href)="\.\/([^"]+)"/g)){
  assert.ok(name.startsWith(prefix)&&files.has(name),name);
}
for(const [name,data] of files){
  if(name==='index.html'||name==='version.json'||name.startsWith(prefix))continue;
  assert.deepEqual(files.get(prefix+name),data);
  if(!name.endsWith('.js'))continue;
  for(const [,url] of data.toString().matchAll(/(?:from\s*|import\s*\(\s*)['"]([.][^'"]+)['"]/g)){
    const resolved=new URL(url,'https://example.test/sub/'+prefix+name).pathname.slice('/sub/'.length);
    assert.ok(resolved.startsWith(prefix)&&files.has(resolved),name+' '+url);
  }
}
for(const id of ['n1','n2','n3','n4','n5'])assert.ok(files.has(prefix+'vocabulary/data/'+id+'.js'));
const tmp=await mkdtemp(join(tmpdir(),'hiyori-site-'));
try{
  await writeFile(join(tmp,'index.html'),'<head></head><script src="./app.js"></script>');
  await writeFile(join(tmp,'app.js'),"import './lazy.js';");
  await writeFile(join(tmp,'lazy.js'),'export const n=1');
  const a=await prepareSite(tmp);
  assert.equal((await prepareSite(tmp)).revision,a.revision);
  await writeFile(join(tmp,'lazy.js'),'export const n=2');
  const b=await prepareSite(tmp);
  assert.notEqual(a.revision,b.revision);
  assert.notDeepEqual(a.files.get('index.html'),b.files.get('index.html'));
}finally{
  for(const name of ['index.html','app.js','lazy.js'])await rm(join(tmp,name),{force:true});
  await rmdir(tmp);
}
console.log('PASS: consistent versioned URLs, nested imports and transitive cache invalidation.',revision);
