/* =====================================================================
   app.js — منطق العرض والتفاعل
   لا حاجة لتعديل هذا الملف عند إضافة أعمال أو سنوات؛ يكفي تعديل data.js
   © أسماء حمدان محمد الخديدي — جميع حقوق التصميم والهندسة والتطوير محفوظة
   ===================================================================== */
(function () {
  'use strict';

  const DATA = window.PORTFOLIO_DATA;
  if (!DATA) {
    document.body.insertAdjacentHTML('afterbegin',
      '<p style="padding:1.5rem;margin:0;background:#FEF3F2;color:#B42318;font-family:sans-serif">' +
      'تعذّر قراءة ملف البيانات data.js — غالباً بسبب فاصلة أو قوس ناقص. افتحي أدوات المطوّر (F12) لمعرفة السطر.</p>');
    return;
  }

  /* ───────── أدوات مساعدة ───────── */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
  const num = (n) => Number(n || 0).toLocaleString('en-US');
  const norm = (s) => String(s ?? '').toLowerCase()
    .replace(/[ً-ْـ]/g, '')        // التشكيل والتطويل
    .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
  const paras = (text) => String(text || '').split(/\n+/).filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join('');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const ICONS = {
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18v12H3zM3 7l9 6 9-6"/></svg>',
    award: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9" r="6"/><path d="M8.5 14 7 22l5-3 5 3-1.5-8"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
    copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h10"/></svg>'
  };

  /* ───────── تهيئة البيانات ───────── */
  const profile = DATA.profile || {};
  const works = (DATA.works || []).filter((w) => w && w.id && w.title && !w.hidden)
    .map((w) => ({ ...w, year: String(w.year || '').trim() }));
  const certs = DATA.certifications || [];
  const pd = DATA.professionalDevelopment || { records: [] };
  const pdRecords = (pd.records || []).map((r) => ({ ...r, year: String(r.year) }));
  const pdUnit = pd.unit || 'ساعة';
  const totalPD = pdRecords.reduce((s, r) => s + (Number(r.hours) || 0), 0);
  const domains = DATA.domains || [];
  const types = DATA.workTypes || [];
  const evalItems = DATA.evaluationItems || [];
  const strategies = DATA.strategies || [];
  const domainMap = new Map(domains.map((d) => [d.id, d]));
  const typeMap = new Map(types.map((t) => [t.id, t]));
  const evalMap = new Map(evalItems.map((e) => [e.id, e]));
  const workMap = new Map(works.map((w) => [w.id, w]));

  const yearsAll = (() => {
    const set = new Set((DATA.years || []).map((y) => String(y.id)));
    works.forEach((w) => w.year && set.add(w.year));
    pdRecords.forEach((r) => set.add(r.year));
    return [...set].filter(Boolean).sort((a, b) => Number(b) - Number(a));
  })();
  const CUR_YEAR = yearsAll[0];
  const isCur = (w) => !w || w.year === CUR_YEAR;
  const curWorks = works.filter(isCur);
  const yearInfo = (id) => (DATA.years || []).find((y) => String(y.id) === String(id)) || { id, label: `${id} هـ` };
  const yearLabel = (id) => yearInfo(id).label || `${id} هـ`;
  const pdForYear = (id) => pdRecords.filter((r) => r.year === String(id)).reduce((s, r) => s + (Number(r.hours) || 0), 0);

  const assetPath = (w, file) => {
    if (!file) return '';
    if (/^(https?:|data:)/.test(file) || file.includes('/')) return file;
    return `assets/${encodeURIComponent(w.year)}/${encodeURIComponent(file)}`;
  };

  /* ───────── حالة العرض ───────── */
  const VIEWS = ['impact', 'strategies', 'performance', 'archive'];
  const FILTER_VIEWS = ['impact', 'archive'];
  const state = { view: 'impact', year: 'all', domain: 'all', query: '' };

  const sortWorks = (a, b) =>
    (Number(b.year) - Number(a.year)) || (Number(!!b.featured) - Number(!!a.featured)) ||
    (works.indexOf(a) - works.indexOf(b));

  function matches(w, ignoreDomain) {
    if (state.year !== 'all' && w.year !== state.year) return false;
    if (!ignoreDomain && state.domain !== 'all' && w.domain !== state.domain) return false;
    if (state.query) {
      const hay = norm([
        w.title, w.subtitle, w.challenge, w.solution, w.sustainability,
        (w.tags || []).join(' '), (w.tech || []).join(' '),
        domainMap.get(w.domain)?.label, typeMap.get(w.type)?.label,
        (w.kpis || []).map((k) => `${k.value} ${k.label}`).join(' ')
      ].join(' '));
      if (!norm(state.query).split(/\s+/).filter(Boolean).every((t) => hay.includes(t))) return false;
    }
    return true;
  }
  const filtered = () => works.filter((w) => matches(w)).sort(sortWorks);
  const isFiltering = () => state.year !== 'all' || state.domain !== 'all' || !!state.query;

  /* ───────── مكوّنات العرض ───────── */
  function mediaHTML(w, file, emptyText) {
    if (!file) return `<div class="media is-empty" data-empty="${esc(emptyText || '')}"></div>`;
    return `<div class="media"><img src="${esc(assetPath(w, file))}" alt="لقطة من ${esc(w.title)}" loading="lazy" decoding="async" data-fallback="${esc(emptyText || '')}"></div>`;
  }

  /* ───────── المستعرض المتحرك (Slider) ─────────
     mode: 'card' شرائح تلقائية بنقاط فقط | 'full' أزرار + نقاط + فتح العارض */
  function sliderHTML(w, files, mode, emptyText) {
    const imgs = (files || []).filter(Boolean);
    if (!imgs.length) return `<div class="media is-empty" data-empty="${esc(emptyText || '')}"></div>`;
    const multi = imgs.length > 1;
    const slides = imgs.map((f, i) => {
      const src = esc(assetPath(w, f));
      const cap = `${esc(w.title)} — ${i + 1}/${imgs.length}`;
      return `<figure class="slide${i === 0 ? ' is-active' : ''}" data-index="${i}" ${i ? 'aria-hidden="true"' : ''}>
        <img class="slide-bg" src="${src}" alt="" aria-hidden="true" loading="lazy" decoding="async">
        <img class="slide-fg" src="${src}" alt="لقطة ${i + 1} من ${esc(w.title)}" loading="${i ? 'lazy' : 'eager'}" decoding="async" data-slide-img>
        ${mode === 'full' ? `<button type="button" class="slide-zoom" data-lightbox-work="${esc(w.id)}" data-lightbox-index="${i}" aria-label="تكبير ${cap}"></button>` : ''}
      </figure>`;
    }).join('');
    const controls = multi ? `
      ${mode === 'full' ? `<button type="button" class="slider-btn slider-prev" data-slide-step="-1" aria-label="الصورة السابقة">${ICONS.prev}</button>
      <button type="button" class="slider-btn slider-next" data-slide-step="1" aria-label="الصورة التالية">${ICONS.next}</button>` : ''}
      <div class="slider-dots" role="tablist" aria-label="الصور">${imgs.map((_, i) =>
        `<button type="button" role="tab" class="dot${i === 0 ? ' is-active' : ''}" data-slide-to="${i}" aria-label="الصورة ${i + 1}" aria-selected="${i === 0}"></button>`).join('')}</div>
      <span class="slider-count" aria-hidden="true"><b>1</b> / ${imgs.length}</span>` : '';
    return `<div class="slider slider-${mode}${multi ? ' is-multi' : ''}" data-slider data-empty="${esc(emptyText || '')}" aria-roledescription="مستعرض صور">
      <div class="slides">${slides}</div>${controls}
      ${multi && mode === 'card' ? '<span class="slider-progress" aria-hidden="true"></span>' : ''}
    </div>`;
  }

  function goToSlide(slider, idx) {
    const slides = $$('.slide', slider);
    if (!slides.length) return;
    const n = slides.length;
    const i = ((idx % n) + n) % n;
    slides.forEach((sl, k) => { sl.classList.toggle('is-active', k === i); sl.setAttribute('aria-hidden', String(k !== i)); });
    $$('.dot', slider).forEach((d, k) => { d.classList.toggle('is-active', k === i); d.setAttribute('aria-selected', String(k === i)); });
    const c = $('.slider-count b', slider); if (c) c.textContent = String(i + 1);
    slider.dataset.current = String(i);
    const prog = $('.slider-progress', slider);
    if (prog) { prog.classList.remove('run'); void prog.offsetWidth; prog.classList.add('run'); }
  }

  // تشغيل تلقائي واحد لكل المستعرضات الظاهرة (يتوقف عند المرور أو التركيز أو تقليل الحركة)
  const SLIDE_MS = 4500;
  const visibleSliders = new Set();
  const sliderIO = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    entries.forEach((e) => { e.isIntersecting ? visibleSliders.add(e.target) : visibleSliders.delete(e.target); });
  }, { threshold: 0.35 }) : null;

  function initSliders(root) {
    $$('[data-slider].is-multi:not([data-ready])', root).forEach((sl) => {
      sl.dataset.ready = '1';
      sl.dataset.current = '0';
      if (sliderIO) sliderIO.observe(sl); else visibleSliders.add(sl);
      sl.addEventListener('mouseenter', () => { sl.dataset.paused = '1'; });
      sl.addEventListener('mouseleave', () => { delete sl.dataset.paused; });
      sl.addEventListener('focusin', () => { sl.dataset.paused = '1'; });
      sl.addEventListener('focusout', () => { delete sl.dataset.paused; });
      let x0 = null;
      sl.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; sl.dataset.paused = '1'; }, { passive: true });
      sl.addEventListener('touchend', (e) => {
        if (x0 == null) return;
        const dx = e.changedTouches[0].clientX - x0; x0 = null;
        if (Math.abs(dx) > 40) goToSlide(sl, Number(sl.dataset.current) + (dx < 0 ? -1 : 1)); // RTL
        setTimeout(() => { delete sl.dataset.paused; }, 3000);
      });
      const prog = $('.slider-progress', sl); if (prog && !reducedMotion) prog.classList.add('run');
    });
  }

  if (!reducedMotion) {
    setInterval(() => {
      if (document.hidden) return;
      visibleSliders.forEach((sl) => {
        if (!document.contains(sl)) { visibleSliders.delete(sl); return; }
        if (sl.dataset.paused) return;
        if (sl.closest('[hidden]')) return;
        goToSlide(sl, Number(sl.dataset.current || 0) + 1);
      });
    }, SLIDE_MS);
  }

  function metaHTML(w) {
    const d = domainMap.get(w.domain);
    const t = typeMap.get(w.type);
    return `<div class="meta">
      <span class="badge badge-year">${esc(yearLabel(w.year))}</span>
      ${d ? `<span class="badge badge-domain">${esc(d.label)}</span>` : ''}
      ${t ? `<span class="badge">${esc(t.label)}</span>` : ''}
    </div>`;
  }

  function kpisHTML(kpis, limit) {
    const list = (kpis || []).slice(0, limit || 99);
    if (!list.length) return '';
    return `<div class="kpis">${list.map((k) =>
      `<div class="kpi${k.src ? ' is-verified' : ''}"${k.src ? ` title="المصدر: ${esc(k.src)}"` : ''}><span class="kpi-value">${esc(k.value)}</span><span class="kpi-label">${esc(k.label)}</span>${k.src ? `<span class="kpi-src">${ICONS.check}<span>موثّق · ${esc(k.src)}</span></span>` : ''}</div>`
    ).join('')}</div>`;
  }

  function printDetailsHTML(w) {
    return `<div class="print-only print-details">
      ${w.challenge ? `<p><b>التحدي:</b> ${esc(w.challenge)}</p>` : ''}
      ${w.solution ? `<p><b>الحل:</b> ${esc(w.solution)}</p>` : ''}
      ${w.link ? `<p><b>الرابط:</b> ${esc(w.link)}</p>` : ''}
    </div>`;
  }

  const openBtn = (w, text) =>
    `<button class="open-link" type="button" data-open="${esc(w.id)}" aria-label="${esc(text)}: ${esc(w.title)}">${esc(text)} ${ICONS.arrow}</button>`;

  const headKpi = (w) => {
    const k = w.kpis || [];
    return k[Number.isInteger(w.headlineKpi) ? w.headlineKpi : 0] || k[0] || null;
  };

  // غلاف مصمَّم للأعمال التي لا تتوفر لها لقطات (يعرض المؤشر الأبرز بدل مساحة فارغة)
  function coverHTML(w) {
    const d = domainMap.get(w.domain);
    const t = typeMap.get(w.type);
    return `<div class="cover cover-${esc(w.domain || 'x')}" aria-hidden="true">
      <span class="cover-domain">${esc(yearLabel(w.year))}</span>
      <span class="cover-title">${esc(d ? d.label : '')}</span>
      ${t ? `<span class="cover-label">${esc(t.label)}</span>` : ''}
    </div>`;
  }

  function thumbHTML(w, auto) {
    const imgs = (w.images || []).filter(Boolean);
    if (!imgs.length) return coverHTML(w);
    return auto ? sliderHTML(w, imgs, 'card', '') :
      `<div class="media"><img src="${esc(assetPath(w, imgs[0]))}" alt="" loading="lazy" decoding="async" data-fallback=""></div>`;
  }

  const videosOf = (w) => (w.videos || []).filter(Boolean).map((v) => (typeof v === 'string' ? { src: v } : v));
  const vidBadge = (w) => videosOf(w).length
    ? `<span class="vid-badge"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>${videosOf(w).length > 1 ? `${videosOf(w).length} فيديو` : 'فيديو'}</span>` : '';

  function videosHTML(w) {
    const vids = videosOf(w);
    if (!vids.length) return '';
    return `<div class="w-videos${vids.length > 1 ? ' is-multi' : ''}">${vids.map((v) => `<figure class="w-video">
        <video controls playsinline preload="metadata"${v.poster ? ` poster="${esc(assetPath(w, v.poster))}"` : ''} src="${esc(assetPath(w, v.src))}"></video>
        ${v.caption ? `<figcaption>${esc(v.caption)}</figcaption>` : ''}
      </figure>`).join('')}</div>`;
  }

  function kpiLine(w) {
    const k = headKpi(w);
    if (!k) return '';
    return `<p class="w-kpi${k.src ? ' is-verified' : ''}"><b>${esc(k.value)}</b><span>${esc(k.label)}</span>${k.src ? `<i title="موثّق: ${esc(k.src)}">${ICONS.check}</i>` : ''}</p>`;
  }

  // بطاقة عمل رئيسي
  function caseHTML(w) {
    const d = domainMap.get(w.domain);
    const extra = Math.max(0, (w.kpis || []).length - 1);
    return `<article class="wcard">
      <div class="wcard-media">${thumbHTML(w, true)}${vidBadge(w)}</div>
      <div class="wcard-body">
        <div class="meta"><span class="badge badge-year">${esc(yearLabel(w.year))}</span>${d ? `<span class="badge badge-domain">${esc(d.label)}</span>` : ''}</div>
        <h3 class="wcard-title">${esc(w.title)}</h3>
        ${w.subtitle ? `<p class="wcard-sub">${esc(w.subtitle)}</p>` : ''}
        ${kpiLine(w)}
        ${printDetailsHTML(w)}
        <div class="wcard-foot">
          ${openBtn(w, 'دراسة الحالة')}
          ${extra ? `<span class="more-kpis">+${extra} ${extra > 2 ? 'مؤشرات' : 'مؤشر'}</span>` : ''}
        </div>
      </div>
    </article>`;
  }

  // بطاقة عمل مكمّل (مختصرة)
  function cardHTML(w) {
    const d = domainMap.get(w.domain);
    return `<article class="wcard wcard-sm">
      <div class="wcard-media">${thumbHTML(w, false)}${vidBadge(w)}</div>
      <div class="wcard-body">
        <div class="meta"><span class="badge badge-year">${esc(yearLabel(w.year))}</span>${d ? `<span class="badge badge-domain">${esc(d.label)}</span>` : ''}</div>
        <h3 class="wcard-title">${esc(w.title)}</h3>
        ${kpiLine(w)}
        ${printDetailsHTML(w)}
        <div class="wcard-foot">${openBtn(w, 'التفاصيل')}</div>
      </div>
    </article>`;
  }

  const emptyHTML = (msg) => `<div class="empty">${esc(msg || 'لا توجد أعمال مطابقة للتصفية الحالية.')}</div>`;

  /* ───────── الترويسة والتعريف والتذييل ───────── */
  function renderShell() {
    $('#brand-mark').textContent = profile.initials || '';
    $('#brand-name').textContent = profile.fullName || '';
    $('#brand-rights').textContent = `© تصميم وهندسة وتطوير: ${profile.fullName || ''}`;
    $('#print-header').innerHTML =
      `<strong>${esc(profile.fullName)}</strong><small>${esc(profile.headline)} — الملف المهني التنفيذي والأرشيف السنوي</small>`;

    const c = profile.contact || {};
    const contacts = [
      c.email && `<a class="btn btn-ghost btn-sm" href="mailto:${esc(c.email)}">${ICONS.mail}<span>${esc(c.email)}</span></a>`,
      c.linkedin && `<a class="btn btn-ghost btn-sm" href="${esc(c.linkedin)}" target="_blank" rel="noopener">LinkedIn</a>`,
      c.github && `<a class="btn btn-ghost btn-sm" href="${esc(c.github)}" target="_blank" rel="noopener">GitHub</a>`
    ].filter(Boolean).join('');

    const ev = (profile.evidenceHighlights || []).filter((h) => !h.work || isCur(workMap.get(h.work)));
    const role = (profile.roles || [])[0] || '';
    $('#hero').innerHTML = `<div class="hero-grid">
      <div class="hero-main">
        <p class="eyebrow">الملف المهني التنفيذي</p>
        <h1>${esc(profile.fullName)}</h1>
        ${role ? `<p class="hero-role">${esc(role)}</p>` : ''}
        ${profile.qualification || profile.experience ? `<p class="hero-meta">${[profile.qualification, profile.experience].filter(Boolean).map(esc).join(' · ')}</p>` : ''}
        <p class="hero-headline">${esc(profile.headline)}</p>
        <p class="hero-statement">${esc(profile.statement)}</p>
        <div class="hero-contact">
          <a class="btn btn-primary btn-sm" href="#impact" data-nav="impact">تصفّح الأعمال ${ICONS.arrow}</a>
          <a class="btn btn-ghost btn-sm" href="summary.html">الملخص التنفيذي (صفحة واحدة)</a>
          ${contacts}
        </div>
      </div>
      ${ev.length ? `<aside class="hero-evidence" aria-label="الأثر المثبت بالشواهد">
        <p class="evidence-title">${ICONS.check}<span>الأثر المثبت بالشواهد</span></p>
        <div class="ev-grid">${ev.map((h) => {
          const inner = `<span class="ev-value">${esc(h.value)}</span><span class="ev-label">${esc(h.label)}</span><span class="ev-src">${esc(h.src)}</span>`;
          return h.work && workMap.has(h.work)
            ? `<button type="button" class="ev" data-open="${esc(h.work)}">${inner}</button>`
            : `<div class="ev">${inner}</div>`;
        }).join('')}</div>
      </aside>` : ''}
    </div>`;

    const covered = evalItems.filter((e) => curWorks.some((w) => (w.evalItems || []).includes(e.id))).length;
    const stats = [
      { v: curWorks.length, l: `عملاً موثّقاً في ${CUR_YEAR} هـ` },
      { v: totalPD, l: `${pdUnit} تطوير مهني معتمدة` },
      { v: certs.length, l: 'اعتماداً وشهادة وبرنامجاً' },
      { v: yearsAll.length, l: 'سنوات دراسية مؤرشفة' },
      evalItems.length ? { v: covered, suffix: ` / ${evalItems.length}`, l: 'بنود تقييم مدعومة بشواهد' } : null
    ].filter(Boolean);
    if (pd.volunteerHours != null && pd.volunteerHours !== '') {
      stats.splice(2, 0, { v: Number(pd.volunteerHours) || 0, l: 'ساعة تطوعية معتمدة' });
    }
    const statsEl = $('#stats');
    statsEl.style.gridTemplateColumns = window.innerWidth > 1080 ? `repeat(${stats.length}, minmax(0,1fr))` : '';
    statsEl.innerHTML = stats.map((s) =>
      `<div class="stat"><span class="stat-value"><span data-count="${s.v}">${num(s.v)}</span>${s.suffix ? `<small>${esc(s.suffix)}</small>` : ''}</span><span class="stat-label">${esc(s.l)}</span></div>`
    ).join('');
    animateCounters(statsEl);

    renderFooter();
  }

  function animateCounters(root) {
    if (reducedMotion || !('IntersectionObserver' in window)) return;
    const els = $$('[data-count]', root);
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target);
        const el = entry.target;
        const target = Number(el.dataset.count) || 0;
        const start = performance.now();
        const dur = 900;
        const tick = (t) => {
          const p = Math.min(1, (t - start) / dur);
          el.textContent = num(Math.round(target * (1 - Math.pow(1 - p, 3))));
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    }, { threshold: 0.4 });
    els.forEach((el) => io.observe(el));
  }

  function renderFooter() {
    const now = new Date();
    const gYear = now.getFullYear();
    let hYear = '';
    try {
      hYear = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', { year: 'numeric' }).format(now);
    } catch (e) { hYear = ''; }
    const startY = profile.rightsStartYear && Number(profile.rightsStartYear) < gYear ? `${profile.rightsStartYear}–` : '';
    const yearsRange = yearsAll.length ? `${yearsAll[yearsAll.length - 1]} – ${yearsAll[0]} هـ` : '';

    $('#site-footer').innerHTML = `<div class="container">
      <div class="footer-grid">
        <div>
          <h2>حفظ الحقوق والملكية الفكرية</h2>
          <p>${esc(profile.rights)}</p>
        </div>
        <dl class="footer-meta">
          <div><dt>التصميم والتطوير</dt><dd>${esc(profile.fullName)}</dd></div>
          <div><dt>نطاق التوثيق</dt><dd>${esc(yearsRange)}</dd></div>
          <div><dt>مصادر الشواهد</dt><dd>مجلدات السنوات داخل assets</dd></div>
          <div><dt>آخر تحديث للعرض</dt><dd>${esc(hYear)}${hYear ? ' · ' : ''}${gYear}</dd></div>
        </dl>
      </div>
      <div class="footer-bottom">
        <span>© ${startY}${gYear} ${esc(profile.fullName)} — جميع الحقوق محفوظة.</span>
        <span>تصميم وهندسة وتطوير: ${esc(profile.fullName)}</span>
      </div>
    </div>`;
  }

  /* ───────── الفلاتر ───────── */
  function renderFilters() {
    $('#f-year').innerHTML = `<option value="all">كل السنوات</option>` +
      yearsAll.map((y) => `<option value="${esc(y)}">${esc(yearLabel(y))}</option>`).join('');
    $('#f-year').value = state.year;

    const base = works.filter((w) => matches(w, true));
    const chips = [{ id: 'all', label: 'الكل', count: base.length }]
      .concat(domains.map((d) => ({ ...d, count: base.filter((w) => w.domain === d.id).length })));
    $('#f-domains').innerHTML = chips.map((c) =>
      `<button type="button" class="chip" data-domain="${esc(c.id)}" aria-pressed="${state.domain === c.id}">${esc(c.label)}<span class="count">${c.count}</span></button>`
    ).join('');
    $('#f-reset').hidden = !isFiltering();
  }

  /* ───────── الوضع ١: الرؤية وقياس الأثر ───────── */
  function renderShowcase(list) {
    const withImg = list.filter((w) => (w.images || []).length);
    const items = withImg.filter((w) => w.featured).concat(withImg.filter((w) => !w.featured)).slice(0, 8);
    const el = $('#showcase');
    if (!items.length) { el.innerHTML = ''; el.hidden = true; return; }
    el.hidden = false;
    el.innerHTML = `<div class="slider slider-showcase${items.length > 1 ? ' is-multi' : ''}" data-slider aria-roledescription="مستعرض الأعمال المميزة">
      <div class="slides">${items.map((w, i) => {
        const src = esc(assetPath(w, w.images[0]));
        const k = (w.kpis || [])[0];
        return `<figure class="slide${i === 0 ? ' is-active' : ''}" data-index="${i}" ${i ? 'aria-hidden="true"' : ''}>
          <img class="slide-bg" src="${src}" alt="" aria-hidden="true" loading="lazy">
          <img class="slide-fg" src="${src}" alt="" loading="${i ? 'lazy' : 'eager'}" data-slide-img>
          <figcaption class="showcase-cap">
            <span class="badge badge-year">${esc(yearLabel(w.year))}</span>
            <strong>${esc(w.title)}</strong>
            ${k ? `<span class="showcase-kpi"><b>${esc(k.value)}</b> ${esc(k.label)}</span>` : ''}
            <button type="button" class="btn btn-accent btn-sm" data-showcase-open="${esc(w.id)}">عرض دراسة الحالة ${ICONS.arrow}</button>
          </figcaption>
        </figure>`;
      }).join('')}</div>
      ${items.length > 1 ? `<button type="button" class="slider-btn slider-prev" data-slide-step="-1" aria-label="السابق">${ICONS.prev}</button>
      <button type="button" class="slider-btn slider-next" data-slide-step="1" aria-label="التالي">${ICONS.next}</button>
      <div class="slider-dots" role="tablist">${items.map((w, i) => `<button type="button" role="tab" class="dot${i === 0 ? ' is-active' : ''}" data-slide-to="${i}" aria-label="${esc(w.title)}" aria-selected="${i === 0}"></button>`).join('')}</div>
      <span class="slider-progress" aria-hidden="true"></span>` : ''}
    </div>`;
    initSliders(el);
  }

  function renderImpact(list) {
    renderShowcase(list);
    const featured = list.filter((w) => w.featured);
    const rest = list.filter((w) => !w.featured);
    $('#impact-featured').innerHTML = featured.length ? featured.map(caseHTML).join('') : (rest.length ? '' : emptyHTML());
    const older = works.length - curWorks.length;
    $('#impact-grid').innerHTML = rest.map(cardHTML).join('');
    let note = $('#impact-archive-note');
    if (!note) { note = document.createElement('p'); note.id = 'impact-archive-note'; note.className = 'archive-note'; $('#view-impact').appendChild(note); }
    note.hidden = !older;
    note.innerHTML = `أعمال السنوات السابقة (${older} عملاً) محفوظة في <a href="#archive" data-nav="archive">الأرشيف السنوي</a> ويمكن البحث فيها.`;
    $('#impact-more-wrap').hidden = !rest.length;
    $('#impact-more-title').hidden = !featured.length;
    initSliders($('#view-impact'));
  }

  /* ───────── الاستراتيجيات التدريسية ───────── */
  function renderStrategies(list) {
    const el = $('#strategies');
    if (!el) return;
    const ids = new Set(list.map((w) => w.id));
    const byId = Object.fromEntries(works.map((w) => [w.id, w]));
    const rows = strategies.map((st) => ({ ...st, linked: (st.works || []).filter((id) => ids.has(id) && byId[id]).map((id) => byId[id]) }))
      .filter((st) => st.linked.length);
    el.innerHTML = rows.length ? rows.map((st) => `<article class="strategy">
        <header><h3>${esc(st.name)}</h3><span class="count">${st.linked.length} ${st.linked.length > 2 ? 'أعمال' : 'عمل'}</span></header>
        <p>${esc(st.how)}</p>
        <div class="evidence">${st.linked.map((w) =>
          `<button type="button" data-open="${esc(w.id)}"><bdi>${esc(w.title)}</bdi><span class="y">${esc(w.year)}</span></button>`).join('')}</div>
      </article>`).join('') : emptyHTML('لا توجد استراتيجيات مرتبطة بالتصفية الحالية.');
  }

  /* ───────── ملف الإنجاز وفق نموذج المدرسة ───────── */
  const AF = DATA.achievementFile || null;
  function afEvidenceHTML(e) {
    const w = e.work ? workMap.get(e.work) : null;
    const thumb = w && e.img
      ? `<img src="${esc(assetPath(w, e.img))}" alt="" loading="lazy" decoding="async">`
      : `<span class="af-noimg" aria-hidden="true">${ICONS.check}</span>`;
    const meta = w ? `<small>${esc(w.title)} · ${esc(yearLabel(w.year))}</small>` : `<small>${esc(e.note || 'شهادة محفوظة لدى المعلمة')}</small>`;
    const inner = `<span class="af-thumb">${thumb}</span><span class="af-txt"><b>${esc(e.label)}</b>${meta}</span>`;
    return w ? `<button type="button" class="af-ev" data-open="${esc(w.id)}">${inner}</button>` : `<div class="af-ev is-static">${inner}</div>`;
  }
  function renderAchievement() {
    if (!AF) return;
    const items = AF.items || {};
    const lic = certs.find((c) => /رخصة/.test(c.kind || ''));
    const idx = [`<a href="#performance" data-af-jump="af-general">أولاً: البيانات العامة</a>`]
      .concat(evalItems.map((e, i) => `<a href="#performance" data-af-jump="af-${esc(e.id)}"><b>${i + 1}</b>${esc(e.label)}</a>`))
      .concat([`<a href="#performance" data-af-jump="af-additions">ثالثاً: الإضافات</a>`]);
    $('#af-index').innerHTML = idx.join('');

    const role = (profile.roles || [])[0] || '';
    $('#af-general').innerHTML = `<section class="af-part" id="af-general-part">
      <h3 class="af-part-title"><span>أولاً</span>البيانات العامة</h3>
      <div class="af-gen">
        <div class="af-card"><h4><b>1</b>الغلاف والسيرة الذاتية</h4>
          <p class="af-name">${esc(profile.fullName || '')}</p>
          <ul><li>${esc(profile.qualification || '')}</li>${profile.experience ? `<li>${esc(profile.experience)}</li>` : ''}${role ? `<li>${esc(role)}</li>` : ''}</ul></div>
        <div class="af-card"><h4><b>2</b>الرؤية والرسالة الشخصية</h4>
          <p><b>رؤيتي:</b> ${esc(AF.vision || '')}</p><p><b>رسالتي:</b> ${esc(AF.mission || '')}</p></div>
        <div class="af-card"><h4><b>3</b>الرخصة المهنية والمؤهلات</h4>
          <ul>${lic ? `<li>${esc(lic.title)}${lic.score ? ` — الدرجة ${esc(lic.score)}` : ''}</li><li>${esc(lic.issuer || '')}</li>` : ''}<li>${esc(profile.qualification || '')}</li>
          <li><a href="#performance" data-af-jump="credentials">الاعتمادات والشهادات المهنية (${certs.length})</a></li></ul></div>
        <div class="af-card"><h4><b>4</b>التكاليف</h4>
          <ul>${(AF.assignments || []).map((a) => `<li>${esc(a)}</li>`).join('')}</ul></div>
      </div>
    </section>`;

    $('#af-items').innerHTML = `<section class="af-part">
      <h3 class="af-part-title"><span>ثانياً</span>الشواهد وفق عناصر تقويم الأداء الوظيفي</h3>
      ${evalItems.map((e, i) => {
        const raw = items[e.id] || { groups: [] };
        const it = { ...raw, groups: (raw.groups || []).map((g) => ({ ...g, evidence: (g.evidence || []).filter((x) => !x.work || isCur(workMap.get(x.work))) })).filter((g) => g.evidence.length) };
        const n = it.groups.reduce((a, g) => a + g.evidence.length, 0);
        return `<article class="af-item" id="af-${esc(e.id)}">
          <header class="af-item-head"><span class="af-no">${i + 1}</span>
            <div><h4>${esc(e.label)}</h4>${it.desc ? `<p>${esc(it.desc)}</p>` : ''}</div>
            <span class="af-count">${n} شاهد</span></header>
          ${(it.groups || []).map((g) => `${g.label ? `<p class="af-group">${esc(g.label)}</p>` : ''}
            <div class="af-evs">${(g.evidence || []).map(afEvidenceHTML).join('')}</div>`).join('')}
        </article>`;
      }).join('')}
    </section>`;

    $('#af-thanks').innerHTML = (AF.thanks || []).filter((x) => !x.work || isCur(workMap.get(x.work))).map(afEvidenceHTML).join('');
    $('#af-initiatives').innerHTML = (AF.initiatives || []).map((id) => {
      const w = workMap.get(id); if (!w || !isCur(w)) return '';
      return afEvidenceHTML({ label: w.title, work: id, img: (w.images || [])[0] });
    }).join('');
  }

  /* ───────── الوضع ٢: الأداء الوظيفي والتطوير المهني ───────── */
  function renderPerformance(list) {
    renderAchievement();
    const covered = evalItems.filter((e) => list.some((w) => (w.evalItems || []).includes(e.id))).length;
    const pct = evalItems.length ? Math.round((covered / evalItems.length) * 100) : 0;
    $('#eval-coverage').innerHTML = evalItems.length ? `<div class="coverage">
        <span class="coverage-num">${covered} / ${evalItems.length}</span>
        <div class="coverage-text">
          <p>بنود تقييم وظيفي مدعومة بشاهد مباشر</p>
          <div class="bar" role="img" aria-label="نسبة التغطية ${pct}%"><span style="width:${pct}%"></span></div>
        </div>
      </div>` : '';

    $('#eval-matrix').innerHTML = evalItems.length ? `<div class="eval-row head"><span>#</span><span>البند</span><span>الشواهد المرتبطة</span><span>الحالة</span></div>` +
      evalItems.map((item, i) => {
        const linked = list.filter((w) => (w.evalItems || []).includes(item.id));
        return `<div class="eval-row">
          <span class="eval-no">${i + 1}</span>
          <span class="eval-name">${esc(item.label)}</span>
          <div class="evidence">${linked.length ? linked.map((w) =>
            `<button type="button" data-open="${esc(w.id)}"><bdi>${esc(w.title)}</bdi><span class="y">${esc(w.year)}</span></button>`).join('')
            : '<span class="muted" style="font-size:.82rem">—</span>'}</div>
          <span class="status ${linked.length ? 'ok' : 'none'}">${linked.length ? `${linked.length} شاهد` : 'لا شاهد بعد'}</span>
        </div>`;
      }).join('') : emptyHTML('لم تُضف بنود تقييم في data.js بعد.');

    const yearsPD = pdRecords;
    const max = Math.max(1, ...pdRecords.map((r) => Number(r.hours) || 0));
    const shownTotal = yearsPD.reduce((s, r) => s + (Number(r.hours) || 0), 0);
    const vol = pd.volunteerHours != null && pd.volunteerHours !== ''
      ? `<p class="vol">إضافة إلى <b>${num(pd.volunteerHours)}</b> ساعة تطوعية معتمدة</p>` : '';
    const sortedPD = [...yearsPD].sort((a, b) => Number(a.year) - Number(b.year));

    $('#pd-record').innerHTML = `<div class="pd-wrap">
      <div class="pd-total">
        <span class="u">الرصيد التراكمي المعتمد</span>
        <span class="n">${num(shownTotal)}</span>
        <span class="u">${esc(pdUnit)} تطوير مهني${sortedPD.length > 1 ? ` موزعة على ${sortedPD.length} سنوات` : ''}</span>
        ${vol}
      </div>
      <div class="pd-years">
        ${sortedPD.length ? sortedPD.map((r) => `<div class="pd-row">
            <span class="y">${esc(yearLabel(r.year))}</span>
            <div class="bar"><span style="width:${Math.round(((Number(r.hours) || 0) / max) * 100)}%"></span></div>
            <span class="h">${num(r.hours)}</span>
            ${r.note ? `<span class="note">${esc(r.note)}</span>` : ''}
            ${(r.programs || []).length ? `<ul class="pd-programs">${r.programs.map((pr) => `<li>${esc(pr)}</li>`).join('')}</ul>` : ''}
          </div>`).join('') : '<p class="muted">لا توجد ساعات مسجّلة لهذه السنة.</p>'}
      </div>
    </div>`;
  }

  /* ───────── الوضع ٣: الأرشيف السنوي ───────── */
  function renderArchive(list) {
    const years = state.year === 'all' ? yearsAll : [state.year];
    $('#year-nav').innerHTML = years.length > 1
      ? years.map((y) => `<a href="#year-${esc(y)}" data-year-jump="${esc(y)}">${esc(yearLabel(y))}</a>`).join('') : '';

    const html = years.map((y) => {
      const info = yearInfo(y);
      const yWorks = list.filter((w) => w.year === y);
      const allYearWorks = works.filter((w) => w.year === y);
      if (isFiltering() && !yWorks.length && state.year === 'all') return '';
      const doms = new Set(allYearWorks.map((w) => w.domain)).size;
      const yCerts = certs.filter((c) => String(c.yearRef || '') === y);
      const hl = info.highlights || [];
      return `<section class="year-block" id="year-${esc(y)}" aria-labelledby="yh-${esc(y)}">
        <span class="year-dot" aria-hidden="true"></span>
        <div class="year-head">
          <h3 id="yh-${esc(y)}">${esc(info.label || `${y} هـ`)}</h3>
          ${info.gregorian ? `<span class="greg">${esc(info.gregorian)} م</span>` : ''}
        </div>
        ${info.summary ? `<p class="year-summary">${esc(info.summary)}</p>` : ''}
        <div class="year-panel">
          <div class="year-stats">
            <div class="year-stat"><b>${num(allYearWorks.length)}</b><span>عملاً موثّقاً</span></div>
            <div class="year-stat"><b>${num(pdForYear(y))}</b><span>${esc(pdUnit)} تطوير</span></div>
            <div class="year-stat"><b>${num(doms)}</b><span>مجالات</span></div>
          </div>
          ${hl.length ? `<div class="highlights"><h4>أبرز المحطات</h4><ul>${hl.map((h) => `<li>${esc(h)}</li>`).join('')}</ul></div>` : '<div></div>'}
        </div>
        ${yCerts.length ? `<div class="year-certs">${yCerts.map((c) => `<span class="badge">${esc(c.title)}</span>`).join('')}</div>` : ''}
        <div class="year-works">
          ${yWorks.length ? yWorks.map((w) => {
            const k = (w.kpis || [])[0];
            return `<article class="row-item">
              ${mediaHTML(w, (w.images || [])[0], '')}
              <div>
                <h4>${esc(w.title)}</h4>
                <p>${esc(domainMap.get(w.domain)?.label || '')}${w.subtitle ? ` · ${esc(w.subtitle)}` : ''}</p>
                ${printDetailsHTML(w)}
                ${openBtn(w, 'التفاصيل والشواهد')}
              </div>
              ${k ? `<span class="kpi-inline">${esc(k.value)}</span>` : ''}
            </article>`;
          }).join('') : emptyHTML(isFiltering() ? 'لا توجد أعمال مطابقة في هذه السنة.' : 'لم تُضف أعمال لهذه السنة بعد.')}
        </div>
      </section>`;
    }).join('');
    $('#archive').innerHTML = html || emptyHTML();
  }

  /* ───────── الاعتمادات ───────── */
  function renderCerts() {
    $('#cert-list').innerHTML = certs.map((c) => `<article class="cert">
      <span class="cert-icon">${ICONS.award}</span>
      <div>
        <h3>${esc(c.title)}</h3>
        <p>${esc(c.issuer)}</p>
        <div class="cert-meta">
          ${c.kind ? `<span class="badge">${esc(c.kind)}</span>` : ''}
          ${c.date ? `<span class="badge">${esc(c.date)}</span>` : ''}
          ${c.score ? `<span class="badge badge-domain">الدرجة ${esc(c.score)}</span>` : ''}
        </div>
      </div>
    </article>`).join('');
  }

  /* ───────── التحديث الشامل ───────── */
  function placeToolbar() {
    const tb = $('#toolbar');
    const show = FILTER_VIEWS.includes(state.view);
    tb.hidden = !show;
    const fy = $('#f-year')?.closest('.field-year'); if (fy) fy.hidden = state.view === 'impact';
    if (!show) return;
    const anchor = state.view === 'impact' ? $('#showcase') : $('#view-archive .section-head');
    if (anchor && anchor.nextElementSibling !== tb) anchor.after(tb);
  }

  function render() {
    const list = filtered();
    renderFilters();
    placeToolbar();
    VIEWS.forEach((v) => {
      $(`[data-view-panel="${v}"]`).hidden = v !== state.view;
      $$(`.header-nav [data-nav="${v}"]`).forEach((nav) =>
        v === state.view ? nav.setAttribute('aria-current', 'page') : nav.removeAttribute('aria-current'));
    });
    if (state.view === 'impact') renderImpact(list.filter(isCur));
    if (state.view === 'strategies') renderStrategies(curWorks);
    if (state.view === 'performance') renderPerformance(curWorks);
    if (state.view === 'archive') renderArchive(list);

    $('#result-count').textContent = state.view === 'impact'
      ? (isFiltering() ? `يُعرض ${list.filter(isCur).length} من أعمال ${CUR_YEAR} هـ` : `${curWorks.length} عملاً في ${CUR_YEAR} هـ — أعمال السنوات السابقة في الأرشيف`)
      : isFiltering()
      ? `يُعرض ${list.length} من أصل ${works.length} عملاً`
      : `${works.length} عملاً موثّقاً عبر ${yearsAll.length} سنوات دراسية`;
  }

  function setView(view, opts = {}) {
    if (!VIEWS.includes(view)) view = 'impact';
    state.view = view;
    if (view === 'impact') state.year = 'all';
    render();
    if (opts.push !== false && location.hash !== `#${view}`) history.replaceState(null, '', `#${view}`);
    if (opts.scroll) $(`#view-${state.view}`).scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  }

  /* ───────── النوافذ المنبثقة ───────── */
  let lastFocus = null;

  function openModal(el) {
    lastFocus = document.activeElement;
    el.hidden = false;
    document.body.classList.add('modal-open');
    const dialog = $('.modal-dialog', el);
    dialog.scrollTop = 0;
    requestAnimationFrame(() => dialog.focus());
  }

  function closeModal(el) {
    if (!el || el.hidden) return;
    el.hidden = true;
    $$('video', el).forEach((v) => { try { v.pause(); } catch (e) { /* تجاهل */ } });
    if (!$$('.modal').some((m) => !m.hidden)) document.body.classList.remove('modal-open');
    if (/^#(work\/|builder)/.test(location.hash)) history.replaceState(null, '', `#${state.view}`);
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }

  function openWork(id) {
    const w = workMap.get(id);
    if (!w) return;
    const imgs = (w.images || []).filter(Boolean);
    const evals = (w.evalItems || []).map((e) => evalMap.get(e)).filter(Boolean);
    const docsHTML = (w.docs || []).map((d) =>
      `<a class="btn btn-ghost btn-sm" href="${esc(d.href)}" target="_blank" rel="noopener">${ICONS.link}<span>${esc(d.label)}</span></a>`).join(' ');
    const linkHTML = (w.link || docsHTML)
      ? `<p class="work-links">${w.link ? `<a class="btn btn-accent btn-sm" href="${esc(w.link)}" target="_blank" rel="noopener">${ICONS.link}<span>المعاينة الحية</span></a>` : ''} ${docsHTML}</p>`
      : '';
    const galleryHTML = imgs.length
      ? `<div class="w-gallery">${sliderHTML(w, imgs, 'full', 'لم تُرفع لقطات الشاشة بعد')}</div>
         <p class="note-box" data-gallery-note hidden>لم تُرفع لقطات الشاشة بعد. ضعي الصور في المجلد <code>assets/${esc(w.year)}/</code> بالأسماء: ${imgs.map((f) => `<code>${esc(f)}</code>`).join(' ')}</p>`
      : '';

    $('#work-modal-content').innerHTML = `
      <header class="w-head">
        ${metaHTML(w)}
        <h2 id="work-modal-title">${esc(w.title)}</h2>
        ${w.subtitle ? `<p>${esc(w.subtitle)}</p>` : ''}
      </header>
      ${videosHTML(w)}
      ${galleryHTML}
      <ol class="blueprint">
        <li class="bp-step"><span class="bp-no">1</span><div>
          <h3>التحدي أو الفجوة التشغيلية</h3>${paras(w.challenge) || '<p class="muted">—</p>'}
        </div></li>
        <li class="bp-step"><span class="bp-no">2</span><div>
          <h3>الحل التطويري والهندسة التقنية</h3>${paras(w.solution) || '<p class="muted">—</p>'}
          ${(w.tech || []).length ? `<div class="tech">${w.tech.map((t) => `<span>${esc(t)}</span>`).join('')}</div>` : ''}
        </div></li>
        <li class="bp-step"><span class="bp-no">3</span><div>
          <h3>قياس الأثر والمؤشرات</h3>${kpisHTML(w.kpis) || '<p class="muted">—</p>'}
          ${(w.kpis || []).some((k) => !k.src) && (w.kpis || []).length ? '<p class="muted small">المؤشرات غير المعلَّمة بـ «موثّق» وصفية أو تشغيلية، وتُدعَّم بشاهد عند توفره.</p>' : ''}
        </div></li>
        <li class="bp-step"><span class="bp-no">4</span><div>
          <h3>الشاهد والرابط والاستدامة</h3>
          ${paras(w.sustainability)}
          ${linkHTML}
          ${videosOf(w).length ? `<p class="muted small">مقاطع الفيديو معروضة أعلى النافذة (${videosOf(w).length}).</p>` : ''}
          ${imgs.length ? `<p class="muted small">لقطات الشاهد معروضة في المستعرض أعلى النافذة (${imgs.length}).</p>` : ''}
          ${!w.sustainability && !w.link && !(w.docs || []).length && !imgs.length ? '<p class="muted">تُضاف الشواهد والروابط عند توفرها.</p>' : ''}
        </div></li>
      </ol>
      ${evals.length ? `<section class="w-evals"><h3>بنود التقييم الوظيفي المرتبطة</h3><div class="meta">${evals.map((e) => `<span class="badge">${esc(e.label)}</span>`).join('')}</div></section>` : ''}
    `;
    const modal = $('#work-modal');
    if (modal.hidden) openModal(modal); else $('.modal-dialog', modal).scrollTop = 0;
    initSliders(modal);
    const target = `#work/${encodeURIComponent(id)}`;
    if (location.hash !== target) history.replaceState(null, '', target);
  }

  let lbState = null;
  function openLightbox(workId, index) {
    const w = workMap.get(workId);
    if (!w) return;
    const imgs = (w.images || []).filter(Boolean);
    lbState = { w, imgs, i: Number(index) || 0 };
    showLightbox();
    $('#lightbox').hidden = false;
    $('#lightbox').classList.toggle('is-multi', imgs.length > 1);
    $('[data-close-lightbox]').focus();
  }
  function showLightbox() {
    const { w, imgs } = lbState;
    lbState.i = ((lbState.i % imgs.length) + imgs.length) % imgs.length;
    const cap = `${w.title} — ${lbState.i + 1}/${imgs.length}`;
    $('#lightbox-img').src = assetPath(w, imgs[lbState.i]);
    $('#lightbox-img').alt = cap;
    $('#lightbox-cap').textContent = cap;
  }
  function closeLightbox() {
    $('#lightbox').hidden = true;
    $('#lightbox-img').removeAttribute('src');
  }

  function trapFocus(e) {
    const modal = $$('.modal').find((m) => !m.hidden);
    if (!modal || e.key !== 'Tab') return;
    const f = $$('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])', modal)
      .filter((el) => el.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === $('.modal-dialog', modal))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* ───────── أداة «إضافة عمل / سنة جديدة» ───────── */
  const splitList = (s) => String(s || '').split(/[,،\n]/).map((x) => x.trim()).filter(Boolean);
  const indent = (code, n) => code.replace(/^/gm, ' '.repeat(n));

  function setupBuilder() {
    $('#b-domain').innerHTML = domains.map((d) => `<option value="${esc(d.id)}">${esc(d.label)}</option>`).join('');
    $('#b-type').innerHTML = types.map((t) => `<option value="${esc(t.id)}">${esc(t.label)}</option>`).join('');
    $('#b-eval').innerHTML = evalItems.map((e) =>
      `<label class="check"><input type="checkbox" value="${esc(e.id)}"> ${esc(e.label)}</label>`).join('');
    $('#b-year').value = yearsAll[0] || '';

    $$('[data-btab]').forEach((btn) => btn.addEventListener('click', () => {
      $$('[data-btab]').forEach((b) => { b.classList.toggle('is-active', b === btn); b.setAttribute('aria-selected', String(b === btn)); });
      $$('[data-bpanel]').forEach((p) => { p.hidden = p.dataset.bpanel !== btn.dataset.btab; });
      $('#builder-output').hidden = true;
    }));

    $('#builder-work').addEventListener('submit', (e) => {
      e.preventDefault();
      const err = $('#b-error');
      const year = $('#b-year').value.trim().replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
      const title = $('#b-title').value.trim();
      if (!/^\d{4}$/.test(year)) { err.textContent = 'أدخلي السنة الهجرية بأربعة أرقام (مثال: 1448).'; $('#b-year').focus(); return; }
      if (!title) { err.textContent = 'العنوان مطلوب.'; $('#b-title').focus(); return; }
      let id = $('#b-id').value.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
      if (!id) id = `work-${year}-${Date.now().toString(36).slice(-5)}`;
      if (workMap.has(id)) { err.textContent = `المعرّف «${id}» مستخدم مسبقاً؛ اختاري معرّفاً آخر.`; $('#b-id').focus(); return; }
      err.textContent = '';

      const kpis = String($('#b-kpis').value).split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
        const [value, ...rest] = l.split('|');
        return { value: value.trim(), label: rest.join('|').trim() };
      });
      const obj = {
        id, year, title,
        subtitle: $('#b-subtitle').value.trim(),
        domain: $('#b-domain').value,
        type: $('#b-type').value,
        featured: $('#b-featured').checked,
        evalItems: $$('#b-eval input:checked').map((c) => c.value),
        challenge: $('#b-challenge').value.trim(),
        solution: $('#b-solution').value.trim(),
        tech: splitList($('#b-tech').value),
        kpis,
        sustainability: $('#b-sustain').value.trim(),
        link: $('#b-link').value.trim(),
        images: splitList($('#b-images').value),
        tags: splitList($('#b-tags').value)
      };
      const code = ',\n' + indent(JSON.stringify(obj, null, 2), 4);
      showSnippets([{ title: 'الصقي هذا داخل مصفوفة works بعد القوس } الأخير مباشرة', code }],
        obj.images.length ? `ارفعي الصور إلى المجلد: assets/${year}/` : '');
      $('#builder-preview-wrap').hidden = false;
      $('#builder-preview').innerHTML = cardHTML(obj);
    });

    $('#builder-year').addEventListener('submit', (e) => {
      e.preventDefault();
      const err = $('#y-error');
      const y = $('#y-id').value.trim().replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
      if (!/^\d{4}$/.test(y)) { err.textContent = 'أدخلي السنة الهجرية بأربعة أرقام (مثال: 1449).'; $('#y-id').focus(); return; }
      err.textContent = '';
      const yearObj = {
        id: y, label: `${y} هـ`,
        gregorian: $('#y-greg').value.trim(),
        summary: $('#y-summary').value.trim(),
        highlights: String($('#y-highlights').value).split('\n').map((s) => s.trim()).filter(Boolean)
      };
      const hours = Number(String($('#y-hours').value).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))) || 0;
      const snippets = [{ title: '١) الصقي هذا داخل مصفوفة years بعد القوس } الأخير', code: ',\n' + indent(JSON.stringify(yearObj, null, 2), 4) }];
      snippets.push({ title: '٢) الصقي هذا داخل professionalDevelopment.records بعد القوس } الأخير', code: ',\n' + indent(JSON.stringify({ year: y, hours, note: 'ساعات/نقاط تطوير مهني معتمدة' }), 6) });
      showSnippets(snippets, `أنشئي المجلد assets/${y}/ في المستودع لرفع شواهد هذه السنة (يمكن إضافة ملف فارغ باسم .gitkeep داخله).`);
      $('#builder-preview-wrap').hidden = true;
    });

    $$('.builder-form').forEach((f) => f.addEventListener('reset', () => {
      $('#builder-output').hidden = true;
      $$('.form-error', f).forEach((x) => { x.textContent = ''; });
    }));
  }

  function showSnippets(list, note) {
    $('#builder-snippets').innerHTML = list.map((s, i) => `<div class="snippet">
      <div class="snippet-head"><p>${esc(s.title)}</p>
        <button type="button" class="btn btn-primary btn-sm" data-copy="${i}">${ICONS.copy}<span>نسخ</span></button></div>
      <pre><code>${esc(s.code)}</code></pre>
    </div>`).join('') + (note ? `<p class="note-box">${esc(note)}</p>` : '');
    $$('[data-copy]', $('#builder-snippets')).forEach((b) =>
      b.addEventListener('click', () => copyText(list[Number(b.dataset.copy)].code)));
    $('#builder-output').hidden = false;
    $('#builder-output').scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (_) { /* تجاهل */ }
      ta.remove();
    }
    toast('تم نسخ الكود ✓');
  }

  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 2200);
  }

  /* ───────── التوجيه عبر الرابط (#) ───────── */
  function route() {
    const h = decodeURIComponent(location.hash.replace(/^#/, ''));
    if (h.startsWith('work/')) {
      const id = h.slice(5);
      if (workMap.has(id)) { openWork(id); return; }
    }
    if (h === 'builder') { openModal($('#builder-modal')); return; }
    if (VIEWS.includes(h)) {
      $$('.modal').forEach((m) => { if (!m.hidden) { m.hidden = true; document.body.classList.remove('modal-open'); } });
      if (state.view !== h) setView(h, { push: false });
    }
  }

  /* ───────── الأحداث ───────── */
  function bindEvents() {
    document.addEventListener('click', (e) => {
      const j = e.target.closest('[data-af-jump]');
      if (j) {
        e.preventDefault();
        const t = document.getElementById(j.dataset.afJump);
        if (t) t.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
      }
    });
    document.addEventListener('click', (e) => {
      const a = e.target.closest('[data-nav]');
      if (!a) return;
      e.preventDefault(); setView(a.dataset.nav, { scroll: true });
    });
    $('.brand').addEventListener('click', (e) => {
      e.preventDefault(); setView('impact'); window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    });

    $('#f-year').addEventListener('change', (e) => { state.year = e.target.value; render(); });
    $('#f-domains').addEventListener('click', (e) => {
      const b = e.target.closest('[data-domain]');
      if (!b) return;
      state.domain = b.dataset.domain; render();
      const again = $(`[data-domain="${CSS.escape(state.domain)}"]`); if (again) again.focus();
    });
    let qTimer;
    $('#f-search').addEventListener('input', (e) => {
      clearTimeout(qTimer);
      qTimer = setTimeout(() => { state.query = e.target.value.trim(); render(); }, 160);
    });
    $('#f-reset').addEventListener('click', () => {
      state.year = 'all'; state.domain = 'all'; state.query = '';
      $('#f-search').value = ''; render(); $('#f-year').focus();
    });

    document.addEventListener('click', (e) => {
      const open = e.target.closest('[data-open]');
      if (open) { e.preventDefault(); openWork(open.dataset.open); return; }
      const lb = e.target.closest('[data-lightbox-work]');
      if (lb) { openLightbox(lb.dataset.lightboxWork, lb.dataset.lightboxIndex); return; }
      const lbStep = e.target.closest('[data-lb-step]');
      if (lbStep && lbState) { lbState.i += Number(lbStep.dataset.lbStep); showLightbox(); return; }
      const step = e.target.closest('[data-slide-step]');
      if (step) { const sl = step.closest('[data-slider]'); goToSlide(sl, Number(sl.dataset.current || 0) + Number(step.dataset.slideStep)); return; }
      const to = e.target.closest('[data-slide-to]');
      if (to) { goToSlide(to.closest('[data-slider]'), Number(to.dataset.slideTo)); return; }
      const sc = e.target.closest('[data-showcase-open]');
      if (sc) { openWork(sc.dataset.showcaseOpen); return; }
      if (e.target.closest('[data-close]')) { closeModal(e.target.closest('.modal')); return; }
      if (e.target.closest('[data-close-lightbox]') || e.target.id === 'lightbox') closeLightbox();
      const jump = e.target.closest('[data-year-jump]');
      if (jump) { e.preventDefault(); const t = document.getElementById(`year-${jump.dataset.yearJump}`); if (t) t.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' }); }
    });

    document.addEventListener('keydown', (e) => {
      if (!$('#lightbox').hidden && lbState && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        lbState.i += e.key === 'ArrowLeft' ? 1 : -1; showLightbox(); return; // RTL
      }
      if (e.key === 'Escape') {
        if (!$('#lightbox').hidden) { closeLightbox(); return; }
        const m = $$('.modal').find((x) => !x.hidden);
        if (m) closeModal(m);
      }
      trapFocus(e);
    });

    // معالجة الصور غير الموجودة بعد (قبل رفع الشواهد)
    document.addEventListener('error', (e) => {
      const img = e.target;
      if (!(img instanceof HTMLImageElement)) return;
      if (img.classList.contains('slide-bg')) return;
      if (img.hasAttribute('data-slide-img')) {
        const slide = img.closest('.slide');
        const slider = img.closest('[data-slider]');
        if (!slide || !slider) return;
        const idx = Number(slide.dataset.index);
        slide.remove();
        const dot = $(`.dot[data-slide-to="${idx}"]`, slider); if (dot) dot.remove();
        const left = $$('.slide', slider);
        if (!left.length) {
          const empty = document.createElement('div');
          empty.className = 'media is-empty';
          empty.dataset.empty = slider.dataset.empty || '';
          const note = slider.closest('.w-gallery') && slider.closest('.modal-content')?.querySelector('[data-gallery-note]');
          if (note) { note.hidden = false; slider.closest('.w-gallery').remove(); } else slider.replaceWith(empty);
          return;
        }
        left.forEach((sl, k) => { sl.dataset.index = String(k); });
        $$('.dot', slider).forEach((d, k) => { d.dataset.slideTo = String(k); });
        if (left.length < 2) { slider.classList.remove('is-multi'); $$('.slider-dots, .slider-btn, .slider-count, .slider-progress', slider).forEach((x) => x.remove()); }
        else { const cnt = $('.slider-count', slider); if (cnt) cnt.innerHTML = `<b>1</b> / ${left.length}`; }
        goToSlide(slider, 0);
        return;
      }
      if (img.hasAttribute('data-hide-on-error')) {
        const gallery = img.closest('.gallery');
        img.closest('button').remove();
        if (gallery && !gallery.children.length) {
          const note = gallery.parentElement.querySelector('[data-gallery-note]');
          if (note) note.hidden = false;
          gallery.remove();
        }
        return;
      }
      if (img.hasAttribute('data-fallback')) {
        const media = img.closest('.media');
        if (media) { media.classList.add('is-empty'); media.dataset.empty = img.dataset.fallback; }
        img.remove();
      }
    }, true);

    $('#btn-print').addEventListener('click', () => window.print());
    window.addEventListener('hashchange', route);

    let rTimer;
    window.addEventListener('resize', () => {
      clearTimeout(rTimer);
      rTimer = setTimeout(() => {
        const s = $('#stats');
        s.style.gridTemplateColumns = window.innerWidth > 1080 ? `repeat(${s.children.length}, minmax(0,1fr))` : '';
      }, 150);
    });
  }

  /* ───────── التشغيل ───────── */
  renderShell();
  renderCerts();
  setupBuilder();
  bindEvents();
  const initial = location.hash.replace(/^#/, '');
  state.view = VIEWS.includes(initial) ? initial : 'impact';
  render();
  route();
})();
