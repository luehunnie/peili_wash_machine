import { fetchBuildingMachines, fetchCampusBuildings } from "./campus";
import { POLL_INTERVAL_MS } from "./config";
import { createDrawer } from "./drawer";
import { createView, type ViewState } from "./view";

const positionKey = "peili-positionId";

export function initApp(root: HTMLElement): void {
  const state: ViewState = { buildings: [], loading: true, lastUpdate: null };
  const drawer = createDrawer();
  const view = createView(root, state, {
    onSelect(building) {
      if (building) localStorage.setItem(positionKey, String(building.positionId));
      show(building);
      window.scrollTo(0, 0);
    },
    onRefresh() {
      if (state.buildings.length) void refresh();
      else void load();
    },
    onOpen: drawer.open,
  });

  async function load() {
    state.loading = true;
    state.initialError = undefined;
    view.render();
    try {
      state.buildings = await fetchCampusBuildings();
    } catch (error) {
      state.initialError = error;
      state.loading = false;
      view.render();
      return;
    }

    const saved = localStorage.getItem(positionKey);
    const building = state.buildings.find((b) => String(b.positionId) === saved);
    if (saved !== null && !building) localStorage.removeItem(positionKey);
    if (!state.buildings.length) {
      state.loading = false;
      view.render();
      return;
    }
    show(building);
  }

  function show(building: ViewState["selected"]) {
    state.selected = building;
    void refresh();
    view.render();
  }

  let cycle = 0;
  async function refresh() {
    const current = ++cycle;
    const targets = state.selected ? [state.selected] : state.buildings;
    state.loading = true;
    view.startRefresh();
    const results = await Promise.allSettled(targets.map(fetchBuildingMachines));
    // 换楼后，先前范围的响应不能覆盖当前楼的状态和更新时间。
    if (current !== cycle) return;

    for (const [index, building] of targets.entries()) {
      const result = results[index];
      if (result?.status === "fulfilled") {
        building.machines = result.value;
        building.error = undefined;
      } else {
        building.error = result?.reason;
      }
    }
    if (results.some((result) => result.status === "fulfilled")) state.lastUpdate = new Date();
    state.loading = false;
    view.render();
  }

  function poll() {
    if (!document.hidden && !state.loading && state.buildings.length) void refresh();
  }

  window.setInterval(poll, POLL_INTERVAL_MS);
  document.addEventListener("visibilitychange", () => {
    if (!state.lastUpdate || Date.now() - state.lastUpdate.getTime() >= POLL_INTERVAL_MS) poll();
  });

  void load();
}
