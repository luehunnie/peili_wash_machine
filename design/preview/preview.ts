import { icon, logo } from "../../src/icons";
import { buildings, machines, types, type Kind, type Machine } from "./samples";

const views = { a: "楼层视图", b: "楼栋看板", c: "空闲优先" };
type View = keyof typeof views;
const statuses = { idle: "空闲", busy: "占用", fault: "维修中" };
const dialog = document.querySelector("dialog")!;
dialog.querySelector("button")!.innerHTML = icon("close");

function showMachine(machine: Machine) {
  const { building, floor, kind, name, state, label } = machine;
  dialog.querySelector("h2")!.textContent = name;
  const status = state === "busy" ? `占用，预计${label}` : label;
  dialog.querySelector("p")!.textContent = `${building} · ${floor} · ${kind} · ${status}`;
  dialog.showModal();
}

function machineButton(view: View, machine: Machine) {
  const { kind, floor, position, state, label } = machine;
  const place = view === "a" ? position : [floor, position].join(view === "c" ? " · " : " ");
  const status = state === "busy" ? `占用，${label}` : label;
  return `<button class="machine ${state}" data-machine="${machines.indexOf(machine)}"
    aria-haspopup="dialog" aria-label="${floor} ${position}，${kind}，${status}，查看详情">
    ${view !== "b" ? `<span class="pictogram" data-kind="${kind}">${icon(kind)}</span>` : ""}
    <span class="place">${place}</span>
    <strong>${view === "c" ? icon(state) : ""}${label}</strong>
    ${view === "c" ? icon("right") : ""}
  </button>`;
}

function idle(group: Machine[]) {
  return group.filter((machine) => machine.state === "idle");
}

function floors(group: Machine[]) {
  const levels = new Set(group.map((machine) => machine.floor));
  return [...levels].map((level) => {
    const row = group.filter((machine) => machine.floor === level);
    return `<h3>${level}<small>${idle(row).length} 台空闲</small></h3>
      <div class="slots">${row.map((m) => machineButton("a", m)).join("")}</div>`;
  }).join("");
}

function campusSummary(group: Machine[]) {
  const counts = Object.entries(statuses).map(([state, label]) => ({
    state, label, count: group.filter((m) => m.state === state).length,
  }));
  const free = idle(group).length;
  return `<div class="ratio">
      <strong>${free}<small> / ${group.length}</small></strong>
      <span>全校空闲率<b>${Math.round(100 * free / group.length)}%</b></span>
    </div>
    <div class="bar" aria-hidden="true">
      ${counts.map(({ state, count }) => count ? `<i class="${state}" style="flex:${count}"></i>` : "").join("")}
    </div>
    <div class="legend">
      ${counts.map(({ state, label, count }) =>
        `<span><i class="${state}"></i>${label} ${count}</span>`).join("")}
    </div>`;
}

function board(group: Machine[]) {
  const stations = new Set(group.map((machine) => machine.building));
  return `<div class="columns"><span>楼栋</span><span>机位状态</span><span>空闲 / 总数</span></div>
    ${[...stations].map((station, index) => {
      const row = group.filter((machine) => machine.building === station);
      const free = idle(row).length;
      return `<details name="station" ${index === 0 ? "open" : ""}>
        <summary aria-label="${station}，空闲 ${free} 台，共 ${row.length} 台">
          <b>${station}</b>
          <span class="lamps" aria-hidden="true">
            ${row.map((m) => `<i class="${m.state}"></i>`).join("")}
          </span>
          <span class="fraction"><b>${free}</b> / ${row.length}</span>
          ${icon("down")}
        </summary>
        <div class="units">${row.map((m) => machineButton("b", m)).join("")}</div>
      </details>`;
    }).join("")}`;
}

function picker(view: View) {
  return `<div class="intro">
    <label class="picker">
      ${view === "c" ? icon("pin") : ""}
      <select aria-label="选择楼栋">
        ${buildings.map((name) =>
          `<option ${name === "文华楼" ? "selected" : ""}>${name}</option>`).join("")}
      </select>
      ${icon("down")}
    </label>
    <div class="count" aria-live="polite"></div>
  </div>`;
}

function mount(view: View) {
  const section = document.createElement("section");
  section.className = view;
  const title = views[view];
  section.innerHTML = `
    <h2><b>${view.toUpperCase()}</b>${title}
      <a href="?v=${view}" target="_blank" rel="noopener" aria-label="单独打开${title}">${icon("open")}</a>
    </h2>
    <article class="screen" aria-label="${title}">
      <header class="masthead">${logo}培黎洗衣速查<button class="theme"></button></header>
      ${view === "b" ? "" : picker(view)}
      <div class="types" role="group" aria-label="机器类型">
        ${types.map((kind) => `<button>${view === "a" ? icon(kind) : ""}${kind}</button>`).join("")}
      </div>
      ${view === "b" ? '<div class="count" aria-live="polite"></div>' : ""}
      ${view === "c" ? `<div class="filter">
        <span aria-live="polite"></span>
        <button role="switch" aria-checked="true">仅看空闲<i></i></button>
      </div>` : ""}
      <div class="results"></div>
    </article>`;
  document.querySelector("main")!.append(section);

  const tabs = section.querySelectorAll(".types button");
  const select = section.querySelector("select");
  const toggle = section.querySelector(".filter button");
  const count = section.querySelector(".count")!;
  const results = section.querySelector<HTMLElement>(".results")!;
  let kind: Kind = "洗衣机";

  function render() {
    tabs.forEach((tab, i) => tab.setAttribute("aria-pressed", String(types[i] === kind)));
    const group = machines.filter((m) => m.kind === kind && (!select || m.building === select.value));
    const free = idle(group);
    if (view === "b") {
      count.innerHTML = campusSummary(group);
      results.innerHTML = board(group);
      return;
    }

    if (view === "a") {
      count.innerHTML = `<strong>${free.length}</strong><span>台空闲<small>共 ${group.length} 台</small></span>`;
      results.innerHTML = floors(group);
    } else {
      count.innerHTML = `现在可用 <strong>${free.length}</strong> 台`;
      const shown = toggle!.getAttribute("aria-checked") === "true" ? free : group;
      section.querySelector(".filter span")!.textContent = `显示 ${shown.length} / ${group.length} 台`;
      results.innerHTML = shown.map((m) => machineButton("c", m)).join("");
      if (!shown.length) results.innerHTML = '<p class="empty">暂无空闲机器，关闭「仅看空闲」查看全部</p>';
    }
    if (!group.length) {
      results.innerHTML = `<p class="empty">${select!.value}没有${kind}，请选择其他楼栋或类型</p>`;
    }
  }

  tabs.forEach((tab, i) => tab.addEventListener("click", () => {
    kind = types[i]!;
    render();
  }));
  select?.addEventListener("change", render);
  toggle?.addEventListener("click", () => {
    toggle.setAttribute("aria-checked", String(toggle.getAttribute("aria-checked") !== "true"));
    render();
  });
  results.addEventListener("click", (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>("[data-machine]");
    if (button) showMachine(machines[Number(button.dataset.machine)]!);
  });
  render();
}

for (const view of Object.keys(views) as View[]) mount(view);

const nav = document.querySelectorAll<HTMLButtonElement>("nav button");
function chooseView() {
  const view = new URLSearchParams(location.search).get("v");
  const single = view && Object.hasOwn(views, view);
  document.body.classList.toggle("single", !!single);
  const active = single ? view : "a";
  for (const button of nav) {
    const selected = button.dataset.view === active;
    button.setAttribute("aria-current", String(selected));
    document.querySelector(`.${button.dataset.view}`)!.classList.toggle("current", selected);
  }
}

for (const button of nav) {
  button.onclick = () => {
    history.pushState(null, "", `?v=${button.dataset.view}`);
    chooseView();
  };
}
window.addEventListener("popstate", chooseView);
chooseView();

const themeKey = "peili-preview-theme";
const system = matchMedia("(prefers-color-scheme: dark)");
function applyTheme() {
  const theme = localStorage.getItem(themeKey) ?? (system.matches ? "dark" : "light");
  document.documentElement.dataset.theme = theme;
  const dark = theme === "dark";
  for (const button of document.querySelectorAll<HTMLButtonElement>(".theme")) {
    button.innerHTML = icon(dark ? "sun" : "moon");
    button.setAttribute("aria-label", dark ? "切换到浅色模式" : "切换到深色模式");
    button.onclick = () => {
      localStorage.setItem(themeKey, dark ? "light" : "dark");
      applyTheme();
    };
  }
}
system.addEventListener("change", applyTheme);
window.addEventListener("storage", applyTheme);
applyTheme();
