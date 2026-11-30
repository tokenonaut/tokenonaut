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

function matches(resource, filters, fields) {
  const query = (filters.get("q") || "").trim().toLowerCase();
  if (query && !query.split(/\s+/).every(word => (resource.name + " " + resource.description).toLowerCase().includes(word))) return false;
  if (filters.get("category") && resource.category !== filters.get("category")) return false;
  if (filters.get("outcome") && resource.atlas_status !== filters.get("outcome")) return false;
  return fields.every(field => {
    const value = filters.get(field);
    const documented = resource.metadata[field];
    if (value === "unknown") return !documented;
    return !value || Boolean(documented?.includes(value));
  });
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

function resourceCard(resource, labels, outcomes) {
  const entry = document.createElement("li");
  entry.id = "resource-" + resource.id;
  const heading = document.createElement("h3");
  heading.append(link(resource.name, resource.url));
  entry.append(element("p", resource.category), heading, element("p", resource.description));
  if (resource.atlas_status) entry.append(element("p", "Atlas outcome: " + outcomes[resource.atlas_status]));
  if (resource.atlas_result) entry.append(atlasDetails(resource.atlas_result));
  const setup = resource.metadata.getting_started;
  if (setup) entry.append(link("Official setup", setup));
  else entry.append(element("p", "Official setup: Unknown"));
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
  return entry;
}

async function startCatalog() {
  const form = document.querySelector("#filters");
  const results = document.querySelector("#results");
  const status = document.querySelector("#catalog-status");
  const empty = document.querySelector("#empty-results");
  const response = await fetch("./catalog.json");
  if (!response.ok) throw new Error("Could not load catalog");
  const {atlas_outcomes, categories, facets, labels, resources} = await response.json();
  for (const [value, label] of Object.entries(atlas_outcomes)) {
    form.elements.outcome.add(new Option(label, value));
  }
  populate(form.elements.category, Object.keys(categories));
  document.querySelector("#metadata-filters").append(...Object.keys(facets).map(
    field => metadataFilter(field, labels[field], facets[field])));
  const cards = resources.map(resource => resourceCard(resource, labels, atlas_outcomes));
  results.append(...cards);
  function render() {
    const filters = new FormData(form);
    let count = 0;
    for (const [index, resource] of resources.entries()) {
      const match = matches(resource, filters, Object.keys(facets));
      cards[index].hidden = !match;
      if (match) count++;
    }
    const category = filters.get("category");
    status.textContent = count + " of " + resources.length + " resources." +
      (category ? " " + categories[category] : "");
    empty.hidden = count > 0;
  }
  function updateUrl() {
    const url = new URL(location.href);
    for (const [key, value] of new FormData(form)) {
      if (value.trim()) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    history.replaceState(null, "", url);
    render();
  }
  readFilters(form, new URLSearchParams(location.search));
  form.hidden = false;
  form.addEventListener("input", updateUrl);
  form.addEventListener("submit", event => event.preventDefault());
  form.addEventListener("reset", event => {
    event.preventDefault();
    readFilters(form, new URLSearchParams());
    updateUrl();
  });
  window.addEventListener("popstate", () => {
    readFilters(form, new URLSearchParams(location.search));
    render();
  });
  render();
}

if (typeof module !== "undefined") {
  module.exports = { matches };
} else {
  startCatalog().catch(() => {
    document.querySelector("#catalog-status").textContent =
      "The interactive catalog could not load. Use the Markdown catalog above.";
  });
}
