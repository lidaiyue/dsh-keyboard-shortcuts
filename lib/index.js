import { stat } from "node:fs/promises";
import { resolve as resolvePath } from "node:path";
import { json, parseJson, isAbs, safeMessage } from "./http.js";
import { applyTrustDecision } from "./request-trust.js";
import { createWorkspaceGate } from "./trust.js";
import {
  SEARCH_MAX_MATCHES, MAX_SEARCH_QUERY, SEARCH_TIMEOUT_MS,
  rgBinaryPath, runRipgrep, parseRgJson, searchWithoutRipgrep,
  isForbiddenPath, isSecretFile
} from "./search.js";
import { MAX_FILES, walk } from "./walk.js";

const name = "dsh-keyboard-shortcuts";
const PREFIX = "/plugins/dsh-keyboard-shortcuts";
const CONTENT_SEARCH_PATH = PREFIX + "/content-search";
const FILE_INDEX_PATH = PREFIX + "/file-index";
const WALK_TTL_MS = 2000;
const WALK_CACHE_LIMIT = 8;
const MAX_REQUEST_BODY = 16 * 1024;
const MAX_CONCURRENT_SEARCHES = 4;

// Collapse concurrent index walks per workspace root without letting two
// workspaces evict each other's cache entry.
const walkCache = new Map();
const walkInflight = new Map();

async function isDirectory(dir) {
  try {
    return (await stat(dir)).isDirectory();
  } catch {
    return false;
  }
}

async function filesUnder(root, signal, returnMeta = false) {
  const now = Date.now();
  const hit = walkCache.get(root);
  if (hit !== undefined && now - hit.at < WALK_TTL_MS) {
    return returnMeta ? { files: hit.files, truncated: hit.truncated === true } : hit.files;
  }
  if (signal && signal.aborted) return returnMeta ? { files: [], truncated: false } : [];
  let work = walkInflight.get(root);
  if (work === undefined || work.ctrl.signal.aborted) {
    const files = [];
    const meta = { truncated: false };
    const walkCtrl = new AbortController();
    const promise = walk(root, "", files, walkCtrl.signal, 0, meta).then(() => {
      const truncated = meta.truncated === true || files.length >= MAX_FILES;
      if (!walkCtrl.signal.aborted) {
        walkCache.delete(root);
        walkCache.set(root, { at: Date.now(), files, truncated });
        while (walkCache.size > WALK_CACHE_LIMIT) walkCache.delete(walkCache.keys().next().value);
      }
      return { files, truncated };
    }).finally(() => {
      if (walkInflight.get(root) === work) walkInflight.delete(root);
    });
    work = { promise, ctrl: walkCtrl, waiters: 0 };
    walkInflight.set(root, work);
  }
  work.waiters += 1;
  if (!signal) {
    try {
      const res = await work.promise;
      return returnMeta ? res : res.files;
    } finally {
      work.waiters = Math.max(0, work.waiters - 1);
    }
  }
  return await new Promise((resolve, reject) => {
    let settled = false;
    const finish = () => {
      signal.removeEventListener("abort", onAbort);
      work.waiters = Math.max(0, work.waiters - 1);
    };
    const onAbort = () => {
      if (settled) return;
      settled = true;
      finish();
      if (work.waiters === 0) {
        if (walkInflight.get(root) === work) walkInflight.delete(root);
        try { work.ctrl.abort(); } catch {}
      }
      resolve(returnMeta ? { files: [], truncated: false } : []);
    };
    signal.addEventListener("abort", onAbort, { once: true });
    work.promise.then(
      (res) => {
        if (settled) return;
        settled = true;
        finish();
        resolve(returnMeta ? res : res.files);
      },
      (err) => {
        if (settled) return;
        settled = true;
        finish();
        reject(err);
      }
    );
  });
}

function apply(ctx) {
  const gate = createWorkspaceGate(ctx, (message) => {
    try { ctx.logger?.warn?.(`dsh-keyboard-shortcuts: ${message}`); } catch {}
  });

  ctx.inject(["webServer"], (webCtx) => {
    // Same trust decision the other plugins use: the connection service when
    // reachable through the declared inject set, else the tight loopback rule.
    const fence = (req, res, peer) => applyTrustDecision(req, res, ctx, json, peer);
    let activeSearches = 0;
    const inflightByRoot = new Map();

    const searchHandler = async (req, res, peer) => {
      if (!fence(req, res, peer)) return;
      const body = await parseJson(req, res, MAX_REQUEST_BODY);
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
      const root = verdict.realRoot || resolvePath(cwd);
      if (!(await isDirectory(root))) {
        json(res, 400, { error: "bad-dir" });
        return;
      }
      if (activeSearches >= MAX_CONCURRENT_SEARCHES) {
        json(res, 429, { error: "too-many-searches" });
        return;
      }
      const prevController = inflightByRoot.get(root);
      if (prevController) {
        try { prevController.abort(); } catch {}
      }
      const controller = new AbortController();
      inflightByRoot.set(root, controller);
      const onClose = () => { if (!res.writableEnded) controller.abort(); };
      res.on("close", onClose);
      activeSearches += 1;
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
        let parsed = { matches: [], truncated: false };
        try {
          const files = await filesUnder(root, controller.signal);
          if (timedOut) {
            json(res, 200, { engine: "js", regex: false, matches: parsed.matches, truncated: true });
            return;
          }
          if (controller.signal.aborted) return;
          parsed = await searchWithoutRipgrep(root, query, ignoreCase, controller.signal, files);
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
        if (inflightByRoot.get(root) === controller) inflightByRoot.delete(root);
        activeSearches = Math.max(0, activeSearches - 1);
        res.off("close", onClose);
      }
    };

    const fileIndexHandler = async (req, res, peer) => {
      if (!fence(req, res, peer)) return;
      const body = await parseJson(req, res, MAX_REQUEST_BODY);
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
        const root = verdict.realRoot || resolvePath(cwd);
        if (!(await isDirectory(root))) {
          json(res, 400, { error: "bad-dir" });
          return;
        }
        const { files, truncated } = await filesUnder(root, undefined, true);
        const visible = files.filter((file) => !isSecretFile(file.name) && !isForbiddenPath(file.rel));
        json(res, 200, { files: visible, truncated, limit: MAX_FILES });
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
