import {vocabularyForms,levelCounts,gradedWord,cardIds,availableVocabLevels,filterVocabulary,isVocabularyInReview,vocabularyEntry,vocabTypes} from './model.js';
import {lessons} from '../data.js';

const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pageSize=18;
const lessonTitles=new Map(lessons.map(lesson=>[lesson.id,lesson.title]));

export function createVocabulary(api){
  const initial={query:'',level:'all',type:'all',scope:'course',status:'all'};
  const filters={...initial};
  const cache=new Map();
  function example(word){
    return `<div class="vocab-example" data-example-id="${word.id}">正在讀取例句…</div>`;
  }
  function studyExample(word){
    const extra=gradedWord(word.id);
    const original=word.key?'':`<p class="jp-line">${api.annotated(word.example)}</p>${api.playButton(word.example)}`;
    return original+(extra?example(extra):'');
  }
  function loadExamples(){
    for(const el of document.querySelectorAll('[data-example-id]:not([data-loaded])')){
      const details=el.closest('[data-vocab-details]');
      if(details&&!details.open){
        if(!details.dataset.listening){
          details.dataset.listening='true';
          details.addEventListener('toggle',()=>{if(details.open)loadExamples();});
        }
        continue;
      }
      const word=gradedWord(el.dataset.exampleId);
      if(!word)continue;
      const level=word.levels[0].toLowerCase();
      el.dataset.loaded='true';
      if(!cache.has(level))cache.set(level,import(`./data/${level}.js`).then(m=>new Map(m.default.map(([id,...rest])=>[id,rest]))));
      cache.get(level).then(data=>{
        if(!el.isConnected)return;
        const [sentence,zh,jaId,cnId,note,edited]=data.get(word.key);
        const plain=sentence.replace(/\{([^{}|]+)\|[^{}]+\}/g,'$1');
        const link=(id,title)=>`<a href="https://tatoeba.org/sentences/show/${id}" target="_blank" rel="noopener">${title} ↗</a>`;
        const forms=vocabularyForms(word);
        el.innerHTML=`<p lang="ja">${api.annotated(sentence)} ${api.playButton(plain,'聽'+word.jp+'的例句')}</p>
          ${jaId&&!cnId&&!edited?`<details><summary>查看機器試譯（待校對）</summary><p>${esc(zh)}</p></details>`:`<p>${esc(zh)}</p>`}
          <small>${jaId?link(jaId,'Tatoeba 日文')+(cnId?' · '+link(cnId,'中文'):edited?' · 日和中譯':''):'日和編寫'}</small>
          ${forms?`<details><summary>動詞變化</summary><dl class="vocab-forms">${forms.map((form,i)=>`<dt>${['ます形','ない形','て形','た形'][i]}</dt><dd lang="ja">${esc(form)} ${api.playButton(form,form+'，聽發音')}</dd>`).join('')}</dl></details>`:''}
          ${note?`<details><summary>用法與辨析</summary><p>${esc(note)}</p></details>`:''}`;
        if(document.body.dataset.furigana==='tap')el.querySelectorAll('.reading[data-reading]').forEach(node=>node.tabIndex=0);
      }).catch(()=>{
        cache.delete(level);
        el.innerHTML='<button class="text-link" data-vocab-retry>例句載入失敗，重試</button>';
      });
    }
  }

  function flags(word,savedIds,knownIds){
    const state=api.getState(),ids=cardIds(word);
    const saved=ids.some(id=>savedIds?savedIds.has(id):state.saved.includes(id));
    const known=ids.some(id=>knownIds?knownIds.has(id):state.mastered.includes(id));
    const added=ids.some(id=>Object.hasOwn(state.cards,id));
    return {saved,known,added,status:known?'known':added?'learning':'new'};
  }

  let page=0,restoring=null;
  const openWords=()=>Array.from(document.querySelectorAll('[data-vocab-details][open]'),item=>item.dataset.vocabDetails);
  const active=(key,value)=>filters[key]===value;
  const filterButton=(key,value,label)=>`<button type="button" data-vocab-filter="${key}:${value}" aria-pressed="${active(key,value)}">${label}</button>`;

  function card(word,expanded){
    const {added,saved,known}=flags(word);
    const extra=gradedWord(word.id);
    return `<article class="vocab-card">
      <div class="vocab-card-top"><div class="vocab-tags"><span>${word.label}</span>${word.levels.map(level=>`<span>${level} 參考</span>`).join('')}</div>
        <div class="vocab-tools"><button data-vocab-save="${word.id}" aria-label="收藏${esc(word.jp)}" aria-pressed="${saved}">${saved?'★':'☆'}</button>${api.playButton(word.reading,word.jp+'，聽單字發音')}</div>
      </div>
      <h3 lang="ja">${esc(word.jp)}</h3>
      ${word.jp!==word.reading?`<p class="vocab-reading" lang="ja">${esc(word.reading)}</p>`:''}
      <p class="vocab-meaning">${esc(word.meaning)}</p>
      <details data-vocab-details="${word.id}" ${expanded?'open':''}>
        <summary>${word.sources.length?'例句與原課':'例句與用法'}</summary>
        ${extra?example(extra):''}
        ${word.sources.map(source=>`<div class="vocab-example">
          <p lang="ja">${api.annotated(source.example)} ${api.playButton(source.example,'聽'+word.jp+'的例句')}</p>
          <button class="text-link" data-start="${source.lesson}">原課 · ${esc(lessonTitles.get(source.lesson))}</button>
        </div>`).join('')}
      </details>
      <div class="vocab-actions"><button class="secondary" data-vocab-known="${word.id}" aria-pressed="${known}">${known?'✓ 已熟悉':'標為熟悉'}</button>
      <button class="secondary vocab-review" data-vocab-add="${word.id}" aria-disabled="${added}">${added?'已在複習庫':'加入複習'}</button></div>
    </article>`;
  }

  function results(expanded=new Set()){
    const pool=filterVocabulary(filters);
    const saved=new Set(api.getState().saved);
    const known=new Set(api.getState().mastered);
    const matches=filters.status==='all'?pool:pool.filter(w=>{
      const item=flags(w,saved,known);
      return filters.status==='saved'?item.saved:item.status===filters.status;
    });
    const pages=Math.ceil(matches.length/pageSize);
    page=Math.min(page,Math.max(0,pages-1));
    const visible=matches.slice(page*pageSize,(page+1)*pageSize);
    const progress=filters.scope==='jlpt'?filterVocabulary({scope:'jlpt',level:filters.level}):[];
    const prefix=progress.length?`已熟悉 ${progress.filter(w=>known.has(w.id)||w.sources.some(src=>known.has(src.id))).length}／${progress.length} · `:'';
    const status=prefix+(matches.length?`${matches.length} 個詞項${pages>1?`，第 ${page+1}／${pages} 頁`:''}`:'找不到符合的單字');
    const html=matches.length?`<div class="vocab-grid">${visible.map(word=>card(word,expanded.has(word.id))).join('')}</div>
      ${pages>1?`<nav class="vocab-pagination" aria-label="單字清單分頁">
        <button class="secondary" data-vocab-page="prev" ${page===0?'disabled':''}>上一頁</button>
        <select aria-label="跳至第幾頁" data-vocab-jump>${Array.from({length:pages},(_,i)=>`<option value="${i}" ${i===page?'selected':''}>第 ${i+1} 頁</option>`).join('')}</select>
        <button class="secondary" data-vocab-page="next" ${page+1===pages?'disabled':''}>下一頁</button>
      </nav>`:''}`:'<p class="vocab-empty">試試其他關鍵字，或清除條件查看全部詞彙。</p>';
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
    if(focusResults){status.focus();status.scrollIntoView({block:'start'});}
  }

  return {
    studyExample,loadExamples,
    snapshot:()=>({filters:{...filters},page,expanded:openWords(),more:!!document.querySelector('.vocab-more[open]')?.open}),
    restore(data){
      if(!data?.filters)return;
      for(const key of Object.keys(initial))filters[key]=typeof data.filters[key]==='string'?data.filters[key]:initial[key];
      page=Number.isSafeInteger(data.page)&&data.page>=0?data.page:0;
      restoring=data;
    },
    renderPage(){
      const expanded=new Set(restoring?.expanded||openWords());
      const more=restoring?.more??document.querySelectorAll('.vocab-more[open]').length;
      restoring=null;
      const view=results(expanded);
      return `<div class="vocab">
        <div class="vocab-heading"><div><h1>單字</h1><p>搜尋、聽發音，把想記的詞加入複習。</p></div>
          <button class="secondary" data-nav="review">前往每日複習 ↗</button>
        </div>
        <section class="vocab-filters" aria-label="搜尋與篩選單字">
          <div class="vocab-chips vocab-mode" role="group" aria-label="單字來源">
            ${filterButton('scope','course','課程單字')}${filterButton('scope','jlpt','JLPT 分級單字')}
          </div>
          <label for="vocab-search">搜尋單字</label>
          <div class="vocab-input">
            <input type="search" id="vocab-search" data-vocab-search value="${esc(filters.query)}" autocomplete="off" spellcheck="false" placeholder="日文、假名或中文">
            <button class="secondary" data-vocab-clear>清除條件</button>
          </div>
          <fieldset><legend>程度</legend><div class="vocab-chips vocab-levels">
            ${filterButton('level','all','全部程度')}
            ${availableVocabLevels.filter(l=>filters.scope==='jlpt'||filterVocabulary({level:l}).length).map(level=>filterButton('level',level,level+(filters.scope==='jlpt'?' · '+levelCounts[level]:' 參考'))).join('')}
          </div></fieldset>
          <details class="vocab-more" ${more||filters.status!=='all'||filters.type!=='all'?'open':''}>
          <summary>詞性與學習狀態</summary>
          <fieldset><legend>詞性</legend><div class="vocab-chips">
            ${vocabTypes.map(([type,label])=>filterButton('type',type,label)).join('')}
          </div></fieldset>
          <fieldset><legend>學習狀態</legend><div class="vocab-chips">
            ${[['all','全部'],['new','未加入'],['learning','複習中'],['known','已熟悉'],['saved','我的收藏']].map(([v,l])=>filterButton('status',v,l)).join('')}
          </div></fieldset>
          <p class="vocab-filter-note">分級供參考。標為熟悉會更新統計，保留原複習排程。例句難度可能高於單字級別，分級教材尚未逐筆人工校對。</p></details>
        </section>
        <div class="vocab-result-heading"><h2>單字清單</h2><p id="vocab-status" role="status" tabindex="-1">${view.status}</p></div>
        <div id="vocab-results">${view.html}</div>
        <details class="vocab-attribution">
          <summary>分級依據與授權</summary>
          <p>JLPT 未公布各級完整詞表。N5 至 N1 採 <a href="https://github.com/evanclan/OpenJLPT/blob/0d1d3410bec90bd4098a7c72de820543cb4f707c/NOTICE.md">OpenJLPT 的來源說明與分級</a>，以 Jonathan Waller 的社群級別為基礎，另以 JMdict（EDRDG）校對字形與讀音。日和整合詞頭、讀音、詞性與分級，並節錄及調整 <a href="https://github.com/tomoshi-app/tomoshi-dict-data/releases/tag/v2026-11-16">Tomoshi (Y1Z) 的繁中詞義、自他動詞及辨析</a>。衍生詞庫採 <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.zh-hant">CC BY-SA 4.0</a>。原課內容保留。外部例句來自 <a href="https://tatoeba.org/">Tatoeba 貢獻者</a>（<a href="https://creativecommons.org/licenses/by/2.0/fr/">CC BY 2.0 FR</a>），各例附原句連結。部分加註讀音、轉為繁體或根據英文機器試譯。<a href="./vocabulary/data/NOTICE.md">資料來源與編修紀錄</a></p>
        </details>
      </div>`;
    },
    input(target){
      if(target.dataset?.vocabJump!==undefined){
        page=Number(target.value);
        update({focusResults:true});
        return true;
      }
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
      if(d.vocabRetry!==undefined){
        delete button.closest('[data-example-id]').dataset.loaded;
        loadExamples();
        return true;
      }
      if(d.vocabKnown||d.vocabSave){
        const word=vocabularyEntry(d.vocabKnown||d.vocabSave);
        if(word)api.toggle(d.vocabKnown?'mastered':'saved',cardIds(word));
        return true;
      }
      if(d.vocabFilter){
        const [key,value]=d.vocabFilter.split(':');
        if(active(key,value))return true;
        if(key==='scope'){
          Object.assign(filters,initial,{scope:value,query:filters.query});
          page=0;
          api.render();
          return true;
        }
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
        Object.assign(filters,initial,{scope:filters.scope});
        page=0;
        input.value='';
        document.querySelectorAll('[data-vocab-filter]').forEach(control=>{
          control.setAttribute('aria-pressed',String(active(...control.dataset.vocabFilter.split(':'))));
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
