import { readFile, writeFile } from "node:fs/promises";
import { PNG } from "pngjs";
import pixelmatch from "pixelmatch";
import { ensureDir, writeJson } from "./utils.js";
import path from "node:path";

export async function pixelDiff({ referencePath, actualPath, diffPath, reportPath, threshold = 0.1, maxMismatchRatio = 0, includeAA = false }) {
  const reference = PNG.sync.read(await readFile(referencePath));
  const actual = PNG.sync.read(await readFile(actualPath));
  const report = {
    tool: "pixel-diff",
    referencePath,
    actualPath,
    dimensions: { reference: [reference.width, reference.height], actual: [actual.width, actual.height] },
    threshold,
    maxMismatchRatio,
    includeAA
  };
  if (reference.width !== actual.width || reference.height !== actual.height) {
    report.pass = false;
    report.mismatchPixels = null;
    report.mismatchRatio = 1;
    report.reason = "image-dimensions-differ";
  } else {
    const diff = new PNG({ width: reference.width, height: reference.height });
    const mismatchPixels = pixelmatch(reference.data, actual.data, diff.data, reference.width, reference.height, { threshold, includeAA });
    report.mismatchPixels = mismatchPixels;
    report.totalPixels = reference.width * reference.height;
    report.mismatchRatio = mismatchPixels / report.totalPixels;
    report.pass = report.mismatchRatio <= maxMismatchRatio;
    if (diffPath) {
      await ensureDir(path.dirname(diffPath));
      await writeFile(diffPath, PNG.sync.write(diff));
    }
  }
  if (reportPath) await writeJson(reportPath, report);
  return report;
}
