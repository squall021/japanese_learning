import {allWords,lessons} from '../data.js';
import {n5ReferenceIds} from './n5-reference.js';

export const vocabTypes=[
  ['all','全部'],['noun','名詞'],['verb','動詞'],['i','い形容詞'],['na','な形容詞'],['adverb','副詞'],['other','其他']
];

const wordGroups=[
  ['noun','名詞',[
    'gakusei', 'kaishain', 'taiwan', 'coffee',
    'tea', 'water', 'pan', 'onigiri',
    'eki', 'toilet', 'ongaku', 'neko',
    'scene-visit-home-w2', 'sushi', 'scene-introduce-w1', 'scene-introduce-w2',
    'scene-introduce-w3', 'scene-introduce-w4', 'scene-introduce-w5', 'scene-introduce-w6',
    'scene-routine-w5', 'scene-routine-w6', 'scene-yesterday-w1', 'scene-yesterday-w2',
    'scene-yesterday-w3', 'scene-yesterday-w6', 'scene-describe-w5', 'scene-describe-w6',
    'scene-registration-w2', 'scene-registration-w3', 'scene-registration-w4', 'scene-phone-w1',
    'scene-phone-w4', 'scene-phone-w6', 'scene-museum-w1', 'scene-museum-w5',
    'scene-museum-w6', 'scene-weekend-w1', 'scene-weekend-w2', 'scene-weekend-w3',
    'scene-weekend-w5', 'scene-visit-home-w1', 'scene-visit-home-w3', 'scene-visit-home-w4',
    'scene-ask-schedule-w3', 'scene-ask-schedule-w4', 'scene-dinner-memories-w3', 'scene-dinner-memories-w4',
    'scene-plan-reasons-w1', 'scene-plan-reasons-w4', 'scene-plan-reasons-w5', 'scene-plan-reasons-w6',
    'scene-station-transfer-w1', 'scene-station-transfer-w2', 'scene-station-transfer-w4', 'scene-hotel-luggage-w1',
    'scene-hotel-luggage-w4', 'scene-hotel-luggage-w6', 'scene-opening-hours-w1', 'scene-opening-hours-w2',
    'scene-opening-hours-w3', 'scene-opening-hours-w4', 'scene-opening-hours-w5', 'scene-opening-hours-w6',
    'scene-reservation-date-w1', 'scene-reservation-date-w3', 'scene-reservation-date-w4', 'scene-reservation-date-w5',
    'scene-rescheduled-event-w1', 'scene-rescheduled-event-w2', 'scene-rescheduled-event-w3', 'scene-rescheduled-event-w4',
    'scene-rescheduled-event-w5', 'scene-describe-symptoms-w1', 'scene-describe-symptoms-w2', 'scene-describe-symptoms-w4',
    'scene-describe-symptoms-w5'
  ]],
  ['verb','五段動詞',[
    'scene-routine-w1','scene-routine-w2','scene-routine-w3','scene-yesterday-w4','scene-yesterday-w5',
    'scene-registration-w1','scene-registration-w6','scene-museum-w2','scene-museum-w3','scene-museum-w4',
    'scene-hotel-luggage-w2','scene-rescheduled-event-w6'
  ]],
  ['verb','一段動詞',['scene-phone-w3','scene-station-transfer-w3','scene-hotel-luggage-w3']],
  ['verb','不規則動詞',['scene-routine-w4','scene-phone-w2','scene-phone-w5','scene-station-transfer-w5','scene-station-transfer-w6']],
  ['i','い形容詞',[
    'scene-describe-w1','scene-describe-w2','scene-dinner-memories-w2',
    'scene-plan-reasons-w2','scene-plan-reasons-w3','scene-describe-symptoms-w3'
  ]],
  ['na','な形容詞',['suki','scene-describe-w3','scene-describe-w4','scene-dinner-memories-w1','scene-dinner-memories-w5','scene-dinner-memories-w6']],
  ['adverb','副詞',['scene-registration-w5','scene-weekend-w4','scene-weekend-w6','scene-ask-schedule-w5','scene-ask-schedule-w6']],
  ['other','固定說法',['hajime','yoroshiku','kudasai','sumimasen','arigato','watashimo','scene-hotel-luggage-w5']],
  ['other','代名詞',['watashi','kore','koko','soko','asoko','scene-visit-home-w5']],
  ['other','疑問詞',['ikura','doko','nani','scene-ask-schedule-w1','scene-ask-schedule-w2','scene-reservation-date-w2','scene-people-and-tickets-w1','scene-describe-symptoms-w6']],
  ['other','連體詞',['scene-visit-home-w6']],
  ['other','數量／單位',['en','hyaku','scene-people-and-tickets-w2','scene-people-and-tickets-w3','scene-people-and-tickets-w4','scene-people-and-tickets-w5','scene-people-and-tickets-w6','scene-reservation-date-w6']]
];

const wordTypes=new Map(wordGroups.flatMap(([type,label,ids])=>ids.map(id=>[id,{type,label}])));
const normalize=text=>text.normalize('NFKC').toLowerCase()
  .replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60))
  .replace(/[\s・･]+/g,'');

const catalog=new Map();
for(const word of allWords){
  const key=JSON.stringify([word.jp,word.reading,word.zh]);
  if(!catalog.has(key)){
    const {type,label}=wordTypes.get(word.id)||{type:'other',label:'詞性待標註'};
    const meaning=word.zh.replace(/^(?:名詞|疑問詞|時間詞|禮貌詢問|人數|數量|五段自動詞|い形容詞|疑問詞組)・/,'');
    catalog.set(key,{...word,meaning,type,label,levels:[],sources:[]});
  }
  const entry=catalog.get(key);
  entry.sources.push(word);
  if(n5ReferenceIds.has(word.id)&&!entry.levels.includes('N5'))entry.levels.push('N5');
}

export const courseVocabulary=[...catalog.values()];
const entriesBySourceId=new Map(courseVocabulary.flatMap(word=>word.sources.map(source=>[source.id,word])));
export const availableVocabLevels=['N5','N4','N3','N2','N1'].filter(level=>courseVocabulary.some(word=>word.levels.includes(level)));

const searchIndex=courseVocabulary.map(word=>({
  word,
  fields:[word.jp,word.reading,word.meaning,word.label,...word.sources.map(source=>lessons.find(lesson=>lesson.id===source.lesson).title)].map(normalize)
}));

export function filterVocabulary({query='',level='all',type='all'}={}){
  const terms=query.trim().split(/\s+/).map(normalize).filter(Boolean);
  return searchIndex.filter(({word,fields})=>
    (level==='all'||word.levels.includes(level))&&(type==='all'||word.type===type)&&
    terms.every(term=>fields.some(value=>value.includes(term)))
  ).map(({word})=>word);
}

export const vocabularyEntry=id=>entriesBySourceId.get(id);
export const isVocabularyInReview=(id,cards)=>vocabularyEntry(id)?.sources.some(source=>Object.hasOwn(cards,source.id))??Object.hasOwn(cards,id);
