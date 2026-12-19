/* Дневник эмоционального состояния */
const EMOTIONS = ['тревога','страх','грусть','злость','раздражение','вина','стыд','одиночество','спокойствие','радость','усталость'];
const MOODS = [ {v:1,e:'😞',l:'Тяжело'}, {v:2,e:'😕',l:'Так себе'}, {v:3,e:'😐',l:'Нормально'}, {v:4,e:'🙂',l:'Хорошо'}, {v:5,e:'😄',l:'Отлично'} ];

const Diary = (() => {
  let selectedMood = null;
  let selectedEmotions = new Set();
  const $ = id => document.getElementById(id);

  function init() {
    renderMoodRow('diaryMoodRow', v => { selectedMood = v; });
    renderMoodRow('moodRow', v => {
      Store.update(d => { d.moodToday = { v, date: new Date().toISOString() }; });
      showToast('Настроение отмечено 🌿');
    });
    const chips = $('emotionChips');
    EMOTIONS.forEach(e => {
      const b = document.createElement('button');
      b.className = 'chip'; b.textContent = e; b.type = 'button'; b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => {
        if (selectedEmotions.has(e)) { selectedEmotions.delete(e); b.classList.remove('selected'); }
        else { selectedEmotions.add(e); b.classList.add('selected'); }
        b.setAttribute('aria-pressed', String(selectedEmotions.has(e)));
      });
      chips.appendChild(b);
    });
    $('diaryAnxiety').addEventListener('input', e => $('anxVal').textContent = e.target.value);
    $('diarySaveBtn').addEventListener('click', save);
    renderList();
  }
  function renderMoodRow(id, cb) {
    const row = $(id); if (!row) return;
    MOODS.forEach(m => {
      const b = document.createElement('button');
      b.className = 'mood-btn';
      b.type = 'button';
      b.innerHTML = `${m.e}<small>${m.l}</small>`;
      b.setAttribute('aria-label', m.l);
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => {
        row.querySelectorAll('.mood-btn').forEach(x => { x.classList.remove('selected'); x.setAttribute('aria-pressed', 'false'); });
        b.classList.add('selected'); cb(m.v);
        b.setAttribute('aria-pressed', 'true');
      });
      row.appendChild(b);
    });
  }
  function save() {
    const anxietyInput = $('diaryAnxiety');
    const sleepInput = $('diarySleep');
    const anxiety = Number(anxietyInput.value);
    const sleepText = sleepInput.value.trim();
    const sleep = sleepText === '' ? null : Number(sleepText);
    if (!Number.isInteger(anxiety) || anxiety < 0 || anxiety > 10) {
      showToast('Укажите тревогу от 0 до 10'); anxietyInput.focus(); return;
    }
    if (sleep !== null && (!Number.isFinite(sleep) || sleep < 0 || sleep > 14 || sleep * 2 % 1 !== 0)) {
      showToast('Укажите сон от 0 до 14 часов с шагом 0,5'); sleepInput.focus(); return;
    }
    const entry = {
      id: Date.now(),
      date: new Date().toISOString(),
      mood: selectedMood,
      emotions: [...selectedEmotions],
      anxiety,
      event: $('diaryEvent').value.trim(),
      thoughts: $('diaryThoughts').value.trim(),
      body: $('diaryBody').value.trim(),
      action: $('diaryAction').value.trim(),
      helped: $('diaryHelped').value.trim(),
      need: $('diaryNeed').value.trim(),
      sleep
    };
    if (!entry.mood && !entry.event && !entry.thoughts && entry.emotions.length===0) {
      showToast('Добавьте хотя бы настроение или пару слов'); return;
    }
    const data = Store.load();
    data.diary.unshift(entry);
    if (!Store.save(data)) { showToast('Не удалось сохранить запись. Проверьте свободное место в браузере.'); return; }
    ['diaryEvent','diaryThoughts','diaryBody','diaryAction','diaryHelped','diaryNeed','diarySleep'].forEach(id => $(id).value='');
    selectedMood = null; selectedEmotions.clear();
    document.querySelectorAll('#diaryMoodRow .mood-btn, #emotionChips .chip').forEach(x => { x.classList.remove('selected'); x.setAttribute('aria-pressed', 'false'); });
    $('diaryAnxiety').value = 5; $('anxVal').textContent = '5';
    renderList();
    showToast('Запись сохранена 🌿');
    if (window.Charts) Charts.renderAll();
  }
  function renderList() {
    const list = $('diaryList'); if (!list) return;
    const diary = Store.load().diary;
    if (!diary.length) { list.innerHTML = '<p class="muted">Записей пока нет. Нажмите «＋ Новая запись», чтобы добавить первую.</p>'; return; }
    list.innerHTML = diary.map(e => {
      const d = new Date(e.date);
      const mood = MOODS.find(m => m.v === e.mood);
      return `<div class="diary-entry">
        <div class="de-date">${d.toLocaleString('ru-RU',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})}</div>
        <div><span class="de-mood">${mood?mood.e:''}</span> ${e.emotions.length?`<span class="muted small">${e.emotions.join(', ')}</span>`:''}</div>
        ${e.anxiety!=null?`<p>Тревога: <b>${e.anxiety}/10</b>${e.sleep!=null?` · Сон: ${e.sleep} ч`:''}</p>`:''}
        ${e.event?`<p><b>Что произошло:</b> ${escapeHtml(e.event)}</p>`:''}
        ${e.thoughts?`<p><b>Мысли:</b> ${escapeHtml(e.thoughts)}</p>`:''}
        ${e.body?`<p><b>Что я почувствовал физически:</b> ${escapeHtml(e.body)}</p>`:''}
        ${e.action?`<p><b>Что я сделал в ответ:</b> ${escapeHtml(e.action)}</p>`:''}
        ${e.helped?`<p><b>Что помогло:</b> ${escapeHtml(e.helped)}</p>`:''}
        ${e.need?`<p><b>Что нужно:</b> ${escapeHtml(e.need)}</p>`:''}
        <button class="de-del" data-id="${e.id}">Удалить запись</button>
      </div>`;
    }).join('');
    list.querySelectorAll('.de-del').forEach(b => b.addEventListener('click', () => {
      if (confirm('Удалить запись?')) {
        Store.update(d => { d.diary = d.diary.filter(x => x.id !== +b.dataset.id); });
        renderList(); if (window.Charts) Charts.renderAll();
      }
    }));
  }
  function escapeHtml(s){ const d=document.createElement('div'); d.textContent=String(s); return d.innerHTML; }
  return { init, renderList };
})();

window.Diary = Diary;
