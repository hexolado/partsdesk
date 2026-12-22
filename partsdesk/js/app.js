/*
 * app.js - chooses the screen from the address (#/requests/REQ-1003), and connects
 * buttons and forms to their handlers.
 */
(function () {
  'use strict';
  const root = document.getElementById('app');
  let dirty = false; // the person has typed something that is not saved yet
  let lastHash = null;
  let carry = null;

  /* [address, screen for each role]. ":id" is passed to the screen. */
  const ROUTES = [
    ['home', { institution: 'institutionHome', vendor: 'vendorHome', admin: 'adminHome' }],
    ['requests', { institution: 'institutionRequests', vendor: 'vendorRequests' }],
    ['requests/new', { institution: 'newRequest' }],
    ['requests/new/:id', { institution: 'newRequest' }],
    ['requests/:id', { institution: 'institutionRequest', vendor: 'vendorRequest' }],
    ['orders', { vendor: 'vendorOrders' }],
    ['inventory', { institution: 'inventory' }],
    ['borrow', { institution: 'borrow' }],
    ['returns', { institution: 'returns', vendor: 'returns', admin: 'returns' }],
    ['vendors', { institution: 'vendors' }],
    ['vendors/:id', { institution: 'vendorProfile' }],
    ['account', { institution: 'account', vendor: 'account', admin: 'account' }]
  ];
  const PUBLIC = { '': 'landing', login: 'login', 'register/institution': 'registerInstitution', 'register/vendor': 'registerVendor' };
  const MENU = {
    institution: [['home', 'Home'], ['requests', 'Requests'], ['inventory', 'Inventory'], ['borrow', 'Borrowing'], ['returns', 'Returns'], ['vendors', 'Vendors'], ['account', 'Account']],
    vendor: [['home', 'Home'], ['requests', 'Requests'], ['orders', 'Orders'], ['returns', 'Returns'], ['account', 'Account']],
    admin: [['home', 'Vendors'], ['returns', 'Disputed returns'], ['account', 'Account']]
  };

  function match(path, role) {
    const parts = path.split('/');
    for (const [pattern, views] of ROUTES) {
      const want = pattern.split('/');
      if (want.length !== parts.length || !views[role]) continue;
      let id = null;
      if (want.every((w, i) => (w === ':id' ? (id = parts[i]) : w === parts[i]))) return { view: views[role], id };
    }
    return null;
  }

  function layout(u, path, body) {
    const org = u.role === 'institution' ? Store.inst(u.orgId).name : u.role === 'vendor' ? Store.vendor(u.orgId).name : 'Platform reviewer';
    const label = { institution: 'College account', vendor: 'Vendor account', admin: 'Review account' }[u.role];
    return h`<div class="app role-${u.role}"><aside class="side"><a class="brand" href="#/">PartsDesk</a><div class="who"><strong>${org}</strong><span>${label}</span></div>
      <nav aria-label="Sections">${MENU[u.role].map(([p, t]) => h`<a href="#/${p}" ${path.split('/')[0] === p ? new Html('aria-current="page"') : ''}>${t}</a>`)}</nav>
      <button class="btn signout" data-action="signOut">Sign out</button></aside><main id="main" class="content">${body}</main></div>`;
  }

  function render(focusTop) {
    const path = location.hash.replace(/^#\/?/, '');
    const moved = lastHash !== location.hash;
    if (moved) { for (const k in State) delete State[k]; Object.assign(State, carry); carry = null; }
    lastHash = location.hash;
    dirty = false;
    Store.load();
    const u = Store.user();
    let html;
    if (path in PUBLIC) html = Views[PUBLIC[path]]();
    else if (!u) { location.replace('#/login'); return; }
    else {
      const m = match(path, u.role);
      html = layout(u, path, m ? Views[m.view](u, m.id) : UI.empty('Page not found', 'This page is not part of your account.', h`<a class="btn" href="#/home">Go to home</a>`));
    }
    const y = window.scrollY;
    root.innerHTML = html;
    document.querySelectorAll('[data-live]').forEach((f) => Actions[f.dataset.live](f));
    const h1 = root.querySelector('h1');
    document.title = (path && h1 ? h1.textContent + ' | ' : '') + 'PartsDesk';
    window.scrollTo(0, moved || focusTop ? 0 : y);
    if ((moved && path) || focusTop) { if (h1) h1.focus({ preventScroll: true }); }
    const current = root.querySelector('.side [aria-current]');
    if (current) current.parentElement.scrollLeft = current.offsetLeft - 40;
  }

  function showError(e, form) {
    const known = e instanceof Store.Problem;
    if (!known) console.error(e);
    const message = known ? e.message : 'Something went wrong. Reload the page and try again.';
    const box = form && form.querySelector('.form-error');
    if (box) { box.textContent = message; box.hidden = false; box.scrollIntoView({ block: 'nearest' }); } else UI.toast(message);
  }

  document.addEventListener('click', async (ev) => {
    const el = ev.target.closest('[data-action]');
    if (!el) return;
    try { await Actions[el.dataset.action](el); } catch (e) { showError(e, el.closest('form')); }
  });

  document.addEventListener('submit', async (ev) => {
    const form = ev.target.closest('[data-form]');
    if (!form) return;
    ev.preventDefault();
    const box = form.querySelector('.form-error');
    if (box) box.hidden = true;
    try { await Forms[form.dataset.form](Object.fromEntries(new FormData(form)), form); } catch (e) { showError(e, form); }
  });

  document.addEventListener('input', (ev) => {
    dirty = true;
    const live = ev.target.closest('[data-live]');
    if (live) Actions[live.dataset.live](live);
  });

  const readFile = async (file, form) => { try { await Actions.readCsvFile(file); } catch (e) { showError(e, form); } };
  document.addEventListener('change', async (ev) => {
    if (ev.target.dataset.change !== 'csvFile') return;
    await readFile(ev.target.files[0], ev.target.form);
    ev.target.value = '';
  });
  document.addEventListener('dragover', (ev) => { if (ev.target.closest && ev.target.closest('[data-drop]')) ev.preventDefault(); });
  document.addEventListener('drop', (ev) => {
    const box = ev.target.closest && ev.target.closest('[data-drop]');
    if (!box) return;
    ev.preventDefault();
    readFile(ev.dataTransfer.files[0], box.closest('form'));
  });

  Actions.signOut = () => { Store.signOut(); location.hash = '#/login'; };

  /* When another tab changes the data, show it here too, unless something is half typed. */
  window.addEventListener('storage', (ev) => {
    if (ev.key !== Store.KEY) return;
    if (dirty) UI.toast('There is new activity. Finish here, then reload the page to see it.');
    else { render(); UI.toast('Updated with new activity.'); }
  });

  window.App = {
    render,
    clean: () => { dirty = false; },
    go: (hash, state) => { carry = state; location.hash = hash; }
  };
  window.addEventListener('hashchange', () => render());
  Store.load();
  render();
})();
