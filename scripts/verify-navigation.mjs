// Optional browser acceptance. Supply installed Playwright via HIYORI_PLAYWRIGHT.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
const {chromium}=createRequire(import.meta.url)(process.env.HIYORI_PLAYWRIGHT||'playwright');
const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,PORT:'0'}});
let browser;
try{
  const [data]=await Promise.race([once(server.stdout,'data'),once(server.stderr,'data').then(([s])=>{throw Error(s.toString())})]);
  const base=data.toString().trim().split(' ').pop();
  browser=await chromium.launch({executablePath:process.env.HIYORI_BROWSER,headless:true});
  const ctx=await browser.newContext({viewport:{width:390,height:844},locale:'zh-TW',isMobile:true,hasTouch:true});
  await ctx.route('https://fonts.**',r=>r.fulfill({contentType:'text/css',body:''}));
  const p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  p.setDefaultTimeout(9000);p.setDefaultNavigationTimeout(45000);
  const click=s=>p.locator(s).filter({visible:true}).first().click();
  const nav=k=>click('a.nav-item[data-nav="'+k+'"]');
  const hash=()=>new URL(p.url()).hash;
  const raw=()=>p.evaluate(()=>localStorage.getItem('hiyori-v1'));
  const ready=async h=>{await p.waitForURL(u=>u.hash===h);await p.waitForSelector('main h1')};
  const inView=async selector=>p.waitForFunction(s=>{
    const active=document.activeElement;
    if(!active.matches(s))return false;
    const r=active.getBoundingClientRect(),bottom=document.querySelector('.sidebar').getBoundingClientRect().top;
    return r.top>=0&&r.bottom<=(bottom>0?bottom:innerHeight)+1;
  },selector);
  await p.goto(base);await p.waitForSelector('main h1');
  console.log('Browser',browser.version());
  for(const [section,attr,back] of [['grammar','glesson','[data-gaction=overview]'],['particles','plesson','[data-paction=overview]'],['phrasebook','fopen','[data-faction=back]'],['courses','start','.back[data-nav=courses]'],['reading','reading-open','.back[data-nav=reading]']]){
    await nav(section);
    const target=p.locator('[data-'+attr+']:visible').last(),id=await target.getAttribute('data-'+attr);
    const selector='[data-'+attr+'="'+id+'"]',url='#'+(section==='courses'?'course':section)+'/'+id;
    await target.click();
    assert.equal(hash(),url);
    const saved=await raw();
    await click(back);await ready('#'+section);await inView(selector);
    await p.goForward();await ready(url);await p.waitForSelector(back);
    await p.reload();await p.waitForSelector(back);assert.equal(await raw(),saved);
    await p.goBack();await ready('#'+section);await inView(selector);
    assert.equal(await raw(),saved);console.log('PASS both back controls, forward and reload',section,id);
  }
  await nav('grammar');await p.fill('#g-pattern-search','までに');
  const source='#g-pattern-matches [data-plesson]';
  await click(source);await p.waitForSelector('[data-context-back]');
  assert.match(await p.innerText('[data-context-back]'),/回到搜尋結果/);
  await click('[data-context-back]');
  await ready('#grammar');assert.equal(await p.inputValue('#g-pattern-search'),'までに');await inView(source);
  await nav('phrasebook');await click('[data-fcategory]:not([data-fcategory=all])');
  const category=await p.locator('[data-fcategory][aria-pressed=true]').getAttribute('data-fcategory');
  await click('[data-fopen]');await p.reload();await click('[data-faction=back]');await ready('#phrasebook');await inView('[data-fopen]');
  assert.equal(await p.locator('[data-fcategory][aria-pressed=true]').getAttribute('data-fcategory'),category);
  await click('[data-fsave]');await click('[data-faction=pocket]');
  assert.equal(hash(),'#phrasebook/pocket');
  await click('[data-fopen]');await p.reload();await p.waitForSelector('[data-faction=back]');
  assert.match(await p.locator('[data-faction=back]').first().innerText(),/旅行小抄/);
  await click('[data-faction=back]');await ready('#phrasebook/pocket');await inView('[data-fopen]');
  await click('[data-faction=back]');await ready('#phrasebook');await inView('[data-faction=pocket]');
  assert.equal(await p.locator('[data-fcategory][aria-pressed=true]').getAttribute('data-fcategory'),category);
  console.log('PASS pocket and dialogue round trip');
  await nav('vocab');await click('[data-vocab-page=next]');
  const label=await p.locator('#vocab-status').innerText();
  await click('[data-vocab-details] summary');await click('[data-vocab-details][open] [data-start]');
  await p.reload();await click('[data-context-back]');await ready('#vocab');await inView('[data-vocab-details][open] [data-start]');
  assert.equal(await p.locator('#vocab-status').innerText(),label);
  console.log('PASS search and cross-section return, category, page and expanded vocabulary');
  await p.setViewportSize({width:844,height:390});await nav('mine');
  const selected=p.locator('.sidebar [aria-current=page]');
  for(const h of [390,320]){
    await p.setViewportSize({width:844,height:h});await p.waitForFunction(()=>document.querySelector('.sidebar [aria-current=page]').getBoundingClientRect().bottom<=innerHeight+1);
    assert.ok((await selected.boundingBox()).y>=0);
  }
  await p.goto(base+'#grammar/unknown-id');await p.reload();await p.waitForSelector('#g-pattern-search');
  await p.goto(base+'#grammar/statement');await p.reload();await click('[data-gaction=overview]');await ready('#grammar');
  assert.deepEqual(errors,[]);console.log('PASS sidebar visibility, invalid ID and direct-entry fallback');
}finally{await browser?.close();server.kill()}
