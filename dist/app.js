import {createNavigation} from './navigation.js';
import {lessons,allWords,kanaRows,comboRows} from './data.js';
import {guidePaths,learningGuide,homeGuide,hasLearningHistory} from './guide.js';
import {emptyPhrasebook,cleanPhrasebook} from './phrasebook/model.js';
import {createPhrasebook} from './phrasebook/ui.js';
import {shuffled} from './particles/model.js';
import {cleanWritingProgress} from './handwriting/model.js';
import {emptyParticles,cleanParticles,dueParticleUsages} from './particles/model.js';
import {createParticles} from './particles/ui.js';
import {emptyGrammar,cleanGrammar,dueGrammarSkills} from './grammar/model.js';
import {createGrammar} from './grammar/ui.js';
import {particleText,plainJapanese} from './particles/ui.js';
import {acceptedScenarioAnswers,scenarioAnswerMarkup,recordScenarioAnswer,cleanCourseProgress,canFinishCourse,finishScenarioPractice} from './scenarios/model.js';
import {scenarioTeaching,scenarioGrammarLinks,scenarioCourseList,scenarioNotice} from './scenarios/ui.js';
import {createReading,hasReading} from './reading/ui.js';
import {createVocabulary} from './vocabulary/ui.js';
import {studyWord,isVocabularyInReview} from './vocabulary/model.js';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={home:'<path d="m3 10 9-7 9 7v10H3Z"/><path d="M9 20v-7h6v7"/>',cards:'<rect x="6" y="3" width="15" height="15" rx="2"/><path d="M3 7v12a2 2 0 0 0 2 2h12M10 8h7m-7 4h5"/>',book:'<path d="M12 5v16M12 5C8 2 4 3 2 4v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-4-1-7-1-10 1Z"/>',repeat:'<path d="M20 7H7a5 5 0 0 0 0 10h1m-4-4 4 4-4 4M4 7h13a5 5 0 0 1 0 10h-1M20 3l-4 4 4 4"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',sound:'<path d="M4 9h4l5-4v14l-5-4H4Zm13-2a7 7 0 0 1 0 10m3-13a11 11 0 0 1 0 16"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',cup:'<path d="M5 9h12v7a6 6 0 0 1-12 0Zm12 1h2a3 3 0 0 1 0 6h-2M8 3v3m5-3v3M3 23h16"/>',bag:'<path d="M4 7h16l1 15H3ZM8 8V5a4 4 0 0 1 8 0v3"/>',pin:'<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',heart:'<path d="M12 21 3 12C-3 4 7-1 12 6c5-7 15-2 9 6Z"/>',check:'<path d="m5 12 4 4L20 5"/>',star:'<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',leaf:'<path d="M20 3C4 0 0 15 8 18 17 23 22 13 20 3ZM4 22 17 8"/>'};
const icon=(n,cls='')=>`<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[n]||icons.book}</svg>`;
const defaults=()=>({version:1,furigana:'all',romaji:false,rate:0.85,voice:'',goal:10,progress:{},cards:{},saved:[],mastered:[],kana:{},writing:{},particles:emptyParticles(),grammar:emptyGrammar(),phrasebook:emptyPhrasebook(),lastWriting:{h:'',k:''},activity:{},lastLesson:'meet'});
let state=defaults(),storageSnapshot=null,storageConflict=false,storageIssue='',incompatible=false;
try{
  storageSnapshot=localStorage.getItem('hiyori-v1');
  // Only a missing key is a first visit. Even an empty string may be a damaged backup.
  if(storageSnapshot!==null){
    try{state=decodeProgress(storageSnapshot);}
    catch(error){storageIssue='invalid';incompatible=error.name==='ProgressVersionError';}
  }
}catch{storageIssue='read';}

function checkStructure(x){
  const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
  const strings=v=>Array.isArray(v)&&v.every(id=>typeof id==='string'&&id.length>0);
  const count=v=>Number.isSafeInteger(v)&&v>=0;
  const optional=(v,test)=>v===undefined||test(v);
  const entries=(v,test)=>record(v)&&Object.values(v).every(test);
  const lesson=p=>record(p)&&optional(p.complete,v=>typeof v==='boolean')&&optional(p.best,count)&&optional(p.attempts,count);
  const skill=p=>record(p)&&count(p.attempts)&&p.attempts>0&&optional(p.correct,count)&&optional(p.streak,count)&&
    optional(p.needsReview,v=>typeof v==='boolean')&&optional(p.due,Number.isFinite);
  const check=(ok,part)=>{if(!ok)throw Error(part+'格式不符，未取代目前進度。');};
  if(!record(x)||!Object.hasOwn(x,'version'))throw Error('無法辨識進度檔格式。');
  if(x.version!==1){
    const error=Error('本版無法讀取這個進度版本，請使用相容的網站版本。');
    error.name='ProgressVersionError';
    throw error;
  }
  check(entries(x.progress,p=>lesson(p)&&count(p.step)&&p.step<=4&&optional(p.maxStep,v=>count(v)&&v<=4)),'課程進度');
  check(entries(x.cards,c=>record(c)&&Number.isFinite(c.due)&&Number.isFinite(c.interval)&&c.interval>=0&&optional(c.reps,count)),'複習卡');
  check(strings(x.saved)&&optional(x.mastered,strings),'收藏或熟悉單字');
  check(optional(x.activity,v=>entries(v,count))&&optional(x.kana,v=>entries(v,k=>typeof k==='boolean')),'活動或假名');
  check(optional(x.lastWriting,record)&&optional(x.writing,v=>entries(v,w=>record(w)&&optional(w.trace,count)&&optional(w.free,count))),'手寫紀錄');
  for(const section of [x.grammar,x.particles]){
    if(section===undefined)continue;
    check(record(section)&&optional(section.lessons,v=>entries(v,lesson))&&optional(section.skills,v=>entries(v,skill)),'文法或助詞');
  }
  check(optional(x.particles?.recentVariations,strings),'助詞練習');
  const book=x.phrasebook;
  if(book!==undefined)check(record(book)&&optional(book.saved,strings)&&optional(book.recent,strings)&&optional(book.selections,v=>entries(v,record)),'日常會話');
}
function decodeProgress(text){
  let raw;
  try{raw=JSON.parse(text);}catch{throw Error('無法解析 JSON，請選擇完整的進度檔。');}
  const clean=validate(raw);
  // A retired or unknown ID must not silently disappear on the next write.
  const retained=(source,target)=>{
    if(Array.isArray(source))return Array.isArray(target)&&source.length===target.length&&source.every((v,i)=>target[i]===v);
    if(source&&typeof source==='object')return !!target&&typeof target==='object'&&!Array.isArray(target)&&Object.keys(source).every(k=>Object.hasOwn(target,k)&&retained(source[k],target[k]));
    return source===target;
  };
  for(const key of Object.keys(raw)){
    if(!Object.hasOwn(clean,key)||!retained(raw[key],clean[key]))throw Error('含有無法完整保留的紀錄或未知項目，請核對備份版本。');
  }
  return clean;
}
function validate(x){
  checkStructure(x);
  const n=defaults();
  n.furigana=['all','tap','none'].includes(x.furigana)?x.furigana:'all';
  n.romaji=!!x.romaji;
  n.rate=[0.65,0.85,1].includes(x.rate)?x.rate:0.85;
  n.goal=[5,10,15].includes(x.goal)?x.goal:10;
  n.voice=typeof x.voice==='string'?x.voice:'';
  n.lastLesson=lessons.some(l=>l.id===x.lastLesson)?x.lastLesson:'meet';
  n.saved=x.saved.filter(id=>studyWord(id));
  n.mastered=[...new Set((x.mastered||[]).filter(id=>studyWord(id)))];
  for(const l of lessons){
    const cleaned=cleanCourseProgress(l,x.progress[l.id]);
    if(cleaned)n.progress[l.id]=cleaned;
  }
  for(const [id,c] of Object.entries(x.cards)){
    const w=studyWord(id);
    if(w)n.cards[w.id]={due:c.due,interval:Math.min(c.interval,365),reps:c.reps??0};
  }
  for(const [k,v] of Object.entries(x.kana||{}))n.kana[k]=v;
  for(const [k,v] of Object.entries(x.activity||{})){
    if(/^\d{4}-\d{2}-\d{2}$/.test(k))n.activity[k]=v;
  }
  const basic=kanaRows.flat().filter(k=>k?.group==='basic');
  n.writing=cleanWritingProgress(x.writing,basic.flatMap(k=>[k.h,k.k]));
  for(const type of ['h','k']){
    const char=x.lastWriting?.[type];
    if(basic.some(k=>k[type]===char))n.lastWriting[type]=char;
  }
  n.particles=cleanParticles(x.particles);
  n.grammar=cleanGrammar(x.grammar);
  n.phrasebook=cleanPhrasebook(x.phrasebook);
  return n;
}
function storageMessage(){
  if(storageConflict)return '另一個分頁已更新進度。這個分頁無法寫入，請先匯出此分頁進度，再重新載入。';
  if(storageIssue==='invalid')return (incompatible?'進度版本不相容':'原有進度無法辨識')+'，已停止寫入。目前只顯示暫存進度。請先下載原始資料，再選擇可用的備份。';
  if(storageIssue==='read')return '無法讀取瀏覽器進度，已停止寫入。請先匯出此分頁進度，確認瀏覽器允許儲存後重新載入。';
  if(storageIssue==='write')return '瀏覽器無法寫入，請檢查儲存空間與權限。未保存的進度只在此分頁，離開前請先匯出。';
  return '';
}
function storageActions(){
  return `<p>${storageMessage()}</p><div class="button-row">
    ${storageIssue==='invalid'?'<button class="secondary" data-action="export-raw">下載原始資料</button>':''}
    <button class="secondary" data-action="export">匯出此分頁進度</button>
    <button class="secondary" data-action="reload">重新載入</button>
    ${storageIssue==='invalid'&&!storageConflict?'<button class="secondary" data-action="import">選擇備份</button>':''}
  </div>`;
}
function showStorageStatus(){
  const message=storageMessage(),notice=$('#storage-conflict'),status=$('.backup-status');
  if(notice&&(!notice.hidden||message)){
    notice.hidden=!message;
    notice.innerHTML=message?storageActions():'';
  }
  if(status)status.textContent=message?'目前無法保存，請匯出備份':'瀏覽器儲存可用';
  const warning=$('#detail [data-storage-warning]');
  if(warning){warning.textContent=message;warning.hidden=!message;}
}
function save(next=state,replaceInvalid=false){
  let saved=false;
  try{
    if(storageIssue!=='read')storageConflict=localStorage.getItem('hiyori-v1')!==storageSnapshot;
    if(!storageConflict&&storageIssue!=='read'&&(storageIssue!=='invalid'||replaceInvalid)){
      const serialized=JSON.stringify(next);
      localStorage.setItem('hiyori-v1',serialized);
      storageSnapshot=serialized;
      storageIssue='';
      saved=true;
    }
  }catch{
    if(!storageIssue)storageIssue='write';
  }
  showStorageStatus();
  if(!saved)toast('未保存。請查看頁面上方的進度提示。');
  return saved;
}
window.addEventListener?.('storage',event=>{
  if(event.key!==null&&event.key!=='hiyori-v1')return;
  try{storageConflict=localStorage.getItem('hiyori-v1')!==storageSnapshot;}
  catch{if(!storageIssue)storageIssue='write';}
  showStorageStatus();
});
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
function activity(){state.activity[today()]=(state.activity[today()]||0)+1;return save();}
let page='today',lesson=null,step=0,question=0,answer=null,quizDone=false,translate=true,breakdown=true,kanaType='h',kanaGroup='basic',kanaQuiz=null,review=null,flipped=false,voices=[],speechRun=0,selectedWords=new Set();
let selectedAnswer=null,questionScores=[],scenarioPoint=0,scenarioToken=0,scenarioReturn=null;
let guidePath='beginner';
let toastTimer;
let newVersion=false;
async function checkForUpdate(){
  const current=$('meta[name="hiyori-revision"]')?.content;
  if(!current||newVersion||document.visibilityState!=='visible')return;
  try{
    const response=await fetch('./version.json',{cache:'no-store'});
    if(!response.ok)return;
    const {revision}=await response.json();
    if(typeof revision!=='string'||!/^[a-f0-9]{20}$/.test(revision)||revision===current)return;
    newVersion=true;
    const notice=$('#version-notice');
    if(notice){
      notice.hidden=false;
      if(notice.getBoundingClientRect().bottom<0)toast('有新版本可用，完成練習後可到頁首查看。');
    }
  }catch{/* Keep the current session usable during a temporary network outage. */}
}
document.addEventListener('visibilitychange',checkForUpdate);
window.addEventListener?.('pageshow',checkForUpdate);
function toast(t){$('#toast').textContent=t;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),4500);}
const dueIds=()=>Object.keys(state.cards).filter(id=>state.cards[id].due<=Date.now());
const ruby=(jp,read)=>read&&read!==jp?`<ruby lang="ja">${esc(jp)}<rt>${esc(read)}</rt></ruby>`:`<span lang="ja">${esc(jp)}</span>`;
const readMap=[...allWords.filter(w=>/[一-龯]/.test(w.jp)),{jp:'林',reading:'りん'},{jp:'葵',reading:'あおい'},{jp:'来ました',reading:'きました'}].sort((a,b)=>b.jp.length-a.jp.length);
function annotated(t,focusReading=true){if(/\{[^{}]+\|[^{}]+\}/.test(t))return particleText(t.replace(/＿+/g,'＿'),'',focusReading);let out='',i=0;while(i<t.length){const w=readMap.find(w=>t.startsWith(w.jp,i));if(w){out+=`<span class="reading"${focusReading?' data-reading':''}>${ruby(w.jp,w.reading)}</span>`;i+=w.jp.length;}else{out+=esc(t[i++]);}}return out;}
const playButton=(t,label='聽發音')=>`<button class="sound" data-action="speak" data-text="${esc(t)}" aria-label="${esc(label)}" title="${esc(label)}">${icon('sound')}</button>`;
function refreshVoices(){voices=window.speechSynthesis?.getVoices().filter(v=>/^ja(?:-|_)/i.test(v.lang))||[];}
function syncListening(){
  const available=voices.length>0;
  document.querySelectorAll('[data-audio-note]').forEach(note=>{note.hidden=available;});
  document.querySelectorAll('[data-kana-answer]').forEach(option=>{option.disabled=!available||kanaQuiz?.answered;});
  const question=$('[data-listen-question]');
  if(!question?.querySelectorAll)return;
  const ready=available||question.querySelector('details')?.open;
  question.querySelectorAll('[data-answer]').forEach(option=>{option.disabled=answer!==null||!ready;});
}
if('speechSynthesis'in window){refreshVoices();speechSynthesis.addEventListener('voiceschanged',()=>{refreshVoices();syncListening();});}
function stopSpeech(){speechRun++;window.speechSynthesis?.cancel();document.querySelectorAll('.speaking').forEach(e=>e.classList.remove('speaking'));}
function speak(value,el,options={}){const texts=(Array.isArray(value)?value:[value]).filter(t=>typeof t==='string'&&t.trim()).map(plainJapanese);stopSpeech();if(!texts.length)return;if(!('speechSynthesis'in window)){toast('這個瀏覽器不支援合成語音，請使用支援語音的瀏覽器。');return;}refreshVoices();syncListening();if(!voices.length){toast('裝置尚未提供日文語音。請在系統語言設定安裝日文語音，或使用其他瀏覽器。');return;}const run=speechRun,voice=voices.find(v=>v.voiceURI===state.voice)||voices[0],rate=[.65,.85,1].includes(options.rate)?options.rate:state.rate;el?.classList.add('speaking');const play=i=>{if(run!==speechRun)return;if(i>=texts.length){el?.classList.remove('speaking');return;}const u=new SpeechSynthesisUtterance(texts[i]);u.lang='ja-JP';u.voice=voice;u.rate=rate;u.onend=()=>{if(run===speechRun)play(i+1);};u.onerror=e=>{if(run!==speechRun)return;el?.classList.remove('speaking');if(!['canceled','interrupted'].includes(e.error))toast('語音播放失敗，請再試一次或到「我的」切換聲音。');};speechSynthesis.speak(u);};play(0);}
const navigation = [
  ['today', 'home', '今日學習'], ['kana', 'book', '五十音'], ['vocab', 'cards', '單字'],
  ['particles', 'leaf', '助詞練習'], ['grammar', 'book', '基礎文法'], ['courses', 'cup', '情境課程'],
  ['phrasebook', 'pin', '日常會話'], ['reading', 'book', '生活短讀'], ['review', 'repeat', '每日複習'],
  ['mine', 'user', '我的學習']
];
const pageNames = new Map(navigation.map(([id, , label]) => [id, label]));
pageNames.set('guide', '使用指南');
const sitePages = new Set(pageNames.keys());
const historyNav=createNavigation(window,document,()=>({
  page,guidePath,
  filters:page==='grammar'?grammarUI.snapshot():page==='phrasebook'?phrasebookUI.snapshot():page==='vocab'?vocabularyUI.snapshot():null
}));
function openSection(section,id){
  if(id)historyNav.visit('#'+section+'/'+id,true);
  else if(page!==section)historyNav.visit('#'+section);
  const from=historyNav.entry().from;
  const application=window.history?lessons.find(l=>from?.hash==='#course/'+l.id):lesson;
  scenarioReturn=section==='grammar'&&application?.kind==='application'?application.id:null;
  stopSpeech();$('#detail').close();
  page=section;lesson=null;review=null;
}
function contextBack(){
  const from=historyNav.entry().from;
  if(!from||from.page===page||!pageNames.has(from.page)||scenarioReturn)return '';
  const name=from.search?'搜尋結果':from.hash.startsWith('#course/')?'情境課程':pageNames.get(from.page);
  return `<button class="back context-back" data-context-back>← 回到${name}</button>`;
}
function focusMain(){
  const target=$('#main-content h1')||$('#main-content');
  target?.setAttribute?.('tabindex','-1');
  target?.focus?.({preventScroll:true});
}
function focusSelector(element){
  if(element?.id)return '#'+element.id;
  if(!element?.dataset)return '';
  const entry=Object.entries(element.dataset).find(([name,value])=>name!=='text'&&/^[\p{L}\p{N}_:-]*$/u.test(value));
  if(!entry)return '';
  const [name,value]=entry;
  return '[data-'+name.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())+'="'+value+'"]';
}
function nav(p,track=true,articleId='',view=null,fromReview=false){
  if(track)historyNav.visit('#'+p+(articleId?'/'+articleId:''),!!articleId||fromReview);
  scenarioReturn=null;grammarUI.reset();particleUI.reset();phrasebookUI.reset();stopSpeech();$('#detail').close();
  page=p;lesson=null;review=null;
  if(p==='reading')readingUI.reset(articleId);
  if(view?.page===p){
    if(p==='grammar')grammarUI.restore(view.filters);
    if(p==='phrasebook')phrasebookUI.restore(view.filters);
    if(p==='vocab')vocabularyUI.restore(view.filters);
  }
  render();window.scrollTo(0,0);focusMain();
}
function restoreRoute(){
  const hash=window.location?.hash?.slice(1)||'today';
  const [section,id]=hash.split('/');
  const view=historyNav.entry().view;
  const anchorPage=new Map([['main-content',page],['pre-intermediate-grammar','grammar'],['scenario-application','courses']]).get(hash);
  if(anchorPage){
    if(page!==anchorPage||!$('#main-content'))nav(anchorPage,false);
    if(view)historyNav.restore(view);
    else document.getElementById?.(hash)?.scrollIntoView?.();
    return;
  }
  if(view?.guidePath&&guidePaths.some(p=>p.id===view.guidePath))guidePath=view.guidePath;
  const ui={grammar:grammarUI,particles:particleUI,phrasebook:phrasebookUI,vocab:vocabularyUI};
  if(section==='course'&&lessons.some(l=>l.id===id)&&hash==='course/'+id){
    startLesson(id,false);
  }else if(hash==='phrasebook/pocket'){
    phrasebookUI.reset();
    phrasebookUI.handle({dataset:{faction:'pocket'}},true);
  }else if(section==='reading'&&hasReading(id)&&hash==='reading/'+id){
    nav('reading',false,id);
  }else if(id&&ui[section]?.has?.(id)&&hash===section+'/'+id){
    ui[section].reset();
    const field={grammar:'glesson',particles:'plesson',phrasebook:'fopen'}[section];
    ui[section].handle({dataset:{[field]:id}},true);
  }else{
    const destination=section==='course'?'courses':sitePages.has(section)?section:'today';
    if(hash!==destination)window.history?.replaceState(null,'','#'+destination);
    nav(destination,false,'',view);
  }
  historyNav.restore(view);
}
function handleReturn(b){
  const d=b.dataset;
  if(d.contextBack!==undefined||b.matches?.('.sc-return'))return historyNav.back();
  const section=d.gaction==='overview'?'grammar':d.paction==='overview'?'particles':
    d.faction==='back'?'phrasebook':b.matches?.('.back[data-nav]')?d.nav:null;
  if(!section||!window.history)return false;
  if(historyNav.back(section))return true;
  if(!window.location.hash.includes('/'))return false;
  window.history.replaceState(null,'','#'+section);
  nav(section,false);
  return true;
}
function refreshScenarioTeaching(selector){
  const body=$('.lesson-body');
  if(body){body.innerHTML=grammarPage();syncFurigana();}
  else render();
  $(selector)?.focus({preventScroll:true});
}
function render(){
  const focus=focusSelector(document.activeElement);
  const removedFilterItem=document.activeElement?.matches?.('[data-vocab-save],[data-vocab-known]');
  const due=dueIds().length+dueGrammarSkills(state.grammar).length+dueParticleUsages(state.particles).length;
  const navItems=navigation.map(([id,i,label])=>`<a href="#${id}" data-nav="${id}" ${page===id?'aria-current="page"':''} class="nav-item ${page===id?'active':''}">${icon(i)}<span>${label}</span>${id==='review'&&due?`<b aria-label="${due} 項待複習">${due}</b>`:''}</a>`).join('');
  $('#app').innerHTML=`<a class="skip-link" data-skip-main href="#main-content">跳到主要內容</a>
    <aside class="sidebar">
      <a class="brand" href="#today" data-nav="today"><span class="brand-mark" aria-hidden="true">日</span><span>日和日語<small lang="en">Hiyori Japanese</small></span></a>
      <nav aria-label="學習專區">${navItems}</nav>
      <div class="local-note">進度保存在此瀏覽器</div>
    </aside>
    <div class="workspace">
      <header>
        <a class="mobile-brand" href="#today" data-nav="today">日和日語</a>
        <div class="breadcrumb">${pageNames.get(page)}</div>
        <div class="header-tools">
          <a class="learning-help" href="#guide" data-nav="guide" ${page==='guide'?'aria-current="page"':''}>使用指南</a>
          <label class="furi-label">振假名 <select id="furigana" aria-label="振假名顯示"><option value="all" ${state.furigana==='all'?'selected':''}>全部顯示</option><option value="tap" ${state.furigana==='tap'?'selected':''}>需要時顯示</option><option value="none" ${state.furigana==='none'?'selected':''}>全部隱藏</option></select></label>
        </div>
      </header>
      <main id="main-content" tabindex="-1">
        <aside class="version-notice" id="version-notice" role="status" ${newVersion?'':'hidden'}>
          <p>有新版本可用。請先完成目前練習，若有未保存的進度，請先匯出備份。</p>
          <div class="button-row"><button class="secondary" data-action="export">匯出此分頁進度</button><button class="secondary" data-action="reload">載入新版</button></div>
        </aside>
        <aside id="storage-conflict" class="storage-conflict" role="alert" ${storageMessage()?'':'hidden'}>${storageMessage()?storageActions():''}</aside>
        ${contextBack()}${page==='today'?home():page==='guide'?learningGuide(guidePath):page==='kana'?kanaPage():page==='vocab'?vocabularyUI.renderPage():page==='particles'?particleUI.renderPage():page==='grammar'?(scenarioReturn?`<button class="secondary sc-return" data-start="${scenarioReturn}">← 回到情境課程（未完成的題組會重新開始）</button>`:'')+grammarUI.renderPage():page==='courses'?(lesson?lessonPage():courses()):page==='phrasebook'?phrasebookUI.renderPage():page==='review'?reviewPage():page==='reading'?readingUI.renderPage():mine()}
      </main>
      <footer><span>日和日語</span><span>語音由裝置合成提供</span></footer>
    </div>`;
  syncFurigana();
  historyNav.arrangeReturns();
  historyNav.revealSection();
  if(focus&&!document.activeElement?.closest?.('#detail')){
    const target=document.querySelector(focus);
    if(target)target.focus({preventScroll:true});
    else if(removedFilterItem)$('#vocab-status')?.focus();
    else if(page==='mine'&&focus.startsWith('[data-save='))$('#favorites-title')?.focus();
  }
}
function heading(title,sub){return `<div class="page-heading"><h1>${title}</h1><p class="muted">${sub}</p></div>`;}
function art(){return `<svg class="hero-art" viewBox="0 0 430 280" fill="none" aria-hidden="true"><circle cx="280" cy="113" r="90" fill="#e8bd8f" opacity=".45"/><path d="M155 220c55-5 126-4 212 4" stroke="#c4a78a" stroke-width="2"/><path d="M314 191c-12-48-9-85 5-123m-9 65c-37-10-47-29-35-44 28 0 40 23 35 44Zm3-22c27-1 45-15 39-34-26-3-41 13-39 34Z" fill="#849475"/><path d="M286 164h58l-8 57h-41Z" fill="#b56f51"/><path d="m96 192 90-21 91 32-93 24-88-27Z" fill="#557568"/><path d="m96 182 90-21 91 32-93 24-88-27Z" fill="#f8f3e5" stroke="#557568" stroke-width="2"/><path d="m184 176 1 32m-71-22 50-12m-39 20 38-10" stroke="#c8c1a8" stroke-width="2"/><path d="M191 132h61v39c0 31-61 31-61 0Z" fill="#faf7e9"/><path d="M251 142h10c21 0 21 29 0 29h-9" stroke="#faf7e9" stroke-width="9"/><ellipse cx="221" cy="132" rx="30" ry="8" fill="#d7b395"/><ellipse cx="221" cy="133" rx="24" ry="5" fill="#8f6750"/><path d="M211 114c-13-16 9-20 0-36m21 35c-13-16 9-20 0-36" stroke="#fffaf0" stroke-width="3" stroke-linecap="round"/><g transform="rotate(-12 125 105)"><rect x="85" y="57" width="70" height="85" rx="9" fill="#fffdf5"/><text lang="ja" x="120" y="116" text-anchor="middle" fill="#31594a" font-size="47" font-family="serif">あ</text></g><path d="m166 55 4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1Z" fill="#c78051"/></svg>`;}
function home(){
  const current=lessons.find(l=>l.id===state.lastLesson)||lessons[0];
  const l=state.progress[current.id]?.complete?
    lessons.slice(lessons.indexOf(current)+1).find(item=>!state.progress[item.id]?.complete)||
    lessons.find(item=>!state.progress[item.id]?.complete)||current:current;
  const p=state.progress[l.id],returning=hasLearningHistory(state);
  const done=lessons.filter(item=>state.progress[item.id]?.complete).length;
  const due=dueIds().length,grammarDue=dueGrammarSkills(state.grammar).length,particlesDue=dueParticleUsages(state.particles).length;
  const known=Object.keys(state.kana).length,n=state.activity[today()]||0;
  const resume=p&&!p.complete?stepNames(l)[p.step]:'';
  return `<div class="home-heading"><h1>今日學習</h1><a class="secondary" href="#reading" data-nav="reading">生活短讀 ↗</a></div>
    <section class="hero home-hero" aria-labelledby="home-lesson-title">
      <div class="hero-content">
        <span class="home-status">${!returning?'開始學日文':p?.complete?'回看情境課':p?`接續第 ${p.step+1} 步 · ${resume}`:'推薦情境課'}</span>
        <h2 id="home-lesson-title">${l.title}</h2>
        <p>${l.desc} <span class="home-duration">約 ${l.time} 分鐘</span></p>
        <div class="hero-actions">
          <button class="primary" data-start="${l.id}">${!returning?'直接學第一句':p?.complete?'回看這堂課':p?(p.step===3?'重新開始本課練習':'繼續學習'):done?'開始下一課':'開始第一課'} ${icon('arrow')}</button>
          ${returning?(due?`<button class="secondary" data-action="start-review-quick">複習 ${Math.min(due,5)} 張詞卡</button>`:'<button class="secondary" data-nav="review">查看今日複習</button>'):'<button class="secondary" data-nav="kana">從五十音開始</button>'}
        </div>
        ${returning&&(due||grammarDue||particlesDue)?`<div class="home-review-links" aria-label="今日待複習">
          ${due?`<span>今日待複習 ${due} 個詞語</span>`:''}
          ${grammarDue?`<button class="text-link" data-action="home-grammar-review">複習文法 · ${grammarDue} 個概念</button>`:''}
          ${particlesDue?`<button class="text-link" data-action="home-particle-review">複習助詞 · ${particlesDue} 個用法</button>`:''}
        </div>`:''}
      </div>${art()}
    </section>
    <section class="home-daily" aria-labelledby="home-daily-title">
      <div class="home-daily-line"><h2 id="home-daily-title">今天的一句日文</h2><span lang="ja">ありがとうございます。</span><span>謝謝你。</span></div>
      <button class="listen-label" data-action="speak" data-text="ありがとうございます。">${icon('sound')} 聽發音</button>
    </section>
    <div class="stats"><div>${icon('book')}<span><small>已完成情境課</small><strong>${done}<em> / ${lessons.length} 課</em></strong></span></div><div>${icon('leaf')}<span><small>練習過的假名</small><strong>${known}<em> 個</em></strong></span></div><div>${icon('sun')}<span><small>累計學習日</small><strong>${Object.keys(state.activity).length}<em> 天</em></strong></span></div><div>${icon('check')}<span><small>今日練習活動</small><strong>${n}<em> / ${state.goal} 次</em></strong>${n>=state.goal?'<span class="goal-met">已達標</span>':''}</span></div></div>
    ${homeGuide(state)}
    <div class="home-grid home-explore"><div><div class="section-title"><h2>學習專區</h2></div><div class="quick-grid"><button class="quick-card" data-nav="review"><span class="tile-icon sage">${icon('repeat')}</span><h3>讓學過的，留在記憶裡</h3><p>${due?`今天有 ${due} 個詞語等你複習。`:'完成課程，把新詞語加入複習。'}</p><span class="text-link">${due?'開始複習':'看看複習卡'} ${icon('arrow')}</span></button><button class="quick-card" data-nav="kana"><span class="tile-icon sand kana-icon" lang="ja" aria-hidden="true">あ</span><h3>和五十音再熟悉一點</h3><p>聽一聽、點一點，從聲音認識日文。</p><span class="text-link">練習五十音 ${icon('arrow')}</span></button></div><button class="p-home-link" data-nav="particles"><span><strong>讓助詞，連起句子的意思</strong><small>在生活情境中比較地點、方式、接收對象與時間期限。</small></span><span aria-hidden="true">↗</span></button><button class="p-home-link g-home-link" data-nav="grammar"><span><strong>把詞語，組成你想說的話</strong><small>跟著圖解練習基本句型，再用日文描述經驗、給建議和說明條件。</small></span><span aria-hidden="true">↗</span></button><button class="p-home-link f-home-link" data-nav="phrasebook"><span><strong>需要的時候，有一句日文陪你</strong><small>十類日常會話，找商品、問轉乘、寄件、連網與遺失求助。可聽音、逐句演練、放大出示，或下載收藏小抄。</small></span><span aria-hidden="true">↗</span></button><div class="section-title lower"><h2>把日文帶進生活</h2><button class="text-link" data-nav="courses">所有課程 ${icon('arrow')}</button></div><div class="mini-courses">${lessons.slice(1,3).map(l=>`<button class="mini-course" data-start="${l.id}"><span class="tile-icon ${l.color}">${icon(l.icon)}</span><span><small>${l.category}</small><h3>${l.short}</h3><p>初級 · ${l.time} 分鐘</p></span>${icon('arrow')}</button>`).join('')}</div></div></div>`;
}
function courses(){return heading('情境課程','從問候、車站轉乘到旅館寄放行李。選一個情境，把學過的文法說出來。')+'<div class="course-reading-link"><a class="secondary" href="#reading" data-nav="reading">練習閱讀生活通知 ↗</a></div>'+scenarioCourseList(lessons,state.progress,icon);}
function startLesson(id,track=true){const chosen=lessons.find(l=>l.id===id);if(!chosen)return;if(track)historyNav.visit('#course/'+id,true);stopSpeech();$('#detail').close();page='courses';lesson=chosen;scenarioReturn=null;scenarioPoint=0;scenarioToken=0;selectedAnswer=null;questionScores=[];if(track){state.lastLesson=id;state.progress[id]??={step:0,complete:false};}step=state.progress[id]?.step??0;question=0;answer=null;quizDone=false;selectedWords=new Set(lesson.words.map(w=>w.id));if(track)save();render();window.scrollTo(0,0);focusMain();}
const stepNames=l=>[l.notice?'看公告與對話':'聽一聽','認識單字','看懂句型','換你試試','今天學會了'];
function lessonPage(){const names=stepNames(lesson);return `<button class="back" data-nav="courses">← 所有情境課</button><div class="lesson-heading"><div><p class="eyebrow">第 ${String(lessons.indexOf(lesson)+1).padStart(2,'0')} 課 · ${lesson.category}</p><h1>${lesson.title}</h1></div><span class="pill">${icon('clock')} 約 ${lesson.time} 分鐘</span></div><div class="steps" role="group" aria-label="課程步驟">${names.map((n,i)=>`<button data-step="${i}" class="${step===i?'current':i<step?'past':''}" ${step===i?'aria-current="step"':''} ${i>unlockedStep()?'disabled':''}><span aria-hidden="true">${i+1}</span>${n}</button>`).join('')}</div><section class="lesson-body" tabindex="-1">${step===0?dialoguePage():step===1?wordsPage():step===2?grammarPage():step===3?practicePage():finishPage()}</section><div class="lesson-controls">${step>0?'<button class="secondary" data-action="prev">← 上一步</button>':'<span></span>'}${step<3?'<button class="primary" data-action="next">下一步 '+icon('arrow')+'</button>':''}</div>`;}
function scenarioSpeaking(prompt){
  if(!prompt)return '';
  return `<section class="sc-notice sc-speaking" aria-labelledby="sc-speaking-title">
    <h2 id="sc-speaking-title">先試著開口</h2>
    <p>${esc(prompt.prompt)}</p>
    <details>
      <summary>看日文示範</summary>
      <p class="jp-line" lang="ja">${annotated(prompt.jp)} ${playButton(prompt.jp,'播放口說示範')}</p>
      <p>${esc(prompt.zh)}</p>
    </details>
  </section>`;
}
function dialoguePage(){return `${scenarioNotice(lesson,translate)}${scenarioSpeaking(lesson.speaking)}<div class="section-title"><div><h2>聽情境對話</h2><p class="muted">可以重複聽，也可以先關閉中文試試看。</p></div><button class="secondary" data-action="translation">${translate?'隱藏':'顯示'}中文</button></div><button class="listen-label" data-action="speak" data-text="${esc(lesson.dialogue.map(d=>d[1]).join(' '))}">${icon('sound')} 播放整段對話</button><div class="dialogue">${lesson.dialogue.map(([name,jp,zh],i)=>`<div class="dialogue-row ${name==='你'?'self':''}"><div class="speaker">${name==='你'?'你':name.slice(0,1)}</div><div class="bubble"><small>${name}</small><div class="jp-line">${annotated(jp)} ${playButton(jp)}</div>${translate?`<p>${zh}</p>`:''}</div></div>`).join('')}</div><div class="tip">${icon('leaf')} 小提示：先聽整段，再點擊單句的聲音，慢慢跟上節奏。</div>`;}
function wordsPage(){return `<h2>本課 ${lesson.words.length} 個單字</h2><p class="muted">點擊單字查看例句，也可以收藏，留著下次查找。</p><div class="word-grid">${lesson.words.map(w=>`<div class="word-card"><button class="word-main" data-word="${w.id}">${ruby(w.jp,w.reading)}<small>${esc(w.zh)}</small></button>${playButton(w.reading)}<button class="save-word ${state.saved.includes(w.id)?'saved':''}" data-save="${w.id}" aria-label="${state.saved.includes(w.id)?'取消收藏':'收藏'}${w.jp}">${icon('star')}</button></div>`).join('')}</div><div class="tip">${icon('book')} 想一想：「${lesson.words[1].zh}」的日文怎麼說？點開卡片確認讀音。</div>`;}
function grammarPage(){if(lesson.kind==='application')return scenarioTeaching(lesson,scenarioPoint,scenarioToken);return `<div class="section-title"><div><h2>一句話，一塊一塊看懂</h2><p class="muted">點擊句子中的詞語，了解它在這裡的作用。</p></div><button class="secondary" data-action="breakdown">${breakdown?'收起':'展開'}拆解</button></div><div class="sentence-box"><div class="sentence" lang="ja">${lesson.sentence.map(([jp,r,tag],i)=>`<button data-token="${i}" class="token token-${i%4}">${ruby(jp,r)}${breakdown?`<small lang="zh-Hant">${tag}</small>`:''}</button>`).join('')}<span>。</span>${playButton(lesson.sentence.map(t=>t[0]).join('')+'。')}</div><p>${lesson.translation}</p></div><div class="pattern"><span class="eyebrow">帶走這個句型</span><h2 lang="ja">${lesson.pattern}</h2><p>${lesson.explain}</p></div><div class="tip">${icon('leaf')} 同一個助詞在不同句子裡，可能有不同作用。這裡先記住本句的用法。</div>`;}
function practicePage(){
  if(quizDone)return '<div class="empty"><span class="success-mark">'+icon('check')+'</span><h2>本課練習完成</h2><div class="sc-score">'+questionScores.filter(Boolean).length+' / '+lesson.questions.length+'</div><p>'+(storageMessage()?'本次結果暫留在此分頁，請先匯出備份。':'本次首次作答的結果已保存。')+'完成表示做完練習，可以回看解析後再練習。</p><button class="primary" data-action="next">查看學習成果 '+icon('arrow')+'</button></div>';
  const q=lesson.questions[question],correct=answer===true,accepted=acceptedScenarioAnswers(q),shown=q.type==='input'?(accepted.some(a=>/[一-龯]/.test(a))?accepted.filter(a=>/[一-龯]/.test(a)):accepted):accepted.map(i=>q.options[i]);
  const labels=shown.map(a=>q.type==='input'?q.text.replace(/＿+/g,scenarioAnswerMarkup(q,a)):a);
  const exerciseText=lesson.explicitReadings
    ? (text,focusReading=true)=>particleText(text,'',focusReading)
    : annotated;
  return '<div class="exercise" tabindex="-1"'+(q.audio?' data-listen-question':'')+'><div class="section-title"><span class="eyebrow">練習 '+(question+1)+' / '+lesson.questions.length+'</span><span class="pill">'+({listen:'聽力理解',input:'句型填空',choice:'情境選答'})[q.type]+'</span></div>'+(lesson.kind==='application'?'<p class="sc-practice-note">每題首次作答會計入文法練習，做完六題後才記錄本次成績。離開後，未完成題組會重新開始。</p>':'')+'<h2>'+exerciseText(q.q)+'</h2>'+(q.text?'<div class="exercise-text" lang="ja">'+exerciseText(q.text)+'</div>':'')+(q.audio?'<button class="audio-prompt" data-action="speak" data-text="'+esc(q.audio)+'">'+icon('sound')+' 點擊聽題目</button>':'')+(q.audio?'<p data-audio-note role="status" '+(voices.length?'hidden':'')+'>目前沒有可用的日文語音。可先展開原句，再完成這題的閱讀練習。</p><details class="sc-transcript"><summary>看日文原句</summary><p lang="ja">'+exerciseText(q.audio)+'</p></details>':'')+(q.type==='input'?'<form id="answer-form"><label for="answer-input">日文答案</label><div class="input-row"><input id="answer-input" lang="ja" autocomplete="off" value="'+(answer!==null?esc(selectedAnswer):'')+'" placeholder="輸入日文（漢字或假名）" '+(answer!==null?'disabled':'')+'><button class="primary" '+(answer!==null?'disabled':'')+'>確認答案</button></div></form>':'<div class="options">'+q.options.map((o,i)=>'<button data-answer="'+i+'" '+(answer!==null||(q.audio&&!voices.length)?'disabled':'')+' class="'+(answer!==null&&accepted.includes(i)?'correct':'')+'"><span>'+['A','B','C'][i]+'</span><span class="sc-choice-text">'+exerciseText(o,false)+'</span></button>').join('')+'</div>')+(answer!==null?'<div class="feedback sc-feedback '+(correct?'good':'retry')+'" tabindex="-1" role="status"><strong>'+(correct?'答對了':'答錯了')+'</strong>'+(!correct&&q.wrong?.[Number(selectedAnswer)]?'<p>'+q.wrong[Number(selectedAnswer)]+'</p>':'')+'<p>'+q.why+'</p><strong>可接受答案</strong>'+labels.map(a=>'<span class="sc-feedback-answer">'+exerciseText(a)+'</span>').join('')+(q.grammar?scenarioGrammarLinks([q.grammar]):'')+'<button class="primary" data-action="next-question">'+(question===lesson.questions.length-1?'完成練習':'下一題')+' '+icon('arrow')+'</button></div>':'')+'</div>';
}
function finishPage(){if(!canFinishCourse(lesson,state.progress[lesson.id]))return '<div class="sc-missing">請先完成本課練習，再保存完成紀錄。</div>';return `<div class="finish"><span class="success-mark">${icon('leaf')}</span><p class="eyebrow">小小成就，值得記住</p><h2>${lesson.kind==='application'?'今天，練習了如何'+lesson.goal+'。':'現在，你能'+lesson.goal+'了。'}</h2><p class="muted">把今天的重點加入複習，讓這份熟悉感留下來。</p><div class="finish-words">${lesson.words.map(w=>`<label><input type="checkbox" data-select-word="${w.id}" ${selectedWords.has(w.id)?'checked':''}>${ruby(w.jp,w.reading)}<small>${esc(w.zh)}</small></label>`).join('')}</div><button class="primary" data-action="complete">加入複習並完成 ${icon('check')}</button></div>`;}
function kanaPage(){const rows=kanaGroup==='combo'?comboRows:kanaRows.filter(r=>r.some(k=>k?.group===kanaGroup));return `${heading('五十音','點擊假名聽發音，再用小測驗練習辨認。')}${writingBanner()}<div class="kana-toolbar"><div class="segmented"><button data-kana-type="h" class="${kanaType==='h'?'selected':''}">平假名</button><button data-kana-type="k" class="${kanaType==='k'?'selected':''}">片假名</button></div><label class="check-label"><input type="checkbox" id="romaji" ${state.romaji?'checked':''}> 顯示羅馬字</label></div><div class="tabs">${[['basic','基本音'],['voiced','濁音・半濁音'],['combo','拗音']].map(([g,t])=>`<button data-kana-group="${g}" class="${kanaGroup===g?'selected':''}">${t}</button>`).join('')}</div><div class="kana-layout"><section class="kana-table"><div class="kana-vowels">${(kanaGroup==='combo'?['a','u','o']:['a','i','u','e','o']).map(v=>`<span lang="ja-Latn">${v}</span>`).join('')}<span>練習</span></div>${rows.map((r,ri)=>`<div class="kana-row ${kanaGroup==='combo'?'combo':''}">${r.map(k=>k?`<button class="kana-cell ${state.kana[kanaType+k.h]?'learned':''} ${state.writing[k[kanaType]]?'has-writing':''}" data-kana="${k.h}" aria-label="${k[kanaType]}，點擊發音"><span lang="ja">${k[kanaType]}</span>${state.romaji?`<small lang="ja-Latn">${k.r}</small>`:''}</button>`:'<div class="kana-blank"></div>').join('')}<button class="row-practice" data-kana-quiz="${ri}" aria-label="練習這一行">${icon('arrow')}</button></div>`).join('')}</section><aside class="kana-guide"><span class="tile-icon sand kana-icon" lang="ja" aria-hidden="true">あ</span><h3>先聽，再跟著念。</h3><p>點擊任一假名，看看例詞。基本假名可進入手寫練習；右邊的箭頭是聽音測驗。</p><hr><h4>長音</h4><p>把母音延長一拍：<button class="inline-sound" data-action="speak" data-text="おばさん。おばあさん。">おばさん / おばあさん ${icon('sound')}</button></p><h4>促音「っ」</h4><p>小小的「っ」占一拍，短暫停頓：<button class="inline-sound" data-action="speak" data-text="きて。きって。">きて / きって ${icon('sound')}</button></p><h4>撥音「ん」</h4><p>「ん」也占一拍，例如「ほん」是兩拍。</p><small>語音為裝置合成；單音與自然句子的聲音可能略有不同。</small></aside></div>`;}
function writingBanner(){const list=Object.values(state.writing);const trace=list.filter(p=>p.trace>0).length,free=list.filter(p=>p.free>0).length;const last=state.lastWriting[kanaType],char=last||(kanaType==='h'?'あ':'ア');return `<div class="writing-banner"><span class="writing-symbol" lang="ja" aria-hidden="true">${char}</span><div><h3>用手寫，記住每個假名。</h3><p>點選下方字卡，再按「練習手寫」就能練指定的字。基本假名共 92 字。</p><div class="writing-stats"><span>描寫過 ${trace} 字</span><span>自由書寫過 ${free} 字</span></div></div><button class="primary" data-writing="${char}">${last?'繼續上次手寫「'+char+'」':'開始手寫練習「'+char+'」'} →</button></div>`;}
const writingCharacters=new Set(kanaRows.flat().filter(k=>k?.group==='basic').flatMap(k=>[k.h,k.k]));
const hasHandwriting=char=>writingCharacters.has(char);
const loadHandwriting=()=>import('./handwriting/handwriting.js');
let writingRequest=0;
async function startWriting(char){
  if(!hasHandwriting(char))return;
  const request=++writingRequest,scrollY=window.scrollY,fromCard=$('#detail').open;
  const card=$('#detail').firstElementChild,origin=page;
  let module;
  try{module=await loadHandwriting();}
  catch{if(request===writingRequest)toast('手寫教材載入失敗，請確認連線後再試一次。');return;}
  if(request!==writingRequest||origin!==page||(fromCard&&(!$('#detail').open||$('#detail').firstElementChild!==card)))return;
  stopSpeech();$('#detail').close();
  const type=char.charCodeAt(0)<0x30a0?'h':'k';
  const sequence=kanaRows.flat().filter(k=>k?.group==='basic').map(k=>k[type]);
  const remember=c=>{state.lastWriting[type]=c;save();};
  remember(char);
  module.openHandwriting({char,sequence,speak,getProgress:c=>state.writing[c],onChoose:remember,onComplete:(c,mode)=>{
    state.writing[c]??={trace:0,free:0,lastAt:''};state.writing[c][mode]++;state.writing[c].lastAt=today();return activity();
  },onClose:()=>{
    stopSpeech();render();
    const key=type==='h'?char:String.fromCharCode(char.charCodeAt(0)-96);
    document.querySelector(fromCard?`[data-kana="${key}"]`:'.writing-banner [data-writing]')?.focus({preventScroll:true});
    window.scrollTo({top:scrollY,behavior:'instant'});
  }});
}
let detailTrigger='',detailPage=null;
function detail(html){
  const dialog=$('#detail');
  if(!dialog.open){
    detailTrigger=focusSelector(document.activeElement);
    detailPage=page;
  }
  dialog.innerHTML=`<button class="dialog-close" data-action="close" aria-label="關閉">${icon('close')}</button><p data-storage-warning class="storage-conflict" role="alert" ${storageMessage()?'':'hidden'}>${storageMessage()}</p>${html}`;
  const title=dialog.querySelector?.('.big-kana, h2');
  if(title){
    title.id='detail-title';
    title.tabIndex=-1;
    dialog.setAttribute('aria-labelledby',title.id);
    dialog.removeAttribute('aria-label');
  }else{
    dialog.setAttribute?.('aria-label','學習內容');
    dialog.removeAttribute?.('aria-labelledby');
  }
  syncFurigana();
  if(!dialog.open)dialog.showModal();
  title?.focus({preventScroll:true});
}
function showWord(id){const w=studyWord(id);detail(`<span class="eyebrow">單字小筆記</span><h2 class="detail-word">${ruby(w.jp,w.reading)}</h2><p>${esc(w.zh)}</p>${playButton(w.reading)}<div class="pattern"><small>放進句子裡</small>${vocabularyUI.studyExample(w)}</div><button class="secondary" data-save="${id}">${state.saved.includes(id)?'★ 已收藏':'☆ 收藏單字'}</button>`);}
function showKana(h){const k=[...kanaRows.flat(),...comboRows.flat()].find(k=>k?.h===h),char=k[kanaType],p=state.writing[char];detail(`<span class="eyebrow">${kanaType==='h'?'平假名':'片假名'}</span><div class="big-kana" lang="ja">${char} <span>${k[kanaType==='h'?'k':'h']}</span></div><p lang="ja-Latn">${k.r}</p><div class="kana-card-actions"><button class="secondary" data-action="speak" data-text="${k.h}">${icon('sound')} 聽發音</button>${hasHandwriting(char)?`<button class="primary" data-writing="${char}">練習手寫「${char}」 →</button>`:''}</div>${hasHandwriting(char)?`<p class="writing-status">描寫 ${p?.trace||0} 次 · 自由書寫 ${p?.free||0} 次</p><p class="muted small">直接從「${char}」開始，看筆順、跟著描，再試著自己寫。</p>`:'<p class="muted small">手寫練習目前提供 92 個基本假名，可切換到「基本音」開始。</p>'}${k.example?`<div class="pattern"><small>例詞</small><h2 lang="ja">${k.example[0]}</h2><p>${k.example[1]}</p>${playButton(k.example[0])}</div>`:'<p class="muted">拗音由前面的假名與小寫的「ゃ・ゅ・ょ」組成，合起來算一拍。</p>'}`);speak(k.h);}

function startKanaQuiz(ri){const rows=kanaGroup==='combo'?comboRows:kanaRows.filter(r=>r.some(k=>k?.group===kanaGroup));const pool=rows[ri]?.filter(Boolean);if(!pool?.length)return;const all=rows.flat().filter(Boolean);const questions=Array.from({length:5},(_,i)=>{const target=pool[i%pool.length];const others=shuffled(all.filter(k=>k.h!==target.h)).slice(0,3);return {target,options:shuffled([target,...others])};});refreshVoices();kanaQuiz={questions,index:0,score:0,answered:false};renderKanaQuiz();}
function renderKanaQuiz(){const z=kanaQuiz;if(z.index===5){detail(`<div class="empty"><span class="success-mark">${icon('check')}</span><h2>聽音練習完成</h2><p>這次答對 ${z.score} / 5 題。</p><p>答對的假名已標記在字表上，隨時可以再練習。</p><button class="primary" data-action="close">回到五十音</button></div>`);render();return;}const q=z.questions[z.index];detail(`<span class="eyebrow">聽音選假名 ${z.index+1} / 5</span><h2>你聽到哪一個聲音？</h2><button class="audio-prompt" data-action="speak" data-text="${q.target.h}">${icon('sound')} 播放題目</button><p data-audio-note role="status" ${voices.length?'hidden':''}>目前沒有可用的日文語音。可重試播放，或關閉測驗回五十音字表。</p><div class="kana-options">${q.options.map(k=>`<button data-kana-answer="${k.h}" ${z.answered||!voices.length?'disabled':''} class="${z.answered&&k.h===q.target.h?'correct':''}">${k[kanaType]}</button>`).join('')}</div>${z.answered?`<div class="feedback"><p>${z.correct?'答對了':`正確答案是「${q.target[kanaType]}」。再聽一次記住它。`}</p><button class="primary" data-action="next-kana">${z.index===4?'查看結果':'下一題'}</button></div>`:''}`);}
function addReviewWord(word){
  if(isVocabularyInReview(word.id,state.cards))return;
  const next={...state,cards:{...state.cards,[word.id]:{due:Date.now(),interval:0,reps:0}}};
  if(save(next)){
    state=next;
    render();
    toast('已加入每日複習');
  }
}
function startReview(limit){
  const queue=dueIds().slice(0,limit);
  if(page!=='review')nav('review');
  if(!queue.length)return;
  review={queue,count:0};
  flipped=false;
  render();
  window.scrollTo(0,0);
  focusMain();
}
function otherReviews(){
  const grammar=dueGrammarSkills(state.grammar).length;
  const particles=dueParticleUsages(state.particles).length;
  function item(title,count,unit,action,section,iconName){
    return `<section class="review-option">
      <div class="review-label">${icon(iconName)}<h2>${title}</h2></div>
      <p>${count?`有 <strong>${count}</strong> 個${unit}待複習`:`目前沒有待複習的${unit}`}</p>
      ${count?`<button class="secondary" data-action="${action}">複習${title} ${icon('arrow')}</button>`:`<button class="text-link" data-nav="${section}">前往${title}專區 →</button>`}
    </section>`;
  }
  return `<div class="review-options">${item('文法',grammar,'概念','home-grammar-review','grammar','book')}${item('助詞',particles,'用法','home-particle-review','particles','leaf')}</div>`;
}
function reviewPage(){
  if(!review){
    const count=dueIds().length,total=Object.keys(state.cards).length;
    return `${heading('每日複習','先回想詞語，再用句子練習文法和助詞。各區依自己的進度安排複習。')}
      <section class="review-words">
        <div><div class="review-label">${icon('repeat')}<h2>詞語卡</h2></div>
        <p>${count?`今天有 <strong>${count}</strong> 張詞卡待複習`:total?'今天的詞卡已複習完畢。':'從單字或情境課程加入第一張詞卡。'}</p>
        ${total?`<small>複習庫共有 ${total} 張詞卡${count?' · 每次最多 10 張':''}</small>`:''}</div>
        ${count?`<button class="primary" data-action="start-review">開始複習 ${icon('arrow')}</button>`:'<button class="secondary" data-nav="courses">去學一課 '+icon('arrow')+'</button>'}
      </section>${otherReviews()}`;
  }
  if(!review.queue.length)return `<div class="empty review-start"><span class="success-mark">${icon('check')}</span><h1>今天又更熟悉一點了。</h1><p>這一組完成了 ${review.count} 次回想。${storageMessage()?'複習排程暫留在此分頁，請先匯出備份。':'已依照你的作答安排下一次複習。'}</p><button class="primary" data-nav="review">返回複習總覽</button></div>${otherReviews()}`;
  const w=studyWord(review.queue[0]);return `<div class="review-top"><button class="back" data-nav="review">← 稍後繼續</button><span>剩餘 ${review.queue.length} 張 · 已回想 ${review.count} 次</span></div><div class="flashcard"><span class="eyebrow">${lessons.find(l=>l.id===w.lesson)?.short||w.levels[0]+' 參考'}</span><h1>${flipped?ruby(w.jp,w.reading):esc(w.jp)}</h1>${playButton(w.reading)}${flipped?`<h2 tabindex="-1">${esc(w.zh)}</h2>${vocabularyUI.studyExample(w)}<p class="muted">這個詞，你記得多清楚？</p><div class="rating"><button data-rate="again">還不熟<small>稍後再練</small></button><button data-rate="hard">想了一下<small>較快再見</small></button><button data-rate="good">記得<small>延長間隔</small></button></div>`:'<p class="muted">先想一想，它是什麼意思？</p><button class="primary" data-action="flip">顯示答案</button>'}</div>`;}
function mine(){refreshVoices();return `${heading('我的學習','收藏喜歡的詞語，也把學習方式調整成適合自己的樣子。')}<section class="lg-returning" aria-label="使用指南"><div><strong>找到適合你的學習起點</strong><p>依程度與目標，看看怎麼安排學習。</p></div><button class="secondary" data-nav="guide">打開使用指南 ↗</button></section><div class="settings-grid"><section class="panel"><h2>學習偏好</h2><label class="setting-row">每日練習活動目標<select id="goal">${[5,10,15].map(n=>`<option value="${n}" ${state.goal===n?'selected':''}>${n} 次</option>`).join('')}</select></label><p class="activity-hint">每次答題、詞卡自評、手寫完成與情境結課各計一次。生活短讀自測不計入。</p><label class="setting-row">合成語音速度<select id="rate">${[[.65,'慢速'],[.85,'稍慢'],[1,'自然']].map(([v,n])=>`<option value="${v}" ${state.rate===v?'selected':''}>${n}</option>`).join('')}</select></label><label class="setting-row">日文聲音<select id="voice"><option value="">自動選擇</option>${voices.map(v=>`<option value="${esc(v.voiceURI)}" ${state.voice===v.voiceURI?'selected':''}>${esc(v.name)}</option>`).join('')}</select></label><p class="small muted">${voices.length?`已找到 ${voices.length} 個日文合成聲音。`:'目前裝置未提供日文聲音，請安裝系統日文語音或換用其他瀏覽器。'}聲音選項由你的裝置提供。</p><button class="secondary" data-action="speak" data-text="こんにちは。今日も一緒に日本語を勉強しましょう。">${icon('sound')} 試聽聲音</button></section><section class="panel"><h2>學習進度與備份</h2><p>進度保存在目前的瀏覽器。更換裝置或清除瀏覽資料前，可以先匯出備份。</p><div class="backup-status">${storageMessage()?'目前無法保存，請匯出備份':'瀏覽器儲存可用'}</div><div class="button-row"><button class="secondary" data-action="export">匯出進度</button><button class="secondary" data-action="import">匯入進度</button><input type="file" id="import-file" accept="application/json,.json" hidden></div><p class="small muted">匯入前會顯示內容供你確認，並提供現有進度備份。</p></section></div><div class="section-title lower"><h2 id="favorites-title" tabindex="-1">我的收藏 <span class="count">${state.saved.length}</span></h2></div>${state.saved.length?`<div class="word-grid">${state.saved.map(id=>{const w=studyWord(id);return `<div class="word-card"><button class="word-main" data-word="${id}">${ruby(w.jp,w.reading)}<small>${esc(w.zh)}</small></button>${playButton(w.reading)}<button class="save-word saved" data-save="${id}" aria-label="取消收藏${w.jp}">${icon('star')}</button></div>`;}).join('')}</div>`:'<div class="empty small-empty"><span class="tile-icon sand">'+icon('star')+'</span><h3>把喜歡的詞語，留在這裡。</h3><p>在課程的單字卡上點擊星星，就能隨時回來查看。</p><button class="text-link" data-nav="courses">探索情境課程 '+icon('arrow')+'</button></div>'}`;}
function unlockedStep(){
  const p=state.progress[lesson.id];
  return p?.complete?4:Math.max(step,p?.maxStep||0,p?.attempts?3:0);
}
function moveStep(n){
  if(n===4&&!canFinishCourse(lesson,state.progress[lesson.id])){toast('請先完成本課六題練習。');return;}
  stopSpeech();
  const reached=unlockedStep();
  step=Math.max(0,Math.min(4,n));
  state.lastLesson=lesson.id;
  const progress=state.progress[lesson.id]={complete:false,...state.progress[lesson.id],step};
  if(reached>step)progress.maxStep=reached;
  else delete progress.maxStep;
  save();render();window.scrollTo(0,0);
  $('[data-step="'+step+'"]')?.focus({preventScroll:true});
}
function checkAnswer(v){if(answer!==null||quizDone||!lesson||step!==3)return;const q=lesson.questions[question];if(!q)return;const result=recordScenarioAnswer(state.grammar,q,v);if(result===null){toast('請先填入有效的日文答案。');return;}answer=result;selectedAnswer=v;questionScores[question]=result;activity();render();document.querySelector('.sc-feedback')?.focus?.({preventScroll:true});document.querySelector('.sc-feedback')?.scrollIntoView?.({block:'nearest',behavior:'auto'});}
let pendingImport=null,importRequest=0;
function previewImport(incoming){
  const size=o=>Object.keys(o).length;
  const rows=[
    ['有進度的課程',p=>size(p.progress)],['已完成課程',p=>Object.values(p.progress).filter(c=>c.complete).length],
    ['複習詞語',p=>size(p.cards)],['單字收藏',p=>p.saved.length],['已熟悉單字',p=>p.mastered.length],
    ['假名紀錄',p=>size(p.kana)],['手寫字數',p=>size(p.writing)],['助詞課程',p=>size(p.particles.lessons)],
    ['助詞用法',p=>size(p.particles.skills)],['文法課程',p=>size(p.grammar.lessons)],['文法概念',p=>size(p.grammar.skills)],
    ['會話收藏',p=>p.phrasebook.saved.length],['最近看過',p=>p.phrasebook.recent.length],
    ['會話自選',p=>size(p.phrasebook.selections)],['活動天數',p=>size(p.activity)]
  ].map(([label,count])=>[label,count(state),count(incoming)]);
  const less=rows.some(([,before,after])=>before>after);
  const visibleRows=rows.filter(([,before,after],i)=>i<4||before||after);
  const invalid=storageIssue==='invalid';
  detail(`<h2>匯入這份進度？</h2>
    <p>會取代現有進度、複習排程和偏好設定，不會合併。${less?'部分紀錄數量會減少，請先備份。':''}</p>
    <table class="import-counts"><thead><tr><th scope="col">紀錄</th><th scope="col">${invalid?'暫存':'此分頁'}</th><th scope="col">匯入後</th></tr></thead>
    <tbody>${visibleRows.map(([label,before,after])=>`<tr><th scope="row">${label}</th><td>${before}</td><td>${after<before?'減至 ':''}${after}</td></tr>`).join('')}</tbody></table>
    ${state.goal!==incoming.goal?`<p>每日目標將從 ${state.goal} 次改為 ${incoming.goal} 次。</p>`:''}
    ${invalid?'<p><button class="secondary" data-action="export-raw">下載原始資料</button></p><label class="import-replace"><input type="checkbox" id="replace-invalid"> 我了解匯入會覆蓋目前無法讀取的原始資料。</label>':''}
    <p id="import-error" role="alert" tabindex="-1" hidden></p>
    <div class="button-row"><button class="secondary" data-action="export">備份此分頁進度</button><button class="secondary" data-action="close">取消</button><button class="primary" data-action="confirm-import">確認匯入</button></div>`);
}
function confirmImport(){
  if(!pendingImport)return;
  const replace=storageIssue==='invalid',error=$('#import-error');
  const report=message=>{error.textContent=message;error.hidden=false;error.focus();};
  if(replace&&!$('#replace-invalid')?.checked){
    report('請先確認是否要覆蓋原始資料。');
    return;
  }
  if(!save(pendingImport,replace)){
    report(storageConflict||storageIssue==='read'?'匯入失敗，原有進度未被取代。請先匯出此分頁進度並重新載入。':'匯入失敗，原有進度未被取代。請檢查儲存空間與權限，再按「確認匯入」重試。');
    return;
  }
  grammarUI.reset();particleUI.reset();phrasebookUI.reset();
  state=pendingImport;pendingImport=null;
  $('#detail').close();render();
  toast('進度已匯入');
}
function downloadPhrasebook(content,format){if(!['html','txt'].includes(format))return;const url=URL.createObjectURL(new Blob([content],{type:format==='html'?'text/html;charset=utf-8':'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=`hiyori-travel-phrases.${format}`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function exportProgress(raw=false){if(raw&&storageIssue!=='invalid')return;const url=URL.createObjectURL(new Blob([raw?storageSnapshot:JSON.stringify(state,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=`hiyori-${raw?'original':'progress'}-${today()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
document.addEventListener('click',e=>{const b=e.target.closest('button,a[data-nav],a[data-skip-main],a[data-reading-open]');if(!b||b.disabled)return;if(b.matches?.('a')&&(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey))return;historyNav.source(b);
if(handleReturn(b)){e.preventDefault?.();return;}
if(b.dataset.skipMain!==undefined){e.preventDefault();$('#main-content')?.focus();$('#main-content')?.scrollIntoView();return;}if(b.dataset.scpoint!==undefined){const i=Number(b.dataset.scpoint);if(lesson?.kind==='application'&&step===2&&Number.isInteger(i)&&lesson.points[i]){stopSpeech();scenarioPoint=i;scenarioToken=0;refreshScenarioTeaching('[data-scpoint="'+i+'"]');}return;}if(b.dataset.sctoken!==undefined){const i=Number(b.dataset.sctoken);if(lesson?.kind==='application'&&step===2&&Number.isInteger(i)&&lesson.points[scenarioPoint].parts[i]){scenarioToken=i;refreshScenarioTeaching('[data-sctoken="'+i+'"]');}return;}if(b.dataset.guidePath!==undefined){const id=b.dataset.guidePath;if(guidePaths.some(p=>p.id===id)){guidePath=id;if(page!=='guide')nav('guide');else{stopSpeech();render();}$('#lg-route-title')?.focus({preventScroll:true});$('#lg-route')?.scrollIntoView({block:'start',behavior:'auto'});}return;}if(b.dataset.readingOpen){e.preventDefault();if(hasReading(b.dataset.readingOpen))nav('reading',true,b.dataset.readingOpen);return;}if(page==='reading'&&readingUI.handle(b))return;if(page==='vocab'&&vocabularyUI.handle(b))return;if(phrasebookUI.handle(b))return;if(grammarUI.handle(b))return;if(particleUI.handle(b))return;if(b.dataset.nav){e.preventDefault();nav(b.dataset.nav);return;}if(b.dataset.writing){startWriting(b.dataset.writing);return;}if(b.dataset.start){startLesson(b.dataset.start);return;}if(b.dataset.word){showWord(b.dataset.word);return;}if(b.dataset.save){
  const id=b.dataset.save,remove=state.saved.includes(id);
  const next={...state,saved:remove?state.saved.filter(x=>x!==id):[...state.saved,id]};
  if(!save(next))return;
  state=next;render();
  if($('#detail').open){showWord(id);$('#detail [data-save]')?.focus();}
  toast(remove?'已取消收藏':'已加入收藏');
  return;
}if(b.dataset.token!==undefined){const [jp,r,tag,ex]=lesson.sentence[+b.dataset.token];detail(`<span class="eyebrow">${tag}</span><h2 class="detail-word">${ruby(jp,r)}</h2><p>${ex}</p>${playButton(jp==='は'?'わ':jp==='を'?'お':r||jp)}${({'は':'wa','を':'wo','の':'no','も':'mo','が':'ga','と':'to','で':'ni-de','へ':'ni-he'}[jp])?`<p><button class="primary" data-plesson="${{'は':'wa','を':'wo','の':'no','も':'mo','が':'ga','と':'to','で':'ni-de','へ':'ni-he'}[jp]}">進入「${jp}」的助詞小課 →</button></p>`:jp==='に'?'<p class="small muted">「に」有多種用途，請依本句解說判斷。入門比較課：</p><div class="button-row"><button class="secondary" data-plesson="ni-de">存在位置與動作場所</button><button class="secondary" data-plesson="ni-he">移動的目的地與方向</button></div>':''}`);return;}if(b.dataset.step!==undefined){moveStep(+b.dataset.step);return;}if(b.dataset.answer!==undefined){checkAnswer(b.dataset.answer);return;}if(b.dataset.kanaType){kanaType=b.dataset.kanaType;render();return;}if(b.dataset.kanaGroup){kanaGroup=b.dataset.kanaGroup;render();return;}if(b.dataset.kana){showKana(b.dataset.kana);return;}if(b.dataset.kanaQuiz!==undefined){startKanaQuiz(+b.dataset.kanaQuiz);return;}if(b.dataset.kanaAnswer){if(!kanaQuiz||kanaQuiz.answered||!voices.length)return;kanaQuiz.answered=true;kanaQuiz.correct=b.dataset.kanaAnswer===kanaQuiz.questions[kanaQuiz.index].target.h;if(kanaQuiz.correct){kanaQuiz.score++;state.kana[kanaType+b.dataset.kanaAnswer]=true;}activity();renderKanaQuiz();return;}if(b.dataset.rate){if(!review?.queue.length||!flipped)return;const id=review.queue.shift(),c=state.cards[id],r=b.dataset.rate;if(r==='again'){c.interval=0;c.due=Date.now()+60000;review.queue.push(id);}else{c.interval=r==='hard'?Math.max(1,Math.round(c.interval*1.2)):Math.min(365,Math.max(1,Math.round(c.interval*2.4)));c.due=Date.now()+c.interval*86400000;}c.reps++;review.count++;flipped=false;activity();render();focusMain();window.scrollTo(0,0);return;}switch(b.dataset.action){case'speak':speak(b.dataset.text,b);break;case'close':$('#detail').close();stopSpeech();break;case'translation':translate=!translate;render();break;case'breakdown':breakdown=!breakdown;render();break;case'next':moveStep(step+1);break;case'prev':moveStep(step-1);break;case'next-question':if(answer===null||quizDone||!lesson||step!==3)break;if(question===lesson.questions.length-1){if(questionScores.length!==lesson.questions.length||Array.from({length:lesson.questions.length},(_,i)=>typeof questionScores[i]==='boolean').some(v=>!v))break;quizDone=true;finishScenarioPractice(lesson,state.progress[lesson.id],questionScores.filter(Boolean).length);save();}else{question++;answer=null;selectedAnswer=null;}render();window.scrollTo(0,0);($('.exercise')||$('.lesson-body'))?.focus({preventScroll:true});break;case'next-kana':kanaQuiz.index++;kanaQuiz.answered=false;renderKanaQuiz();break;case'complete':if(!lesson||step!==4||!canFinishCourse(lesson,state.progress[lesson.id]))break;for(const id of selectedWords){if(!isVocabularyInReview(id,state.cards))state.cards[id]={due:Date.now(),interval:0,reps:0};}state.progress[lesson.id]={...state.progress[lesson.id],step:4,complete:true};const next=lessons[lessons.indexOf(lesson)+1];if(next)state.lastLesson=next.id;const saved=activity();nav('today');if(saved)toast(selectedWords.size?'已完成課程，選定的詞語已加入複習。':'已完成課程。');break;case'start-review':startReview(10);break;case'start-review-quick':startReview(5);break;case'home-grammar-review':nav('grammar',true,'',null,page==='review');grammarUI.handle({dataset:{gaction:'review'}});break;case'home-particle-review':nav('particles',true,'',null,page==='review');particleUI.handle({dataset:{paction:'review'}});break;case'flip':flipped=true;render();$('.flashcard h2')?.focus();break;case'export':exportProgress();break;case'export-raw':exportProgress(true);break;case'reload':if(window.confirm('重新載入會捨棄此分頁尚未保存的變更，確定已備份並重新載入？'))window.location.reload();break;case'import':if(page!=='mine')nav('mine');$('#import-file').click();break;case'confirm-import':confirmImport();break;}});
document.addEventListener('submit',e=>{if(e.target.id==='answer-form'){e.preventDefault();checkAnswer($('#answer-input').value);}});
function handleSearchInput(target){
  if(page==='vocab'&&vocabularyUI.input(target))return;
  if(!grammarUI.input(target))phrasebookUI.input(target);
}
document.addEventListener('input',e=>{if(!e.isComposing)handleSearchInput(e.target);});
document.addEventListener('compositionend',e=>{handleSearchInput(e.target);});
document.addEventListener('change',async e=>{const t=e.target;if(phrasebookUI.change(t))return;if(t.id==='furigana'){state.furigana=t.value;save();syncFurigana();}if(t.id==='romaji'){state.romaji=t.checked;save();render();}if(['rate','goal','voice'].includes(t.id)){state[t.id]=t.id==='voice'?t.value:Number(t.value);save();}if(t.dataset.selectWord){if(t.checked)selectedWords.add(t.dataset.selectWord);else selectedWords.delete(t.dataset.selectWord);}if(t.id==='import-file'&&t.files[0]){
  const request=++importRequest,file=t.files[0];
  pendingImport=null;t.value='';
  try{
    if(file.size>5000000)throw Error('檔案過大，請選擇日和日語匯出的進度檔。');
    const contents=await file.text();
    if(request!==importRequest||t.isConnected===false)return;
    pendingImport=decodeProgress(contents);
    previewImport(pendingImport);
  }catch(err){
    if(request!==importRequest)return;
    pendingImport=null;toast('匯入失敗：'+err.message);
  }
}});
$('#detail').addEventListener('click',e=>{if(e.target===$('#detail')){$('#detail').close();stopSpeech();}});
$('#detail').addEventListener('cancel',()=>stopSpeech());
$('#detail').addEventListener('close',()=>{
  if(!$('#detail').open)pendingImport=null;
  if(!$('#detail').open&&page===detailPage&&detailTrigger){
    document.querySelector(detailTrigger)?.focus({preventScroll:true});
  }
});
window.addEventListener?.('popstate',restoreRoute);
document.addEventListener('toggle',event=>{
  if(event.target.matches?.('.sc-transcript'))syncListening();
},true);
function syncFurigana(){
  vocabularyUI.loadExamples();
  document.body.dataset.furigana=state.furigana;
  document.querySelectorAll('.reading').forEach(word=>{
    const available=state.furigana==='tap'&&word.hasAttribute('data-reading')&&!word.closest('button, a, summary');
    if(available)word.setAttribute('tabindex','0');
    else word.removeAttribute('tabindex');
    word.classList.remove('revealed');
  });
}
document.addEventListener('click',e=>{
  if(state.furigana!=='tap')return;
  const word=e.target.closest('.reading');
  if(word&&!word.closest('button, a, summary'))word.classList.toggle('revealed');
});
const phrasebookUI=createPhrasebook({getState:()=>state.phrasebook,render,changed:save,speak,stopSpeech,detail,download:downloadPhrasebook,navigate:id=>openSection('phrasebook',id),fromPocket:()=>historyNav.entry().from?.hash==='#phrasebook/pocket'});
const particleUI=createParticles({storageMessage,getProgress:()=>state.particles,render,changed:count=>count?activity():save(),speak,stopSpeech,detail,navigate:id=>openSection('particles',id)});
const grammarUI=createGrammar({storageMessage,getProgress:()=>state.grammar,render,changed:count=>count?activity():save(),speak,stopSpeech,navigate:id=>openSection('grammar',id)});
const readingUI=createReading();
const vocabularyUI=createVocabulary({render,getCards:()=>state.cards,getState:()=>state,
  toggle(field,ids){
    const values=state[field];
    const next={...state,[field]:ids.some(id=>values.includes(id))?values.filter(id=>!ids.includes(id)):[...values,ids[0]]};
    if(save(next)){state=next;render();}
  },playButton,annotated,addReviewWord,syncFurigana});
if(window.location?.hash)restoreRoute();else render();
