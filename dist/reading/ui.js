import {shortReadings} from './data.js';
import {particleText,plainJapanese} from '../particles/ui.js';

const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const jp=value=>particleText(value);
const listen=(text,label)=>`<button class="secondary" data-action="speak" data-text="${esc(plainJapanese(text))}">${label}</button>`;

export const hasReading=id=>shortReadings.some(article=>article.id===id);

export function createReading(){
  let article=null,answers=[];

  function quiz(){
    return `<h2 id="reading-quiz-title" tabindex="-1">確認你讀到了什麼</h2>
      <div class="reading-questions">
        ${article.questions.map((q,i)=>`<div class="reading-question" role="group" aria-labelledby="reading-question-${i}">
          <h3 id="reading-question-${i}">${i+1}. ${esc(q.prompt)}</h3>
          <div class="reading-options">${q.choices.map(([label],j)=>`<button class="secondary" data-reading-answer="${i}:${j}">${esc(label)}</button>`).join('')}</div>
          <div class="reading-feedback" tabindex="-1" hidden></div>
        </div>`).join('')}
      </div>
      <div class="reading-summary" role="status"></div>
      <button class="secondary" data-reading-retry hidden>重新練習</button>`;
  }

  function readingPage(){
    const [prompt,line,translation]=article.speaking;
    return `<div class="readings">
      <button class="back" data-nav="reading">← 所有生活短讀</button>
      <span class="pill">${esc(article.kind)}</span>
      <h1>${esc(article.title)}</h1>
      <p class="muted">${esc(article.prompt)}</p>
      <section class="reading-notice" aria-labelledby="reading-notice-title">
        <div class="section-title">
          <h2 id="reading-notice-title" lang="ja">${jp(article.heading)}</h2>
          ${listen([article.heading,...article.lines.map(([line])=>line)].join('。'),'朗讀全文')}
        </div>
        ${article.lines.map(([line])=>`<p lang="ja">${jp(line)}</p>`).join('')}
        <details><summary>查看中文對照</summary><ul>${article.lines.map(([,translation])=>`<li>${esc(translation)}</li>`).join('')}</ul></details>
      </section>
      <details class="reading-words"><summary>查看重點詞語</summary>
        <dl>${article.words.map(([term,part,meaning])=>`<div><dt lang="ja">${jp(term)}</dt><dd>${esc(part)} · ${esc(meaning)}</dd></div>`).join('')}</dl>
      </details>
      <section id="reading-quiz" aria-labelledby="reading-quiz-title">${quiz()}</section>
      <section class="reading-followup" aria-labelledby="reading-speaking-title">
        <h2 id="reading-speaking-title">試著開口確認</h2>
        <p>${esc(prompt)}</p>
        <details><summary>查看日文示範</summary>
          <p lang="ja">${jp(line)}</p><p>${esc(translation)}</p>${listen(line,'聽日文示範')}
        </details>
        <div class="button-row">${article.next.map(([kind,id,label])=>`<button class="secondary" data-${kind}="${esc(id)}">${esc(label)}</button>`).join('')}</div>
      </section>
    </div>`;
  }

  return {
    reset(id){
      article=shortReadings.find(item=>item.id===id)||null;
      answers=[];
    },
    renderPage(){
      if(article)return readingPage();
      return `<div class="readings">
        <h1>生活短讀</h1>
        <p class="muted">讀一則生活通知，回答三個問題，再用一句日文確認。</p>
        <div class="reading-grid">${shortReadings.map(item=>`<a href="#reading/${esc(item.id)}" class="reading-card" data-reading-open="${esc(item.id)}">
          <span class="pill">${esc(item.kind)}</span><h2>${esc(item.title)}</h2><p>${esc(item.prompt)}</p>
        </a>`).join('')}</div>
      </div>`;
    },
    handle(button){
      if(!article)return false;
      if(button.dataset.readingRetry!==undefined){
        answers=[];
        const section=document.querySelector('#reading-quiz');
        section.innerHTML=quiz();
        section.querySelector('h2').focus();
        return true;
      }
      if(button.dataset.readingAnswer===undefined)return false;
      const [index,choice]=button.dataset.readingAnswer.split(':').map(Number);
      const question=article.questions[index];
      if(!question?.choices[choice]||answers[index]!==undefined)return true;
      answers[index]=choice;
      const group=button.closest('.reading-question');
      group.querySelectorAll('button').forEach((option,i)=>{
        option.disabled=true;
        if(i===question.correct)option.classList.add('reading-correct');
        else if(i===choice)option.classList.add('reading-incorrect');
      });
      const feedback=group.querySelector('.reading-feedback');
      const correct=choice===question.correct;
      feedback.classList.add(correct?'reading-correct':'reading-incorrect');
      feedback.innerHTML=`<strong>${correct?'回答正確':'再看一下通知裡的線索'}</strong>
        <p>${esc(question.choices[choice][1])}</p>
        ${correct?'':`<p>正解 · ${esc(question.choices[question.correct][0])}</p>`}`;
      feedback.hidden=false;
      feedback.focus();
      if(answers.filter(Number.isInteger).length===article.questions.length){
        const score=answers.filter((value,i)=>value===article.questions[i].correct).length;
        document.querySelector('.reading-summary').textContent=`本篇完成 · 答對 ${score}／${article.questions.length} 題。`;
        document.querySelector('[data-reading-retry]').hidden=false;
      }
      return true;
    }
  };
}
