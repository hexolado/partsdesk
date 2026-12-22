/*
 * ui.js - small helpers shared by every screen.
 */
(function () {
  'use strict';

  /*
   * h`...` builds HTML and escapes every value put into it, so text typed by a
   * user can never run as code. Nested h`` results and arrays are kept as HTML.
   */
  class Html { constructor(s) { this.s = s; } toString() { return this.s; } }
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const out = (v) => (v == null || v === false || v === true ? '' : v instanceof Html ? v.s : Array.isArray(v) ? v.map(out).join('') : esc(v));
  const h = (parts, ...vals) => new Html(parts.reduce((s, p, i) => s + out(vals[i - 1]) + p));

  /* ---------- Formatting ---------- */
  const money = (n) => '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const count = (n) => n.toLocaleString('en-IN');
  const date = (iso) => {
    if (!iso) return '';
    const [y, m, d] = iso.split('-').map(Number);
    return d + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1] + ' ' + y;
  };
  const plural = (n, one, many) => count(n) + ' ' + (n === 1 ? one : many || one + 's');
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  /* ---------- Schematic symbols ---------- */
  const SYMBOLS = {
    resistor: 'M4 24h9l3-8 5 16 5-16 5 16 5-16 3 8h9',
    capacitor: 'M4 24h17M21 12v24M27 12v24M27 24h17',
    diode: 'M4 24h13M17 14v20l14-10zM31 14v20M31 24h13',
    transistor: 'M6 24h12M18 13v22M18 20l14-9V4M18 28l14 9v7M25 37l7 0-3-6',
    opamp: 'M13 8v32l24-16zM4 17h9M4 31h9M37 24h7M16 17h5M16 31h5M18.500 28.500v5',
    chip: 'M14 8h20v32H14zM21 8a3 3 0 0 0 6 0M6 15h8M6 24h8M6 33h8M34 15h8M34 24h8M34 33h8',
    inductor: 'M4 26h6a4.500 4.500 0 0 1 9 0a4.500 4.500 0 0 1 9 0a4.500 4.500 0 0 1 9 0h7',
    led: 'M4 28h13M17 18v20l14-10zM31 18v20M31 28h13M24 13l5-7M29 6l-5 1M29 6l0 5M32 15l5-7M37 8l-5 1M37 8l0 5',
    battery: 'M4 24h13M17 10v28M22 17v14M27 10v28M32 17v14M32 24h12'
  };
  const symbol = (name) => h`<svg class="symbol" viewBox="0 0 48 48" aria-hidden="true"><path d="${SYMBOLS[name]}"/></svg>`;

  /* ---------- Small pieces ---------- */
  const TONES = {
    requested: 'line', asked: 'line', pending: 'line', raised: 'line',
    quoted: 'blue', approved: 'blue', accepted: 'blue', 'sent back': 'blue', 'in review': 'blue', 'on loan': 'blue',
    ordered: 'brown', delivered: 'dark', returned: 'dark', completed: 'dark', verified: 'dark',
    overdue: 'maroon', declined: 'maroon', refused: 'maroon', rejected: 'maroon', cancelled: 'maroon'
  };
  const chip = (status, label) => h`<span class="chip chip-${TONES[status] || 'line'}">${label || cap(status)}</span>`;

  const stars = (v) => {
    const r = Logic.rating(v);
    return r == null ? h`<span>No ratings yet</span>` : h`<span class="nowrap">★ ${r.toFixed(1)} <span class="soft">(${v.ratings.length})</span></span>`;
  };

  const head = (title, text, actions) => h`<header class="page-head"><div><h1 tabindex="-1">${title}</h1>${text && h`<p>${text}</p>`}</div>${actions && h`<div class="row">${actions}</div>`}</header>`;
  const empty = (title, text, action) => h`<div class="empty"><strong>${title}</strong><p>${text}</p>${action}</div>`;
  const panel = (title, body, extra) => h`<section class="panel"><div class="panel-head"><h2>${title}</h2>${extra}</div>${body}</section>`;

  let fieldNo = 0;
  /* field('Label', 'name', { type, value, hint, required, options, area }) */
  const field = (label, name, o = {}) => {
    const id = 'f' + (++fieldNo) + name;
    const hint = o.hint ? id + 'h' : null;
    const at = h`id="${id}" name="${name}" ${o.required ? new Html('required') : ''} ${hint ? h`aria-describedby="${hint}"` : ''}`;
    let input;
    if (o.options) input = h`<select ${at}>${o.options.map((x) => { const [v, t] = Array.isArray(x) ? x : [x, x]; return h`<option value="${v}" ${v === o.value ? new Html('selected') : ''}>${t}</option>`; })}</select>`;
    else if (o.area) input = h`<textarea ${at} rows="3">${o.value}</textarea>`;
    else input = h`<input ${at} type="${o.type || 'text'}" value="${o.value == null ? '' : o.value}" ${o.min != null ? h`min="${o.min}"` : ''} ${o.max != null ? h`max="${o.max}"` : ''} ${o.step ? h`step="${o.step}"` : ''} ${o.auto ? h`autocomplete="${o.auto}"` : ''}>`;
    return h`<div class="field ${o.wide ? 'wide' : ''}"><label for="${id}">${label}</label>${input}${o.hint && h`<small id="${hint}">${o.hint}</small>`}</div>`;
  };
  const formError = h`<p class="form-error" role="alert" hidden></p>`;

  /* ---------- Progress line for a request ---------- */
  const STAGES = ['requested', 'quoted', 'approved', 'ordered', 'delivered'];
  const track = (r) => {
    const at = STAGES.indexOf(r.status);
    return h`<ol class="track">${STAGES.map((s, i) => {
      const done = r.history.find((x) => x.status === s);
      const state = done ? (i === at ? 'now' : 'done') : 'todo';
      return h`<li class="${state}" ${i === at ? new Html('aria-current="step"') : ''}><strong>${cap(s)}</strong><span>${done ? date(done.at) : 'Not yet'}</span></li>`;
    })}</ol>`;
  };

  function toast(message) {
    const el = document.getElementById('toast');
    el.textContent = message;
    el.hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => { el.hidden = true; }, 5000);
  }

  function download(filename, text) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\uFEFF' + text], { type: 'text/csv;charset=utf-8' }));
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  window.Html = Html;
  window.h = h;
  window.UI = { money, count, date, plural, cap, symbol, chip, stars, head, empty, panel, field, formError, track, STAGES, toast, download };

  /* Screens, button actions and form handlers register themselves here. */
  window.Views = {};
  window.Actions = {};
  window.Forms = {};
  window.State = {}; // temporary choices on the current screen, cleared when the page changes
})();
