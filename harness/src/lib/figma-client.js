import { fetchJson, writeJson } from "./utils.js";

const FIGMA_API = "https://api.figma.com/v1";

async function figmaJson(url, token) {
  return fetchJson(url, { headers: { "X-Figma-Token": token, Accept: "application/json" } });
}

function walk(node, result) {
  if (!node || typeof node !== "object") return;
  result.push(node);
  for (const child of node.children || []) walk(child, result);
}

export async function extractFigmaManifest({ fileKey, nodeIds, token, maxVectors = 200 }) {
  if (!fileKey) throw new Error("fileKey is required");
  if (!token) throw new Error("FIGMA_TOKEN is required for REST extraction");
  if (!nodeIds?.length) throw new Error("At least one node id is required");
  const ids = nodeIds.join(",");
  const file = await figmaJson(`${FIGMA_API}/files/${encodeURIComponent(fileKey)}?ids=${encodeURIComponent(ids)}&geometry=paths`, token);
  const imageMeta = await figmaJson(`${FIGMA_API}/files/${encodeURIComponent(fileKey)}/images`, token);
  const roots = nodeIds.map((id) => file.nodes?.[id]?.document).filter(Boolean);
  const nodes = [];
  roots.forEach((root) => walk(root, nodes));
  const assets = [];
  const imageRefs = new Set();
  for (const node of nodes) {
    for (const fill of node.fills || []) {
      if (fill.type !== "IMAGE" || !fill.imageRef || imageRefs.has(fill.imageRef)) continue;
      const url = imageMeta.meta?.images?.[fill.imageRef];
      if (!url) continue;
      imageRefs.add(fill.imageRef);
      assets.push({ id: fill.imageRef, imageHash: fill.imageRef, kind: "raster", format: "original", url, nodeId: node.id, nodeName: node.name });
    }
  }
  const vectorNodes = nodes.filter((node) => ["VECTOR", "BOOLEAN_OPERATION"].includes(node.type)).slice(0, maxVectors);
  if (vectorNodes.length) {
    const exported = await figmaJson(`${FIGMA_API}/images/${encodeURIComponent(fileKey)}?ids=${encodeURIComponent(vectorNodes.map((node) => node.id).join(","))}&format=svg&use_absolute_bounds=true`, token);
    for (const node of vectorNodes) {
      const url = exported.images?.[node.id];
      if (url) assets.push({ id: `svg:${node.id}`, kind: "vector", format: "svg", url, nodeId: node.id, nodeName: node.name });
    }
  }
  return { schemaVersion: "1.0", source: { type: "figma-rest", fileKey, nodeIds }, assets };
}

export async function extractFigmaManifestToFile(options, outputPath) {
  const manifest = await extractFigmaManifest(options);
  await writeJson(outputPath, manifest);
  return manifest;
}
