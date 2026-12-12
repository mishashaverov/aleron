import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { PNG } from 'pngjs';
import { runVisualQa } from '../src/lib/qa-runner.js';

async function png(file, color) {
  const image = new PNG({ width: 4, height: 4 });
  for (let i = 0; i < image.data.length; i += 4) image.data.set(color, i);
  await writeFile(file, PNG.sync.write(image));
}

test('Visual QA compares supplied PNGs and reports incomplete browser checks', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'harness-qa-'));
  try {
    await mkdir(path.join(dir, 'reference')); await mkdir(path.join(dir, 'actual'));
    const reference = path.join(dir, 'reference', 'desktop.png');
    const actual = path.join(dir, 'actual', 'desktop.png');
    const config = { baseDir: dir, viewports: [{ name: 'desktop', width: 4, height: 4 }], pixel: { maxMismatchRatio: 0 } };
    let report = await runVisualQa(config);
    assert.equal(report.pass, false); assert.equal(report.viewports[0].pixel.reason, 'missing-screenshots');
    await png(reference, [255, 255, 255, 255]); await png(actual, [255, 255, 255, 255]);
    report = await runVisualQa(config);
    assert.equal(report.pass, true); assert.equal(report.browserChecks, 'not-run');
    await png(actual, [0, 0, 0, 255]);
    report = await runVisualQa(config); assert.equal(report.pass, false);
    await assert.rejects(() => runVisualQa({ baseDir: dir, viewports: [] }), /viewport/i);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
