/* PSS-10 — шкала воспринимаемого стресса (Cohen et al., 1983), русская версия */
const PSS10_QUESTIONS = [
  'Как часто за последний месяц вы расстраивались из-за того, что произошло неожиданно?',
  'Как часто за последний месяц вы чувствовали, что не можете контролировать важные вещи в своей жизни?',
  'Как часто за последний месяц вы чувствовали себя нервным и «на взводе»?',
  'Как часто за последний месяц вы были уверены в своей способности справиться с личными проблемами?',
  'Как часто за последний месяц вы чувствовали, что всё идёт так, как вы хотите?',
  'Как часто за последний месяц вы обнаруживали, что не справляетесь со всеми делами, которые должны были сделать?',
  'Как часто за последний месяц вы могли контролировать раздражение в своей жизни?',
  'Как часто за последний месяц вы чувствовали, что владеете ситуацией?',
  'Как часто за последний месяц вы злились из-за вещей, которые были вне вашего контроля?',
  'Как часто за последний месяц вы чувствовали, что трудности накапливаются так, что вы не можете их преодолеть?'
];
const PSS10_INVERTED = [3,4,6,7]; // вопросы 4,5,7,8 (1-based)
const PSS10_OPTIONS = ['Никогда','Почти никогда','Иногда','Довольно часто','Очень часто'];

const PSS10 = (() => {
  let answers = new Array(10).fill(null);
  let current = 0;

  const $ = id => document.getElementById(id);

  function init() {
    $('pssStartBtn').addEventListener('click', start);
    $('pssResumeBtn').addEventListener('click', resume);
    $('pssPrevBtn').addEventListener('click', prev);
    $('pssCancelBtn').addEventListener('click', cancel);
    const draft = Store.load().pssDraft;
    if (draft && draft.answers && draft.answers.some(a => a !== null)) {
      $('pssResumeBtn').style.display = 'block';
    }
  }
  function start() {
    answers = new Array(10).fill(null); current = 0;
    Store.update(d => { d.pssDraft = { answers: [...answers], current: 0 }; });
    $('pssResumeBtn').style.display = 'none';
    showQuiz();
  }
  function resume() {
    const draft = Store.load().pssDraft;
    answers = draft.answers.slice(); current = draft.current || 0;
    showQuiz();
  }
  function showQuiz() {
    $('pssIntro').classList.add('hidden');
    $('pssResult').classList.add('hidden');
    $('pssQuiz').classList.remove('hidden');
    render();
  }
  function render() {
    $('pssQNum').textContent = `Вопрос ${current+1} из 10`;
    $('pssQText').textContent = PSS10_QUESTIONS[current];
    $('pssProgress').style.width = `${(current)/10*100}%`;
    $('pssProgressText').textContent = `Отвечено: ${answers.filter(a=>a!==null).length} из 10`;
    $('pssPrevBtn').style.visibility = current === 0 ? 'hidden' : 'visible';
    const box = $('pssAnswers'); box.innerHTML = '';
    PSS10_OPTIONS.forEach((label, i) => {
      const b = document.createElement('button');
      b.className = 'answer-btn' + (answers[current] === i ? ' selected' : '');
      b.textContent = `${i} — ${label}`;
      b.addEventListener('click', () => choose(i));
      box.appendChild(b);
    });
  }
  function choose(i) {
    answers[current] = i;
    Store.update(d => { d.pssDraft = { answers: [...answers], current }; });
    if (current < 9) { current++; Store.update(d => { d.pssDraft.current = current; }); render(); }
    else finish();
  }
  function prev() { if (current > 0) { current--; render(); } }
  function cancel() {
    if (confirm('Отменить тест? Прогресс будет удалён.')) {
      Store.update(d => { d.pssDraft = null; });
      $('pssQuiz').classList.add('hidden');
      $('pssIntro').classList.remove('hidden');
      $('pssResumeBtn').style.display = 'none';
    }
  }
  function score() {
    let sum = 0;
    answers.forEach((a, idx) => {
      const v = a === null ? 0 : a;
      sum += PSS10_INVERTED.includes(idx) ? (4 - v) : v;
    });
    return sum;
  }
  function finish() {
    const total = score();
    const entry = { date: new Date().toISOString(), score: total, answers: [...answers] };
    Store.update(d => { d.pssHistory.unshift(entry); d.pssDraft = null; });
    $('pssQuiz').classList.add('hidden');
    renderResult(total);
    if (window.App) App.refreshHome();
  }
  function interpret(total) {
    if (total <= 13) return { level:'Условно низкий уровень воспринимаемого стресса', cls:'low',
      text:'Вы воспринимаете свою жизнь как относительно управляемую. Это не означает отсутствие проблем — просто сейчас нагрузка субъективно переносится легче.' };
    if (total <= 26) return { level:'Условно умеренный уровень воспринимаемого стресса', cls:'mid',
      text:'Вы замечаете заметное напряжение. Стоит обратить внимание на сон, отдых, нагрузку и техники саморегуляции.' };
    return { level:'Условно высокий уровень воспринимаемого стресса', cls:'high',
      text:'Вы воспринимаете нагрузку как чрезмерную. Это не диагноз, но веский повод позаботиться о себе и обсудить состояние со специалистом.' };
  }
  function renderResult(total) {
    const r = interpret(total);
    const pct = Math.min(100, Math.max(0, total/40*100));
    const el = $('pssResult');
    el.innerHTML = `
      <div class="card">
        <h2>Ваш результат</h2>
        <div class="big-score">${total}<span style="font-size:1rem;color:var(--muted)"> / 40</span></div>
        <div class="pss-scale"><div class="pss-marker" style="left:${pct}%"></div></div>
        <div class="pss-scale-labels"><span>0</span><span>13</span><span>26</span><span>40</span></div>
        <p><b>${r.level}</b></p>
        <p>${r.text}</p>
        <p class="muted small">Диапазоны 0–13 / 14–26 / 27–40 — условная образовательная интерпретация, а не медицинские нормы и не диагноз.</p>
      </div>
      <div class="card">
        <h3>Что может означать результат</h3>
        <p>Результат отражает ваше субъективное восприятие стресса за последний месяц. Он не определяет наличие психического расстройства. Даже низкий балл не означает, что у вас нет проблем, а высокий не означает, что у вас обязательно есть заболевание.</p>
        <h3>Что могло повлиять на ответы</h3>
        <ul><li>Недавние события: конфликты, потери, перегрузка на работе/учёбе.</li><li>Сон, кофеин, алкоголь, физическое состояние.</li><li>Настроение в день прохождения теста.</li></ul>
        <h3>Какие техники попробовать</h3>
        <ul><li>Дыхание по квадрату, заземление 5-4-3-2-1.</li><li>Прогрессивная мышечная релаксация.</li><li>Дневник эмоций и отслеживание триггеров.</li><li>Сон, режим, снижение информационной нагрузки.</li></ul>
        <h3>Когда стоит обратиться к специалисту</h3>
        <p>Если высокий балл сохраняется неделями, нарушен сон и работа, есть мысли о самоповреждении — обратитесь к врачу или психотерапевту. Это не слабость.</p>
        <button class="btn btn-ghost btn-block" id="pssRestartBtn">Пройти ещё раз</button>
        <button class="btn btn-primary btn-block" data-nav="exercises">Перейти к упражнениям</button>
        <button class="btn btn-ghost btn-block" data-nav="tests">К списку тестов</button>
      </div>`;
    el.classList.remove('hidden');
    el.querySelector('#pssRestartBtn').addEventListener('click', start);
    el.querySelectorAll('[data-nav]').forEach(b => b.addEventListener('click', () => App.go(b.dataset.nav)));
  }
  return { init, renderResult };
})();
