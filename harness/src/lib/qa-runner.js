import path from 'node:path';
import { writeFile } from 'node:fs/promises';
import { exists, ensureDir, readJson, resolveFrom, writeJson } from './utils.js';
import { pixelDiff } from './pixel-diff.js';
import { geometryDiff } from './geometry-diff.js';

// Compares supplied evidence. Screenshot capture and browser checks are external.
export async function runVisualQa(config) {
  const baseDir = config.baseDir || process.cwd();
  const outputDir = resolveFrom(baseDir, config.outputDir || 'artifacts/qa');
  const referenceDir = resolveFrom(baseDir, config.referenceDir || 'reference');
  const actualDir = resolveFrom(baseDir, config.actualDir || 'actual');
  const viewports = config.viewports || [];
  if (!viewports.length) throw new Error('At least one viewport is required');
  await ensureDir(outputDir);
  const designSpec = config.designSpec ? await readJson(resolveFrom(baseDir, config.designSpec)) : null;
  const report = { tool: 'visual-qa-runner', scope: 'provided-evidence-only', pass: true,
    browserChecks: 'not-run', viewports: [] };
  for (const viewport of viewports) {
    const name = viewport.name || `${viewport.width}x${viewport.height}`;
    if (!/^[\w-]+$/.test(name)) throw new Error(`Invalid viewport name: ${name}`);
    const referencePath = path.join(referenceDir, `${name}.png`);
    const actualPath = path.join(actualDir, `${name}.png`);
    const item = { name, viewport, referencePath, actualPath };
    const missing = [];
    if (!await exists(referencePath)) missing.push(referencePath);
    if (!await exists(actualPath)) missing.push(actualPath);
    if (missing.length) {
      item.pixel = { pass: false, reason: 'missing-screenshots', missing };
    } else {
      item.pixel = await pixelDiff({ referencePath, actualPath, diffPath: path.join(outputDir, `${name}.diff.png`),
        threshold: config.pixel?.threshold ?? 0.1, maxMismatchRatio: config.pixel?.maxMismatchRatio ?? 0,
        includeAA: config.pixel?.includeAA ?? false });
    }
    if (designSpec) {
      const domPath = path.join(actualDir, `${name}.dom.json`);
      item.geometry = await exists(domPath)
        ? geometryDiff({ design: designSpec, dom: await readJson(domPath), tolerance: config.geometry?.tolerance ?? 2,
            includeExtraDomNodes: config.geometry?.includeExtraDomNodes ?? false })
        : { pass: false, reason: 'missing-dom-snapshot', path: domPath };
    }
    item.pass = item.pixel.pass === true && (!designSpec || item.geometry?.pass === true);
    report.viewports.push(item);
    report.pass = report.pass && item.pass;
  }
  report.reportPath = path.join(outputDir, 'qa-report.json');
  await writeJson(report.reportPath, report);
  const lines = ['# Visual QA Report', '', `- Pixel/geometry comparisons: ${report.pass ? 'pass' : 'fail'}`,
    '- Browser interaction, runtime errors and responsive behavior: not checked', '',
    ...report.viewports.flatMap(v => [`## ${v.name}`, `- Pixel diff: ${v.pixel.pass ? 'pass' : 'fail'}`,
      `- Geometry diff: ${v.geometry ? (v.geometry.pass ? 'pass' : 'fail') : 'not run'}`, ''])];
  await writeFile(path.join(outputDir, 'qa-report.md'), lines.join('\n'), 'utf8');
  return report;
}
