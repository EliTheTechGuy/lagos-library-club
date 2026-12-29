// The little behaviour the site needs: the phone menu, the strip's pause button and the join form.

const nav = document.querySelector('.nav');
const toggle = nav?.querySelector('.nav__toggle');
if (toggle) {
  const set = open => {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? 'Close' : 'Menu';
  };
  toggle.addEventListener('click', () => set(!nav.classList.contains('is-open')));
  nav.querySelector('.nav__links').addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('is-open')) { set(false); toggle.focus(); } });
}

const ticker = document.querySelector('.ticker');
ticker?.querySelector('.ticker__pause').addEventListener('click', e => {
  e.currentTarget.setAttribute('aria-pressed', String(ticker.classList.toggle('is-paused')));
});

// The form is checked here, then posted to its data-endpoint. Without JavaScript it falls back to the mail app.
document.querySelectorAll('form[data-endpoint]').forEach(form => {
  form.noValidate = true;
  const status = form.querySelector('.form__status');
  const say = text => { status.textContent = text; };
  const fields = [...form.querySelectorAll('.field input, .field textarea')];
  const check = el => {
    const ok = el.checkValidity();
    if (ok) el.removeAttribute('aria-invalid'); else el.setAttribute('aria-invalid', 'true');
    document.getElementById(`${el.id}-err`).hidden = ok;
    return ok;
  };
  fields.forEach(el => el.addEventListener('input', () => { if (el.getAttribute('aria-invalid')) check(el); }));
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const bad = fields.filter(el => !check(el));
    if (bad.length) {
      say(bad.length === 1 ? '1 field to fix.' : `${bad.length} fields to fix.`);
      bad[0].focus();
      return;
    }
    const button = form.querySelector('[type="submit"]');
    button.disabled = true;
    say('Sending…');
    try {
      const res = await fetch(form.dataset.endpoint, { method: 'POST', body: new URLSearchParams(new FormData(form)), headers: { Accept: 'application/json' } });
      if (!res.ok) {
        // a 4xx answer says what to fix; anything else is a failed send
        const said = res.status < 500 ? (await res.json().catch(() => ({}))).error : '';
        throw Object.assign(new Error(String(res.status)), { said });
      }
      form.reset();
      say(form.dataset.sent);
    } catch (err) {
      say(err.said || form.dataset.failed);
    } finally {
      button.disabled = false;
    }
  });
});
