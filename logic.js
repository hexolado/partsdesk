/*
 * logic.js - calculations with no screen code.
 * Everything here can be tested with:  node --test
 */
(function (root) {
  'use strict';

  const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

  /* ---------- Dates (always local, always YYYY-MM-DD) ---------- */

  function isoDate(d) {
    const p = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  function addDays(iso, days) {
    const [y, m, d] = iso.split('-').map(Number);
    return isoDate(new Date(y, m - 1, d + days));
  }

  /* Accepts 2027-01-15, 15/01/2027 and 15-01-2027. Returns YYYY-MM-DD or null. */
  function parseDate(text) {
    const s = String(text || '').trim();
    let y, m, d;
    let match = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (match) {
      [y, m, d] = match.slice(1).map(Number);
    } else {
      match = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
      if (!match) return null;
      [d, m, y] = match.slice(1).map(Number);
    }
    const date = new Date(y, m - 1, d);
    if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null;
    return isoDate(date);
  }

  /* ---------- CSV ---------- */

  /* Splits CSV text into rows of cells. Handles "quoted, cells" and "" escapes. */
  function splitCsv(text) {
    const rows = [];
    let row = [], cell = '', quoted = false;
    const src = String(text).replace(/^\uFEFF/, '');
    const firstLine = src.split(/\r?\n/)[0];
    const sep = firstLine.includes('\t') ? '\t' : (!firstLine.includes(',') && firstLine.includes(';') ? ';' : ',');
    for (let i = 0; i < src.length; i++) {
      const c = src[i];
      if (quoted) {
        if (c === '"' && src[i + 1] === '"') { cell += '"'; i++; }
        else if (c === '"') quoted = false;
        else cell += c;
      } else if (c === '"' && cell === '') quoted = true;
      else if (c === sep) { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else if (c !== '\r') cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.map((r) => r.map((x) => x.trim())).filter((r) => r.some((x) => x !== ''));
  }

  const HEADERS = {
    name: ['name', 'component', 'component name', 'item', 'part'],
    spec: ['specification', 'spec', 'specs', 'description', 'value'],
    qty: ['quantity', 'qty', 'count', 'nos'],
    by: ['required by', 'required by date', 'required-by date', 'date', 'needed by', 'due date']
  };

  /* Turns a component-list CSV into { items, errors }. Bad rows are reported, not dropped silently. */
  function parseComponentCsv(text) {
    const rows = splitCsv(text);
    if (!rows.length) return { items: [], errors: ['The file is empty.'] };
    const head = rows[0].map((h) => h.toLowerCase().replace(/_/g, ' ').trim());
    const col = {};
    for (const key in HEADERS) col[key] = head.findIndex((h) => HEADERS[key].includes(h));
    if (col.name < 0 || col.qty < 0) {
      return { items: [], errors: ['The first row must have the headings: name, specification, quantity, required_by.'] };
    }
    const items = [], errors = [];
    rows.slice(1).forEach((r, i) => {
      const get = (k) => (col[k] >= 0 ? r[col[k]] || '' : '');
      const item = { name: get('name'), spec: get('spec'), qty: get('qty').replace(/,/g, ''), by: '' };
      const line = 'Row ' + (i + 2);
      if (!item.name) errors.push(line + ': the component name is missing.');
      if (!/^\d+$/.test(item.qty) || Number(item.qty) < 1) {
        errors.push(line + ': quantity "' + get('qty') + '" is not a whole number above 0.');
        item.qty = '';
      }
      const rawDate = get('by');
      if (rawDate) {
        item.by = parseDate(rawDate) || '';
        if (!item.by) errors.push(line + ': date "' + rawDate + '" was not understood. Use DD/MM/YYYY or YYYY-MM-DD.');
      }
      items.push(item);
    });
    if (!items.length) errors.push('No components were found under the headings.');
    return { items, errors };
  }

  /* Builds CSV text. Cells that a spreadsheet could run as a formula are made plain text. */
  function toCsv(rows) {
    return rows.map((r) => r.map((v) => {
      let s = String(v == null ? '' : v);
      if (typeof v !== 'number' && /^[=+\-@\t]/.test(s)) s = "'" + s;
      return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }).join(',')).join('\r\n');
  }

  /* ---------- Quotations ---------- */

  /*
   * Works out one quotation against the request it answers.
   * total = (line amounts - bulk discount + delivery charge) + GST
   */
  function quoteTotals(request, quote) {
    const lines = request.items.map((item) => {
      const q = quote.lines.find((l) => l.itemId === item.id);
      if (!q || q.unitPrice == null) return { item, offered: false, gross: 0, net: 0 };
      const discounted = quote.discountPct > 0 && item.qty >= quote.discountMinQty;
      const gross = round2(q.unitPrice * item.qty);
      const net = round2(gross * (discounted ? 1 - quote.discountPct / 100 : 1));
      return { item, offered: true, unitPrice: q.unitPrice, stock: q.stock, short: q.stock < item.qty, discounted, gross, net };
    });
    const subtotal = round2(lines.reduce((s, l) => s + l.gross, 0));
    const discount = round2(subtotal - lines.reduce((s, l) => s + l.net, 0));
    const taxable = round2(subtotal - discount + (quote.deliveryCharge || 0));
    const gst = round2(taxable * (quote.gstPct || 0) / 100);
    return {
      quote, lines, subtotal, discount, gst,
      delivery: quote.deliveryCharge || 0,
      total: round2(taxable + gst),
      offeredCount: lines.filter((l) => l.offered).length,
      complete: lines.every((l) => l.offered && !l.short)
    };
  }

  const earliestNeed = (request) => request.items.map((i) => i.by).filter(Boolean).sort()[0] || null;

  /*
   * Compares all quotations for a request.
   * "Best value" = lowest total. "Fastest" = fewest delivery days.
   * Only quotations that cover every item in full can win, so a cheap
   * half-quotation is never shown as the best one.
   */
  function compareQuotes(request, quotes, asOf) {
    const need = earliestNeed(request);
    const cols = quotes.map((q) => {
      const t = quoteTotals(request, q);
      t.arrives = addDays(asOf, q.deliveryDays);
      t.late = !!need && t.arrives > need;
      return t;
    });
    const full = cols.filter((c) => c.complete);
    const minTotal = Math.min(...full.map((c) => c.total));
    const minDays = Math.min(...full.map((c) => c.quote.deliveryDays));
    cols.forEach((c) => {
      c.best = c.complete && c.total === minTotal;
      c.fastest = c.complete && c.quote.deliveryDays === minDays;
    });
    request.items.forEach((item, i) => {
      const offers = cols.map((c) => c.lines[i]).filter((l) => l.offered && !l.short);
      const low = Math.min(...offers.map((l) => l.net));
      cols.forEach((c) => { c.lines[i].lowest = c.lines[i].offered && !c.lines[i].short && c.lines[i].net === low; });
    });
    return { cols, need };
  }

  /* ---------- Other rules ---------- */

  const utilisation = (rows) => {
    const used = rows.reduce((s, r) => s + r.used, 0);
    const all = rows.reduce((s, r) => s + r.used + r.available, 0);
    return all ? Math.round((used / all) * 100) : 0;
  };

  const rating = (vendor) => (vendor.ratings.length
    ? Math.round(vendor.ratings.reduce((s, r) => s + r.stars, 0) / vendor.ratings.length * 10) / 10
    : null);

  /* Checks the 15-character GSTIN pattern only. It does not look the number up. */
  const looksLikeGstin = (s) => /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(s);

  const Logic = { round2, isoDate, addDays, parseDate, splitCsv, parseComponentCsv, toCsv, quoteTotals, compareQuotes, earliestNeed, utilisation, rating, looksLikeGstin };
  if (typeof module !== 'undefined' && module.exports) module.exports = Logic;
  else root.Logic = Logic;
})(typeof window !== 'undefined' ? window : globalThis);
