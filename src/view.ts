import { ApiBusinessError, ApiNetworkError } from "./api";
import { CATEGORY_ORDER, CATEGORY_TEXT } from "./config";
import { button, el } from "./dom";
import { renderFloors } from "./floors";
import { icon, logo } from "./icons";
import { clockText, floorLabel } from "./time";
import type { Building, Machine } from "./types";

interface Station extends Building {
  error?: unknown;
}

export interface ViewState {
  buildings: Station[];
  selected?: Station;
  initialError?: unknown;
  loading: boolean;
  lastUpdate: Date | null;
}

interface Actions {
  onSelect: (building?: Station) => void;
  onRefresh: () => void;
  onOpen: (machine: Machine) => void;
}

export function describeError(err: unknown) {
  if (err instanceof ApiBusinessError) {
    return {
      title: `服务暂时不可用（错误码 ${err.code}）`,
      desc: "请稍后重试。",
      detail: err.serverMessage,
    };
  }
  if (err instanceof ApiNetworkError) {
    return {
      title: "网络连接失败",
      desc: "请检查网络连接后重试。",
      detail: err.message,
    };
  }
  return {
    title: "服务暂时不可用",
    desc: "请稍后重试。",
    detail: err instanceof Error ? err.message : String(err),
  };
}

function themeButton() {
  const key = "peili-theme";
  const system = matchMedia("(prefers-color-scheme: dark)");
  const html = document.documentElement;
  const meta = document.querySelector('meta[name="theme-color"]') as HTMLMetaElement;
  const toggle = button("theme", () => {
    localStorage.setItem(key, html.dataset.theme === "dark" ? "light" : "dark");
    apply();
  });
  function apply() {
    const theme = localStorage.getItem(key) ?? (system.matches ? "dark" : "light");
    html.dataset.theme = theme;
    meta.content = getComputedStyle(html).getPropertyValue("--bg").trim();
    toggle.innerHTML = icon(theme === "dark" ? "sun" : "moon");
    toggle.setAttribute("aria-label", theme === "dark" ? "切换到浅色模式" : "切换到深色模式");
  }
  system.addEventListener("change", apply);
  apply();
  return toggle;
}

export function createView(root: HTMLElement, state: ViewState, actions: Actions) {
  const header = el("header", "masthead");
  header.innerHTML = logo;
  const refreshButton = button("refresh", actions.onRefresh);
  const updated = el("span");
  refreshButton.innerHTML = icon("refresh");
  refreshButton.append(updated);
  refreshButton.title = "立即刷新";
  const searchButton = button("search-toggle", () => {
    const open = !search.classList.contains("open");
    showSearch(open);
    if (open) input.focus();
  });
  searchButton.innerHTML = icon("search");
  searchButton.setAttribute("aria-label", "搜索");
  searchButton.setAttribute("aria-controls", "search");
  searchButton.setAttribute("aria-expanded", "false");
  header.append(
    el("strong", undefined, "培黎洗衣速查"),
    refreshButton,
    searchButton,
    themeButton(),
  );

  const main = el("main");
  const toolbar = el("div", "toolbar");
  const banner = el("div", "banner");
  const campus = el("div", "campus");
  campus.innerHTML = icon("pin");
  campus.append("北京培黎职业学院");
  const title = el("h1");
  const heading = el("div", "heading");
  const change = button("change", () => {
    input.value = "";
    actions.onSelect();
  });
  const pill = el("span", undefined, "换楼");
  pill.insertAdjacentHTML("beforeend", icon("down"));
  change.append(pill);
  heading.append(title, change);
  const summary = el("div", "summary");
  summary.setAttribute("role", "status");
  banner.append(campus, heading, summary);

  const controls = el("div", "controls");
  const types = el("div", "types");
  types.setAttribute("role", "group");
  types.setAttribute("aria-label", "机器类型");
  let category = "00";
  function selectType(code: string) {
    category = code;
    render();
  }
  for (const code of CATEGORY_ORDER) {
    const name = CATEGORY_TEXT[code] as Parameters<typeof icon>[0];
    const tab = button("type", () => selectType(code), name);
    tab.value = code;
    tab.insertAdjacentHTML("afterbegin", icon(name));
    types.append(tab);
  }

  const search = el("div", "search");
  search.id = "search";
  search.setAttribute("role", "search");
  search.addEventListener("focusin", () => showSearch(true));
  const field = el("label", "field");
  field.innerHTML = icon("search");
  const input = el("input");
  input.type = "search";
  input.placeholder = "楼栋、楼层、类型、机器名";
  input.setAttribute("aria-label", "搜索楼栋、楼层、类型或机器名");
  input.addEventListener("input", render);
  input.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !event.isComposing) {
      showSearch(false);
      searchButton.focus();
    }
  });
  const all = button("type all", () => selectType("all"), "全部类型");
  all.value = "all";
  field.append(input);
  search.append(field, all);
  controls.append(types, search);
  toolbar.append(banner, controls);

  const results = el("div", "results");
  main.append(toolbar, results);
  const footer = el("footer");
  const mail = el("a", undefined, "问题反馈：3628736299@qq.com");
  mail.href = "mailto:3628736299@qq.com";
  footer.append("非官方工具 · 数据来自海乐生活 · 仅供参考", mail);
  root.append(header, main, footer);

  function showSearch(open: boolean) {
    search.classList.toggle("open", open);
    searchButton.setAttribute("aria-expanded", String(open));
    searchButton.innerHTML = icon(open ? "close" : "search");
    searchButton.setAttribute("aria-label", open ? "关闭搜索" : "搜索");
    if (!open) {
      input.value = "";
      if (category === "all") category = "00";
      render();
    }
  }

  function render() {
    const { buildings, selected, lastUpdate, loading, initialError } = state;
    refreshButton.disabled = loading;
    searchButton.hidden = !buildings.length;
    updated.textContent = lastUpdate ? clockText(lastUpdate) : "";
    refreshButton.setAttribute(
      "aria-label",
      lastUpdate ? `${clockText(lastUpdate)} 更新，立即刷新` : "立即刷新",
    );
    results.replaceChildren();
    toolbar.hidden = !buildings.length;
    if (!buildings.length) {
      if (initialError) results.append(errorPanel(initialError, actions.onRefresh));
      else if (loading) results.append(message("正在加载楼栋…"));
      else results.append(message("暂时没有可选楼栋", actions.onRefresh));
      return;
    }

    for (const tab of controls.querySelectorAll("button")) {
      tab.setAttribute("aria-pressed", String(tab.value === category));
    }
    const query = input.value.trim().toLowerCase();
    const kind = category === "all" ? "机器" : (CATEGORY_TEXT[category] ?? category);
    campus.hidden = !!selected;
    change.hidden = !selected;
    summary.hidden = !selected;
    title.textContent = selected ? selected.shortName : "选择楼栋";

    if (selected) {
      if (!selected.machines) {
        summary.textContent = loading ? "正在加载…" : "暂无数据";
        if (!loading) results.append(errorPanel(selected.error, actions.onRefresh));
        return;
      }
      if (selected.error) results.append(message("刷新失败，显示上次的数据", actions.onRefresh));
      const machines = filterMachines(selected, category, query);
      const count = el("span", undefined, "台空闲");
      count.append(el("small", undefined, `共 ${machines.length} 台`));
      summary.replaceChildren(el("strong", undefined, String(countIdle(machines))), count);
      if (machines.length) results.append(renderFloors(machines, actions.onOpen));
      else
        results.append(
          message(query ? `没有找到匹配的${kind}` : `本楼暂无${kind}，请切换类型或楼栋`),
        );
      return;
    }

    const failed = buildings.filter((b) => b.error);
    if (failed.length) {
      const error = describeError(failed[0]?.error);
      const names =
        failed.length === buildings.length ? "全部楼栋" : failed.map((b) => b.shortName).join("、");
      results.append(message(`${error.title}，${names}未更新`, actions.onRefresh));
    }
    const grid = el("div", "buildings");
    for (const building of buildings) {
      const machines = filterMachines(building, category, query);
      if (query && !machines.length && !building.name.toLowerCase().includes(query)) continue;
      grid.append(buildingCard(building, machines, kind, actions.onSelect));
    }
    results.append(
      grid.childElementCount ? grid : message(loading ? "正在加载机器…" : `没有找到匹配的${kind}`),
    );
  }

  function startRefresh() {
    refreshButton.disabled = true;
    for (const retry of results.querySelectorAll<HTMLButtonElement>(".retry, .btn-primary")) {
      retry.disabled = true;
    }
  }

  return { render, startRefresh };
}

function buildingCard(
  building: Station,
  machines: Machine[],
  kind: string,
  onSelect: Actions["onSelect"],
) {
  const card = button("building", () => onSelect(building));
  const name = el("strong", undefined, building.shortName);
  name.insertAdjacentHTML("afterbegin", icon("building"));
  name.insertAdjacentHTML("beforeend", icon("right"));
  const stats = el("span", "availability");
  if (!building.machines) stats.textContent = building.error ? "加载失败" : "正在加载…";
  else if (!machines.length) stats.textContent = `暂无${kind}`;
  else {
    const idle = countIdle(machines);
    stats.append(
      "空闲",
      el("b", idle ? "free" : undefined, String(idle)),
      `/ ${machines.length} 台`,
    );
  }
  card.append(name, stats);
  return card;
}

function filterMachines(building: Building, category: string, query: string) {
  const matchesBuilding = building.name.toLowerCase().includes(query);
  return (building.machines ?? []).filter((machine) => {
    if (category !== "all" && machine.categoryCode !== category) return false;
    if (matchesBuilding) return true;
    const type = CATEGORY_TEXT[machine.categoryCode] ?? machine.categoryCode;
    return [machine.name, type, floorLabel(machine.floorCode)].some((field) =>
      field.toLowerCase().includes(query),
    );
  });
}

function countIdle(machines: Machine[]) {
  return machines.filter((machine) => machine.state === 1).length;
}

function message(text: string, retry?: () => void) {
  const panel = el("div", retry ? "notice" : "empty");
  panel.setAttribute("role", "status");
  panel.append(el("span", undefined, text));
  if (retry) panel.append(button("retry", retry, "重试"));
  return panel;
}

function errorPanel(error: unknown, retry: () => void) {
  const info = describeError(error);
  const panel = el("div", "state-panel");
  panel.setAttribute("role", "alert");
  panel.append(el("p", "state-title", info.title), el("p", "state-desc", info.desc));
  if (info.detail) panel.append(el("p", "state-detail", info.detail));
  panel.append(button("btn-primary", retry, "重试"));
  return panel;
}
