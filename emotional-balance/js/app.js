/* Ядро приложения: навигация, Telegram WebApp, темы, избранное, настройки */
const App = (() => {
  const $ = id => document.getElementById(id);
  const tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
  let currentScreen = 'home';
  const historyStack = [];

  const DAILY_TIPS = [
    'Сделайте три медленных выдоха длиннее вдоха — это сигнал безопасности для нервной системы.',
    'Назовите пять предметов вокруг себя. Это возвращает в настоящий момент.',
    'Спросите себя: «Что мне сейчас нужно на самом деле?» — и сделайте один маленький шаг.',
    'Кофеин после 15:00 может усиливать вечернюю тревогу. Попробуйте заменить на воду или травяной чай.',
    'Одно маленькое завершённое дело лучше десяти начатых. Выберите одно.',
    'Напряжение в челюсти и плечах — частый спутник стресса. Расслабьте их прямо сейчас.',
    'Вы не обязаны отвечать на сообщения мгновенно. Пауза — это граница, а не грубость.'
  ];

  const MOOD_TEXT = { 1:'😞 Тяжело', 2:'😕 Так себе', 3:'😐 Нормально', 4:'🙂 Хорошо', 5:'😄 Отлично' };

  const PLAN7 = [
    { d:'День 1 — Наблюдение', text:'Сегодня просто замечайте своё состояние без оценок. Запишите 2–3 наблюдения в дневник: что чувствую, что происходит, что помогает.', task:'Сделать 1 запись в дневнике' },
    { d:'День 2 — Сон', text:'Сон — фундамент эмоциональной регуляции. Сегодня обратите внимание на вечерний ритуал: за 60 минут до сна снизьте стимуляцию.', task:'Убрать экраны за 30–60 минут до сна' },
    { d:'День 3 — Движение', text:'Короткая прогулка или растяжка 10–15 минут. Не тренировка через силу, а мягкое движение.', task:'10–15 минут ходьбы или растяжки' },
    { d:'День 4 — Информационная гигиена', text:'Заметьте, сколько раз вы открываете новости и соцсети. Выделите 1–2 окна для информации.', task:'Отключить 3 ненужных уведомления' },
    { d:'День 5 — Техника самопомощи', text:'Освойте одну технику: дыхание по квадрату или заземление 5-4-3-2-1. Практикуйте 3 минуты.', task:'Выполнить одно упражнение из раздела «Самопомощь»' },
    { d:'День 6 — Контакт', text:'Свяжитесь с человеком, которому доверяете. Не обязательно говорить о проблемах — просто побудьте на связи.', task:'Написать или позвонить близкому человеку' },
    { d:'День 7 — Итоги', text:'Оглянитесь на неделю: что стало легче, что осталось трудным, что вы хотите продолжить.', task:'Записать итоги недели в дневник' }
  ];

  function init() {
    // Telegram WebApp
    if (tg) {
      try { tg.ready(); tg.expand(); } catch(e) { console.warn('TG init', e); }
      applyTheme(Store.load().theme === 'auto' ? (tg.colorScheme || 'light') : Store.load().theme);
      if (tg.onEvent) tg.onEvent('themeChanged', () => { if (Store.load().theme === 'auto') applyTheme(tg.colorScheme || 'light'); });
    } else {
      applyTheme(Store.load().theme === 'auto' ? 'light' : Store.load().theme);
    }
    // Приветствие
    const h = new Date().getHours();
    const greet = h < 5 ? 'Доброй ночи' : h < 12 ? 'Доброе утро' : h < 18 ? 'Добрый день' : 'Добрый вечер';
    const name = tg && tg.initDataUnsafe && tg.initDataUnsafe.user && tg.initDataUnsafe.user.first_name ? ', ' + tg.initDataUnsafe.user.first_name : '';
    $('greeting').textContent = greet + name;
    // Совет дня
    $('dailyTip').textContent = DAILY_TIPS[new Date().getDate() % DAILY_TIPS.length];
    // Навигация
    document.querySelectorAll('[data-nav]').forEach(b => b.addEventListener('click', () => go(b.dataset.nav)));
    document.querySelectorAll('.nav-btn').forEach(b => b.addEventListener('click', () => go(b.dataset.nav)));
    $('backBtn').addEventListener('click', back);
    $('favBtn').addEventListener('click', () => go('favorites'));
    $('settingsBtn').addEventListener('click', () => go('settings'));
    // Модули
    PSS10.init(); Anxiety.init(); Diary.init(); Exercises.init(); Library.init();
    renderLifestyle(); renderPlan7(); renderHistory(); refreshHome(); refreshFavorites(); initSettings();
    go('home', true);
  }

  function go(name, replace) {
    const target = document.getElementById('screen-' + name);
    if (!target) { console.warn('Нет экрана', name); return; }
    if (!replace && currentScreen !== name) historyStack.push(currentScreen);
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    target.classList.add('active');
    currentScreen = name;
    $('topbarTitle').textContent = target.dataset.title || 'Ассистент эмоционального баланса';
    $('backBtn').classList.toggle('hidden', name === 'home');
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.nav === name));
    window.scrollTo(0, 0);
    if (name !== 'exercise' && typeof Exercises !== 'undefined') Exercises.stopBreath();
    if (name === 'tracking' && window.Charts) Charts.renderAll();
    if (name === 'history') renderHistory();
    if (name === 'diary-entries' && window.Diary) Diary.renderList();
    if (name === 'favorites') refreshFavorites();
    if (tg && tg.BackButton) {
      try { name === 'home' ? tg.BackButton.hide() : tg.BackButton.show(); } catch(e){}
    }
  }
  function back() {
    const prev = historyStack.pop() || 'home';
    go(prev, true);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme === 'dark' ? 'dark' : 'light');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#141b17' : '#5b8a72');
  }

  function refreshHome() {
    const d = Store.load();
    const last = d.pssHistory[0];
    const body = $('lastResultBody');
    if (last) {
      const date = new Date(last.date).toLocaleDateString('ru-RU', { day:'numeric', month:'long' });
      body.innerHTML = `<div class="big-score" style="font-size:1.8rem">${last.score}<span style="font-size:.9rem;color:var(--muted)"> / 40</span></div><p class="muted small">${date} · условная образовательная интерпретация, не диагноз</p>`;
    } else {
      body.textContent = 'Вы ещё не проходили тест.';
    }
    // избранные упражнения на главной
    const favBox = $('favExercisesHome');
    const favs = d.favorites.exercises.map(id => EXERCISES.find(e => e.id === id)).filter(Boolean);
    favBox.innerHTML = favs.length
      ? favs.map(e => `<button class="chip" data-ex-open="${e.id}">${e.emoji} ${e.title}</button>`).join('')
      : 'Пока пусто. Отмечайте упражнения звёздочкой.';
    favBox.querySelectorAll('[data-ex-open]').forEach(b => b.addEventListener('click', () => Exercises.open(b.dataset.exOpen)));
  }

  function refreshFavorites() {
    const d = Store.load();
    const fa = $('favArticles'), fe = $('favExercises');
    const arts = d.favorites.articles.map(id => ARTICLES.find(a => a.id === id)).filter(Boolean);
    const exs = d.favorites.exercises.map(id => EXERCISES.find(e => e.id === id)).filter(Boolean);
    fa.innerHTML = arts.length ? arts.map(a => `<button class="chip" data-art-open="${a.id}">${a.title}</button>`).join('') : 'Пусто';
    fe.innerHTML = exs.length ? exs.map(e => `<button class="chip" data-ex-open="${e.id}">${e.emoji} ${e.title}</button>`).join('') : 'Пусто';
    fa.querySelectorAll('[data-art-open]').forEach(b => b.addEventListener('click', () => Library.open(b.dataset.artOpen)));
    fe.querySelectorAll('[data-ex-open]').forEach(b => b.addEventListener('click', () => Exercises.open(b.dataset.exOpen)));
    refreshHome();
  }

  function renderHistory() {
    const list = $('historyList'); if (!list) return;
    const h = Store.load().pssHistory;
    if (!h.length) { list.innerHTML = '<p class="muted">История пуста. Пройдите PSS-10 в разделе «Тесты».</p>'; return; }
    list.innerHTML = h.map(e => {
      const date = new Date(e.date).toLocaleString('ru-RU', { day:'numeric', month:'long', year:'numeric', hour:'2-digit', minute:'2-digit' });
      return `<div class="diary-entry"><div class="de-date">${date}</div><p>Балл: <b>${e.score} / 40</b></p></div>`;
    }).join('');
  }

  function renderLifestyle() {
    const list = $('lifestyleList'); if (!list) return;
    list.innerHTML = `<div class="card"><h2>Образ жизни и восстановление</h2><p class="muted">Практический справочник: сон, питание, кофеин, движение, информационная гигиена, границы и поддержка.</p></div>` +
      LIFESTYLE.map(item => `
        <button class="card list-item" data-ls="${item.id}">
          <div class="li-emoji">${item.emoji}</div>
          <div><div class="li-title">${item.title}</div></div>
          <div class="li-arrow">›</div>
        </button>`).join('') +
      `<button class="card list-item" data-nav="plan7"><div class="li-emoji">🗓️</div><div><div class="li-title">Практический план на 7 дней</div><div class="li-sub">Мягкое восстановление шаг за шагом</div></div><div class="li-arrow">›</div></button>`;
    list.querySelectorAll('[data-ls]').forEach(b => b.addEventListener('click', () => openLifestyle(b.dataset.ls)));
    list.querySelectorAll('[data-nav]').forEach(b => b.addEventListener('click', () => go(b.dataset.nav)));
  }
  function openLifestyle(id) {
    const item = LIFESTYLE.find(x => x.id === id); if (!item) return;
    const el = $('lifestyleDetail');
    el.innerHTML = `<div class="card"><h2>${item.emoji} ${item.title}</h2><div class="article-body">${item.body}</div><button class="btn btn-ghost btn-block" data-nav="lifestyle">← К разделу</button></div>`;
    el.querySelectorAll('[data-nav]').forEach(b => b.addEventListener('click', () => go(b.dataset.nav)));
    go('lifestyle-article');
  }

  function renderPlan7() {
    const list = $('plan7List'); if (!list) return;
    const state = Store.load().plan7;
    const done = PLAN7.filter((_, i) => state[i]).length;
    $('plan7Progress').style.width = `${done / PLAN7.length * 100}%`;
    list.innerHTML = `<div class="card">
        <p class="muted small">Вы можете повторять этот план столько раз, сколько хотите или выбирать отдельные дни. Когда вы отмечаете галочкой, что сделали задание из плана — ваш мозг учится контролировать хорошие вещи, которые вы для себя делаете, а кроме того награждает вас дофамином. Регулярное заполнение помогает выработать полезную привычку.</p>
      </div>` + PLAN7.map((p, i) => `
      <div class="card">
        <h3>${p.d}</h3>
        <p>${p.text}</p>
        <p class="muted small"><b>Задание:</b> ${p.task}</p>
        <label class="field-label" style="display:flex;align-items:center;gap:8px;cursor:pointer">
          <input type="checkbox" data-day="${i}" ${state[i] ? 'checked' : ''}> Выполнено
        </label>
      </div>`).join('');
    list.querySelectorAll('[data-day]').forEach(cb => cb.addEventListener('change', () => {
      Store.update(d => { d.plan7[cb.dataset.day] = cb.checked; });
      renderPlan7();
    }));
  }

  function fmtExportDate(iso) {
    try {
      return new Date(iso).toLocaleString('ru-RU', { day:'numeric', month:'long', year:'numeric', hour:'2-digit', minute:'2-digit' });
    } catch (e) { return String(iso || '—'); }
  }
  function exportStamp() {
    const d = new Date();
    const p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`;
  }
  function addExportField(lines, label, value) {
    const v = value == null ? '' : String(value).trim();
    if (!v) return;
    lines.push(label + ': ' + v.replace(/\r\n/g, '\n').replace(/\n/g, '\n    '));
  }
  function pssLevelText(score) {
    if (score <= 13) return 'условно низкий';
    if (score <= 26) return 'условно умеренный';
    return 'условно высокий';
  }
  function buildExportText() {
    const d = Store.load();
    const lines = [];
    lines.push('АССИСТЕНТ ЭМОЦИОНАЛЬНОГО БАЛАНСА');
    lines.push('ЭКСПОРТ ДАННЫХ');
    lines.push('Дата экспорта: ' + fmtExportDate(new Date().toISOString()));
    lines.push('Все данные хранятся только на вашем устройстве.');
    lines.push('');
    lines.push('='.repeat(48));
    lines.push(`ДНЕВНИК ЭМОЦИЙ — ${d.diary.length} записей (от новых к старым)`);
    lines.push('='.repeat(48));
    if (!d.diary.length) lines.push('Записей пока нет.');
    d.diary.forEach((e, i) => {
      lines.push('');
      lines.push(`--- Запись ${i + 1} ---`);
      lines.push('Дата: ' + fmtExportDate(e.date));
      lines.push('Настроение: ' + (MOOD_TEXT[e.mood] || 'не указано'));
      lines.push('Эмоции: ' + (Array.isArray(e.emotions) && e.emotions.length ? e.emotions.join(', ') : 'не указаны'));
      lines.push('Тревога: ' + (e.anxiety != null ? e.anxiety + '/10' : 'не указана'));
      lines.push('Сон: ' + (e.sleep != null ? e.sleep + ' ч' : 'не указан'));
      addExportField(lines, 'Что произошло', e.event);
      addExportField(lines, 'Мысли', e.thoughts);
      addExportField(lines, 'Физически', e.body);
      addExportField(lines, 'Что я сделал', e.action);
      addExportField(lines, 'Что помогло', e.helped);
      addExportField(lines, 'Что нужно', e.need);
    });
    lines.push('');
    lines.push('='.repeat(48));
    lines.push(`PSS-10 — ${d.pssHistory.length} результатов (от новых к старым)`);
    lines.push('='.repeat(48));
    if (!d.pssHistory.length) lines.push('Результатов пока нет.');
    d.pssHistory.forEach(e => lines.push(`${fmtExportDate(e.date)} — ${e.score}/40 (${pssLevelText(e.score)})`));
    lines.push('');
    lines.push('='.repeat(48));
    lines.push(`ОПРОСНИК ТРЕВОЖНОСТИ — ${d.anxietyHistory.length} результатов (от новых к старым)`);
    lines.push('='.repeat(48));
    if (!d.anxietyHistory.length) lines.push('Результатов пока нет.');
    d.anxietyHistory.forEach(e => lines.push(`${fmtExportDate(e.date)} — ${e.score}/32`));
    lines.push('');
    lines.push('='.repeat(48));
    lines.push('ПЛАН ВОССТАНОВЛЕНИЯ НА 7 ДНЕЙ');
    lines.push('='.repeat(48));
    PLAN7.forEach((p, i) => lines.push(`${d.plan7[i] ? '[x]' : '[ ]'} ${p.d} — ${p.task}`));
    lines.push('');
    lines.push('='.repeat(48));
    lines.push('ИЗБРАННОЕ');
    lines.push('='.repeat(48));
    const favArticles = (d.favorites.articles || []).map(id => ARTICLES.find(a => a.id === id)).filter(Boolean).map(a => a.title);
    const favExercises = (d.favorites.exercises || []).map(id => EXERCISES.find(e => e.id === id)).filter(Boolean).map(e => e.title);
    lines.push('Статьи: ' + (favArticles.length ? favArticles.join('; ') : 'нет'));
    lines.push('Упражнения: ' + (favExercises.length ? favExercises.join('; ') : 'нет'));
    lines.push('');
    lines.push('Настройки: тема — ' + (d.theme === 'auto' ? 'как в Telegram' : d.theme === 'dark' ? 'тёмная' : 'светлая'));
    lines.push('');
    lines.push('Это личные данные пользователя. Приложение не ставит диагнозы и не заменяет консультацию специалиста.');
    return lines.join('\n');
  }
  function downloadBlob(content, filename, mime) {
    try {
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      return true;
    } catch (e) {
      console.error('Export download error', e);
      showToast('Не удалось начать скачивание. Откройте текст для копирования');
      return false;
    }
  }
  function showExportPreview(text) {
    const modal = $('exportModal');
    if (!modal) return;
    $('exportText').value = text;
    modal.classList.remove('hidden');
  }
  function closeExportPreview() {
    const modal = $('exportModal');
    if (modal) modal.classList.add('hidden');
  }
  function exportTxt() {
    const text = buildExportText();
    const crlf = '\uFEFF' + text.replace(/\r\n/g, '\n').replace(/\n/g, '\r\n');
    const started = downloadBlob(crlf, 'emotional-balance-export-' + exportStamp() + '.txt', 'text/plain;charset=utf-8');
    if (tg) {
      showExportPreview(text);
      showToast('Текст открыт для копирования');
    } else if (started) {
      showToast('Скачивание TXT запущено');
    }
  }
  async function copyExportText() {
    const ta = $('exportText');
    if (!ta) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(ta.value);
        showToast('Текст скопирован');
        return;
      }
    } catch (e) {}
    ta.focus();
    ta.select();
    try {
      document.execCommand('copy');
      showToast('Текст скопирован');
    } catch (e) {
      showToast('Не удалось скопировать — выделите текст вручную');
    }
  }

  function initSettings() {
    const themeChips = document.querySelectorAll('#themeChips [data-theme]');
    const markTheme = () => {
      const current = Store.load().theme || 'auto';
      themeChips.forEach(b => b.classList.toggle('selected', b.dataset.theme === current));
    };
    markTheme();
    themeChips.forEach(b => b.addEventListener('click', () => {
      const t = b.dataset.theme;
      if (Store.update(d => { d.theme = t; })) {
        applyTheme(t === 'auto' ? (tg && tg.colorScheme ? tg.colorScheme : 'light') : t);
        markTheme();
        showToast('Тема применена');
      }
    }));
    $('exportTxtBtn').addEventListener('click', exportTxt);
    $('exportPreviewBtn').addEventListener('click', () => showExportPreview(buildExportText()));
    $('exportCopyBtn').addEventListener('click', copyExportText);
    $('exportCloseBtn').addEventListener('click', closeExportPreview);
    $('exportModal').addEventListener('click', e => { if (e.target === $('exportModal')) closeExportPreview(); });
    $('exportBtn').addEventListener('click', () => downloadBlob(Store.exportJSON(), 'emotional-balance-export.json', 'application/json'));
    $('wipeBtn').addEventListener('click', () => {
      if (confirm('Удалить ВСЕ локальные данные (дневник, результаты тестов, избранное, настройки)? Это действие необратимо.')) {
        if (Store.wipe()) {
          showToast('Все данные удалены');
          setTimeout(() => location.reload(), 800);
        } else showToast('Не удалось удалить данные на этом устройстве');
      }
    });
  }

  function showToast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 2600);
  }

  // Telegram BackButton
  if (tg && tg.BackButton) { try { tg.BackButton.onClick(back); } catch(e){} }

  return { init, go, back, refreshHome, refreshFavorites, showToast };
})();

window.App = App;
window.showToast = App.showToast;
document.addEventListener('DOMContentLoaded', App.init);
