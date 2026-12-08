import {grammarLessons} from './data.js';
import {particleLessons,usages} from '../particles/data.js';
import {particleText,plainJapanese} from '../particles/ui.js';
import {lessons} from '../data.js';

const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const normalize=value=>plainJapanese(value).normalize('NFKC').toLowerCase()
  .replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60))
  .replace(/[\s〜～・＋+／/、。！？()[\]「」『』]+/g,'');

const particleScenarios={
  wa:'meet',wo:'cafe',no:'scene-visit-home',mo:'like','ni-de':'scene-visit-home',
  'ni-he':'scene-routine',ga:'like','wa-ga':'scene-ask-schedule',to:'scene-plan-reasons',
  'ni-de-method-recipient':'scene-station-transfer','made-madeni':'scene-opening-hours'
};

const topicAliases={
  'te-request':['請求'],'polite-requests':['請求','委婉請求'],'avoid-request':['請求','否定請求'],
  permission:['許可'],'time-frequency':['時刻','時間'],'verb-groups':['動詞分類']
};

const entries=[
  ...grammarLessons.map((lesson,index)=>({
    lesson,label:'文法',target:'glesson',number:index+1,
    primary:[lesson.title,lesson.symbol,lesson.goal,...(topicAliases[lesson.id]||[])],
    secondary:[lesson.subtitle,lesson.pattern,lesson.rule,...lesson.notes,lesson.level==='pre-intermediate'?'初中級':'基礎'],
    example:lesson.examples[0].parts.map(part=>part.jp).join('')+'。',
    translation:lesson.examples[0].zh,
    related:lessons.filter(s=>s.points?.some(point=>point.refs.includes(lesson.id))).slice(0,2)
  })),
  ...particleLessons.map((lesson,index)=>({
    lesson,label:'助詞',target:'plesson',number:index+1,
    primary:[lesson.title,lesson.symbol,lesson.subtitle,...new Set(lesson.questions.map(q=>usages[q.use]))],
    secondary:[lesson.pattern,lesson.intro,lesson.rule,lesson.caution],
    example:lesson.examples[0].sentence,
    translation:lesson.examples[0].zh,
    related:lessons.filter(s=>s.id===particleScenarios[lesson.id])
  }))
].map(entry=>({...entry,primary:entry.primary.map(normalize),secondary:entry.secondary.map(normalize)}));

export function findPatterns(query){
  const terms=query.trim().split(/\s+/).map(normalize).filter(Boolean);
  if(!terms.length)return [];
  return entries.map(entry=>{
    const scores=terms.map(term=>entry.primary.includes(term)?3:entry.primary.some(text=>text.includes(term))?2:entry.secondary.some(text=>text.includes(term))?1:0);
    return {entry,score:scores.every(Boolean)?scores.reduce((total,score)=>total+score,0):0};
  }).filter(result=>result.score>0).sort((a,b)=>b.score-a.score).map(result=>result.entry);
}

export function patternMatches(query){
  const results=findPatterns(query);
  const active=Boolean(query.trim());
  const status=active?(results.length?'找到 '+results.length+' 堂課':'找不到符合的課程'):'可搜尋全部文法與助詞課。';
  const content=results.map(({lesson,label,number,target,example,translation,related})=>`
    <li class="g-search-result">
      <span class="g-search-label">${label} ${String(number).padStart(2,'0')}</span>
      <h3><button class="text-link" data-${target}="${esc(lesson.id)}"><span lang="ja">${esc(lesson.symbol)}</span> <span>${esc(lesson.title)}</span></button></h3>
      <p><span lang="ja">${particleText(example,'',false)}</span> <span>${esc(translation)}</span></p>
      ${related.length?`<div class="button-row">${related.map(s=>`<button class="secondary" data-start="${esc(s.id)}">情境練習 · ${esc(s.short)}</button>`).join('')}</div>`:''}
    </li>`).join('');
  return {status,html:content?`<ul class="g-search-results">${content}</ul>`:active?'<p>試試「て形」、「までに」或「請求」。</p>':''};
}

export function patternSearch(query){
  const result=patternMatches(query);
  return `<section class="g-search" aria-labelledby="g-search-label">
    <h2><label id="g-search-label" for="g-pattern-search">搜尋句型與助詞</label></h2>
    <div class="g-search-controls">
      <input type="search" id="g-pattern-search" data-pattern-search value="${esc(query)}" placeholder="例如 て形、までに、請求" autocomplete="off" spellcheck="false">
      <button class="secondary" data-gclear-pattern>清除搜尋</button>
    </div>
    <p id="g-pattern-status" role="status">${result.status}</p>
    <div id="g-pattern-matches">${result.html}</div>
  </section>`;
}
