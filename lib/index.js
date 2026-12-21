import { resolve as resolvePath } from "node:path";
import { json, parseJson, isAbs, safeMessage } from "./http.js";
import { applyTrustDecision } from "./request-trust.js";
import { createWorkspaceGate } from "./trust.js";
import {
  SEARCH_MAX_MATCHES, MAX_SEARCH_QUERY, SEARCH_TIMEOUT_MS,
  rgBinaryPath, runRipgrep, parseRgJson, searchWithoutRipgrep,
  isSecretFile, isSecretPath
} from "./search.js";
import { MAX_FILES, walk } from "./walk.js";

const name = "dsh-keyboard-shortcuts";
const PREFIX = "/plugins/dsh-keyboard-shortcuts";
const CONTENT_SEARCH_PATH = PREFIX + "/content-search";
const FILE_INDEX_PATH = PREFIX + "/file-index";
const WALK_TTL_MS = 2000;
const WALK_CACHE_LIMIT = 8;

// Collapse concurrent index walks per workspace root without letting two
// workspaces evict each other's cache entry.
const walkCache = new Map();
const walkInflight = new Map();

async function filesUnder(root) {
  const now = Date.now();
  const hit = walkCache.get(root);
  if (hit !== undefined && now - hit.at < WALK_TTL_MS) {
    return hit.files;
  }
  const existing = walkInflight.get(root);
  if (existing !== undefined) return existing;
  const files = [];
  const work = walk(root, "", files).then(() => {
    walkCache.delete(root);
    walkCache.set(root, { at: Date.now(), files });
    while (walkCache.size > WALK_CACHE_LIMIT) walkCache.delete(walkCache.keys().next().value);
    return files;
  }).finally(() => {
    if (walkInflight.get(root) === work) walkInflight.delete(root);
  });
  walkInflight.set(root, work);
  return work;
}

function apply(ctx) {
  const gate = createWorkspaceGate(ctx, (message) => {
    try { ctx.logger?.warn?.(`dsh-keyboard-shortcuts: ${message}`); } catch {}
  });

  ctx.inject(["webServer"], (webCtx) => {
    // Same trust decision the other plugins use: the connection service when
    // reachable through the declared inject set, else the tight loopback rule.
    const fence = (req, res) => applyTrustDecision(req, res, ctx, json);

    const searchHandler = async (req, res) => {
      if (!fence(req, res)) return;
      const body = await parseJson(req, res);
      if (body === null) return;
      const cwd = body.cwd;
      if (!isAbs(cwd)) {
        json(res, 400, { error: "cwd-required" });
        return;
      }
      const verdict = await gate.check(cwd);
      if (!verdict.ok) {
        json(res, verdict.error === "cwd-required" ? 400 : 403, { error: verdict.error });
        return;
      }
      const query = typeof body.query === "string" ? body.query : "";
      if (query.trim() === "") {
        json(res, 400, { error: "query-required" });
        return;
      }
      if (query.length > MAX_SEARCH_QUERY) {
        json(res, 400, { error: "query-too-long" });
        return;
      }
      const regex = body.regex === true;
      const ignoreCase = body.caseSensitive !== true;
      const root = resolvePath(cwd);
      const controller = new AbortController();
      const onClose = () => { if (!res.writableEnded) controller.abort(); };
      res.on("close", onClose);
      try {
        const binary = await rgBinaryPath();
        if (controller.signal.aborted) return;
        if (binary !== null) {
          const run = await runRipgrep(binary, root, query, ignoreCase, regex, controller.signal);
          if (run.aborted === true || controller.signal.aborted) return;
          if (run.failed === true && run.exitCode === 2) {
            json(res, 200, { engine: "rg", regex, matches: [], truncated: false, invalidPattern: true, error: "invalid-pattern" });
            return;
          }
          if (run.failed !== true) {
            const parsed = parseRgJson(run.stdout, root, SEARCH_MAX_MATCHES);
            json(res, 200, {
              engine: "rg",
              regex,
              matches: parsed.matches,
              truncated: parsed.truncated || run.timedOut
            });
            return;
          }
        }
        // The JS fallback only does literal matching; silently ignoring the
        // regex flag would answer a different question than the one asked.
        if (regex) {
          json(res, 400, { error: "regex-unavailable", regex: true });
          return;
        }
        let timedOut = false;
        const timer = setTimeout(() => { timedOut = true; controller.abort(); }, SEARCH_TIMEOUT_MS);
        let parsed;
        try {
          parsed = await searchWithoutRipgrep(root, query, ignoreCase, controller.signal);
        } finally {
          clearTimeout(timer);
        }
        if (controller.signal.aborted && !timedOut) return;
        if (timedOut) parsed = { matches: parsed.matches, truncated: true };
        json(res, 200, { engine: "js", regex: false, matches: parsed.matches, truncated: parsed.truncated });
      } catch (error) {
        if (controller.signal.aborted) return;
        json(res, 500, { error: safeMessage(error) || "search-failed" });
      } finally {
        res.off("close", onClose);
      }
    };

    const fileIndexHandler = async (req, res) => {
      if (!fence(req, res)) return;
      const body = await parseJson(req, res);
      if (body === null) return;
      const cwd = body.cwd;
      if (!isAbs(cwd)) {
        json(res, 400, { error: "cwd-required" });
        return;
      }
      const verdict = await gate.check(cwd);
      if (!verdict.ok) {
        json(res, verdict.error === "cwd-required" ? 400 : 403, { error: verdict.error });
        return;
      }
      try {
        const files = await filesUnder(resolvePath(cwd));
        const visible = files.filter((file) => !isSecretFile(file.name) && !isSecretPath(file.rel));
        json(res, 200, { files: visible, truncated: files.length >= MAX_FILES, limit: MAX_FILES });
      } catch (error) {
        json(res, 500, { error: safeMessage(error) || "index-failed" });
      }
    };

    webCtx.effect(() => {
      const dispose = [
        webCtx.webServer.register({
          kind: "exact",
          path: CONTENT_SEARCH_PATH,
          handler: searchHandler
        }),
        webCtx.webServer.register({
          kind: "exact",
          path: FILE_INDEX_PATH,
          handler: fileIndexHandler
        })
      ];
      return () => {
        for (let i = 0; i < dispose.length; i++) {
          try { dispose[i](); } catch {}
        }
      };
    }, "dsh-keyboard-shortcuts: content search route");
  });
}

export { apply, name, CONTENT_SEARCH_PATH, FILE_INDEX_PATH };
