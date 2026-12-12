import { copyFile, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { PNG } from "pngjs";
import { optimize as optimizeSvg } from "svgo";
import { ensureDir, fetchBuffer, readJson, safeName, sha256, writeJson } from "./utils.js";

function extension(asset) {
  const format = String(asset.format || "").toLowerCase();
  if (format === "jpeg") return "jpg";
  if (["png", "jpg", "webp", "gif", "svg"].includes(format)) return format;
  const match = String(asset.url || "").match(/\.([a-z0-9]+)(?:\?|$)/i);
  return match?.[1]?.toLowerCase() || (asset.kind === "vector" ? "svg" : "bin");
}

function flattenManifest(input) {
  const output = [];
  const add = (asset, context = {}) => {
    if (!asset?.url && !asset?.localPath) return;
    const kind = asset.kind || (asset.format === "svg" ? "vector" : "raster");
    output.push({
      ...asset,
      ...context,
      kind,
      id: asset.id || asset.imageHash || asset.url || asset.localPath
    });
  };
  const sections = Array.isArray(input) ? input : input.sections;
  if (Array.isArray(sections)) {
    for (const section of sections) {
      for (const asset of section.rawImages || []) add(asset, { section: section.section || section.name });
      for (const asset of section.svgAssets || []) add({ ...asset, kind: "vector" }, { section: section.section || section.name });
      for (const asset of section.assets || []) add(asset, { section: section.section || section.name });
    }
  }
  for (const asset of input.assets || []) add(asset);
  return output;
}

async function sourceBuffer(asset) {
  if (asset.localPath) return readFile(asset.localPath);
  return fetchBuffer(asset.url, { timeoutMs: 30_000, retries: 2 });
}

async function optimizeAsset(asset, rawPath, optimizedPath) {
  if (asset.kind === "vector" || extension(asset) === "svg") {
    const source = await readFile(rawPath, "utf8");
    const result = optimizeSvg(source, { multipass: true });
    await writeFile(optimizedPath, result.data, "utf8");
    return;
  }
  if (extension(asset) === "png") {
    const png = PNG.sync.read(await readFile(rawPath));
    await writeFile(optimizedPath, PNG.sync.write(png, { deflateLevel: 9, deflateStrategy: 3 }));
  } else {
    await copyFile(rawPath, optimizedPath);
  }
}

export async function downloadAssets({ manifestPath, outDir, optimize = true }) {
  const input = await readJson(manifestPath);
  const assets = flattenManifest(input);
  const canonical = new Map();
  for (const asset of assets) {
    const key = asset.imageHash || asset.id || sha256(asset.url || asset.localPath);
    if (!canonical.has(key)) canonical.set(key, { ...asset, canonicalKey: key });
  }

  const rawDir = path.join(outDir, "raw");
  const optimizedDir = path.join(outDir, "optimized");
  await ensureDir(rawDir);
  await ensureDir(optimizedDir);
  const records = [];
  const errors = [];
  const queue = [...canonical.values()];
  const worker = async () => {
    while (queue.length) {
      const asset = queue.shift();
      const base = safeName(asset.nodeName || asset.name || `${asset.kind}-${asset.canonicalKey.slice(0, 12)}`);
      const ext = extension(asset);
      const rawPath = path.join(rawDir, `${base}-${asset.canonicalKey.slice(0, 12)}.${ext}`);
      const optimizedExt = asset.kind === "vector" ? "svg" : "png";
      const optimizedPath = path.join(optimizedDir, `${base}-${asset.canonicalKey.slice(0, 12)}.${optimizedExt}`);
      try {
        await writeFile(rawPath, await sourceBuffer(asset));
        if (optimize) await optimizeAsset(asset, rawPath, optimizedPath);
        else await copyFile(rawPath, optimizedPath);
        records.push({
          ...asset,
          canonicalKey: asset.canonicalKey,
          rawPath: path.relative(outDir, rawPath),
          optimizedPath: path.relative(outDir, optimizedPath),
          status: "downloaded"
        });
      } catch (error) {
        errors.push({ asset, error: error.message });
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(6, queue.length || 1) }, worker));
  const result = {
    schemaVersion: "1.0",
    sourceManifest: manifestPath,
    requestedAssets: assets.length,
    uniqueAssets: canonical.size,
    downloadedAssets: records.length,
    errors,
    assets: records.sort((a, b) => a.canonicalKey.localeCompare(b.canonicalKey))
  };
  await writeJson(path.join(outDir, "assets.manifest.json"), result);
  return result;
}
