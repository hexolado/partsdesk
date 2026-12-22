/*
 * public.js - landing page, sign-in and registration.
 */
(function () {
  'use strict';
  const { symbol, field, formError, money, chip } = UI;

  const DRAWERS = [
    ['resistor', 'Resistors'], ['capacitor', 'Capacitors'], ['diode', 'Diodes'],
    ['transistor', 'Transistors'], ['opamp', 'Op-amps'], ['chip', 'Controllers'],
    ['inductor', 'Inductors'], ['led', 'LEDs'], ['battery', 'Batteries']
  ];

  const topbar = () => {
    const u = Store.user();
    return h`<header class="topbar"><a class="brand" href="#/">PartsDesk</a><nav aria-label="Main">
      <button class="link" data-action="scrollTo" data-to="problem">Problem</button>
      <button class="link" data-action="scrollTo" data-to="how">How it works</button>
      ${u ? h`<a class="btn btn-cream" href="#/home">Open dashboard</a>` : h`<a class="btn btn-cream" href="#/login">Sign in</a>`}
    </nav></header>`;
  };

  /* The sample on the landing page is worked out from the demo data, by the same code as the real screen. */
  function sampleComparison() {
    const seed = window.makeSeed();
    const r = seed.requests.find((x) => x.id === 'REQ-1003');
    const { cols } = Logic.compareQuotes(r, seed.quotes.filter((q) => q.reqId === r.id), Store.today());
    const top = Math.max(...cols.filter((c) => c.complete).map((c) => c.total));
    return h`<div class="bars">${cols.map((c) => h`<div class="bar-row ${c.best ? 'is-best' : ''}">
      <div><strong>${seed.vendors.find((v) => v.id === c.quote.vendorId).name}</strong><span>${c.quote.deliveryDays} days</span></div>
      ${c.complete
        ? h`<div class="bar"><i style="width:${(c.total / top) * 100}%"></i></div><div class="bar-end"><b>${money(c.total)}</b>${c.best && chip('delivered', 'Best value')}${c.fastest && chip('quoted', 'Fastest')}</div>`
        : h`<p>Quoted ${c.offeredCount} of ${r.items.length} components, so it is not ranked.</p>`}
    </div>`)}</div>`;
  }

  Views.landing = () => h`${topbar()}<main id="main">
    <section class="hero"><div class="wrap hero-grid">
      <div><h1 tabindex="-1">Stop crossing Bangalore for a resistor.</h1>
        <p>Colleges upload one component list. Verified vendors send quotations. You compare them on one screen, then track the order and your lab stock.</p>
        <div class="row"><a class="btn btn-cream" href="#/login">Try the demo</a><a class="btn btn-ghost" href="#/register/institution">Register a college</a></div></div>
      <div class="cabinet" aria-hidden="true">${DRAWERS.map(([s, name]) => h`<div class="drawer">${symbol(s)}<span>${name}</span></div>`)}</div>
    </div></section>

    <section class="band" id="problem"><div class="wrap">
      <h2>What buying lab components looks like today</h2>
      <p class="lead">Findings from our problem study with colleges in Whitefield, Electronic City and Yelahanka.</p>
      <dl class="facts">
        <div><dt>4 to 5 hours</dt><dd>in traffic for one trip to SP Road and back</dd></div>
        <div><dt>2 to 3 weeks</dt><dd>to collect quotations from vendors</dd></div>
        <div><dt>About 1 month</dt><dd>to get a defective part replaced</dd></div>
        <div><dt>9 out of 10</dt><dd>severity given to procurement delays</dd></div>
      </dl></div></section>

    <section class="band blue" id="how"><div class="wrap">
      <h2>One request, followed from list to lab</h2>
      <ol class="steps">
        <li><strong>Requested</strong><p>Faculty type the list or upload a CSV with name, specification, quantity and date.</p></li>
        <li><strong>Quoted</strong><p>Verified vendors reply with prices, bulk discount, stock and delivery time.</p></li>
        <li><strong>Approved</strong><p>The college approves in its own way, then records the reference here.</p></li>
        <li><strong>Ordered</strong><p>The vendor sees the order and marks it as dispatched.</p></li>
        <li><strong>Delivered</strong><p>Received parts are added to the lab's stock. Faulty ones can be returned.</p></li>
      </ol></div></section>

    <section class="band"><div class="wrap split">
      <div><h2>Every quotation, worked out the same way</h2>
        <p>Discount, delivery charge and GST are included in each total. A quotation that leaves components out is shown, but it cannot be marked as the best one.</p>
        <p class="soft">Sample data: five components for a semester 6 embedded lab.</p></div>
      ${sampleComparison()}</div></section>

    <section class="band brown"><div class="wrap split">
      <div><h2>What PartsDesk does not do</h2></div>
      <ul class="plain">
        <li>It does not replace your college's purchase approval. It only records the reference.</li>
        <li>It does not promise delivery. Delivery times are the vendor's own estimates.</li>
        <li>It does not take payments.</li>
      </ul></div></section>

    <section class="band"><div class="wrap split">
      <div><h2>Sell components in Bangalore?</h2><p>Register with your GSTIN and authorisation details. Requests become visible once your account is verified.</p></div>
      <div class="row"><a class="btn" href="#/register/vendor">Register as a vendor</a></div></div></section>
  </main>
  <footer class="foot"><div class="wrap"><strong>PartsDesk</strong><p>Centralized Digital Procurement and Inventory Management System for Educational Institutions, Bangalore. A student prototype: all colleges, vendors, prices and ratings are samples.</p></div></footer>`;

  Actions.scrollTo = (el) => document.getElementById(el.dataset.to).scrollIntoView();

  const shell = (body) => h`<header class="topbar"><a class="brand" href="#/">PartsDesk</a><nav aria-label="Main"><a class="link" href="#/">Back to home</a></nav></header><main id="main" class="auth">${body}</main>`;

  const DEMO = [
    ['lab@kaveri.demo', 'Institution', 'Kaveri Institute of Engineering'],
    ['lab@nandi.demo', 'Institution', 'Nandi Valley College of Technology'],
    ['sales@ohmfarad.demo', 'Vendor', 'Ohm & Farad Components'],
    ['orders@nammacircuit.demo', 'Vendor', 'Namma Circuit House'],
    ['hello@quickchip.demo', 'Vendor, not verified yet', 'Quickchip Traders'],
    ['admin@partsdesk.demo', 'Platform reviewer', 'Checks vendors and disputed returns']
  ];

  Views.login = () => shell(h`<div class="auth-grid">
    <section><h1 tabindex="-1">Sign in</h1>
      <form data-form="login" class="form" novalidate>
        ${field('Email', 'email', { type: 'email', auto: 'username', wide: true })}
        ${field('Password', 'password', { type: 'password', auto: 'current-password', wide: true })}
        ${formError}<div class="row wide"><button class="btn">Sign in</button></div>
      </form>
      <p>New here? <a href="#/register/institution">Register a college</a> or <a href="#/register/vendor">register as a vendor</a>.</p></section>
    <section class="demo"><h2>Or use a demo account</h2><p>One tap signs you in. Open a second tab to see both sides at once.</p>
      ${DEMO.map(([email, role, org]) => h`<button class="demo-btn" data-action="demoLogin" data-email="${email}"><strong>${org}</strong><span>${role}</span></button>`)}
    </section></div>`);

  const enter = () => { location.hash = '#/home'; };
  Forms.login = async (f) => { await Store.signIn(f.email, f.password); enter(); };
  Actions.demoLogin = async (el) => { await Store.signIn(el.dataset.email, 'demo123'); enter(); };

  const account = h`${field('Email', 'email', { type: 'email', required: true, auto: 'email' })}
    ${field('Password', 'password', { type: 'password', required: true, auto: 'new-password', hint: 'At least 6 characters. This is a prototype, so do not reuse a real password.' })}`;

  Views.registerInstitution = () => shell(h`<h1 tabindex="-1">Register a college</h1><p>For faculty and lab coordinators. Selling components? <a href="#/register/vendor">Register as a vendor</a>.</p>
    <form data-form="registerInstitution" class="form">
      <fieldset><legend>Your college</legend>
        ${field('College name', 'orgName', { required: true })}
        ${field('Affiliation', 'affiliation', { required: true, hint: 'The university, or Autonomous' })}
        ${field('Department', 'department', { required: true })}
        ${field('Area in Bangalore', 'area', { required: true })}
        ${field('Labs', 'labs', { required: true, wide: true, hint: 'Separate labs with commas' })}
        ${field('What you usually need', 'profile', { area: true, wide: true, hint: 'Typical components, class size, how often you buy' })}
      </fieldset>
      <fieldset><legend>Your account</legend>
        ${field('Your name', 'name', { required: true, auto: 'name' })}
        ${field('Role', 'title', { options: ['Faculty', 'Lab coordinator', 'Department head', 'Purchase office'] })}
        ${account}
      </fieldset>${formError}<div class="row wide"><button class="btn">Create account</button></div></form>`);

  Views.registerVendor = () => shell(h`<h1 tabindex="-1">Register as a vendor</h1><p>We check these details before you can see requests. From a college? <a href="#/register/institution">Register a college</a>.</p>
    <form data-form="registerVendor" class="form">
      <fieldset><legend>Your business</legend>
        ${field('Business name', 'orgName', { required: true })}
        ${field('GSTIN', 'gstin', { required: true, hint: '15 characters, like 29ABCDE1234F1Z5' })}
        ${field('Authorisation', 'authorization', { required: true, wide: true, hint: 'Reseller letter, distributor certificate or similar, and what it covers' })}
        ${field('What you supply', 'supplies', { required: true })}
        ${field('Area', 'area', { required: true })}
      </fieldset>
      <fieldset><legend>Your account</legend>
        ${field('Contact person', 'name', { required: true, auto: 'name' })}
        ${field('Phone', 'phone', { type: 'tel', required: true, auto: 'tel' })}
        ${account}
      </fieldset>${formError}<div class="row wide"><button class="btn">Send for verification</button></div></form>`);

  Forms.registerInstitution = async (f) => { await Store.register('institution', f); enter(); };
  Forms.registerVendor = async (f) => { await Store.register('vendor', f); enter(); };
})();
