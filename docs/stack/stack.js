import { tools } from "./tools.js";
import { clamp, drawPaths, layout, project, satellites, sky, turn } from "./orbit.js";
import { createPlanet } from "./planet.js";

const $ = id => document.getElementById(id);
const scene = $("scene");
const planet = $("planet");
const motion = $("motion");
const tooltip = $("tooltip");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const icon = tool => "icons/" + (tool.icon || tool.id) + ".svg";
const indexForHash = () => Math.max(0, tools.findIndex(t => t.id === location.hash.slice(1)));
let index = indexForHash();
let view, drawPlanet, drag, hovered, focused;
let angle = 0, tilt = 0, velocity = 0;
let playing = !reduced.matches;
let lastFrame = 0, frame = 0, lastSpin;

const buttons = tools.map((tool, i) => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "tool";
  button.dataset.id = tool.id;
  button.setAttribute("aria-label", tool.name);
  const image = new Image();
  image.alt = "";
  image.src = icon(tool);
  button.append(image);
  $("tools").append(button);
  button.addEventListener("click", () => select(i));
  button.addEventListener("pointerenter", e => {
    if (e.pointerType === "mouse" && !drag) {
      hovered = button;
      updateMotion();
    }
  });
  button.addEventListener("pointerleave", () => {
    if (hovered === button) {
      hovered = null;
      updateMotion();
    }
  });
  button.addEventListener("focus", () => {
    if (button.matches(":focus-visible")) {
      focused = button;
      updateMotion();
    }
  });
  button.addEventListener("blur", () => {
    focused = null;
    updateMotion();
  });
  return button;
});

const nodes = satellites.map(body => ({
  ...body, button: buttons.find(btn => btn.dataset.id === body.id),
}));

function select(next, updateHash = true) {
  index = (next + tools.length) % tools.length;
  const tool = tools[index];
  buttons.forEach((button, i) => button.setAttribute("aria-pressed", i === index));
  $("name").textContent = tool.name;
  $("group").textContent = tool.group;
  $("description").textContent = tool.description;
  $("logo").src = icon(tool);
  $("source").href = "https://github.com/Aadishah17/" + tool.path;
  $("source").querySelector("span").textContent = tool.id === "git" ? "View profile history" : "View " + tool.project + " code";
  $("position").textContent = (index + 1) + " / " + tools.length;
  if (updateHash) history.replaceState(null, "", "#" + tool.id);
}

function showName() {
  const button = focused || hovered;
  tooltip.hidden = !button || !!drag;
  if (tooltip.hidden) return;
  tooltip.textContent = button.getAttribute("aria-label");
  const rect = button.getBoundingClientRect(), area = scene.getBoundingClientRect();
  const x = rect.x + rect.width / 2 - area.x - tooltip.offsetWidth / 2;
  const above = rect.y - area.y - tooltip.offsetHeight - 10;
  tooltip.style.left = clamp(x, 5, area.width - tooltip.offsetWidth - 5) + "px";
  tooltip.style.top = (above < 4 ? rect.bottom - area.y + 10 : above) + "px";
}

function initPlanet() {
  try {
    drawPlanet = createPlanet(planet);
  } catch (error) {
    console.warn("Using the static planet.", error);
  }
  planet.style.background = drawPlanet ? "" : 'url("planet.webp") center / contain no-repeat';
}

function resize() {
  view = layout(scene.clientWidth, scene.clientHeight, tilt);
  drawPaths($("paths"), view);
  const side = view.planet * 5.1;
  planet.style.width = planet.style.height = side + "px";
  planet.style.left = view.x - side / 2 + "px";
  planet.style.top = view.y - side / 2 + "px";
  const pixels = Math.min(1024, Math.round(side * devicePixelRatio));
  if (planet.width !== pixels || planet.height !== pixels) {
    planet.width = planet.height = pixels;
  }
  $("tools").style.setProperty("--diameter", view.size + "px");
  lastSpin = undefined;
  render(angle);
  showName();
}

// One outer revolution is two inner revolutions. Use the same frame renderer
// for the interactive page and the seamless README preview.
export function render(phase) {
  for (const { button, ring, angle: offset } of nodes) {
    const p = project(view, ring, phase * (ring + 1) + offset);
    button.style.transform = `translate3d(${p.x}px,${p.y}px,0) translate(-50%,-50%) scale(${p.scale})`;
  }
  if (drawPlanet && (lastSpin === undefined || Math.abs(phase - lastSpin) > .003)) {
    drawPlanet(phase, view.slope * .42);
    lastSpin = phase;
  }
}

function animate(now) {
  const dt = lastFrame ? clamp((now - lastFrame) / 1000, 0, .08) : 0;
  lastFrame = now;
  angle += dt * (turn / 56 + velocity);
  velocity *= Math.exp(-dt * 4.5);
  render(angle);
  frame = requestAnimationFrame(animate);
}

function updateMotion() {
  cancelAnimationFrame(frame);
  lastFrame = 0;
  showName();
  const label = playing ? "Pause rotation" : "Play rotation";
  motion.setAttribute("aria-label", label);
  motion.title = label;
  motion.classList.toggle("paused", !playing);
  if (playing && !hovered && !focused && !drag && !document.hidden) frame = requestAnimationFrame(animate);
}

motion.addEventListener("click", () => {
  playing = !playing;
  velocity = 0;
  updateMotion();
});
reduced.addEventListener("change", () => {
  playing = !reduced.matches;
  velocity = 0;
  updateMotion();
});
$("previous").addEventListener("click", () => select(index - 1));
$("next").addEventListener("click", () => select(index + 1));
window.addEventListener("hashchange", () => select(indexForHash(), false));
window.addEventListener("keydown", event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === "Escape") {
    hovered = null;
    focused = null;
    updateMotion();
    return;
  }
  if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
  event.preventDefault();
  select(index + (event.key === "ArrowRight" ? 1 : -1));
  if (buttons.includes(document.activeElement)) buttons[index].focus({ preventScroll: true });
});

scene.addEventListener("pointerdown", event => {
  if (!event.isPrimary || event.button !== 0) return;
  velocity = 0;
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp, start: tilt };
  updateMotion();
});
scene.addEventListener("pointermove", event => {
  if (event.pointerId !== drag?.id) return;
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  if (!drag.moved && Math.hypot(dx, dy) < 5) return;
  if (!drag.moved) {
    drag.moved = true;
    scene.setPointerCapture(event.pointerId);
    scene.classList.add("dragging");
    hovered = null;
  }
  const increment = dx / view.radius * 1.3;
  angle += increment;
  velocity = clamp(increment * 1000 / Math.max(12, event.timeStamp - drag.time), -3, 3);
  drag.time = event.timeStamp;
  drag.x = event.clientX;
  const nextTilt = clamp(drag.start + dy / view.height, -.3, .4);
  if (Math.abs(nextTilt - tilt) > .005) {
    tilt = nextTilt;
    resize();
  } else render(angle);
});

function endDrag(event) {
  if (event.pointerId !== drag?.id) return;
  if (event.timeStamp - drag.time > 100 || reduced.matches || !playing) velocity = 0;
  drag = null;
  scene.classList.remove("dragging");
  updateMotion();
}
window.addEventListener("pointerup", endDrag);
window.addEventListener("pointercancel", endDrag);
document.addEventListener("visibilitychange", updateMotion);
planet.addEventListener("webglcontextlost", event => {
  event.preventDefault();
  drawPlanet = null;
  planet.style.background = 'url("planet.webp") center / contain no-repeat';
});
planet.addEventListener("webglcontextrestored", () => {
  initPlanet();
  resize();
});

initPlanet();
select(index, false);
sky($("sky"));
resize();
updateMotion();
new ResizeObserver(resize).observe(scene);
window.addEventListener("resize", () => sky($("sky")));
