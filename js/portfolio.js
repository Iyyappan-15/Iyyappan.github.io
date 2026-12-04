const menu = document.querySelector('.menu-toggle');
const nav = menu.closest('nav');
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
}
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
nav.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});
nav.classList.add('menu-ready');
matchMedia('(max-width: 768px)').addEventListener('change', () => setMenu(false));

if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('entering');
      observer.unobserve(entry.target);
    }
  });
  document.querySelectorAll('.reveal').forEach(section => observer.observe(section));
}
document.querySelectorAll('.bar-fill[data-width]').forEach(bar => {
  bar.style.width = bar.dataset.width + '%';
});

function setupHero(canvas) {
  const eligible = matchMedia('(min-width: 769px) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  const line = document.querySelector('#typing-text');
  const phrase = line.textContent;
  const ctx = canvas.getContext('2d');
  let frame = 0;
  let visible = true;
  let started = 0;
  const dots = Array.from({length: 22}, () => ({
    x: Math.random(), y: Math.random(), speed: 0.35 + Math.random() * 0.5
  }));
  function draw(time) {
    if (!started) started = time;
    const count = 1 + Math.floor((time - started) / 45);
    if (line.textContent.length < phrase.length || count === 1) line.textContent = phrase.slice(0, count);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(0, 170, 192, .32)';
    for (const dot of dots) {
      const y = (dot.y * canvas.height + time * 0.009 * dot.speed) % canvas.height;
      ctx.beginPath();
      ctx.arc(dot.x * canvas.width, y, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    frame = requestAnimationFrame(draw);
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (ctx && eligible.matches && visible && !document.hidden) {
      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
      frame = requestAnimationFrame(draw);
    } else {
      line.textContent = phrase;
    }
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(canvas.parentElement);
  }
  eligible.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('resize', sync);
  sync();
}
const canvas = document.querySelector('#particles-canvas');
if (canvas) setupHero(canvas);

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

document.querySelector('#profile-portrait')?.addEventListener('contextmenu', event => event.preventDefault());
