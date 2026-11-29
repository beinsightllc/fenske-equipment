import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const catalog = JSON.parse(readFileSync(join(root, "catalog.json"), "utf8"));
const { site, staff, categories, units, parts, faqs, stalls } = catalog;
const basePath = "/fenske-equipment";
site.domain = "https://beinsightllc.github.io/fenske-equipment";
const href = (path) => `${basePath}${path.startsWith("/") ? path : `/${path}`}`;

const money = (n) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

const hoursLabel = (unit) => (unit.hours == null ? "No meter" : `${unit.hours.toLocaleString("en-US")} hr`);
const weekLabel = (unit) => (unit.week == null ? "—" : money(unit.week));
const unitName = (unit) => `${unit.year} ${unit.make} ${unit.model}`;
const catById = Object.fromEntries(categories.map((category) => [category.id, category]));
const featured = units.find((unit) => unit.featured) || units[0];
const prices = units.map((unit) => unit.price);
const minPrice = Math.min(...prices);
const maxPrice = Math.max(...prices);
const under40 = units.filter((unit) => unit.price < 40000).length;
const rentReady = units.filter((unit) => unit.week != null).length;

const logo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 72" role="img" aria-label="Fenske Equipment"><rect x="3" y="3" width="66" height="66" fill="none" stroke="currentColor" stroke-width="4"/><path d="M20 18 H46 M24 18 V54 M24 34 H42" fill="none" stroke="currentColor" stroke-width="6"/><path d="M46 18 L58 34" fill="none" stroke="#d6e04a" stroke-width="6"/></svg>`;

function art(category) {
  const open = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 200" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="square" aria-hidden="true">`;
  const ground = `<path d="M12 176 H348" stroke="#d6e04a" stroke-width="4"/>`;
  const drawings = {
    excavators: `<rect x="36" y="148" width="92" height="22"/><path d="M48 148 v-28 h58 l16 28"/><path d="M108 112 h54 l62-46"/><path d="M220 70 l46 18 -8 42" stroke="#d6e04a"/><path d="M258 130 h28 l-8 22 h-32 z" stroke="#d6e04a"/>`,
    backhoes: `<path d="M70 150 h130 v20 H70z"/><circle cx="108" cy="170" r="16"/><circle cx="176" cy="170" r="16"/><path d="M78 150 V118 h70 l22 32"/><path d="M196 132 l48 8 18 28" stroke="#d6e04a"/><path d="M40 126 h34 l-16 24 H28z"/>`,
    "track-loaders": `<path d="M40 168 h120 v-18 H40z"/><path d="M52 150 V112 h86 l24 38"/><path d="M150 118 l78-8 28 42 H168z" stroke="#d6e04a"/><path d="M58 168 v8 M92 168 v8 M132 168 v8"/>`,
    "skid-steers": `<circle cx="86" cy="164" r="18"/><circle cx="168" cy="164" r="18"/><path d="M70 146 V112 h78 l18 34"/><path d="M156 120 l70 6 22 28 h-78z" stroke="#d6e04a"/>`,
    "wheel-loaders": `<circle cx="92" cy="162" r="22"/><circle cx="214" cy="162" r="22"/><path d="M78 140 h80 l28-24 h36 v36"/><path d="M214 116 l62 8 24 30 h-70z" stroke="#d6e04a"/>`,
    telehandlers: `<circle cx="96" cy="166" r="16"/><circle cx="168" cy="166" r="16"/><path d="M70 150 h120 v-26 H96z"/><path d="M150 124 l130-70" stroke="#d6e04a"/><path d="M276 50 v34 M276 78 h28"/>`,
    compaction: `<circle cx="110" cy="150" r="28"/><circle cx="210" cy="150" r="28"/><path d="M110 122 h100"/><path d="M150 122 V86 h28" stroke="#d6e04a"/><path d="M138 86 h52"/>`,
    lifts: `<path d="M70 170 h150"/><path d="M100 170 l40-28 40 28 40-28 40 28"/><path d="M150 114 h70 v-16 h-70z" stroke="#d6e04a"/><path d="M160 98 V78 h50"/>`,
    trailers: `<path d="M40 150 h250 v-28 H70z"/><circle cx="120" cy="162" r="16"/><circle cx="230" cy="162" r="16"/><path d="M40 136 H16" stroke="#d6e04a"/><path d="M250 122 v-20 h18"/>`,
    attachments: `<path d="M70 80 h70 l40 70 H80z" stroke="#d6e04a"/><path d="M80 150 h110"/><path d="M96 150 v16 M128 150 v16 M164 150 v16"/><path d="M40 70 h40 v20 H40z"/>`,
  };
  return `${open}${ground}${drawings[category] || drawings.excavators}</svg>`;
}

function write(file, html) {
  const target = join(root, file);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, html);
}

function localBusiness() {
  return {
    "@type": "LocalBusiness",
    name: site.name,
    url: `${site.domain}/`,
    image: `${site.domain}/og.svg`,
    telephone: `+1-${site.phoneHref.slice(1, 4)}-${site.phoneHref.slice(4, 7)}-${site.phoneHref.slice(7)}`,
    email: site.email,
    priceRange: `${money(minPrice)}–${money(maxPrice)}`,
    currenciesAccepted: "USD",
    paymentAccepted: "Cash, check, financed through a lender you arrange",
    address: {
      "@type": "PostalAddress",
      streetAddress: site.street,
      addressLocality: site.city,
      addressRegion: site.region,
      postalCode: site.postal,
      addressCountry: site.country,
    },
    geo: { "@type": "GeoCoordinates", latitude: site.lat, longitude: site.lng },
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        opens: "07:00",
        closes: "17:00",
      },
      { "@type": "OpeningHoursSpecification", dayOfWeek: "Saturday", opens: "08:00", closes: "12:00" },
    ],
    areaServed: site.areaServed.map((name) => ({ "@type": "City", name })),
  };
}

function jsonLd(nodes) {
  const payload = { "@context": "https://schema.org", "@graph": [localBusiness(), ...nodes] };
  return JSON.stringify(payload).replace(/</g, "\\u003c");
}

function crumbLd(items) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${site.domain}${item.path}`,
    })),
  };
}

function withBase(html) {
  return html.replace(/href="\/(?!fenske-equipment\/|src\/)/g, `href="${basePath}/`);
}

function shell({ title, description, path, image = "/og.svg", json = [], body, current = "" }) {
  const nav = [
    ["/inventory/", "Price sheet"],
    ["/finder/", "Finder"],
    ["/rentals/", "Rentals"],
    ["/service/", "Service"],
    ["/parts/", "Parts"],
    ["/about/", "About"],
  ]
    .map(([href, label]) => `<a href="${href}"${current === href ? ' aria-current="page"' : ""}>${label}</a>`)
    .join("");
  const categoryLinks = categories
    .map((category) => `<li><a href="/category/${category.id}/">${esc(category.name)}</a></li>`)
    .join("");
  return withBase(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${site.domain}${path}">
  <meta name="theme-color" content="#1e2a28">
  <meta name="geo.region" content="US-ID">
  <meta name="geo.placename" content="Coeur d'Alene">
  <meta name="geo.position" content="${site.lat};${site.lng}">
  <meta name="ICBM" content="${site.lat}, ${site.lng}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:type" content="${path.startsWith("/equipment/") ? "product" : "website"}">
  <meta property="og:url" content="${site.domain}${path}">
  <meta property="og:image" content="${site.domain}${image}">
  <meta property="og:locale" content="en_US">
  <meta property="og:site_name" content="${esc(site.name)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${site.domain}${image}">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/src/site.css">
  <style>html{background:#efe6d4;color:#1b1914}</style>
  <script type="application/ld+json">${jsonLd(json)}</script>
</head>
<body>
  <a class="skip" href="#content">Skip to content</a>
  <div class="topline">
    <p>${esc(site.street)}, ${esc(site.city)}, ${esc(site.region)} ${esc(site.postal)}</p>
    <p>Mon–Fri 7–5 · Sat 8–12 · Pacific</p>
    <a href="tel:${site.phoneHref}">${esc(site.phone)}</a>
  </div>
  <header class="mast">
    <a class="brand" href="/">${logo}<span><span class="brand-name">Fenske</span><span class="brand-meta">Equipment · Coeur d'Alene</span></span></a>
    <button class="nav-toggle" type="button" data-nav-toggle aria-expanded="false" aria-controls="site-nav">Menu</button>
    <nav class="site-nav" id="site-nav" aria-label="Primary">
      ${nav}
      <a class="nav-quote" href="/quote/"${current === "/quote/" ? ' aria-current="page"' : ""}>Request a quote</a>
    </nav>
  </header>
  <main id="content">
    ${body}
  </main>
  <footer class="foot">
    <div class="wrap foot-grid">
      <div>
        <h2>Yard</h2>
        <address>
          ${esc(site.name)}<br>
          ${esc(site.street)}<br>
          ${esc(site.city)}, ${esc(site.region)} ${esc(site.postal)}
        </address>
        <p><a href="tel:${site.phoneHref}">${esc(site.phone)}</a><br><a href="mailto:${esc(site.email)}">${esc(site.email)}</a></p>
        <p class="fine">Hours are Pacific time. Sunday the gate is locked. Asking prices do not include Idaho sales tax or delivery.</p>
      </div>
      <div>
        <h2>Sheet</h2>
        <ul>
          <li><a href="/inventory/">Full price sheet</a></li>
          <li><a href="/rentals/">Week rates</a></li>
          <li><a href="/finder/">Equipment finder</a></li>
          <li><a href="/compare/">Compare bench</a></li>
          <li><a href="/quote/">Request a quote</a></li>
        </ul>
      </div>
      <div>
        <h2>Categories</h2>
        <ul>${categoryLinks}</ul>
      </div>
      <div>
        <h2>Desk</h2>
        <ul>
          <li><a href="/service/">Shop, $148/hour</a></li>
          <li><a href="/parts/">Parts counter</a></li>
          <li><a href="/about/">People on the yard</a></li>
          <li><a href="/contact/">Visit</a></li>
        </ul>
        <p class="hours-note">Mon–Fri 7:00 a.m.–5:00 p.m.<br>Saturday 8:00 a.m.–12:00 p.m.</p>
      </div>
    </div>
  </footer>
  <div class="compare-tray" data-compare-tray hidden>
    <p data-compare-label>Bench</p>
    <div class="actions">
      <a class="btn btn-signal" href="/compare/">Open the bench</a>
      <button class="btn btn-line" type="button" data-compare-clear style="color:#1b1914;background:#efe6d4">Clear</button>
    </div>
  </div>
  <script type="application/json" id="catalog">${JSON.stringify({ units, parts, stalls }).replace(/</g, "\\u003c")}</script>
  <script type="module" src="/src/main.js"></script>
</body>
</html>
`);
}

function filters({ category = false, rentLock = false }) {
  const options = categories
    .map((item) => `<option value="${item.id}">${esc(item.name)}</option>`)
    .join("");
  return `<form class="filters" data-sheet-filters role="search">
    <label class="field"><span>Search</span><input name="q" type="search" autocomplete="off" enterkeyhint="search"></label>
    ${
      category
        ? ""
        : `<label class="field"><span>Category</span><select name="category"><option value="">All categories</option>${options}</select></label>`
    }
    <label class="field"><span>Condition</span><select name="condition"><option value="">New and used</option><option value="new">New</option><option value="used">Used</option></select></label>
    <label class="field"><span>Min ask</span><input name="min" type="number" inputmode="numeric" min="0" step="100"></label>
    <label class="field"><span>Max ask</span><input name="max" type="number" inputmode="numeric" min="0" step="100"></label>
    <label class="field"><span>Sort</span><select name="sort">
      <option value="price-asc">Price, low to high</option>
      <option value="price-desc">Price, high to low</option>
      <option value="hours">Hours, low to high</option>
      <option value="year">Year, newest</option>
      <option value="week">Week rate, low to high</option>
    </select></label>
    ${rentLock ? "" : `<label class="check"><input name="rent" type="checkbox"> Rent-ready only</label>`}
    <button class="btn btn-line" type="button" data-clear-filters>Clear</button>
  </form>`;
}

function row(unit) {
  const text = `${unit.id} ${unit.year} ${unit.make} ${unit.model} ${unit.category} ${unit.highlights.join(" ")} ${unit.blurb}`.toLowerCase();
  return `<article class="ledger-row" data-unit="${unit.id}" data-category="${unit.category}" data-condition="${unit.condition}" data-price="${unit.price}" data-hours="${unit.hours ?? ""}" data-year="${unit.year}" data-week="${unit.week ?? ""}" data-text="${esc(text)}">
    <div class="cell-stock"><span class="k">Stock</span><span class="stock">${unit.id}</span></div>
    <div class="cell-machine"><span class="k">Machine</span><a class="machine-name" href="/equipment/${unit.slug}/">${esc(unitName(unit))}</a><span class="machine-meta">${esc(catById[unit.category].name)} · stall ${esc(unit.bay)}</span></div>
    <div><span class="k">Condition</span><span class="cond cond-${unit.condition}">${unit.condition === "new" ? "New" : "Used"}</span></div>
    <div><span class="k">Hours</span><span class="mono">${hoursLabel(unit)}</span></div>
    <div><span class="k">Asking price</span><strong class="price">${money(unit.price)}</strong></div>
    <div><span class="k">Week</span><span class="week">${unit.week == null ? '<span aria-label="Not offered by the week">—</span>' : money(unit.week)}</span></div>
    <div class="cell-actions">
      <a href="/equipment/${unit.slug}/">Details</a>
      <a class="quote-link" href="/quote/?unit=${unit.id}">Quote</a>
      <button type="button" data-compare="${unit.id}" aria-pressed="false">Compare</button>
    </div>
  </article>`;
}

function ledger(list, { lockCategory = "", lockRent = false, sync = false, status = "" } = {}) {
  return `<p class="bench-note" data-bench-note role="status"></p>
  <div class="sheet-bar"><p class="sheet-count" data-sheet-count role="status">${esc(status)}</p></div>
  <div class="empty-note" data-sheet-empty><p>Nothing on the sheet matches. Clear the filters or call the yard.</p></div>
  <div class="ledger" data-ledger ${lockCategory ? `data-lock-category="${lockCategory}"` : ""} ${lockRent ? `data-lock-rent="true"` : ""} ${sync ? `data-sync-url="true"` : ""}>
    <div class="ledger-head" aria-hidden="true"><span>Stock</span><span>Machine</span><span>Condition</span><span>Hours</span><span>Asking</span><span>Week</span><span></span></div>
    ${list.map(row).join("")}
  </div>`;
}

function quoteFields({ unitId = "", intent = "buy", compact = false }) {
  const unitOptions = units
    .map((unit) => `<option value="${unit.id}"${unit.id === unitId ? " selected" : ""}>${unit.id} · ${esc(unitName(unit))} · ${money(unit.price)}</option>`)
    .join("");
  const partOptions = parts
    .map((part) => `<option value="${part.id}">${part.id} · ${esc(part.name)} · ${money(part.price)}</option>`)
    .join("");
  const intentField = compact
    ? `<input type="hidden" name="intent" value="${esc(intent)}"><input type="hidden" name="unit" value="${esc(unitId)}">`
    : `<label class="field"><span>Request</span><select name="intent">
        <option value="buy"${intent === "buy" ? " selected" : ""}>Buy</option>
        <option value="rent"${intent === "rent" ? " selected" : ""}>Rent by the week</option>
        <option value="service"${intent === "service" ? " selected" : ""}>Shop or field service</option>
        <option value="parts"${intent === "parts" ? " selected" : ""}>Parts counter</option>
        <option value="visit"${intent === "visit" ? " selected" : ""}>Visit the yard</option>
      </select></label>
      <label class="field"><span>Machine</span><select name="unit"><option value="">No stock number yet</option>${unitOptions}</select><small class="field-error" data-error-for="unit"></small></label>
      <label class="field span-2"><span>Counter part</span><select name="part"><option value="">No part selected</option>${partOptions}</select><small class="field-error" data-error-for="part"></small></label>`;
  return `<form data-quote-form novalidate>
    <p class="form-alert" data-form-alert hidden></p>
    ${intentField}
    <div class="quote-grid">
      <label class="field"><span>Name</span><input name="name" autocomplete="name" required><small class="field-error" data-error-for="name"></small></label>
      <label class="field"><span>Company</span><input name="company" autocomplete="organization"></label>
      <label class="field"><span>Phone</span><input name="phone" type="tel" autocomplete="tel" inputmode="tel" required><small class="field-error" data-error-for="phone"></small></label>
      <label class="field"><span>Email</span><input name="email" type="email" autocomplete="email" required><small class="field-error" data-error-for="email"></small></label>
      <label class="field span-2"><span>When do you need it</span><input name="whenNeeded" autocomplete="off"></label>
      <label class="field span-2"><span>Note</span><textarea name="note"></textarea></label>
    </div>
    <p class="fine">The Huetter desk reads these on weekday mornings. A copy stays on this device so you can read the reference back.</p>
    <button class="btn btn-rust" type="submit">Request a quote</button>
  </form>
  <div class="success" data-quote-success hidden>
    <h2 tabindex="-1">Quote <span data-ref></span> is on the counter sheet.</h2>
    <p>Owen Briggs will price delivery and tax from this request. If the job starts sooner, call <a href="tel:${site.phoneHref}">${esc(site.phone)}</a> and read him the reference.</p>
    <dl data-quote-summary></dl>
    <button class="btn btn-signal" type="button" data-quote-reset>Start another request</button>
  </div>`;
}

function homePage() {
  const tape = [
    ["Stock", featured.id],
    ["Hours", hoursLabel(featured)],
    ["Listed weight", featured.weight],
    ["Stall", featured.bay],
  ];
  const manifest = categories
    .map((category, index) => {
      const list = units.filter((unit) => unit.category === category.id);
      const from = Math.min(...list.map((unit) => unit.price));
      return `<li><a href="/category/${category.id}/"><span class="manifest-idx">${String(index + 1).padStart(2, "0")}</span><span class="manifest-name">${esc(category.name)}</span><span class="manifest-note">${esc(category.lede)}</span><span class="manifest-from">${list.length} · from ${money(from)}</span></a></li>`;
    })
    .join("");
  const preview = [...units].sort((a, b) => a.price - b.price).slice(0, 6);
  const lotButtons = ["office", "shop", "A1", "A2", "A3", "A4", "A5", "A6", "B1", "B2", "B3", "B4", "B5", "B6", "C1", "C2", "C3", "C4", "D1", "D2", "D3", "D4", "gate"]
    .map((bay) => `<button type="button" data-bay="${bay}" aria-pressed="false">${bay === "office" ? "Office" : bay === "shop" ? "Shop" : bay === "gate" ? "Gate" : bay}</button>`)
    .join("");
  const partPreview = parts.slice(0, 4).map((part) => `<dt>${esc(part.name)}</dt><dd>${money(part.price)}</dd>`).join("");
  const faqHtml = faqs
    .map((item) => `<details><summary>${esc(item.q)}</summary><p>${esc(item.a)}</p></details>`)
    .join("");
  const body = `<section class="dispatch">
      <div class="dispatch-copy">
        <p class="eyebrow">Huetter Road yard · opened ${site.opened}</p>
        <h1>Iron on Huetter Road, with the price already on the sheet.</h1>
        <p class="deck">${units.length} machines are parked between the office and the north apron: diggers, loaders, a pair of telehandlers, lifts, and the trailer that can actually tow the small ones. Ask for a quote. Nothing here goes in a cart.</p>
        <div class="actions">
          <a class="btn btn-rust" href="/inventory/">Open the price sheet</a>
          <a class="btn btn-line" href="/finder/">Match a machine</a>
        </div>
        <dl class="stats">
          <div><dt>On the yard</dt><dd>${units.length}</dd></div>
          <div><dt>Under $40,000</dt><dd>${under40}</dd></div>
          <div><dt>Rent-ready</dt><dd>${rentReady}</dd></div>
        </dl>
      </div>
      <aside class="feature">
        <p class="feature-kicker mono"><span>Front row</span><span>Stall ${esc(featured.bay)}</span></p>
        <div class="feature-art">${art(featured.category)}</div>
        <h2>${esc(unitName(featured))}</h2>
        <p class="sub">${esc(featured.highlights.join(" · "))}</p>
        <p class="feature-price">${money(featured.price)}</p>
        <p>${featured.week ? `${money(featured.week)} a week to rent.` : "Sale only."} <a href="/equipment/${featured.slug}/">Read the listing</a></p>
      </aside>
    </section>
    <dl class="spec-tape">${tape.map(([dt, dd]) => `<div><dt>${esc(dt)}</dt><dd>${esc(dd)}</dd></div>`).join("")}</dl>
    <section class="section"><div class="wrap">
      <div class="section-head"><h2>Yard index</h2><p>Every category on the lot, with the lowest asking price beside it.</p></div>
      <ol class="manifest">${manifest}</ol>
    </div></section>
    <section class="section" style="padding-top:0"><div class="wrap-wide">
      <div class="section-head"><h2>Six lines from the sheet</h2><p>Sorted by asking price. The full sheet can be filtered, searched, and sent to the compare bench.</p></div>
      ${ledger(preview, { status: "Lowest six asking prices" })}
      <p><a class="btn btn-iron" href="/inventory/">Full price sheet</a></p>
    </div></section>
    <section class="section"><div class="wrap">
      <div class="section-head"><h2>Walk the lot</h2><p>Stalls are painted on the gravel. Choose one and the readout names what is parked there this week.</p></div>
      <div class="lot" data-lot role="group" aria-label="Yard stalls">${lotButtons}</div>
      <div class="lot-readout" data-lot-readout aria-live="polite"><p>The north row, A1 through A6, is excavators and the backhoe. Row B is loaders.</p></div>
    </div></section>
    <section class="section" style="padding-top:0"><div class="wrap split">
      <div class="split-copy">
        <h2>Shop rate ${money(site.labor)} an hour</h2>
        <ol class="sequence">
          <li>Drop the machine before 9 a.m. if you want it looked at the same week.</li>
          <li>Luis measures the undercarriage and pulls codes before anyone orders parts.</li>
          <li>You get a written number before iron or hoses are bought.</li>
        </ol>
        <a class="btn btn-line" href="/service/">Shop and field service</a>
      </div>
      <div class="counter-panel">
        <h2>Parts on the counter</h2>
        <dl>${partPreview}</dl>
        <p><a href="/parts/">Search the counter list</a></p>
      </div>
    </div></section>
    <section class="section" style="padding-top:0"><div class="wrap faq">
      <h2>Before you haul</h2>
      ${faqHtml}
    </div></section>`;
  return shell({
    title: "Fenske Equipment | Heavy equipment yard in Coeur d'Alene, Idaho",
    description: `Fenske Equipment sells and rents compact and mid-size construction equipment from 5128 N Huetter Rd, Coeur d'Alene. ${units.length} machines, prices posted, quotes at the counter.`,
    path: "/",
    current: "/",
    json: [
      {
        "@type": "FAQPage",
        mainEntity: faqs.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: { "@type": "Answer", text: item.a },
        })),
      },
    ],
    body,
  });
}

function inventoryPage() {
  const body = `<div class="wrap-wide page-intro">
      <p class="crumb"><a href="/">Home</a> / Price sheet</p>
      <h1>Price sheet</h1>
      <p class="deck">Asking prices for every machine on the Huetter yard. Week rates show when the unit is rent-ready. Filter it, or send up to three stock numbers to the bench.</p>
      ${filters({})}
      <noscript><p>JavaScript runs the filters. Every price is still listed below.</p></noscript>
      ${ledger(units, { sync: true })}
    </div>`;
  return shell({
    title: "Equipment price sheet | Fenske Equipment, Coeur d'Alene",
    description: `Posted asking prices at Fenske Equipment in Coeur d'Alene, from ${money(minPrice)} to ${money(maxPrice)}. Filter by category, hours, condition, and weekly rental.`,
    path: "/inventory/",
    current: "/inventory/",
    json: [
      {
        "@type": "ItemList",
        name: "Fenske Equipment price sheet",
        itemListElement: units.map((unit, index) => ({
          "@type": "ListItem",
          position: index + 1,
          url: `${site.domain}/equipment/${unit.slug}/`,
          name: unitName(unit),
        })),
      },
    ],
    body,
  });
}

function categoryPage(category) {
  const list = units.filter((unit) => unit.category === category.id);
  const from = Math.min(...list.map((unit) => unit.price));
  const body = `<div class="wrap-wide page-intro">
      <p class="crumb"><a href="/">Home</a> / <a href="/inventory/">Price sheet</a> / ${esc(category.name)}</p>
      <div class="art-panel">${art(category.id)}</div>
      <h1>${esc(category.name)}</h1>
      <p class="deck">${esc(category.lede)} ${list.length} on the yard, from ${money(from)}.</p>
      <p><a href="/inventory/">See the full sheet</a></p>
      ${filters({ category: true })}
      ${ledger(list, { lockCategory: category.id })}
    </div>`;
  return shell({
    title: `${category.name} in Coeur d'Alene | Fenske Equipment`,
    description: category.description,
    path: `/category/${category.id}/`,
    json: [crumbLd([{ name: "Home", path: "/" }, { name: "Price sheet", path: "/inventory/" }, { name: category.name, path: `/category/${category.id}/` }])],
    body,
  });
}

function equipmentPage(unit) {
  const category = catById[unit.category];
  const related = units.filter((item) => item.category === unit.id ? false : item.category === unit.category && item.id !== unit.id).slice(0, 3);
  const specs = Object.entries(unit.specs)
    .map(([key, value]) => `<div><dt>${esc(key)}</dt><dd>${esc(value)}</dd></div>`)
    .join("");
  const relatedHtml = related
    .map(
      (item) =>
        `<li><a href="/equipment/${item.slug}/"><span class="stock">${item.id}</span><span>${esc(unitName(item))}</span><strong>${money(item.price)}</strong></a></li>`,
    )
    .join("");
  const body = `<div class="wrap page-intro">
      <p class="crumb"><a href="/">Home</a> / <a href="/category/${category.id}/">${esc(category.name)}</a> / ${esc(unit.id)}</p>
      <div class="detail">
        <article>
          <div class="art-panel">${art(unit.category)}</div>
          <p class="eyebrow">${esc(unit.id)} · stall ${esc(unit.bay)} · arrived ${esc(unit.arrived)}</p>
          <h1>${esc(unitName(unit))}</h1>
          <p class="feature-price" style="color:#9c3416">${money(unit.price)}</p>
          <p class="deck">${esc(unit.blurb)}</p>
          <p class="mono">${unit.condition === "new" ? "New" : "Used"} · ${hoursLabel(unit)} · ${unit.week ? `${money(unit.week)} / week` : "Not offered by the week"}</p>
          <dl class="spec-list">${specs}</dl>
          ${related.length ? `<h2>Others in ${esc(category.name)}</h2><ul class="related">${relatedHtml}</ul>` : ""}
        </article>
        <aside class="quote-card">
          <p class="eyebrow">Ask the desk</p>
          <p class="asking">${money(unit.price)}</p>
          <p>${unit.week ? `Rent ${money(unit.week)} a week, or buy it.` : "This one is for sale, not rent."}</p>
          ${quoteFields({ unitId: unit.id, intent: "buy", compact: true })}
        </aside>
      </div>
    </div>`;
  return shell({
    title: `${unitName(unit)} · ${money(unit.price)} | Fenske Equipment`,
    description: `${unitName(unit)}, stock ${unit.id}, asking ${money(unit.price)} at Fenske Equipment in Coeur d'Alene. ${unit.blurb}`,
    path: `/equipment/${unit.slug}/`,
    json: [
      crumbLd([
        { name: "Home", path: "/" },
        { name: category.name, path: `/category/${category.id}/` },
        { name: unitName(unit), path: `/equipment/${unit.slug}/` },
      ]),
      {
        "@type": "Product",
        name: unitName(unit),
        sku: unit.id,
        brand: { "@type": "Brand", name: unit.make },
        description: unit.blurb,
        category: category.name,
        offers: {
          "@type": "Offer",
          priceCurrency: "USD",
          price: String(unit.price),
          availability: "https://schema.org/InStock",
          url: `${site.domain}/equipment/${unit.slug}/`,
          itemCondition: unit.condition === "new" ? "https://schema.org/NewCondition" : "https://schema.org/UsedCondition",
          seller: { "@type": "Organization", name: site.name },
          areaServed: "Coeur d'Alene, ID",
        },
      },
    ],
    body,
  });
}

function simplePage({ title, description, path, current, h1, deck, inner, json = [] }) {
  const body = `<div class="wrap page-intro"><p class="crumb"><a href="/">Home</a> / ${esc(h1)}</p><h1>${esc(h1)}</h1><p class="deck">${deck}</p>${inner}</div>`;
  return shell({ title, description, path, current, body, json });
}

function quotePage() {
  return simplePage({
    title: "Request a quote | Fenske Equipment, Coeur d'Alene",
    description: "Request a buy, rent, service, or parts quote from Fenske Equipment on N Huetter Road in Coeur d'Alene. Prices stay on the sheet. The desk replies from the yard.",
    path: "/quote/",
    current: "/quote/",
    h1: "Request a quote",
    deck: "Name the stock number if you have one. The asking price does not change because you asked. Delivery and tax are the lines Owen adds.",
    inner: `<div class="panel">${quoteFields({})}</div>`,
  });
}

function comparePage() {
  return simplePage({
    title: "Compare machines | Fenske Equipment",
    description: "Compare up to three machines from the Fenske Equipment yard in Coeur d'Alene. Asking price, week rate, hours, and listed specs sit on one bench.",
    path: "/compare/",
    current: "",
    h1: "Compare bench",
    deck: "Pick machines on the price sheet. Differences are marked. The bench lives in this browser.",
    inner: `<p class="bench-note" data-bench-note role="status"></p><div data-compare-root></div>`,
  });
}

function finderPage() {
  return simplePage({
    title: "Equipment finder | Fenske Equipment, Coeur d'Alene",
    description: "Answer three questions and Fenske Equipment will point at machines on the Huetter Road yard that fit the job, the site, and the asking price.",
    path: "/finder/",
    current: "/finder/",
    h1: "Match a machine",
    deck: "Three questions against the iron that is actually parked here, not a catalog of things we would have to order.",
    inner: `<div data-finder>
      <ol class="finder-steps" data-finder-steps></ol>
      <div data-finder-panel></div>
      <div data-finder-results hidden></div>
    </div>`,
  });
}

function aboutPage() {
  const people = staff
    .map((person) => `<li><div><h2>${esc(person.name)}</h2><p class="role">${esc(person.role)}</p></div><p>${esc(person.bio)}</p></li>`)
    .join("");
  return simplePage({
    title: "The Huetter Road yard | Fenske Equipment",
    description: "Fenske Equipment is an independent heavy equipment yard at 5128 N Huetter Rd, Coeur d'Alene, Idaho. Sales, weekly rental, a two-bay shop, and a parts counter.",
    path: "/about/",
    current: "/about/",
    h1: "The yard on Huetter Road",
    deck: `The gate opened in ${site.opened}. Fenske Equipment is an independent yard: machines are bought, priced, and parked here. We are not a manufacturer franchise, and the sheet is the price.`,
    inner: `<p>North of the Interstate 90 crossing, Huetter Road is the working edge between Coeur d'Alene and Post Falls. The lot faces the road. Customer trailers use the north apron. The office is the small building on the south end. The shop is the two bays beside it.</p>
      <p>People come from Hayden, Dalton Gardens, Rathdrum, Post Falls, and the Spokane Valley when they want to see hours and undercarriage before they talk. Saturday inspections stop at noon so the shop can finish what is already in the air.</p>
      <h2>Who you will talk to</h2>
      <ul class="people">${people}</ul>`,
  });
}

function servicePage() {
  return simplePage({
    title: "Shop and field service | Fenske Equipment, Coeur d'Alene",
    description: `Fenske Equipment shop rate is ${money(site.labor)} an hour at 5128 N Huetter Rd, Coeur d'Alene. Undercarriage, hydraulics, and field service within 40 miles.`,
    path: "/service/",
    current: "/service/",
    h1: `Shop rate ${money(site.labor)} an hour`,
    deck: "Two bays. North bay is undercarriage and tracks. South bay is hoses, cylinders, and couplers. Field work stays inside 40 miles of the gate.",
    inner: `<ol class="sequence">
        <li>Call with the stock number if it is our machine, or the make and model if it is yours.</li>
        <li>A look-over is billed at the shop rate if you decline the repair. The quote itself is written before parts are ordered.</li>
        <li>Mobile service covers Coeur d'Alene, Hayden, Post Falls, Rathdrum, and the Valley when the machine cannot be trailered.</li>
      </ol>
      <p>Common yard jobs: 250-hour service on the compact excavators, track measurement before a sale, and hose makeup while you wait if Priya has the ends.</p>
      <p><a class="btn btn-rust" href="/quote/?intent=service">Request shop time</a></p>`,
  });
}

function partsPage() {
  const rows = parts
    .map((part) => {
      const text = `${part.id} ${part.name} ${part.fit}`.toLowerCase();
      return `<article class="ledger-row" data-part="${part.id}" data-text="${esc(text)}">
        <div><span class="k">Part</span><span class="stock">${part.id}</span></div>
        <div><span class="k">Name</span><strong>${esc(part.name)}</strong></div>
        <div><span class="k">Fits</span>${esc(part.fit)}</div>
        <div><span class="k">Price</span><strong class="price">${money(part.price)}</strong></div>
        <div class="cell-actions"><a class="quote-link" href="/quote/?part=${part.id}&intent=parts">Quote</a></div>
      </article>`;
    })
    .join("");
  return simplePage({
    title: "Parts counter | Fenske Equipment, Coeur d'Alene",
    description: "Teeth, edges, filters, and hoses stocked at the Fenske Equipment counter on N Huetter Road in Coeur d'Alene. Prices are posted.",
    path: "/parts/",
    current: "/parts/",
    h1: "Parts counter",
    deck: "What is on the shelf today for the lines parked outside. If the bin is empty, Priya will say so instead of promising a truck that has not left.",
    inner: `<label class="field" style="max-width:420px"><span>Search the counter</span><input data-parts-search type="search" autocomplete="off"></label>
      <p class="sheet-count" data-parts-count role="status"></p>
      <div class="ledger ledger-parts">
        <div class="ledger-head" aria-hidden="true"><span>Part</span><span>Name</span><span>Fits</span><span>Price</span><span></span></div>
        ${rows}
      </div>`,
  });
}

function rentalsPage() {
  const list = units.filter((unit) => unit.week != null);
  return simplePage({
    title: "Weekly rental rates | Fenske Equipment, Coeur d'Alene",
    description: "Weekly rental rates for excavators, loaders, lifts, and compaction at Fenske Equipment in Coeur d'Alene. A week is seven days out of the yard.",
    path: "/rentals/",
    current: "/rentals/",
    h1: "Week rates",
    deck: "A week is seven days out of the gate, not seven engine hours. Fuel, damage, and a delivery line are written on the rental quote. These are the machines that can go out.",
    inner: `${filters({ rentLock: true })}${ledger(list, { lockRent: true })}`,
  });
}

function contactPage() {
  return simplePage({
    title: "Visit the yard | Fenske Equipment, Coeur d'Alene",
    description: "Visit Fenske Equipment at 5128 N Huetter Rd, Coeur d'Alene, ID 83814. Weekdays 7 a.m. to 5 p.m. Pacific, Saturday mornings until noon.",
    path: "/contact/",
    current: "/contact/",
    h1: "Visit the yard",
    deck: "From Interstate 90, take Huetter Road north. The gate faces the road, on the Coeur d'Alene side of the Post Falls line. Call before you arrive with a trailer.",
    inner: `<p class="mono">${esc(site.street)}<br>${esc(site.city)}, ${esc(site.region)} ${esc(site.postal)}<br><a href="tel:${site.phoneHref}">${esc(site.phone)}</a><br><a href="mailto:${esc(site.email)}">${esc(site.email)}</a></p>
      <p>Monday through Friday, 7:00 a.m. to 5:00 p.m. Pacific. Saturday, 8:00 a.m. to noon. Sunday the gate is locked.</p>
      <div class="panel">${quoteFields({ intent: "visit" })}</div>`,
  });
}

const pages = [
  ["index.html", homePage()],
  ["inventory/index.html", inventoryPage()],
  ["quote/index.html", quotePage()],
  ["compare/index.html", comparePage()],
  ["finder/index.html", finderPage()],
  ["about/index.html", aboutPage()],
  ["service/index.html", servicePage()],
  ["parts/index.html", partsPage()],
  ["rentals/index.html", rentalsPage()],
  ["contact/index.html", contactPage()],
];

for (const category of categories) pages.push([`category/${category.id}/index.html`, categoryPage(category)]);
for (const unit of units) pages.push([`equipment/${unit.slug}/index.html`, equipmentPage(unit)]);

for (const [file, html] of pages) write(file, html);

const paths = pages.map(([file]) => (file === "index.html" ? "/" : `/${file.replace(/index\.html$/, "")}`));
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((path) => `  <url><loc>${site.domain}${path}</loc><lastmod>2026-11-29</lastmod></url>`).join("\n")}
</urlset>
`;
writeFileSync(join(root, "public/sitemap.xml"), sitemap);
writeFileSync(
  join(root, "public/robots.txt"),
  `User-agent: *\nAllow: /\nSitemap: ${site.domain}/sitemap.xml\n`,
);

console.log(`Rendered ${pages.length} pages`);
