import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { downloadAssets } from "../src/lib/asset-manager.js";

test("Asset Manager deduplicates and creates raw/optimized outputs", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "harness-assets-"));
  const localSvg = path.join(dir, "source.svg");
  await writeFile(localSvg, '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10"/></svg>');
  const manifest = path.join(dir, "manifest.json");
  await writeFile(manifest, JSON.stringify({ assets: [
    { imageHash: "same", kind: "vector", format: "svg", localPath: localSvg, nodeName: "Icon" },
    { imageHash: "same", kind: "vector", format: "svg", localPath: localSvg, nodeName: "Icon duplicate" }
  ] }));
  const result = await downloadAssets({ manifestPath: manifest, outDir: path.join(dir, "out") });
  assert.equal(result.requestedAssets, 2);
  assert.equal(result.uniqueAssets, 1);
  assert.equal(result.downloadedAssets, 1);
  assert.equal(result.errors.length, 0);
  await rm(dir, { recursive: true, force: true });
});
