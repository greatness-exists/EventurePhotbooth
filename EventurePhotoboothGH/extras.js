(() => {
  'use strict';

  /* ============ CONFIG: edit these ============ */
  const CONFIG = {
    whatsappNumber: '233123456789',          // country code + number, digits only
    email: 'hello@eventurephotobooth.com',
    minLeadDays: 2,                          // earliest bookable date = today + this
    monthsAhead: 18,                         // how far ahead the calendar goes
    cooldownMs: 30000,                       // wait between sends (anti-spam)
    introOncePerSession: false               // true = only show it once per browser tab
  };

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = typeof gsap !== 'undefined';
  const hasST = hasGsap && typeof ScrollTrigger !== 'undefined';

  /* script.js waits for this event before starting the page animations */
  let readyFired = false;
  const fireReady = () => {
    if (readyFired) return;
    readyFired = true;
    document.documentElement.classList.add('is-ready');
    window.dispatchEvent(new Event('eventure:ready'));
  };

  /* ======================
     0. TYPOGRAPHY: split "Moment" into letters for the shimmer/bob effect
     ====================== */
  function initTypography() {
    const word = $('.hero-line-2');
    if (!word || word.dataset.split) return;
    const text = word.textContent.trim();
    word.dataset.split = '1';
    word.setAttribute('aria-label', text);
    word.replaceChildren();
    [...text].forEach((ch, i) => {
      const s = document.createElement('span');
      s.className = 'ch';
      s.setAttribute('aria-hidden', 'true');
      s.style.setProperty('--i', String(i));
      s.textContent = ch;
      word.appendChild(s);
    });
  }

  /* ======================
     1. "SAY CHEESE" LOADER
     ====================== */
  function initLoader() {
    const loader = $('#loader');
    const flash = $('#flash');
    if (!loader) return fireReady();

    // No GSAP (CDN blocked/offline): never leave the visitor stuck behind the loader
    if (!hasGsap) {
      loader.remove();
      return fireReady();
    }

    let seen = false;
    try { seen = CONFIG.introOncePerSession && sessionStorage.getItem('ev_intro') === '1'; } catch (e) {}
    if (seen) {
      loader.remove();
      return fireReady();
    }
    try { sessionStorage.setItem('ev_intro', '1'); } catch (e) {}

    const count = $('#loader-count');
    const label = $('#loader-text');
    let finished = false;
    let animationDone = false;
    let pageLoaded = document.readyState === 'complete';

    // Leave only when the countdown has finished AND the page has loaded (max wait: 10s)
    const tryFinish = () => { if (animationDone && pageLoaded) finish(); };
    if (!pageLoaded) {
      window.addEventListener('load', () => { pageLoaded = true; tryFinish(); }, { once: true });
      setTimeout(() => { pageLoaded = true; tryFinish(); }, 10000);
    }

    const finish = () => {
      if (finished) return;
      finished = true;
      tl.kill();
      gsap.set(flash, { opacity: 0 });
      gsap.delayedCall(reduceMotion ? 0.1 : 0.35, fireReady);
      gsap.to(loader, reduceMotion
        ? { opacity: 0, duration: 0.5, onComplete: () => loader.remove() }
        : { yPercent: -100, duration: 0.8, ease: 'power3.inOut', onComplete: () => loader.remove() });
    };

    const STEP = 0.8; // seconds per number (raise for a longer intro)
    const tl = gsap.timeline({ onComplete: () => { animationDone = true; tryFinish(); } });
    if (!reduceMotion) gsap.from('.loader-camera', { scale: 0.6, opacity: 0, duration: 0.5, ease: 'back.out(2)' });

    [3, 2, 1].forEach((n, i) => {
      const t = 0.5 + i * STEP;
      tl.call(() => { count.textContent = String(n); }, null, t);
      if (reduceMotion) tl.fromTo(count, { opacity: 0 }, { opacity: 1, duration: 0.3 }, t);
      else tl.fromTo(count, { scale: 1.8, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.45, ease: 'back.out(2)' }, t);
    });

    const shot = 0.5 + 3 * STEP;
    tl.call(() => { count.textContent = '😁'; label.textContent = 'Click! 📸'; }, null, shot);
    if (!reduceMotion) {
      tl.fromTo(count, { scale: 0.6 }, { scale: 1.15, duration: 0.3, ease: 'back.out(3)' }, shot)
        .to(flash, { opacity: 1, duration: 0.06 }, shot)
        .to(flash, { opacity: 0, duration: 0.5, ease: 'power2.out' }, shot + 0.06);
    }
    tl.to({}, { duration: 0.8 }); // hold the smile before the curtain lifts

    const skip = $('.loader-skip', loader);
    if (skip) skip.addEventListener('click', finish);
  }

  /* ======================
     2. SCROLL FEATURES
     ====================== */
  function initScroll() {
    const nav = $('.glass-nav');

    // Back-to-top button
    const topBtn = document.createElement('button');
    topBtn.type = 'button';
    topBtn.className = 'to-top';
    topBtn.setAttribute('aria-label', 'Back to top');
    topBtn.textContent = '↑';
    document.body.appendChild(topBtn);
    topBtn.addEventListener('click', () =>
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })
    );

    // Camera flash when someone clicks a booking button
    const flash = $('#flash');
    if (hasGsap && !reduceMotion && flash) {
      $$('.nav-cta, .btn-cta, [data-package]').forEach(el =>
        el.addEventListener('click', () =>
          gsap.fromTo(flash, { opacity: 0.7 }, { opacity: 0, duration: 0.45, ease: 'power2.out' })
        )
      );
    }

    if (!hasST) {
      window.addEventListener('scroll', () => {
        topBtn.classList.toggle('show', window.scrollY > 600);
        if (nav) nav.classList.toggle('scrolled', window.scrollY > 80);
      }, { passive: true });
      return;
    }

    // Reading-progress bar
    const bar = $('#scroll-progress');
    if (bar) {
      gsap.to(bar, { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });
    }

    // Nav shrinks/darkens after scrolling (the .scrolled CSS already existed)
    ScrollTrigger.create({
      start: 80, end: 'max',
      onToggle: self => { if (nav) nav.classList.toggle('scrolled', self.isActive); }
    });

    // Back-to-top visibility
    ScrollTrigger.create({
      start: 600, end: 'max',
      onToggle: self => topBtn.classList.toggle('show', self.isActive)
    });

    // Highlight the current section in the nav
    $$('section[id]').forEach(sec => {
      const links = $$(`.nav-link[href="#${sec.id}"]`);
      if (!links.length) return;
      ScrollTrigger.create({
        trigger: sec, start: 'top 50%', end: 'bottom 50%',
        onToggle: self => links.forEach(l => l.classList.toggle('active', self.isActive))
      });
    });

    if (reduceMotion) return;

    // Parallax glows
    gsap.to('.glow-effect-1', { y: 400, x: 100, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: true } });
    gsap.to('.glow-effect-2', { y: -400, x: -100, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: true } });

    // Hero drifts and fades as you scroll away
    gsap.to('.hero-content', {
      y: -80, opacity: 0.2, ease: 'none',
      scrollTrigger: { trigger: '.hero-section', start: 'top top', end: 'bottom top', scrub: true }
    });
    gsap.to('.carousel-3d', {
      y: 80, ease: 'none',
      scrollTrigger: { trigger: '.hero-section', start: 'top top', end: 'bottom top', scrub: true }
    });

    // Prices count up when they scroll into view
    $$('.price').forEach(el => {
      const m = el.textContent.trim().match(/^(\D*)([\d,]+)(.*)$/);
      if (!m) return;
      const target = parseInt(m[2].replace(/,/g, ''), 10);
      const state = { v: 0 };
      ScrollTrigger.create({
        trigger: el, start: 'top 90%', once: true,
        onEnter: () => gsap.to(state, {
          v: target, duration: 1.4, ease: 'power2.out',
          onUpdate: () => { el.textContent = m[1] + Math.round(state.v).toLocaleString('en-US') + m[3]; }
        })
      });
    });
  }

  /* ======================
     3. BOOKING
     ====================== */
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const startOfDay = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const prettyDate = d => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

  const clean = (v, max, multiline = false) => {
    let s = String(v == null ? '' : v).normalize('NFKC');
    s = multiline
      ? s.replace(/[^\S\n]+/g, ' ').replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, '')
      : s.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ');
    return s.trim().slice(0, max);
  };

  const normalizePhone = raw => {
    const s = String(raw).replace(/[\s\-().]/g, '');
    if (/^0\d{9}$/.test(s)) return '+233' + s.slice(1);
    if (/^\+233\d{9}$/.test(s)) return s;
    if (/^233\d{9}$/.test(s)) return '+' + s;
    if (/^\+\d{8,15}$/.test(s)) return s;
    return null;
  };

  function openLink(url, newTab) {
    const a = document.createElement('a');
    a.href = url;
    if (newTab) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function initBooking() {
    const form = $('#booking-form');
    if (!form) return;

    const grid = $('#cal-grid');
    const title = $('#cal-title');
    const prev = $('#cal-prev');
    const next = $('#cal-next');
    const note = $('#cal-note');
    const dateInput = $('#f-date');
    const statusEl = $('#form-status');

    const today = startOfDay(new Date());
    const earliest = new Date(today);
    earliest.setDate(earliest.getDate() + CONFIG.minLeadDays);
    const minView = new Date(today.getFullYear(), today.getMonth(), 1);
    const maxView = new Date(today.getFullYear(), today.getMonth() + CONFIG.monthsAhead, 1);
    let view = new Date(earliest.getFullYear(), earliest.getMonth(), 1);

    let booked = new Set();
    let selected = null; // 'YYYY-MM-DD'

    function render(focusSelected = false) {
      grid.replaceChildren();
      title.textContent = view.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
      prev.disabled = view <= minView;
      next.disabled = view >= maxView;

      const first = new Date(view.getFullYear(), view.getMonth(), 1);
      const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();

      for (let i = 0; i < first.getDay(); i++) {
        const e = document.createElement('span');
        e.className = 'cal-empty';
        grid.appendChild(e);
      }

      for (let d = 1; d <= days; d++) {
        const date = new Date(view.getFullYear(), view.getMonth(), d);
        const key = iso(date);
        const label = date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cal-day';
        btn.textContent = String(d);

        if (booked.has(key)) {
          btn.classList.add('booked');
          btn.disabled = true;
          btn.setAttribute('aria-label', `${label}, booked`);
        } else if (date < earliest) {
          btn.classList.add('past');
          btn.disabled = true;
          btn.setAttribute('aria-label', `${label}, unavailable`);
        } else {
          btn.setAttribute('aria-label', `${label}, available`);
          btn.addEventListener('click', () => selectDate(date));
        }
        if (date.getTime() === today.getTime()) btn.classList.add('today');
        if (selected === key) {
          btn.classList.add('selected');
          btn.setAttribute('aria-pressed', 'true');
        }
        grid.appendChild(btn);
      }
      if (focusSelected) { const s = $('.cal-day.selected', grid); if (s) s.focus(); }
    }

    function selectDate(date) {
      selected = iso(date);
      dateInput.value = prettyDate(date);
      setError('date', '');
      render(true);
    }

    prev.addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); render(); });
    next.addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); render(); });

    // Load booked dates (a static file you edit by hand)
    fetch('availability.json', { cache: 'no-store' })
      .then(r => { if (!r.ok) throw new Error('bad status'); return r.json(); })
      .then(data => {
        const list = data && Array.isArray(data.booked) ? data.booked : [];
        booked = new Set(list.filter(s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s)));
        render();
      })
      .catch(() => {
        note.textContent = "Couldn't load live availability. Pick a date and we'll confirm it with you.";
      });

    render();

    // "Book Now" buttons preselect their package
    const pkgSelect = form.elements.packageName;
    $$('[data-package]').forEach(a =>
      a.addEventListener('click', () => {
        const v = a.dataset.package;
        if ([...pkgSelect.options].some(o => o.value === v)) pkgSelect.value = v;
      })
    );

    /* ---------- validation & sending ---------- */
    const allowed = name => [...form.elements[name].options].map(o => o.value).filter(Boolean);

    function setError(field, msg) {
      const el = $(`#err-${field}`);
      if (el) el.textContent = msg;
      const input = field === 'date' ? dateInput : form.elements[field];
      if (input) {
        if (msg) input.setAttribute('aria-invalid', 'true');
        else input.removeAttribute('aria-invalid');
      }
    }
    const clearErrors = () => ['fullName', 'phone', 'email', 'eventType', 'packageName', 'date', 'venue', 'message']
      .forEach(f => setError(f, ''));

    function setStatus(msg, kind) {
      statusEl.textContent = msg;
      statusEl.className = 'form-status' + (kind ? ' ' + kind : '');
    }

    function validate() {
      clearErrors();
      const errs = {};
      const f = form.elements;
      const data = {
        fullName: clean(f.fullName.value, 80),
        phone: normalizePhone(clean(f.phone.value, 25)),
        email: clean(f.email.value, 120),
        eventType: f.eventType.value,
        packageName: f.packageName.value,
        venue: clean(f.venue.value, 120),
        message: clean(f.message.value, 500, true)
      };

      if (data.fullName.length < 2) errs.fullName = 'Please enter your name.';
      if (!data.phone) errs.phone = 'Enter a valid phone number, e.g. 024 123 4567.';
      if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) errs.email = 'That email looks wrong.';
      if (!allowed('eventType').includes(data.eventType)) errs.eventType = 'Choose an event type.';
      if (!allowed('packageName').includes(data.packageName)) errs.packageName = 'Choose a package.';
      if (!selected) errs.date = 'Pick a date on the calendar.';
      else {
        const d = new Date(selected + 'T00:00:00');
        if (booked.has(selected) || d < earliest) errs.date = 'That date is not available. Pick another.';
      }
      if (data.venue.length < 2) errs.venue = 'Where is the event?';

      Object.entries(errs).forEach(([k, v]) => setError(k, v));
      const firstBad = Object.keys(errs)[0];
      return { data, ok: !firstBad, firstBad };
    }

    function cooldownLeft() {
      try {
        const t = Number(localStorage.getItem('ev_last_send')) || 0;
        return Math.max(0, CONFIG.cooldownMs - (Date.now() - t));
      } catch (e) { return 0; }
    }

    function send(channel) {
      setStatus('', '');
      // Honeypot: real people never fill this hidden field
      if (form.elements.website.value) { setStatus('Thanks! We will be in touch.', 'ok'); return; }

      const { data, ok, firstBad } = validate();
      if (!ok) {
        setStatus('Please fix the highlighted fields.', 'err');
        const target = firstBad === 'date' ? dateInput : form.elements[firstBad];
        if (target) target.focus();
        return;
      }

      const wait = cooldownLeft();
      if (wait > 0) { setStatus(`Please wait ${Math.ceil(wait / 1000)}s before sending again.`, 'err'); return; }
      try { localStorage.setItem('ev_last_send', String(Date.now())); } catch (e) {}

      const lines = [
        "Hello Eventure Photobooths GH! I'd like to book a photobooth.",
        '',
        `Name: ${data.fullName}`,
        `Phone: ${data.phone}`,
        data.email ? `Email: ${data.email}` : null,
        `Event: ${data.eventType}`,
        `Package: ${data.packageName}`,
        `Date: ${prettyDate(new Date(selected + 'T00:00:00'))} (${selected})`,
        `Venue: ${data.venue}`,
        data.message ? `Notes: ${data.message}` : null
      ].filter(l => l !== null);
      const text = lines.join('\n');

      if (channel === 'email') {
        const subject = encodeURIComponent(`Booking request: ${data.eventType} on ${selected}`);
        const body = encodeURIComponent(text.replace(/\n/g, '\r\n'));
        openLink(`mailto:${CONFIG.email}?subject=${subject}&body=${body}`, false);
        setStatus('Opening your email app. Your date is not confirmed until we reply.', 'ok');
      } else {
        openLink(`https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(text)}`, true);
        setStatus('Opening WhatsApp. Your date is not confirmed until we reply.', 'ok');
      }
    }

    // Clear a field's error as soon as the person edits it
    ['fullName', 'phone', 'email', 'eventType', 'packageName', 'venue', 'message'].forEach(name => {
      const el = form.elements[name];
      const clear = () => setError(name, '');
      el.addEventListener('input', clear);
      el.addEventListener('change', clear);
    });

    form.addEventListener('submit', e => { e.preventDefault(); send('whatsapp'); });
    $('#send-email').addEventListener('click', () => send('email'));
  }

  /* ======================
     START
     ====================== */
  initTypography();
  initLoader();
  initScroll();
  initBooking();
})();