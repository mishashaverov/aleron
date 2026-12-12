import { writeJson } from "./utils.js";

function box(node) {
  return node?.bounds || node?.box || node?.boundingBox;
}

function key(node) {
  return node?.designId || node?.dataNodeId || node?.id;
}

function toleranceValue(tolerance, field) {
  if (typeof tolerance === "number") return tolerance;
  return Number(tolerance?.[field] ?? 2);
}

export function geometryDiff({ design, dom, tolerance = 2, includeExtraDomNodes = false }) {
  const designNodes = (design.nodes || []).filter((node) => node.visible !== false && box(node));
  const domNodes = (dom.nodes || []).filter((node) => node.visible !== false && box(node));
  const domMap = new Map(domNodes.map((node) => [key(node), node]));
  const missing = [];
  const mismatches = [];
  const matched = [];
  for (const designNode of designNodes) {
    const domNode = domMap.get(key(designNode));
    if (!domNode) {
      missing.push({ designId: key(designNode), name: designNode.name });
      continue;
    }
    const expected = box(designNode);
    const actual = box(domNode);
    const deltas = Object.fromEntries(["x", "y", "width", "height"].map((field) => [field, Number(actual[field]) - Number(expected[field])]));
    const failedFields = Object.keys(deltas).filter((field) => Math.abs(deltas[field]) > toleranceValue(tolerance, field));
    const record = { designId: key(designNode), name: designNode.name, expected, actual, deltas, failedFields };
    matched.push(record);
    if (failedFields.length) mismatches.push(record);
  }
  const matchedKeys = new Set(designNodes.map(key));
  const extra = includeExtraDomNodes ? domNodes.filter((node) => !matchedKeys.has(key(node))).map((node) => ({ domId: key(node), name: node.name })) : [];
  return {
    tool: "geometry-diff",
    tolerance,
    summary: { designNodes: designNodes.length, domNodes: domNodes.length, matched: matched.length, missing: missing.length, mismatches: mismatches.length, extra: extra.length },
    pass: missing.length === 0 && mismatches.length === 0 && (!includeExtraDomNodes || extra.length === 0),
    missing,
    mismatches,
    extra,
    matched
  };
}

export async function runGeometryDiff({ designPath, domPath, outputPath, tolerance = 2, includeExtraDomNodes = false }) {
  const { readJson } = await import("./utils.js");
  const result = geometryDiff({ design: await readJson(designPath), dom: await readJson(domPath), tolerance, includeExtraDomNodes });
  if (outputPath) await writeJson(outputPath, result);
  return result;
}
