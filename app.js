(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (x, a = 0, b = 1) => Math.min(Math.max(x, a), b);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = matchMedia('(max-width: 720px)').matches;
  const hasGsap = typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';
  if (!hasGsap) document.documentElement.classList.add('no-anim');

  /* ================= HERO: frame sequence ================= */
  const N = 96, dir = mobile ? 'm' : 'd';
  const cv = $('#seq'), ctx = cv.getContext('2d');
  const frames = new Array(N); let loaded = 0, cur = -1, want = 0;
  const src = i => `assets/hero/${dir}/f${String(i + 1).padStart(3, '0')}.webp`;
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2); cv.width = cv.clientWidth * d; cv.height = cv.clientHeight * d; cur = -1; render(want); };
  const nearest = i => { for (let k = 0; k < N; k++) { if (frames[i - k]?.complete) return i - k; if (frames[i + k]?.complete) return i + k; } return -1; };
  function render(i) {
    want = i; const j = frames[i]?.complete && frames[i].naturalWidth ? i : nearest(i);
    if (j < 0 || j === cur) return; cur = j;
    const im = frames[j], W = cv.width, H = cv.height, s = Math.max(W / im.naturalWidth, H / im.naturalHeight);
    const w = im.naturalWidth * s, h = im.naturalHeight * s;
    ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
  }
  const loadBar = $('#loadBar');
  const load = i => new Promise(res => { const im = new Image(); im.decoding = 'async'; im.onload = im.onerror = () => { loaded++; loadBar.style.width = `${loaded / N * 100}%`; if (i === want || cur < 0) { cur = -1; render(want); } res(); }; im.src = src(i); frames[i] = im; });
  (async () => {
    await load(0); size();
    // load every 8th frame first so scrubbing works early, then fill the gaps
    const order = []; for (let step of [8, 4, 2, 1]) for (let i = 0; i < N; i += step) if (!order.includes(i) && i) order.push(i);
    for (let k = 0; k < order.length; k += 6) await Promise.all(order.slice(k, k + 6).map(load));
    loadBar.parentNode.style.opacity = 0;
  })();
  addEventListener('resize', () => { clearTimeout(size.t); size.t = setTimeout(size, 100); });

  /* ================= phone demo (works without GSAP) ================= */
  const Q = [
    { s: 'METEOROLOGY', q: 'Radiation fog is most likely to form with:', o: ['Strong wind, overcast sky', 'Clear sky, light wind, moist air', 'Heavy rain showers', 'A passing cold front'], a: 1,
      e: 'Clear skies let the ground cool quickly at night, so the moist air above it cools to its dew point. A light wind spreads the cooling into a fog layer.' },
    { s: 'METEOROLOGY', q: 'In the ICAO Standard Atmosphere, the mean sea-level temperature is:', o: ['0°C', '12°C', '15°C', '20°C'], a: 2,
      e: 'ISA at mean sea level is 15°C and 1013.25 hPa, with temperature falling about 1.98°C per 1,000 ft.' },
    { s: 'AIR NAVIGATION', q: 'One nautical mile is approximately equal to:', o: ['1.000 km', '1.609 km', '1.852 km', '2.000 km'], a: 2,
      e: 'One nautical mile is 1,852 m, roughly one minute of latitude.' },
    { s: 'TECHNICAL GENERAL', q: 'Which instrument is part of the pitot-static system?', o: ['Magnetic compass', 'Airspeed indicator', 'Attitude indicator', 'Turn coordinator'], a: 1,
      e: 'The airspeed indicator, altimeter and VSI use pitot-static pressure. The attitude indicator and turn coordinator are gyroscopic.' },
  ];
  let qi = 0, answered = false, touched = false, notes = 2;
  const opts = $('#opts'), qText = $('#qText'), explain = $('#explain'), nextB = $('#nextQ'), toast = $('#toast'), badge = $('#noteCount'), notesList = $('#notesList');
  const addNote = (s, q, a, top = true) => { const n = document.createElement('div'); n.className = 'note'; n.innerHTML = `<small>${s}</small><p>${q}<br><b>✓ ${a}</b></p>`; top ? notesList.prepend(n) : notesList.append(n); };
  addNote('AIR REGULATIONS', 'Minimum flight visibility for VFR flight in a control zone:', '5 km', false);
  addNote('AIR NAVIGATION', 'Magnetic variation is the angle between:', 'True north and magnetic north', false);
  const renderQ = () => {
    const d = Q[qi]; answered = false;
    $('#qChip').textContent = d.s; qText.textContent = d.q; $('#qNo').textContent = `${12 + qi} / 50`; $('#qBar').style.width = `${24 + qi * 2}%`;
    opts.className = 'opts'; explain.className = 'explain'; explain.innerHTML = ''; nextB.classList.remove('show');
    opts.innerHTML = d.o.map((t, i) => `<button class="opt" data-i="${i}"><span class="k">${'ABCD'[i]}</span>${t}</button>`).join('');
  };
  const answer = i => {
    if (answered) return; answered = true;
    const d = Q[qi], b = $$('.opt', opts); opts.classList.add('done');
    b[d.a].classList.add('ok'); $('.k', b[d.a]).textContent = '✓';
    if (i === d.a) explain.innerHTML = `<b>Correct.</b> ${d.e}`;
    else {
      b[i].classList.add('bad'); $('.k', b[i]).textContent = '✕';
      explain.classList.add('wrong'); explain.innerHTML = `<b>Not quite.</b> ${d.e}`;
      toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 1800);
      addNote(d.s, d.q, d.o[d.a]); badge.textContent = ++notes; badge.classList.add('bump'); setTimeout(() => badge.classList.remove('bump'), 300);
    }
    explain.classList.add('show'); setTimeout(() => nextB.classList.add('show'), 400);
  };
  opts.addEventListener('click', e => { const b = e.target.closest('.opt'); if (b) { touched = true; answer(+b.dataset.i); } });
  nextB.addEventListener('click', () => { touched = true; qi = (qi + 1) % Q.length; renderQ(); });
  renderQ();
  const showTab = name => {
    $$('.tab').forEach(t => t.classList.toggle('on', t.dataset.tab === name));
    $$('.pane').forEach(p => p.classList.toggle('on', p.dataset.pane === name));
    const ring = $('#ringVal'), acc = $('#accVal');
    if (name === 'progress') { ring.style.strokeDashoffset = 314 * (1 - .78); let v = 0; const t0 = performance.now(); const f = t => { v = Math.round(78 * clamp((t - t0) / 1100)); acc.textContent = v; if (v < 78) requestAnimationFrame(f); }; requestAnimationFrame(f); }
    else ring.style.strokeDashoffset = 314;
  };
  $$('.tab').forEach(t => t.addEventListener('click', () => { touched = true; showTab(t.dataset.tab); }));
  new IntersectionObserver((es, o) => es.forEach(e => {
    if (!e.isIntersecting) return; o.disconnect();
    setTimeout(() => !touched && answer(0), 1600);
    setTimeout(() => !touched && showTab('notes'), 4600);
    setTimeout(() => !touched && showTab('progress'), 7600);
    setTimeout(() => { if (!touched) { showTab('quiz'); qi = 1; renderQ(); } }, 11000);
  }), { threshold: .55 }).observe($('#phone'));

  /* ================= testimonials ================= */
  const vs = $$('.v'), vb = $$('#vnav button'); let vi = 0, vt;
  const showV = i => { vi = i; vs.forEach((v, k) => v.classList.toggle('on', k === i)); vb.forEach((b, k) => { b.classList.remove('on'); if (k === i) { void b.offsetWidth; b.classList.add('on'); } }); clearTimeout(vt); vt = setTimeout(() => showV((vi + 1) % vs.length), 6000); };
  vb.forEach((b, k) => b.addEventListener('click', () => showV(k)));
  showV(0);

  /* ================= nav ================= */
  const nav = $('#nav'); let lastY = 0;
  const onNav = y => { nav.classList.toggle('solid', y > 60); nav.classList.toggle('hide', y > lastY && y > 400); lastY = y; };

  /* ================= counters ================= */
  const countUp = el => { const to = +el.dataset.count, dec = +el.dataset.dec || 0, t0 = performance.now();
    const f = t => { const k = clamp((t - t0) / 1800), e = 1 - Math.pow(1 - k, 4); el.textContent = dec ? (to * e).toFixed(dec) : Math.round(to * e).toLocaleString('en-IN'); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); };

  /* ================= statement words ================= */
  const st = $('#statement');
  st.innerHTML = st.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');
  const words = $$('.w', st);

  if (!hasGsap) {
    // minimal fallback: scroll-driven frames + visible content
    const hero = $('#hero');
    addEventListener('scroll', () => { const r = hero.getBoundingClientRect(); render(Math.round(clamp(-r.top / (r.height - innerHeight) / .9) * (N - 1))); onNav(scrollY); words.forEach(w => w.classList.add('on')); }, { passive: true });
    $$('[data-count]').forEach(countUp);
    return;
  }

  /* ================= GSAP ================= */
  gsap.registerPlugin(ScrollTrigger);
  let lenis = null;
  if (!reduce && typeof Lenis !== 'undefined') {
    lenis = new Lenis({ lerp: .09, smoothWheel: true });
    lenis.on('scroll', e => { ScrollTrigger.update(); onNav(e.scroll); });
    gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
  } else addEventListener('scroll', () => onNav(scrollY), { passive: true });
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => { const t = $(a.getAttribute('href')); if (!t) return; e.preventDefault(); lenis ? lenis.scrollTo(t, { offset: 0, duration: 1.6 }) : t.scrollIntoView({ behavior: 'smooth' }); }));

  // intro
  const intro = gsap.timeline({ delay: .15 });
  intro.to('.hero-copy .ln > span', { y: 0, duration: 1.3, ease: 'expo.out', stagger: .12 })
       .to('.hero-copy .fade-up', { opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: .1 }, '-=.9')
       .from('.eyebrow, .hero-foot', { opacity: 0, y: 14, duration: .9, ease: 'power3.out' }, '-=1');

  // hero scrub
  const calls = $$('.call');
  ScrollTrigger.create({
    trigger: '#hero', start: 'top top', end: 'bottom bottom', scrub: true,
    onUpdate: s => {
      const p = s.progress;
      render(Math.round(clamp(p / .9) * (N - 1)));
      const co = 1 - clamp((p - .03) / .1);
      gsap.set('#heroCopy', { opacity: co, y: (1 - co) * -50 });
      gsap.set('#heroFoot', { opacity: 1 - clamp((p - .02) / .06) });
      calls.forEach(c => { const at = +c.dataset.at, d = Math.abs(p - at), o = clamp(1 - (d - .035) / .04); c.style.opacity = o; c.style.transform = `translateY(${(p < at ? 1 : -1) * (1 - o) * 30}px)`; });
      const eo = clamp((p - .86) / .07); gsap.set('#heroEnd', { opacity: eo, y: (1 - eo) * 30 });
    }
  });

  // line reveals (outside hero)
  $$('.split-lines').forEach(h => { if (h.closest('.hero')) return;
    gsap.to($$('.ln > span', h), { y: 0, duration: 1.2, ease: 'expo.out', stagger: .1, scrollTrigger: { trigger: h, start: 'top 85%' } }); });
  $$('.fade-up').forEach(el => { if (el.closest('.hero')) return;
    gsap.to(el, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' } }); });

  // statement word fill
  ScrollTrigger.create({ trigger: st, start: 'top 78%', end: 'bottom 45%', scrub: true,
    onUpdate: s => { const n = Math.round(s.progress * words.length); words.forEach((w, i) => w.classList.toggle('on', i < n)); } });

  // image reveals + parallax
  $$('.reveal-clip').forEach(el => gsap.to(el, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: el, start: 'top 90%', end: 'top 30%', scrub: true } }));
  $$('img.parallax').forEach(img => gsap.fromTo(img, { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));

  // journey
  const mm = gsap.matchMedia();
  mm.add('(min-width: 721px)', () => {
    const track = $('#track'), dist = () => track.scrollWidth - innerWidth;
    const tween = gsap.to(track, { x: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: '.journey', pin: '.journey-pin', start: 'top top', end: () => '+=' + dist(), scrub: 1, invalidateOnRefresh: true,
        onUpdate: s => gsap.set('#jProg', { width: s.progress * 100 + '%' }) } });
    $$('.card').forEach(c => {
      gsap.to($('img', c), { scale: 1, ease: 'none', scrollTrigger: { trigger: c, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
      gsap.from($('.meta', c), { opacity: 0, y: 30, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: c, containerAnimation: tween, start: 'left 80%' } });
    });
  });
  mm.add('(max-width: 720px)', () => {
    $$('.card').forEach(c => {
      gsap.to($('img', c), { scale: 1, ease: 'none', scrollTrigger: { trigger: c, start: 'top bottom', end: 'bottom top', scrub: true } });
      gsap.from(c, { opacity: 0, y: 50, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: c, start: 'top 88%' } });
    });
  });

  // features list
  gsap.utils.toArray('.fi').forEach((li, i) => gsap.from(li, { opacity: 0, y: 30, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: li, start: 'top 92%' } }));
  // phone tilt in
  gsap.from('.phone', { rotate: -6, y: 80, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.phone', start: 'top 85%' } });
  // counters
  $$('[data-count]').forEach(el => ScrollTrigger.create({ trigger: el, start: 'top 85%', once: true, onEnter: () => countUp(el) }));

  addEventListener('load', () => ScrollTrigger.refresh());
})();
