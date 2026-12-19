/* Локальное хранилище: все данные только на устройстве */
const Store = (() => {
  const KEY = 'eab_data_v1';
  const defaults = {
    pssHistory: [],      // {date, score, answers}
    pssDraft: null,      // незавершённый тест
    anxietyDraft: null,
    anxietyHistory: [],
    diary: [],           // записи дневника
    favorites: { articles: [], exercises: [] },
    plan7: {},           // {dayIndex: true}
    theme: 'auto',
    moodToday: null
  };
  const object = value => value && typeof value === 'object' && !Array.isArray(value);
  const finite = value => typeof value === 'number' && Number.isFinite(value);
  const text = value => typeof value === 'string' ? value : '';
  const list = value => Array.isArray(value) ? value : [];
  const answers = (value, length) => Array.isArray(value) && value.length === length && value.every(x => x === null || (Number.isInteger(x) && x >= 0 && x <= 4)) ? value : null;
  const knownEmotions = new Set(['тревога','страх','грусть','злость','раздражение','вина','стыд','одиночество','спокойствие','радость','усталость']);
  function normalize(value) {
    const src = object(value) ? value : {};
    const favorites = object(src.favorites) ? src.favorites : {};
    const plan = object(src.plan7) ? src.plan7 : {};
    return {
      pssHistory: list(src.pssHistory).filter(object).map(e => ({ date:text(e.date), score:finite(e.score) ? e.score : 0, answers:answers(e.answers, 10) || [] })),
      pssDraft: object(src.pssDraft) && answers(src.pssDraft.answers, 10) ? { answers:src.pssDraft.answers, current:Number.isInteger(src.pssDraft.current) && src.pssDraft.current >= 0 && src.pssDraft.current < 10 ? src.pssDraft.current : 0 } : null,
      anxietyDraft: null,
      anxietyHistory: list(src.anxietyHistory).filter(object).map(e => ({ date:text(e.date), score:finite(e.score) ? e.score : 0, answers:answers(e.answers, 8) || [] })),
      diary: list(src.diary).filter(object).map((e, index) => ({
        id:finite(e.id) ? e.id : -index - 1, date:text(e.date),
        mood:finite(e.mood) && e.mood >= 1 && e.mood <= 5 ? e.mood : null,
        emotions:list(e.emotions).filter(x => knownEmotions.has(x)),
        anxiety:finite(e.anxiety) && e.anxiety >= 0 && e.anxiety <= 10 ? e.anxiety : null,
        sleep:finite(e.sleep) && e.sleep >= 0 && e.sleep <= 24 ? e.sleep : null,
        event:text(e.event), thoughts:text(e.thoughts), body:text(e.body),
        action:text(e.action), helped:text(e.helped), need:text(e.need)
      })),
      favorites: { articles:list(favorites.articles).filter(x => typeof x === 'string'), exercises:list(favorites.exercises).filter(x => typeof x === 'string') },
      plan7:Object.fromEntries(Object.entries(plan).filter(([key, done]) => /^[0-6]$/.test(key) && done === true)),
      theme:['auto','light','dark'].includes(src.theme) ? src.theme : 'auto',
      moodToday:object(src.moodToday) && finite(src.moodToday.v) ? { v:src.moodToday.v, date:text(src.moodToday.date) } : null
    };
  }
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return normalize(defaults);
      const data = JSON.parse(raw);
      return normalize(data);
    } catch (e) {
      console.error('Store load error', e);
      return normalize(defaults);
    }
  }
  function save(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); return true; }
    catch (e) { console.error('Store save error', e); return false; }
  }
  function update(fn) { const d = load(); fn(d); const saved = save(d); if (!saved && window.showToast) window.showToast('Не удалось сохранить данные на этом устройстве'); return saved; }
  function wipe() { try { localStorage.removeItem(KEY); return true; } catch (e) { console.error('Store wipe error', e); return false; } }
  function exportJSON() { return JSON.stringify(load(), null, 2); }
  return { load, save, update, wipe, exportJSON };
})();
