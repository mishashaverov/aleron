import path from "node:path";
import { readJson, resolveFrom, writeJson } from "./utils.js";
import { parseDesignFile } from "./design-parser.js";
import { downloadAssets } from "./asset-manager.js";
import { runVisualQa } from "./qa-runner.js";
import { runCorrectionLoop } from "./correction-loop.js";
import { extractFigmaManifestToFile } from "./figma-client.js";

const externalSkills = ["designer-to-code-translator", "figma-design-to-code", "image-to-code", "design-qa"];

export async function runOrchestrator(configPath, { dryRun = false } = {}) {
  const baseDir = path.dirname(configPath);
  const config = await readJson(configPath);
  const outputDir = resolveFrom(baseDir, config.qa?.outputDir || "artifacts/harness");
  const plan = {
    tool: "design-orchestrator",
    version: "1.0",
    externalSkills,
    stages: ["context", "design-parser", "asset-manager", "implementation-gate", "visual-qa", "correction-loop", "report"],
    configPath,
    dryRun
  };
  if (dryRun) return plan;

  const results = { plan };
  if (config.design?.spec) {
    const designSpecPath = resolveFrom(baseDir, config.design.spec);
    results.design = await parseDesignFile(designSpecPath, path.join(outputDir, "design.spec.json"));
    config.qa = { ...config.qa, designSpec: path.join(outputDir, "design.spec.json") };
  }
  if (config.design?.assetManifest) {
    results.assets = await downloadAssets({ manifestPath: resolveFrom(baseDir, config.design.assetManifest), outDir: resolveFrom(baseDir, config.design.assetsOut || "assets/design"), optimize: config.design.optimizeAssets !== false });
  }
  if (config.design?.figma?.fileKey && config.design?.figma?.nodeIds?.length) {
    const sourceManifest = path.join(outputDir, "figma-assets.source.json");
    await extractFigmaManifestToFile({ ...config.design.figma, token: process.env[config.design.figma.tokenEnv || "FIGMA_TOKEN"] }, sourceManifest);
    results.assets = await downloadAssets({ manifestPath: sourceManifest, outDir: resolveFrom(baseDir, config.design.assetsOut || "assets/design"), optimize: config.design.optimizeAssets !== false });
  }
  const briefExists = config.implementation?.brief
    ? await import("node:fs/promises").then(({ access }) => access(resolveFrom(baseDir, config.implementation.brief)).then(() => true).catch(() => false))
    : null;
  results.implementationGate = {
    requiredSkills: externalSkills,
    brief: config.implementation?.brief || null,
    criteria: config.implementation?.criteria || null,
    status: briefExists === null ? "not-required" : briefExists ? "present" : "missing"
  };
  if (config.qa?.viewports?.length) {
    results.qa = config.correction?.correctionCommand ? await runCorrectionLoop({ qa: { ...config.qa, baseDir }, correctionCommand: config.correction.correctionCommand, maxIterations: config.correction.maxIterations, outputPath: path.join(outputDir, "correction-loop.json") }) : await runVisualQa({ ...config.qa, baseDir });
  } else {
    results.qa = { status: "not-run", reason: "qa.viewports is not configured" };
  }
  results.pass = results.qa.status === "not-run" ? true : results.qa.pass === true;
  await writeJson(path.join(outputDir, "orchestrator-report.json"), results);
  return results;
}
