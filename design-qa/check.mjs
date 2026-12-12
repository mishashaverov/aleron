import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runVisualQa } from '../harness/src/lib/qa-runner.js';
const baseDir = path.dirname(fileURLToPath(import.meta.url));
const config = JSON.parse(await readFile(path.join(baseDir, 'aleron.config.json'), 'utf8'));
try {
  const result = await runVisualQa({ ...config.qa, baseDir });
  console.log(JSON.stringify(result, null, 2));
  if (!result.pass) process.exitCode = 1;
} catch (error) {
  console.error(`Проверка не выполнена: ${error.message}`);
  process.exitCode = 1;
}
