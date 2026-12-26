/* For screenshots of member pages (new-dawn kit, nd.py check): sign up a fresh account in the dialog, give it a few
   monsters and start a team. Resolves to window.SEED with the addresses that contain an id. */
(async function () {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function until(fn, what, ms) {
    const end = Date.now() + (ms || 30000);
    while (Date.now() < end) { try { const v = fn(); if (v) return v; } catch (e) {} await sleep(150); }
    throw new Error('timed out waiting for: ' + what);
  }
  const one = (s) => document.querySelector(s), all = (s) => Array.from(document.querySelectorAll(s));
  const shown = (el) => !!el && el.getClientRects().length > 0;
  const button = (re, root) => all((root ? root + ' ' : '') + 'button').find((b) => re.test(b.textContent) && shown(b));
  function type(input, value) {
    input.focus(); input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true })); input.dispatchEvent(new Event('change', { bubbles: true }));
  }
  async function open(hash) {
    if (location.hash !== hash) window.UI_READY = false;
    location.hash = hash;
    await until(() => window.UI_READY && location.hash === hash, hash);
    await sleep(400);
  }
  try {
    await until(() => window.PF && window.UI_READY, 'the app');
    const S = window.PF.debug.state;
    Object.assign(S.caught, { 'desk-slug': 7, 'snooze-goblin': 3, 'meeting-kraken': 1, 'lint-bunny': 1, 'printer-poltergeist': 2, 'pillow-imp': 1 });
    await open('#me');
    button(/Create account/).click();
    await until(() => one('.dlg.auth input[type=email]'), 'the sign-up dialog');
    await sleep(300);
    const pw = 'Pf-' + Math.random().toString(36).slice(2) + '-Kq7', fields = all('.dlg.auth input[type=password]');
    type(one('.dlg.auth input[type=email]'), 'shots' + Date.now() + Math.floor(Math.random() * 1000) + '@example.com');
    type(fields[0], pw); type(fields[1], pw);
    const tick = one('.dlg.auth input[type=checkbox]');
    if (tick && !tick.checked) tick.click();
    button(/^\s*Create account\s*$/, '.dlg.auth').click();
    await until(() => shown(one('.acct-email')) && !one('.dlg.auth'), 'signed up', 60000);
    await open('#office');
    type(one('.nd-pf-start input'), 'Third Floor');
    button(/Start a team/, '.nd-pf-start').click();
    await until(() => /^#organise\//.test(location.hash) && window.UI_READY && shown(one('.nd-pf-link')), 'the team', 30000);
    const start = button(/Set the date/);
    if (start) { start.click(); await until(() => one('.nd-pf-week'), 'the plan', 15000); }
    window.SEED = { home: '#home', organise: location.hash, join: '#join/' + one('.nd-pf-link').textContent.trim().split('/').pop() };
    return window.SEED;
  } catch (e) {
    return { error: String(e && e.message || e) };
  }
})();
