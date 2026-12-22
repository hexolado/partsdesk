/*
 * store.js - the only file that reads or writes data.
 *
 * The demo keeps its data in this browser (localStorage). To move to Firebase or
 * Supabase later, replace load/save/sign-in here; the screens call only Store.*.
 * Rules are checked here too, not only by hiding buttons.
 */
(function () {
  'use strict';
  const KEY = 'partsdesk.data.v1';
  const SESSION = 'partsdesk.user';
  const memory = {};

  /* A message that is safe and useful to show to the person. */
  class Problem extends Error {}
  const need = (ok, message) => { if (!ok) throw new Problem(message); };

  /* Storage that still works for one visit if the browser blocks it. */
  const box = (name) => ({
    get(k) { try { return window[name].getItem(k); } catch (e) { return memory[k] || null; } },
    set(k, v) { memory[k] = v; try { window[name].setItem(k, v); } catch (e) { /* kept in memory */ } },
    del(k) { delete memory[k]; try { window[name].removeItem(k); } catch (e) { /* nothing to do */ } }
  });
  const disk = box('localStorage');
  const tab = box('sessionStorage'); // one sign-in per tab, so two roles can be open side by side

  let db = null;
  function load() {
    try { db = JSON.parse(disk.get(KEY)); } catch (e) { db = null; }
    if (!db || db.version !== 1) { db = window.makeSeed(); save(); }
    return db;
  }
  function save() { disk.set(KEY, JSON.stringify(db)); }

  /* Always re-read before changing, so two open tabs do not overwrite each other. */
  function change(fn) {
    load();
    const result = fn(db);
    save();
    return result;
  }
  const newId = (prefix) => prefix + db.nextId++;
  const today = () => Logic.isoDate(new Date());

  /* ---------- Sign-in ---------- */

  async function hash(password, salt) {
    const text = salt + ':' + password;
    if (window.crypto && crypto.subtle) {
      const enc = new TextEncoder();
      const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
      const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: 100000, hash: 'SHA-256' }, key, 256);
      return 's' + Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, '0')).join('');
    }
    let h = 5381; // very old browsers only
    for (const c of text) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0;
    return 'w' + h;
  }

  const user = () => db.users.find((u) => u.id === tab.get(SESSION)) || null;
  const me = (role) => {
    const u = user();
    need(u && (!role || u.role === role), 'Please sign in with the right account to do this.');
    return u;
  };

  async function signIn(email, password) {
    load();
    const u = db.users.find((x) => x.email === email.trim().toLowerCase());
    const ok = u && (u.demoPassword ? u.demoPassword === password : u.pass === await hash(password, u.salt));
    need(ok, 'That email and password do not match. Check both and try again.');
    tab.set(SESSION, u.id);
    return u;
  }

  async function register(role, f) {
    const email = f.email.trim().toLowerCase();
    need(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 'Enter a full email address.');
    need(f.password.length >= 6, 'Use at least 6 characters for the password.');
    const salt = String(Date.now()) + Math.random();
    const pass = await hash(f.password, salt);
    return change((d) => {
      need(!d.users.some((u) => u.email === email), 'That email already has an account. Sign in instead.');
      let org;
      if (role === 'institution') {
        const labs = f.labs.split(',').map((s) => s.trim()).filter(Boolean);
        need(f.orgName.trim() && labs.length, 'Enter the college name and at least one lab.');
        org = { id: newId('I'), name: f.orgName.trim(), affiliation: f.affiliation.trim(), area: f.area.trim(), department: f.department.trim(), labs, profile: f.profile.trim() };
        d.institutions.push(org);
      } else {
        const gstin = f.gstin.trim().toUpperCase();
        need(f.orgName.trim(), 'Enter the business name.');
        need(Logic.looksLikeGstin(gstin), 'The GSTIN should be 15 characters, like 29ABCDE1234F1Z5.');
        need(!d.vendors.some((v) => v.gstin === gstin), 'A vendor with this GSTIN is already registered.');
        org = { id: newId('V'), name: f.orgName.trim(), contact: f.name.trim(), phone: f.phone.trim(), email, area: f.area.trim(), gstin, authorization: f.authorization.trim(), supplies: f.supplies.trim(), status: 'pending', since: today(), note: '', ratings: [] };
        d.vendors.push(org);
      }
      const u = { id: newId('U'), role, orgId: org.id, name: f.name.trim(), title: (f.title || '').trim(), email, salt, pass };
      d.users.push(u);
      tab.set(SESSION, u.id);
      return u;
    });
  }

  /* ---------- Look-ups ---------- */

  const inst = (id) => db.institutions.find((x) => x.id === id);
  const vendor = (id) => db.vendors.find((x) => x.id === id);
  const request = (id) => db.requests.find((x) => x.id === id);
  const quote = (id) => db.quotes.find((x) => x.id === id);
  const quotesFor = (reqId) => db.quotes.filter((q) => q.reqId === reqId);
  const log = (thing, status, by, note) => { thing.status = status; thing.history.push({ status, at: today(), by, note: note || '' }); };
  const myRequest = (id) => {
    const u = me('institution'), r = request(id);
    need(r && r.instId === u.orgId, 'This request belongs to another institution.');
    return r;
  };

  /* Finds a stock line, or adds an empty one. */
  function stockLine(instId, lab, name, spec) {
    const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
    let row = db.inventory.find((n) => n.instId === instId && n.lab === lab && same(n.name, name) && same(n.spec, spec));
    if (!row) {
      row = { id: newId('N'), instId, lab, name, spec, available: 0, used: 0, lent: 0, borrowed: 0, required: 0 };
      db.inventory.push(row);
    }
    return row;
  }
  const whole = (v, label) => {
    const n = Number(v);
    need(String(v).trim() !== '' && Number.isInteger(n) && n > 0, label + ' must be a whole number above 0.');
    return n;
  };

  /* ---------- Requests and orders (institution) ---------- */

  const addRequest = (f) => change((d) => {
    const u = me('institution');
    need(f.title.trim(), 'Give the request a title.');
    need(inst(u.orgId).labs.includes(f.lab), 'Choose a lab.');
    need(f.items.length, 'Add at least one component.');
    const items = f.items.map((it, i) => {
      need(it.name.trim(), 'Row ' + (i + 1) + ': enter the component name.');
      need(it.by, 'Row ' + (i + 1) + ': choose the date you need it by.');
      need(it.by >= today(), 'Row ' + (i + 1) + ': the required-by date has already passed.');
      return { id: 'i' + (i + 1), name: it.name.trim(), spec: it.spec.trim(), qty: whole(it.qty, 'Row ' + (i + 1) + ': quantity'), by: it.by };
    });
    const r = { id: newId('REQ-'), instId: u.orgId, lab: f.lab, title: f.title.trim(), note: f.note.trim(), createdBy: u.name, status: '', quoteId: null, approval: null, dispatched: null, rated: false, items, history: [] };
    log(r, 'requested', u.name);
    d.requests.unshift(r);
    return r;
  });

  const cancelRequest = (id) => change(() => {
    const r = myRequest(id);
    need(['requested', 'quoted'].includes(r.status), 'Only a request that is not yet approved can be cancelled.');
    log(r, 'cancelled', me().name);
  });

  const approve = (id, quoteId, f) => change(() => {
    const r = myRequest(id), q = quote(quoteId);
    need(r.status === 'quoted' && q && q.reqId === id, 'This quotation can no longer be approved.');
    need(vendor(q.vendorId).status === 'verified', 'This vendor is not verified at the moment.');
    need(f.by.trim() && f.ref.trim(), 'Enter who approved it and the approval reference.');
    need(f.confirmed, 'Tick the box to confirm your institution has approved this purchase.');
    r.quoteId = quoteId;
    r.approval = { by: f.by.trim(), ref: f.ref.trim(), at: today() };
    log(r, 'approved', me().name, 'Reference ' + r.approval.ref);
  });

  const markOrdered = (id) => change(() => {
    const r = myRequest(id);
    need(r.status === 'approved', 'Only an approved request can be marked as ordered.');
    log(r, 'ordered', me().name);
  });

  /* Delivery adds the parts to the lab's stock and lowers what is still required. */
  const markDelivered = (id) => change(() => {
    const r = myRequest(id);
    need(r.status === 'ordered', 'Only an ordered request can be marked as delivered.');
    const q = quote(r.quoteId);
    r.items.forEach((it) => {
      if (!q.lines.some((l) => l.itemId === it.id && l.unitPrice != null)) return;
      const row = stockLine(r.instId, r.lab, it.name, it.spec);
      row.available += it.qty;
      row.required = Math.max(0, row.required - it.qty);
    });
    log(r, 'delivered', me().name);
  });

  const rate = (id, stars, text) => change(() => {
    const r = myRequest(id);
    need(r.status === 'delivered' && !r.rated, 'You can rate each delivered order once.');
    need(stars >= 1 && stars <= 5, 'Choose a rating from 1 to 5.');
    vendor(quote(r.quoteId).vendorId).ratings.push({ instId: r.instId, stars, text: text.trim(), at: today() });
    r.rated = true;
  });

  /* ---------- Quotations (vendor) ---------- */

  const saveQuote = (reqId, f) => change((d) => {
    const u = me('vendor'), r = request(reqId);
    need(vendor(u.orgId).status === 'verified', 'Your account must be verified before you can quote.');
    need(r && ['requested', 'quoted'].includes(r.status), 'This request is closed to new quotations.');
    const num = (v, label, max) => {
      const n = Number(v === '' ? 0 : v);
      need(Number.isFinite(n) && n >= 0 && (max == null || n <= max), label + ' must be ' + (max == null ? '0 or more.' : 'between 0 and ' + max + '.'));
      return n;
    };
    const lines = r.items.map((it, i) => {
      const raw = f.lines[i];
      if (raw.price === '') return { itemId: it.id, unitPrice: null, stock: 0 };
      const price = num(raw.price, it.name + ': price');
      need(price > 0, it.name + ': enter a price above 0, or leave it blank if you do not supply it.');
      need(raw.stock !== '', it.name + ': enter how many you have in stock.');
      const stock = num(raw.stock, it.name + ': stock');
      need(Number.isInteger(stock), it.name + ': stock must be a whole number.');
      return { itemId: it.id, unitPrice: price, stock };
    });
    need(lines.some((l) => l.unitPrice != null), 'Enter a price for at least one component.');
    const days = whole(f.deliveryDays, 'Delivery time');
    let q = d.quotes.find((x) => x.reqId === reqId && x.vendorId === u.orgId);
    const isNew = !q;
    if (isNew) { q = { id: newId('Q-'), reqId, vendorId: u.orgId }; d.quotes.push(q); }
    Object.assign(q, { at: today(), lines, deliveryDays: days, discountPct: num(f.discountPct, 'Bulk discount', 100), discountMinQty: Math.max(1, Math.round(num(f.discountMinQty, 'Discount quantity'))), deliveryCharge: num(f.deliveryCharge, 'Delivery charge'), gstPct: num(f.gstPct, 'GST', 100), note: f.note.trim() });
    if (r.status === 'requested') log(r, 'quoted', vendor(u.orgId).name);
    return isNew;
  });

  const markDispatched = (id) => change(() => {
    const u = me('vendor'), r = request(id);
    need(r && r.status === 'ordered' && !r.dispatched && quote(r.quoteId).vendorId === u.orgId, 'This order cannot be marked as dispatched.');
    r.dispatched = today();
  });

  /* ---------- Inventory ---------- */

  const addStock = (f) => change(() => {
    const u = me('institution');
    need(f.name.trim(), 'Enter the component name.');
    need(inst(u.orgId).labs.includes(f.lab), 'Choose a lab.');
    const n = (v) => { const x = Number(v || 0); need(Number.isInteger(x) && x >= 0, 'Quantities must be whole numbers, 0 or more.'); return x; };
    const a = n(f.available), r = n(f.required);
    need(a + r > 0, 'Enter how many are available or required.');
    const row = stockLine(u.orgId, f.lab, f.name, f.spec);
    row.available += a;
    row.required += r;
  });

  const moveStock = (id, move, qty) => change(() => {
    const u = me('institution'), row = db.inventory.find((x) => x.id === id);
    need(row && row.instId === u.orgId, 'This stock line belongs to another institution.');
    if (move === 'require') {
      const v = Number(qty);
      need(String(qty).trim() !== '' && Number.isInteger(v) && v >= 0, 'Required must be a whole number, 0 or more.');
      row.required = v;
      return;
    }
    const n = whole(qty, 'Quantity');
    if (move === 'add') row.available += n;
    else if (move === 'issue') { need(row.available >= n, 'Only ' + row.available + ' available to issue.'); row.available -= n; row.used += n; }
    else if (move === 'release') { need(row.used >= n, 'Only ' + row.used + ' are in use.'); row.used -= n; row.available += n; }
    else need(false, 'Choose what to do with the stock.');
  });

  /* ---------- Borrowing ---------- */

  const askLoan = (invId, f) => change((d) => {
    const u = me('institution'), row = d.inventory.find((x) => x.id === invId);
    need(row && row.instId !== u.orgId, 'Choose stock held by another institution.');
    const qty = whole(f.qty, 'Quantity');
    need(qty <= row.available, 'Only ' + row.available + ' are available to borrow.');
    need(f.due && f.due >= today(), 'Choose a return date from today onwards.');
    need(inst(u.orgId).labs.includes(f.lab), 'Choose a lab.');
    d.loans.unshift({ id: newId('L-'), lenderId: row.instId, lenderName: inst(row.instId).name, borrowerId: u.orgId, lab: f.lab, invId, name: row.name, spec: row.spec, qty, status: 'asked', due: f.due, at: today() });
  });

  /* A loan from a college that is not on the platform: only our side is tracked. */
  const recordLoan = (f) => change((d) => {
    const u = me('institution');
    need(f.lender.trim() && f.name.trim(), 'Enter the lender and the component name.');
    need(f.due, 'Choose the return date.');
    need(inst(u.orgId).labs.includes(f.lab), 'Choose a lab.');
    const qty = whole(f.qty, 'Quantity');
    stockLine(u.orgId, f.lab, f.name, f.spec).borrowed += qty;
    d.loans.unshift({ id: newId('L-'), lenderId: null, lenderName: f.lender.trim(), borrowerId: u.orgId, lab: f.lab, invId: null, name: f.name.trim(), spec: f.spec.trim(), qty, status: 'on loan', due: f.due, at: today() });
  });

  const answerLoan = (id, yes) => change(() => {
    const u = me('institution'), l = db.loans.find((x) => x.id === id);
    need(l && l.lenderId === u.orgId && l.status === 'asked', 'This loan request is already answered.');
    if (!yes) { l.status = 'declined'; return; }
    const row = db.inventory.find((x) => x.id === l.invId);
    need(row.available >= l.qty, 'You now have only ' + row.available + ' available.');
    row.available -= l.qty;
    row.lent += l.qty;
    stockLine(l.borrowerId, l.lab, l.name, l.spec).borrowed += l.qty;
    l.status = 'on loan';
  });

  /* The lender confirms the return. For an outside lender the borrower records it. */
  const closeLoan = (id) => change(() => {
    const u = me('institution'), l = db.loans.find((x) => x.id === id);
    need(l && l.status === 'on loan', 'This loan is already closed.');
    need(l.lenderId ? l.lenderId === u.orgId : l.borrowerId === u.orgId, 'The lending institution confirms the return.');
    if (l.lenderId) {
      const row = db.inventory.find((x) => x.id === l.invId);
      row.lent -= l.qty;
      row.available += l.qty;
    }
    const theirs = stockLine(l.borrowerId, l.lab, l.name, l.spec);
    theirs.borrowed = Math.max(0, theirs.borrowed - l.qty);
    l.status = 'returned';
  });

  /* ---------- Returns and replacements ---------- */

  const raiseReturn = (reqId, f) => change((d) => {
    const u = me('institution'), r = myRequest(reqId);
    need(r.status === 'delivered', 'Returns can be raised after delivery.');
    const it = r.items.find((x) => x.id === f.itemId);
    need(it, 'Choose the component.');
    const qty = whole(f.qty, 'Quantity');
    const already = d.returns.filter((x) => x.reqId === reqId && x.itemId === it.id && x.kind === 'return').reduce((s, x) => s + x.qty, 0);
    need(qty <= it.qty - already, 'The order had ' + it.qty + ' of these' + (already ? ' and ' + already + ' are already in a return.' : '.'));
    need(f.reason.trim().length >= 10, 'Describe the fault in a few words, so the vendor can act on it.');
    const x = { id: newId('RT-'), reqId, instId: u.orgId, vendorId: quote(r.quoteId).vendorId, itemId: it.id, name: it.name, spec: it.spec, qty, kind: f.kind === 'return' ? 'return' : 'replacement', reason: f.reason.trim(), status: '', history: [] };
    log(x, 'raised', u.name);
    d.returns.unshift(x);
  });

  /*
   * raised -> accepted -> sent back -> completed
   * raised -> declined -> in review -> accepted, or refused
   * [action]: [who may do it, status it needs, status it gives]
   */
  const RETURN_STEPS = {
    accept: ['vendor', 'raised', 'accepted'],
    decline: ['vendor', 'raised', 'declined'],
    review: ['institution', 'declined', 'in review'],
    uphold: ['admin', 'in review', 'accepted'],
    refuse: ['admin', 'in review', 'refused'],
    sendBack: ['institution', 'accepted', 'sent back'],
    complete: ['vendor', 'sent back', 'completed']
  };
  const stepReturn = (id, action, note) => change(() => {
    const [role, from, to] = RETURN_STEPS[action];
    const u = me(role), x = db.returns.find((y) => y.id === id);
    need(x && x.status === from, 'This request has already moved on. Reload the page to see it.');
    if (role === 'vendor') need(x.vendorId === u.orgId, 'This return belongs to another vendor.');
    if (role === 'institution') need(x.instId === u.orgId, 'This return belongs to another institution.');
    if (['decline', 'refuse', 'review'].includes(action)) need((note || '').trim(), 'Give a reason, so the other side can see it.');
    const row = stockLine(x.instId, request(x.reqId).lab, x.name, x.spec);
    if (action === 'sendBack') row.available = Math.max(0, row.available - x.qty);
    if (action === 'complete' && x.kind === 'replacement') row.available += x.qty;
    log(x, to, u.name, (note || '').trim());
  });

  /* ---------- Vendor verification (admin) ---------- */

  const setVendor = (id, status, note) => change(() => {
    me('admin');
    need(status !== 'rejected' || note.trim(), 'Tell the vendor what is missing.');
    Object.assign(vendor(id), { status, note: note.trim(), since: today() });
  });

  window.Store = {
    KEY, Problem, load, user, signIn, register,
    signOut: () => tab.del(SESSION),
    reset: () => { db = window.makeSeed(); save(); },
    get db() { return db; },
    today, inst, vendor, request, quote, quotesFor,
    addRequest, cancelRequest, approve, markOrdered, markDelivered, rate,
    saveQuote, markDispatched, addStock, moveStock,
    askLoan, recordLoan, answerLoan, closeLoan, raiseReturn, stepReturn, setVendor
  };
})();
