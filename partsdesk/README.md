# PartsDesk

Centralized Digital Procurement and Inventory Management System for Educational Institutions (Bangalore)

PartsDesk is a website where engineering colleges upload the electronic components they need, receive quotations from verified vendors, compare them side by side, track the order and keep lab stock up to date. It is a software-only prototype with sample data.

## Run it

1. Unzip the project folder.
2. Double-click `index.html`. It opens in your browser.

There is nothing to install. To put it online, follow [docs/GITHUB_HOSTING.md](docs/GITHUB_HOSTING.md).

If you use VS Code, the Live Server extension also works: right-click `index.html` and choose **Open with Live Server**.

## Demo accounts

The sign-in page has one-tap buttons. To type them instead, the password is `demo123` for all.

| Role | Email |
| --- | --- |
| College, Whitefield | lab@kaveri.demo |
| College, Yelahanka | lab@nandi.demo |
| College, Electronic City | lab@southgate.demo |
| Vendor | sales@ohmfarad.demo |
| Vendor | quotes@silicongalli.demo |
| Vendor | orders@nammacircuit.demo |
| Vendor | desk@deccansemicon.demo |
| Vendor, not verified yet | hello@quickchip.demo |
| Platform reviewer | admin@partsdesk.demo |

## Five-minute demonstration

1. Open the site in **two tabs of the same browser**. In tab 1 sign in as Kaveri Institute of Engineering. In tab 2 sign in as Ohm & Farad Components.
2. Tab 1: open **Semester 6 embedded lab kit**. Four quotations are compared. Point out that the cheapest-looking one is not marked best, because it leaves out two components.
3. Tab 1: choose **New request**, press **Fill with a sample list** (or upload `samples/component-list.csv`), add a title and send.
4. Tab 2: the request appears by itself. Open it, enter prices and send a quotation.
5. Tab 1: the quotation appears. Choose it, record an approval reference, then mark it as ordered.
6. Tab 2: open **Orders** and mark it as dispatched.
7. Tab 1: confirm delivery, then open **Inventory**. The new parts are in the lab's stock.

To start again, go to **Account** and choose **Reset demo data**.

## Features and the problem each one addresses

| Problem | Feature | Where |
| --- | --- | --- |
| Quotations take 2 to 3 weeks to collect | One request reaches every verified vendor; quotations are compared on price, bulk discount, stock, delivery time and total cost | Requests |
| Typing long lists again and again | Bulk upload by CSV, or a multi-row form | New request |
| Travel of 4 to 5 hours to SP Road | Vendors in all areas quote online | Requests, Vendors |
| Counterfeit parts | A reviewer checks each vendor's GSTIN and authorisation before the vendor can quote; badge and ratings on each profile | Vendors, reviewer account |
| Stock that nobody can see | Available, in use, borrowed, lent out and required, for every lab | Inventory |
| Buying what a nearby college has spare | Ask to borrow, lend, and track the return date | Borrowing |
| Not knowing where an order is | Requested, quoted, approved, ordered, delivered, with dates | Each request |
| About 1 month to replace a defective part | Return or replacement request; a vendor who declines must give a reason, and the college can ask for a review | Returns |

### How the comparison works

- Total cost = component prices, less bulk discount, plus delivery charge, plus GST.
- **Best value** is the lowest total among quotations that cover every component in full.
- **Fastest** is the shortest delivery time among those same quotations.
- A quotation that arrives after the earliest required-by date is flagged.

## What it does not do

- It does not replace or bypass a college's approval procedure. The college approves in its own way and records the reference.
- It does not guarantee delivery. Delivery times are the vendor's estimates.
- It does not take payments.
- It checks the format of a GSTIN, not whether the number is real. The reviewer must look it up on the GST portal.

## Limits of this prototype

- **Data stays in one browser.** It is saved in the browser's local storage, so two different computers do not see each other's changes. Two tabs in one browser do.
- **Sign-in is for demonstration.** Anyone with access to the browser could read or change its data. Do not enter real passwords or business details.
- All colleges, vendors, people, prices, GSTINs and ratings are invented.

## Folder structure

```
partsdesk/
  index.html              the page that loads everything
  favicon.svg
  css/
    style.css             all styling, using only the five project colours
    fonts/                Archivo font and its licence
  js/
    logic.js              calculations: totals, comparison, CSV reading
    seed.js               sample colleges, vendors, requests and quotations
    store.js              saves and reads data, sign-in, rules for each role
    ui.js                 shared pieces: fields, tables, status labels
    app.js                chooses the screen and connects buttons
    views/
      public.js           landing page, sign-in, registration
      institution.js      college screens
      vendor.js           vendor and reviewer screens
      shared.js           returns, vendor profiles, account
  samples/component-list.csv
  tests/logic.test.js     automatic checks (run: node --test)
  docs/GITHUB_HOSTING.md
```

## Technology

HTML, CSS and plain JavaScript, with no build step and no outside services, hosted on GitHub Pages.

The suggested stack also lists Firebase. This version does not use it, so that the demo works without an account, keys or an internet database. To add it later, change only `js/store.js`: replace `load` and `save` with Firestore, `signIn` and `register` with Firebase Authentication, and repeat the role checks as Firestore security rules. The functions would then need to wait for the network, so the screens that call them need `await`.

## Colours

`#F5EFC6` `#4D0E12` `#A5BCD6` `#4A2E27` `#231815`
