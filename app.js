(() => {
  'use strict';

  const STORE = 'kalori.v2';
  const KEYS = ['kcal', 'protein', 'fat', 'carbs', 'fiber'];
  const ACT = [
    { v: 1.2, l: 'Jarang bergerak (kerja duduk)' },
    { v: 1.375, l: 'Ringan (olahraga 1–3x/minggu)' },
    { v: 1.55, l: 'Sedang (olahraga 3–5x/minggu)' },
    { v: 1.725, l: 'Berat (olahraga 6–7x/minggu)' },
  ];
  const GOALS = [
    { v: 0, l: 'Pertahankan berat' },
    { v: 250, l: 'Turun pelan (−250 kkal/hari)' },
    { v: 500, l: 'Turun sedang (−500 kkal/hari)' },
    { v: 750, l: 'Turun cepat (−750 kkal/hari)' },
  ];
  const PROVIDERS = {
    gemini: { label: 'Google Gemini', model: 'gemini-flash-latest' },
    anthropic: { label: 'Anthropic Claude', model: 'claude-haiku-5-5' },
  };
  const PROMPT =
    'Kamu ahli gizi. Identifikasi setiap makanan dan minuman pada foto, lalu perkirakan porsi yang terlihat secara wajar. ' +
    'Balas HANYA dengan JSON valid tanpa teks lain, format: ' +
    '{"items":[{"name":"nama makanan dalam Bahasa Indonesia","kcal":0,"protein":0,"fat":0,"carbs":0,"fiber":0}]} ' +
    'kcal dalam kkal; protein, fat (lemak), carbs (karbohidrat) dan fiber (serat) dalam gram; semua untuk total porsi yang terlihat. ' +
    'Jika tidak ada makanan, balas {"items":[]}.';

  const base = () => ({
    profile: null,
    days: {},
    weights: [],
    ai: { provider: 'gemini', model: PROVIDERS.gemini.model, key: '' },
  });

  function load() {
    try {
      return { ...base(), ...JSON.parse(localStorage.getItem(STORE)) };
    } catch (e) {
      return base();
    }
  }

  function save() {
    localStorage.setItem(STORE, JSON.stringify(db));
  }

  let db = load();
  let tab = db.profile ? 'today' : 'profile';
  let day;
  let sh = null; // state of the open add/edit sheet

  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = v => {
    const n = parseFloat(String(v).replace(',', '.'));
    return Number.isFinite(n) ? n : 0;
  };
  const r1 = n => Math.round(n * 10) / 10;
  const fmt = n => Math.round(n).toLocaleString('id-ID');
  const ymd = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  day = ymd(new Date());
  const parseYmd = s => {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, m - 1, d);
  };
  const shiftDay = (s, n) => {
    const d = parseYmd(s);
    d.setDate(d.getDate() + n);
    return ymd(d);
  };
  const dayLabel = s => parseYmd(s).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const shortDate = s => parseYmd(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  const nowTime = () => new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const sumItems = items => items.reduce((t, i) => {
    for (const k of KEYS) t[k] += i[k] || 0;
    return t;
  }, { kcal: 0, protein: 0, fat: 0, carbs: 0, fiber: 0 });

  function calc(p) {
    const bmr = 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === 'L' ? 5 : -161);
    const tdee = bmr * p.activity;
    const floor = p.sex === 'L' ? 1500 : 1200;
    const raw = Math.round(tdee - p.goal);
    const kcal = Math.max(floor, raw);
    const protein = Math.round(1.6 * p.weight);
    const fat = Math.round(kcal * 0.25 / 9);
    const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
    const fiber = Math.round(14 * kcal / 1000);
    return { bmr: Math.round(bmr), tdee: Math.round(tdee), kcal, protein, fat, carbs, fiber, floored: kcal !== raw ? floor : 0 };
  }

  function findMeal(id) {
    for (const s in db.days) {
      const meal = db.days[s].find(m => m.id === id);
      if (meal) return { day: s, meal };
    }
    return null;
  }

  function upsertWeight(date, kg) {
    db.weights = db.weights.filter(w => w.date !== date).concat({ date, kg }).sort((a, b) => a.date.localeCompare(b.date));
  }

  // ---------- AI analysis ----------

  function compress(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        const big = Math.max(img.width, img.height);
        const draw = (max, q) => {
          const k = Math.min(1, max / big);
          const c = document.createElement('canvas');
          c.width = Math.round(img.width * k);
          c.height = Math.round(img.height * k);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          return c.toDataURL('image/jpeg', q);
        };
        resolve({ b64: draw(1024, 0.85).split(',')[1], thumb: draw(200, 0.7) });
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Foto tidak bisa dibuka'));
      };
      img.src = url;
    });
  }

  async function analyze(b64, hint) {
    const ai = db.ai;
    if (!ai.key) throw new Error('API key belum diisi. Buka Profil > Pengaturan AI.');
    const text = PROMPT + (hint ? `\nKeterangan dari pengguna: ${hint}` : '');
    let raw = '';
    if (ai.provider === 'anthropic') {
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': ai.key,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: ai.model,
          max_tokens: 1024,
          messages: [{
            role: 'user',
            content: [
              { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b64 } },
              { type: 'text', text },
            ],
          }],
        }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error?.message || 'Gagal menghubungi Anthropic');
      raw = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
    } else {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(ai.model)}:generateContent?key=${encodeURIComponent(ai.key)}`;
      const r = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text }, { inline_data: { mime_type: 'image/jpeg', data: b64 } }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error?.message || 'Gagal menghubungi Gemini');
      raw = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
    }
    const s = raw.indexOf('{');
    const e = raw.lastIndexOf('}');
    if (s < 0 || e < 0) throw new Error('Balasan AI tidak bisa dibaca. Coba foto lain.');
    const data = JSON.parse(raw.slice(s, e + 1));
    return (data.items || []).map(i => ({
      name: String(i.name || 'Makanan'),
      kcal: num(i.kcal),
      protein: num(i.protein),
      fat: num(i.fat),
      carbs: num(i.carbs),
      fiber: num(i.fiber),
    }));
  }

  // ---------- Views ----------

  function macroRow(label, v, t) {
    const p = t ? Math.min(100, v / t * 100) : 0;
    return `<div class="mrow"><span>${label}</span><div class="bar" style="margin:0"><i style="width:${p}%"></i></div><span class="muted">${fmt(v)} / ${fmt(t)} g</span></div>`;
  }

  function mealCard(m) {
    const kcal = sumItems(m.items).kcal;
    const names = m.items.map(i => esc(i.name)).join(', ');
    return `<article class="meal">
      ${m.thumb ? `<img src="${m.thumb}" alt="">` : ''}
      <div class="meal-body">
        <b>${names}</b>
        <div class="muted">${m.time} · ${fmt(kcal)} kkal</div>
        <div class="actions">
          <button class="ghost" data-act="editMeal" data-id="${m.id}">Ubah</button>
          <button class="ghost danger" data-act="delMeal" data-id="${m.id}">Hapus</button>
        </div>
      </div>
    </article>`;
  }

  function viewToday() {
    if (!db.profile) {
      return `<section class="card"><p>Isi profil dulu untuk menghitung target kalori harianmu.</p>
        <button class="btn full" data-go="profile">Buka Profil</button></section>`;
    }
    const t = calc(db.profile);
    const s = sumItems((db.days[day] || []).flatMap(m => m.items));
    const meals = db.days[day] || [];
    const left = t.kcal - s.kcal;
    const pct = Math.min(100, s.kcal / t.kcal * 100);
    const isToday = day === ymd(new Date());
    return `
      <div class="datebar">
        <button class="ghost" data-day="-1">‹</button>
        <div><b>${dayLabel(day)}</b>${isToday ? '<div class="muted">Hari ini</div>' : ''}</div>
        <button class="ghost" data-day="1" ${isToday ? 'disabled' : ''}>›</button>
      </div>
      <section class="card">
        <div class="big"><b>${fmt(s.kcal)}</b><span>/ ${fmt(t.kcal)} kkal</span></div>
        <div class="bar"><i style="width:${pct}%"></i></div>
        <p class="muted">${left >= 0 ? `Sisa ${fmt(left)} kkal` : `Lebih ${fmt(-left)} kkal dari target`}</p>
        ${macroRow('Protein', s.protein, t.protein)}
        ${macroRow('Lemak', s.fat, t.fat)}
        ${macroRow('Karbo', s.carbs, t.carbs)}
        ${macroRow('Serat', s.fiber, t.fiber)}
      </section>
      <button class="btn full" data-act="add">+ Tambah makanan dari foto</button>
      <h3>Makanan hari ini</h3>
      ${meals.length ? meals.map(mealCard).join('') : '<p class="muted">Belum ada makanan tercatat.</p>'}`;
  }

  function chart(pts, tgt) {
    if (pts.length < 2) return '<p class="muted">Catat minimal 2 berat untuk melihat grafik.</p>';
    const W = 340, H = 160, P = 24;
    const vals = pts.map(x => x.kg).concat(tgt ? [tgt] : []);
    const min = Math.min(...vals) - 1, max = Math.max(...vals) + 1;
    const x = i => P + i * (W - 2 * P) / (pts.length - 1);
    const y = v => H - P - (v - min) / (max - min) * (H - 2 * P);
    const line = pts.map((q, i) => `${x(i).toFixed(1)},${y(q.kg).toFixed(1)}`).join(' ');
    const tline = tgt ? `<line class="tgt" x1="${P}" x2="${W - P}" y1="${y(tgt)}" y2="${y(tgt)}"/>` : '';
    const dots = pts.map((q, i) => `<circle cx="${x(i)}" cy="${y(q.kg)}" r="3"/>`).join('');
    return `<svg class="chart" viewBox="0 0 ${W} ${H}"><polyline points="${line}"/>${tline}${dots}</svg>`;
  }

  function viewWeight() {
    const w = db.weights;
    const p = db.profile;
    let progress = '';
    if (w.length && p && p.target) {
      const start = w[0].kg, cur = w[w.length - 1].kg, tgt = p.target;
      const pct = start === tgt ? 100 : Math.max(0, Math.min(100, (start - cur) / (start - tgt) * 100));
      const rest = cur === tgt ? 'Target tercapai!' : `Sisa ${Math.abs(cur - tgt).toFixed(1)} kg`;
      progress = `<section class="card"><h3>Progres ke target ${tgt} kg</h3>
        <div class="bar"><i style="width:${pct}%"></i></div>
        <p class="muted">Awal ${start} kg, sekarang ${cur} kg. ${rest}.</p></section>`;
    } else if (w.length && p) {
      progress = '<section class="card"><p class="muted">Isi target berat di Profil untuk melihat progres.</p></section>';
    }
    const list = w.slice().reverse().map(x => `<div class="wrow">
        <span>${shortDate(x.date)}</span><b>${x.kg} kg</b>
        <button class="ghost danger" data-act="delWeight" data-id="${x.date}">Hapus</button>
      </div>`).join('');
    return `
      <section class="card">
        <h3>Catat berat badan</h3>
        <form id="weightForm" class="wform">
          <label>Berat (kg)<input name="kg" inputmode="decimal" placeholder="contoh: 65.5"></label>
          <label>Tanggal<input name="date" type="date" value="${ymd(new Date())}"></label>
          <button class="btn full" type="submit">Catat</button>
        </form>
      </section>
      ${progress}
      ${w.length ? `<section class="card"><h3>Grafik berat</h3>${chart(w.slice(-60), p?.target)}</section>` : ''}
      ${w.length ? `<section class="card"><h3>Riwayat</h3>${list}</section>` : ''}`;
  }

  function resultCard(t, p) {
    const note = t.floored ? `<p class="muted">Dibatasi minimal ${t.floored} kkal per hari.</p>` : '';
    return `<section class="card"><h3>Hasil perhitungan</h3>
      <div class="stat"><span>BMR (Mifflin-St Jeor)</span><b>${fmt(t.bmr)} kkal</b></div>
      <div class="stat"><span>TDEE</span><b>${fmt(t.tdee)} kkal</b></div>
      <div class="stat"><span>Target harian</span><b>${fmt(t.kcal)} kkal</b></div>
      ${note}
      <p class="muted">Protein ${t.protein} g · Lemak ${t.fat} g · Karbo ${t.carbs} g · Serat ${t.fiber} g</p></section>`;
  }

  function viewProfile() {
    const p = db.profile || { sex: 'L', age: '', height: '', weight: '', activity: 1.375, goal: 500, target: '' };
    const opts = (list, cur) => list.map(o => `<option value="${o.v}" ${String(o.v) === String(cur) ? 'selected' : ''}>${o.l}</option>`).join('');
    const sexes = [{ v: 'L', l: 'Pria' }, { v: 'P', l: 'Wanita' }];
    const provs = Object.keys(PROVIDERS).map(k => ({ v: k, l: PROVIDERS[k].label }));
    return `
      <section class="card">
        <h3>Profil & target</h3>
        <form id="profForm">
          <label>Jenis kelamin<select name="sex">${opts(sexes, p.sex)}</select></label>
          <div class="grid2">
            <label>Umur (tahun)<input name="age" inputmode="numeric" value="${p.age}"></label>
            <label>Tinggi (cm)<input name="height" inputmode="decimal" value="${p.height}"></label>
          </div>
          <div class="grid2">
            <label>Berat sekarang (kg)<input name="weight" inputmode="decimal" value="${p.weight}"></label>
            <label>Target berat (kg)<input name="target" inputmode="decimal" placeholder="opsional" value="${p.target ?? ''}"></label>
          </div>
          <label>Aktivitas<select name="activity">${opts(ACT, p.activity)}</select></label>
          <label>Tujuan<select name="goal">${opts(GOALS, p.goal)}</select></label>
          <button class="btn full" type="submit">Simpan profil</button>
        </form>
      </section>
      ${db.profile ? resultCard(calc(db.profile), db.profile) : ''}
      <section class="card">
        <h3>Pengaturan AI (analisis foto)</h3>
        <p class="muted">Foto dianalisis langsung dari perangkat ini memakai API key milikmu. Key hanya tersimpan di perangkat ini.</p>
        <form id="aiForm">
          <label>Penyedia<select name="provider">${opts(provs, db.ai.provider)}</select></label>
          <label>Model<input name="model" value="${esc(db.ai.model)}"></label>
          <label>API key<input name="key" type="password" autocomplete="off" placeholder="Tempel API key" value="${esc(db.ai.key)}"></label>
          <button class="btn full" type="submit">Simpan pengaturan AI</button>
        </form>
      </section>
      <section class="card">
        <button class="ghost danger full" data-act="reset">Hapus semua data</button>
      </section>`;
  }

  function render() {
    document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    $('#subtitle').textContent = db.profile ? `Target ${fmt(calc(db.profile).kcal)} kkal per hari` : 'Atur profil untuk mulai';
    const view = { today: viewToday, weight: viewWeight, profile: viewProfile }[tab]();
    $('#view').innerHTML = view;
  }

  // ---------- Sheet (add / edit a meal) ----------

  function openSheet(title) {
    $('#sheetTitle').textContent = title;
    $('#sheet').classList.remove('hidden');
  }

  function closeSheet() {
    $('#sheet').classList.add('hidden');
    sh = null;
  }

  function openAdd() {
    sh = { mode: 'new', id: uid(), day, time: nowTime(), thumb: '', b64: '', hint: '', items: [] };
    openSheet('Tambah makanan');
    renderSheet();
  }

  function openEdit(id) {
    const f = findMeal(id);
    if (!f) return;
    sh = {
      mode: 'edit', id, day: f.day, time: f.meal.time, thumb: f.meal.thumb || '', b64: '', hint: '',
      items: f.meal.items.map(i => ({ ...i })),
    };
    openSheet('Ubah makanan');
    renderSheet();
  }

  function totalsText() {
    const t = sumItems(sh.items);
    return `Total: ${fmt(t.kcal)} kkal · P ${r1(t.protein)} g · L ${r1(t.fat)} g · K ${r1(t.carbs)} g · S ${r1(t.fiber)} g`;
  }

  function renderSheet() {
    if (!sh) return;
    const items = sh.items.map((it, i) => `
      <div class="item">
        <div class="row">
          <input data-i="${i}" data-f="name" placeholder="Nama makanan" value="${esc(it.name)}">
          <button class="ghost danger" data-act="rmItem" data-i="${i}">✕</button>
        </div>
        <div class="grid5" style="margin-top:8px">
          <label>Kkal<input data-i="${i}" data-f="kcal" inputmode="decimal" value="${r1(it.kcal)}"></label>
          <label>Protein<input data-i="${i}" data-f="protein" inputmode="decimal" value="${r1(it.protein)}"></label>
          <label>Lemak<input data-i="${i}" data-f="fat" inputmode="decimal" value="${r1(it.fat)}"></label>
          <label>Karbo<input data-i="${i}" data-f="carbs" inputmode="decimal" value="${r1(it.carbs)}"></label>
          <label>Serat<input data-i="${i}" data-f="fiber" inputmode="decimal" value="${r1(it.fiber)}"></label>
        </div>
      </div>`).join('');
    $('#sheetBody').innerHTML = `
      ${sh.thumb ? `<img class="preview" src="${sh.thumb}" alt="">` : ''}
      <label>Foto makanan<input id="photoIn" type="file" accept="image/*"></label>
      <label>Keterangan (opsional)<textarea id="hint" rows="2" placeholder="Contoh: nasi 1 piring, ayam goreng 1 potong, es teh manis">${esc(sh.hint)}</textarea></label>
      <button class="btn full" data-act="analyze" ${sh.b64 ? '' : 'disabled'}>Analisis foto dengan AI</button>
      <h3>Rincian makanan</h3>
      ${items || '<p class="muted">Belum ada item. Analisis foto atau tambah manual.</p>'}
      <button class="ghost full" data-act="addItem">+ Tambah item manual</button>
      <div class="totals" id="totals">${totalsText()}</div>
      <p class="muted">Hasil AI adalah perkiraan. Periksa dan ubah angkanya jika perlu.</p>
      <button class="btn full" data-act="saveMeal">Simpan</button>`;
  }

  async function doAnalyze(btn) {
    if (!sh.b64) return toast('Pilih foto dulu');
    btn.disabled = true;
    btn.textContent = 'Menganalisis…';
    try {
      const items = await analyze(sh.b64, sh.hint.trim());
      if (!items.length) toast('Makanan tidak terdeteksi. Coba foto lain atau tambah manual.');
      sh.items = items;
      renderSheet();
    } catch (err) {
      toast(err.message);
      btn.disabled = false;
      btn.textContent = 'Analisis foto dengan AI';
    }
  }

  function saveMeal() {
    const items = sh.items
      .filter(i => i.name.trim() || i.kcal > 0)
      .map(i => ({ name: i.name.trim() || 'Makanan', kcal: Math.round(i.kcal), protein: r1(i.protein), fat: r1(i.fat), carbs: r1(i.carbs), fiber: r1(i.fiber) }));
    if (!items.length) return toast('Tambah minimal satu item');
    const meal = { id: sh.id, time: sh.time, thumb: sh.thumb, items };
    if (sh.mode === 'edit') {
      db.days[sh.day] = db.days[sh.day].map(m => (m.id === sh.id ? meal : m));
    } else {
      (db.days[sh.day] ||= []).push(meal);
    }
    save();
    closeSheet();
    render();
    toast('Tersimpan');
  }

  function delMeal(id) {
    const f = findMeal(id);
    if (!f || !confirm('Hapus catatan makanan ini?')) return;
    db.days[f.day] = db.days[f.day].filter(m => m.id !== id);
    if (!db.days[f.day].length) delete db.days[f.day];
    save();
    render();
  }

  // ---------- Toast ----------

  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.add('hidden'), 2400);
  }

  // ---------- Actions ----------

  function saveProfile(f) {
    const d = new FormData(f);
    const prof = {
      sex: d.get('sex'),
      age: num(d.get('age')),
      height: num(d.get('height')),
      weight: num(d.get('weight')),
      activity: num(d.get('activity')),
      goal: num(d.get('goal')),
      target: num(d.get('target')) || null,
    };
    if (!prof.age || !prof.height || !prof.weight) return toast('Umur, tinggi dan berat wajib diisi');
    db.profile = prof;
    upsertWeight(ymd(new Date()), prof.weight);
    save();
    render();
    toast('Profil disimpan');
  }

  function logWeight(f) {
    const d = new FormData(f);
    const kg = num(d.get('kg'));
    const date = d.get('date') || ymd(new Date());
    if (!kg) return toast('Isi berat badan');
    upsertWeight(date, kg);
    if (db.profile && date === ymd(new Date())) db.profile.weight = kg;
    save();
    render();
    toast('Berat dicatat');
  }

  function saveAi(f) {
    const d = new FormData(f);
    const provider = d.get('provider');
    db.ai = {
      provider,
      model: String(d.get('model')).trim() || PROVIDERS[provider].model,
      key: String(d.get('key')).trim(),
    };
    save();
    toast('Pengaturan AI disimpan');
  }

  function resetAll() {
    if (!confirm('Hapus semua data (profil, catatan makanan, berat, dan API key)?')) return;
    localStorage.removeItem(STORE);
    db = base();
    tab = 'profile';
    day = ymd(new Date());
    render();
  }

  // ---------- Events ----------

  document.addEventListener('click', e => {
    if (e.target.id === 'sheet') return closeSheet();
    const el = e.target.closest('[data-tab],[data-go],[data-day],[data-act]');
    if (!el) return;
    const d = el.dataset;
    if (d.tab || d.go) {
      tab = d.tab || d.go;
      window.scrollTo(0, 0);
      return render();
    }
    if (d.day) {
      const n = shiftDay(day, Number(d.day));
      if (n <= ymd(new Date())) day = n;
      return render();
    }
    switch (d.act) {
      case 'add': return openAdd();
      case 'editMeal': return openEdit(d.id);
      case 'delMeal': return delMeal(d.id);
      case 'closeSheet': return closeSheet();
      case 'analyze': return doAnalyze(el);
      case 'addItem':
        sh.items.push({ name: '', kcal: 0, protein: 0, fat: 0, carbs: 0, fiber: 0 });
        return renderSheet();
      case 'rmItem':
        sh.items.splice(Number(d.i), 1);
        return renderSheet();
      case 'saveMeal': return saveMeal();
      case 'delWeight':
        db.weights = db.weights.filter(w => w.date !== d.id);
        save();
        return render();
      case 'reset': return resetAll();
    }
  });

  document.addEventListener('submit', e => {
    e.preventDefault();
    if (e.target.id === 'profForm') saveProfile(e.target);
    else if (e.target.id === 'weightForm') logWeight(e.target);
    else if (e.target.id === 'aiForm') saveAi(e.target);
  });

  document.addEventListener('change', e => {
    if (e.target.name === 'provider') e.target.form.model.value = PROVIDERS[e.target.value].model;
  });

  const body = $('#sheetBody');
  body.addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'hint') {
      sh.hint = t.value;
    } else if (t.dataset.f) {
      const it = sh.items[Number(t.dataset.i)];
      it[t.dataset.f] = t.dataset.f === 'name' ? t.value : num(t.value);
      $('#totals').textContent = totalsText();
    }
  });
  body.addEventListener('change', async e => {
    const f = e.target.files && e.target.files[0];
    if (e.target.id !== 'photoIn' || !f) return;
    try {
      const c = await compress(f);
      sh.b64 = c.b64;
      sh.thumb = c.thumb;
      renderSheet();
    } catch (err) {
      toast(err.message);
    }
  });

  render();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
