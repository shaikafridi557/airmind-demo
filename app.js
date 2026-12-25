(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (x, a = 0, b = 1) => Math.min(Math.max(x, a), b);
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- nav ---------- */
  const nav = $('#nav');
  const onNav = () => nav.classList.toggle('solid', scrollY > 40);

  /* ---------- reveal + counters ---------- */
  const fmt = (v, dec) => dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-IN');
  const countUp = el => {
    if (el.dataset.done) return; el.dataset.done = 1;
    const to = parseFloat(el.dataset.count), dec = +el.dataset.dec || 0, t0 = performance.now(), D = 1600;
    const step = now => { const k = clamp((now - t0) / D), e = 1 - Math.pow(1 - k, 4); el.textContent = fmt(to * e, dec); if (k < 1) requestAnimationFrame(step); };
    reduce ? (el.textContent = fmt(to, dec)) : requestAnimationFrame(step);
  };
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    $$('[data-count]', e.target).forEach(countUp);
    if (e.target.matches('[data-count]')) countUp(e.target);
    io.unobserve(e.target);
  }), { threshold: .2 });
  $$('.reveal, .trust').forEach(el => io.observe(el));

  /* ---------- HERO: scroll-driven takeoff ---------- */
  const hero = $('#hero'), cv = $('#runway'), ctx = cv.getContext('2d'), plane = $('#plane'), copy = $('#heroCopy');
  const clouds = $('#clouds'), sky = $('#sky'), hint = $('#scrollHint'), caps = $$('.cap');
  const hudSpd = $('#hudSpd'), hudAlt = $('#hudAlt'), gear = $('.gear', plane);
  const fog = document.createElement('div');
  fog.style.cssText = 'position:absolute;inset:0;z-index:2;pointer-events:none;opacity:0;background:linear-gradient(180deg,rgba(159,199,239,0) 0%,rgba(159,199,239,.85) 55%,#9fc7ef 100%)';
  $('.hero-sticky').appendChild(fog);
  let W = 0, H = 0, DPR = 1, heroP = 0, heroVis = true, roll = 0, lastT = 0;
  const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const SKY = Array.from({ length: 60 }, (_, i) => ({ x: rnd(i), y: rnd(i + 99) * .45, r: .6 + rnd(i + 7) * 1.3, ph: rnd(i + 3) * 6 }));
  const CITY = Array.from({ length: 70 }, (_, i) => ({ w: 14 + rnd(i + 11) * 34, h: 10 + rnd(i + 21) * 46, lit: rnd(i + 31) }));
  const size = () => {
    DPR = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * DPR; cv.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  };
  const draw = (p, t) => {
    ctx.clearRect(0, 0, W, H);
    const climb = smooth(.62, 1, p), groundY = H * .8 + climb * H * .55;
    // stars
    const starA = 1 - smooth(.3, .8, p);
    if (starA > 0) for (const s of SKY) { ctx.globalAlpha = starA * (.4 + .6 * Math.abs(Math.sin(t * .0012 + s.ph))); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s.x * W, s.y * H, s.r, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
    if (groundY > H + 40) return;
    // skyline
    let x = -((roll * .08) % 2200);
    ctx.fillStyle = '#1a1730';
    for (let k = 0; x < W; k++) { const b = CITY[k % CITY.length]; ctx.fillRect(x, groundY - b.h, b.w, b.h);
      if (b.lit > .45) { ctx.fillStyle = 'rgba(255,190,110,.8)'; ctx.fillRect(x + b.w * .3, groundY - b.h + 6, 3, 3); ctx.fillStyle = '#1a1730'; }
      x += b.w + 2; }
    // ground
    const g = ctx.createLinearGradient(0, groundY, 0, H); g.addColorStop(0, '#2a2235'); g.addColorStop(1, '#0d0b14');
    ctx.fillStyle = g; ctx.fillRect(0, groundY, W, H - groundY + 400);
    // runway
    const ry = groundY + Math.min(18, H * .02), rh = Math.max(46, H * .07);
    ctx.fillStyle = '#34343f'; ctx.fillRect(0, ry, W, rh);
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(0, ry + 2, W, 2); ctx.fillRect(0, ry + rh - 4, W, 2);
    const dash = 90, gap = 70, off = roll % (dash + gap);
    ctx.fillStyle = '#f2f2f2';
    for (let dx = -off; dx < W; dx += dash + gap) ctx.fillRect(dx, ry + rh / 2 - 2, dash, 4);
    const lo = roll % 120;
    for (let dx = -lo; dx < W; dx += 120) {
      ctx.fillStyle = 'rgba(255,200,90,.25)'; ctx.beginPath(); ctx.arc(dx, ry - 3, 8, 0, 7); ctx.arc(dx, ry + rh + 3, 8, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffd27a'; ctx.beginPath(); ctx.arc(dx, ry - 3, 2.6, 0, 7); ctx.arc(dx, ry + rh + 3, 2.6, 0, 7); ctx.fill();
    }
    return [ry, rh];
  };
  const heroFrame = t => {
    const r = hero.getBoundingClientRect();
    heroP = clamp(-r.top / (r.height - innerHeight));
    const p = heroP, dt = Math.min(64, t - (lastT || t)); lastT = t;
    const speed = smooth(.18, .6, p);
    roll += dt * (.04 + speed * 1.5);
    const rr = draw(p, t), ry = rr ? rr[0] : null, rh = rr ? rr[1] : 50;
    // plane
    const pw = plane.getBoundingClientRect().width || 300, ph = pw * 130 / 420;
    const mob = W < 720;
    const x0 = mob ? W * .5 - pw * .45 : W * .58, x1 = W * .5 - pw * .5;
    const lift = smooth(.5, .72, p), climb = smooth(.62, 1, p);
    const groundTop = (ry ?? H * .8) + rh * .45 - ph * .89;
    const px = lerp(lerp(x0, x1, smooth(.15, .55, p)), W * (mob ? .5 : .6) - pw * .5, smooth(.8, 1, p));
    const py = lerp(groundTop, H * .42, smooth(.62, .85, p)) - lift * H * .06 - smooth(.85, 1, p) * H * .2;
    const pitch = -smooth(.5, .66, p) * 11 + smooth(.86, 1, p) * 4;
    const sc = 1 - climb * .25;
    plane.style.transform = `translate3d(${px}px,${py}px,0) rotate(${pitch}deg) scale(${sc})`;
    gear.style.opacity = 1 - smooth(.66, .72, p);
    // copy + captions
    const co = 1 - smooth(.08, .2, p);
    copy.style.opacity = co; copy.style.transform = `translate(-50%,calc(-50% - ${(1 - co) * 60}px))`; copy.style.pointerEvents = co < .3 ? 'none' : '';
    hint.style.opacity = 1 - smooth(.02, .1, p);
    caps.forEach(c => { const a = +c.dataset.from, b = +c.dataset.to; const o = Math.min(smooth(a, a + .06, p), 1 - smooth(b - .06, b, p)); c.style.opacity = o; c.style.transform = `translate(-50%,${(1 - o) * 20}px)`; });
    clouds.style.opacity = smooth(.6, .85, p); clouds.style.transform = `translate3d(0,${lerp(40, -25, climb)}%,0)`;
    fog.style.opacity = smooth(.86, 1, p);
    sky.style.transform = `translate3d(0,${climb * 18}%,0) scale(${1 + climb * .3})`;
    hudSpd.textContent = Math.round(speed * 165 + climb * 85);
    hudAlt.textContent = Math.round(climb * 8000).toLocaleString('en-IN');
  };

  /* ---------- JOURNEY: flight path ---------- */
  const route = $('#route'), svg = $('#routeSvg'), base = $('#routeBase'), line = $('#routeLine'), rp = $('#routePlane'), altVal = $('#altVal');
  const legs = $$('.leg', route);
  let len = 1, routeOk = false;
  const buildRoute = () => {
    const R = route.getBoundingClientRect(), mob = innerWidth <= 720;
    svg.setAttribute('viewBox', `0 0 ${R.width} ${R.height}`);
    const pts = legs.map(l => {
      const c = $('.leg-card', l).getBoundingClientRect(), y = c.top - R.top + 41;
      if (l.classList.contains('final')) return [R.width / 2, c.top - R.top - 10];
      return [mob ? 17 + (parseFloat(getComputedStyle(route).paddingLeft) - 56) : R.width / 2, y];
    });
    let d = `M${pts[0][0]},0 L${pts[0][0]},${pts[0][1]}`;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], sw = mob ? (i % 2 ? 14 : -14) : (i % 2 ? 1 : -1) * Math.min(220, R.width * .2), my = (y1 - y0);
      d += ` C${x0 + sw},${y0 + my * .35} ${x1 + sw},${y1 - my * .35} ${x1},${y1}`;
    }
    base.setAttribute('d', d); line.setAttribute('d', d);
    len = line.getTotalLength(); line.style.strokeDasharray = len; routeOk = true;
    legs.forEach((l, i) => l._y = pts[i][1]);
  };
  const routeFrame = () => {
    if (!routeOk) return;
    const R = route.getBoundingClientRect();
    const target = innerHeight * .55 - R.top;
    // find length whose point.y ≈ target (binary search; path is monotonic in y)
    let lo = 0, hi = len;
    for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; line.getPointAtLength(m).y < target ? lo = m : hi = m; }
    const L = clamp(lo, 0, len), pt = line.getPointAtLength(L), pt2 = line.getPointAtLength(Math.min(len, L + 2));
    line.style.strokeDashoffset = len - L;
    const ang = Math.atan2(pt2.y - pt.y, pt2.x - pt.x) * 180 / Math.PI + 90;
    rp.style.transform = `translate3d(${pt.x}px,${pt.y}px,0) rotate(${L >= len - 1 ? 0 : ang}deg)`;
    let alt = 0;
    legs.forEach((l, i) => {
      if (pt.y >= l._y - 40) { l.classList.add('in'); alt = +l.dataset.alt; }
      if (i > 0 && pt.y < l._y && pt.y > legs[i - 1]._y) { const a = +legs[i - 1].dataset.alt, b = +l.dataset.alt; alt = a + (b - a) * (pt.y - legs[i - 1]._y) / (l._y - legs[i - 1]._y); }
    });
    if (pt.y < legs[0]._y) alt = 2000 * pt.y / legs[0]._y;
    altVal.textContent = Math.max(0, Math.round(alt / 100) * 100).toLocaleString('en-IN');
  };

  /* ---------- main loop (only while needed) ---------- */
  let raf = 0;
  const loop = t => {
    if (heroVis) heroFrame(t);
    routeFrame();
    raf = requestAnimationFrame(loop);
  };
  new IntersectionObserver(es => es.forEach(e => heroVis = e.isIntersecting)).observe(hero);
  const onResize = () => { size(); buildRoute(); };
  addEventListener('resize', () => { clearTimeout(onResize.t); onResize.t = setTimeout(onResize, 120); });
  addEventListener('scroll', onNav, { passive: true });
  document.fonts?.ready.then(buildRoute);
  addEventListener('load', buildRoute);
  size(); onNav(); buildRoute();
  raf = requestAnimationFrame(loop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancelAnimationFrame(raf); else raf = requestAnimationFrame(loop); });

  /* ---------- APP: interactive phone ---------- */
  const Q = [
    { s: 'METEOROLOGY', q: 'Radiation fog is most likely to form with:', o: ['Strong wind, overcast sky', 'Clear sky, light wind, moist air', 'Heavy rain showers', 'A passing cold front'], a: 1,
      e: 'Clear skies let the ground cool fast at night, so moist air above it cools to its dew point. Light wind spreads the cooling into a fog layer.' },
    { s: 'METEOROLOGY', q: 'In the ICAO Standard Atmosphere, the mean sea-level temperature is:', o: ['0°C', '12°C', '15°C', '20°C'], a: 2,
      e: 'ISA at mean sea level: 15°C and 1013.25 hPa, with temperature falling about 1.98°C per 1,000 ft.' },
    { s: 'AIR NAVIGATION', q: 'One nautical mile is approximately equal to:', o: ['1.000 km', '1.609 km', '1.852 km', '2.000 km'], a: 2,
      e: 'One nautical mile is 1,852 m, roughly one minute of latitude.' },
    { s: 'TECHNICAL GENERAL', q: 'Which instrument is part of the pitot-static system?', o: ['Magnetic compass', 'Airspeed indicator', 'Attitude indicator', 'Turn coordinator'], a: 1,
      e: 'The airspeed indicator, altimeter and VSI use pitot-static pressure. The attitude indicator and turn coordinator are gyroscopic.' },
  ];
  let qi = 0, answered = false, touched = false, notes = 2;
  const opts = $('#opts'), qText = $('#qText'), explain = $('#explain'), nextB = $('#nextQ'), toast = $('#toast'), badge = $('#noteCount'), notesList = $('#notesList');
  const chip = $('.chip', $('[data-pane="quiz"]')), qNo = $('#qNo'), qBar = $('#qBar');
  const addNote = (s, q, a, prepend = true) => {
    const n = document.createElement('div'); n.className = 'note';
    n.innerHTML = `<small>${s}</small><p>${q}<br><b>✓ ${a}</b></p>`;
    prepend ? notesList.prepend(n) : notesList.append(n);
  };
  addNote('AIR REGULATIONS', 'VFR flight minimum visibility in a control zone:', '5 km', false);
  addNote('AIR NAVIGATION', 'Variation is the angle between:', 'True north and magnetic north', false);
  const renderQ = () => {
    const d = Q[qi]; answered = false;
    chip.textContent = d.s; qText.textContent = d.q; qNo.textContent = `Q ${12 + qi} / 50`; qBar.style.width = `${24 + qi * 2}%`;
    opts.className = 'opts'; explain.className = 'explain'; explain.innerHTML = ''; nextB.classList.remove('show');
    opts.innerHTML = d.o.map((t, i) => `<button class="opt" data-i="${i}"><span class="k">${'ABCD'[i]}</span>${t}</button>`).join('');
  };
  const answer = i => {
    if (answered) return; answered = true;
    const d = Q[qi], b = $$('.opt', opts);
    opts.classList.add('done');
    b[d.a].classList.add('ok'); $('.k', b[d.a]).textContent = '✓';
    if (i === d.a) { explain.innerHTML = `<b>Correct.</b> ${d.e}`; }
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
  // tabs
  const panes = $$('.pane'), tabs = $$('.tab');
  const showTab = name => {
    tabs.forEach(t => t.classList.toggle('on', t.dataset.tab === name));
    panes.forEach(p => p.classList.toggle('on', p.dataset.pane === name));
    if (name === 'progress') {
      $('#ringVal').style.strokeDashoffset = 314 * (1 - .78);
      const el = $('#accVal'); el.dataset.count = 78; delete el.dataset.done; countUp(el);
    } else $('#ringVal').style.strokeDashoffset = 314;
  };
  tabs.forEach(t => t.addEventListener('click', () => { touched = true; showTab(t.dataset.tab); }));
  // autoplay once when the phone comes into view and nobody has touched it
  new IntersectionObserver((es, o) => es.forEach(e => {
    if (!e.isIntersecting) return; o.disconnect();
    setTimeout(() => { if (!touched) answer(0); }, 1800);
    setTimeout(() => { if (!touched) showTab('notes'); }, 4600);
    setTimeout(() => { if (!touched) showTab('progress'); }, 7400);
    setTimeout(() => { if (!touched) { showTab('quiz'); qi = 1; renderQ(); } }, 10600);
  }), { threshold: .5 }).observe($('#phone'));

  /* ---------- marquee: duplicate for a seamless loop ---------- */
  const mt = $('.marquee-track'); mt.innerHTML += mt.innerHTML;

  /* ---------- bento slider demo ---------- */
  const fill = $('#sliderFill'), knob = $('#sliderKnob'), sval = $('#sliderVal');
  let sT0 = 0, sOn = false;
  const sl = t => { if (!sOn) return; const k = (Math.sin((t - sT0) / 1400 - Math.PI / 2) + 1) / 2, v = Math.round((10 + k * 90) / 5) * 5;
    fill.style.width = knob.style.left = `${(v - 10) / 90 * 100}%`; sval.textContent = v; requestAnimationFrame(sl); };
  new IntersectionObserver(es => es.forEach(e => { sOn = e.isIntersecting && !reduce; if (sOn) { sT0 = performance.now(); requestAnimationFrame(sl); } })).observe($('.t1'));
  if (reduce) { fill.style.width = knob.style.left = '44%'; sval.textContent = 50; }
})();
