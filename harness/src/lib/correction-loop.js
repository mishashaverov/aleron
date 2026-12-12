import { spawn } from "node:child_process";
import { runVisualQa } from "./qa-runner.js";
import { writeJson } from "./utils.js";

function runCommand(command, env) {
  return new Promise((resolve) => {
    const child = spawn(command, { shell: true, stdio: "inherit", env: { ...process.env, ...env } });
    child.on("close", (code) => resolve(code ?? 1));
  });
}

export async function runCorrectionLoop(config) {
  const maxIterations = Number(config.maxIterations ?? 2);
  const history = [];
  for (let iteration = 0; iteration <= maxIterations; iteration += 1) {
    const report = await runVisualQa({ ...config.qa, outputDir: `${config.qa.outputDir}/iteration-${iteration}` });
    history.push(report);
    if (report.pass) return { tool: "correction-loop", pass: true, iterations: iteration + 1, history };
    if (!config.correctionCommand || iteration === maxIterations) break;
    const code = await runCommand(config.correctionCommand, {
      DESIGN_QA_REPORT: report.reportPath,
      DESIGN_QA_ITERATION: String(iteration),
      DESIGN_QA_FIX_MODE: "1"
    });
    if (code !== 0) return { tool: "correction-loop", pass: false, blocked: true, reason: `correction command exited with ${code}`, iterations: iteration + 1, history };
  }
  const result = { tool: "correction-loop", pass: false, blocked: !config.correctionCommand, iterations: history.length, history, reason: config.correctionCommand ? "maximum iterations reached" : "correctionCommand is not configured" };
  if (config.outputPath) await writeJson(config.outputPath, result);
  return result;
}
