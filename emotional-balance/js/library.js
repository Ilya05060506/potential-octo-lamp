/* Библиотека знаний: список, поиск, фильтры, избранное */
const Library = (() => {
  const $ = id => document.getElementById(id);
  let activeCat = 'Все';
  let query = '';

  function init() {
    renderFilters();
    renderList();
    $('librarySearch').addEventListener('input', e => { query = e.target.value.trim().toLowerCase(); renderList(); });
  }
  function renderFilters() {
    const box = $('libraryFilters');
    const cats = ['Все', ...ARTICLE_CATEGORIES];
    box.innerHTML = cats.map(c => `<button class="chip ${c===activeCat?'selected':''}" data-cat="${c}">${c}</button>`).join('');
    box.querySelectorAll('[data-cat]').forEach(b => b.addEventListener('click', () => { activeCat = b.dataset.cat; renderFilters(); renderList(); }));
  }
  function filtered() {
    return ARTICLES.filter(a => {
      if (activeCat !== 'Все' && a.cat !== activeCat) return false;
      if (!query) return true;
      const hay = (a.title + ' ' + a.tags.join(' ') + ' ' + a.body.replace(/<[^>]+>/g,' ')).toLowerCase();
      return hay.includes(query);
    });
  }
  function renderList() {
    const list = $('articleList');
    const items = filtered();
    if (!items.length) { list.innerHTML = '<div class="card"><p class="muted">Ничего не найдено. Попробуйте другой запрос.</p></div>'; return; }
    list.innerHTML = items.map(a => `
      <button class="card list-item" data-article="${a.id}">
        <div class="li-emoji">📄</div>
        <div><div class="li-title">${a.title}</div><div class="li-sub">${a.cat}</div></div>
        <div class="li-arrow">›</div>
      </button>`).join('');
    list.querySelectorAll('[data-article]').forEach(b => b.addEventListener('click', () => open(b.dataset.article)));
  }
  function isFav(id){ return Store.load().favorites.articles.includes(id); }
  function toggleFav(id){
    Store.update(d => { const i=d.favorites.articles.indexOf(id); if(i>=0)d.favorites.articles.splice(i,1); else d.favorites.articles.push(id); });
    if (window.App) App.refreshFavorites();
  }
  function open(id) {
    const a = ARTICLES.find(x => x.id === id); if (!a) return;
    const el = $('articleDetail');
    el.innerHTML = `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
          <h2 style="margin:0">${a.title}</h2>
          <button class="fav-toggle ${isFav(id)?'on':''}" id="artFavBtn">★</button>
        </div>
        <div class="article-meta"><span class="tag">${a.cat}</span>${a.tags.map(t=>`<span class="tag">${t}</span>`).join('')}</div>
        <div class="article-body">${a.body}</div>
        <p class="muted small">Материал носит образовательный характер и не заменяет консультацию специалиста. Источники: ВОЗ, МКБ-11, научные публикации.</p>
        <button class="btn btn-ghost btn-block" data-nav="library">← К библиотеке</button>
      </div>`;
    el.querySelector('#artFavBtn').addEventListener('click', () => { toggleFav(id); open(id); });
    el.querySelectorAll('[data-nav]').forEach(b => b.addEventListener('click', () => App.go(b.dataset.nav)));
    App.go('article');
  }
  return { init, open };
})();
