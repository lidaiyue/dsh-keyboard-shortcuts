import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { mkdtemp, mkdir, realpath, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  connectionVerdict,
  loopbackRequest,
  remoteAddressAllowed,
  requestTrustDecision,
} from "../lib/request-trust.js";
import { createWorkspaceGate } from "../lib/trust.js";
import { isForbiddenPath, isSecretFile, isSecretPath } from "../lib/secret.js";
import { MAX_DEPTH, walk } from "../lib/walk.js";
import { parseRgJson, searchWithoutRipgrep } from "../lib/search.js";
import { connectionFence, json, parseJson, safeMessage } from "../lib/http.js";

test("request-trust fails closed on missing/empty socket.remoteAddress, malformed admit(), and throwing connection", () => {
  assert.equal(remoteAddressAllowed({ socket: { remoteAddress: "127.0.0.1" } }), true);
  assert.equal(remoteAddressAllowed({ socket: { remoteAddress: "::1" } }), true);
  assert.equal(remoteAddressAllowed({ socket: {} }), false);
  assert.equal(remoteAddressAllowed({ socket: { remoteAddress: "" } }), false);
  assert.equal(remoteAddressAllowed({ socket: { remoteAddress: 123 } }), false);
  assert.equal(remoteAddressAllowed({ socket: { remoteAddress: "192.168.1.10" } }), false);

  assert.deepEqual(connectionVerdict({ admit: () => null }, {}), { status: 403 });
  assert.deepEqual(connectionVerdict({ admit: () => "ok" }, {}), { status: 403 });
  assert.deepEqual(connectionVerdict({ admit: () => Promise.resolve({}) }, {}), { status: 403 });
  assert.deepEqual(connectionVerdict({ admit: () => ({ rejection: 401 }) }, {}), { status: 401 });
  assert.equal(connectionVerdict({ admit: () => ({ peer: { id: "1" } }) }, {}), true);

  const loopbackReq = {
    headers: { host: "127.0.0.1:3080", "sec-fetch-site": "same-origin" },
    socket: { remoteAddress: "127.0.0.1" },
  };
  assert.equal(loopbackRequest(loopbackReq), true);
  const throwingCtx = {
    get: (k) => (k === "connection" ? { admit() { throw new Error("boom"); } } : undefined),
  };
  assert.deepEqual(requestTrustDecision(loopbackReq, throwingCtx), { status: 403 });
});

test("trust.js fails closed without DSH_IDEA_OPEN_CWD, returns realRoot, and caches verdicts", async () => {
  const dir = await mkdtemp(join(tmpdir(), "dks-trust-"));
  const realDir = await realpath(dir);
  const linkDir = join(tmpdir(), "dks-trust-link-" + Date.now() + "-" + Math.random().toString(36).slice(2));
  const prevOpen = process.env.DSH_IDEA_OPEN_CWD;
  const prevExtra = process.env.DSH_KEYBOARD_SHORTCUTS_EXTRA_ROOTS;
  const prevIdeaExtra = process.env.DSH_IDEA_EXTRA_ROOTS;
  try {
    await symlink(dir, linkDir);
    process.env.DSH_IDEA_OPEN_CWD = "1";
    delete process.env.DSH_KEYBOARD_SHORTCUTS_EXTRA_ROOTS;
    delete process.env.DSH_IDEA_EXTRA_ROOTS;

    const emptyCtx = { get: () => undefined };
    const closedGate = createWorkspaceGate(emptyCtx);
    assert.deepEqual(await closedGate.check(dir), { ok: false, error: "cwd-not-workspace" });

    let listCalls = 0;
    const ctx = {
      get: (k) => (k === "workspaceRegistry" ? { list: () => { listCalls += 1; return [{ path: dir }]; } } : undefined),
    };
    const gate = createWorkspaceGate(ctx);
    const v1 = await gate.check(linkDir);
    assert.equal(v1.ok, true);
    assert.equal(v1.realRoot, realDir);

    const v2 = await gate.check(linkDir);
    assert.equal(v2.ok, true);
    assert.equal(v2.realRoot, realDir);
    assert.equal(listCalls, 1);

    gate.invalidate();
    const v3 = await gate.check(dir);
    assert.equal(v3.ok, true);
    assert.equal(v3.realRoot, realDir);
    assert.equal(listCalls, 2);
  } finally {
    if (prevOpen === undefined) delete process.env.DSH_IDEA_OPEN_CWD;
    else process.env.DSH_IDEA_OPEN_CWD = prevOpen;
    if (prevExtra === undefined) delete process.env.DSH_KEYBOARD_SHORTCUTS_EXTRA_ROOTS;
    else process.env.DSH_KEYBOARD_SHORTCUTS_EXTRA_ROOTS = prevExtra;
    if (prevIdeaExtra === undefined) delete process.env.DSH_IDEA_EXTRA_ROOTS;
    else process.env.DSH_IDEA_EXTRA_ROOTS = prevIdeaExtra;
    await rm(linkDir, { force: true });
    await rm(dir, { recursive: true, force: true });
  }
});

test("secret.js detects canonical secret filenames, extensions, dirs, and Windows backslashes", () => {
  for (const name of ["connection.json", "connections.json", "environments.local.json", ".envrc", ".git-credentials", ".pypirc", "AuthKey.p8"]) {
    assert.equal(isSecretFile(name), true, `expected ${name} to be secret`);
  }
  assert.equal(isSecretFile("readme.md"), false);

  assert.equal(isSecretPath(".kube/config"), true);
  assert.equal(isSecretPath("foo\\.docker\\config.json"), true);
  assert.equal(isForbiddenPath("a\\.git\\config"), true);
  assert.equal(isForbiddenPath("src/index.js"), false);
});

test("walk.js skips case-insensitively and enforces MAX_DEPTH", async () => {
  const root = await mkdtemp(join(tmpdir(), "dks-walk-"));
  try {
    await mkdir(join(root, "Node_Modules"));
    await writeFile(join(root, "Node_Modules", "a.js"), "skip");
    await writeFile(join(root, ".ds_store"), "skip");
    await writeFile(join(root, "keep.txt"), "hello");

    let deep = root;
    for (let i = 0; i <= MAX_DEPTH + 2; i += 1) {
      deep = join(deep, "d" + i);
      await mkdir(deep);
      await writeFile(join(deep, "f.txt"), "level " + i);
    }

    const files = [];
    await walk(root, "", files);
    const rels = new Set(files.map((f) => f.rel));
    assert.equal(rels.has("keep.txt"), true);
    assert.equal(rels.has("Node_Modules/a.js"), false);
    assert.equal(rels.has(".ds_store"), false);
    // depth 0 is root; d0..d(MAX_DEPTH-1) is depth MAX_DEPTH, d(MAX_DEPTH) exceeds MAX_DEPTH
    const deepestDepth = Math.max(...files.map((f) => f.rel.split("/").length - 1));
    assert.ok(deepestDepth <= MAX_DEPTH, `expected depth <= ${MAX_DEPTH}, got ${deepestDepth}`);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("search.js parseRgJson handles non-ASCII long lines cleanly and filters forbidden paths", () => {
  const longNonAscii = "中文测试内容".repeat(20_000); // 120,000 chars, 360,000 UTF-8 bytes
  const submatches = [];
  // First submatch inside clipped prefix (char index 2..4 = UTF-8 bytes 6..12)
  submatches.push({ match: { text: "测试" }, start: 6, end: 12 });
  // Thousands of submatches far beyond limit * 4
  for (let i = 0; i < 5000; i += 1) {
    const start = 5000 + i * 18;
    submatches.push({ match: { text: "测试" }, start, end: start + 6 });
  }
  const event1 = JSON.stringify({
    type: "match",
    data: {
      path: { text: "src/app.js" },
      lines: { text: longNonAscii + "\n" },
      line_number: 1,
      submatches,
    },
  });
  const gitEvent = JSON.stringify({
    type: "match",
    data: {
      path: { text: ".git/config" },
      lines: { text: "token = secret\n" },
      line_number: 2,
      submatches: [{ match: { text: "token" }, start: 0, end: 5 }],
    },
  });

  const t0 = Date.now();
  const parsed = parseRgJson(event1 + "\n" + gitEvent + "\n", "/tmp/workspace", 50);
  const elapsedMs = Date.now() - t0;

  assert.equal(parsed.matches.length, 1);
  assert.equal(parsed.matches[0].rel, "src/app.js");
  assert.deepEqual(parsed.matches[0].ranges, [[2, 4]]);
  assert.equal(parsed.matches[0].clipped, true);
  assert.ok(elapsedMs < 1000, `parseRgJson took ${elapsedMs}ms on long non-ASCII line`);
});

test("searchWithoutRipgrep reuses pre-walked file list and skips forbidden paths", async () => {
  const root = await mkdtemp(join(tmpdir(), "dks-search-"));
  try {
    const okPath = join(root, "hello.txt");
    await writeFile(okPath, "find me here\n");
    const prewalked = [
      { path: okPath, rel: "hello.txt", name: "hello.txt" },
      { path: okPath, rel: ".git/config", name: "config" },
    ];
    const res = await searchWithoutRipgrep(root, "find me", true, undefined, prewalked);
    assert.equal(res.matches.length, 1);
    assert.equal(res.matches[0].rel, "hello.txt");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("http.js redacts prefixed secrets, adds nosniff, and closes cleanly on 413", async () => {
  assert.equal(
    safeMessage(new Error("failed db_password=supersecret api_key:abc123")),
    "failed db_password=[redacted] api_key=[redacted]"
  );

  let status = 0;
  let headers = {};
  json({ writeHead(s, h) { status = s; headers = h; }, end() {} }, 200, { ok: true });
  assert.equal(status, 200);
  assert.equal(headers["X-Content-Type-Options"], "nosniff");

  const req = new EventEmitter();
  req.method = "POST";
  req.headers = { "content-type": "application/json" };
  let paused = false;
  let destroyed = false;
  req.pause = () => { paused = true; };
  req.destroy = () => { destroyed = true; };

  let resStatus = 0;
  let resHeaders = {};
  const res = {
    writableEnded: false,
    writeHead(s, h) { resStatus = s; resHeaders = h; },
    end(_body, cb) { this.writableEnded = true; if (typeof cb === "function") cb(); },
  };
  const promise = parseJson(req, res, 16);
  req.emit("data", Buffer.from("x".repeat(32)));
  const body = await promise;
  assert.equal(body, null);
  assert.equal(resStatus, 413);
  assert.equal(resHeaders.Connection, "close");
  assert.equal(resHeaders["X-Content-Type-Options"], "nosniff");
  assert.equal(paused, true);
  assert.equal(destroyed, true);
});

test("searchWithoutRipgrep only sets truncated=true when a 301st actual match exists", async () => {
  const root = await mkdtemp(join(tmpdir(), "dks-trunc-"));
  try {
    // 25 files * 12 matches each = exactly 300 matches
    const prewalked = [];
    for (let i = 0; i < 25; i += 1) {
      const p = join(root, `f${i}.txt`);
      await writeFile(p, Array.from({ length: 12 }, (_, j) => `needle-${i}-${j}`).join("\n") + "\n");
      prewalked.push({ path: p, rel: `f${i}.txt`, name: `f${i}.txt` });
    }
    // Trailing file with NO matches must NOT flip truncated to true
    const noMatchPath = join(root, "nomatch.txt");
    await writeFile(noMatchPath, "nothing here\n");
    prewalked.push({ path: noMatchPath, rel: "nomatch.txt", name: "nomatch.txt" });

    const exact = await searchWithoutRipgrep(root, "needle-", true, undefined, prewalked);
    assert.equal(exact.matches.length, 300);
    assert.equal(exact.truncated, false);

    // Adding a file with a 301st actual match MUST flip truncated to true
    const extraPath = join(root, "extra.txt");
    await writeFile(extraPath, "needle-extra\n");
    prewalked.push({ path: extraPath, rel: "extra.txt", name: "extra.txt" });

    const over = await searchWithoutRipgrep(root, "needle-", true, undefined, prewalked);
    assert.equal(over.matches.length, 300);
    assert.equal(over.truncated, true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("index.js rejects non-directory cwd and guards JS fallback timeout cleanly", async () => {
  const { readFile } = await import("node:fs/promises");
  const indexCode = await readFile(new URL("../lib/index.js", import.meta.url), "utf8");
  const searchCode = await readFile(new URL("../lib/search.js", import.meta.url), "utf8");
  const clientCode = await readFile(new URL("../lib/client.js", import.meta.url), "utf8");

  // index.js initializes parsed and early-returns on timedOut, passes signal to filesUnder, checks isDirectory
  assert.match(indexCode, /let parsed = \{ matches: \[\], truncated: false \};/);
  assert.match(indexCode, /const files = await filesUnder\(root, controller\.signal\);/);
  assert.match(indexCode, /if \(timedOut\) \{[\s\S]*truncated: true[\s\S]*return;/);
  assert.match(indexCode, /async function isDirectory\(dir\)/);

  // search.js uses join(base, "package.json") in createRequire
  assert.match(searchCode, /createRequire\(join\(base, "package\.json"\)\)/);

  // client.js writeRefusedEdit writes localStorage before registry.configure
  const lsIdx = clientCode.indexOf("window.localStorage.setItem(SHORTCUT_DOCUMENT_KEY");
  const cfgIdx = clientCode.indexOf("registry.configure({", clientCode.indexOf("const writeRefusedEdit"));
  assert.ok(lsIdx > 0 && cfgIdx > 0 && lsIdx < cfgIdx);

  // client.js ⌘1/Ctrl+1 is platform-strict
  assert.match(clientCode, /IS_MAC \? \(gesture\.meta && !gesture\.control\) : \(gesture\.control && !gesture\.meta\)/);

  // client.js recordableEvent forbids bare Enter/Backspace/Delete/Arrow*/Tab
  for (const code of ["Enter", "Backspace", "Delete", "Tab", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]) {
    assert.ok(clientCode.includes(`"${code}"`), `missing ${code} in BARE_NAV_CODES`);
  }
  assert.match(clientCode, /code\.startsWith\("Arrow"\)/);
});

test("http.js connectionFence fails closed when ctx.get throws and safeMessage bounds regex input", () => {
  const throwingCtx = { get() { throw new Error("boom"); } };
  assert.equal(connectionFence(throwingCtx, {}), false);

  const missingCtx = { get() { return undefined; } };
  assert.equal(connectionFence(missingCtx, {}), undefined);

  const huge = "a.".repeat(100_000) + " password=supersecret";
  const t0 = Date.now();
  const out = safeMessage(new Error(huge));
  assert.ok(Date.now() - t0 < 500, "safeMessage took too long on huge input");
  assert.equal(out.length, 300);
});

test("searchWithoutRipgrep skips symlinks and paths escaping root", async () => {
  const root = await mkdtemp(join(tmpdir(), "dks-sym-root-"));
  const outside = await mkdtemp(join(tmpdir(), "dks-sym-out-"));
  try {
    const secretOutside = join(outside, "outside.txt");
    await writeFile(secretOutside, "escape-needle\n");
    const symFile = join(root, "link.txt");
    await symlink(secretOutside, symFile);
    const symDir = join(root, "extdir");
    await symlink(outside, symDir);
    const safeFile = join(root, "safe.txt");
    await writeFile(safeFile, "escape-needle\n");

    const prewalked = [
      { path: symFile, rel: "link.txt", name: "link.txt" },
      { path: join(symDir, "outside.txt"), rel: "extdir/outside.txt", name: "outside.txt" },
      { path: safeFile, rel: "safe.txt", name: "safe.txt" },
    ];
    const res = await searchWithoutRipgrep(root, "escape-needle", true, undefined, prewalked);
    assert.deepEqual(res.matches.map((m) => m.rel), ["safe.txt"]);
  } finally {
    await rm(root, { recursive: true, force: true });
    await rm(outside, { recursive: true, force: true });
  }
});

test("index.js, client.js, and check.yml keep abort/concurrency/observer/CI guards", async () => {
  const { readFile } = await import("node:fs/promises");
  const indexCode = await readFile(new URL("../lib/index.js", import.meta.url), "utf8");
  const clientCode = await readFile(new URL("../lib/client.js", import.meta.url), "utf8");
  const workflow = await readFile(new URL("../.github/workflows/check.yml", import.meta.url), "utf8");

  assert.match(indexCode, /if \(work === undefined \|\| work\.ctrl\.signal\.aborted\)/);
  assert.match(indexCode, /if \(walkInflight\.get\(root\) === work\) walkInflight\.delete\(root\);\s*try \{ work\.ctrl\.abort\(\); \}/);
  assert.match(indexCode, /if \(activeSearches >= MAX_CONCURRENT_SEARCHES\) \{/);
  assert.doesNotMatch(indexCode, /activeSearches >= MAX_CONCURRENT_SEARCHES && !prevController/);

  assert.match(clientCode, /previewObservedRoot = document\.body \|\| document\.documentElement;/);
  assert.doesNotMatch(clientCode, /previewObservedRoot = findPreviewObserverRoot\(\)/);
  assert.doesNotMatch(clientCode, /previewObservedRoot = scoped;/);

  assert.match(workflow, /permissions:\s+contents:\s*read/);
  assert.match(workflow, /timeout-minutes:\s*10/);
  assert.match(workflow, /cancel-in-progress:\s*true/);
});

test("index.js route handlers return 400 bad-dir when cwd resolves to a regular file", async () => {
  const { apply, CONTENT_SEARCH_PATH, FILE_INDEX_PATH } = await import("../lib/index.js");
  const dir = await mkdtemp(join(tmpdir(), "dks-dir-"));
  const file = join(dir, "single.txt");
  try {
    await writeFile(file, "content");
    const routes = new Map();
    const ctx = {
      get: (k) => (k === "workspaceRegistry" ? { list: () => [{ path: dir }] } : undefined),
      inject(_names, cb) {
        cb({
          effect(fn) { fn(); },
          webServer: {
            register(r) {
              routes.set(r.path, r.handler);
              return () => {};
            },
          },
        });
      },
    };
    apply(ctx);
    for (const routePath of [CONTENT_SEARCH_PATH, FILE_INDEX_PATH]) {
      const handler = routes.get(routePath);
      assert.equal(typeof handler, "function");
      const req = new EventEmitter();
      req.method = "POST";
      req.url = routePath;
      req.socket = { remoteAddress: "127.0.0.1" };
      req.headers = {
        "content-type": "application/json",
        host: "127.0.0.1:3080",
        "sec-fetch-site": "same-origin",
      };
      req.pause = () => {};
      req.destroy = () => {};
      const result = await new Promise((resolve) => {
        const res = {
          writableEnded: false,
          status: 0,
          writeHead(s) { this.status = s; },
          end(buf) {
            this.writableEnded = true;
            resolve({ status: this.status, body: JSON.parse(Buffer.from(buf || "").toString() || "{}") });
          },
        };
        handler(req, res);
        setImmediate(() => {
          req.emit("data", Buffer.from(JSON.stringify({ cwd: file, query: "content" })));
          req.emit("end");
        });
      });
      assert.equal(result.status, 400, routePath);
      assert.equal(result.body.error, "bad-dir", routePath);
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("trust.js allows v0.4 workspaceRegistry.environments resources", async () => {
  const { createWorkspaceGate } = await import("../lib/trust.js");
  const mainDir = await mkdtemp(join(tmpdir(), "dks-env-main-"));
  const extraDir = await mkdtemp(join(tmpdir(), "dks-env-extra-"));
  try {
    const registry = {
      list: () => [{ defaultEnvironmentId: "env-1" }],
      environments: {
        get: (id) => (id === "env-1" ? { resources: [{ kind: "dir", path: mainDir }, { kind: "dir", path: extraDir }] } : undefined),
        mainDirectory: (id) => (id === "env-1" ? mainDir : undefined),
      },
    };
    const gate = createWorkspaceGate({ get: (k) => (k === "workspaceRegistry" ? registry : undefined) });
    assert.equal((await gate.check(mainDir)).ok, true);
    assert.equal((await gate.check(extraDir)).ok, true);
  } finally {
    await rm(mainDir, { recursive: true, force: true });
    await rm(extraDir, { recursive: true, force: true });
  }
});
