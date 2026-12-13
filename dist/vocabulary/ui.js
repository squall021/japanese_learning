import {availableVocabLevels,filterVocabulary,isVocabularyInReview,vocabularyEntry,vocabTypes} from './model.js';
import {lessons} from '../data.js';

const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pageSize=18;
const lessonTitles=new Map(lessons.map(lesson=>[lesson.id,lesson.title]));

export function createVocabulary(api){
  const filters={query:'',level:'all',type:'all'};
  let page=0;
  const active=(key,value)=>filters[key]===value;
  const filterButton=(key,value,label)=>`<button type="button" data-vocab-filter="${key}:${value}" aria-pressed="${active(key,value)}">${label}</button>`;

  function card(word,expanded){
    const added=isVocabularyInReview(word.id,api.getCards());
    return `<article class="vocab-card">
      <div class="vocab-card-top"><div class="vocab-tags"><span>${word.label}</span>${word.levels.map(level=>`<span>${level} 參考</span>`).join('')}</div>
        ${api.playButton(word.reading,word.jp+'，聽單字發音')}
      </div>
      <h3 lang="ja">${esc(word.jp)}</h3>
      ${word.jp!==word.reading?`<p class="vocab-reading" lang="ja">${esc(word.reading)}</p>`:''}
      <p class="vocab-meaning">${esc(word.meaning)}</p>
      <details data-vocab-details="${word.id}" ${expanded?'open':''}>
        <summary>例句與原課</summary>
        ${word.sources.map(source=>`<div class="vocab-example">
          <p lang="ja">${api.annotated(source.example)} ${api.playButton(source.example,'聽'+word.jp+'的例句')}</p>
          <button class="text-link" data-start="${source.lesson}">原課 · ${esc(lessonTitles.get(source.lesson))}</button>
        </div>`).join('')}
      </details>
      <button class="secondary vocab-review" data-vocab-add="${word.id}" aria-disabled="${added}">${added?'已在複習庫':'加入複習'}</button>
    </article>`;
  }

  function results(expanded=new Set()){
    const matches=filterVocabulary(filters);
    const pages=Math.ceil(matches.length/pageSize);
    const visible=matches.slice(page*pageSize,(page+1)*pageSize);
    const status=matches.length?`${matches.length} 個詞項${pages>1?`，第 ${page+1}／${pages} 頁`:''}`:'找不到符合的單字';
    const html=matches.length?`<div class="vocab-grid">${visible.map(word=>card(word,expanded.has(word.id))).join('')}</div>
      ${pages>1?`<nav class="vocab-pagination" aria-label="單字清單分頁">
        <button class="secondary" data-vocab-page="prev" ${page===0?'disabled':''}>上一頁</button>
        <span>${page+1}／${pages}</span>
        <button class="secondary" data-vocab-page="next" ${page+1===pages?'disabled':''}>下一頁</button>
      </nav>`:''}`:'<p class="vocab-empty">試試其他關鍵字，或清除條件查看全部課程詞彙。</p>';
    return {status,html};
  }

  function update({focusResults=false}={}){
    const view=results();
    const status=document.querySelector('#vocab-status');
    const list=document.querySelector('#vocab-results');
    if(!status||!list)return;
    if(status.textContent!==view.status)status.textContent=view.status;
    list.innerHTML=view.html;
    api.syncFurigana?.();
    if(focusResults)status.focus();
  }

  return {
    renderPage(){
      const expanded=new Set(Array.from(document.querySelectorAll('[data-vocab-details][open]'),item=>item.dataset.vocabDetails));
      const view=results(expanded);
      return `<div class="vocab">
        <div class="vocab-heading"><div><h1>單字</h1><p>查課程詞彙、聽發音，或把想記的詞加入每日複習。</p></div>
          <button class="secondary" data-nav="review">前往每日複習 ↗</button>
        </div>
        <section class="vocab-filters" aria-label="搜尋與篩選單字">
          <label for="vocab-search">搜尋單字</label>
          <div class="vocab-input">
            <input type="search" id="vocab-search" data-vocab-search value="${esc(filters.query)}" autocomplete="off" spellcheck="false" placeholder="日文、假名或中文">
            <button class="secondary" data-vocab-clear>清除條件</button>
          </div>
          <fieldset><legend>程度</legend><div class="vocab-chips">
            ${filterButton('level','all','全部課程詞彙')}
            ${availableVocabLevels.map(level=>filterButton('level',level,level+' 參考')).join('')}
          </div></fieldset>
          <fieldset><legend>詞性</legend><div class="vocab-chips">
            ${vocabTypes.map(([type,label])=>filterButton('type',type,label)).join('')}
          </div></fieldset>
          <p class="vocab-filter-note">以日和課程的詞義呈現。N5 參考為已核對的部分詞項。</p>
        </section>
        <div class="vocab-result-heading"><h2>單字清單</h2><p id="vocab-status" role="status" tabindex="-1">${view.status}</p></div>
        <div id="vocab-results">${view.html}</div>
        <details class="vocab-attribution">
          <summary>分級依據與授權</summary>
          <p>JLPT 未公布各級完整詞表。N5 參考採 <a href="https://github.com/evanclan/OpenJLPT/blob/0d1d3410bec90bd4098a7c72de820543cb4f707c/NOTICE.md">OpenJLPT 的來源說明與分級</a>，以 Jonathan Waller 的社群級別為基礎，另以 JMdict（EDRDG）校對字形與讀音。日和節錄對得上的級別標籤，這份對照採 <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.zh-hant">CC BY-SA 4.0</a>。中文與例句沿用日和各課。</p>
        </details>
      </div>`;
    },
    input(target){
      if(target.dataset?.vocabSearch===undefined)return false;
      if(target.value!==filters.query){
        filters.query=target.value;
        page=0;
        update();
      }
      return true;
    },
    handle(button){
      const d=button.dataset;
      if(d.vocabFilter){
        const [key,value]=d.vocabFilter.split(':');
        if(active(key,value))return true;
        filters[key]=value;
        page=0;
        document.querySelectorAll(`[data-vocab-filter^="${key}:"]`).forEach(control=>{
          control.setAttribute('aria-pressed',String(control===button));
        });
        update();
        return true;
      }
      if(d.vocabClear!==undefined){
        const input=document.querySelector('#vocab-search');
        Object.assign(filters,{query:'',level:'all',type:'all'});
        page=0;
        input.value='';
        document.querySelectorAll('[data-vocab-filter]').forEach(control=>{
          control.setAttribute('aria-pressed',String(control.dataset.vocabFilter.endsWith(':all')));
        });
        update();
        input.focus();
        return true;
      }
      if(d.vocabPage){
        page+=d.vocabPage==='next'?1:-1;
        update({focusResults:true});
        return true;
      }
      if(d.vocabAdd){
        const word=vocabularyEntry(d.vocabAdd);
        if(word&&!isVocabularyInReview(word.id,api.getCards()))api.addReviewWord(word);
        return true;
      }
      return false;
    }
  };
}
