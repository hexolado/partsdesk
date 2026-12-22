/* Run with: node --test */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const L = require('../js/logic.js');

const request = { items: [{ id: 'a', qty: 100, by: '2027-02-10' }, { id: 'b', qty: 10, by: '2027-02-20' }] };
const quote = (over) => ({ lines: [{ itemId: 'a', unitPrice: 10, stock: 500 }, { itemId: 'b', unitPrice: 50, stock: 500 }], discountPct: 10, discountMinQty: 50, deliveryDays: 5, deliveryCharge: 100, gstPct: 18, ...over });

test('total = lines - bulk discount + delivery + GST', () => {
  const t = L.quoteTotals(request, quote());
  assert.equal(t.subtotal, 1500);
  assert.equal(t.discount, 100); // 10% on item a only, because b is under 50 pieces
  assert.equal(t.gst, 270);      // 18% of 1500
  assert.equal(t.total, 1770);
});

test('an incomplete quotation is never the best or the fastest', () => {
  const partial = quote({ lines: [{ itemId: 'a', unitPrice: 1, stock: 500 }, { itemId: 'b', unitPrice: null, stock: 0 }], deliveryDays: 1 });
  const short = quote({ lines: [{ itemId: 'a', unitPrice: 1, stock: 5 }, { itemId: 'b', unitPrice: 1, stock: 50 }], deliveryDays: 1 });
  const { cols } = L.compareQuotes(request, [partial, short, quote()], '2027-02-01');
  assert.deepEqual(cols.map((c) => c.best), [false, false, true]);
  assert.deepEqual(cols.map((c) => c.fastest), [false, false, true]);
});

test('late delivery is flagged against the earliest date', () => {
  const { cols } = L.compareQuotes(request, [quote({ deliveryDays: 9 }), quote({ deliveryDays: 10 })], '2027-02-01');
  assert.deepEqual(cols.map((c) => c.late), [false, true]);
});

test('CSV: quoted commas, Indian dates and bad rows', () => {
  const { items, errors } = L.parseComponentCsv('\uFEFFName,Specification,Qty,Required_by\r\n"Resistor, carbon","1/4 W ""5%""",1,15/01/2027\r\nDiode,1N4007,abc,31/02/2027\r\n');
  assert.deepEqual(items[0], { name: 'Resistor, carbon', spec: '1/4 W "5%"', qty: '1', by: '2027-01-15' });
  assert.equal(errors.length, 2);
});

test('CSV export cannot carry a spreadsheet formula', () => {
  assert.equal(L.toCsv([['=1+1', -5]]), "'=1+1,-5");
});

test('GSTIN format', () => {
  assert.ok(L.looksLikeGstin('29ABCDE1234F1Z5'));
  assert.ok(!L.looksLikeGstin('29ABCDE1234F1Z'));
});

test('only the five allowed colours are used', () => {
  const allowed = ['F5EFC6', '4D0E12', 'A5BCD6', '4A2E27', '231815'];
  const root = path.join(__dirname, '..');
  const files = ['index.html', 'favicon.svg', 'css/style.css', ...fs.readdirSync(path.join(root, 'js/views')).map((f) => 'js/views/' + f), 'js/ui.js', 'js/app.js'];
  for (const f of files) {
    const text = fs.readFileSync(path.join(root, f), 'utf8');
    for (const m of text.matchAll(/(?:#|%23)([0-9a-f]{6}|[0-9a-f]{3})\b(?![\w-])/gi)) {
      assert.ok(allowed.includes(m[1].toUpperCase()), f + ' uses #' + m[1]);
    }
    assert.ok(!/rgba?\(|hsla?\(|opacity\s*:/.test(text), f + ' mixes a colour');
  }
});
