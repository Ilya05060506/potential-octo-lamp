/* Авторский опросник тревожности для самонаблюдения (НЕ клиническая методика) */
const ANXIETY_QUESTIONS = [
  { area:'Частота беспокойства', text:'Как часто вы замечаете у себя беспокойство без очевидной причины?' },
  { area:'Остановка мыслей', text:'Насколько трудно вам остановить поток тревожных мыслей?' },
  { area:'Физическое напряжение', text:'Как часто вы чувствуете мышечное напряжение, дрожь или сердцебиение из-за тревоги?' },
  { area:'Сон', text:'Как часто мысли мешают вам заснуть или будят ночью?' },
  { area:'Ожидание негатива', text:'Как часто вы ожидаете, что произойдёт что-то плохое?' },
  { area:'Избегание', text:'Как часто вы избегаете ситуаций из-за страха или тревоги?' },
  { area:'Концентрация', text:'Как часто тревога мешает вам сосредоточиться?' },
  { area:'Влияние на жизнь', text:'Насколько тревога мешает вашей повседневной жизни (работа, учёба, отношения)?' }
];
const ANXIETY_OPTIONS = ['Совсем нет','Редко','Иногда','Часто','Почти каждый день'];

const Anxiety = (() => {
  let answers = new Array(8).fill(null);
  let current = 0;
  const $ = id => document.getElementById(id);

  function init() {
    $('anxStartBtn').addEventListener('click', start);
    $('anxPrevBtn').addEventListener('click', () => { if (current>0){current--;render();} });
    $('anxCancelBtn').addEventListener('click', cancel);
  }
  function start() {
    answers = new Array(8).fill(null); current = 0;
    $('anxIntro').classList.add('hidden'); $('anxResult').classList.add('hidden'); $('anxQuiz').classList.remove('hidden');
    render();
  }
  function cancel() {
    if (confirm('Отменить опросник?')) { $('anxQuiz').classList.add('hidden'); $('anxIntro').classList.remove('hidden'); }
  }
  function render() {
    $('anxQNum').textContent = `Вопрос ${current+1} из 8 · ${ANXIETY_QUESTIONS[current].area}`;
    $('anxQText').textContent = ANXIETY_QUESTIONS[current].text;
    $('anxProgress').style.width = `${current/8*100}%`;
    $('anxProgressText').textContent = `Отвечено: ${answers.filter(a=>a!==null).length} из 8`;
    $('anxPrevBtn').style.visibility = current===0?'hidden':'visible';
    const box = $('anxAnswers'); box.innerHTML='';
    ANXIETY_OPTIONS.forEach((label,i) => {
      const b=document.createElement('button');
      b.className='answer-btn'+(answers[current]===i?' selected':'');
      b.textContent=`${i} — ${label}`;
      b.addEventListener('click',()=>{ answers[current]=i; if(current<7){current++;render();} else finish(); });
      box.appendChild(b);
    });
  }
  function finish() {
    const total = answers.reduce((s,a)=>s+(a||0),0);
    Store.update(d => d.anxietyHistory.unshift({ date:new Date().toISOString(), score:total, answers:[...answers] }));
    $('anxQuiz').classList.add('hidden');
    renderResult(total);
  }
  function renderResult(total) {
    const max = 32;
    const areas = ANXIETY_QUESTIONS.map((q,i)=>({area:q.area, v:answers[i]||0}));
    const high = areas.filter(a=>a.v>=3).sort((a,b)=>b.v-a.v);
    const el = $('anxResult');
    el.innerHTML = `
      <div class="card">
        <h2>Общая картина</h2>
        <div class="big-score">${total}<span style="font-size:1rem;color:var(--muted)"> / ${max}</span></div>
        <p class="muted small">Это авторский образовательный опросник, а не клинически валидированная методика. Он не ставит диагноз.</p>
        <h3>Области, которые вызывают больше трудностей</h3>
        ${high.length ? `<ul>${high.map(a=>`<li><b>${a.area}</b> — ${ANXIETY_OPTIONS[a.v].toLowerCase()}</li>`).join('')}</ul>` : '<p>Выраженных трудностей по отдельным областям не отмечено.</p>'}
        <h3>Что это может означать</h3>
        <p>Высокие баллы в отдельных областях показывают, где тревога проявляется сильнее всего. Это повод для самонаблюдения и, при стойкости, для разговора со специалистом — но не диагноз.</p>
        <h3>Подходящие материалы</h3>
        <ul><li>Статья «Тревога: зачем она нужна и когда мешает»</li><li>Статья «Панические атаки»</li><li>Упражнения: дыхание по квадрату, заземление 5-4-3-2-1, STOP</li></ul>
        <h3>Рекомендации по самопомощи</h3>
        <ul><li>Дневник тревоги для отслеживания триггеров.</li><li>Сон, снижение кофеина, информационная гигиена.</li><li>Если тревога стойкая и мешает жизни — обратитесь к врачу или психотерапевту.</li></ul>
        <button class="btn btn-ghost btn-block" id="anxRestartBtn">Пройти ещё раз</button>
        <button class="btn btn-primary btn-block" data-nav="library">Открыть библиотеку</button>
        <button class="btn btn-ghost btn-block" data-nav="exercises">К упражнениям</button>
      </div>`;
    el.classList.remove('hidden');
    el.querySelector('#anxRestartBtn').addEventListener('click', start);
    el.querySelectorAll('[data-nav]').forEach(b=>b.addEventListener('click',()=>App.go(b.dataset.nav)));
  }
  return { init };
})();
