import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createNavigation} from './dist/navigation.js';
import {cleanWritingProgress} from './dist/handwriting/model.js';
import {emptyParticles,cleanParticles,shuffled,dueParticleUsages} from './dist/particles/model.js';
import {createParticles} from './dist/particles/ui.js';
import {emptyGrammar,cleanGrammar,dueGrammarSkills} from './dist/grammar/model.js';
import {createGrammar} from './dist/grammar/ui.js';
import {emptyPhrasebook,cleanPhrasebook} from './dist/phrasebook/model.js';
import {createPhrasebook} from './dist/phrasebook/ui.js';
import {guidePaths,guideFeatures,learningGuide,homeGuide,hasLearningHistory} from './dist/guide.js';
import {grammarLessons,grammarSkills} from './dist/grammar/data.js';
import {variationIds} from './dist/particles/generator.js';
import {particleLessons,usages} from './dist/particles/data.js';
import {readFileSync} from 'node:fs';
import {createVocabulary} from './dist/vocabulary/ui.js';
import {vocabularyForms,studyWord,courseVocabulary,filterVocabulary,isVocabularyInReview} from './dist/vocabulary/model.js';
import {createReading,hasReading} from './dist/reading/ui.js';
import {shortReadings} from './dist/reading/data.js';
import {scenes as phrasebookScenes,slots} from './dist/phrasebook/data.js';
import {findPatterns,patternMatches} from './dist/grammar/search.js';
import {acceptedScenarioAnswers,scenarioAnswerMarkup,recordScenarioAnswer,cleanCourseProgress,canFinishCourse,finishScenarioPractice} from './dist/scenarios/model.js';
import {scenarioTeaching,scenarioGrammarLinks,scenarioCourseList,scenarioNotice} from './dist/scenarios/ui.js';
import {particleText,plainJapanese} from './dist/particles/ui.js';
import {lessons,legacyLessons,allWords,kanaRows,comboRows} from './dist/data.js';
assert.equal(lessons.length,24);assert.equal(legacyLessons.length,5);
assert.equal(allWords.length,144);
assert.equal(new Set(allWords.map(w=>w.id)).size,144);
assert.equal(kanaRows.flat().filter(k=>k?.group==='basic').length,46);
assert.equal(kanaRows.flat().filter(k=>k?.group==='voiced').length,25);
assert.equal(comboRows.flat().length,33);
for(const l of lessons){assert.equal(l.questions.length,l.kind==='application'?6:3);assert.ok(l.dialogue.length>=4);for(const q of l.questions){if(q.options)assert.ok(q.options[q.answer]);else assert.equal(typeof q.answer,'string');}}
const memory=new Map(),events={};
let writingOptions;
const nodes=new Map();
function node(s){if(!nodes.has(s))nodes.set(s,{focus(){},scrollIntoView(){},innerHTML:'',textContent:'',classList:{add(){},remove(){}},close(){this.open=false},showModal(){this.open=true},addEventListener(){}});return nodes.get(s);}
globalThis.document={querySelector:node,querySelectorAll:()=>[]};globalThis.window={scrollTo(){}};
const context={createNavigation,shuffled,particleText,plainJapanese,acceptedScenarioAnswers,scenarioAnswerMarkup,recordScenarioAnswer,cleanCourseProgress,canFinishCourse,finishScenarioPractice,scenarioTeaching,scenarioGrammarLinks,scenarioCourseList,scenarioNotice,emptyGrammar,cleanGrammar,createGrammar,emptyParticles,cleanParticles,createParticles,cleanWritingProgress,loadHandwritingFixture:async()=>({openHandwriting:options=>{writingOptions=options;}}),lessons,allWords,kanaRows,comboRows,console,Date,Math,JSON,Intl,Set,Blob,URL,setTimeout:()=>0,clearTimeout(){},window:{scrollTo(){}},localStorage:{getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v)},document:{body:{dataset:{}},querySelector:node,querySelectorAll:()=>[],addEventListener:(k,f)=>{events[k]??=f;}}};
vm.createContext(context);
Object.assign(context,{studyWord,emptyPhrasebook,cleanPhrasebook,createPhrasebook,guidePaths,learningGuide,homeGuide,hasLearningHistory,dueGrammarSkills,dueParticleUsages,createReading,hasReading,createVocabulary,isVocabularyInReview});
const code=readFileSync('dist/app.js','utf8').replace(/^import[^\n]+\n/gm,'').replace("()=>import('./handwriting/handwriting.js')",'loadHandwritingFixture');
vm.runInContext(code,context);
const run=code=>vm.runInContext(code,context);
assert.throws(()=>run('validate({version:2})'));
assert.equal(run("esc('<script>')"),'&lt;script&gt;');
// Check the guide's real navigation targets and preserve learning data while choosing a route.
assert.equal(hasLearningHistory(run('defaults()')),false);
assert.ok(node('#app').innerHTML.includes('第一次來？從適合你的地方開始'));
const allowedPages=new Set(['today','guide','kana','particles','grammar','courses','phrasebook','review','mine']);
const targets=[...guidePaths.flatMap(p=>p.steps.flatMap(s=>[s.target,...(s.extra?[s.extra]:[])])),...guideFeatures.map(f=>f.target)];
for(const t of targets){
 assert.ok(t.kind==='nav'?allowedPages.has(t.id):t.kind==='glesson'?grammarLessons.some(l=>l.id===t.id):t.kind==='plesson'&&particleLessons.some(l=>l.id===t.id),t.label);
}
const initialData=run('JSON.stringify(state)');
assert.ok(node('#app').innerHTML.indexOf('直接學第一句')<node('#app').innerHTML.indexOf('第一次來？'));
assert.ok(node('#app').innerHTML.includes('從五十音開始'));
assert.equal(findPatterns('テ形')[0].lesson.id,'te-form');
assert.equal(findPatterns('までに 期限')[0].lesson.id,'made-madeni');
assert.ok(findPatterns('請求').slice(0,3).some(result=>result.lesson.id==='polite-requests'));
assert.equal(findPatterns('沒有這堂課xyz').length,0);
assert.match(patternMatches('までに').html,/data-start="scene-opening-hours"/);
assert.equal(new Set(shortReadings.map(item=>item.id)).size,3);
for(const article of shortReadings){
 assert.equal(article.questions.length,3);
 assert.ok(article.lines.every(pair=>pair.length===2&&pair.every(Boolean)));
 for(const q of article.questions){
  assert.equal(new Set(q.choices.map(choice=>choice[0])).size,3);
  assert.ok(q.choices[q.correct]);
  assert.ok(q.choices.every(choice=>choice[1]));
 }
 for(const [kind,id] of article.next){
  assert.ok(kind==='start'?lessons.some(l=>l.id===id):kind==='glesson'?grammarLessons.some(l=>l.id===id):kind==='plesson'?particleLessons.some(l=>l.id===id):kind==='fopen'&&phrasebookScenes.some(s=>s.id===id));
 }
 run('nav("reading",false,'+JSON.stringify(article.id)+')');
 assert.ok(node('#app').innerHTML.includes(article.title));
 assert.equal(run('JSON.stringify(state)'),initialData);
}
run('nav("today")');
const guideHtml=learningGuide();
for(const id of ['time-frequency','made-madeni','scene-opening-hours','hearsay-sou-desu','tara-conditions','giving-and-receiving','polite-requests'])assert.ok(guideHtml.includes(`="${id}"`),id);
for(const lesson of lessons.slice(20))assert.ok(guideHtml.includes(`data-start="${lesson.id}"`),lesson.id);
for(const p of guidePaths){
 events.click({target:{closest:()=>({dataset:{guidePath:p.id}})}});
 assert.equal(run('page'),'guide');assert.ok(node('#app').innerHTML.includes(`${p.title}，可以這樣開始`));
 assert.equal(run('JSON.stringify(state)'),initialData);
}
events.click({target:{closest:()=>({dataset:{guidePath:'<script>'}})}});assert.equal(run('guidePath'),'travel');
assert.ok(learningGuide('<script>').includes('日文初學者，可以這樣開始'));
for(const t of targets){
 events.click({target:{closest:()=>({dataset:{[t.kind]:t.id}})},preventDefault(){}});
 assert.equal(run('page'),t.kind==='nav'?t.id:t.kind==='glesson'?'grammar':'particles');
 if(t.kind==='glesson')assert.ok(node('#app').innerHTML.includes(grammarLessons.find(l=>l.id===t.id).title));
 if(t.kind==='plesson')assert.ok(node('#app').innerHTML.includes(particleLessons.find(l=>l.id===t.id).title));
 assert.equal(run('JSON.stringify(state)'),initialData);
}
for(const extra of [{kana:{hあ:true}},{writing:{あ:{trace:1,free:0}}},{grammar:{lessons:{statement:{attempts:1}},skills:{}}},{particles:{lessons:{},skills:{topic:{attempts:1}}}},{phrasebook:{saved:[],recent:['shop-bag']}}]){
 assert.equal(hasLearningHistory({...run('defaults()'),...extra}),true);
 assert.ok(homeGuide({...run('defaults()'),...extra}).includes('想換個學習方向'));
}
assert.equal(hasLearningHistory({...run('defaults()'),kana:{hあ:false},writing:{あ:{trace:0,free:0}}}),false);
run("nav('today')");
const beforeReplay=run('JSON.stringify(state)');
run("startLesson('like',false)");
assert.equal(run('JSON.stringify(state)'),beforeReplay,'opening a course from browser history must not change later backup contents');
run("startLesson('meet')");
assert.equal(JSON.parse(memory.get('hiyori-v1')).progress.meet.step,0);
for(const l of lessons){run(`startLesson('${l.id}');moveStep(3);`);for(const q of l.questions){run(`checkAnswer(${JSON.stringify(q.answer)})`);assert.equal(run('answer'),true,q.id);const before=run('state.activity[today()]');run(`checkAnswer(${JSON.stringify(q.answer)})`);assert.equal(run('state.activity[today()]'),before);events.click({target:{closest:()=>({dataset:{action:'next-question'}})}});}assert.equal(run('quizDone'),true);assert.equal(run(`state.progress['${l.id}'].best`),l.questions.length);assert.equal(run(`state.progress['${l.id}'].attempts`),1);events.click({target:{closest:()=>({dataset:{action:'next-question'}})}});assert.equal(run(`state.progress['${l.id}'].attempts`),1);}
run("startLesson('meet');moveStep(4)");
events.click({target:{closest:()=>({dataset:{action:'complete'}})}});
assert.equal(run('state.progress.meet.complete'),true);
assert.equal(run('dueIds().length'),6);
events.click({target:{closest:()=>({dataset:{action:'start-review-quick'}})}});
assert.equal(run('page'),'review');
assert.equal(run('review.queue.length'),5);
assert.ok(run('home()').includes('一杯咖啡的日文'));
run("review={queue:['hajime'],count:0};flipped=true;");
events.click({target:{closest:()=>({dataset:{rate:'good'}})}});
assert.equal(run('state.cards.hajime.interval'),1);
assert.equal(run('dueIds().length'),5);
run("review={queue:['hajime'],count:0};flipped=true;");
events.click({target:{closest:()=>({dataset:{rate:'hard'}})}});
assert.equal(run('state.cards.hajime.interval'),1);
run("review={queue:['hajime'],count:0};flipped=true;");
events.click({target:{closest:()=>({dataset:{rate:'again'}})}});
assert.equal(run('review.queue[0]'),'hajime');
assert.equal(run('state.cards.hajime.interval'),0);
assert.ok(run("validate(JSON.parse(JSON.stringify(state))).progress.meet.complete"));
assert.equal(run('Object.keys(validate({...state,writing:undefined}).writing).length'),0);
run("state.writing={'あ':{trace:2,free:1,lastAt:'2026-10-24'}};save();");
assert.equal(JSON.parse(memory.get('hiyori-v1')).writing['あ'].trace,2);
assert.equal(run('validate(JSON.parse(JSON.stringify(state))).writing["あ"].free'),1);
assert.equal(run('validate({...state,lastWriting:undefined}).lastWriting.h'),'');
assert.equal(run('validate({...state,lastWriting:{h:"ア",k:"<script>"}}).lastWriting.h'),'');
assert.equal(run('validate({...state,lastWriting:{h:"が",k:"<script>"}}).lastWriting.k'),'');
run("kanaType='h';showKana('き');");
assert.ok(node('#detail').innerHTML.includes('data-writing="き"'));
await run("startWriting('き');");
assert.equal(writingOptions.char,'き');
assert.equal(writingOptions.sequence.length,46);
assert.equal(JSON.parse(memory.get('hiyori-v1')).lastWriting.h,'き');
writingOptions.onChoose('ぬ');
run('state=validate(JSON.parse(localStorage.getItem("hiyori-v1")));');
assert.ok(run('writingBanner()').includes('繼續上次手寫「ぬ」'));
run("kanaType='k';showKana('し');");
assert.ok(node('#detail').innerHTML.includes('data-writing="シ"'));
assert.ok(run('writingBanner()').includes('開始手寫練習「ア」'));
await run("startWriting('シ');");
assert.equal(writingOptions.char,'シ');
assert.ok(writingOptions.sequence.includes('ツ'));
writingOptions.onChoose('ツ');
assert.equal(run('state.lastWriting.h'),'ぬ');
assert.equal(run('validate(JSON.parse(JSON.stringify(state))).lastWriting.k'),'ツ');
assert.ok(run('writingBanner()').includes('繼續上次手寫「ツ」'));
run("showKana('が');");
assert.ok(!node('#detail').innerHTML.includes('data-writing='));
assert.equal(run('Object.keys(validate({...state,particles:undefined}).particles.skills).length'),0);
run('state.particles={lessons:{wa:{complete:true,best:3,attempts:1}},skills:{topic:{attempts:2,correct:1,streak:1,needsReview:true,due:12345}}};save();');
assert.equal(run('validate(JSON.parse(localStorage.getItem("hiyori-v1"))).particles.lessons.wa.best'),3);
assert.equal(run('validate(JSON.parse(localStorage.getItem("hiyori-v1"))).particles.skills.topic.needsReview'),true);
assert.equal(run('Object.keys(validate({...state,grammar:undefined}).grammar.skills).length'),0);
run("state.grammar={lessons:{statement:{complete:true,best:4,attempts:1}},skills:{'negative-form':{attempts:2,correct:1,streak:1,needsReview:true,due:12345}}};save();");
assert.equal(run('validate(JSON.parse(localStorage.getItem("hiyori-v1"))).grammar.lessons.statement.best'),4);
assert.equal(run('validate(JSON.parse(localStorage.getItem("hiyori-v1"))).grammar.skills["negative-form"].needsReview'),true);
events.click({target:{closest:()=>({dataset:{nav:'grammar'}})},preventDefault(){}});
assert.equal(run('page'),'grammar');assert.ok(node('#app').innerHTML.includes('基礎文法與初中級文法'));
events.click({target:{closest:()=>({dataset:{nav:'particles'}})},preventDefault(){}});
assert.equal(run('page'),'particles');assert.ok(node('#app').innerHTML.includes('換一句，你也會嗎'));
run('pendingImport=validate(JSON.parse(JSON.stringify(state)));');
events.click({target:{closest:()=>({dataset:{action:'confirm-import'}})}});
assert.equal(JSON.parse(memory.get('hiyori-v1')).grammar.lessons.statement.best,4);
assert.equal(JSON.parse(memory.get('hiyori-v1')).particles.lessons.wa.best,3);
// Guard new scenario completion and link it to concept review without completing grammar lessons.
run("delete state.progress['scene-museum'];startLesson('scene-museum');moveStep(4);");
assert.equal(run('step'),0);assert.equal(run("state.progress['scene-museum'].complete"),false);
const cardsBefore=run('Object.keys(state.cards).length');events.click({target:{closest:()=>({dataset:{action:'complete'}})}});assert.equal(run('Object.keys(state.cards).length'),cardsBefore);
run('moveStep(2)');assert.ok(node('#app').innerHTML.includes('data-scpoint="2"'));
events.click({target:{closest:()=>({dataset:{scpoint:'2'}})}});assert.ok(node('.lesson-body').innerHTML.includes('這堂是虛構場所的規則'));
run('moveStep(3)');const activityBefore=run('state.activity[today()]');run("checkAnswer('');checkAnswer(99);");assert.equal(run('answer'),null);assert.equal(run('state.activity[today()]'),activityBefore);
run('checkAnswer(1)');assert.equal(run('answer'),false);assert.equal(run("state.grammar.skills['permission-form'].needsReview"),true);assert.equal(run('state.grammar.lessons.permission'),undefined);
assert.ok(node('#app').innerHTML.includes('data-glesson="permission"'));
events.click({target:{closest:()=>({dataset:{glesson:'permission'}})}});assert.equal(run('page'),'grammar');assert.ok(node('#app').innerHTML.includes('回到情境課程'));
const attemptsBefore=run("state.grammar.skills['permission-form'].attempts");events.click({target:{closest:()=>({dataset:{start:'scene-museum'}})}});assert.equal(run('page'),'courses');assert.equal(run('question'),0);assert.equal(run("state.grammar.skills['permission-form'].attempts"),attemptsBefore);
for(const q of lessons.find(l=>l.id==='scene-museum').questions){run(`checkAnswer(${JSON.stringify(q.answer)})`);events.click({target:{closest:()=>({dataset:{action:'next-question'}})}});}
assert.equal(run('quizDone'),true);assert.equal(run("state.progress['scene-museum'].best"),6);assert.equal(run("state.progress['scene-museum'].complete"),false);
run('moveStep(4)');events.click({target:{closest:()=>({dataset:{action:'complete'}})}});assert.equal(run("state.progress['scene-museum'].complete"),true);assert.equal(run("state.progress['scene-museum'].best"),6);assert.equal(run("state.grammar.lessons.permission"),undefined);
assert.equal(run("validate(JSON.parse(JSON.stringify(state))).progress['scene-museum'].best"),6);assert.equal(run('validate(JSON.parse(JSON.stringify(state))).progress.meet.complete'),true);
assert.equal(run("validate({...state,progress:{meet:{step:4,complete:true}}}).progress.meet.complete"),true);
assert.equal(run("Object.keys(validate({...state,progress:{meet:{step:4,complete:true}}}).progress).length"),1);
run("state.lastLesson='scene-weekend';save();");assert.equal(run('validate(JSON.parse(localStorage.getItem("hiyori-v1"))).lastLesson'),'scene-weekend');
assert.ok(run('courses()').includes('第 13 課'));assert.ok(!run('courses()').includes('第 013 課'));
run("delete state.progress['scene-station-transfer'];translate=true;nav('grammar');");
assert.ok(node('#app').innerHTML.includes('href="#pre-intermediate-grammar"'));
assert.ok(node('#app').innerHTML.includes('data-start="scene-station-transfer"'));
events.click({target:{closest:()=>({dataset:{start:'scene-station-transfer'}})}});
assert.equal(run('lesson.id'),'scene-station-transfer');
assert.ok(node('#app').innerHTML.includes('車站公告'));
assert.ok(node('#app').innerHTML.includes('開往中央站的電車停駛。'));
events.click({target:{closest:()=>({dataset:{action:'translation'}})}});
assert.ok(!node('#app').innerHTML.includes('開往中央站的電車停駛。'));
assert.ok(node('#app').innerHTML.includes('運休'));
run('moveStep(3);checkAnswer(0);');
events.click({target:{closest:()=>({dataset:{action:'next-question'}})}});
run("checkAnswer('うんきゅうなんですが');");
events.click({target:{closest:()=>({dataset:{action:'next-question'}})}});
assert.ok(node('#app').innerHTML.includes('<summary>看日文原句</summary>'));
assert.ok(node('#app').innerHTML.includes('あおばえき'));
run('checkAnswer(2);');
assert.ok(node('#app').innerHTML.includes('data-glesson="potential-form"'));
run("nav('kana');startKanaQuiz(0);");
assert.match(node('#detail').innerHTML,/data-audio-note role="status"\s*>目前沒有可用的日文語音/);
assert.equal((node('#detail').innerHTML.match(/data-kana-answer="[^"]+" disabled/g)||[]).length,4);
const kanaBefore=run('JSON.stringify(state.kana)');
events.click({target:{closest:()=>({dataset:{kanaAnswer:run('kanaQuiz.questions[0].target.h')}})}});
assert.equal(run('JSON.stringify(state.kana)'),kanaBefore);
let spoken;const synthesis={getVoices:()=>[{lang:'ja-JP',voiceURI:'test',name:'Test'}],cancel(){},speak(u){spoken=u;}};
context.window.speechSynthesis=synthesis;context.speechSynthesis=synthesis;context.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
run("speak('{来|こ}ないでください。')");assert.equal(spoken.text,'来ないでください。');
const siteRate=run('state.rate');
run("speak(['{大人|おとな}一枚。','ありがとうございます。'],null,{rate:.65})");
assert.equal(spoken.text,'大人一枚。');assert.equal(spoken.rate,.65);assert.equal(spoken.voice.voiceURI,'test');
spoken.onend();assert.equal(spoken.text,'ありがとうございます。');assert.equal(spoken.rate,.65);
run("speak(['一番目。','二番目。'])");const canceled=spoken;run('stopSpeech()');canceled.onend();assert.equal(spoken,canceled);
run("speak('もとの速度。')");assert.equal(spoken.rate,siteRate);assert.equal(run('state.rate'),siteRate);
assert.equal(run('validate({...state,phrasebook:undefined}).phrasebook.saved.length'),0);
const originalActivity=run('JSON.stringify(state.activity)'),originalGrammar=run('JSON.stringify(state.grammar)'),originalProgress=run('JSON.stringify(state.progress)');
events.click({target:{closest:()=>({dataset:{nav:'phrasebook'}})},preventDefault(){}});
assert.equal(run('page'),'phrasebook');assert.ok(node('#app').innerHTML.includes('>日常會話</h1>'));
events.click({target:{closest:()=>({dataset:{fopen:'shop-bag'}})}});
events.click({target:{closest:()=>({dataset:{fsave:'shop-bag'}})}});
assert.equal(JSON.parse(memory.get('hiyori-v1')).phrasebook.saved[0],'shop-bag');
assert.equal(run('validate(JSON.parse(JSON.stringify(state))).phrasebook.recent[0]'),'shop-bag');
events.click({target:{closest:()=>({dataset:{fopen:'help-lost'}})}});
events.click({target:{closest:()=>({dataset:{freply:'describe'}})}});
assert.ok(node('#app').innerHTML.includes('我想寫下特徵，可以這樣接'));
events.click({target:{closest:()=>({dataset:{fsave:'help-lost'}})}});
events.change({target:{dataset:{fslot:'lostItem'},value:'phone'}});
assert.equal(run('state.phrasebook.selections["help-lost"].lostItem'),'phone');
events.click({target:{closest:()=>({dataset:{faction:'rehearse'}})}});
assert.ok(node('#app').innerHTML.includes('我的手機不見了'));
for(let i=0;i<4;i++)events.click({target:{closest:()=>({dataset:{faction:'rehearsal-next'}})}});
assert.ok(node('#app').innerHTML.includes('這一次，你把話接下去了'));
assert.equal(run('validate(JSON.parse(JSON.stringify(state))).phrasebook.saved.includes("help-lost")'),true);
assert.equal(run('validate(JSON.parse(JSON.stringify(state))).phrasebook.recent[0]'),'help-lost');
assert.equal(run('JSON.stringify(state.activity)'),originalActivity);assert.equal(run('JSON.stringify(state.grammar)'),originalGrammar);assert.equal(run('JSON.stringify(state.progress)'),originalProgress);
run('pendingImport=validate(JSON.parse(JSON.stringify(state)));');
events.click({target:{closest:()=>({dataset:{action:'confirm-import'}})}});
assert.equal(run('state.phrasebook.saved[0]'),'shop-bag');assert.equal(run('state.phrasebook.recent[0]'),'help-lost');
assert.equal(run('state.phrasebook.saved.includes("help-lost")'),true);
assert.equal(run('state.phrasebook.selections["help-lost"].lostItem'),'phone');
run("startLesson('like');moveStep(2)");events.click({target:{closest:()=>({dataset:{token:'1'}})}});assert.ok(node('#detail').innerHTML.includes('data-plesson="ga"'));
const learnedData=run('JSON.stringify(state)');run("nav('guide')");
assert.equal(run('JSON.stringify(state)'),learnedData);assert.ok(run('home()').includes('想換個學習方向'));
assert.equal(JSON.stringify(JSON.parse(memory.get('hiyori-v1'))),learnedData);
run("startLesson('scene-hotel-luggage');moveStep(0);");
assert.match(node('#app').innerHTML, /id="sc-speaking-title">先試著開口<\/h2>[\s\S]*?<details>\s*<summary>看日文示範<\/summary>/);
assert.match(node('#app').innerHTML, /aria-label="播放口說示範"/);
run('moveStep(3);question=3;render();');
assert.match(node('#app').innerHTML, /同意寄放，最晚下午六點來領。<\/span>/);
assert.match(node('#app').innerHTML, /<ruby lang="ja">午後<rt>ごご<\/rt><\/ruby>/);
// A stale tab may keep and export its draft, but cannot overwrite newer saved progress.
const external=JSON.stringify({...JSON.parse(learnedData),goal:15});
memory.set('hiyori-v1',external);
assert.equal(run('state.goal=5;save()'),false);
assert.equal(node('#storage-conflict').hidden,false);
assert.equal(run('state.goal'),5);
assert.equal(memory.get('hiyori-v1'),external);
run('pendingImport=validate({...state,goal:10});');
events.click({target:{closest:()=>({dataset:{action:'confirm-import'}})}});
assert.equal(memory.get('hiyori-v1'),external);
assert.equal(run('state.goal'),5);
assert.equal(courseVocabulary.length,141);
assert.ok(courseVocabulary.every(word=>word.label!=="詞性待標註"));
assert.equal(filterVocabulary({level:'N5'}).length,87);
assert.deepEqual(filterVocabulary({level:'N5',type:'verb',query:'タベル'}).map(word=>word.jp),['食べる']);
assert.deepEqual(filterVocabulary({type:'na',query:'安靜'}).map(word=>word.jp),['静か']);
assert.equal(filterVocabulary({query:'沒有這個詞x'}).length,0);
assert.equal(filterVocabulary({query:'猫'})[0].sources.length,2);
run('state=validate(JSON.parse(localStorage.getItem("hiyori-v1")));storageSnapshot=localStorage.getItem("hiyori-v1");');
run('delete state.cards["scene-phone-w3"];delete state.cards.neko;state.cards["scene-visit-home-w2"]={due:2500000000000,interval:9,reps:3};save();nav("vocab");');
assert.match(node('#app').innerHTML, /data-nav="vocab" aria-current="page"/);
events.click({target:{closest:()=>({dataset:{vocabAdd:'scene-phone-w3'}})}});
assert.equal(run('state.cards["scene-phone-w3"].reps'),0);
assert.ok(run('dueIds().includes("scene-phone-w3")'));
assert.equal(run('validate(JSON.parse(localStorage.getItem("hiyori-v1"))).cards["scene-phone-w3"].interval'),0);
const savedVocabulary=memory.get('hiyori-v1');
events.click({target:{closest:()=>({dataset:{vocabAdd:'scene-phone-w3'}})}});
events.click({target:{closest:()=>({dataset:{vocabAdd:'neko'}})}});
assert.equal(memory.get('hiyori-v1'),savedVocabulary);
assert.equal(run('state.cards["scene-visit-home-w2"].interval'),9);
assert.equal(run('state.cards.neko'),undefined);

function finishVisitHomeWithCat(){
  run('state.progress["scene-visit-home"]={step:4,complete:false,best:6,attempts:1};startLesson("scene-visit-home");selectedWords=new Set(["scene-visit-home-w2"]);');
  events.click({target:{closest:()=>({dataset:{action:'complete'}})}});
  assert.equal(run('state.progress["scene-visit-home"].complete'),true);
}
run('delete state.cards["scene-visit-home-w2"];save();');
events.click({target:{closest:()=>({dataset:{vocabAdd:'neko'}})}});
const vocabCat=JSON.parse(memory.get('hiyori-v1')).cards.neko;
assert.ok(vocabCat);
finishVisitHomeWithCat();
assert.equal(run('state.cards["scene-visit-home-w2"]'),undefined);
assert.deepEqual(JSON.parse(memory.get('hiyori-v1')).cards.neko,vocabCat);

run('delete state.cards.neko;save();');
finishVisitHomeWithCat();
const courseCat=JSON.parse(memory.get('hiyori-v1')).cards['scene-visit-home-w2'];
assert.ok(courseCat);
run('nav("vocab");');
events.click({target:{closest:()=>({dataset:{vocabAdd:'neko'}})}});
assert.equal(run('state.cards.neko'),undefined);
assert.deepEqual(JSON.parse(memory.get('hiyori-v1')).cards['scene-visit-home-w2'],courseCat);

memory.set('hiyori-v1',JSON.stringify({...JSON.parse(memory.get('hiyori-v1')),goal:5}));
run('delete state.cards.tea');
events.click({target:{closest:()=>({dataset:{vocabAdd:'tea'}})}});
assert.equal(run('state.cards.tea'),undefined);
assert.equal(JSON.parse(memory.get('hiyori-v1')).goal,5);
console.log('PASS: vocabulary list, N5 and part-of-speech queries, shared card identities, backup compatibility and storage conflict guard.');
console.log(`PASS: direct home actions and five-card review; ${grammarLessons.length+particleLessons.length} searchable lessons, Japanese/Chinese queries, three reading pages and cross-links.`);
console.log('PASS: first-visit guide and live links; 24 scenario flows / 129 first-answer submissions; hotel speaking prompt, listening fallback and scoring; writing resume, local backup import, and protection against stale tab writes.');

const gradedWords=filterVocabulary({scope:'jlpt'});
assert.equal(gradedWords.length,7811);
assert.equal(new Set(gradedWords.map(w=>w.id)).size,7811);
assert.equal(gradedWords.filter(w=>w.sources.length).length,108);
for(const [level,count] of Object.entries({N5:674,N4:630,N3:1659,N2:1778,N1:3070})){
  const list=filterVocabulary({scope:'jlpt',level});
  assert.equal(list.length,count);
  const data=(await import(`./dist/vocabulary/data/${level.toLowerCase()}.js`)).default;
  assert.deepEqual(data.map(row=>row[0]),list.map(word=>word.key));
  for(const [key,sentence,translation,ja,cn] of data){
    assert.ok(sentence.trim()&&translation.trim(),key);
    assert.doesNotMatch(plainJapanese(sentence),/[{}|]/,key);
    if(ja)assert.match(String(ja),/^\d+$/);
    if(cn)assert.match(String(cn),/^\d+$/);
  }
  for(const word of list){
    assert.ok(word.meaning.trim()&&word.jp&&word.reading&&word.label&&studyWord(word.id),word.key);
  }
}
assert.equal(filterVocabulary({scope:'jlpt',type:'verb',level:'N4',query:'ヨヤク'}).find(w=>w.jp==='予約').id,'scene-reservation-date-w1');
assert.equal(filterVocabulary({scope:'jlpt',level:'N5',query:'貓'}).find(w=>w.jp==='猫').id,'neko');
assert.deepEqual([...run('validate({version:1,cards:{},progress:{},saved:[]}).mastered')],[]);
context.vocabIds=gradedWords.map(w=>w.id);
const fullBackup=run(`JSON.stringify({...defaults(),saved:vocabIds,mastered:vocabIds,
  cards:Object.fromEntries(vocabIds.map(id=>[id,{due:2500000000000,interval:365,reps:20}]))},null,2)`);
assert.ok(Buffer.byteLength(fullBackup)<5000000);
context.vocabBackup=fullBackup;
const restored=run('decodeProgress(vocabBackup)');
assert.equal(restored.saved.length,7811);
assert.equal(restored.mastered.length,7811);
assert.equal(Object.keys(restored.cards).length,7811);
assert.equal(restored.cards['jlpt-75012ef36e'].reps,20);
console.log('PASS: five JLPT levels, 7811 bilingual entries, 108 shared cards, full backup round trip.',Buffer.byteLength(fullBackup),'bytes');

for(const [reading,expected] of Object.entries({
  'いく':'いきます いかない いって いった','くる':'きます こない きて きた',
  'ある':'あります ない あって あった','のむ':'のみます のまない のんで のんだ',
  'あずける':'あずけます あずけない あずけて あずけた','よやく':'よやくします よやくしない よやくして よやくした',
  'いらっしゃる':'いらっしゃいます いらっしゃらない いらっしゃって いらっしゃった',
  'とう':'といます とわない とうて とうた'
})){
  const word=gradedWords.find(w=>w.reading===reading&&w.types.includes('verb'));
  assert.deepEqual(vocabularyForms(word),expected.split(' '));
}

// Isolate each startup and simulate storage failures without using a learner's browser.
function progressSession(raw,failRead=false){
  let writes=0,full=false;
  const storage={
    getItem(){if(failRead)throw Error('storage denied');return raw;},
    setItem(key,value){assert.equal(key,'hiyori-v1');if(full)throw Error('quota');writes++;raw=value;}
  };
  const handlers={};
  const isolated=vm.createContext({...context,localStorage:storage,window:{scrollTo(){}},
    document:{...context.document,addEventListener:(k,f)=>{handlers[k]??=f;}}});
  vm.runInContext(code,isolated);
  return {eval:s=>vm.runInContext(s,isolated),raw:()=>raw,writes:()=>writes,
    full:v=>{full=v;},click:dataset=>handlers.click({target:{closest:()=>({dataset})}})};
}
const legacy={version:1,progress:{meet:{step:1,complete:false}},cards:{neko:{due:123,interval:7,reps:3}},saved:['neko'],goal:5};
const legacyJSON=JSON.stringify(legacy);
for(const raw of ['', '{broken',JSON.stringify({...legacy,version:2}),JSON.stringify({...legacy,cards:[]})]){
  const s=progressSession(raw);
  assert.equal(s.eval("startLesson('meet');save()"),false,'unreadable progress must not be replaced');
  assert.equal(s.writes(),0);assert.equal(s.raw(),raw);
  assert.match(node('#app').innerHTML,/下載原始資料/);
  if(raw.includes('"version":2'))assert.match(node('#app').innerHTML,/進度版本不相容/);
}
const oldExport=progressSession(legacyJSON);
assert.equal(oldExport.eval('state.goal'),5);
assert.equal(oldExport.eval('save()'),true);
assert.deepEqual(JSON.parse(oldExport.raw()).cards,legacy.cards);
assert.deepEqual(JSON.parse(oldExport.raw()).saved,legacy.saved);
for(const extra of [{futureProgress:{level:1}},{lastLesson:{}},{goal:99},{saved:['unrecognized']},{progress:{retired:{step:2}}},{grammar:{lessons:{unknown:{attempts:1}}}}]){
  const raw=JSON.stringify({...legacy,...extra});
  const session=progressSession(raw);
  assert.equal(session.eval('save()'),false);assert.equal(session.raw(),raw);
  assert.throws(()=>session.eval('decodeProgress(localStorage.getItem("hiyori-v1"))'));
}
const denied=progressSession(null,true);
assert.equal(denied.eval('save()'),false);assert.equal(denied.writes(),0);
const firstVisit=progressSession(null);
assert.equal(firstVisit.eval('save()'),true);
for(const malformed of [{progress:[]},{cards:'oops'},{saved:[42]},{mastered:{}},{writing:[]},{kana:null},
  {grammar:{skills:[]}},{particles:{lessons:false}},{phrasebook:{saved:{}}},{activity:[]},
  {progress:{meet:{step:7}}},{cards:{neko:{due:'1',interval:1}}},{grammar:{skills:{topic:null}}}]){
  assert.throws(()=>firstVisit.eval('validate('+JSON.stringify({...legacy,...malformed})+')'));
}
const quota=progressSession(legacyJSON);
quota.full(true);
quota.eval('pendingImport=validate({...defaults(),goal:15});confirmImport()');
assert.equal(quota.eval('state.goal'),5);assert.equal(quota.eval('pendingImport.goal'),15);
quota.click({save:'neko'});assert.equal(quota.eval("state.saved.includes('neko')"),true);
quota.click({fsave:'shop-bag'});assert.equal(quota.eval('state.phrasebook.saved.length'),0);
assert.equal(quota.raw(),legacyJSON);assert.equal(quota.writes(),0);
quota.full(false);quota.eval('confirmImport()');
assert.equal(quota.eval('state.goal'),15);assert.equal(JSON.parse(quota.raw()).goal,15);
assert.equal(quota.eval('pendingImport'),null);
const recovered=progressSession('{broken');
node('#replace-invalid').checked=false;
recovered.eval('pendingImport=defaults();confirmImport()');
assert.equal(recovered.raw(),'{broken');
node('#replace-invalid').checked=true;
recovered.full(true);recovered.eval('confirmImport()');
assert.equal(recovered.raw(),'{broken');assert.equal(recovered.eval('storageIssue'),'invalid');
recovered.full(false);recovered.eval('confirmImport()');
assert.equal(JSON.parse(recovered.raw()).version,1);assert.equal(recovered.eval('storageIssue'),'');
const rewind=progressSession(legacyJSON);
rewind.eval("startLesson('meet');moveStep(2);moveStep(3);moveStep(1)");
const resume=progressSession(rewind.raw());
resume.eval("startLesson('meet')");
assert.equal(resume.eval('step'),1);
assert.equal(resume.eval('state.progress.meet.maxStep'),3);
assert.doesNotMatch(node('#app').innerHTML,/data-step="3"[^>]*disabled/);
assert.match(node('#app').innerHTML,/data-step="4"[^>]*disabled/);
assert.deepEqual(JSON.parse(resume.raw()).cards,legacy.cards);
assert.equal(resume.eval("validate({...state,progress:{'scene-museum':{step:1,maxStep:4}}}).progress['scene-museum'].maxStep"),3);
console.log('PASS: protected startup, strict backup checks, failed import retry, favorites, legacy cards and scenario resume.');

// Exercise the same decoder used by startup and file import with all current content IDs.
const comprehensive=JSON.parse(fullBackup);
const lessonRecords=list=>Object.fromEntries(list.map(l=>[l.id,{complete:true,best:l.questions.length,attempts:4}]));
const skillRecords=map=>Object.fromEntries(Object.keys(map).map(id=>[id,{attempts:6,correct:5,streak:2,needsReview:true,due:2222222222222}]));
for(const word of allWords)comprehensive.cards[word.id]??={due:2300000000000,interval:14,reps:9};
comprehensive.progress=Object.fromEntries(lessons.map(l=>[l.id,{step:4,complete:true,best:l.questions.length,attempts:2}]));
comprehensive.grammar={lessons:lessonRecords(grammarLessons),skills:skillRecords(grammarSkills)};
comprehensive.particles={lessons:lessonRecords(particleLessons),skills:skillRecords(usages),recentVariations:variationIds().slice(-120)};
comprehensive.phrasebook.saved=phrasebookScenes.map(s=>s.id);
comprehensive.phrasebook.recent=comprehensive.phrasebook.saved.slice(-12);
for(const scene of phrasebookScenes){
  if(scene.slots.length)comprehensive.phrasebook.selections[scene.id]=Object.fromEntries(scene.slots.map(key=>[key,slots[key].options[0].id]));
}
for(const char of kanaRows.flat().filter(k=>k?.group==='basic').flatMap(k=>[k.h,k.k])){
  comprehensive.writing[char]={trace:7,free:3,lastAt:'2026-10-01'};
}
comprehensive.lastWriting={h:'あ',k:'シ'};
comprehensive.activity={'2026-10-01':12};
comprehensive.kana={'hあ':true,'kう':true};
const allRecords=JSON.stringify(comprehensive,null,2);
assert.ok(Buffer.byteLength(allRecords)<5000000);
const upgrade=progressSession(allRecords);
assert.equal(upgrade.raw(),allRecords);
assert.equal(upgrade.eval('storageMessage()'),'');
assert.deepEqual(JSON.parse(upgrade.eval('JSON.stringify(state)')),comprehensive);
assert.equal(upgrade.eval('state.goal=15;save()'),true);
assert.deepEqual(JSON.parse(upgrade.raw()),{...comprehensive,goal:15});
const fullImport=progressSession(legacyJSON);
fullImport.eval('pendingImport=decodeProgress('+JSON.stringify(allRecords)+');confirmImport()');
assert.deepEqual(JSON.parse(fullImport.raw()),comprehensive);
console.log('PASS: all-section import, startup and single preference edit.',Buffer.byteLength(allRecords),'bytes,',Object.keys(comprehensive.cards).length,'separate schedules.');

// Navigation must not change historical counts or grading.
const flows=progressSession(legacyJSON);
flows.eval("state.activity[today()]=17;nav('today')");
assert.match(node('#app').innerHTML,/今日練習活動[\s\S]*?17<em> \/ 5 次/);
assert.match(node('#app').innerHTML,/已達標/);
flows.eval("state.cards={};state.grammar.skills['statement-meaning']={attempts:1,correct:0,needsReview:true,due:0};state.particles.skills.topic={attempts:1,correct:0,needsReview:true,due:0};nav('review')");
assert.match(node('#app').innerHTML,/data-action="home-grammar-review"/);
assert.match(node('#app').innerHTML,/data-action="home-particle-review"/);
assert.equal(flows.writes(),0);
assert.equal(flows.eval('state.activity[today()]'),17);
console.log('PASS: review entry points without due cards and uncapped legacy activity.');
