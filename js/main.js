/* Overprint ’27: one-page event site.
   Everything is progressive enhancement: the content is in index.html, this file adds behaviour. */
{
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const pad = n => String(n).padStart(2, '0');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
    del(k) { try { localStorage.removeItem(k); } catch { /* storage unavailable */ } }
  };
  const KEY = { rsvps: 'overprint27.rsvps', draft: 'overprint27.draft', day: 'overprint27.day', filter: 'overprint27.filter' };

  // Event facts. Change these (and the copy in index.html) to reuse the site.
  const TZ = '-07:00';
  const at = (date, hm) => new Date(`${date}T${hm}:00${TZ}`);
  const EVENT = {
    name: 'Overprint ’27',
    venue: 'The Press Hall, 1120 Foundry Lane, Portland, OR 97214',
    start: at('2027-04-16', '09:00'),
    end: at('2027-04-17', '23:00'),
    days: {
      fri: { label: 'Friday, April 16', start: at('2027-04-16', '09:00'), end: at('2027-04-16', '21:00') },
      sat: { label: 'Saturday, April 17', start: at('2027-04-17', '09:30'), end: at('2027-04-17', '23:00') }
    }
  };
  const WAITLIST_AHEAD = 17;
  const framed = (() => { try { return window.self !== window.top; } catch { return true; } })();

  /* ---------- Sticky nav: height, scrollspy ---------- */
  const header = $('#nav');
  const linkRow = $('.links');
  const navLinks = $$('.nav a[href^="#"]').filter(a => a.hash !== '#top');
  const spySections = ['schedule', 'speakers', 'venue', 'passes', 'rsvp'].map(id => document.getElementById(id));
  const setNavH = () => document.documentElement.style.setProperty('--nav-h', header.offsetHeight + 'px');
  const navRO = new ResizeObserver(setNavH);
  navRO.observe(header);

  let spyCurrent = '';
  let spyQueued = false;
  function spy() {
    spyQueued = false;
    const line = header.offsetHeight + innerHeight * 0.3;
    let current = '';
    for (const s of spySections) if (s.getBoundingClientRect().top <= line) current = s.id;
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) current = 'rsvp';
    if (current === spyCurrent) return;
    spyCurrent = current;
    for (const a of navLinks) {
      if (a.hash === '#' + current) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    }
    const act = linkRow.querySelector('[aria-current]');
    if (act && linkRow.scrollWidth > linkRow.clientWidth) {
      const left = act.offsetLeft - (linkRow.clientWidth - act.offsetWidth) / 2;
      linkRow.scrollTo({ left, behavior: reduced.matches ? 'auto' : 'smooth' });
    }
  }
  addEventListener('scroll', () => { if (!spyQueued) { spyQueued = true; requestAnimationFrame(spy); } }, { passive: true });
  addEventListener('resize', () => { spyCurrent = '-'; spy(); });
  spy();

  /* ---------- Countdown ---------- */
  const cd = { d: $('#cd-d'), du: $('#cd-du'), h: $('#cd-h'), m: $('#cd-m'), s: $('#cd-s') };
  const cdBox = $('#countdown');
  const cdLabel = $('#cd-label');
  const cdLive = $('#cd-live');
  let cdMinute = -1;
  function tick() {
    const now = Date.now();
    const diff = EVENT.start - now;
    if (diff > 0) {
      const t = Math.floor(diff / 1000);
      const d = Math.floor(t / 86400), h = Math.floor(t % 86400 / 3600), m = Math.floor(t % 3600 / 60), s = t % 60;
      cd.d.textContent = d;
      cd.du.textContent = d === 1 ? 'day' : 'days';
      cd.h.textContent = pad(h);
      cd.m.textContent = pad(m);
      cd.s.textContent = pad(s);
      if (m !== cdMinute) {
        cdMinute = m;
        cdBox.setAttribute('aria-label', `${d} ${d === 1 ? 'day' : 'days'}, ${h} ${h === 1 ? 'hour' : 'hours'} and ${m} ${m === 1 ? 'minute' : 'minutes'} until doors open`);
      }
    } else {
      cdBox.hidden = true;
      cdLive.hidden = false;
      if (now < EVENT.end) {
        cdLabel.textContent = 'Happening now';
        cdLive.textContent = now < EVENT.days.sat.start - 9.5 * 3600e3
          ? 'Day one is underway at The Press Hall. Check the schedule for what’s on now.'
          : 'Day two is underway at The Press Hall. The closing party starts at 7:00 pm.';
      } else {
        cdLabel.textContent = 'That’s a wrap';
        cdLive.textContent = 'Thanks for printing with us. Overprint returns in spring 2028.';
      }
    }
    setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
  }
  tick();

  /* ---------- Hero print: Truchet tiles, halftone and a sun, overprinted ---------- */
  const rng = seed => { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = s * 16807 % 2147483647) / 2147483647; };
  const art = $('#art');
  function drawArt() {
    const W = Math.round(art.clientWidth), H = Math.round(art.clientHeight);
    if (!W || !H) return;
    const r = rng(2027);
    const c = W < 700 ? 48 : 76;
    const h = c / 2;
    const cols = Math.ceil(W / c), rows = Math.ceil(H / c);
    let truchet = '', discs = '';
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const X = x * c, Y = y * c;
        truchet += r() < .5
          ? `M${X + h} ${Y}A${h} ${h} 0 0 1 ${X} ${Y + h}M${X + c} ${Y + h}A${h} ${h} 0 0 0 ${X + h} ${Y + c}`
          : `M${X + h} ${Y}A${h} ${h} 0 0 0 ${X + c} ${Y + h}M${X} ${Y + h}A${h} ${h} 0 0 1 ${X + h} ${Y + c}`;
        if (r() < .1) {
          const k = Math.floor(r() * 4);
          const [ax, ay, bx, by] = [[X, Y, X + c, Y], [X + c, Y, X + c, Y + c], [X + c, Y + c, X, Y + c], [X, Y + c, X, Y]][k];
          discs += `M${ax} ${ay}A${h} ${h} 0 0 1 ${bx} ${by}Z`;
        }
      }
    }
    // Halftone: dot size falls off from a focal point near the top right.
    const g = W < 700 ? 12 : 16;
    const fx = W * .86, fy = H * .14, reach = Math.max(W, H) * .55;
    let dots = '';
    for (let y = g / 2; y < H; y += g) {
      for (let x = g / 2; x < W; x += g) {
        const k = 1 - Math.hypot(x - fx, y - fy) / reach;
        const rad = g * .42 * Math.min(1, k * 1.15);
        if (rad > .7) dots += `M${(x - rad).toFixed(1)} ${y}a${rad.toFixed(1)} ${rad.toFixed(1)} 0 1 0 ${(2 * rad).toFixed(1)} 0a${rad.toFixed(1)} ${rad.toFixed(1)} 0 1 0 ${(-2 * rad).toFixed(1)} 0`;
      }
    }
    const sun = { x: W < 700 ? W * .7 : W * .74, y: H * (W < 700 ? .5 : .58), r: Math.min(W, H) * (W < 700 ? .62 : .36) };
    // Registration target and ink swatches: the print's own furniture, top right.
    const rx = W - 34, ry = 34;
    const swatches = ['var(--pink)', 'var(--yellow)', 'var(--blue)'].map((col, i) => `<rect x="${W - 34 - 22 - (2 - i) * 22}" y="${ry + 30}" width="18" height="18" style="fill:${col}"/>`).join('');
    art.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" focusable="false">
      <g class="ink" style="fill:var(--yellow)"><circle cx="${sun.x}" cy="${sun.y}" r="${sun.r}"/><path d="${discs}"/></g>
      <path class="ink" style="fill:var(--blue)" d="${dots}"/>
      <path class="ink" style="fill:none;stroke:var(--pink);stroke-width:${c * .22}" d="${truchet}"/>
      <g style="fill:none;stroke:var(--ink);stroke-width:1.5"><circle cx="${rx}" cy="${ry}" r="9"/><path d="M${rx - 16} ${ry}H${rx + 16}M${rx} ${ry - 16}V${ry + 16}"/></g>
      <g style="stroke:var(--ink);stroke-width:1.5">${swatches}</g>
    </svg>`;
  }
  const artRO = new ResizeObserver(drawArt);
  artRO.observe(art);

  /* ---------- Speaker portraits (riso style, two or three inks) ---------- */
  const INK = { pink: '#ff48b0', yellow: '#ffe800', blue: '#0078bf', orange: '#ff6c2f', teal: '#00838a', green: '#00a95c', black: '#1b1a1f' };
  const HAIR_FRONT = {
    short: 'M88 84C86 44 154 44 152 84C146 66 130 60 120 64C108 58 94 66 88 84Z',
    bob: 'M84 116C74 52 166 52 156 116L146 116C150 84 138 66 120 66C102 66 90 84 94 116Z',
    bun: 'M88 86C86 50 154 50 152 86C144 70 96 70 88 86Z',
    long: 'M88 86C86 50 154 50 152 86C144 70 96 70 88 86Z',
    curly: '',
    beanie: ''
  };
  function portraitSVG(o, i) {
    const face = INK[o.face] || INK.pink, cloth = INK[o.cloth] || INK.blue, bg = INK[o.bg] || INK.yellow, dot = INK[o.dots] || INK.blue;
    const hair = INK.black;
    let back = '', front = '';
    if (o.hair === 'long') back = `<path fill="${hair}" d="M86 92C78 40 162 40 154 92L164 142L76 142Z"/>`;
    if (o.hair === 'bun') front += `<circle fill="${hair}" cx="120" cy="42" r="16"/>`;
    if (o.hair === 'curly') {
      for (let a = 180; a <= 360; a += 22.5) {
        const t = a * Math.PI / 180;
        front += `<circle fill="${hair}" cx="${(120 + 31 * Math.cos(t)).toFixed(1)}" cy="${(80 + 36 * Math.sin(t)).toFixed(1)}" r="13"/>`;
      }
    }
    if (HAIR_FRONT[o.hair]) front += `<path fill="${hair}" d="${HAIR_FRONT[o.hair]}"/>`;
    if (o.hair === 'beanie') front += `<path fill="${INK.orange}" d="M86 80C86 38 154 38 154 80Z"/><rect fill="${INK.orange}" x="82" y="70" width="76" height="16" rx="8"/><circle fill="${INK.orange}" cx="120" cy="38" r="9"/>`;
    const glasses = o.glasses ? `<g fill="none" stroke="${INK.black}" stroke-width="3"><circle cx="107" cy="90" r="10"/><circle cx="133" cy="90" r="10"/><path d="M117 90H123"/></g>` : '';
    return `<svg viewBox="0 0 240 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs><pattern id="ht${i}" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="4.5" cy="4.5" r="2.4" fill="${dot}"/></pattern></defs>
      <rect width="240" height="180" fill="#fffdf8"/>
      <circle class="ink" fill="${bg}" cx="164" cy="64" r="56"/>
      <circle class="ink" fill="url(#ht${i})" cx="72" cy="118" r="60"/>
      ${back}
      <path class="ink" fill="${cloth}" d="M46 190C48 150 82 136 120 136C158 136 192 150 194 190Z"/>
      <rect fill="${face}" x="108" y="112" width="24" height="30" rx="8"/>
      <ellipse fill="${face}" cx="120" cy="86" rx="30" ry="36"/>
      ${front}
      <ellipse fill="none" stroke="${INK.black}" stroke-width="2.5" cx="124" cy="89" rx="30" ry="36"/>
      ${glasses}
    </svg>`;
  }
  $$('.portrait').forEach((el, i) => { el.innerHTML = portraitSVG(el.dataset, i); });

  /* ---------- Venue map placeholder, drawn at real size ---------- */
  const mapEl = $('#map');
  function tagBox(x, y, text, W, anchor = 'middle') {
    const tw = text.length * 7.6 + 20, th = 28;
    const bx = Math.max(8, Math.min(W - tw - 8, anchor === 'end' ? x - tw : x - tw / 2));
    return `<rect class="tagbox" x="${bx}" y="${y - th}" width="${tw}" height="${th}" rx="8"/><text class="tagtext" x="${bx + tw / 2}" y="${y - 9}" text-anchor="middle">${esc(text)}</text>`;
  }
  function drawMap() {
    const W = Math.round(mapEl.clientWidth), H = Math.round(mapEl.clientHeight);
    if (!W || !H) return;
    const narrow = W < 520;
    const sw = narrow ? 14 : 20;
    const river = Math.round(W * (narrow ? .13 : .15));
    const xs = [.36, .6, .84].map(f => Math.round(f * W));
    const ys = [.26, .56, .84].map(f => Math.round(f * H));
    const colE = [river + sw, ...xs, W + sw];
    const rowE = [-sw, ...ys, H + sw];
    const kind = { '0,1': 'park', '0,2': 'park', '2,1': 'venue', '1,2': 'garage' };
    let blocks = '';
    const box = (c, r) => ({ x1: colE[c] + sw / 2, y1: rowE[r] + sw / 2, x2: colE[c + 1] - sw / 2, y2: rowE[r + 1] - sw / 2 });
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        const b = box(c, r), k = kind[`${c},${r}`];
        const fill = k === 'park' ? 'var(--map-park)' : k === 'venue' ? 'var(--pink)' : 'var(--map-block)';
        blocks += `<rect x="${b.x1}" y="${b.y1}" width="${b.x2 - b.x1}" height="${b.y2 - b.y1}" rx="8" style="fill:${fill}"/>`;
      }
    }
    const v = box(2, 1), vx = (v.x1 + v.x2) / 2, vy = v.y2 - 8;
    const gar = box(1, 2), gx = (gar.x1 + gar.x2) / 2, gy = (gar.y1 + gar.y2) / 2;
    const park = box(0, 1);
    const stop = { x: xs[1], y: ys[0] };
    const label = (x, y, t, rot, cls = '') => `<text${cls ? ` class="${cls}"` : ''} x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central"${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}>${t}</text>`;
    const parkName = (park.x2 - park.x1) > 110 ? 'Eastbank Park' : 'Park';
    const entranceY = ys[1] - sw / 2;
    mapEl.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false">
      <path style="fill:var(--map-water)" d="M0 0H${river}C${river * 1.3} ${H * .35} ${river * .7} ${H * .62} ${river * 1.05} ${H}H0Z"/>
      ${blocks}
      <path d="M${stop.x} ${stop.y}V${ys[1]}H${vx}V${entranceY}" style="fill:none;stroke:var(--pink);stroke-width:4;stroke-dasharray:2 8;stroke-linecap:round"/>
      <path d="M${colE[0]} ${ys[0]}H${W}" style="fill:none;stroke:var(--ink);stroke-width:3;stroke-dasharray:10 6"/>
      <circle cx="${stop.x}" cy="${stop.y}" r="8" style="fill:var(--map-street);stroke:var(--ink);stroke-width:3"/>
      <rect x="${gx - 15}" y="${gy - 15}" width="30" height="30" rx="7" style="fill:var(--blue)"/>
      <text x="${gx}" y="${gy + 1}" text-anchor="middle" dominant-baseline="central" style="fill:#fff;stroke:none;font-size:17px;font-weight:800">P</text>
      ${narrow ? '' : label(gx, gy + 30, 'Garage')}
      ${label((park.x1 + park.x2) / 2, (park.y1 + park.y2) / 2, parkName, park.x2 - park.x1 < 90 ? -90 : 0)}
      ${label(xs[0], (ys[1] + ys[2]) / 2, 'Water Ave', -90)}
      ${narrow ? '' : label(xs[2], (ys[1] + ys[2]) / 2, '6th Ave', -90)}
      ${label(xs[1], (ys[1] + ys[2]) / 2, '3rd Ave', -90)}
      ${label((xs[0] + xs[1]) / 2, ys[1], 'Foundry Ln')}
      ${label(river / 2, H * .62, 'River', -90, 'on-water')}
      <g transform="translate(${river / 2} 30)"><circle r="15" style="fill:var(--map-street);stroke:var(--ink);stroke-width:2"/><path d="M0 -10L6 6L0 2L-6 6Z" style="fill:var(--ink)"/></g>
      ${tagBox(stop.x - 10, stop.y - 12, 'Streetcar stop', W, 'end')}
      <path d="M${vx} ${vy}c-3-9-14-15-14-26a14 14 0 0 1 28 0c0 11-11 17-14 26z" style="fill:var(--riso);stroke:#fff;stroke-width:2"/>
      <circle cx="${vx}" cy="${vy - 26}" r="5.5" style="fill:var(--yellow)"/>
      ${tagBox(vx, vy - 46, 'The Press Hall', W)}
    </svg>`;
  }
  const mapRO = new ResizeObserver(drawMap);
  mapRO.observe(mapEl);

  /* ---------- Schedule: day tabs, track filters, "on now" ---------- */
  const tabs = $$('.days [role=tab]');
  const panels = tabs.map(t => document.getElementById(t.getAttribute('aria-controls')));
  const chips = $$('.filters [data-filter]');
  let filter = store.get(KEY.filter, 'all');
  if (!chips.some(c => c.dataset.filter === filter)) filter = 'all';

  function applyFilter() {
    chips.forEach(c => c.setAttribute('aria-pressed', String(c.dataset.filter === filter)));
    panels.forEach(p => {
      let shown = 0;
      $$('.slot', p).forEach(s => { const ok = filter === 'all' || s.dataset.track === filter; s.hidden = !ok; shown += ok; });
      $('.empty', p).hidden = shown > 0;
    });
  }
  function selectDay(i, focus) {
    tabs.forEach((t, j) => {
      const on = i === j;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      panels[j].hidden = !on;
    });
    if (focus) tabs[i].focus();
    store.set(KEY.day, tabs[i].id);
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => selectDay(i));
    t.addEventListener('keydown', e => {
      const j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (j === undefined) return;
      e.preventDefault();
      selectDay((j + tabs.length) % tabs.length, true);
    });
  });
  chips.forEach(c => c.addEventListener('click', () => { filter = c.dataset.filter; store.set(KEY.filter, filter); applyFilter(); }));
  $$('[data-filter-reset]').forEach(b => b.addEventListener('click', () => { filter = 'all'; store.set(KEY.filter, filter); applyFilter(); }));

  const nowMs = Date.now();
  const savedDay = tabs.findIndex(t => t.id === store.get(KEY.day, ''));
  const liveDay = nowMs >= EVENT.days.sat.start - 9.5 * 3600e3 && nowMs < EVENT.end ? 1 : nowMs >= EVENT.start && nowMs < EVENT.end ? 0 : -1;
  selectDay(liveDay >= 0 ? liveDay : Math.max(0, savedDay));
  applyFilter();

  function markNow() {
    const now = Date.now();
    panels.forEach(p => $$('.slot', p).forEach(s => {
      const live = now >= at(p.dataset.date, s.dataset.start) && now < at(p.dataset.date, s.dataset.end);
      const badge = $('.now', s);
      if (live && !badge) $('.slot-meta', s).insertAdjacentHTML('afterbegin', '<span class="now">On now</span>');
      if (!live && badge) badge.remove();
    }));
  }
  markNow();
  setInterval(markNow, 60e3);

  function gotoSlot(id) {
    const slot = document.getElementById(id);
    if (!slot) return;
    filter = 'all';
    applyFilter();
    selectDay(panels.findIndex(p => p.contains(slot)));
    slot.scrollIntoView({ block: 'center', behavior: reduced.matches ? 'auto' : 'smooth' });
    $('h4', slot).focus({ preventScroll: true });
    slot.classList.add('flash');
    setTimeout(() => slot.classList.remove('flash'), 2600);
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-goto]');
    if (!a) return;
    e.preventDefault();
    gotoSlot(a.dataset.goto);
  });

  /* ---------- Capacity: one source (data-cap / data-claimed) plus RSVPs saved here ---------- */
  const tiers = {};
  $$('.tier').forEach(el => {
    tiers[el.dataset.tier] = { el, id: el.dataset.tier, name: $('h3', el).textContent.trim(), cap: +el.dataset.cap, base: +el.dataset.claimed, price: +el.dataset.price };
  });
  let rsvps = store.get(KEY.rsvps, []);
  if (!Array.isArray(rsvps)) rsvps = [];
  const claimed = id => tiers[id].base + rsvps.filter(r => r.tier === id && !r.waitlist).reduce((a, r) => a + r.qty, 0);
  const left = id => Math.max(0, tiers[id].cap - claimed(id));
  const plural = (n, word) => `${n} ${n === 1 ? word : word.endsWith('s') ? word + 'es' : word + 's'}`;
  function avail(id) {
    const n = left(id), t = tiers[id];
    if (n === 0) return { text: 'Sold out. Join the waitlist.', short: 'Waitlist only', cls: 'out' };
    if (n <= Math.max(30, t.cap * .1)) return { text: `Almost gone: only ${n} left`, short: `Only ${n} left`, cls: 'low' };
    return { text: `${n} of ${t.cap} left`, short: `${n} left`, cls: '' };
  }
  function renderCapacity() {
    let cap = 0, used = 0;
    const sold = [];
    for (const id in tiers) {
      const t = tiers[id], a = avail(id), c = Math.min(t.cap, claimed(id));
      cap += t.cap; used += c;
      if (a.cls === 'out') sold.push(t.name);
      t.el.classList.toggle('is-sold', a.cls === 'out');
      t.el.classList.toggle('is-low', a.cls === 'low');
      $('.meter i', t.el).style.width = (c / t.cap * 100).toFixed(1) + '%';
      const av = $('.avail', t.el);
      av.textContent = a.text;
      av.className = 'avail ' + a.cls;
      $('[data-pick]', t.el).textContent = a.cls === 'out' ? 'Join the waitlist' : `Choose ${t.name}`;
      const opt = $(`[data-avail="${id}"]`);
      if (opt) { opt.textContent = a.short; opt.className = 'opt-avail ' + a.cls; }
    }
    const pct = Math.round(used / cap * 100);
    $('#total-left').textContent = cap - used;
    $('#total-cap').textContent = cap;
    $('#total-bar').style.width = pct + '%';
    $('#cap-bar').style.width = pct + '%';
    $('#cap-text').textContent = `${pct}% of passes are claimed.` + (sold.length ? ` The ${sold.join(' and the ')} ${sold.length > 1 ? 'have' : 'has'} sold out.` : '');
  }
  renderCapacity();

  /* ---------- RSVP form ---------- */
  const section = $('#rsvp');
  const form = $('#rsvp-form');
  const done = $('#done');
  const status = $('#form-status');
  const submitBtn = $('#submit');
  const F = { name: $('#f-name'), email: $('#f-email'), qty: $('#f-qty'), needs: $('#f-needs'), coc: $('#f-coc') };
  form.noValidate = true;

  const tierVal = () => form.querySelector('[name=tier]:checked')?.value || '';
  const dayVal = () => form.querySelector('[name=day]:checked')?.value || '';
  const money = n => n === 0 ? 'Free' : '$' + n.toLocaleString('en-US');
  const maxQty = id => (!id || left(id) === 0) ? 4 : Math.min(4, left(id));
  function current() {
    const tier = tierVal(), t = tiers[tier];
    const waitlist = !!t && left(tier) === 0;
    const qty = Math.max(1, Math.min(4, parseInt(F.qty.value, 10) || 1));
    return { tier, t, waitlist, qty, day: dayVal(), total: t && !waitlist ? t.price * qty : 0 };
  }
  const daysText = (tier, day) => tier === 'day' ? (day ? EVENT.days[day].label : 'Pick a day') : 'Friday and Saturday';

  function syncForm() {
    const s = current();
    $('#fs-day').hidden = s.tier !== 'day';
    const mx = maxQty(s.tier);
    F.qty.max = mx;
    $('#h-qty').textContent = s.waitlist ? 'Up to 4 places on the waitlist.' : mx < 4 ? `Only ${mx} left on this pass.` : 'Up to 4 per RSVP.';
    $('#submit-label').textContent = s.waitlist ? 'Join the waitlist' : 'Reserve my spot';
    if (!s.t) {
      $('#sum-pass').textContent = 'Choose a pass';
      ['#sum-days', '#sum-total'].forEach(q => { $(q).textContent = '–'; });
      $('#sum-qty').textContent = s.qty;
      $('#sum-avail').textContent = '';
      $('#sum-inline').textContent = 'Choose a pass to see your total';
      return;
    }
    const a = avail(s.tier);
    const totalText = s.waitlist ? 'Nothing to pay yet' : money(s.total);
    $('#sum-pass').textContent = s.t.name;
    $('#sum-days').textContent = daysText(s.tier, s.day);
    $('#sum-qty').textContent = s.qty;
    $('#sum-total').textContent = totalText;
    $('#sum-avail').textContent = a.text;
    $('#sum-avail').className = 'sum-avail ' + a.cls;
    $('#sum-inline').textContent = `${s.t.name} × ${s.qty}: ${totalText}` + (s.total ? ', pay later' : '');
  }

  const rules = {
    name: () => F.name.value.trim().length >= 2 || 'Enter your full name.',
    email: () => {
      const v = F.email.value.trim();
      if (!v) return 'Enter your email so we can send your ticket.';
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || 'That email doesn’t look right. Check for typos.';
    },
    tier: () => !!tierVal() || 'Choose a pass.',
    day: () => tierVal() !== 'day' || !!dayVal() || 'Choose which day you’re coming.',
    qty: () => {
      const n = Number(F.qty.value), s = current();
      if (!Number.isInteger(n) || n < 1) return 'Choose at least 1 ticket.';
      if (n > 4) return 'Up to 4 tickets per RSVP.';
      if (s.t && !s.waitlist && n > left(s.tier)) return `Only ${left(s.tier)} left on this pass.`;
      return true;
    },
    coc: () => F.coc.checked || 'Please agree to the code of conduct.'
  };
  const control = { name: F.name, email: F.email, tier: $('#fs-tier'), day: $('#fs-day'), qty: F.qty, coc: F.coc };
  const touched = new Set();
  function check(key) {
    const res = rules[key]();
    const ok = res === true;
    $('#e-' + key).textContent = ok ? '' : res;
    if (ok) control[key].removeAttribute('aria-invalid');
    else control[key].setAttribute('aria-invalid', 'true');
    return ok;
  }
  const focusTarget = key => key === 'tier' ? form.querySelector('[name=tier]:checked') || $('#t-day') : key === 'day' ? $('#d-fri') : control[key];

  function saveDraft() {
    store.set(KEY.draft, {
      name: F.name.value, email: F.email.value, tier: tierVal(), day: dayVal(), qty: F.qty.value,
      ws: $$('[name=ws]:checked', form).map(c => c.value), needs: F.needs.value, coc: F.coc.checked
    });
  }
  function restoreDraft() {
    const d = store.get(KEY.draft, null);
    if (!d || typeof d !== 'object') return;
    if (typeof d.name === 'string') F.name.value = d.name;
    if (typeof d.email === 'string') F.email.value = d.email;
    if (d.tier && tiers[d.tier]) $('#t-' + d.tier).checked = true;
    if (d.day === 'fri' || d.day === 'sat') $('#d-' + d.day).checked = true;
    if (d.qty) F.qty.value = Math.max(1, Math.min(4, parseInt(d.qty, 10) || 1));
    if (Array.isArray(d.ws)) $$('[name=ws]', form).forEach(c => { c.checked = d.ws.includes(c.value); });
    if (typeof d.needs === 'string') F.needs.value = d.needs;
    F.coc.checked = !!d.coc;
  }

  form.addEventListener('input', e => {
    const key = e.target.name === 'ws' || e.target.name === 'needs' ? '' : e.target.name;
    if (e.target.name === 'tier') ['tier', 'day', 'qty'].forEach(k => touched.has(k) && check(k));
    else if (key && touched.has(key)) check(key);
    syncForm();
    saveDraft();
  });
  form.addEventListener('change', e => {
    if (e.target.name === 'qty') F.qty.value = Math.max(1, Math.min(Number(F.qty.max) || 4, parseInt(F.qty.value, 10) || 1));
    syncForm();
    saveDraft();
  });
  [F.name, F.email, F.qty].forEach(el => el.addEventListener('blur', () => {
    if (el.value.trim()) { touched.add(el.name); check(el.name); }
  }));
  $$('[data-step]', form).forEach(b => b.addEventListener('click', () => {
    const mx = Number(F.qty.max) || 4;
    F.qty.value = Math.max(1, Math.min(mx, (parseInt(F.qty.value, 10) || 1) + Number(b.dataset.step)));
    touched.add('qty');
    check('qty');
    syncForm();
    saveDraft();
  }));

  // Swap this for a real request, e.g. fetch('/api/rsvp', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(rec) }).
  const sendRSVP = rec => new Promise(resolve => setTimeout(() => resolve(rec), 900));
  const makeCode = () => 'OP27-' + Array.from({ length: 4 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 31)]).join('');

  function busy(on) {
    submitBtn.disabled = on;
    submitBtn.innerHTML = on ? '<i class="spin" aria-hidden="true"></i><span id="submit-label">Reserving…</span>' : '<span id="submit-label">Reserve my spot</span>';
    if (!on) syncForm();
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const keys = Object.keys(rules);
    keys.forEach(k => touched.add(k));
    const bad = keys.filter(k => !check(k));
    if (bad.length) {
      status.className = 'form-status';
      status.textContent = `Please fix ${bad.length === 1 ? 'the highlighted field' : `${bad.length} highlighted fields`} to continue.`;
      focusTarget(bad[0]).focus();
      return;
    }
    status.textContent = '';
    const s = current();
    const rec = {
      code: makeCode(), name: F.name.value.trim(), email: F.email.value.trim(), tier: s.tier, qty: s.qty,
      day: s.tier === 'day' ? s.day : '', waitlist: s.waitlist, total: s.total,
      workshops: $$('[name=ws]:checked', form).map(c => c.value), needs: F.needs.value.trim(), at: Date.now()
    };
    if (rec.waitlist) rec.position = WAITLIST_AHEAD + rsvps.filter(r => r.waitlist && r.tier === rec.tier).length + 1;
    busy(true);
    try {
      await sendRSVP(rec);
    } catch {
      busy(false);
      status.className = 'form-status';
      status.textContent = 'We couldn’t save your RSVP. Check your connection and try again.';
      return;
    }
    rsvps.push(rec);
    store.set(KEY.rsvps, rsvps);
    store.del(KEY.draft);
    busy(false);
    renderCapacity();
    showDone(rec, true);
  });

  /* ---------- Confirmation ---------- */
  const WS_NAMES = { riso: 'Misregistration on Purpose', code: 'Creative code from zero', type: 'Type That Listens' };
  const span = rec => rec.tier === 'day' ? EVENT.days[rec.day] : { start: EVENT.start, end: EVENT.end };
  const utc = d => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
  function gcalLink(rec, t) {
    const { start, end } = span(rec);
    const q = new URLSearchParams({
      action: 'TEMPLATE', text: `${EVENT.name}: ${t.name}`, dates: `${utc(start)}/${utc(end)}`,
      details: `Confirmation ${rec.code}. ${plural(rec.qty, t.name)}.`, location: EVENT.venue
    });
    return 'https://calendar.google.com/calendar/render?' + q;
  }
  function icsURL(rec, t) {
    const { start, end } = span(rec);
    const txt = s => s.replace(/[\\,;]/g, m => '\\' + m);
    const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Overprint 27//RSVP//EN', 'BEGIN:VEVENT',
      `UID:${rec.code}@overprint.example`, `DTSTAMP:${utc(new Date())}`, `DTSTART:${utc(start)}`, `DTEND:${utc(end)}`,
      `SUMMARY:${txt(`${EVENT.name}: ${t.name}`)}`, `LOCATION:${txt(EVENT.venue)}`,
      `DESCRIPTION:${txt(`Confirmation ${rec.code}. ${plural(rec.qty, t.name)}.`)}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    return URL.createObjectURL(new Blob([body], { type: 'text/calendar' }));
  }
  function barcode(code) {
    let x = 0, bars = '';
    for (const ch of code + code) {
      const n = ch.charCodeAt(0);
      for (let b = 0; b < 4; b++) {
        const w = 1 + ((n >> b) & 1) * 2;
        if ((n + b) % 3) bars += `<rect x="${x}" y="0" width="${w}" height="60"/>`;
        x += w + 1.5;
      }
    }
    return `<svg class="barcode" viewBox="0 0 ${x} 60" preserveAspectRatio="none" aria-hidden="true" focusable="false"><g fill="#1b1a1f">${bars}</g></svg>`;
  }

  function showDone(rec, celebrate) {
    const t = tiers[rec.tier];
    if (!t) return;
    const first = rec.name.split(/\s+/)[0];
    const passes = plural(rec.qty, t.name);
    const hold = new Date(rec.at + 48 * 3600e3).toLocaleString('en-US', { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }).replace(/\s([AP])M$/, (m, x) => ` ${x.toLowerCase()}m`);
    let head, lede, totalText;
    if (rec.waitlist) {
      head = `You’re on the waitlist, ${first}.`;
      lede = `You’re number ${rec.position} in line for the ${t.name}. If ${rec.qty === 1 ? 'a place opens' : 'places open'} up, we’ll hold ${rec.qty === 1 ? 'it' : 'them'} for 48 hours and email <b>${esc(rec.email)}</b>.`;
      totalText = 'Nothing to pay yet';
    } else if (rec.total === 0) {
      head = `You’re in, ${first}.`;
      lede = `Your ${passes} ${rec.qty === 1 ? 'is' : 'are'} confirmed. There’s nothing to pay. Bring your student ID to the door.`;
      totalText = 'Free';
    } else {
      head = `You’re in, ${first}.`;
      lede = `We’re holding ${passes} for you until ${esc(hold)}. Your ticket and payment link are on their way to <b>${esc(rec.email)}</b>.`;
      totalText = money(rec.total);
    }
    const facts = [
      ['Pass', t.name], ['Days', daysText(rec.tier, rec.day)], [rec.waitlist ? 'Places' : 'Tickets', String(rec.qty)], ['Total', totalText]
    ];
    if (rec.workshops?.length) facts.push(['Workshop requests', rec.workshops.map(w => WS_NAMES[w] || w).join(', ')]);
    const calendar = rec.waitlist ? '' : `
        <a class="btn btn-ink" href="${esc(gcalLink(rec, t))}" target="_blank" rel="noopener">Add to Google Calendar</a>
        ${framed ? '' : `<a class="btn btn-line" href="${icsURL(rec, t)}" download="overprint-27.ics">Download .ics</a>`}`;
    done.innerHTML = `
      <div class="ticket">
        <div class="ticket-main">
          <p>${rec.waitlist ? 'Waitlist confirmed' : 'Reservation confirmed'}</p>
          <h3 tabindex="-1">${esc(head)}</h3>
          <p class="ticket-lede">${lede}</p>
          <dl class="ticket-facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        </div>
        <div class="ticket-stub${rec.waitlist ? ' wait' : ''}">
          <div><p>Confirmation<span class="code">${esc(rec.code)}</span></p><p class="admit">${rec.waitlist ? `Waitlist, number ${rec.position}` : `Admit ${rec.qty}`}</p></div>
          ${barcode(rec.code)}
        </div>
      </div>
      <div class="done-actions">${calendar}
        <button type="button" class="btn btn-line" id="copy">Copy details</button>
      </div>
      <p class="done-more">
        <button type="button" class="link-btn" id="again">Make another RSVP</button>
        <button type="button" class="link-btn danger" id="cancel">Cancel this ${rec.waitlist ? 'waitlist place' : 'reservation'}</button>
      </p>`;
    form.hidden = true;
    done.hidden = false;
    section.classList.add('is-done');

    $('#copy', done).addEventListener('click', async e => {
      const btn = e.currentTarget;
      const text = [`${EVENT.name}: ${passes}${rec.waitlist ? ' (waitlist)' : ''}`, daysText(rec.tier, rec.day), EVENT.venue, `Confirmation ${rec.code}`].join('\n');
      try { await navigator.clipboard.writeText(text); btn.textContent = 'Copied'; }
      catch { btn.textContent = 'Copy blocked by the browser'; }
      setTimeout(() => { btn.textContent = 'Copy details'; }, 2200);
    });
    $('#again', done).addEventListener('click', () => showForm(true));
    const cancel = $('#cancel', done);
    let armed = 0;
    cancel.addEventListener('click', () => {
      if (!armed) {
        cancel.textContent = 'Click again to confirm cancelling';
        armed = setTimeout(() => { armed = 0; cancel.textContent = `Cancel this ${rec.waitlist ? 'waitlist place' : 'reservation'}`; }, 4000);
        return;
      }
      clearTimeout(armed);
      rsvps = rsvps.filter(r => r.code !== rec.code);
      store.set(KEY.rsvps, rsvps);
      renderCapacity();
      showForm(false);
      status.className = 'form-status ok';
      status.textContent = `${rec.waitlist ? 'Waitlist place' : 'Reservation'} ${rec.code} is cancelled. Your spot has gone back on sale.`;
    });

    if (celebrate) {
      section.scrollIntoView({ block: 'start', behavior: reduced.matches ? 'auto' : 'smooth' });
      const h = $('h3', done);
      h.focus({ preventScroll: true });
      setTimeout(() => confetti(h), reduced.matches ? 0 : 250);
    }
  }

  function showForm(fresh) {
    done.hidden = true;
    done.innerHTML = '';
    form.hidden = false;
    section.classList.remove('is-done');
    if (fresh) {
      form.reset();
      touched.clear();
      Object.keys(rules).forEach(k => { $('#e-' + k).textContent = ''; control[k].removeAttribute('aria-invalid'); });
      status.textContent = '';
    }
    syncForm();
    F.name.focus({ preventScroll: true });
  }

  // Pass cards pre-select the pass in the form.
  $$('[data-pick]').forEach(b => b.addEventListener('click', () => {
    if (form.hidden) showForm(true);
    $('#t-' + b.dataset.pick).checked = true;
    touched.delete('tier');
    check('tier');
    syncForm();
    saveDraft();
    section.scrollIntoView({ block: 'start', behavior: reduced.matches ? 'auto' : 'smooth' });
    F.name.focus({ preventScroll: true });
  }));

  // Footer link to the code of conduct opens it.
  $$('a[href="#conduct"]').forEach(a => a.addEventListener('click', () => {
    if (form.hidden) showForm(false);
    $('#conduct').open = true;
  }));

  /* ---------- Confetti: riso-ink paper scraps ---------- */
  function confetti(from) {
    if (reduced.matches) return;
    const cv = document.createElement('canvas');
    cv.className = 'confetti';
    cv.setAttribute('aria-hidden', 'true');
    document.body.append(cv);
    const dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    const ctx = cv.getContext('2d');
    ctx.scale(dpr, dpr);
    const box = from.getBoundingClientRect();
    const ox = Math.min(W - 40, box.left + Math.min(box.width, 420) / 2), oy = Math.max(60, Math.min(H * .6, box.top));
    const cols = ['#ff48b0', '#ffe800', '#0078bf', '#ff6c2f'];
    const P = Array.from({ length: 150 }, () => ({
      x: ox, y: oy, vx: (Math.random() - .5) * 16, vy: -Math.random() * 13 - 4, s: 7 + Math.random() * 8,
      a: Math.random() * 6.28, va: (Math.random() - .5) * .3, c: cols[Math.floor(Math.random() * 4)], round: Math.random() < .3
    }));
    const t0 = performance.now(), life = 2300;
    (function frame(now) {
      const el = now - t0;
      ctx.clearRect(0, 0, W, H);
      ctx.globalAlpha = Math.max(0, 1 - Math.max(0, el - 1300) / 1000);
      for (const p of P) {
        p.vy += .36; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.a += p.va;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.a);
        ctx.fillStyle = p.c;
        if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.s / 2, 0, Math.PI * 2); ctx.fill(); }
        else ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
        ctx.restore();
      }
      if (el < life) requestAnimationFrame(frame); else cv.remove();
    })(t0);
  }

  /* ---------- Start ---------- */
  const last = rsvps[rsvps.length - 1];
  if (last && tiers[last.tier]) showDone(last, false);
  else restoreDraft();
  syncForm();
}
