/* Интерактивные упражнения */
const Exercises = (() => {
  const $ = id => document.getElementById(id);
  let breathTimer = null, breathPhase = 0, breathRunning = false, breathCycles = 0;
  let breathCfg = { inhale:4, hold1:4, exhale:4, hold2:4, noHold:false };

  function init() {
    renderList();
  }
  function renderList() {
    const list = $('exerciseList'); if (!list) return;
    const favs = Store.load().favorites.exercises;
    list.innerHTML = EXERCISES.map(ex => `
      <button class="card list-item" data-ex="${ex.id}">
        <div class="li-emoji">${ex.emoji}</div>
        <div><div class="li-title">${ex.title}</div><div class="li-sub">${ex.tag} · ${ex.time}</div></div>
        <div class="li-arrow">›</div>
      </button>`).join('');
    list.querySelectorAll('[data-ex]').forEach(b => b.addEventListener('click', () => open(b.dataset.ex)));
  }
  function isFav(id){ return Store.load().favorites.exercises.includes(id); }
  function toggleFav(id){
    Store.update(d => {
      const i = d.favorites.exercises.indexOf(id);
      if (i>=0) d.favorites.exercises.splice(i,1); else d.favorites.exercises.push(id);
    });
    if (window.App) App.refreshFavorites();
  }
  function open(id) {
    const ex = EXERCISES.find(e => e.id === id); if (!ex) return;
    stopBreath();
    const el = $('exerciseDetail');
    el.innerHTML = `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
          <h2 style="margin:0">${ex.emoji} ${ex.title}</h2>
          <button class="fav-toggle ${isFav(id)?'on':''}" id="exFavBtn">★ ${isFav(id)?'В избранном':'В избранное'}</button>
        </div>
        <div class="article-meta"><span class="tag">${ex.tag}</span><span class="tag">⏱ ${ex.time}</span></div>
        <p><b>Для чего:</b> ${ex.forWhat}</p>
        <p><b>Когда использовать:</b> ${ex.when}</p>
        <p><b>Когда не стоит:</b> ${ex.whenNot}</p>
        <p><b>Почему это помогает:</b> ${ex.why}</p>
      </div>
      <div class="card" id="exInteractive"></div>
      <div class="card"><button class="btn btn-ghost btn-block" data-nav="exercises">← Все упражнения</button></div>`;
    el.querySelector('#exFavBtn').addEventListener('click', e => { toggleFav(id); open(id); });
    el.querySelectorAll('[data-nav]').forEach(b => b.addEventListener('click', () => App.go(b.dataset.nav)));
    renderInteractive(ex);
    App.go('exercise');
  }
  function renderInteractive(ex) {
    const box = $('exInteractive');
    switch (ex.interactive) {
      case 'box': return renderBox(box);
      case 'grounding': return renderGrounding(box);
      case 'pmr': return renderPMR(box);
      case 'thought': return renderThought(box);
      case 'stop': return renderSTOP(box);
      case 'anxietyDiary': return renderAnxietyDiary(box);
      case 'selfCompassion': return renderSelfCompassion(box);
      case 'safeReturn': return renderSafeReturn(box);
      case 'boundaries': return renderBoundaries(box);
      case 'needs': return renderNeeds(box);
      default: box.innerHTML = '<p class="muted">Интерактивная часть скоро появится.</p>';
    }
  }

  /* --- Дыхание по квадрату --- */
  function renderBox(box) {
    box.innerHTML = `
      <h3>Дыхание по квадрату</h3>
      <p class="muted small">Вдох → задержка → выдох → задержка. Можно отключить задержки и настроить длительность фаз.</p>
      <div class="breath-box" id="breathBox"><div><div class="breath-phase" id="breathPhase">Готовы?</div><div class="breath-timer" id="breathTimer">·</div></div></div>
      <div class="row-btns" style="justify-content:center;gap:8px;flex-wrap:wrap">
        <button class="btn btn-primary" id="breathStart">Старт</button>
        <button class="btn btn-ghost" id="breathPause">Пауза</button>
        <button class="btn btn-ghost" id="breathStop">Завершить</button>
      </div>
      <label class="field-label">Длительность фазы (сек): <span id="phaseVal">4</span></label>
      <input type="range" min="2" max="8" value="4" id="phaseRange" class="range">
      <label class="field-label"><input type="checkbox" id="noHoldChk"> Без задержек дыхания</label>
      <p class="muted small">При головокружении или дискомфорте нажмите «Завершить» и дышите естественно.</p>`;
    $('phaseRange').addEventListener('input', e => { $('phaseVal').textContent = e.target.value; breathCfg.inhale=breathCfg.hold1=breathCfg.exhale=breathCfg.hold2=+e.target.value; });
    $('noHoldChk').addEventListener('change', e => { breathCfg.noHold = e.target.checked; });
    $('breathStart').addEventListener('click', startBreath);
    $('breathPause').addEventListener('click', pauseBreath);
    $('breathStop').addEventListener('click', () => { stopBreath(); $('breathPhase').textContent='Завершено'; $('breathTimer').textContent='🌿'; });
  }
  function breathPhases() {
    const c = breathCfg;
    const arr = [ {n:'Вдох', d:c.inhale, cls:'inhale'} ];
    if (!c.noHold) arr.push({n:'Задержка', d:c.hold1, cls:'hold'});
    arr.push({n:'Выдох', d:c.exhale, cls:'exhale'});
    if (!c.noHold) arr.push({n:'Задержка', d:c.hold2, cls:'hold'});
    return arr;
  }
  function startBreath() {
    if (breathRunning) return;
    breathRunning = true; breathPhase = 0; breathCycles = 0;
    runPhase();
  }
  function runPhase() {
    if (!breathRunning) return;
    const phases = breathPhases();
    const p = phases[breathPhase % phases.length];
    const boxEl = $('breathBox'), phaseEl = $('breathPhase'), timerEl = $('breathTimer');
    if (!boxEl) { stopBreath(); return; }
    boxEl.className = 'breath-box ' + p.cls;
    phaseEl.textContent = p.n;
    let remaining = p.d;
    timerEl.textContent = remaining;
    clearInterval(breathTimer);
    breathTimer = setInterval(() => {
      remaining--;
      if (timerEl) timerEl.textContent = remaining > 0 ? remaining : '';
      if (remaining <= 0) {
        clearInterval(breathTimer);
        breathPhase++;
        if (breathPhase % phases.length === 0) breathCycles++;
        if (breathCycles >= 6) { stopBreath(); if(phaseEl){phaseEl.textContent='Готово 🌿'; timerEl.textContent='';} return; }
        runPhase();
      }
    }, 1000);
  }
  function pauseBreath() { breathRunning = false; clearInterval(breathTimer); const t=$('breathTimer'); if(t) t.textContent='⏸'; }
  function stopBreath() {
    breathRunning = false; clearInterval(breathTimer);
    const p = $('breathPhase'), t = $('breathTimer');
    if (p) p.textContent = 'Готовы?';
    if (t) t.textContent = '·';
  }

  /* --- Заземление 5-4-3-2-1 --- */
  const GROUND_STEPS = [
    { n:5, label:'вещей, которые вы ВИДИТЕ', hint:'Назовите их про себя: «Я вижу…»' },
    { n:4, label:'вещей, которые вы ОЩУЩАЕТЕ ТЕЛОМ', hint:'Стул под вами, одежда, стопы на полу…' },
    { n:3, label:'ЗВУКА, которые вы СЛЫШИТЕ', hint:'Дальние и близкие звуки' },
    { n:2, label:'ЗАПАХА, которые вы ЧУВСТВУЕТЕ', hint:'Если запахов нет — вспомните два приятных запаха' },
    { n:1, label:'ВКУС или приятное ощущение', hint:'Сделайте глоток воды или заметьте вкус во рту' }
  ];
  function renderGrounding(box) {
    let s2 = 0;
    function render2() {
      if (s2 >= GROUND_STEPS.length) {
        box.innerHTML = `<div class="ground-step"><div class="ground-num">🌿</div><h3>Готово</h3><p>Вы вернулись в настоящий момент. Упражнение не гарантирует мгновенного исчезновения паники или флешбэка, но снижает интенсивность.</p><button class="btn btn-primary btn-block" id="groundAgain">Пройти ещё раз</button></div>`;
        $('groundAgain').addEventListener('click', () => { s2 = 0; render2(); });
        return;
      }
      const s = GROUND_STEPS[s2];
      box.innerHTML = `<p class="muted small">Альтернатива, если сложно воспринимать запахи/вкус/телесные ощущения: назовите 5 предметов одного цвета, 4 звука, 3 факта о сегодняшнем дне.</p><div class="ground-step"><div class="ground-num">${s.n}</div><h3>${s.label}</h3><p class="muted">${s.hint}</p><button class="btn btn-primary btn-block" id="groundNext">${s2===GROUND_STEPS.length-1?'Завершить':'Дальше →'}</button></div>`;
      $('groundNext').addEventListener('click', () => { s2++; render2(); });
    }
    render2();
  }

  /* --- ПМР --- */
  const PMR_GROUPS = [
    { name:'Кисти и предплечья', how:'Сожмите кулаки и напрягите предплечья на 5 секунд, затем резко расслабьте.', note:'Почувствуйте тепло и тяжесть в руках.' },
    { name:'Плечи', how:'Поднимите плечи к ушам, удержите 5 секунд, опустите.', note:'Заметьте разницу между напряжением и расслаблением.' },
    { name:'Лицо и челюсть', how:'Наморщите лицо, сожмите челюсти на 5 секунд, расслабьте.', note:'Язык отходит от нёба, челюсть мягкая.' },
    { name:'Живот', how:'Напрягите мышцы живота на 5 секунд, расслабьте.', note:'Дышите спокойно, живот мягкий.' },
    { name:'Ноги и стопы', how:'Напрягите бёдра, икры, сожмите пальцы ног на 5 секунд, расслабьте.', note:'Почувствуйте опору и тяжесть ног.' }
  ];
  function renderPMR(box) {
    box.innerHTML = `<h3>Прогрессивная мышечная релаксация</h3><p class="muted small">Напрягайте каждую группу ~5 секунд (не до боли), затем расслабляйте ~15–20 секунд. Не напрягайте травмированные участки.</p>` +
      PMR_GROUPS.map((g,i) => `<div class="ex-step"><div class="ex-step-num">${i+1}</div><div><b>${g.name}</b><br>${g.how}<br><span class="muted small">${g.note}</span></div></div>`).join('') +
      `<p class="muted small">Завершите 2–3 спокойными вдохами. Если где-то больно — пропустите эту группу.</p>`;
  }

  /* --- Замедление мыслей --- */
  function renderThought(box) {
    box.innerHTML = `<h3>Ситуация → Мысль → Баланс</h3>
      <label class="field-label">Ситуация</label><textarea id="thSit" rows="2" placeholder="Что произошло?"></textarea>
      <label class="field-label">Автоматическая мысль</label><textarea id="thAuto" rows="2" placeholder="«Я обязательно провалюсь…»"></textarea>
      <label class="field-label">Эмоция и её сила (0–10)</label><input type="text" id="thEmo" placeholder="Тревога, 7">
      <label class="field-label">Факты ЗА мысль</label><textarea id="thFor" rows="2"></textarea>
      <label class="field-label">Факты ПРОТИВ мысли</label><textarea id="thAgainst" rows="2"></textarea>
      <label class="field-label">Более сбалансированная мысль</label><textarea id="thBalanced" rows="2" placeholder="«Я волнуюсь, но у меня есть опыт и план…»"></textarea>
      <button class="btn btn-primary btn-block" id="thSave">Сохранить в дневник</button>
      <p class="muted small">Откажитесь от бесконечного поиска гарантий: их не существует. Цель — реалистичность, а не идеальная уверенность.</p>`;
    $('thSave').addEventListener('click', () => {
      const text = `Ситуация: ${$('thSit').value}\nМысль: ${$('thAuto').value}\nЭмоция: ${$('thEmo').value}\nЗа: ${$('thFor').value}\nПротив: ${$('thAgainst').value}\nБаланс: ${$('thBalanced').value}`;
      Store.update(d => d.diary.unshift({ id:Date.now(), date:new Date().toISOString(), mood:null, emotions:['тревога'], anxiety:null, event:'Работа с мыслью', thoughts:text, body:'', action:'', helped:'', need:'', sleep:null }));
      ['thSit','thAuto','thEmo','thFor','thAgainst','thBalanced'].forEach(id => { const el = $(id); if (el) el.value = ''; });
      showToast('Сохранено в дневник 🌿');
    });
  }

  /* --- STOP --- */
  function renderSTOP(box) {
    box.innerHTML = `<h3>STOP</h3>
      <div class="ex-step"><div class="ex-step-num">S</div><div><b>Stop — остановитесь.</b> Замрите на секунду. Не действуйте на автомате.</div></div>
      <div class="ex-step"><div class="ex-step-num">T</div><div><b>Take a step back — сделайте шаг назад.</b> Пауза, вдох, дистанция от ситуации.</div></div>
      <div class="ex-step"><div class="ex-step-num">O</div><div><b>Observe — заметьте.</b> Что я думаю? Что чувствую? Что происходит в теле?</div></div>
      <div class="ex-step"><div class="ex-step-num">P</div><div><b>Proceed mindfully — действуйте осознанно.</b> Выберите следующий шаг, а не реакцию.</div></div>
      <p><b>Пример:</b> Коллега резко ответил. S: замерли. T: вдох, отодвинулись от экрана. O: «Я думаю «меня не уважают», чувствую жар в лице, сжаты кулаки». P: отвечаете спокойно или откладываете разговор.</p>`;
  }

  /* --- Дневник тревоги --- */
  function renderAnxietyDiary(box) {
    box.innerHTML = `<h3>Дневник тревоги</h3>
      <label class="field-label">Что вызвало тревогу?</label><textarea id="adTrig" rows="2"></textarea>
      <label class="field-label">Чего я испугался?</label><textarea id="adFear" rows="2"></textarea>
      <label class="field-label">Насколько сильна тревога (0–10)? <span id="adVal">5</span></label><input type="range" min="0" max="10" value="5" id="adRange" class="range">
      <label class="field-label">Что я могу контролировать?</label><textarea id="adCtrl" rows="2"></textarea>
      <label class="field-label">Что вне моего контроля?</label><textarea id="adNoCtrl" rows="2"></textarea>
      <label class="field-label">Какое маленькое действие я могу предпринять?</label><textarea id="adStep" rows="2"></textarea>
      <button class="btn btn-primary btn-block" id="adSave">Сохранить в дневник</button>`;
    $('adRange').addEventListener('input', e => $('adVal').textContent = e.target.value);
    $('adSave').addEventListener('click', () => {
      const text = `Триггер: ${$('adTrig').value}\nСтрах: ${$('adFear').value}\nТревога: ${$('adRange').value}/10\nКонтроль: ${$('adCtrl').value}\nВне контроля: ${$('adNoCtrl').value}\nШаг: ${$('adStep').value}`;
      Store.update(d => d.diary.unshift({ id:Date.now(), date:new Date().toISOString(), mood:null, emotions:['тревога'], anxiety:+$('adRange').value, event:$('adTrig').value, thoughts:text, body:'', action:$('adStep').value, helped:'', need:'', sleep:null }));
      ['adTrig','adFear','adCtrl','adNoCtrl','adStep'].forEach(id => { const el = $(id); if (el) el.value = ''; });
      $('adRange').value = 5; $('adVal').textContent = '5';
      showToast('Сохранено 🌿');
    });
  }

  /* --- Самосострадание --- */
  function renderSelfCompassion(box) {
    box.innerHTML = `<h3>Практика самосострадания</h3>
      <ol><li><b>Осознанность:</b> «Мне сейчас больно / тяжело». Назовите чувство без оценки.</li>
      <li><b>Общность:</b> «Страдание — часть человеческого опыта. Я не один такой».</li>
      <li><b>Доброта к себе:</b> Положите руку на грудь. Скажите: «Пусть я буду к себе добрее. Пусть я получу то, что мне нужно».</li></ol>
      <p><b>Поддерживающий внутренний диалог:</b> замените «Я неудачник» на «Мне сейчас трудно, и это нормально. Я учусь».</p>
      <p><b>Личные границы:</b> «Я могу сказать нет без чувства вины».</p>
      <p><b>Потребности:</b> «Что мне сейчас нужно — отдых, еда, тишина, разговор?»</p>`;
  }

  /* --- Безопасное возвращение --- */
  function renderSafeReturn(box) {
    box.innerHTML = `<h3>Безопасное возвращение в настоящий момент</h3>
      <ol><li>Назовите вслух текущую дату и день недели.</li><li>Назовите место, где вы находитесь.</li><li>Посмотрите вокруг, назовите 3 нейтральных предмета.</li><li>Почувствуйте опору под ногами и спинкой стула.</li><li>Скажите: «Сейчас [дата], я в [место]. Я в безопасности в этот момент».</li></ol>
      <p class="muted small">Не закрывайте глаза, не визуализируйте травму, не вспоминайте событие подробно. Если флешбэки частые — обратитесь к травма-терапевту.</p>`;
  }

  /* --- Границы --- */
  function renderBoundaries(box) {
    box.innerHTML = `<h3>Упражнение на личные границы</h3>
      <ol><li>Вспомните ситуацию, где вы сказали «да» против желания.</li><li>Что вы почувствовали в теле? (сжатие, жар, тяжесть)</li><li>Что вы боялись потерять, сказав «нет»?</li><li>Сформулируйте фразу отказа: «Спасибо, сейчас не могу».</li><li>Проговорите её вслух 3 раза.</li></ol>
      <p class="muted small">Границы — это не стены, а двери с замком, ключ от которого у вас.</p>`;
  }

  /* --- Потребности --- */
  function renderNeeds(box) {
    box.innerHTML = `<h3>Определение собственных потребностей</h3>
      <p>Отметьте, что откликается прямо сейчас:</p>
      <div class="chip-list" id="needsChips">${['Отдых','Сон','Еда','Вода','Тишина','Движение','Разговор','Одиночество','Поддержка','Ясность','Безопасность','Признание'].map(n=>`<button class="chip">${n}</button>`).join('')}</div>
      <p class="muted small">Выберите 1–2 и сделайте маленький шаг к их удовлетворению сегодня.</p>`;
    box.querySelectorAll('#needsChips .chip').forEach(c => c.addEventListener('click', () => c.classList.toggle('selected')));
  }

  return { init, renderList, open, stopBreath };
})();
