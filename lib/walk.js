import { readdir } from "node:fs/promises";
import { join, relative } from "node:path";
import { isForbiddenPath, isSecretFile } from "./secret.js";

export const MAX_FILES = 8000;
export const MAX_SOURCE_BYTES = 800 * 1024;
export const MAX_DEPTH = 32;

export const SKIP = {
  node_modules: 1, ".git": 1, dist: 1, "dist-ssr": 1, ".next": 1, ".nuxt": 1,
  ".turbo": 1, ".cache": 1, build: 1, out: 1, target: 1, vendor: 1,
  __pycache__: 1, ".venv": 1, venv: 1, coverage: 1, ".pnpm-store": 1,
  ".output": 1, ".svelte-kit": 1, logs: 1, ".idea": 1, ".vscode": 1,
  ".DS_Store": 1, tmp: 1, temp: 1, ".gradle": 1, ".mvn": 1
};
const SKIP_LOWER = new Set(Object.keys(SKIP).map((name) => name.toLowerCase()));

export function basenameOf(path) {
  const trimmed = String(path).replace(/[/\\]+$/, "");
  const cut = Math.max(trimmed.lastIndexOf("/"), trimmed.lastIndexOf("\\"));
  return cut < 0 ? trimmed : trimmed.slice(cut + 1);
}

export function pathWithin(root, path) {
  try {
    const rel = relative(root, path);
    if (rel === "") return ".";
    if (rel === ".." || rel.startsWith(".." + "/") || rel.startsWith(".." + "\\")) return String(path);
    return rel.split("\\").join("/");
  } catch {
    return String(path);
  }
}

/**
 * Walk `absDir` into `files`, skipping `SKIP` and secret directories, capped at `MAX_FILES` and `MAX_DEPTH`.
 */
export async function walk(absDir, relDir, files, signal, depth = 0, meta = null) {
  if (signal !== undefined && signal.aborted) return;
  if (depth > MAX_DEPTH || files.length >= MAX_FILES) {
    if (meta) meta.truncated = true;
    return;
  }
  let entries;
  try {
    entries = await readdir(absDir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (signal !== undefined && signal.aborted) return;
    if (files.length >= MAX_FILES) {
      if (meta) meta.truncated = true;
      return;
    }
    if (!entry || typeof entry.name !== "string") continue;
    if (SKIP_LOWER.has(entry.name.toLowerCase()) || isForbiddenPath(entry.name)) continue;
    const rel = relDir === "" ? entry.name : relDir + "/" + entry.name;
    const abs = join(absDir, entry.name);
    if (entry.isDirectory()) {
      if (depth >= MAX_DEPTH) {
        if (meta) meta.truncated = true;
        continue;
      }
      await walk(abs, rel, files, signal, depth + 1, meta);
    } else if (entry.isFile() && !isSecretFile(entry.name)) files.push({ path: abs, rel, name: entry.name });
  }
}
