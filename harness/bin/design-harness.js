#!/usr/bin/env node
import path from "node:path";
import { parseArgs, readJson, resolveFrom, writeJson } from "../src/lib/utils.js";
import { parseDesignFile } from "../src/lib/design-parser.js";
import { downloadAssets } from "../src/lib/asset-manager.js";
import { pixelDiff } from "../src/lib/pixel-diff.js";
import { runGeometryDiff } from "../src/lib/geometry-diff.js";
import { runVisualQa } from "../src/lib/qa-runner.js";
import { runCorrectionLoop } from "../src/lib/correction-loop.js";
import { runOrchestrator } from "../src/lib/orchestrator.js";
import { extractFigmaManifestToFile } from "../src/lib/figma-client.js";

function value(args, name, fallback) {
  return args[name] === true || args[name] === undefined ? fallback : args[name];
}

function print(valueToPrint, args) {
  process.stdout.write(args.json ? `${JSON.stringify(valueToPrint, null, 2)}\n` : `${JSON.stringify(valueToPrint, null, 2)}\n`);
}

function help() {
  console.log(`Design-to-Code Harness v1.0

Commands:
  doctor
  parse-design --input <file> --output <spec.json>
  assets --manifest <manifest.json> --out <dir> [--no-optimize]
  figma-assets --file-key <key> --node-id <id,id> --out <dir> [FIGMA_TOKEN]
  pixel-diff --reference <png> --actual <png> --diff <png> --report <json>
  geometry-diff --design <spec.json> --dom <dom.json> --output <json> [--tolerance 2]
  qa --config <qa.json>
  correct --config <qa.json> --command '<fix command>' [--max-iterations 2]
  orchestrate --config <harness.json> [--dry-run]
`);
}

export async function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const command = args._[0];
  if (!command || command === "help" || args.help) return help();
  if (command === "doctor") {
    const result = { tool: "design-to-code-harness", version: "1.0.0", node: process.version, screenshotInput: "external PNG files", browserChecks: "external", rasterOptimizer: "pngjs", vectorOptimizer: "svgo", commands: ["parse-design", "assets", "figma-assets", "pixel-diff", "geometry-diff", "qa", "correct", "orchestrate"] };
    return print(result, args);
  }
  if (command === "parse-design") {
    const input = value(args, "input");
    if (!input) throw new Error("--input is required");
    return print(await parseDesignFile(input, value(args, "output")), args);
  }
  if (command === "assets") {
    const manifest = value(args, "manifest");
    const out = value(args, "out", path.resolve("assets/design"));
    if (!manifest) throw new Error("--manifest is required");
    return print(await downloadAssets({ manifestPath: manifest, outDir: out, optimize: !args["no-optimize"] }), args);
  }
  if (command === "figma-assets") {
    const fileKey = value(args, "file-key");
    const nodeIds = String(value(args, "node-id", "")).split(",").map((id) => id.trim()).filter(Boolean);
    const out = value(args, "out", path.resolve("assets/design"));
    const token = process.env[value(args, "token-env", "FIGMA_TOKEN")];
    if (!fileKey || !nodeIds.length) throw new Error("--file-key and --node-id are required");
    const manifestPath = path.join(out, "figma-assets.source.json");
    const manifest = await extractFigmaManifestToFile({ fileKey, nodeIds, token, maxVectors: Number(value(args, "max-vectors", 200)) }, manifestPath);
    return print({ manifest, download: await downloadAssets({ manifestPath, outDir: out, optimize: !args["no-optimize"] }) }, args);
  }
  if (command === "pixel-diff") {
    const referencePath = value(args, "reference");
    const actualPath = value(args, "actual");
    if (!referencePath || !actualPath) throw new Error("--reference and --actual are required");
    return print(await pixelDiff({ referencePath, actualPath, diffPath: value(args, "diff"), reportPath: value(args, "report"), threshold: Number(value(args, "threshold", 0.1)), maxMismatchRatio: Number(value(args, "max-mismatch-ratio", 0)), includeAA: Boolean(args["include-aa"]) }), args);
  }
  if (command === "geometry-diff") {
    const designPath = value(args, "design");
    const domPath = value(args, "dom");
    if (!designPath || !domPath) throw new Error("--design and --dom are required");
    return print(await runGeometryDiff({ designPath, domPath, outputPath: value(args, "output"), tolerance: Number(value(args, "tolerance", 2)), includeExtraDomNodes: Boolean(args["include-extra"]) }), args);
  }
  if (command === "qa") {
    const configPath = value(args, "config");
    if (!configPath) throw new Error("--config is required");
    const config = await readJson(configPath);
    return print(await runVisualQa({ ...config, baseDir: path.dirname(configPath) }), args);
  }
  if (command === "correct") {
    const configPath = value(args, "config");
    if (!configPath) throw new Error("--config is required");
    const config = await readJson(configPath);
    return print(await runCorrectionLoop({ qa: { ...config, baseDir: path.dirname(configPath) }, correctionCommand: value(args, "command", config.correctionCommand), maxIterations: Number(value(args, "max-iterations", 2)) }), args);
  }
  if (command === "orchestrate") {
    const configPath = value(args, "config");
    if (!configPath) throw new Error("--config is required");
    return print(await runOrchestrator(configPath, { dryRun: Boolean(args["dry-run"]) }), args);
  }
  throw new Error(`Unknown command: ${command}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => {
    console.error(`design-harness: ${error.message}`);
    process.exitCode = 1;
  });
}
