import { readFile } from "node:fs/promises";
import { XMLParser } from "fast-xml-parser";
import { writeJson } from "./utils.js";

function number(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function attrs(raw) {
  if (!raw || typeof raw !== "object") return {};
  if (raw["@_"]) return raw["@_"];
  return Object.entries(raw).filter(([key]) => key.startsWith("@_")).reduce((result, [key, value]) => {
    result[key.slice(2)] = value;
    return result;
  }, {});
}

function getBounds(raw) {
  const source = raw.bounds || raw.absoluteBoundingBox || raw.absoluteRenderBounds || raw;
  const a = attrs(source);
  const x = number(source.x ?? a.x);
  const y = number(source.y ?? a.y);
  const width = number(source.width ?? a.width);
  const height = number(source.height ?? a.height);
  if ([x, y, width, height].some((value) => value === undefined)) return undefined;
  return { x, y, width, height };
}

function imageAssets(raw, nodeId, nodeName) {
  const values = [];
  const fills = Array.isArray(raw.fills) ? raw.fills : [];
  for (const fill of fills) {
    if (fill?.type === "IMAGE" && (fill.imageHash || fill.url)) {
      values.push({
        id: fill.imageHash || fill.url,
        kind: "raster",
        imageHash: fill.imageHash,
        url: fill.url,
        nodeId,
        nodeName
      });
    }
  }
  if (raw.imageHash || raw.url) {
    values.push({
      id: raw.imageHash || raw.url,
      kind: raw.format === "svg" ? "vector" : "raster",
      imageHash: raw.imageHash,
      url: raw.url,
      format: raw.format,
      nodeId,
      nodeName
    });
  }
  return values;
}

function collectTree(value, parentId, typeHint, nodes, assets) {
  if (Array.isArray(value)) {
    for (const item of value) collectTree(item, parentId, typeHint, nodes, assets);
    return;
  }
  if (!value || typeof value !== "object") return;

  const a = attrs(value);
  const id = value.id ?? a.id;
  const name = value.name ?? a.name;
  const type = value.type ?? a.type ?? typeHint;
  const nodeLike = Boolean(id && (name || type || getBounds(value)));
  const currentParent = nodeLike ? String(id) : parentId;
  if (nodeLike) {
    const node = {
      id: String(id),
      parentId: parentId || undefined,
      name: String(name || id),
      type: String(type || "UNKNOWN").toUpperCase(),
      visible: value.visible ?? a.visible !== "false",
      bounds: getBounds(value)
    };
    if (value.domSelector) node.domSelector = value.domSelector;
    nodes.push(node);
    assets.push(...imageAssets(value, node.id, node.name));
  }

  for (const [key, child] of Object.entries(value)) {
    if (key === "@_" || key === "fills" || key === "absoluteBoundingBox" || key === "absoluteRenderBounds" || key === "bounds") continue;
    collectTree(child, currentParent, key, nodes, assets);
  }
}

function normalizeJson(raw) {
  const nodes = [];
  const assets = [];
  if (Array.isArray(raw.nodes)) {
    for (const item of raw.nodes) {
      const id = String(item.id ?? item.nodeId ?? item.dataNodeId);
      if (!id || id === "undefined") continue;
      const node = {
        id,
        parentId: item.parentId,
        name: item.name || id,
        type: String(item.type || "UNKNOWN").toUpperCase(),
        visible: item.visible !== false,
        bounds: getBounds(item),
        domSelector: item.domSelector
      };
      nodes.push(node);
      assets.push(...imageAssets(item, node.id, node.name));
    }
  } else {
    collectTree(raw, undefined, "ROOT", nodes, assets);
  }
  if (Array.isArray(raw.assets)) assets.push(...raw.assets);
  const dedupedAssets = [...new Map(assets.filter((asset) => asset.id).map((asset) => [asset.id, asset])).values()];
  return {
    schemaVersion: "1.0",
    source: raw.source || { type: "unknown" },
    viewports: raw.viewports || raw.frames || [],
    nodes,
    assets: dedupedAssets
  };
}

export async function parseDesignFile(inputPath, outputPath) {
  const source = await readFile(inputPath, "utf8");
  let raw;
  if (source.trim().startsWith("<")) {
    const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_", parseTagValue: false });
    raw = parser.parse(source);
  } else {
    raw = JSON.parse(source);
  }
  const spec = normalizeJson(raw);
  if (outputPath) await writeJson(outputPath, spec);
  return spec;
}
