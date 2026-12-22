/*
 * institution.js - screens for faculty and lab coordinators.
 */
(function () {
  'use strict';
  const { chip, date, money, count, plural, head, empty, panel, field, formError, track, stars, cap } = UI;
  const mine = (u) => Store.db.requests.filter((r) => r.instId === u.orgId);
  const overdue = (l) => l.status === 'on loan' && l.due < Store.today();

  /* ---------- Home ---------- */
  Views.institutionHome = (u) => {
    const reqs = mine(u), org = Store.inst(u.orgId), db = Store.db;
    const todo = [];
    reqs.forEach((r) => {
      const go = '#/requests/' + r.id;
      if (r.status === 'quoted') todo.push([go, r.title, plural(Store.quotesFor(r.id).length, 'quotation') + ' to compare', 'Compare']);
      if (r.status === 'approved') todo.push([go, r.title, 'Approved, not ordered yet', 'Place order']);
      if (r.status === 'ordered' && r.dispatched) todo.push([go, r.title, 'Dispatched on ' + date(r.dispatched), 'Confirm delivery']);
    });
    db.loans.forEach((l) => {
      if (l.lenderId === u.orgId && l.status === 'asked') todo.push(['#/borrow', Store.inst(l.borrowerId).name + ' wants to borrow ' + l.qty, l.name, 'Answer']);
      if (overdue(l) && l.borrowerId === u.orgId) todo.push(['#/borrow', 'Return ' + l.qty + ' × ' + l.name, 'Was due on ' + date(l.due) + ' to ' + l.lenderName, 'Open']);
      if (overdue(l) && l.lenderId === u.orgId) todo.push(['#/borrow', l.qty + ' × ' + l.name + ' not returned', 'Was due on ' + date(l.due) + ' from ' + Store.inst(l.borrowerId).name, 'Open']);
    });
    db.returns.forEach((x) => { if (x.instId === u.orgId && ['accepted', 'declined'].includes(x.status)) todo.push(['#/returns', x.name + ' ' + x.kind + ' ' + x.status, 'Order ' + x.reqId, 'Open']); });
    const stock = db.inventory.filter((n) => n.instId === u.orgId);
    return h`${head(org.name, org.department + ', ' + org.area, h`<a class="btn" href="#/requests/new">New request</a>`)}
      ${panel('Needs your attention', todo.length ? h`<ul class="todo">${todo.map(([href, a, b, c]) => h`<li><div><strong>${a}</strong><span>${b}</span></div><a class="btn btn-line" href="${href}">${c}</a></li>`)}</ul>` : h`<p>Nothing is waiting for you.</p>`)}
      ${panel('Requests by stage', h`<ol class="pipeline">${UI.STAGES.map((s) => h`<li><b>${reqs.filter((r) => r.status === s).length}</b><span>${cap(s)}</span></li>`)}</ol>`, h`<a href="#/requests">All requests</a>`)}
      ${panel('Lab stock in use', h`<div class="labs">${org.labs.map((lab) => {
        const rows = stock.filter((n) => n.lab === lab), pct = Logic.utilisation(rows);
        return h`<div><div class="labs-top"><strong>${lab}</strong><span>${rows.some((n) => n.used + n.available) ? pct + '% in use' : 'No stock recorded'}</span></div><div class="bar"><i style="width:${pct}%"></i></div></div>`;
      })}</div>`, h`<a href="#/inventory">Open inventory</a>`)}`;
  };

  /* ---------- Request list ---------- */
  Views.institutionRequests = (u) => {
    const all = mine(u), f = State.stage || 'all';
    const list = all.filter((r) => f === 'all' || r.status === f);
    return h`${head('Requests and orders', 'Each request moves from requested to delivered.', h`<a class="btn" href="#/requests/new">New request</a>`)}
      <div class="tabs" role="group" aria-label="Filter by stage">${['all', ...UI.STAGES].map((s) => h`<button data-action="stage" data-stage="${s}" aria-pressed="${String(f === s)}">${cap(s)}</button>`)}</div>
      ${list.length ? h`<div class="table-wrap"><table class="stack"><thead><tr><th>Request</th><th>Lab</th><th>Components</th><th>Needed by</th><th>Quotations</th><th>Stage</th></tr></thead><tbody>
        ${list.map((r) => h`<tr><td data-l="Request"><a href="#/requests/${r.id}"><strong>${r.title}</strong></a><br><span class="soft">${r.id}</span></td><td data-l="Lab">${r.lab}</td><td data-l="Components">${r.items.length}</td><td data-l="Needed by">${date(Logic.earliestNeed(r))}</td><td data-l="Quotations">${Store.quotesFor(r.id).length}</td><td data-l="Stage">${chip(r.status)}</td></tr>`)}
      </tbody></table></div>` : empty('No requests at this stage', 'Start one by typing a list or uploading a CSV.', h`<a class="btn" href="#/requests/new">New request</a>`)}`;
  };
  Actions.stage = (el) => { State.stage = el.dataset.stage; App.render(); };

  /* ---------- New request: multi-row form and CSV upload ---------- */
  let rowNo = 0;
  const itemRow = (it = {}) => {
    const n = ++rowNo, box = (label, name, type, value, extra) => h`<div class="field"><label for="r${n}${name}">${label}</label><input id="r${n}${name}" data-col="${name}" type="${type}" value="${value || ''}" ${extra || ''}></div>`;
    return h`<div class="item-row" data-row>${box('Component', 'name', 'text', it.name)}${box('Specification', 'spec', 'text', it.spec)}${box('Quantity', 'qty', 'number', it.qty, h`min="1" step="1"`)}${box('Required by', 'by', 'date', it.by, h`min="${Store.today()}"`)}<button type="button" class="btn btn-line" data-action="rowRemove" aria-label="Remove this component">Remove</button></div>`;
  };
  Views.newRequest = (u, prefill) => {
    const org = Store.inst(u.orgId);
    const needed = prefill === 'needed' ? Store.db.inventory.filter((n) => n.instId === u.orgId && n.required > 0) : [];
    const lab = State.fromLab || org.labs[0];
    const rows = needed.filter((n) => n.lab === lab);
    return h`${head('New request', 'It goes to every verified vendor on the platform.')}
      <form data-form="newRequest" class="form" novalidate>
        <fieldset><legend>About this request</legend>
          ${field('Title', 'title', { value: rows.length ? 'Stock needed for ' + lab : '', hint: 'For example, Semester 6 embedded lab kit' })}
          ${field('Lab', 'lab', { options: org.labs, value: lab })}
          ${field('Note for vendors', 'note', { area: true, wide: true, hint: 'Delivery point, packing or certificate needs' })}
        </fieldset>
        <fieldset><legend>Upload a list</legend>
          <div class="upload wide" data-drop><label for="csv"><strong>Choose a CSV file</strong> or drop it here</label><input id="csv" type="file" accept=".csv,text/csv,.txt" data-change="csvFile">
            <p>Headings: name, specification, quantity, required_by. You can check and edit the rows below before sending.</p>
            <div class="row"><button type="button" class="btn btn-line" data-action="csvSample">Fill with a sample list</button><button type="button" class="btn btn-line" data-action="csvTemplate">Download template</button></div></div>
          <div id="csv-result" class="wide" aria-live="polite"></div>
        </fieldset>
        <fieldset><legend>Components</legend><div id="rows" class="wide">${rows.length ? rows.map((n) => itemRow({ name: n.name, spec: n.spec, qty: n.required, by: Logic.addDays(Store.today(), 14) })) : itemRow()}</div>
          <div class="row wide"><button type="button" class="btn btn-line" data-action="rowAdd">Add a component</button></div></fieldset>
        ${formError}<div class="row wide"><button class="btn">Send to vendors</button><a class="btn btn-line" href="#/requests">Cancel</a></div>
      </form>`;
  };
  const rowsBox = () => document.getElementById('rows');
  const readRows = () => Array.from(rowsBox().querySelectorAll('[data-row]'), (row) => Object.fromEntries(Array.from(row.querySelectorAll('[data-col]'), (i) => [i.dataset.col, i.value])));
  const isBlank = (r) => !r.name.trim() && !r.spec.trim() && !r.qty && !r.by;

  Actions.rowAdd = () => { rowsBox().insertAdjacentHTML('beforeend', itemRow()); rowsBox().lastElementChild.querySelector('input').focus(); };
  Actions.rowRemove = (el) => {
    el.closest('[data-row]').remove();
    if (!rowsBox().children.length) rowsBox().insertAdjacentHTML('beforeend', itemRow());
    rowsBox().querySelector('input').focus();
  };
  function importCsv(text, source) {
    const { items, errors } = Logic.parseComponentCsv(text);
    if (items.length) {
      const keep = readRows().filter((r) => !isBlank(r));
      rowsBox().innerHTML = [...keep, ...items].map((r) => itemRow(r)).join('');
    }
    document.getElementById('csv-result').innerHTML = h`<p><strong>${plural(items.length, 'component')} added from ${source}.</strong></p>${errors.length > 0 && h`<p>Please fix these in the rows below:</p><ul class="errors">${errors.map((e) => h`<li>${e}</li>`)}</ul>`}`;
  }
  Actions.readCsvFile = async (file) => {
    if (!file) return;
    if (/\.xlsx?$/i.test(file.name)) throw new Store.Problem('That is an Excel file. In Excel choose Save As, then CSV, and upload that file.');
    if (file.size > 1e6) throw new Store.Problem('That file is over 1 MB. Split the list into smaller files.');
    importCsv(await file.text(), file.name);
  };
  const sampleCsv = () => {
    const d = (n) => Logic.addDays(Store.today(), n);
    return Logic.toCsv([['name', 'specification', 'quantity', 'required_by'],
      ['Temperature sensor', 'DHT22, digital', 25, d(15)], ['Relay module', '5 V, 1 channel, opto-isolated', 30, d(15)],
      ['Jumper wires', 'Male to female, 20 cm, pack of 40', 20, d(15)], ['LCD display', '16x2, I2C backpack', 25, d(20)], ['Electrolytic capacitor', '100 uF, 25 V', 200, d(20)]]);
  };
  Actions.csvSample = () => importCsv(sampleCsv(), 'the sample list');
  Actions.csvTemplate = () => UI.download('component-list-template.csv', sampleCsv());
  Forms.newRequest = (f) => {
    const r = Store.addRequest({ title: f.title, lab: f.lab, note: f.note, items: readRows().filter((x) => !isBlank(x)) });
    App.clean();
    location.hash = '#/requests/' + r.id;
    UI.toast('Request sent to verified vendors.');
  };

  /* ---------- One request: comparison, approval, tracking ---------- */
  const flags = (c) => h`${c.best && chip('delivered', 'Best value')}${c.fastest && chip('quoted', 'Fastest')}${!c.complete && chip('requested', 'Incomplete')}`;

  function sorted(cols) {
    const by = State.sort || 'total';
    const key = { total: (c) => c.total, days: (c) => c.quote.deliveryDays, rating: (c) => -(Logic.rating(Store.vendor(c.quote.vendorId)) || 0) }[by];
    return cols.slice().sort((a, b) => b.complete - a.complete || key(a) - key(b));
  }

  function comparison(r) {
    const quotes = Store.quotesFor(r.id).filter((q) => Store.vendor(q.vendorId).status === 'verified');
    if (!quotes.length) return panel('Quotations', h`<p>No quotations yet. Vendors can see this request now, and their replies will appear here.</p>`);
    const result = Logic.compareQuotes(r, quotes, Store.today()), cols = sorted(result.cols);
    const row = (label, cell, cls) => h`<tr class="${cls || ''}"><th scope="row">${label}</th>${cols.map((c) => h`<td>${cell(c)}</td>`)}</tr>`;
    return panel('Compare ' + plural(quotes.length, 'quotation'), h`
      <div class="tools"><div class="tabs" role="group" aria-label="Sort quotations">${[['total', 'Lowest total'], ['days', 'Fastest delivery'], ['rating', 'Highest rating']].map(([k, t]) => h`<button data-action="sortQuotes" data-key="${k}" aria-pressed="${String((State.sort || 'total') === k)}">${t}</button>`)}</div>
        <div class="row"><button class="btn btn-line" data-action="exportQuotes" data-id="${r.id}">Download CSV</button><button class="btn btn-line" data-action="print">Print</button></div></div>
      <div class="table-wrap" tabindex="0" role="region" aria-label="Quotation comparison, scrolls sideways"><table class="compare">
        <thead><tr><th scope="col">Component</th>${cols.map((c) => { const v = Store.vendor(c.quote.vendorId); return h`<th scope="col" class="${c.best ? 'best' : ''}"><a href="#/vendors/${v.id}">${v.name}</a><span>${stars(v)}</span><span class="chips">${flags(c)}</span></th>`; })}</tr></thead>
        <tbody>${r.items.map((it, i) => h`<tr><th scope="row">${it.name}<span>${it.spec}</span><span>${count(it.qty)} pcs</span></th>${cols.map((c) => {
          const l = c.lines[i];
          return h`<td class="${l.lowest ? 'low' : ''}">${l.offered ? h`<b>${money(l.net)}</b><span>${money(l.unitPrice)} each${l.discounted && ', less ' + c.quote.discountPct + '%'}</span><span>${l.short ? 'Only ' + count(l.stock) + ' in stock' : 'In stock'}${l.lowest && ' · lowest'}</span>` : h`<span>Not offered</span>`}</td>`;
        })}</tr>`)}
        ${row('Bulk discount', (c) => (c.discount ? '− ' + money(c.discount) : 'None'), 'sum')}
        ${row('Delivery charge', (c) => (c.delivery ? money(c.delivery) : 'Free'))}
        ${row('GST', (c) => h`${money(c.gst)}<span>${c.quote.gstPct}%</span>`)}
        ${row('Total cost', (c) => h`<b class="total">${money(c.total)}</b>${!c.complete && h`<span>${c.offeredCount < r.items.length ? c.offeredCount + ' of ' + r.items.length + ' components' : 'Not enough stock'}</span>`}`, 'grand')}
        ${row('Estimated delivery', (c) => h`${plural(c.quote.deliveryDays, 'day')}<span>${c.late ? 'After your date, ' + date(result.need) : 'Within your date if ordered today'}</span>`)}
        ${row('Vendor note', (c) => c.quote.note || 'None')}
        <tr class="no-print"><th scope="row">Your choice</th>${cols.map((c) => h`<td><button class="btn ${c.best ? '' : 'btn-line'}" data-action="chooseQuote" data-id="${c.quote.id}">Choose</button></td>`)}</tr>
        </tbody></table></div>
      <p class="soft">Best value is the lowest total among quotations that cover every component in full. Delivery times are vendor estimates, not guarantees.</p>`);
  }

  const approvalPanel = (r) => {
    const q = Store.quote(State.choose);
    if (!q || r.status !== 'quoted') return '';
    const t = Logic.quoteTotals(r, q);
    return h`<div id="approval">${panel('Record approval for ' + Store.vendor(q.vendorId).name, h`<p>Total ${money(t.total)}, delivery in about ${plural(q.deliveryDays, 'day')}.${!t.complete && ' This quotation does not cover everything you asked for.'} Finish your institution's own approval first, then record it here.</p>
      <form data-form="approve" data-id="${r.id}" class="form tight">${field('Approved by', 'by', { required: true, hint: 'Name or post, such as Head of Department' })}${field('Approval reference', 'ref', { required: true, hint: 'File, indent or purchase order number' })}
        <label class="check wide"><input type="checkbox" name="confirmed" value="yes"> Our institution has approved this purchase through its own procedure.</label>
        ${formError}<div class="row wide"><button class="btn">Record approval</button><button type="button" class="btn btn-line" data-action="chooseQuote" data-id="">Back</button></div></form>`)}</div>`;
  };

  const orderPanel = (r) => {
    const q = Store.quote(r.quoteId), v = Store.vendor(q.vendorId), t = Logic.quoteTotals(r, q);
    return panel('Chosen quotation', h`<dl class="details"><dt>Vendor</dt><dd><a href="#/vendors/${v.id}">${v.name}</a></dd><dt>Contact</dt><dd>${v.contact}, ${v.phone}</dd><dt>Total cost</dt><dd>${money(t.total)}, including GST</dd><dt>Estimated delivery</dt><dd>${plural(q.deliveryDays, 'day')} after ordering</dd><dt>Approved by</dt><dd>${r.approval.by}, ${r.approval.ref}, ${date(r.approval.at)}</dd>${r.dispatched && h`<dt>Dispatched</dt><dd>${date(r.dispatched)}</dd>`}</dl>
      ${r.status === 'approved' && h`<p>Send the purchase order to the vendor in your usual way, then mark it here.</p><button class="btn" data-action="ordered" data-id="${r.id}">Mark as ordered</button>`}
      ${r.status === 'ordered' && h`<p>${r.dispatched ? 'The vendor has dispatched this order.' : 'Waiting for the vendor to dispatch.'} Confirm only after you have checked the parts. They will be added to ${r.lab}.</p><button class="btn" data-action="delivered" data-id="${r.id}">Confirm delivery</button>`}`);
  };

  const afterPanel = (r) => h`
    ${panel('Problem with a part?', h`<form data-form="raiseReturn" data-id="${r.id}" class="form tight">
      ${field('Component', 'itemId', { options: r.items.map((i) => [i.id, i.name]) })}${field('Quantity', 'qty', { type: 'number', min: 1, step: 1, required: true })}
      ${field('What you want', 'kind', { options: [['replacement', 'Replacement'], ['return', 'Return']] })}
      ${field('What is wrong', 'reason', { area: true, wide: true, required: true, hint: 'Say how you tested it' })}
      ${formError}<div class="row wide"><button class="btn">Send to vendor</button></div></form>`, h`<a href="#/returns">All returns</a>`)}
    ${!r.rated && panel('Rate this vendor', h`<form data-form="rate" data-id="${r.id}" class="form tight">${field('Rating', 'stars', { options: [['5', '5, very good'], ['4', '4, good'], ['3', '3, average'], ['2', '2, poor'], ['1', '1, very poor']] })}${field('Comment', 'text', {})}${formError}<div class="row wide"><button class="btn">Send rating</button></div></form>`)}`;

  Views.institutionRequest = (u, id) => {
    const r = Store.request(id);
    if (!r || r.instId !== u.orgId) return empty('Request not found', 'It may belong to another institution.', h`<a class="btn" href="#/requests">All requests</a>`);
    const open = ['requested', 'quoted'].includes(r.status);
    return h`${head(r.title, r.id + ' · ' + r.lab + ' · raised by ' + r.createdBy, open && (State.confirmCancel ? h`<button class="btn" data-action="cancelYes" data-id="${r.id}">Yes, cancel it</button><button class="btn btn-line" data-action="cancelAsk" data-no="1">Keep it</button>` : h`<button class="btn btn-line" data-action="cancelAsk">Cancel request</button>`))}
      ${r.status === 'cancelled' ? h`<p>${chip('cancelled')} This request was cancelled. Vendors can no longer quote.</p>` : track(r)}
      ${open && comparison(r)}${approvalPanel(r)}${r.quoteId && orderPanel(r)}${r.status === 'delivered' && afterPanel(r)}
      ${panel('Components', h`<div class="table-wrap"><table class="stack"><thead><tr><th>Component</th><th>Specification</th><th>Quantity</th><th>Required by</th></tr></thead><tbody>${r.items.map((i) => h`<tr><td data-l="Component">${i.name}</td><td data-l="Specification">${i.spec || 'Not given'}</td><td data-l="Quantity">${count(i.qty)}</td><td data-l="Required by">${date(i.by)}</td></tr>`)}</tbody></table></div>${r.note && h`<p>Note: ${r.note}</p>`}`)}`;
  };

  Actions.sortQuotes = (el) => { State.sort = el.dataset.key; App.render(); };
  Actions.print = () => window.print();
  Actions.chooseQuote = (el) => {
    State.choose = el.dataset.id;
    App.render();
    const box = document.getElementById('approval');
    if (box) { box.scrollIntoView(); box.querySelector('input').focus({ preventScroll: true }); }
  };
  Actions.cancelAsk = (el) => { State.confirmCancel = !el.dataset.no; App.render(); };
  Actions.cancelYes = (el) => { Store.cancelRequest(el.dataset.id); UI.toast('Request cancelled.'); App.render(); };
  Actions.ordered = (el) => { Store.markOrdered(el.dataset.id); UI.toast('Marked as ordered. The vendor can see it.'); App.render(); };
  Actions.delivered = (el) => { Store.markDelivered(el.dataset.id); UI.toast('Delivery confirmed and stock updated.'); App.render(); };
  Actions.exportQuotes = (el) => {
    const r = Store.request(el.dataset.id);
    const cols = sorted(Logic.compareQuotes(r, Store.quotesFor(r.id).filter((q) => Store.vendor(q.vendorId).status === 'verified'), Store.today()).cols);
    const line = (label, fn) => [label, '', '', ...cols.map(fn)];
    UI.download(r.id + '-comparison.csv', Logic.toCsv([
      ['Component', 'Specification', 'Quantity', ...cols.map((c) => Store.vendor(c.quote.vendorId).name)],
      ...r.items.map((it, i) => [it.name, it.spec, it.qty, ...cols.map((c) => (c.lines[i].offered ? c.lines[i].net : 'Not offered'))]),
      line('Delivery charge', (c) => c.delivery), line('GST', (c) => c.gst), line('Total cost', (c) => c.total),
      line('Delivery days', (c) => c.quote.deliveryDays), line('Covers everything', (c) => (c.complete ? 'Yes' : 'No'))]));
  };
  Forms.approve = (f, form) => { Store.approve(form.dataset.id, State.choose, { by: f.by, ref: f.ref, confirmed: !!f.confirmed }); State.choose = null; UI.toast('Approval recorded.'); App.render(true); };
  Forms.raiseReturn = (f, form) => { Store.raiseReturn(form.dataset.id, f); App.clean(); location.hash = '#/returns'; UI.toast('Sent to the vendor.'); };
  Forms.rate = (f, form) => { Store.rate(form.dataset.id, Number(f.stars), f.text); UI.toast('Thank you. Your rating is on the vendor profile.'); App.render(); };

  /* ---------- Inventory ---------- */
  Views.inventory = (u) => {
    const org = Store.inst(u.orgId), lab = State.lab || 'all', q = (State.stockSearch || '').toLowerCase();
    const all = Store.db.inventory.filter((n) => n.instId === u.orgId);
    const rows = all.filter((n) => (lab === 'all' || n.lab === lab) && (n.name + n.spec).toLowerCase().includes(q));
    const sum = (k) => rows.reduce((s, n) => s + n[k], 0);
    const KEYS = [['available', 'Available'], ['used', 'In use'], ['borrowed', 'Borrowed'], ['lent', 'Lent out'], ['required', 'Required']];
    const needLabs = org.labs.filter((l) => all.some((n) => n.lab === l && n.required > 0));
    return h`${head('Inventory', 'What every lab has, is using, has borrowed and still needs.', h`<button class="btn" data-action="stockForm">${State.stockForm ? 'Close form' : 'Add stock'}</button>`)}
      ${State.stockForm && panel('Add stock', h`<form data-form="addStock" class="form tight">${field('Component', 'name', { required: true })}${field('Specification', 'spec')}${field('Lab', 'lab', { options: org.labs, value: lab })}${field('Available', 'available', { type: 'number', min: 0, step: 1 })}${field('Required', 'required', { type: 'number', min: 0, step: 1, hint: 'How many more the lab needs' })}${formError}<div class="row wide"><button class="btn">Save</button></div></form>`)}
      <div class="tools"><div class="tabs" role="group" aria-label="Filter by lab">${['all', ...org.labs].map((l) => h`<button data-action="lab" data-lab="${l}" aria-pressed="${String(lab === l)}">${l === 'all' ? 'All labs' : l}</button>`)}</div>
        <form data-form="stockSearch" class="search" role="search"><label for="ss">Find a component</label><div class="row"><input id="ss" name="q" value="${State.stockSearch || ''}"><button class="btn btn-line">Search</button></div></form></div>
      <ol class="pipeline">${KEYS.map(([k, t]) => h`<li><b>${count(sum(k))}</b><span>${t}</span></li>`)}</ol>
      ${rows.length ? h`<div class="table-wrap"><table class="stack"><thead><tr><th>Component</th><th>Lab</th>${KEYS.map(([, t]) => h`<th>${t}</th>`)}<th>Change</th></tr></thead><tbody>
        ${rows.map((n) => h`<tr><td data-l="Component"><strong>${n.name}</strong><br><span class="soft">${n.spec}</span></td><td data-l="Lab">${n.lab}</td>${KEYS.map(([k, t]) => h`<td data-l="${t}" class="${k === 'required' && n.required ? 'low' : ''}">${count(n[k])}</td>`)}<td data-l="Change"><button class="btn btn-line" data-action="stockEdit" data-id="${n.id}" aria-expanded="${String(State.edit === n.id)}">Update</button></td></tr>
          ${State.edit === n.id && h`<tr class="edit"><td colspan="8"><form data-form="moveStock" data-id="${n.id}" class="form tight">${field('What changed', 'move', { options: [['issue', 'Issue to students (available to in use)'], ['release', 'Back from students (in use to available)'], ['add', 'Add new stock'], ['require', 'Set how many are required']] })}${field('Quantity', 'qty', { type: 'number', min: 0, step: 1, required: true })}${formError}<div class="row wide"><button class="btn">Save</button></div></form></td></tr>`}`)}
      </tbody></table></div>` : empty('No stock matches', 'Clear the search, choose another lab or add stock.')}
      ${needLabs.length > 0 && panel('Request what is missing', h`<p>Start a request with the required quantities already filled in.</p><div class="row">${needLabs.map((l) => h`<button class="btn btn-line" data-action="requestNeeded" data-lab="${l}">${l}</button>`)}</div>`)}`;
  };
  Actions.lab = (el) => { State.lab = el.dataset.lab; App.render(); };
  Actions.stockForm = () => { State.stockForm = !State.stockForm; App.render(); };
  Actions.stockEdit = (el) => { State.edit = State.edit === el.dataset.id ? null : el.dataset.id; App.render(); };
  Actions.requestNeeded = (el) => { App.go('#/requests/new/needed', { fromLab: el.dataset.lab }); };
  Forms.stockSearch = (f) => { State.stockSearch = f.q.trim(); App.render(); };
  Forms.addStock = (f) => { Store.addStock(f); State.stockForm = false; UI.toast('Stock saved.'); App.render(); };
  Forms.moveStock = (f, form) => { Store.moveStock(form.dataset.id, f.move, f.qty); State.edit = null; UI.toast('Stock updated.'); App.render(); };

  /* ---------- Borrowing ---------- */
  Views.borrow = (u) => {
    const db = Store.db, org = Store.inst(u.orgId), q = (State.borrowSearch || '').toLowerCase();
    const others = db.inventory.filter((n) => n.instId !== u.orgId && n.available > 0 && (n.name + n.spec).toLowerCase().includes(q));
    const loans = db.loans.filter((l) => l.lenderId === u.orgId || l.borrowerId === u.orgId);
    const loanRow = (l) => {
      const out = l.lenderId === u.orgId;
      return h`<li><div><strong>${l.qty} × ${l.name}</strong><span>${out ? (l.status === 'asked' ? 'Asked by ' : l.status === 'declined' ? 'Declined for ' : 'Lent to ') + Store.inst(l.borrowerId).name : (['asked', 'declined'].includes(l.status) ? 'Requested from ' : 'Borrowed from ') + l.lenderName} · return by ${date(l.due)}</span></div><div class="row">${overdue(l) ? chip('overdue') : chip(l.status)}
        ${out && l.status === 'asked' && h`<button class="btn" data-action="loanYes" data-id="${l.id}">Lend</button><button class="btn btn-line" data-action="loanNo" data-id="${l.id}">Decline</button>`}
        ${l.status === 'on loan' && (out || !l.lenderId) && h`<button class="btn btn-line" data-action="loanClose" data-id="${l.id}">Mark as returned</button>`}</div></li>`;
    };
    return h`${head('Borrowing', 'Use spare stock in nearby colleges before buying new.', h`<button class="btn btn-line" data-action="outsideLoan">${State.outside ? 'Close form' : 'Record an outside loan'}</button>`)}
      ${State.outside && panel('Record a loan from a college not on PartsDesk', h`<form data-form="recordLoan" class="form tight">${field('Lent by', 'lender', { required: true })}${field('Component', 'name', { required: true })}${field('Specification', 'spec')}${field('Quantity', 'qty', { type: 'number', min: 1, step: 1, required: true })}${field('For lab', 'lab', { options: org.labs })}${field('Return by', 'due', { type: 'date', required: true })}${formError}<div class="row wide"><button class="btn">Save loan</button></div></form>`)}
      ${panel('Your loans', loans.length ? h`<ul class="todo">${loans.map(loanRow)}</ul>` : h`<p>No loans yet.</p>`)}
      ${panel('Available in other colleges', h`<form data-form="borrowSearch" class="search" role="search"><label for="bs">Find a component</label><div class="row"><input id="bs" name="q" value="${State.borrowSearch || ''}"><button class="btn btn-line">Search</button></div></form>
        ${others.length ? h`<ul class="todo">${others.map((n) => h`<li><div><strong>${n.name}</strong><span>${n.spec} · ${n.available} available · ${Store.inst(n.instId).name}, ${Store.inst(n.instId).area}</span></div><button class="btn btn-line" data-action="borrowOpen" data-id="${n.id}">${State.borrow === n.id ? 'Close' : 'Borrow'}</button>
          ${State.borrow === n.id && h`<form data-form="askLoan" data-id="${n.id}" class="form tight">${field('Quantity', 'qty', { type: 'number', min: 1, max: n.available, step: 1, required: true })}${field('For lab', 'lab', { options: org.labs })}${field('Return by', 'due', { type: 'date', min: Store.today(), required: true })}${formError}<div class="row wide"><button class="btn">Ask to borrow</button></div></form>`}</li>`)}</ul>` : h`<p>No college has this available right now.</p>`}`)}`;
  };
  Actions.outsideLoan = () => { State.outside = !State.outside; App.render(); };
  Actions.borrowOpen = (el) => { State.borrow = State.borrow === el.dataset.id ? null : el.dataset.id; App.render(); };
  Actions.loanYes = (el) => { Store.answerLoan(el.dataset.id, true); UI.toast('Lent. Both inventories are updated.'); App.render(); };
  Actions.loanNo = (el) => { Store.answerLoan(el.dataset.id, false); UI.toast('Declined.'); App.render(); };
  Actions.loanClose = (el) => { Store.closeLoan(el.dataset.id); UI.toast('Marked as returned.'); App.render(); };
  Forms.borrowSearch = (f) => { State.borrowSearch = f.q.trim(); App.render(); };
  Forms.askLoan = (f, form) => { Store.askLoan(form.dataset.id, f); State.borrow = null; UI.toast('Sent. The other college will answer.'); App.render(); };
  Forms.recordLoan = (f) => { Store.recordLoan(f); State.outside = false; UI.toast('Loan recorded.'); App.render(); };
})();
