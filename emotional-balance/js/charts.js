/* Простые графики на canvas без внешних библиотек */
const Charts = (() => {
  function setup(canvas) {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || canvas.parentElement.clientWidth - 32;
    const h = 160;
    canvas.width = w * dpr; canvas.height = h * dpr;
    const ctx = canvas.getContext('2d'); ctx.scale(dpr, dpr);
    return { ctx, w, h };
  }
  function colors() {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    return { line: dark ? '#7fb294' : '#5b8a72', grid: dark ? '#2c3830' : '#e0e8e3', text: dark ? '#9db3a6' : '#5f7267', bar: dark ? '#d9a06b' : '#c98a5b' };
  }
  function lineChart(id, points, maxY) {
    const c = document.getElementById(id); if (!c) return;
    const { ctx, w, h } = setup(c); const col = colors();
    ctx.clearRect(0,0,w,h);
    ctx.strokeStyle = col.grid; ctx.lineWidth = 1;
    for (let i=0;i<=4;i++){ const y = 10 + (h-30)*i/4; ctx.beginPath(); ctx.moveTo(28,y); ctx.lineTo(w-6,y); ctx.stroke(); }
    ctx.fillStyle = col.text; ctx.font = '10px sans-serif';
    ctx.fillText(String(maxY), 2, 14); ctx.fillText('0', 2, h-18);
    if (points.length < 2) { ctx.fillText('Недостаточно данных (нужно ≥ 2 записи)', 40, h/2); return; }
    const step = (w-40)/(points.length-1);
    ctx.strokeStyle = col.line; ctx.lineWidth = 2.5; ctx.beginPath();
    points.forEach((p,i) => { const x = 30 + i*step; const y = 10 + (h-30)*(1 - p/maxY); i?ctx.lineTo(x,y):ctx.moveTo(x,y); });
    ctx.stroke();
    ctx.fillStyle = col.line;
    points.forEach((p,i) => { const x = 30 + i*step; const y = 10 + (h-30)*(1 - p/maxY); ctx.beginPath(); ctx.arc(x,y,3,0,7); ctx.fill(); });
  }
  function barChart(id, values, labels) {
    const c = document.getElementById(id); if (!c) return;
    const { ctx, w, h } = setup(c); const col = colors();
    ctx.clearRect(0,0,w,h);
    const max = Math.max(1, ...values);
    const bw = (w-40)/values.length * 0.6;
    values.forEach((v,i) => {
      const x = 30 + i*((w-40)/values.length) + ((w-40)/values.length - bw)/2;
      const bh = (h-30)*(v/max);
      ctx.fillStyle = col.bar;
      ctx.fillRect(x, h-20-bh, bw, bh);
      ctx.fillStyle = col.text; ctx.font='9px sans-serif';
      ctx.fillText(labels[i], x, h-6);
    });
  }
  function renderAll() {
    const screen = document.getElementById('screen-tracking');
    if (screen && !screen.classList.contains('active')) return;
    const diary = Store.load().diary.slice().reverse();
    lineChart('chartAnxiety', diary.filter(e => e.anxiety != null).map(e => e.anxiety), 10);
    lineChart('chartMood', diary.filter(e => e.mood != null).map(e => e.mood), 5);
    // сон + тревога
    const sleepEntries = diary.filter(e => e.sleep != null);
    const c = document.getElementById('chartSleep');
    if (c) {
      const { ctx, w, h } = setup(c); const col = colors();
      ctx.clearRect(0,0,w,h);
      if (sleepEntries.length < 2) { ctx.fillStyle = col.text; ctx.font='11px sans-serif'; ctx.fillText('Недостаточно данных о сне (нужно ≥ 2 записи)', 20, h/2); }
      else {
        const maxSleep = Math.max(...sleepEntries.map(e=>e.sleep), 8);
        const step = (w-40)/sleepEntries.length;
        sleepEntries.forEach((e,i) => {
          const bh = (h-30)*(e.sleep/maxSleep);
          ctx.fillStyle = col.bar; ctx.fillRect(30+i*step+2, h-20-bh, step-6, bh);
        });
        ctx.strokeStyle = col.line; ctx.lineWidth=2; ctx.beginPath();
        sleepEntries.forEach((e,i) => { const x=30+i*step+step/2; const y=10+(h-30)*(1-(e.anxiety??0)/10); i?ctx.lineTo(x,y):ctx.moveTo(x,y); });
        ctx.stroke();
      }
    }
    // частота записей за 14 дней
    const days = []; const counts = [];
    for (let i=13;i>=0;i--) {
      const d = new Date(); d.setDate(d.getDate()-i);
      const key = d.toDateString();
      days.push(`${d.getDate()}.${d.getMonth()+1}`);
      counts.push(Store.load().diary.filter(e => new Date(e.date).toDateString()===key).length);
    }
    barChart('chartFreq', counts, days);
    // сводка
    const s = document.getElementById('trackingSummary');
    if (s) {
      const d = Store.load().diary;
      if (!d.length) s.textContent = 'Записей пока нет.';
      else {
        const withA = d.filter(e => e.anxiety != null);
        const withM = d.filter(e => e.mood != null);
        const avgA = withA.length ? (withA.reduce((a,e)=>a+e.anxiety,0)/withA.length).toFixed(1) : '—';
        const avgM = withM.length ? (withM.reduce((a,e)=>a+e.mood,0)/withM.length).toFixed(1) : '—';
        s.innerHTML = `Всего записей: <b>${d.length}</b> · Средняя тревога: <b>${avgA}${withA.length?'/10':''}</b> · Среднее настроение: <b>${avgM}${withM.length?'/5':''}</b><br><span class="small">Это описательная статистика ваших записей, а не медицинский вывод. В средние входят только записи, где указаны соответствующие значения.</span>`;
      }
    }
  }
  return { renderAll };
})();

window.Charts = Charts;
