const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
if ('IntersectionObserver' in window && !reducedMotion) {
  document.documentElement.classList.add('motion-ready');
}

/* ── Mobile Menu ──────────────────────────────────────────── */
const menu = document.querySelector('.menu-toggle');
const nav = menu ? menu.closest('nav') : null;
function setMenu(open) {
  if (!menu) return;
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
}
if (menu && nav) {
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menu.focus();
    }
  });
  nav.classList.add('menu-ready');
  matchMedia('(max-width: 768px)').addEventListener('change', () => setMenu(false));
}

/* ── Sliding Nav Indicator (Cross-Page Smooth) ────────────── */
function setupNavIndicator() {
  const hdr = document.querySelector('header');
  if (hdr && !sessionStorage.getItem('islandEntered')) {
    hdr.classList.add('island-enter');
    sessionStorage.setItem('islandEntered', '1');
  }

  const list = document.querySelector('.nav-links');
  if (!list || matchMedia('(max-width: 768px)').matches) return;
  const links = Array.from(list.querySelectorAll('a'));
  const active = list.querySelector('a.active');
  if (!active) return;

  const indicator = document.createElement('span');
  indicator.className = 'nav-indicator';
  indicator.setAttribute('aria-hidden', 'true');
  list.appendChild(indicator);
  list.classList.add('has-indicator');

  function moveTo(el, instant = false) {
    if (!el || matchMedia('(max-width: 768px)').matches) {
      indicator.style.opacity = '0';
      return;
    }
    if (instant) indicator.style.transition = 'none';
    const listRect = list.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    indicator.style.width = `${elRect.width}px`;
    indicator.style.transform = `translateX(${elRect.left - listRect.left}px)`;
    indicator.style.opacity = '1';
    if (instant) {
      indicator.offsetHeight;
      indicator.style.transition = '';
    }
  }

  const prevHref = sessionStorage.getItem('navPrevHref');
  const prevLink = prevHref ? links.find(l => l.getAttribute('href') === prevHref) : null;
  if (prevLink && prevLink !== active) {
    moveTo(prevLink, true);
    requestAnimationFrame(() => requestAnimationFrame(() => moveTo(active)));
  } else {
    requestAnimationFrame(() => moveTo(active, true));
  }
  sessionStorage.removeItem('navPrevHref');

  links.forEach(link => {
    link.addEventListener('click', () => {
      sessionStorage.setItem('navPrevHref', active.getAttribute('href') || '');
    });
  });
  window.addEventListener('resize', () => moveTo(active, true));
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(() => moveTo(active, true));
    ro.observe(list);
    ro.observe(active);
  }
  if (hdr) hdr.addEventListener('transitionend', event => {
    if (event.propertyName === 'padding' || event.propertyName === 'height') moveTo(active, true);
  });
}
setupNavIndicator();

/* ── Dynamic Island Scroll Morphing ───────────────────────── */
function setupDynamicIsland() {
  const hdr = document.querySelector('header');
  if (!hdr) return;
  let lastY = window.scrollY;
  let ticking = false;

  function update() {
    ticking = false;
    const y = window.scrollY;
    if (y < 40) {
      hdr.classList.remove('is-compact');
    } else if (y > lastY + 6 && y > 72) {
      hdr.classList.add('is-compact');
    } else if (y < lastY - 6) {
      hdr.classList.remove('is-compact');
    }
    lastY = y;
  }

  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
}
setupDynamicIsland();

/* ── Scroll-Driven Skills & Technologies (Bidirectional) ──── */
function setupSkillsScroll() {
  const stage = document.querySelector('#skills-scroll-stage');
  if (!stage || reducedMotion) return;

  const rows = Array.from(stage.querySelectorAll('.skills-row'));
  const items = [];
  rows.forEach(row => {
    const dir = row.dataset.direction === 'right' ? 1 : -1;
    Array.from(row.querySelectorAll('.skill-badge')).forEach((badge, idx, arr) => {
      badge.classList.add('is-scroll-driven');
      const mid = (arr.length - 1) / 2;
      const rot = ((idx - mid) * 1.4).toFixed(2);
      const stagger = idx / Math.max(arr.length, 1);
      items.push({ badge, dir, rot: Number(rot), stagger });
    });
  });

  let ticking = false;

  function update() {
    ticking = false;
    const rect = stage.getBoundingClientRect();
    const vh = window.innerHeight || 800;
    const raw = (vh * 0.94 - rect.top) / (vh * 0.52);
    const base = Math.max(0, Math.min(1, raw));
    const maxShift = window.innerWidth <= 768 ? 32 : 160;

    items.forEach(({ badge, dir, rot, stagger }) => {
      const local = Math.max(0, Math.min(1, (base - stagger * 0.18) / 0.82));
      const eased = 1 - Math.pow(1 - local, 3);
      const remain = 1 - eased;
      badge.style.setProperty('--skill-tx', `${(dir * maxShift * remain).toFixed(1)}px`);
      badge.style.setProperty('--skill-rot', `${(rot * remain).toFixed(2)}deg`);
      badge.style.setProperty('--skill-sc', (0.94 + 0.06 * eased).toFixed(3));
      badge.style.setProperty('--skill-op', (0.35 + 0.65 * eased).toFixed(3));

      if (local >= 0.995) {
        badge.classList.remove('is-scroll-driven');
        badge.classList.add('is-settled');
      } else {
        badge.classList.add('is-scroll-driven');
        badge.classList.remove('is-settled');
      }
    });
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  requestAnimationFrame(update);
}
setupSkillsScroll();

/* ── Scroll-Driven Journey Timeline (Bidirectional) ───────── */
function setupJourneyScroll() {
  const timeline = document.querySelector('.journey-timeline');
  if (!timeline) return;
  const items = Array.from(timeline.querySelectorAll('.journey-item'));
  const path = timeline.querySelector('.journey-curve path');

  if (reducedMotion) {
    items.forEach(item => item.classList.add('is-in'));
    if (path) path.style.setProperty('--journey-dash', '0');
    return;
  }

  let lastY = window.scrollY;
  timeline.dataset.scrollDir = 'down';

  if ('IntersectionObserver' in window) {
    const itemObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
        } else {
          entry.target.classList.remove('is-in');
        }
      }
    }, { threshold: 0.2, rootMargin: '-12% 0px -12% 0px' });
    items.forEach(item => itemObserver.observe(item));
  } else {
    items.forEach(item => item.classList.add('is-in'));
  }

  let ticking = false;
  function updateJourney() {
    ticking = false;
    const y = window.scrollY;
    if (Math.abs(y - lastY) > 2) {
      timeline.dataset.scrollDir = y < lastY ? 'up' : 'down';
      lastY = y;
    }
    if (path) {
      const rect = timeline.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const progress = Math.max(0, Math.min(1, (vh * 0.72 - rect.top) / Math.max(1, rect.height * 0.92)));
      const dash = Math.round(1200 * (1 - progress));
      path.style.setProperty('--journey-dash', String(dash));
    }
  }
  function onScroll() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateJourney);
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  requestAnimationFrame(updateJourney);
}
setupJourneyScroll();

/* ── Bidirectional Project Cards Scroll Transition ────────── */
function setupProjectScroll() {
  const cards = Array.from(document.querySelectorAll('.feat-card, .project-card'));
  if (!cards.length) return;
  const grids = Array.from(document.querySelectorAll('.featured-grid, .projects-grid'));

  if (reducedMotion || !('IntersectionObserver' in window)) {
    cards.forEach(card => card.classList.add('is-in'));
    return;
  }

  cards.forEach((card, idx) => {
    card.style.setProperty('--card-stagger', `${(idx % 3) * 75}ms`);
  });

  let lastY = window.scrollY;
  grids.forEach(g => { g.dataset.scrollDir = 'down'; });

  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    if (Math.abs(y - lastY) > 2) {
      const dir = y < lastY ? 'up' : 'down';
      grids.forEach(g => { g.dataset.scrollDir = dir; });
      lastY = y;
    }
  }, { passive: true });

  const projectObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-in');
      } else {
        entry.target.classList.remove('is-in');
      }
    }
  }, { threshold: 0.14, rootMargin: '-8% 0px -8% 0px' });

  cards.forEach(card => projectObserver.observe(card));
}
setupProjectScroll();

/* ── Magnetic Primary CTA & Layered Glass Tilt ────────────── */
function setupMagneticButton() {
  const btn = document.querySelector('.closing-primary-pill');
  const stack = document.querySelector('.closing-glass-stack');
  const stage = document.querySelector('.closing-grid');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!finePointer || reducedMotion) return;

  if (btn) {
    btn.addEventListener('pointermove', event => {
      const rect = btn.getBoundingClientRect();
      const dx = ((event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2)) * 10;
      const dy = ((event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2)) * 8;
      btn.style.setProperty('--mx', `${dx.toFixed(1)}px`);
      btn.style.setProperty('--my', `${dy.toFixed(1)}px`);
    });
    btn.addEventListener('pointerleave', () => {
      btn.style.setProperty('--mx', '0px');
      btn.style.setProperty('--my', '0px');
    });
  }

  if (stack && stage) {
    stage.addEventListener('pointermove', event => {
      const rect = stage.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      stack.style.setProperty('--rx', `${(x * 18 - 6).toFixed(1)}deg`);
      stack.style.setProperty('--ry', `${(-y * 16 + 4).toFixed(1)}deg`);
    });
    stage.addEventListener('pointerleave', () => {
      stack.style.setProperty('--rx', '-8deg');
      stack.style.setProperty('--ry', '6deg');
    });
  }
}
setupMagneticButton();

/* ── Smooth Page Transitions ──────────────────────────────── */
if (!reducedMotion) {
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (link.target === '_blank' || link.hasAttribute('download')) return;
    const href = link.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
    if (link.origin !== location.origin) return;
    if (link.pathname === location.pathname && !link.hash) return;

    event.preventDefault();
    document.body.classList.add('page-leaving');
    setTimeout(() => {
      location.href = link.href;
    }, 200);
  });
}

/* ── Bidirectional Scroll Reveal (All Pages) ──────────────── */
const revealSelector = '.reveal:not(.feat-card):not(.project-card), .about-stat-card, .timeline-item, .contact-card, .gh-card';
const revealEls = Array.from(document.querySelectorAll(revealSelector));

if ('IntersectionObserver' in window && !reducedMotion) {
  let revealLastY = window.scrollY;
  document.documentElement.dataset.scrollDir = 'down';
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    if (Math.abs(y - revealLastY) > 2) {
      document.documentElement.dataset.scrollDir = y < revealLastY ? 'up' : 'down';
      revealLastY = y;
    }
  }, { passive: true });

  revealEls.forEach((el, idx) => {
    if (!el.classList.contains('reveal')) el.classList.add('scroll-item');
    if (el.matches('.about-stat-card, .timeline-item, .contact-card, .service-card, .skill-group')) {
      el.style.setProperty('--item-delay', `${(idx % 3) * 65}ms`);
    }
  });

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('entering');
        const grid = entry.target.querySelector('.gh-grid');
        if (grid) grid.classList.add('is-revealed');
      } else {
        entry.target.classList.remove('entering');
      }
    }
  }, { threshold: 0.1, rootMargin: '-7% 0px -7% 0px' });
  revealEls.forEach(el => observer.observe(el));
} else {
  revealEls.forEach(el => el.classList.add('entering'));
}

/* ── Skill Bars ───────────────────────────────────────────── */
document.querySelectorAll('.bar-fill[data-width]').forEach(bar => {
  bar.style.width = bar.dataset.width + '%';
});

/* ── Hero Portrait Parallax & Stats Count-Up ──────────────── */
function setupHeroInteractions() {
  const portrait = document.querySelector('.hero-portrait-frame');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (portrait && finePointer && !reducedMotion) {
    const hero = portrait.closest('.hero');
    hero.addEventListener('pointermove', event => {
      const rect = hero.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      portrait.style.setProperty('--px', `${(x * 12).toFixed(1)}px`);
      portrait.style.setProperty('--py', `${(y * 10).toFixed(1)}px`);
    });
    hero.addEventListener('pointerleave', () => {
      portrait.style.setProperty('--px', '0px');
      portrait.style.setProperty('--py', '0px');
    });
  }

  if (!reducedMotion) {
    document.querySelectorAll('.hero-stats .stat-num[data-target]').forEach(el => {
      const target = Number(el.dataset.target);
      const suffix = el.dataset.suffix || '';
      if (!Number.isFinite(target)) return;
      const start = performance.now();
      const duration = 700;
      function tick(now) {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = `${Math.round(target * eased)}${suffix}`;
        if (progress < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  }
}
setupHeroInteractions();

/* ── GitHub Contributions Heatmap ─────────────────────────── */
async function setupGitHubActivity() {
  const root = document.querySelector('#github-activity');
  if (!root) return;

  const username = root.dataset.username || 'Iyyappan-15';
  const totalEl = root.querySelector('#gh-total-count');
  const mountEl = root.querySelector('#gh-heatmap-mount');
  const cacheKey = `gh_contrib_${username}_v1`;
  const cacheTTL = 3600000; // 1 hour

  let cached = null;
  try {
    const raw = localStorage.getItem(cacheKey);
    if (raw) cached = JSON.parse(raw);
  } catch { /* ignore storage errors */ }

  if (cached && Date.now() - cached.savedAt < cacheTTL && Array.isArray(cached.data?.contributions)) {
    renderGitHubHeatmap(cached.data, totalEl, mountEl);
    return;
  }

  try {
    const res = await fetch(`https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(username)}?y=last`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data.contributions)) throw new Error('Invalid contribution payload');
    try {
      localStorage.setItem(cacheKey, JSON.stringify({ savedAt: Date.now(), data }));
    } catch { /* ignore quota errors */ }
    renderGitHubHeatmap(data, totalEl, mountEl);
  } catch {
    if (cached && Array.isArray(cached.data?.contributions)) {
      renderGitHubHeatmap(cached.data, totalEl, mountEl);
    } else {
      if (totalEl) totalEl.textContent = 'Activity unavailable';
      mountEl.innerHTML = `<div class="gh-fallback">Unable to load live GitHub contributions right now.<br><a href="https://github.com/${encodeURIComponent(username)}" target="_blank" rel="noopener noreferrer">View @${username} on GitHub →</a></div>`;
    }
  }
}

function renderGitHubHeatmap(data, totalEl, mountEl) {
  const contribs = data.contributions;
  const total = typeof data.total?.lastYear === 'number'
    ? data.total.lastYear
    : contribs.reduce((sum, item) => sum + (item.count || 0), 0);

  if (totalEl) {
    totalEl.textContent = `${total.toLocaleString()} contributions in the last year`;
  }

  // Pad leading days so the first column starts on Sunday
  const firstDate = contribs[0] ? new Date(`${contribs[0].date}T00:00:00`) : new Date();
  const leadPad = firstDate.getDay();
  const padded = Array(leadPad).fill(null).concat(contribs);
  const totalCols = Math.ceil(padded.length / 7);

  // Month labels
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthsHtml = [];
  let lastMonth = -1;
  for (let col = 0; col < totalCols; col++) {
    const firstValid = padded.slice(col * 7, col * 7 + 7).find(Boolean);
    if (!firstValid) continue;
    const monthIdx = new Date(`${firstValid.date}T00:00:00`).getMonth();
    if (monthIdx !== lastMonth && col < totalCols - 1) {
      monthsHtml.push(`<span class="gh-month-label" style="grid-column:${col + 1}">${monthNames[monthIdx]}</span>`);
      lastMonth = monthIdx;
    }
  }

  const cellsHtml = padded.map((entry, idx) => {
    if (!entry) return '<span aria-hidden="true"></span>';
    const col = Math.floor(idx / 7);
    const delay = Math.min(col * 12, 480);
    const dateStr = new Date(`${entry.date}T00:00:00`).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric'
    });
    const label = `${entry.count === 0 ? 'No' : entry.count} contribution${entry.count === 1 ? '' : 's'} on ${dateStr}`;
    return `<button type="button" class="gh-cell gh-animate" data-level="${entry.level}" data-tip="${label}" aria-label="${label}" style="--cell-delay:${delay}ms"></button>`;
  }).join('');

  mountEl.innerHTML = `
    <div class="gh-heatmap-scroll">
      <div class="gh-heatmap-inner">
        <div class="gh-months" style="grid-template-columns:repeat(${totalCols},minmax(10px,1fr))">${monthsHtml.join('')}</div>
        <div class="gh-weekdays" aria-hidden="true">
          <span></span><span>Mon</span><span></span><span>Wed</span><span></span><span>Fri</span><span></span>
        </div>
        <div class="gh-grid" style="grid-template-columns:repeat(${totalCols},minmax(10px,1fr))">${cellsHtml}</div>
      </div>
    </div>
  `;

  const grid = mountEl.querySelector('.gh-grid');
  if (grid && (!document.documentElement.classList.contains('motion-ready') || mountEl.closest('.reveal.entering'))) {
    grid.classList.add('is-revealed');
  }

  // Interactive floating tooltip
  let tooltip = document.querySelector('.gh-tooltip');
  if (!tooltip) {
    tooltip = document.createElement('div');
    tooltip.className = 'gh-tooltip';
    tooltip.setAttribute('role', 'status');
    document.body.appendChild(tooltip);
  }

  function showTip(cell) {
    const rect = cell.getBoundingClientRect();
    tooltip.textContent = cell.dataset.tip;
    tooltip.style.left = `${rect.left + rect.width / 2}px`;
    tooltip.style.top = `${rect.top}px`;
    tooltip.classList.add('visible');
  }
  function hideTip() {
    tooltip.classList.remove('visible');
  }

  grid.addEventListener('mouseover', event => {
    const cell = event.target.closest('.gh-cell');
    if (cell) showTip(cell);
  });
  grid.addEventListener('mouseout', event => {
    if (event.target.closest('.gh-cell')) hideTip();
  });
  grid.addEventListener('focusin', event => {
    const cell = event.target.closest('.gh-cell');
    if (cell) showTip(cell);
  });
  grid.addEventListener('focusout', hideTip);
}
setupGitHubActivity();

/* ── Contact Form (EmailJS) ───────────────────────────────── */
function setupContact(form) {
  if (!window.emailjs) return;
  try {
    emailjs.init({publicKey: form.dataset.publicKey});
  } catch {
    return;
  }
  const button = form.querySelector('[type=submit]');
  const caption = form.querySelector('#btn-status-caption');
  const error = form.querySelector('#form-error');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (button.disabled || !form.reportValidity()) return;
    const fields = form.elements;
    for (const name of ['fname', 'lname', 'message']) {
      if (!fields[name].value.trim()) {
        fields[name].setCustomValidity('Please enter a value.');
        fields[name].reportValidity();
        return;
      }
    }
    button.disabled = true;
    button.classList.add('loading');
    error.style.display = 'none';
    caption.textContent = 'Sending message…';
    try {
      await emailjs.send(form.dataset.service, form.dataset.template, {
        from_name: fields.fname.value.trim() + ' ' + fields.lname.value.trim(),
        from_email: fields.email.value.trim(),
        subject: fields.subject.value.trim() || 'Portfolio Contact',
        message: fields.message.value.trim(),
        to_email: 'iyyappan200509@gmail.com'
      });
      form.reset();
      caption.textContent = 'Message sent. Thank you for getting in touch.';
    } catch {
      caption.textContent = 'Message could not be sent.';
      error.textContent = 'Your draft is still here. Please retry or use the direct email link above.';
      error.style.display = 'block';
    } finally {
      button.disabled = false;
      button.classList.remove('loading');
    }
  });
  form.addEventListener('input', event => event.target.setCustomValidity?.(''));
  form.hidden = false;
}
const contact = document.querySelector('#contact-form');
if (contact) setupContact(contact);

/* ── Copy Email Button ────────────────────────────────────── */
const copyEmail = document.querySelector('#copy-email');
if (copyEmail && navigator.clipboard) {
  copyEmail.hidden = false;
  let resetStatus;
  copyEmail.addEventListener('click', async () => {
    const status = document.querySelector('#copy-status');
    try {
      await navigator.clipboard.writeText(document.querySelector('#contact-email').textContent);
      status.textContent = 'Copied';
    } catch {
      status.textContent = 'Select the address above to copy it.';
    }
    clearTimeout(resetStatus);
    resetStatus = setTimeout(() => { status.textContent = ''; }, 3500);
  });
}
