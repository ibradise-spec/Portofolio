(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const TITLES = { profil: 'Profil', chimera: 'Project Chimera', chaos: 'Chaos in Supermarket', visions: 'Two Visions' };
  const fromHash = () => (location.hash.slice(1) in TITLES ? location.hash.slice(1) : 'profil');

  const nav = $('.nav');
  const ind = $('.ind', nav);
  const curtain = $('.curtain');
  let current = null;
  let target = null;
  let busy = false;

  /* ---------- muncul saat di-scroll ---------- */
  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver(entries => entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      }), { rootMargin: '0px 0px -6% 0px' })
    : null;

  function arm(page) {
    if (!io || reduce) return;
    $$('[data-reveal]', page).forEach(el => {
      io.unobserve(el);
      el.classList.remove('armed', 'in');
      if (el.getBoundingClientRect().top > innerHeight * .92) { el.classList.add('armed'); io.observe(el); }
    });
  }

  /* ---------- halaman ---------- */
  function moveIndicator() {
    const b = $(`[data-go="${current}"]`, nav);
    if (!b) return;
    ind.style.width = b.offsetWidth + 'px';
    ind.style.transform = `translateX(${b.offsetLeft}px)`;
  }

  function show(name) {
    current = name;
    $$('.page').forEach(p => { p.hidden = p.id !== 'page-' + name; p.classList.remove('enter'); });
    $$('button', nav).forEach(b => {
      if (b.dataset.go === name) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    moveIndicator();
    scrollTo({ top: 0, behavior: 'instant' });
    const page = $('#page-' + name);
    arm(page);
    void page.offsetWidth;
    page.classList.add('enter');
    onScroll();
    if (name === 'visions') introLens();
  }

  function go(name) {
    target = name;
    if (busy || name === current) return;
    if (reduce) { show(name); return; }
    busy = true;
    $('b', curtain).textContent = TITLES[name];
    curtain.classList.add('run');
    setTimeout(() => show(target), 460);
    setTimeout(() => {
      curtain.classList.remove('run');
      busy = false;
      if (target !== current) go(target);
    }, 980);
  }

  function navigate(name) {
    if (name === current && !busy) { scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); return; }
    go(name);
    try { if (fromHash() !== name) location.hash = name; } catch (e) { /* hash tidak tersedia */ }
  }

  addEventListener('hashchange', () => go(fromHash()));

  document.addEventListener('click', e => {
    const goEl = e.target.closest('[data-go]');
    if (goEl) navigate(goEl.dataset.go);
    const sc = e.target.closest('[data-scroll]');
    if (sc) $('#' + sc.dataset.scroll).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  });

  /* ---------- timeline ---------- */
  $$('.months').forEach(m => {
    'JFMAMJJASOND'.split('').forEach((letter, i) => {
      const s = document.createElement('span');
      s.textContent = letter;
      if (i + 1 >= +m.dataset.from && i + 1 <= +m.dataset.to) s.className = 'on';
      m.appendChild(s);
    });
  });

  const timeline = $('.timeline');
  function onScroll() {
    if (current !== 'profil') return;
    const r = timeline.getBoundingClientRect();
    const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    const p = reduce || atEnd ? 1 : Math.min(1, Math.max(0, (innerHeight * .65 - r.top) / r.height));
    timeline.style.setProperty('--p', p);
    $$(':scope > ol > li', timeline).forEach(li => li.classList.toggle('lit', p > 0 && li.offsetTop <= p * r.height));
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { moveIndicator(); onScroll(); });

  /* ---------- foto miring mengikuti kursor ---------- */
  const tilt = $('[data-tilt]');
  if (tilt && !reduce) {
    tilt.addEventListener('pointermove', e => {
      const r = tilt.getBoundingClientRect();
      tilt.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 10 + 'deg');
      tilt.style.setProperty('--rx', -((e.clientY - r.top) / r.height - .5) * 10 + 'deg');
    });
    tilt.addEventListener('pointerleave', () => { tilt.style.setProperty('--rx', '0deg'); tilt.style.setProperty('--ry', '0deg'); });
  }

  /* ---------- Project Chimera: ganti serum ---------- */
  const lab = $('.lab');
  $$('[data-serum-btn]', lab).forEach(btn => btn.addEventListener('click', () => {
    const s = btn.dataset.serumBtn;
    lab.dataset.serumNow = s;
    $$('[data-serum-btn]', lab).forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    $$('[data-serum]', lab).forEach(el => { el.hidden = el.dataset.serum !== s; });
  }));

  /* ---------- Chaos: fresh / expired ---------- */
  const sorter = $('.sorter');
  $$('[data-sort]', sorter).forEach(btn => btn.addEventListener('click', () => {
    const s = btn.dataset.sort;
    sorter.dataset.state = s;
    $$('[data-sort]', sorter).forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    $$('[data-note]', sorter).forEach(n => { n.hidden = n.dataset.note !== s; });
  }));

  /* ---------- Two Visions: lensa kamera ---------- */
  const lens = $('.lens');
  const fullBtn = $('#lens-full');
  let pos = { x: 64, y: 54 };
  let raf = 0;

  function setLens(x, y) {
    pos = { x: Math.min(82, Math.max(18, x)), y: Math.min(74, Math.max(26, y)) };
    lens.style.setProperty('--x', pos.x + '%');
    lens.style.setProperty('--y', pos.y + '%');
  }
  function stopIntro() { cancelAnimationFrame(raf); }
  function setFull(on) {
    lens.classList.add('glide');
    lens.classList.toggle('full', on);
    fullBtn.setAttribute('aria-pressed', String(on));
    fullBtn.textContent = on ? 'Kembali ke mata sutradara' : 'Lihat penuh lewat kamera';
  }
  function introLens() {
    stopIntro();
    setFull(false);
    lens.classList.remove('glide');
    if (reduce) return;
    const start = performance.now() + 500;
    const step = now => {
      const t = Math.min(1, Math.max(0, (now - start) / 1800));
      const k = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      setLens(22 + 42 * k, 54);
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  function follow(e) {
    stopIntro();
    if (lens.classList.contains('full')) return;
    lens.classList.remove('glide');
    const r = lens.getBoundingClientRect();
    setLens((e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100);
  }
  lens.addEventListener('pointermove', follow);
  lens.addEventListener('pointerdown', follow);
  lens.addEventListener('keydown', e => {
    const d = { ArrowLeft: [-6, 0], ArrowRight: [6, 0], ArrowUp: [0, -6], ArrowDown: [0, 6] }[e.key];
    if (!d) return;
    e.preventDefault();
    stopIntro();
    setLens(pos.x + d[0], pos.y + d[1]);
  });
  fullBtn.addEventListener('click', () => { stopIntro(); setFull(!lens.classList.contains('full')); });

  /* ---------- perbesar gambar ---------- */
  const zoom = $('.zoom');
  const zoomImg = $('img', zoom);
  document.addEventListener('click', e => {
    const z = e.target.closest('[data-zoom]');
    if (!z) return;
    zoomImg.src = z.dataset.zoom;
    zoomImg.alt = z.dataset.alt || '';
    zoom.showModal();
  });
  zoom.addEventListener('click', e => { if (e.target !== zoomImg) zoom.close(); });

  /* ---------- unduh GDD ----------
     Di hosting biasa, atribut download sudah cukup. Di dalam Claude Artifact,
     unduhan harus lewat kemampuan "downloads". */
  if (window.claude && window.claude.use) {
    const gdd = $('#gdd');
    const note = $('#gdd-note');
    const downloads = window.claude.use('downloads');
    gdd.addEventListener('click', async e => {
      e.preventDefault();
      const api = await downloads;
      if (!api) { note.textContent = 'Unduhan tidak tersedia di tampilan ini.'; return; }
      try {
        const res = await fetch(gdd.getAttribute('href'));
        if (!res.ok) throw new Error('fetch');
        await api.save({ filename: 'Project_Chimera_GDD.pdf', data: await res.blob() });
        note.textContent = 'GDD tersimpan.';
      } catch (err) {
        if (err && err.code === 'declined') return;
        note.textContent = 'GDD belum bisa diunduh. Coba lagi sebentar.';
      }
    });
  }

  show(fromHash());
  if (document.fonts) document.fonts.ready.then(moveIndicator);
})();
