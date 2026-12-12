import { createHash } from "node:crypto";
import { access, mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";

export async function ensureDir(dir) {
  await mkdir(dir, { recursive: true });
  return dir;
}

export async function exists(file) {
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
}

export async function readJson(file) {
  return JSON.parse(await readFile(file, "utf8"));
}

export async function writeJson(file, value) {
  await ensureDir(path.dirname(file));
  await writeFile(file, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

export function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}

export function safeName(value, fallback = "asset") {
  const name = String(value || fallback)
    .normalize("NFKC")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
  return name || fallback;
}

export function resolveFrom(baseDir, value) {
  if (!value) return undefined;
  return path.isAbsolute(value) ? value : path.resolve(baseDir, value);
}

export function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith("--")) {
      args._.push(token);
      continue;
    }
    const trimmed = token.slice(2);
    const equals = trimmed.indexOf("=");
    if (equals !== -1) {
      args[trimmed.slice(0, equals)] = trimmed.slice(equals + 1);
      continue;
    }
    const next = argv[i + 1];
    if (next && !next.startsWith("--")) {
      args[trimmed] = next;
      i += 1;
    } else {
      args[trimmed] = true;
    }
  }
  return args;
}

export async function fetchBuffer(url, { headers = {}, timeoutMs = 30_000, retries = 2 } = {}) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, { headers, signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
      return Buffer.from(await response.arrayBuffer());
    } catch (error) {
      lastError = error;
      if (attempt < retries) await new Promise((resolve) => setTimeout(resolve, 200 * (attempt + 1)));
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError;
}

export async function fetchJson(url, { headers = {}, timeoutMs = 30_000, retries = 2 } = {}) {
  const buffer = await fetchBuffer(url, { headers, timeoutMs, retries });
  return JSON.parse(buffer.toString("utf8"));
}

export async function fileSize(file) {
  return (await stat(file)).size;
}
