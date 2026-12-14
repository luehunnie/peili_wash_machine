import { STATE_REPAIR_TEXT, STATE_TEXT } from "./config";
import { el } from "./dom";
import { floorLabel, remainingLabel } from "./time";
import type { Machine } from "./types";
import "./floors.css";

const water = `<path d="M9 19.5Q12 16 16 19.5T23 18"/>
  <circle cx="18.4" cy="16" r="1.25" fill="currentColor" stroke="none"/>`;
const heat = `<path d="M13.8 21.5c-3-3.2 2.7-3.8.3-6.7m4 8.4c-2.7-3.1 2.9-4 .4-7"/>`;
const shoe = `<path stroke-width="1.6" d="M10.8 21.5v-4.8q2.7 1.6 4.1-1l3.5 2.9q3 .2 3 2.9Z"/>`;
const wrench = `<path class="floor-wrench" fill="currentColor" stroke="none"
  d="M23 15a5 5 0 0 1-6 6.4l-4.2 4.2a2.4 2.4 0 0 1-3.4-3.4l4.2-4.2a5 5 0 0 1 6.4-6l-3.1 3.1.6 2.4 2.4.6Z"/>`;

function machineIcon(machine: Machine): string {
  const load = machine.categoryCode === "02" ? heat : machine.categoryCode === "01" ? shoe : water;
  const drum = `<circle cx="16" cy="19" r="7.3" fill="currentColor" fill-opacity=".12"/>
    <g class="floor-drum">${load}</g>`;
  return `<svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor"
    stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
    <rect x="4.5" y="2" width="23" height="28" rx="4"/>
    <path d="M9 7h4m6 0h.2m3.6 0h.2" stroke-width="2.5"/>
    ${machine.state === 3 ? wrench : drum}
  </svg>`;
}

function machineButton(machine: Machine, onOpen: (machine: Machine) => void): HTMLButtonElement {
  const button = el("button", "floor-machine");
  button.type = "button";
  button.setAttribute("aria-haspopup", "dialog");
  button.innerHTML = machineIcon(machine);
  let status = STATE_TEXT[1];
  if (machine.state === 2) {
    button.classList.add("is-busy");
    status = remainingLabel(machine.finishTime) || `${STATE_TEXT[2]}中`;
  } else if (machine.state === 3) {
    button.classList.add("is-repair");
    status = STATE_REPAIR_TEXT;
  }
  button.append(el("span", undefined, machine.name), el("strong", undefined, status));
  button.addEventListener("click", () => onOpen(machine));
  return button;
}

export function renderFloors(machines: Machine[], onOpen: (machine: Machine) => void): HTMLElement {
  const groups = new Map<string, Machine[]>();
  for (const machine of machines) {
    const group = groups.get(machine.floorCode);
    if (group) group.push(machine);
    else groups.set(machine.floorCode, [machine]);
  }

  const floors = el("div", "floors");
  for (const [code, group] of groups) {
    const section = el("section", group.length > 3 ? "floor-dense" : undefined);
    const heading = el("h2", "floor-heading", floorLabel(code));
    const idle = group.filter((machine) => machine.state === 1).length;
    heading.append(el("small", undefined, `${idle} 台${STATE_TEXT[1]}`));
    const grid = el("div", "floor-grid");
    for (const machine of group) grid.append(machineButton(machine, onOpen));
    section.append(heading, grid);
    floors.append(section);
  }
  return floors;
}
