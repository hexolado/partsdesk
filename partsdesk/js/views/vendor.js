/*
 * vendor.js - screens for component sellers, and the platform reviewer who verifies them.
 */
(function () {
  'use strict';
  const { chip, date, money, count, plural, head, empty, panel, field, formError, track } = UI;

  const myQuote = (u, r) => Store.quotesFor(r.id).find((q) => q.vendorId === u.orgId);
  const isOpen = (r) => ['requested', 'quoted'].includes(r.status);
  const won = (u, r) => r.quoteId && Store.quote(r.quoteId).vendorId === u.orgId;
  /* A vendor never sees another vendor's quotation. */
  const visible = (u, r) => Store.vendor(u.orgId).status === 'verified' && (isOpen(r) || !!myQuote(u, r));

  const waiting = (u) => {
    const v = Store.vendor(u.orgId);
    return h`${head(v.name)}${panel(v.status === 'rejected' ? 'Your details need a change' : 'Your account is being checked', h`<p>${chip(v.status)}</p><p>${v.status === 'rejected' ? 'The reviewer wrote: “' + v.note + '”' : 'The platform reviewer checks your GSTIN and authorisation. Requests from colleges appear here once you are verified.'}</p>
      <dl class="details"><dt>GSTIN</dt><dd>${v.gstin}</dd><dt>Authorisation</dt><dd>${v.authorization}</dd></dl>`)}`;
  };

  const requestTable = (u, list) => h`<div class="table-wrap"><table class="stack"><thead><tr><th>Request</th><th>College</th><th>Components</th><th>Needed by</th><th>Your quotation</th><th></th></tr></thead><tbody>
    ${list.map((r) => { const q = myQuote(u, r), i = Store.inst(r.instId); return h`<tr><td data-l="Request"><strong>${r.title}</strong><br><span class="soft">${r.id}</span></td><td data-l="College">${i.name}<br><span class="soft">${i.area}</span></td><td data-l="Components">${r.items.length}</td><td data-l="Needed by">${date(Logic.earliestNeed(r))}</td><td data-l="Your quotation">${q ? money(Logic.quoteTotals(r, q).total) : 'Not sent'}</td><td><a class="btn ${q ? 'btn-line' : ''}" href="#/requests/${r.id}">${q ? 'Open' : 'Quote'}</a></td></tr>`; })}
  </tbody></table></div>`;

  Views.vendorHome = (u) => {
    const v = Store.vendor(u.orgId);
    if (v.status !== 'verified') return waiting(u);
    const open = Store.db.requests.filter(isOpen), todo = open.filter((r) => !myQuote(u, r)), orders = Store.db.requests.filter((r) => won(u, r));
    const send = orders.filter((r) => r.status === 'ordered' && !r.dispatched), returns = Store.db.returns.filter((x) => x.vendorId === u.orgId && ['raised', 'sent back'].includes(x.status));
    return h`${head(v.name, v.supplies, chip('verified', '✓ Verified'))}
      <ol class="pipeline"><li><b>${todo.length}</b><span>To quote</span></li><li><b>${open.length - todo.length}</b><span>Awaiting a decision</span></li><li><b>${send.length}</b><span>To dispatch</span></li><li><b>${returns.length}</b><span>Returns to handle</span></li></ol>
      ${panel('Requests waiting for your quotation', todo.length ? requestTable(u, todo) : h`<p>You have quoted on every open request.</p>`, h`<a href="#/requests">All open requests</a>`)}
      ${returns.length > 0 && panel('Returns to handle', h`<ul class="todo">${returns.map((x) => h`<li><div><strong>${x.qty} × ${x.name}</strong><span>${x.kind}, ${Store.inst(x.instId).name}</span></div><a class="btn btn-line" href="#/returns">Open</a></li>`)}</ul>`)}`;
  };

  Views.vendorRequests = (u) => {
    if (Store.vendor(u.orgId).status !== 'verified') return waiting(u);
    const open = Store.db.requests.filter(isOpen);
    return h`${head('Quotation requests', 'Open requests from colleges. You can change your quotation until the college approves one.')}${open.length ? requestTable(u, open) : empty('No open requests', 'New ones appear here as colleges send them.')}`;
  };

  Views.vendorOrders = (u) => {
    if (Store.vendor(u.orgId).status !== 'verified') return waiting(u);
    const list = Store.db.requests.filter((r) => won(u, r));
    return h`${head('Orders', 'Requests where a college approved your quotation.')}<div class="cards">${list.length ? list.map((r) => h`<article class="card"><div class="card-head"><div><h3><a href="#/requests/${r.id}">${r.title}</a></h3><p class="soft">${r.id} · ${Store.inst(r.instId).name}, ${Store.inst(r.instId).area}</p></div>${chip(r.status)}</div>
      <p>${money(Logic.quoteTotals(r, Store.quote(r.quoteId)).total)}, approval reference ${r.approval.ref}</p>${orderAction(r)}</article>`) : empty('No orders yet', 'Approved quotations will appear here.')}</div>`;
  };
  const orderAction = (r) => (r.status === 'approved' ? h`<p class="soft">Approved. Wait for the purchase order before you dispatch.</p>`
    : r.status === 'ordered' ? (r.dispatched ? h`<p class="soft">Dispatched on ${date(r.dispatched)}. The college confirms delivery.</p>` : h`<button class="btn" data-action="dispatched" data-id="${r.id}">Mark as dispatched</button>`) : '');

  Views.vendorRequest = (u, id) => {
    const r = Store.request(id);
    if (!r || !visible(u, r)) return empty('Request not found', 'It may be closed.', h`<a class="btn" href="#/requests">Open requests</a>`);
    const q = myQuote(u, r), i = Store.inst(r.instId), old = (it) => (q && q.lines.find((l) => l.itemId === it.id)) || {};
    const top = h`${head(r.title, r.id + ' · ' + i.name + ', ' + i.area)}${r.note && h`<p>Note from the college: ${r.note}</p>`}`;
    if (!isOpen(r)) {
      return h`${top}${track(r)}${panel(won(u, r) ? 'Your quotation was chosen' : 'This request is closed', h`${won(u, r) ? h`<p>Total ${money(Logic.quoteTotals(r, q).total)}, approval reference ${r.approval.ref}.</p>${orderAction(r)}` : h`<p>${r.status === 'cancelled' ? 'The college cancelled this request.' : 'The college chose another quotation.'}</p>`}
        <ul class="log">${r.items.map((it) => h`<li>${count(it.qty)} × ${it.name}, ${it.spec}</li>`)}</ul>`)}`;
    }
    return h`${top}<form data-form="quote" data-id="${r.id}" class="form" data-live="quoteTotal" novalidate>
      <fieldset><legend>Prices and stock</legend><p class="wide">Enter the price before GST. Leave the price blank for anything you do not supply.</p><div class="wide">
        ${r.items.map((it, n) => { const l = old(it); return h`<div class="quote-row"><div><strong>${it.name}</strong><span>${it.spec}</span><span>${count(it.qty)} pcs by ${date(it.by)}</span></div>
          <div class="field"><label for="p${n}">Unit price (₹)</label><input id="p${n}" name="price${n}" type="number" min="0" step="0.01" value="${l.unitPrice == null ? '' : l.unitPrice}"></div>
          <div class="field"><label for="s${n}">In stock</label><input id="s${n}" name="stock${n}" type="number" min="0" step="1" value="${l.unitPrice == null ? '' : l.stock}"></div></div>`; })}</div></fieldset>
      <fieldset><legend>Terms</legend>
        ${field('Bulk discount (%)', 'discountPct', { type: 'number', min: 0, max: 100, step: '0.1', value: q ? q.discountPct : 0 })}
        ${field('Discount from quantity', 'discountMinQty', { type: 'number', min: 1, step: 1, value: q ? q.discountMinQty : 50, hint: 'Applied to each component with at least this many' })}
        ${field('Delivery time (days)', 'deliveryDays', { type: 'number', min: 1, step: 1, value: q ? q.deliveryDays : '', hint: 'Your estimate, from the day of the order' })}
        ${field('Delivery charge (₹)', 'deliveryCharge', { type: 'number', min: 0, step: '0.01', value: q ? q.deliveryCharge : 0 })}
        ${field('GST (%)', 'gstPct', { type: 'number', min: 0, max: 100, step: '0.1', value: q ? q.gstPct : 18 })}
        ${field('Note', 'note', { value: q ? q.note : '' })}</fieldset>
      <p class="live-total wide" aria-live="polite"></p>
      ${formError}<div class="row wide"><button class="btn">${q ? 'Update quotation' : 'Send quotation'}</button><a class="btn btn-line" href="#/requests">Back</a></div></form>`;
  };

  const readQuote = (f, r) => ({ ...f, lines: r.items.map((_, n) => ({ price: f['price' + n], stock: f['stock' + n] })) });
  /* Updates the total while the vendor types. */
  Actions.quoteTotal = (form) => {
    const f = readQuote(Object.fromEntries(new FormData(form)), Store.request(form.dataset.id)), r = Store.request(form.dataset.id);
    const t = Logic.quoteTotals(r, { lines: r.items.map((it, n) => ({ itemId: it.id, unitPrice: f.lines[n].price === '' ? null : Number(f.lines[n].price), stock: Number(f.lines[n].stock) })), discountPct: Number(f.discountPct), discountMinQty: Number(f.discountMinQty), deliveryCharge: Number(f.deliveryCharge), gstPct: Number(f.gstPct) });
    form.querySelector('.live-total').innerHTML = h`<strong>${money(t.offeredCount ? t.total : 0)}</strong> total with GST, for ${t.offeredCount} of ${plural(r.items.length, 'component')}`;
  };
  Forms.quote = (f, form) => {
    const isNew = Store.saveQuote(form.dataset.id, readQuote(f, Store.request(form.dataset.id)));
    App.clean();
    location.hash = '#/requests';
    UI.toast(isNew ? 'Quotation sent to the college.' : 'Quotation updated.');
  };
  Actions.dispatched = (el) => { Store.markDispatched(el.dataset.id); UI.toast('Marked as dispatched.'); App.render(); };

  /* ---------- Platform reviewer ---------- */
  Views.adminHome = () => {
    const by = (s) => Store.db.vendors.filter((v) => v.status === s);
    const card = (v) => h`<article class="card"><div class="card-head"><h3>${v.name}</h3>${chip(v.status)}</div>
      <dl class="details"><dt>GSTIN</dt><dd>${v.gstin}</dd><dt>Authorisation</dt><dd>${v.authorization}</dd><dt>Supplies</dt><dd>${v.supplies}</dd><dt>Contact</dt><dd>${v.contact}, ${v.phone}, ${v.email}</dd>${v.note && h`<dt>Last note</dt><dd>${v.note}</dd>`}</dl>
      ${State.reject === v.id ? h`<form data-form="reject" data-id="${v.id}" class="form tight">${field('What is missing or wrong', 'note', { area: true, wide: true, required: true })}${formError}<div class="row wide"><button class="btn">Send</button><button type="button" class="btn btn-line" data-action="rejectOpen" data-id="">Back</button></div></form>`
        : h`<div class="row">${v.status !== 'verified' && h`<button class="btn" data-action="verify" data-id="${v.id}">Verify</button>`}${v.status !== 'rejected' && h`<button class="btn btn-line" data-action="rejectOpen" data-id="${v.id}">${v.status === 'verified' ? 'Remove verification' : 'Reject'}</button>`}</div>`}</article>`;
    return h`${head('Vendor verification', 'Check the GSTIN on the GST portal and read the authorisation letter before you verify. PartsDesk checks only the format of the number.')}
      ${panel('Waiting for a check', by('pending').length ? h`<div class="cards">${by('pending').map(card)}</div>` : h`<p>No vendor is waiting.</p>`)}
      ${by('rejected').length > 0 && panel('Rejected', h`<div class="cards">${by('rejected').map(card)}</div>`)}
      ${panel('Verified', h`<div class="cards two">${by('verified').map(card)}</div>`)}`;
  };
  Actions.verify = (el) => { Store.setVendor(el.dataset.id, 'verified', ''); UI.toast('Vendor verified. They can quote now.'); App.render(); };
  Actions.rejectOpen = (el) => { State.reject = el.dataset.id; App.render(); };
  Forms.reject = (f, form) => { Store.setVendor(form.dataset.id, 'rejected', f.note); State.reject = null; UI.toast('The vendor can see your note.'); App.render(); };
})();
