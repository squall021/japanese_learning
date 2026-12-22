// Each entry owns its list state. No search terms or focus information enter the progress backup.
export function createNavigation(win,doc,readView){
  const history=win.history;
  const current=()=>win.location?.hash||'#today';
  const entry=()=>history?.state?.hiyori||{};
  const controls=['data-glesson','data-plesson','data-fopen','data-start','data-reading-open','data-action','data-nav','data-faction'];
  let source=null;
  if(history&&'scrollRestoration' in history)history.scrollRestoration='manual';

  function matches(name,value){
    if(!controls.includes(name))return [];
    return [...doc.querySelectorAll('#main-content ['+name+']')].filter(el=>el.getAttribute(name)===value);
  }
  function remember(){
    if(!history?.replaceState)return;
    const target=source?.isConnected?source:doc.activeElement;
    const view={...readView(),y:win.scrollY};
    const name=controls.find(attr=>target?.hasAttribute?.(attr));
    if(name&&target.closest('main')){
      const value=target.getAttribute(name);
      view.focus={name,value,index:matches(name,value).indexOf(target)};
    }
    history.replaceState({...history.state,hiyori:{...entry(),view}},'');
  }
  function visit(hash,detail=false){
    if(!history||win.location.hash===hash)return;
    remember();
    const search=!!source?.closest?.('#g-pattern-matches');
    const from=detail?{hash:current(),page:entry().view?.page,search}:null;
    source=null;
    history.pushState({hiyori:{from}},'',hash);
  }
  function back(section){
    const from=entry().from;
    if(from&&(!section||from.hash==='#'+section||section==='courses'&&from.hash==='#scenario-application'||
       section==='phrasebook'&&from.hash==='#phrasebook/pocket'||
       section==='grammar'&&from.hash==='#pre-intermediate-grammar')){
      history.back();
      return true;
    }
    return false;
  }
  function restore(view){
    if(!view)return;
    const mark=view.focus;
    const targets=mark?matches(mark.name,mark.value):[];
    const target=targets[mark?.index]||targets[0];
    if(Number.isFinite(view.y))win.scrollTo(0,view.y);
    if(target){
      for(let el=target.parentElement;el;el=el.parentElement)if(el.tagName==='DETAILS')el.open=true;
      target.focus({preventScroll:true});
      const rect=target.getBoundingClientRect();
      const header=doc.querySelector('header').getBoundingClientRect();
      const bar=doc.querySelector('.sidebar').getBoundingClientRect();
      const top=Math.max(0,header.bottom);
      const bottom=bar.top>0?bar.top:win.innerHeight;
      if(rect.top<top+4||rect.bottom>bottom-4){
        win.scrollBy(0,rect.top-Math.max(top+8,(bottom+top-rect.height)/2));
      }
    }else if(mark){
      const fallback=doc.querySelector('#f-results-title, #vocab-status, #g-pattern-search');
      fallback?.focus();
    }
  }
  function arrangeReturns(){
    const origin=doc.querySelector('[data-context-back]');
    if(!origin?.parentElement)return;
    const list=doc.querySelector('#main-content .back:not([data-context-back])');
    if(!list)return;
    const row=doc.createElement('div');
    row.className='return-links';
    origin.before(row);
    row.append(origin,list);
    list.textContent=list.textContent.replace(/^←\s*/,'');
  }
  function revealSection(){
    const bar=doc.querySelector('.sidebar'),item=bar?.querySelector?.('[aria-current="page"]');
    if(!item||bar.scrollHeight<=bar.clientHeight)return;
    const rect=item.getBoundingClientRect(),bounds=bar.getBoundingClientRect();
    if(rect.top<bounds.top)bar.scrollTop+=rect.top-bounds.top-6;
    else if(rect.bottom>bounds.bottom)bar.scrollTop+=rect.bottom-bounds.bottom+6;
  }
  win.addEventListener?.('resize',revealSection);
  win.addEventListener?.('pagehide',remember);
  return {visit,back,entry,restore,arrangeReturns,revealSection,source(button){
    source=button;
    win.queueMicrotask?.(()=>{source=null;});
  }};
}
