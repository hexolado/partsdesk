/*
 * shared.js - screens used by more than one role: returns, vendor network, account.
 */
(function () {
  'use strict';
  const { chip, date, head, empty, panel, stars, field, formError, cap } = UI;

  /* ---------- Returns ---------- */
  const BUTTONS = {
    vendor: { raised: [['accept', 'Accept'], ['decline', 'Decline']], 'sent back': [['complete', 'Mark as completed']] },
    institution: { declined: [['review', 'Ask for a review']], accepted: [['sendBack', 'Mark as sent back']] },
    admin: { 'in review': [['uphold', 'Accept the return'], ['refuse', 'Refuse the return']] }
  };
  const NEEDS_NOTE = { decline: 'Reason for declining', review: 'Why this should be reviewed', refuse: 'Reason for refusing' };
  const DONE = { accept: 'Return accepted.', decline: 'Return declined.', review: 'Sent for review.', uphold: 'Return accepted.', refuse: 'Return refused.', sendBack: 'Marked as sent back.', complete: 'Return completed.' };

  const returnCard = (x, role) => {
    const buttons = (BUTTONS[role] || {})[x.status] || [];
    const noting = State.returnNote && State.returnNote.id === x.id ? State.returnNote.action : null;
    return h`<article class="card"><div class="card-head"><div><h3>${x.name}, ${x.qty} pcs</h3><p class="soft">${x.spec} · Order ${x.reqId} · ${cap(x.kind)}</p></div>${chip(x.status)}</div>
      <p>${x.reason}</p>
      <p class="soft">${role === 'vendor' ? Store.inst(x.instId).name : Store.vendor(x.vendorId).name}</p>
      <ol class="log">${x.history.map((e) => h`<li><strong>${cap(e.status)}</strong> ${date(e.at)}, ${e.by}${e.note && h`<br>“${e.note}”`}</li>`)}</ol>
      ${noting
        ? h`<form data-form="returnNote" data-id="${x.id}" data-step="${noting}" class="form tight">${field(NEEDS_NOTE[noting], 'note', { area: true, wide: true, required: true })}${formError}<div class="row wide"><button class="btn">Send</button><button type="button" class="btn btn-line" data-action="returnNoteClose">Back</button></div></form>`
        : buttons.length > 0 && h`<div class="row">${buttons.map(([a, t], i) => h`<button class="btn ${i ? 'btn-line' : ''}" data-action="returnStep" data-id="${x.id}" data-step="${a}">${t}</button>`)}</div>`}
    </article>`;
  };

  Views.returns = (u) => {
    const mine = Store.db.returns.filter((x) => (u.role === 'admin' ? x.history.some((e) => e.status === 'in review') : u.role === 'vendor' ? x.vendorId === u.orgId : x.instId === u.orgId));
    const text = { institution: 'Raise a return from any delivered order. The vendor must answer, and you can ask for a review if it is declined.', vendor: 'Answer each request. If you decline, the college sees your reason and can ask for a review.', admin: 'Declined returns that a college asked us to look at again.' }[u.role];
    return h`${head('Returns and replacements', text)}<div class="cards">${mine.length ? mine.map((x) => returnCard(x, u.role)) : empty('No returns here', u.role === 'institution' ? 'Open a delivered order to raise one.' : 'New ones will appear on this page.')}</div>`;
  };

  Actions.returnStep = (el) => {
    const { id, step } = el.dataset;
    if (NEEDS_NOTE[step]) { State.returnNote = { id, action: step }; App.render(); return; }
    Store.stepReturn(id, step);
    UI.toast(DONE[step]);
    App.render();
  };
  Actions.returnNoteClose = () => { State.returnNote = null; App.render(); };
  Forms.returnNote = (f, form) => {
    Store.stepReturn(form.dataset.id, form.dataset.step, f.note);
    State.returnNote = null;
    UI.toast(DONE[form.dataset.step]);
    App.render();
  };

  /* ---------- Verified vendor network ---------- */
  Views.vendors = () => {
    const q = (State.vendorSearch || '').toLowerCase();
    const list = Store.db.vendors.filter((v) => v.status === 'verified' && (v.name + v.supplies + v.area).toLowerCase().includes(q));
    return h`${head('Verified vendors', 'Only vendors whose GSTIN and authorisation were checked by the platform reviewer are listed.')}
      <form data-form="vendorSearch" class="search" role="search"><label for="vs">Find by name, component or area</label><div class="row"><input id="vs" name="q" value="${State.vendorSearch || ''}"><button class="btn">Search</button></div></form>
      <div class="cards two">${list.length ? list.map((v) => h`<article class="card"><div class="card-head"><h3><a href="#/vendors/${v.id}">${v.name}</a></h3>${chip('verified', '✓ Verified')}</div><p>${v.supplies}</p><p class="soft">${v.area} · ${stars(v)}</p></article>`) : empty('No vendor matches', 'Try a shorter word, such as “sensor”.')}</div>`;
  };
  Forms.vendorSearch = (f) => { State.vendorSearch = f.q.trim(); App.render(); };

  Views.vendorProfile = (u, id) => {
    const v = Store.vendor(id);
    if (!v || v.status !== 'verified') return empty('Vendor not found', 'This vendor is not in the verified network.', h`<a class="btn" href="#/vendors">See verified vendors</a>`);
    return h`${head(v.name, v.supplies, chip('verified', '✓ Verified'))}
      ${panel('Details', h`<dl class="details"><dt>Verified on</dt><dd>${date(v.since)}</dd><dt>GSTIN</dt><dd>${v.gstin}</dd><dt>Authorisation</dt><dd>${v.authorization}</dd><dt>Area</dt><dd>${v.area}</dd><dt>Contact</dt><dd>${v.contact}, ${v.phone}, ${v.email}</dd></dl>`)}
      ${panel('Ratings', v.ratings.length ? h`<ul class="log">${v.ratings.map((r) => h`<li><strong>${'★'.repeat(r.stars)}</strong> ${r.stars} out of 5, ${Store.inst(r.instId).name}, ${date(r.at)}${r.text && h`<br>“${r.text}”`}</li>`)}</ul>` : h`<p>No ratings yet. Colleges can rate a vendor after a delivery.</p>`, stars(v))}`;
  };

  /* ---------- Account ---------- */
  Views.account = (u) => {
    const org = u.role === 'institution' ? Store.inst(u.orgId) : u.role === 'vendor' ? Store.vendor(u.orgId) : null;
    const rows = [['Name', u.name], ['Role', u.title], ['Email', u.email]];
    if (u.role === 'institution') rows.push(['College', org.name], ['Affiliation', org.affiliation], ['Department', org.department], ['Area', org.area], ['Labs', org.labs.join(', ')], ['Usual needs', org.profile || 'Not given']);
    if (u.role === 'vendor') rows.push(['Business', org.name], ['GSTIN', org.gstin], ['Authorisation', org.authorization], ['Supplies', org.supplies], ['Area', org.area], ['Phone', org.phone], ['Verification', cap(org.status)]);
    return h`${head('Account')}${panel('Your details', h`<dl class="details">${rows.map(([a, b]) => h`<dt>${a}</dt><dd>${b}</dd>`)}</dl>`)}
      ${panel('Demo data', h`<p>This prototype keeps its data in this browser. Resetting removes everything you added and brings back the samples.</p>
        <div class="row">${State.confirmReset ? h`<button class="btn" data-action="resetData">Yes, reset everything</button><button class="btn btn-line" data-action="resetNo">Keep my data</button>` : h`<button class="btn btn-line" data-action="resetAsk">Reset demo data</button>`}</div>`)}`;
  };
  Actions.resetAsk = () => { State.confirmReset = true; App.render(); };
  Actions.resetNo = () => { State.confirmReset = false; App.render(); };
  Actions.resetData = () => { Store.reset(); Store.signOut(); location.hash = '#/login'; UI.toast('Demo data is back to the samples.'); };
})();
