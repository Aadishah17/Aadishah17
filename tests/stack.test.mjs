// Run with node --test tests/stack.test.mjs (Node 22.7+).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { layout, project, satellites, turn } from "../docs/stack/orbit.js";
import { tools } from "../docs/stack/tools.js";

const read = name => readFileSync(new URL("../" + name, import.meta.url));

test("Each badge opens exactly one satellite and project example", () => {
  const section = read("README.md").toString().split("## Tech stack")[1].split("## Contribution Asteroids")[0];
  const links = [...section.matchAll(/\[!\[([^\]]+)\]\(([^)]+)\)\]\(([^)]+)\)/g)];
  const ids = tools.map(tool => tool.id);
  assert.equal(new Set(ids).size, 18);
  assert.deepEqual(satellites.map(s => s.id).sort(), [...ids].sort());
  assert.equal(links.length, tools.length);
  for (const [index, tool] of tools.entries()) {
    const [, label, badge, url] = links[index];
    assert.equal(label, tool.name);
    assert.equal(new URL(badge).searchParams.get("style"), "flat-square");
    assert.equal(url, "https://aadishah17.github.io/Aadishah17/stack/#" + tool.id);
    assert.match(tool.path, /^[\w.-]+\/(blob|commits)\/(main|master)\//);
    assert.ok(tool.project && tool.description);
    assert.match(read("docs/stack/icons/" + (tool.icon || tool.id) + ".svg").toString(), /<svg\b/);
  }
});

test("The README loop is animated and both fallback images are still", () => {
  for (const name of ["orbit", "still", "planet"]) {
    const data = read("docs/stack/" + name + ".webp");
    assert.equal(data.toString("ascii", 8, 12), "WEBP");
    assert.equal(data.includes(Buffer.from("ANMF")), name === "orbit");
  }
});

test("Projected logos stay separated and on-screen over a complete revolution", () => {
  for (const [w, h] of [[320, 218], [320, 280], [390, 490], [640, 300], [810, 444], [1024, 510], [1440, 602]]) {
    for (const tilt of [-.3, 0, .4]) {
      const view = layout(w, h, tilt);
      for (let step = 0; step < 360; step++) {
        const points = satellites.map(({ ring, angle }) => {
          const p = project(view, ring, angle + step * turn / 360 * (1 + ring));
          return { ...p, r: p.scale * view.size / 2 };
        });
        for (const [i, p] of points.entries()) {
          assert.ok(Math.min(p.x, w - p.x, p.y, h - p.y) >= p.r, "clipped at " + w + "×" + h);
          assert.ok(Math.hypot(p.x - view.x, p.y - view.y) >= p.r + view.planet, "planet overlap");
          for (let j = 0; j < i; j++) {
            const q = points[j];
            assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > p.r + q.r, "logo overlap at " + w + "×" + h);
          }
        }
      }
    }
  }
});
