const base = import.meta.env.BASE_URL.replace(/\/$/, "");
const href = (path) => `${base}${path.startsWith("/") ? path : `/${path}`}`;

const catalogNode = document.getElementById("catalog");
const catalog = catalogNode ? JSON.parse(catalogNode.textContent) : { units: [], parts: [], stalls: {} };
const units = catalog.units || [];
const parts = catalog.parts || [];

const money = (n) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);

const byId = (id) => units.find((unit) => unit.id === id);

const YARD_TZ = "America/Los_Angeles";

function yardTime(date) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: YARD_TZ,
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(date);
}

function makeRef(date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: YARD_TZ,
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const month = parts.find((part) => part.type === "month").value;
  const day = parts.find((part) => part.type === "day").value;
  const n = Math.floor(100 + Math.random() * 900);
  return `HY-${month}${day}-${n}`;
}

function initNav() {
  const toggle = document.querySelector("[data-nav-toggle]");
  const nav = document.getElementById("site-nav");
  if (!toggle || !nav) return;
  const close = () => {
    nav.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
  };
  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!open));
    nav.classList.toggle("is-open", !open);
  });
  nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", close));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") close();
  });
}

function initSheet() {
  const form = document.querySelector("[data-sheet-filters]");
  const ledger = document.querySelector("[data-ledger]");
  if (!form || !ledger) return;
  const rows = [...ledger.querySelectorAll("[data-unit]")];
  const count = document.querySelector("[data-sheet-count]");
  const empty = document.querySelector("[data-sheet-empty]");
  const lockCategory = ledger.dataset.lockCategory || "";
  const lockRent = ledger.dataset.lockRent === "true";

  const params = new URLSearchParams(location.search);
  const setIf = (name) => {
    const field = form.elements[name];
    if (field && params.has(name)) field.value = params.get(name);
  };
  ["q", "category", "condition", "min", "max", "sort"].forEach(setIf);
  if (params.get("rent") === "1" && form.elements.rent) form.elements.rent.checked = true;

  const numberOrNull = (value) => {
    if (value === "" || value == null) return null;
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  };

  const apply = () => {
    const data = new FormData(form);
    const q = String(data.get("q") || "").trim().toLowerCase();
    const category = lockCategory || String(data.get("category") || "");
    const condition = String(data.get("condition") || "");
    const min = numberOrNull(data.get("min"));
    const max = numberOrNull(data.get("max"));
    const sort = String(data.get("sort") || "price-asc");
    const rentOnly = lockRent || data.get("rent") === "on";

    let shown = 0;
    rows.forEach((row) => {
      const price = Number(row.dataset.price);
      const week = row.dataset.week;
      const text = row.dataset.text || "";
      const ok =
        (!q || text.includes(q) || row.dataset.unit.toLowerCase().includes(q)) &&
        (!category || row.dataset.category === category) &&
        (!condition || row.dataset.condition === condition) &&
        (min == null || price >= min) &&
        (max == null || price <= max) &&
        (!rentOnly || week !== "");
      row.hidden = !ok;
      if (ok) shown += 1;
    });

    const visible = rows.filter((row) => !row.hidden);
    const valueOf = (row, key) => {
      const raw = row.dataset[key];
      if (raw === "" || raw == null) return null;
      return Number(raw);
    };
    visible.sort((a, b) => {
      if (sort === "price-desc") return Number(b.dataset.price) - Number(a.dataset.price);
      if (sort === "year") return Number(b.dataset.year) - Number(a.dataset.year);
      if (sort === "hours") {
        const ah = valueOf(a, "hours");
        const bh = valueOf(b, "hours");
        if (ah == null) return 1;
        if (bh == null) return -1;
        return ah - bh;
      }
      if (sort === "week") {
        const aw = valueOf(a, "week");
        const bw = valueOf(b, "week");
        if (aw == null) return 1;
        if (bw == null) return -1;
        return aw - bw;
      }
      return Number(a.dataset.price) - Number(b.dataset.price);
    });
    visible.forEach((row) => ledger.append(row));

    if (count) {
      const noun = shown === 1 ? "machine" : "machines";
      count.textContent = `${shown} ${noun} on the sheet`;
    }
    if (empty) empty.classList.toggle("is-on", shown === 0);

    if (ledger.dataset.syncUrl === "true") {
      const next = new URLSearchParams();
      if (q) next.set("q", q);
      if (!lockCategory && category) next.set("category", category);
      if (condition) next.set("condition", condition);
      if (min != null) next.set("min", String(min));
      if (max != null) next.set("max", String(max));
      if (sort && sort !== "price-asc") next.set("sort", sort);
      if (rentOnly && !lockRent) next.set("rent", "1");
      const query = next.toString();
      history.replaceState(null, "", query ? `?${query}` : location.pathname);
    }
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    apply();
  });
  form.addEventListener("input", apply);
  form.addEventListener("change", apply);
  const clear = form.querySelector("[data-clear-filters]");
  if (clear) {
    clear.addEventListener("click", () => {
      form.reset();
      apply();
    });
  }
  apply();
}

const COMPARE_KEY = "fenske-compare";

function readCompare() {
  try {
    const parsed = JSON.parse(localStorage.getItem(COMPARE_KEY) || "[]");
    return Array.isArray(parsed) ? parsed.filter((id) => byId(id)).slice(0, 3) : [];
  } catch {
    return [];
  }
}

function writeCompare(ids) {
  try {
    localStorage.setItem(COMPARE_KEY, JSON.stringify(ids.slice(0, 3)));
  } catch {
    /* the bench still updates for this page view */
  }
  paintCompare();
}

function paintCompare() {
  const ids = readCompare();
  document.querySelectorAll("[data-compare]").forEach((button) => {
    const on = ids.includes(button.dataset.compare);
    button.setAttribute("aria-pressed", String(on));
    button.textContent = on ? "On the bench" : "Compare";
  });
  const tray = document.querySelector("[data-compare-tray]");
  if (!tray) return;
  const label = tray.querySelector("[data-compare-label]");
  if (ids.length === 0) {
    tray.classList.remove("is-on");
    tray.hidden = true;
    document.body.style.paddingBottom = "";
    return;
  }
  tray.hidden = false;
  tray.classList.add("is-on");
  const names = ids.map((id) => {
    const unit = byId(id);
    return unit ? `${unit.year} ${unit.make} ${unit.model}` : id;
  });
  if (label) label.textContent = names.join(" · ");
  document.body.style.paddingBottom = "84px";
}

function initCompare() {
  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-compare]");
    if (!button) return;
    const id = button.dataset.compare;
    const note = document.querySelector("[data-bench-note]");
    let ids = readCompare();
    if (ids.includes(id)) {
      ids = ids.filter((item) => item !== id);
      if (note) note.textContent = "";
    } else if (ids.length >= 3) {
      if (note) note.textContent = "The bench holds three machines. Remove one to add another.";
      return;
    } else {
      ids = [...ids, id];
      if (note) note.textContent = "";
    }
    writeCompare(ids);
  });

  const clear = document.querySelector("[data-compare-clear]");
  if (clear) {
    clear.addEventListener("click", () => {
      writeCompare([]);
      const note = document.querySelector("[data-bench-note]");
      if (note) note.textContent = "";
    });
  }
  paintCompare();
  renderComparePage();
}

function renderComparePage() {
  const root = document.querySelector("[data-compare-root]");
  if (!root) return;
  const draw = () => {
    const ids = readCompare();
    const chosen = ids.map(byId).filter(Boolean);
    if (chosen.length < 2) {
      root.innerHTML = `<p>Add at least two machines from the <a href="${href("/inventory/")}">price sheet</a>. The bench holds three.</p>`;
      return;
    }
    const specKeys = [...new Set(chosen.flatMap((unit) => Object.keys(unit.specs)))];
    const rows = [
      ["Asking price", chosen.map((unit) => money(unit.price))],
      ["Week rate", chosen.map((unit) => (unit.week ? `${money(unit.week)} / week` : "Not offered"))],
      ["Year", chosen.map((unit) => String(unit.year))],
      ["Hours", chosen.map((unit) => (unit.hours == null ? "No meter" : unit.hours.toLocaleString("en-US")))],
      ["Condition", chosen.map((unit) => (unit.condition === "new" ? "New" : "Used"))],
      ["Stall", chosen.map((unit) => unit.bay)],
      ...specKeys.map((key) => [key, chosen.map((unit) => unit.specs[key] || "—")]),
    ];
    const head = chosen
      .map(
        (unit) =>
          `<th scope="col"><a href="${href(`/equipment/${unit.slug}/`)}">${unit.year} ${unit.make} ${unit.model}</a><br><span class="stock">${unit.id}</span></th>`,
      )
      .join("");
    const body = rows
      .map(([label, values]) => {
        const diff = new Set(values).size > 1;
        const cells = values.map((value) => `<td class="${diff ? "is-diff" : ""}">${value}</td>`).join("");
        return `<tr><th scope="row">${label}</th>${cells}</tr>`;
      })
      .join("");
    root.innerHTML = `<div class="compare-scroll"><table class="compare-table"><thead><tr><th scope="col">Listed spec</th>${head}</tr></thead><tbody>${body}</tbody></table></div><p class="deck">Highlighted cells differ. <a href="${href(`/quote/?unit=${chosen[0].id}`)}">Request a quote</a> on the first machine, or open a stock number.</p>`;
  };
  draw();
  window.addEventListener("storage", draw);
  document.addEventListener("click", (event) => {
    if (event.target.closest("[data-compare], [data-compare-clear]")) setTimeout(draw, 0);
  });
}

const finderSteps = [
  {
    key: "job",
    label: "Job",
    legend: "What is the work?",
    options: [
      { id: "trench", label: "Trenching and footings", note: "Diggers and the backhoe" },
      { id: "grade", label: "Grading a pad or a drive", note: "Loaders, hoes, buckets" },
      { id: "lift", label: "Lifting pallets or trusses", note: "Telehandlers" },
      { id: "compact", label: "Compacting base or a trench", note: "Roller and plate" },
      { id: "reach", label: "Working overhead", note: "Scissor and boom" },
      { id: "haul", label: "Hauling a smaller machine", note: "The deckover trailer" },
    ],
  },
  {
    key: "site",
    label: "Site",
    legend: "What is the site like?",
    options: [
      { id: "tight", label: "A gate under eight feet", note: "Residential lots" },
      { id: "open", label: "An open commercial pad", note: "Room to swing and stage" },
      { id: "slope", label: "Soft or uneven ground", note: "Tracks before tires" },
    ],
  },
  {
    key: "budget",
    label: "Budget",
    legend: "What should the asking price stay under?",
    options: [
      { id: "25", label: "Under $25,000", max: 25000 },
      { id: "60", label: "$25,000 to $60,000", min: 25000, max: 60000 },
      { id: "100", label: "$60,000 to $100,000", min: 60000, max: 100000 },
      { id: "any", label: "Best fit, any asking price", max: Infinity },
    ],
  },
];

function initFinder() {
  const root = document.querySelector("[data-finder]");
  if (!root) return;
  const stepList = root.querySelector("[data-finder-steps]");
  const panel = root.querySelector("[data-finder-panel]");
  const results = root.querySelector("[data-finder-results]");
  const answers = {};
  let index = 0;

  const paintSteps = () => {
    stepList.innerHTML = finderSteps
      .map((step, i) => {
        const cls = i === index ? "is-on" : i < index ? "is-done" : "";
        return `<li class="${cls}">${step.label}</li>`;
      })
      .join("");
  };

  const showStep = () => {
    results.hidden = true;
    const step = finderSteps[index];
    paintSteps();
    panel.innerHTML = `
      <h2>${step.legend}</h2>
      <div class="finder-options" role="group" aria-label="${step.legend}">
        ${step.options
          .map(
            (option) =>
              `<button type="button" class="finder-option" data-value="${option.id}" aria-pressed="${answers[step.key] === option.id}">${option.label}${option.note ? `<small>${option.note}</small>` : ""}</button>`,
          )
          .join("")}
      </div>
      <div class="finder-nav">
        ${index > 0 ? `<button type="button" class="btn btn-line" data-finder-back>Back</button>` : ""}
      </div>`;
  };

  const rank = () => {
    const budget = finderSteps[2].options.find((option) => option.id === answers.budget) || { min: 0, max: Infinity };
    const min = budget.min || 0;
    const max = budget.max ?? Infinity;
    return units
      .map((unit) => {
        let score = 0;
        const reasons = [];
        if (unit.jobs.includes(answers.job)) {
          score += 3;
          reasons.push("matches the job");
        }
        if (unit.sites.includes(answers.site)) {
          score += 2;
          reasons.push("matches the site");
        }
        if (unit.price >= min && unit.price <= max) {
          score += 2;
          reasons.push("inside the asking-price band");
        } else if (score > 0 && unit.price > max) {
          reasons.push("above the band, listed anyway");
        }
        return { unit, score, reasons };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score || a.unit.price - b.unit.price)
      .slice(0, 4);
  };

  const showResults = () => {
    paintSteps();
    panel.innerHTML = `<div class="finder-nav"><button type="button" class="btn btn-line" data-finder-back>Change an answer</button></div>`;
    const found = rank();
    results.hidden = false;
    if (!found.length) {
      results.innerHTML = `<h2>Nothing lines up.</h2><p>Call the yard and describe the job. Owen will say if it is worth bringing iron in.</p>`;
      return;
    }
    results.innerHTML = `
      <h2>Start with these</h2>
      <ol class="result-list">
        ${found
          .map(
            ({ unit, reasons }) => `
            <li>
              <div>
                <a class="machine-name" href="${href(`/equipment/${unit.slug}/`)}">${unit.year} ${unit.make} ${unit.model}</a>
                <span class="machine-meta">${unit.id} · stall ${unit.bay}</span>
                <p class="result-why">${reasons.join(", ")}.</p>
                <a class="btn btn-rust" href="${href(`/quote/?unit=${unit.id}`)}">Request a quote</a>
              </div>
              <strong class="price">${money(unit.price)}</strong>
            </li>`,
          )
          .join("")}
      </ol>`;
  };

  root.addEventListener("click", (event) => {
    const option = event.target.closest("[data-value]");
    if (option && index < finderSteps.length) {
      answers[finderSteps[index].key] = option.dataset.value;
      if (index < finderSteps.length - 1) {
        index += 1;
        showStep();
      } else {
        index = finderSteps.length;
        showResults();
      }
      return;
    }
    if (event.target.closest("[data-finder-back]")) {
      const current = index >= finderSteps.length ? finderSteps.length : index;
      index = Math.max(0, current - 1);
      showStep();
    }
  });

  showStep();
}

function initLot() {
  const lot = document.querySelector("[data-lot]");
  const readout = document.querySelector("[data-lot-readout]");
  if (!lot || !readout) return;
  const stalls = catalog.stalls || {};

  const render = (bay) => {
    lot.querySelectorAll("button").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.bay === bay));
    });
    const parked = units.filter((unit) => unit.bay === bay);
    if (parked.length) {
      readout.innerHTML = `
        <p class="mono">Stall ${bay}</p>
        <ul>
          ${parked
            .map(
              (unit) =>
                `<li><a href="${href(`/equipment/${unit.slug}/`)}">${unit.year} ${unit.make} ${unit.model}</a><strong>${money(unit.price)}</strong></li>`,
            )
            .join("")}
        </ul>`;
      return;
    }
    const note = stalls[bay] || "Nothing is parked in this stall.";
    readout.innerHTML = `<p class="mono">${bay === "office" || bay === "shop" || bay === "gate" ? bay : `Stall ${bay}`}</p><p>${note}</p>`;
  };

  lot.addEventListener("click", (event) => {
    const button = event.target.closest("[data-bay]");
    if (!button) return;
    render(button.dataset.bay);
  });
}

function initParts() {
  const input = document.querySelector("[data-parts-search]");
  const rows = [...document.querySelectorAll("[data-part]")];
  const count = document.querySelector("[data-parts-count]");
  if (!input || !rows.length) return;
  const apply = () => {
    const q = input.value.trim().toLowerCase();
    let shown = 0;
    rows.forEach((row) => {
      const ok = !q || (row.dataset.text || "").includes(q);
      row.hidden = !ok;
      if (ok) shown += 1;
    });
    if (count) count.textContent = `${shown} ${shown === 1 ? "part" : "parts"} on the counter`;
  };
  input.addEventListener("input", apply);
  apply();
}

const intentLabels = {
  buy: "Buy",
  rent: "Rent by the week",
  service: "Shop or field service",
  parts: "Parts counter",
  visit: "Visit the yard",
};

function escHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

function fillSummary(node, payload) {
  const rows = [
    ["Reference", payload.ref],
    ["Logged", payload.when],
    ["Name", payload.name],
    ["Phone", payload.phone],
    ["Email", payload.email],
    ["Request", intentLabels[payload.intent] || payload.intent],
    ["Machine or part", payload.about],
    ["Needed", payload.whenNeeded || "Not specified"],
    ["Note", payload.note || "None"],
  ];
  node.innerHTML = rows.map(([dt, dd]) => `<div><dt>${escHtml(dt)}</dt><dd>${escHtml(dd)}</dd></div>`).join("");
}

function validateQuote(form) {
  const data = Object.fromEntries(new FormData(form).entries());
  const errors = {};
  if (!String(data.name || "").trim() || String(data.name).trim().length < 2) errors.name = "Enter the name the counter should ask for.";
  const digits = String(data.phone || "").replace(/\D/g, "");
  if (digits.length < 10) errors.phone = "Enter a phone number with at least 10 digits.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(data.email || "").trim())) errors.email = "Enter an email the desk can reply to.";
  const intent = data.intent || "buy";
  if ((intent === "buy" || intent === "rent") && !data.unit) errors.unit = "Choose a stock number, or switch the request to service, parts, or a visit.";
  if (intent === "parts" && !data.part && !data.unit) errors.part = "Choose a counter part, or name it in the note.";
  return { data, errors };
}

function showErrors(form, errors) {
  form.querySelectorAll("[data-error-for]").forEach((node) => {
    const key = node.dataset.errorFor;
    node.textContent = errors[key] || "";
  });
  const alert = form.querySelector("[data-form-alert]");
  const messages = Object.values(errors);
  if (alert) {
    alert.hidden = messages.length === 0;
    alert.textContent = messages.length ? messages[0] : "";
  }
  const first = form.querySelector(".field-error:not(:empty)");
  const field = first && form.querySelector(`[name="${first.dataset.errorFor}"]`);
  if (field) field.focus();
}

function describeRequest(data) {
  const unit = data.unit ? byId(data.unit) : null;
  const part = data.part ? parts.find((item) => item.id === data.part) : null;
  if (unit) return `${unit.id} · ${unit.year} ${unit.make} ${unit.model} · ${money(unit.price)}${unit.week ? ` · ${money(unit.week)} / week` : ""}`;
  if (part) return `${part.id} · ${part.name} · ${money(part.price)}`;
  return "General yard question";
}

function initQuotes() {
  const params = new URLSearchParams(location.search);
  document.querySelectorAll("[data-quote-form]").forEach((form) => {
    if (params.get("unit") && form.elements.unit) form.elements.unit.value = params.get("unit");
    if (params.get("part") && form.elements.part) form.elements.part.value = params.get("part");
    if (params.get("intent") && form.elements.intent) form.elements.intent.value = params.get("intent");
    if (params.get("unit") && form.elements.intent && !params.get("intent")) form.elements.intent.value = "buy";

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const { data, errors } = validateQuote(form);
      showErrors(form, errors);
      if (Object.keys(errors).length) return;
      const when = new Date();
      const payload = {
        ...data,
        ref: makeRef(when),
        when: yardTime(when),
        about: describeRequest(data),
      };
      try {
        sessionStorage.setItem("fenske-last-quote", JSON.stringify(payload));
      } catch {
        /* the success state still shows if storage is blocked */
      }
      const success = form.parentElement.querySelector("[data-quote-success]");
      if (!success) return;
      const summary = success.querySelector("[data-quote-summary]");
      if (summary) fillSummary(summary, payload);
      const ref = success.querySelector("[data-ref]");
      if (ref) ref.textContent = payload.ref;
      form.hidden = true;
      success.hidden = false;
      const heading = success.querySelector("h2");
      if (heading) heading.focus();
    });
  });

  document.querySelectorAll("[data-quote-reset]").forEach((button) => {
    button.addEventListener("click", () => {
      const card = button.closest(".quote-card, .panel, section, main") || document;
      const form = card.querySelector("[data-quote-form]");
      const success = card.querySelector("[data-quote-success]");
      if (form) {
        form.hidden = false;
        form.reset();
        showErrors(form, {});
      }
      if (success) success.hidden = true;
    });
  });
}

initNav();
initSheet();
initCompare();
initFinder();
initLot();
initParts();
initQuotes();
