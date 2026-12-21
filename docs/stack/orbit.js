export const turn = Math.PI * 2;
export const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

// A mix of colours on each orbit, independent of the reading order.
const rings = [
  ["swiftui", "docker", "javascript", "postgresql", "git", "kotlin", "nodejs", "cplusplus", "redis", "xcode"],
  ["react", "python", "java", "typescript", "mongodb", "dotnet", "tailwindcss", "cuda"],
];
const roll = -.225;
const cos = Math.cos(roll);
const sin = Math.sin(roll);
const camera = .17;
export const satellites = rings.flatMap((names, ring) => names.map((id, i) => ({
  id, ring, angle: i / names.length * turn + (ring ? .20 : 2.67),
})));

export function layout(width, height, tilt = 0) {
  const compact = clamp((760 - width) / 420, 0, 1);
  const incline = clamp(height / width * .92, .505, .91);
  const slope = clamp(incline + tilt, .505 + .345 * compact, .94);
  const depth = Math.sqrt(1 - slope ** 2);
  const extent = Math.hypot(slope * cos, sin) / (1 - (depth * camera) ** 2);
  const radius = Math.min(620, width * (.438 - .026 * compact), (height / 2 - 12) / (extent + .105));
  // Short landscape screens can have less room between the two projected tracks
  // than the normal 35px icon minimum. Keep the larger pointer targets in CSS.
  const size = Math.min(clamp(radius * .139, 35, 74), radius * (.147 + .34 * (slope - .505)));
  const farEdge = (radius * .635 * slope - size * .47) / (1 + .635 * depth * camera);
  const planet = Math.min(radius * Math.min(.33, slope * .485 - .016), farEdge - 1);
  const offset = slope * camera * depth * radius / (1 - (depth * camera) ** 2);
  return {
    width, height, radius, planet, slope, depth, compact,
    x: width / 2 + offset * sin, y: height / 2 - offset * cos,
    size,
  };
}

// The camera looks down the z axis. Perspective affects the size and the
// apparent speed of a logo, while the plane of each logo faces the viewer.
export function project(view, ring, angle) {
  const radius = ring ? .635 : 1;
  const u = Math.cos(angle) * radius;
  const v = Math.sin(angle) * radius;
  const z = v * view.depth;
  const scale = 1 / (1 - camera * z);
  const x = (u * cos - v * view.slope * sin) * scale;
  const y = (u * sin + v * view.slope * cos) * scale;
  return {
    x: view.x + x * view.radius, y: view.y + y * view.radius, z,
    scale: scale * (ring ? .94 : 1),
  };
}

function setup(canvas, width, height) {
  const density = Math.min(window.devicePixelRatio, 2);
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);
  const ctx = canvas.getContext("2d");
  ctx.scale(density, density);
  return ctx;
}

function glow(ctx, x, y, size, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, size);
  g.addColorStop(0, color);
  g.addColorStop(1, "transparent");
  ctx.fillStyle = g;
  ctx.fillRect(x - size, y - size, size * 2, size * 2);
}

export function sky(canvas) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const ctx = setup(canvas, w, h);
  let seed = 1429;
  function random() {
    seed = Math.imul(16807, seed) >>> 0;
    return seed / 4294967296;
  }
  ctx.fillStyle = "#030819";
  ctx.fillRect(0, 0, w, h);
  glow(ctx, w * .49, h * .4, w * .57, "#0d336ed0");
  ctx.globalCompositeOperation = "lighter";
  // A diagonal dust lane, generated only at resize, not on every frame.
  const slope = -.235;
  for (let i = 0; i < 340; i++) {
    const x = random() * w;
    const y = h * .43 + (x - w * .5) * slope + (random() + random() - 1) * h * .28;
    glow(ctx, x, y, (random() ** 2 * .14 + .012) * w, i % 5 ? "#09265316" : "#46277113");
  }
  for (let i = 0; i < w * h / 450; i++) {
    const x = random() * w;
    const y = random() * h;
    const size = .36 + (random() ** 6) * 1.5;
    ctx.globalAlpha = .2 + random() * .57;
    ctx.fillStyle = i % 7 ? "#b6d9ff" : "#ffdb90";
    ctx.beginPath();
    ctx.arc(x, y, size / 2, 0, turn);
    ctx.fill();
    if (size > 1.8) glow(ctx, x, y, 4, "#87caff66");
  }
  ctx.globalAlpha = 1;
}

export function drawPaths(canvas, view) {
  const { width, height, radius, x, y } = view;
  const ctx = setup(canvas, width, height);
  const count = 240;
  for (let ring = 0; ring < 2; ring++) {
    const gold = ring === 1;
    const arc = (start, end, color, weight, spread = 1) => {
      ctx.beginPath();
      for (let i = start; i <= end; i++) {
        const point = project(view, ring, turn * i / count);
        ctx.lineTo(x + (point.x - x) * spread, y + (point.y - y) * spread);
      }
      ctx.lineWidth = weight;
      ctx.strokeStyle = color;
      ctx.stroke();
    };
    const line = ctx.createLinearGradient(x, y - radius * view.slope, x, y + radius * view.slope);
    line.addColorStop(0, gold ? "#ddab675c" : "#6eabf76b");
    line.addColorStop(.5, gold ? "#f6c8809c" : "#85c8ffab");
    line.addColorStop(1, gold ? "#ffdc9bef" : "#adddffdb");
    arc(0, count, gold ? "#ffb7520a" : "#539fff10", 5);
    arc(0, count, line, 1.1);
    if (!view.compact) {
      ctx.setLineDash([1, 6]);
      arc(0, count, gold ? "#eaa65756" : "#60aaff75", .95, 1.037);
      ctx.setLineDash([]);
    }
    for (const i of (gold ? [28, 145, 192] : [13, 92, 169, 214])) {
      const p = project(view, ring, turn * i / count);
      glow(ctx, p.x, p.y, 11, gold ? "#ffae4799" : "#54adffa6");
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.7, 0, turn);
      ctx.fillStyle = gold ? "#ffdc92" : "#bce9ff";
      ctx.fill();
    }
  }
}
