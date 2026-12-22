/*
 * seed.js - sample data for the demo.
 * Every college, vendor, person, GSTIN, price and rating here is invented.
 * Dates are counted from today, so the demo never looks out of date.
 */
(function () {
  'use strict';
  const { addDays, isoDate } = Logic;

  window.makeSeed = function makeSeed() {
    const today = isoDate(new Date());
    const day = (n) => addDays(today, n);
    const item = (id, name, spec, qty, by) => ({ id, name, spec, qty, by });
    const line = (itemId, unitPrice, stock) => ({ itemId, unitPrice, stock });
    const inv = (id, instId, lab, name, spec, available, used, lent, borrowed, required) =>
      ({ id, instId, lab, name, spec, available, used, lent, borrowed, required });
    const hist = (...pairs) => pairs.map(([status, at, by, note]) => ({ status, at, by, note: note || '' }));

    return {
      version: 1,
      nextId: 2000,

      institutions: [
        { id: 'I1', name: 'Kaveri Institute of Engineering', affiliation: 'State technical university', area: 'Whitefield', department: 'Electronics and Communication',
          labs: ['Embedded Systems Lab', 'Analog Circuits Lab', 'Project Lab'], profile: 'About 180 students a semester. Regular need for passives, microcontrollers and sensors.' },
        { id: 'I2', name: 'Nandi Valley College of Technology', affiliation: 'Autonomous', area: 'Yelahanka', department: 'Electrical and Electronics',
          labs: ['Power Electronics Lab', 'Microcontroller Lab'], profile: 'Power devices, drivers and measurement modules.' },
        { id: 'I3', name: 'Southgate School of Engineering', affiliation: 'State technical university', area: 'Electronic City', department: 'Robotics and Automation',
          labs: ['Robotics Lab', 'IoT Lab'], profile: 'Motors, motor drivers, wireless modules and batteries.' }
      ],

      vendors: [
        { id: 'V1', name: 'Ohm & Farad Components', contact: 'Ravi S', phone: '90000 00001', email: 'sales@ohmfarad.demo', area: 'SP Road', gstin: '29AAAAA0001A1Z5', authorization: 'Authorised reseller letter, passives and microcontrollers', supplies: 'Passives, microcontrollers, sensors', status: 'verified', since: day(-210), note: '',
          ratings: [{ instId: 'I1', stars: 5, text: 'All parts matched the datasheet.', at: day(-60) }, { instId: 'I2', stars: 4, text: 'Good packing, one day late.', at: day(-31) }] },
        { id: 'V2', name: 'Silicon Galli Electronics', contact: 'Meena K', phone: '90000 00002', email: 'quotes@silicongalli.demo', area: 'SP Road', gstin: '29BBBBB0002B1Z5', authorization: 'Distributor certificate, semiconductors', supplies: 'ICs, transistors, modules', status: 'verified', since: day(-180), note: '',
          ratings: [{ instId: 'I1', stars: 4, text: 'Low prices on bulk orders.', at: day(-75) }, { instId: 'I3', stars: 4, text: '', at: day(-40) }] },
        { id: 'V3', name: 'Namma Circuit House', contact: 'Arjun P', phone: '90000 00003', email: 'orders@nammacircuit.demo', area: 'Whitefield', gstin: '29CCCCC0003C1Z5', authorization: 'Authorised reseller letter, development boards', supplies: 'Development boards, sensors, displays', status: 'verified', since: day(-120), note: '',
          ratings: [{ instId: 'I3', stars: 5, text: 'Reached the lab the next day.', at: day(-22) }] },
        { id: 'V4', name: 'Deccan Semicon Supply', contact: 'Farah N', phone: '90000 00004', email: 'desk@deccansemicon.demo', area: 'Peenya', gstin: '29DDDDD0004D1Z5', authorization: 'Distributor certificate, power devices', supplies: 'Power devices, drivers, relays', status: 'verified', since: day(-95), note: '',
          ratings: [{ instId: 'I2', stars: 3, text: 'Parts fine, invoice needed a correction.', at: day(-50) }] },
        { id: 'V5', name: 'Quickchip Traders', contact: 'Sanjay M', phone: '90000 00005', email: 'hello@quickchip.demo', area: 'Electronic City', gstin: '29EEEEE0005E1Z5', authorization: 'Letter submitted, awaiting check', supplies: 'Modules, batteries', status: 'pending', since: day(-2), note: '', ratings: [] }
      ],

      /* Demo sign-ins. All use the password demo123. */
      users: [
        { id: 'U1', role: 'institution', orgId: 'I1', name: 'Dr. Anitha Rao', title: 'Lab coordinator', email: 'lab@kaveri.demo', demoPassword: 'demo123' },
        { id: 'U2', role: 'institution', orgId: 'I2', name: 'Prof. Kiran Shetty', title: 'Faculty', email: 'lab@nandi.demo', demoPassword: 'demo123' },
        { id: 'U3', role: 'institution', orgId: 'I3', name: 'Prof. Divya Menon', title: 'Faculty', email: 'lab@southgate.demo', demoPassword: 'demo123' },
        { id: 'U4', role: 'vendor', orgId: 'V1', name: 'Ravi S', title: 'Sales', email: 'sales@ohmfarad.demo', demoPassword: 'demo123' },
        { id: 'U5', role: 'vendor', orgId: 'V2', name: 'Meena K', title: 'Sales', email: 'quotes@silicongalli.demo', demoPassword: 'demo123' },
        { id: 'U6', role: 'vendor', orgId: 'V3', name: 'Arjun P', title: 'Sales', email: 'orders@nammacircuit.demo', demoPassword: 'demo123' },
        { id: 'U7', role: 'vendor', orgId: 'V4', name: 'Farah N', title: 'Sales', email: 'desk@deccansemicon.demo', demoPassword: 'demo123' },
        { id: 'U8', role: 'vendor', orgId: 'V5', name: 'Sanjay M', title: 'Owner', email: 'hello@quickchip.demo', demoPassword: 'demo123' },
        { id: 'U9', role: 'admin', orgId: null, name: 'Platform reviewer', title: 'Verification', email: 'admin@partsdesk.demo', demoPassword: 'demo123' }
      ],

      requests: [
        { id: 'REQ-1003', instId: 'I1', lab: 'Embedded Systems Lab', title: 'Semester 6 embedded lab kit', note: 'Deliver to the ECE stores counter.', createdBy: 'Dr. Anitha Rao', status: 'quoted', quoteId: null, approval: null, dispatched: null, rated: false,
          items: [item('a', 'Microcontroller board', 'ATmega328P, 5 V, USB', 30, day(14)), item('b', 'Ultrasonic sensor', 'HC-SR04, 2 to 400 cm', 30, day(14)), item('c', 'Resistor pack', '1/4 W, 5%, 30 values, 600 pieces', 15, day(18)), item('d', 'Breadboard', '830 points', 40, day(18)), item('e', 'NPN transistor', '2N2222A, TO-92', 200, day(18))],
          history: hist(['requested', day(-4), 'Dr. Anitha Rao'], ['quoted', day(-3), 'Silicon Galli Electronics']) },
        { id: 'REQ-1004', instId: 'I1', lab: 'Project Lab', title: 'Final-year project spares', note: '', createdBy: 'Dr. Anitha Rao', status: 'requested', quoteId: null, approval: null, dispatched: null, rated: false,
          items: [item('a', 'Wi-Fi module', 'ESP32, 38 pin', 12, day(20)), item('b', 'OLED display', '0.96 inch, I2C, 128x64', 12, day(20)), item('c', 'Li-ion cell', '18650, 2600 mAh, protected', 24, day(25))],
          history: hist(['requested', day(-1), 'Dr. Anitha Rao']) },
        { id: 'REQ-1002', instId: 'I1', lab: 'Analog Circuits Lab', title: 'Op-amp and capacitor refill', note: '', createdBy: 'Dr. Anitha Rao', status: 'ordered', quoteId: 'Q-502', approval: { by: 'Head of Department, ECE', ref: 'ECE/PUR/118', at: day(-5) }, dispatched: day(-1), rated: false,
          items: [item('a', 'Op-amp IC', 'LM358N, DIP-8', 100, day(5)), item('b', 'Ceramic capacitor', '0.1 uF, 50 V', 500, day(5))],
          history: hist(['requested', day(-9), 'Dr. Anitha Rao'], ['quoted', day(-8), 'Ohm & Farad Components'], ['approved', day(-5), 'Dr. Anitha Rao', 'Reference ECE/PUR/118'], ['ordered', day(-4), 'Dr. Anitha Rao']) },
        { id: 'REQ-1001', instId: 'I1', lab: 'Embedded Systems Lab', title: 'Servo and driver set', note: '', createdBy: 'Dr. Anitha Rao', status: 'delivered', quoteId: 'Q-501', approval: { by: 'Head of Department, ECE', ref: 'ECE/PUR/104', at: day(-24) }, dispatched: day(-21), rated: false,
          items: [item('a', 'Servo motor', 'SG90, 9 g', 40, day(-15)), item('b', 'Motor driver', 'L298N module', 20, day(-15))],
          history: hist(['requested', day(-29), 'Dr. Anitha Rao'], ['quoted', day(-28), 'Namma Circuit House'], ['approved', day(-24), 'Dr. Anitha Rao', 'Reference ECE/PUR/104'], ['ordered', day(-23), 'Dr. Anitha Rao'], ['delivered', day(-20), 'Dr. Anitha Rao']) },
        { id: 'REQ-1005', instId: 'I2', lab: 'Power Electronics Lab', title: 'Converter bench devices', note: 'Original manufacturer packing required.', createdBy: 'Prof. Kiran Shetty', status: 'quoted', quoteId: null, approval: null, dispatched: null, rated: false,
          items: [item('a', 'Power MOSFET', 'IRF540N, TO-220', 60, day(16)), item('b', 'Gate driver IC', 'IR2110, DIP-14', 25, day(16)), item('c', 'Fast recovery diode', 'FR307, 3 A', 100, day(16))],
          history: hist(['requested', day(-3), 'Prof. Kiran Shetty'], ['quoted', day(-2), 'Deccan Semicon Supply']) },
        { id: 'REQ-1006', instId: 'I3', lab: 'Robotics Lab', title: 'Line-follower robot kits', note: '', createdBy: 'Prof. Divya Menon', status: 'requested', quoteId: null, approval: null, dispatched: null, rated: false,
          items: [item('a', 'Geared DC motor', '12 V, 200 rpm', 40, day(22)), item('b', 'IR sensor array', '8 channel, analog', 20, day(22))],
          history: hist(['requested', day(0), 'Prof. Divya Menon']) }
      ],

      quotes: [
        { id: 'Q-503', reqId: 'REQ-1003', vendorId: 'V1', at: day(-3), discountPct: 5, discountMinQty: 30, deliveryDays: 6, deliveryCharge: 250, gstPct: 18, note: 'Test certificates on request.',
          lines: [line('a', 410, 120), line('b', 78, 200), line('c', 265, 40), line('d', 82, 150), line('e', 2.4, 5000)] },
        { id: 'Q-504', reqId: 'REQ-1003', vendorId: 'V2', at: day(-3), discountPct: 8, discountMinQty: 40, deliveryDays: 9, deliveryCharge: 0, gstPct: 18, note: '',
          lines: [line('a', 398, 80), line('b', 72, 90), line('c', 249, 25), line('d', 76, 60), line('e', 2.1, 3000)] },
        { id: 'Q-505', reqId: 'REQ-1003', vendorId: 'V3', at: day(-2), discountPct: 0, discountMinQty: 1, deliveryDays: 2, deliveryCharge: 150, gstPct: 18, note: 'Can hand over at the college gate.',
          lines: [line('a', 435, 45), line('b', 85, 60), line('c', 280, 20), line('d', 88, 50), line('e', 2.75, 400)] },
        { id: 'Q-506', reqId: 'REQ-1003', vendorId: 'V4', at: day(-1), discountPct: 0, discountMinQty: 1, deliveryDays: 4, deliveryCharge: 200, gstPct: 18, note: 'Boards and resistor packs are not in our range.',
          lines: [line('a', null, 0), line('b', 80, 20), line('c', null, 0), line('d', 74, 100), line('e', 1.9, 8000)] },
        { id: 'Q-502', reqId: 'REQ-1002', vendorId: 'V1', at: day(-8), discountPct: 10, discountMinQty: 100, deliveryDays: 5, deliveryCharge: 100, gstPct: 18, note: '', lines: [line('a', 11, 800), line('b', 0.9, 9000)] },
        { id: 'Q-501', reqId: 'REQ-1001', vendorId: 'V3', at: day(-28), discountPct: 0, discountMinQty: 1, deliveryDays: 3, deliveryCharge: 150, gstPct: 18, note: '', lines: [line('a', 118, 90), line('b', 142, 50)] },
        { id: 'Q-507', reqId: 'REQ-1005', vendorId: 'V4', at: day(-2), discountPct: 5, discountMinQty: 50, deliveryDays: 5, deliveryCharge: 180, gstPct: 18, note: 'Sealed tubes.', lines: [line('a', 46, 400), line('b', 128, 60), line('c', 5.2, 900)] },
        { id: 'Q-508', reqId: 'REQ-1005', vendorId: 'V2', at: day(-1), discountPct: 0, discountMinQty: 1, deliveryDays: 7, deliveryCharge: 0, gstPct: 18, note: '', lines: [line('a', 44, 150), line('b', 134, 30), line('c', 4.8, 500)] }
      ],

      inventory: [
        inv('N1', 'I1', 'Embedded Systems Lab', 'Microcontroller board', 'ATmega328P, 5 V, USB', 6, 34, 0, 0, 30),
        inv('N2', 'I1', 'Embedded Systems Lab', 'Servo motor', 'SG90, 9 g', 22, 10, 5, 0, 0),
        inv('N3', 'I1', 'Embedded Systems Lab', 'Motor driver', 'L298N module', 7, 10, 0, 0, 0),
        inv('N4', 'I1', 'Analog Circuits Lab', 'Op-amp IC', 'LM358N, DIP-8', 12, 88, 0, 0, 100),
        inv('N5', 'I1', 'Analog Circuits Lab', 'Function generator probe', 'BNC to clip, 1 m', 18, 12, 0, 0, 0),
        inv('N6', 'I1', 'Project Lab', 'Gate driver IC', 'IR2110, DIP-14', 0, 0, 0, 6, 0),
        inv('N7', 'I2', 'Power Electronics Lab', 'Gate driver IC', 'IR2110, DIP-14', 14, 20, 6, 0, 25),
        inv('N8', 'I2', 'Power Electronics Lab', 'Power MOSFET', 'IRF540N, TO-220', 20, 95, 0, 0, 60),
        inv('N9', 'I2', 'Microcontroller Lab', 'Microcontroller board', 'ATmega328P, 5 V, USB', 24, 16, 0, 0, 0),
        inv('N10', 'I3', 'Robotics Lab', 'Servo motor', 'SG90, 9 g', 3, 36, 0, 5, 20),
        inv('N11', 'I3', 'IoT Lab', 'Wi-Fi module', 'ESP32, 38 pin', 32, 18, 0, 0, 0),
        inv('N12', 'I3', 'IoT Lab', 'OLED display', '0.96 inch, I2C, 128x64', 15, 9, 0, 0, 0)
      ],

      loans: [
        { id: 'L-301', lenderId: 'I2', lenderName: 'Nandi Valley College of Technology', borrowerId: 'I1', lab: 'Project Lab', invId: 'N7', name: 'Gate driver IC', spec: 'IR2110, DIP-14', qty: 6, status: 'on loan', due: day(6), at: day(-10) },
        { id: 'L-302', lenderId: 'I1', lenderName: 'Kaveri Institute of Engineering', borrowerId: 'I3', lab: 'Robotics Lab', invId: 'N2', name: 'Servo motor', spec: 'SG90, 9 g', qty: 5, status: 'on loan', due: day(-2), at: day(-16) },
        { id: 'L-303', lenderId: 'I1', lenderName: 'Kaveri Institute of Engineering', borrowerId: 'I2', lab: 'Microcontroller Lab', invId: 'N3', name: 'Motor driver', spec: 'L298N module', qty: 3, status: 'asked', due: day(12), at: day(-1) }
      ],

      returns: [
        { id: 'RT-401', reqId: 'REQ-1001', instId: 'I1', vendorId: 'V3', itemId: 'b', name: 'Motor driver', spec: 'L298N module', qty: 3, kind: 'replacement', reason: 'Output B is dead on three modules. Tested with a 12 V supply.', status: 'raised',
          history: hist(['raised', day(-2), 'Dr. Anitha Rao']) }
      ]
    };
  };
})();
