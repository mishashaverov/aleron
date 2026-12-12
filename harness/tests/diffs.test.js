import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { PNG } from "pngjs";
import { pixelDiff } from "../src/lib/pixel-diff.js";
import { geometryDiff } from "../src/lib/geometry-diff.js";

async function png(file, color) {
  const image = new PNG({ width: 4, height: 4 });
  for (let i = 0; i < image.data.length; i += 4) image.data.set(color, i);
  await (await import("node:fs/promises")).writeFile(file, PNG.sync.write(image));
}

test("Pixel Diff reports identical and changed pixels", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "harness-pixel-"));
  const a = path.join(dir, "a.png"); const b = path.join(dir, "b.png"); const diff = path.join(dir, "diff.png");
  await png(a, [255, 0, 0, 255]); await png(b, [255, 0, 0, 255]);
  assert.equal((await pixelDiff({ referencePath: a, actualPath: b, diffPath: diff })).pass, true);
  await png(b, [0, 0, 255, 255]);
  const result = await pixelDiff({ referencePath: a, actualPath: b, diffPath: diff });
  assert.equal(result.pass, false);
  assert.ok((await readFile(diff)).length > 0);
  await rm(dir, { recursive: true, force: true });
});

test("Geometry Diff matches design ids and tolerances", () => {
  const result = geometryDiff({
    design: { nodes: [{ id: "hero", name: "Hero", bounds: { x: 0, y: 0, width: 100, height: 50 } }] },
    dom: { nodes: [{ designId: "hero", bounds: { x: 1, y: 1, width: 100, height: 50 } }] },
    tolerance: 2
  });
  assert.equal(result.pass, true);
  assert.equal(result.summary.matched, 1);
});
