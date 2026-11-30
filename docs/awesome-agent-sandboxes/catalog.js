"use strict";

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function link(label, url) {
  const node = element("a", label);
  node.href = url;
  return node;
}

function populate(select, values) {
  for (const value of values) select.add(new Option(value, value));
}

function metadataFilter(field, label, values) {
  const select = document.createElement("select");
  select.name = field;
  select.add(new Option("Any", ""));
  populate(select, values);
  select.add(new Option("Unknown", "unknown"));
  const wrapper = element("label", label + " ");
  wrapper.append(select);
  return wrapper;
}

function readFilters(form, params) {
  for (const control of form.elements) {
    if (!control.name) continue;
    const value = params.get(control.name) || "";
    const valid = control.type !== "select-one" || Array.from(control.options).some(option => option.value === value);
    control.value = valid ? value : "";
  }
}

const PAGE_SIZE = 12;
const MAX_COMPARE = 3;

function words(text) {
  return String(text || "").toLowerCase().normalize("NFKD").replace(/\p{M}+/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function searchRank(resource, query) {
  const name = words(resource.name);
  const id = words(resource.id);
  if (name === query || id === query) return 0;
  if (name.startsWith(query) || id.startsWith(query)) return 1;
  if (query.split(" ").every(part => name.includes(part))) return 2;
  return 3;
}

function matches(resource, filters, fields) {
  const query = words(filters.get("q"));
  if (query) {
    const searchable = words([resource.id, resource.name, resource.category, resource.description,
      ...fields.flatMap(field => resource.metadata[field] || []), resource.metadata.isolation].join(" "));
    if (!query.split(" ").every(part => searchable.includes(part))) return false;
  }
  if (filters.get("category") && resource.category !== filters.get("category")) return false;
  if (filters.get("outcome") && resource.atlas_status !== filters.get("outcome")) return false;
  return fields.every(field => {
    const value = filters.get(field);
    const documented = resource.metadata[field];
    if (value === "unknown") return !documented;
    return !value || Boolean(documented?.includes(value));
  });
}

function selectedIds(value, byId) {
  return [...new Set((value || "").split(",").filter(id => byId.has(id)))].slice(0, MAX_COMPARE);
}

function button(label, className) {
  const node = element("button", label);
  node.type = "button";
  node.className = className;
  return node;
}

function renderComparison(selected, byId, labels, outcomes, remove) {
  const panel = document.querySelector("#comparison");
  panel.hidden = !selected.length;
  document.querySelector("#compare-count").textContent = selected.length + " of " + MAX_COMPARE;
  const picks = document.querySelector("#compare-picks");
  picks.replaceChildren();
  const items = selected.map(id => byId.get(id));
  for (const resource of items) {
    const chip = button(resource.name + " ×", "chip");
    chip.setAttribute("aria-label", "Remove " + resource.name + " from comparison");
    chip.addEventListener("click", () => remove(resource.id));
    picks.append(chip);
  }
  const detail = document.querySelector("#compare-detail");
  detail.hidden = items.length < 2;
  if (detail.hidden) detail.open = false;
  const output = document.querySelector("#compare-output");
  output.replaceChildren();
  if (detail.hidden) return;
  const table = document.createElement("table");
  const caption = element("caption", "Selected sandboxes");
  caption.className = "sr-only";
  table.append(caption);
  const head = table.createTHead().insertRow();
  for (const title of ["Criterion", ...items.map(r => r.name)]) {
    const cell = element("th", title);
    cell.scope = "col";
    head.append(cell);
  }
  const fields = [
    ["Category", r => r.category],
    ...Object.entries(labels).map(([field, label]) => [label, r => r.metadata[field]?.join(", ") || "Unknown"]),
    ["Isolation", r => r.metadata.isolation || "Unknown"],
    ["Atlas outcome", r => outcomes[r.atlas_status] || "Outside the atlas"],
    ["What was checked", r => r.atlas_result?.checked || "No atlas record"],
    ["Failure or limitation", r => r.atlas_result?.issue || "None listed"],
  ];
  const body = table.createTBody();
  for (const [label, value] of fields) {
    const row = body.insertRow();
    const heading = element("th", label);
    heading.scope = "row";
    row.append(heading);
    for (const item of items) row.insertCell().textContent = value(item);
  }
  output.append(table);
}

function atlasDetails(result) {
  const panel = document.createElement("details");
  panel.append(element("summary", "Atlas test results"), element("p", result.checked));
  if (result.issue) panel.append(element("p", "Failure or limitation: " + result.issue));
  if (result.checks.length) panel.append(element("p", result.checks.join(" · ")));
  if (result.measurements.length) {
    const series = document.createElement("details");
    series.append(element("summary", "Measurement records (" + result.measurements.length + ")"));
    const list = document.createElement("ul");
    for (const line of result.measurements) list.append(element("li", line));
    series.append(list);
    panel.append(series);
  } else {
    panel.append(element("p", "No additional structured timing series in this atlas extract."));
  }
  return panel;
}

function resourceCard(resource, labels, outcomes, toggleCompare) {
  const entry = document.createElement("li");
  entry.id = "resource-" + resource.id;
  const heading = document.createElement("h3");
  heading.append(link(resource.name, resource.url));
  const category = element("p", resource.category);
  category.className = "card-category";
  const description = element("p", resource.description);
  description.className = "card-description";
  entry.append(category, heading, description);
  if (resource.atlas_status) {
    const badge = element("span", outcomes[resource.atlas_status]);
    badge.className = "outcome";
    badge.dataset.status = resource.atlas_status;
    entry.append(badge);
  }
  if (resource.atlas_result) entry.append(atlasDetails(resource.atlas_result));
  const setup = resource.metadata.getting_started;

  const detail = document.createElement("details");
  detail.append(element("summary", "Requirements and evidence"));
  for (const [field, label] of Object.entries(labels)) {
    detail.append(element("p", label + ": " + (resource.metadata[field]?.join(", ") || "Unknown")));
  }
  if (resource.metadata.host_notes) detail.append(element("p", resource.metadata.host_notes));
  detail.append(element("p", "Isolation: " + (resource.metadata.isolation || "Unknown")));
  detail.append(element("p", "Source availability: " + resource.availability));
  detail.append(element("p", "Archived coverage: " + resource.coverage));
  if (resource.metadata.verified_on) {
    detail.append(element("p", "Documentation reviewed " + resource.metadata.verified_on));
    for (const [index, url] of resource.metadata.sources.entries()) {
      detail.append(link("Source " + (index + 1), url), " ");
    }
  }
  detail.append(link("Catalog entry", resource.catalog_url), " ",
    link("Evidence register", "https://github.com/tokenonaut/awesome-agent-sandboxes/blob/main/EVIDENCE.md"));
  entry.append(detail);
  const actions = document.createElement("div");
  actions.className = "card-actions";
  actions.append(link(setup ? "Setup guide ↗" : "Project source ↗", setup || resource.url));
  const compare = button("+ Compare", "compare-toggle");
  compare.dataset.id = resource.id;
  compare.setAttribute("aria-label", "Compare " + resource.name);
  compare.addEventListener("click", () => toggleCompare(resource.id));
  const jump = link("View comparison ↑", "#comparison");
  jump.className = "view-comparison";
  jump.hidden = true;
  jump.addEventListener("click", () => {
    const detail = document.querySelector("#compare-detail");
    detail.open = true;
    detail.querySelector("summary").focus();
  });
  actions.append(jump, compare);
  entry.append(actions);
  return entry;
}

async function startCatalog() {
  const get = selector => document.querySelector(selector);
  const form = get("#filters");
  const results = get("#results");
  const status = get("#catalog-status");
  status.tabIndex = -1;
  const response = await fetch("./catalog.json");
  if (!response.ok) throw new Error("Could not load catalog");
  const {atlas_outcomes: outcomes, categories, facets, labels, resources} = await response.json();
  const fields = Object.keys(facets);
  const byId = new Map(resources.map(r => [r.id, r]));
  const filterLabels = {q: "Search", category: "Category", outcome: "Atlas outcome", ...labels};
  for (const [value, label] of Object.entries(outcomes)) form.elements.outcome.add(new Option(label, value));
  populate(form.elements.category, Object.keys(categories));
  get("#metadata-filters").append(...fields.map(f => metadataFilter(f, labels[f], facets[f])));
  const wide = matchMedia("(min-width: 860px)");
  get("#refine").open = wide.matches;
  wide.addEventListener("change", e => { get("#refine").open = e.matches; });
  let page = 1;
  let selected = [];
  let pageCount = 1;

  function writeUrl(clearAnchor = false) {
    const url = new URL(location.href);
    for (const [key, value] of new FormData(form)) {
      if (value.trim()) url.searchParams.set(key, value.trim());
      else url.searchParams.delete(key);
    }
    if (page > 1) url.searchParams.set("page", String(page));
    else url.searchParams.delete("page");
    if (selected.length) url.searchParams.set("compare", selected.join(","));
    else url.searchParams.delete("compare");
    if (clearAnchor && url.hash.startsWith("#resource-")) url.hash = "catalog";
    history.replaceState(null, "", url);
  }

  function syncSelection() {
    renderComparison(selected, byId, labels, outcomes, id => {
      toggleCompare(id);
      const next = get("#compare-picks button") || get("#results .compare-toggle") || form.elements.q;
      next.focus();
    });
    for (const control of results.querySelectorAll(".compare-toggle")) {
      const active = selected.includes(control.dataset.id);
      control.setAttribute("aria-pressed", String(active));
      control.textContent = active ? "✓ Selected" : "+ Compare";
      control.disabled = !active && selected.length >= MAX_COMPARE;
      control.parentElement.querySelector(".view-comparison").hidden = !active || selected.length < 2;
    }
  }

  function toggleCompare(id) {
    if (selected.includes(id)) selected = selected.filter(key => key !== id);
    else if (selected.length < MAX_COMPARE) selected.push(id);
    syncSelection();
    writeUrl();
  }

  function render(anchor = "") {
    const filters = new FormData(form);
    const query = words(filters.get("q"));
    const found = resources.filter(r => matches(r, filters, fields));
    if (query) found.sort((a, b) => searchRank(a, query) - searchRank(b, query));
    pageCount = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
    const index = anchor.startsWith("#resource-") ? found.findIndex(r => "#resource-" + r.id === anchor) : -1;
    page = index >= 0 ? Math.floor(index / PAGE_SIZE) + 1 : Math.min(Math.max(1, page), pageCount);
    const first = (page - 1) * PAGE_SIZE;
    const batch = found.slice(first, first + PAGE_SIZE);
    results.replaceChildren(...batch.map(r => resourceCard(r, labels, outcomes, toggleCompare)));
    status.textContent = found.length + (found.length === 1 ? " sandbox" : " sandboxes");
    get("#order-label").textContent = found.length ? (query ? "Best match" : "A–Z") : "";
    get("#empty-results").hidden = Boolean(found.length);
    get("#pagination").hidden = pageCount === 1;
    get("#page-label").textContent = "Page " + page + " of " + pageCount;
    get("#previous-page").disabled = page === 1;
    get("#next-page").disabled = page === pageCount;
    const chips = get("#active-filters");
    chips.replaceChildren();
    for (const [key, value] of filters) {
      if (!value.trim() || key === "q") continue;
      const label = key === "outcome" ? outcomes[value] : value === "unknown" ? "Unknown" : value;
      const chip = button(filterLabels[key] + " · " + label + " ×", "chip");
      chip.setAttribute("aria-label", "Remove " + filterLabels[key] + " filter");
      chip.addEventListener("click", () => {
        form.elements[key].value = "";
        updateFilters();
        (get("#active-filters button") || form.elements.q).focus();
      });
      chips.append(chip);
    }
    syncSelection();
    if (index >= 0) requestAnimationFrame(() => document.getElementById("resource-" + found[index].id)?.scrollIntoView());
  }

  function updateFilters() {
    page = 1;
    render();
    writeUrl(true);
  }

  function restore() {
    const params = new URLSearchParams(location.search);
    readFilters(form, params);
    page = Math.max(1, Number(params.get("page")) || 1);
    if (!Number.isSafeInteger(page)) page = 1;
    selected = selectedIds(params.get("compare"), byId);
    if (fields.some(f => form.elements[f].value)) get("#requirements").open = true;
    render(location.hash);
    if (location.hash === "#comparison" && selected.length > 1) {
      get("#compare-detail").open = true;
      requestAnimationFrame(() => get("#comparison").scrollIntoView());
    }
  }

  function changePage(step) {
    page += step;
    render();
    writeUrl(true);
    status.focus();
    status.scrollIntoView({block: "start"});
  }

  get("#finder").hidden = false;
  restore();
  form.addEventListener("input", updateFilters);
  form.addEventListener("submit", e => e.preventDefault());
  form.addEventListener("reset", e => {
    e.preventDefault();
    readFilters(form, new URLSearchParams());
    updateFilters();
    form.elements.q.focus();
  });
  get("#empty-reset").addEventListener("click", () => form.reset());
  get("#clear-compare").addEventListener("click", () => {
    selected = [];
    syncSelection();
    writeUrl();
    (get("#results .compare-toggle") || form.elements.q).focus();
  });
  get("#previous-page").addEventListener("click", () => changePage(-1));
  get("#next-page").addEventListener("click", () => changePage(1));
  window.addEventListener("popstate", restore);
  window.addEventListener("hashchange", () => {
    if (location.hash.startsWith("#resource-")) render(location.hash);
  });
}

if (typeof module !== "undefined") {
  module.exports = { matches, searchRank, selectedIds };
} else {
  startCatalog().catch(() => {
    document.querySelector("#finder").hidden = true;
    document.querySelector("#catalog-error").textContent =
      "The interactive catalog could not load. Open the Markdown directory above.";
  });
}
