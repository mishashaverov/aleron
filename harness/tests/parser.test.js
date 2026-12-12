import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { parseDesignFile } from "../src/lib/design-parser.js";

test("Design Parser normalizes Figma metadata XML", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "harness-parser-"));
  const input = path.join(dir, "metadata.xml");
  await writeFile(input, '<section id="s" name="Section" x="0" y="0" width="320" height="180"><frame id="hero" name="Hero" x="0" y="0" width="320" height="100" /></section>');
  const spec = await parseDesignFile(input);
  assert.equal(spec.nodes.length, 2);
  assert.deepEqual(spec.nodes[1].bounds, { x: 0, y: 0, width: 320, height: 100 });
  await rm(dir, { recursive: true, force: true });
});
