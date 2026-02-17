#!/usr/bin/env node

import fs from "node:fs/promises";
import path from "node:path";

const DEFAULT_WORKSPACE_ROOT = "/Users/benjaminwaye/.openclaw/workspace";
const DEFAULT_LOG_ROOT = "/Users/benjaminwaye/.openclaw/logs";

const IGNORE_DIRS = new Set([
  ".git",
  ".next",
  "node_modules",
  "dist",
  "build",
  "coverage",
  ".turbo",
  ".cache"
]);

const TEXT_EXTENSIONS = new Set([
  ".md",
  ".mdx",
  ".txt",
  ".json",
  ".jsonl",
  ".yaml",
  ".yml",
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".css",
  ".scss",
  ".html",
  ".xml",
  ".sh",
  ".zsh",
  ".py",
  ".go",
  ".rs",
  ".java",
  ".kt",
  ".swift",
  ".rb",
  ".php",
  ".sql",
  ".graphql",
  ".env",
  ".toml",
  ".ini",
  ".conf",
  ".log"
]);

const LOG_EXTENSIONS = new Set([".log", ".txt", ".json", ".jsonl"]);

const mode = process.argv[2] ?? "all";
if (!["workspace", "logs", "all"].includes(mode)) {
  console.error("Usage: node scripts/indexer.mjs [workspace|logs|all]");
  process.exit(1);
}

const convexUrl = process.env.CONVEX_URL || process.env.NEXT_PUBLIC_CONVEX_URL;
const convexAdminKey = process.env.CONVEX_ADMIN_KEY;
const workspaceRoot = process.env.WORKSPACE_ROOT || DEFAULT_WORKSPACE_ROOT;
const logRoot = process.env.OPENCLAW_LOG_ROOT || DEFAULT_LOG_ROOT;
const maxFileBytes = Number(process.env.INDEXER_MAX_FILE_BYTES || 256 * 1024);
const maxLogLines = Number(process.env.INDEXER_MAX_LOG_LINES || 200);
const concurrency = Math.max(1, Number(process.env.INDEXER_CONCURRENCY || 6));

if (!convexUrl) {
  console.error("Missing CONVEX_URL (or NEXT_PUBLIC_CONVEX_URL).");
  process.exit(1);
}
if (!convexAdminKey) {
  console.error("Missing CONVEX_ADMIN_KEY.");
  process.exit(1);
}

const normalizedConvexUrl = convexUrl.replace(/\/$/, "");

async function callConvex(endpoint, payload) {
  const res = await fetch(`${normalizedConvexUrl}/api/${endpoint}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Convex ${convexAdminKey}`
    },
    body: JSON.stringify(payload)
  });

  const bodyText = await res.text();
  let body;
  try {
    body = bodyText ? JSON.parse(bodyText) : null;
  } catch {
    body = bodyText;
  }

  if (!res.ok) {
    throw new Error(`Convex ${endpoint} failed (${res.status}): ${JSON.stringify(body)}`);
  }

  return body?.value;
}

async function callMutation(pathName, args) {
  return callConvex("mutation", { path: pathName, args });
}

async function callQuery(pathName, args) {
  return callConvex("query", { path: pathName, args });
}

function normalizePath(p) {
  return p.split(path.sep).join("/");
}

function isTextByExtension(filePath) {
  return TEXT_EXTENSIONS.has(path.extname(filePath).toLowerCase());
}

function isLogByExtension(filePath) {
  return LOG_EXTENSIONS.has(path.extname(filePath).toLowerCase());
}

function seemsBinary(buffer) {
  const sample = buffer.subarray(0, 512);
  for (let i = 0; i < sample.length; i += 1) {
    if (sample[i] === 0) return true;
  }
  return false;
}

async function walkFiles(root, pickFile) {
  const out = [];

  async function walk(dir) {
    let entries;
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isSymbolicLink()) continue;

      if (entry.isDirectory()) {
        if (IGNORE_DIRS.has(entry.name)) continue;
        await walk(fullPath);
        continue;
      }

      if (!entry.isFile()) continue;
      if (pickFile(fullPath)) out.push(fullPath);
    }
  }

  await walk(root);
  return out;
}

function pickDocKind(filePath, sourceKind) {
  if (sourceKind === "openclaw_logs") return "log";
  const ext = path.extname(filePath).toLowerCase();
  if ([".md", ".mdx", ".txt"].includes(ext)) return "text";
  if ([".json", ".yaml", ".yml", ".toml", ".ini", ".conf", ".env"].includes(ext)) return "config";
  return "code";
}

function inferLevel(message) {
  const lower = message.toLowerCase();
  if (lower.includes("fatal")) return "fatal";
  if (lower.includes("error") || lower.includes("err")) return "error";
  if (lower.includes("warn")) return "warn";
  if (lower.includes("debug")) return "debug";
  if (lower.includes("trace")) return "trace";
  return "info";
}

function extractTimestamp(line, fallback) {
  const iso = line.match(/\b(\d{4}-\d{2}-\d{2}[tT ]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?)\b/);
  if (iso) {
    const ms = new Date(iso[1]).getTime();
    if (!Number.isNaN(ms)) return ms;
  }

  const short = line.match(/\b(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})\b/);
  if (short) {
    const ms = new Date(`${short[1]}T${short[2]}`).getTime();
    if (!Number.isNaN(ms)) return ms;
  }

  return fallback;
}

function cleanLogMessage(line) {
  return line
    .replace(/^\s*\[[^\]]+\]\s*/, "")
    .replace(/^\s*\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?\s*/, "")
    .trim();
}

function resolveRelatedTaskId(line, taskHints) {
  const explicit = line.match(/\btask(?:Id)?\s*[:=]\s*([a-zA-Z0-9_-]{8,})\b/);
  if (explicit && taskHints.idSet.has(explicit[1])) {
    return explicit[1];
  }

  const lower = line.toLowerCase();
  for (const task of taskHints.byTitle) {
    if (task.title.length >= 5 && lower.includes(task.title)) {
      return task.id;
    }
  }

  for (const task of taskHints.byRepo) {
    if (lower.includes(task.repo)) {
      return task.id;
    }
  }

  return undefined;
}

async function withConcurrency(items, limit, worker) {
  const queue = [...items];
  const workers = Array.from({ length: limit }, async () => {
    while (queue.length > 0) {
      const item = queue.shift();
      if (!item) return;
      await worker(item);
    }
  });
  await Promise.all(workers);
}

async function readTextFile(filePath) {
  const stat = await fs.stat(filePath);
  if (!stat.isFile() || stat.size > maxFileBytes) return null;

  const raw = await fs.readFile(filePath);
  if (seemsBinary(raw)) return null;

  return {
    content: raw.toString("utf8"),
    updatedAt: stat.mtimeMs
  };
}

async function indexDocuments(root, sourceKind, pickFile) {
  const files = await walkFiles(root, pickFile);
  let indexedCount = 0;

  await withConcurrency(files, concurrency, async (filePath) => {
    try {
      const text = await readTextFile(filePath);
      if (!text || !text.content.trim()) return;

      const relative = normalizePath(path.relative(root, filePath));
      await callMutation("indexing:upsertIndexedDocument", {
        path: `${normalizePath(root)}/${relative}`,
        content: text.content,
        updatedAt: Math.floor(text.updatedAt),
        kind: pickDocKind(filePath, sourceKind),
        source: sourceKind
      });
      indexedCount += 1;
    } catch (err) {
      console.error(`Failed to index ${filePath}:`, err.message);
    }
  });

  return { files: files.length, indexedCount };
}

async function buildTaskHints() {
  const tasks = (await callQuery("tasks:listTasks", {})) || [];
  const byTitle = [];
  const byRepo = [];
  const idSet = new Set();

  for (const task of tasks) {
    const id = String(task._id);
    idSet.add(id);

    if (task.title) {
      byTitle.push({ id, title: String(task.title).toLowerCase() });
    }
    if (task.repo) {
      byRepo.push({ id, repo: String(task.repo).toLowerCase() });
    }
  }

  return { byTitle, byRepo, idSet };
}

async function ingestLogs(root) {
  const logFiles = await walkFiles(root, (filePath) => isLogByExtension(filePath) || isTextByExtension(filePath));
  const taskHints = await buildTaskHints();
  let eventCount = 0;

  await withConcurrency(logFiles, concurrency, async (filePath) => {
    try {
      const text = await readTextFile(filePath);
      if (!text || !text.content.trim()) return;

      const relative = normalizePath(path.relative(root, filePath));
      const source = `openclaw_logs:${relative}`;
      const lines = text.content.split(/\r?\n/).filter((line) => line.trim()).slice(-maxLogLines);

      for (const rawLine of lines) {
        const cleaned = cleanLogMessage(rawLine);
        if (!cleaned) continue;
        await callMutation("indexing:ingestActivityLog", {
          source,
          message: cleaned,
          level: inferLevel(rawLine),
          createdAt: Math.floor(extractTimestamp(rawLine, text.updatedAt)),
          relatedTaskId: resolveRelatedTaskId(rawLine, taskHints)
        });
        eventCount += 1;
      }
    } catch (err) {
      console.error(`Failed to ingest logs from ${filePath}:`, err.message);
    }
  });

  return { files: logFiles.length, eventCount };
}

async function main() {
  const started = Date.now();

  console.log("Indexer config:");
  console.log(`- mode: ${mode}`);
  console.log(`- WORKSPACE_ROOT: ${workspaceRoot}`);
  console.log(`- OPENCLAW_LOG_ROOT: ${logRoot}`);
  console.log(`- CONVEX_URL: ${normalizedConvexUrl}`);

  if (mode === "workspace" || mode === "all") {
    const workspaceResult = await indexDocuments(workspaceRoot, "workspace", (filePath) => isTextByExtension(filePath));
    console.log(
      `Workspace indexing complete: scanned ${workspaceResult.files} files, indexed ${workspaceResult.indexedCount}.`
    );
  }

  if (mode === "logs" || mode === "all") {
    const logDocs = await indexDocuments(logRoot, "openclaw_logs", (filePath) => isLogByExtension(filePath));
    const logEvents = await ingestLogs(logRoot);
    console.log(`Log document indexing complete: scanned ${logDocs.files} files, indexed ${logDocs.indexedCount}.`);
    console.log(`Activity ingest complete: scanned ${logEvents.files} files, ingested ${logEvents.eventCount} events.`);
  }

  console.log(`Done in ${((Date.now() - started) / 1000).toFixed(1)}s.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
