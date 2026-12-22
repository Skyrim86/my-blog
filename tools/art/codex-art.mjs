#!/usr/bin/env node
// codex-art.mjs — one-request orchestrator for the official Codex CLI built-in `image_gen`.
//
// What it does (and does not do):
//   * Reads a request.json (title, prompt|brief|promptFile, references[], outputDir, optional model).
//   * Writes a self-contained prompt that tells Codex to use ONLY the built-in `image_gen` tool
//     (ChatGPT plan), and runs `codex exec ... -` with that prompt on stdin.
//   * Snapshots %CODEX_HOME%/generated_images (default ~/.codex/generated_images) BEFORE launch,
//     then copies new PNG files (not in the snapshot, mtime >= start, valid PNG header) into outputDir.
//   * Writes prompt.md, request.json, codex.stdout.log, codex.stderr.log, last-message.md, receipt.json.
//   * Never reads ~/.codex/auth.json, tokens, or other credentials. Never configures an API key
//     (it even removes OPENAI_API_KEY from the child environment). Never falls back to any API.
//   * Does not retry automatically. If Codex fails or no new PNG appears, it exits non-zero and
//     records the reason in receipt.json.
//
// Exit codes: 0 ok (or dry-run ok); 1 Codex/spawn/output failure (receipt written); 2 invalid usage/request.
//
// Zero dependencies; Node >= 20, ESM. Windows-friendly (argv spawn without a shell; optional .cmd shim).

import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

export const TOOL_NAME = 'codex-art';
export const TOOL_VERSION = '1.0.0';
export const RECEIPT_SCHEMA = 'iterlight.codex-art.receipt/1';
export const REQUEST_ARCHIVE_SCHEMA = 'iterlight.codex-art.request/1';
export const MAX_REFERENCES = 8;
export const DEFAULT_TIMEOUT_MS = 900000; // 15 minutes
const MIN_TIMEOUT_MS = 10000;
const MAX_TIMEOUT_MS = 3600000;
const CLOCK_TOLERANCE_MS = 1500;

export class UserError extends Error {
  constructor(message) {
    super(message);
    this.name = 'UserError';
    this.exitCode = 2;
  }
}

const USAGE = `Usage: node tools/art/codex-art.mjs --request <request.json> [--dry-run] [--codex <path>]

Runs ONE official Codex CLI request through the built-in image_gen tool (ChatGPT plan)
and collects the newly generated original PNG(s) into the request's outputDir.

Options:
  --request <file>  request JSON: title, prompt|brief|promptFile, references[], outputDir, optional model
  --dry-run         validate inputs and print the planned invocation/prompt; spawn no Codex, write nothing
  --codex <path>    explicit codex executable (default: CODEX_BIN, known install path, then PATH)
  -h, --help        show this help

Relative paths inside request.json resolve against the request file's directory.
Exit codes: 0 ok, 1 Codex/no-image failure (receipt.json written), 2 usage/validation error.
`;

// ---------------------------------------------------------------------------
// Small utilities
// ---------------------------------------------------------------------------

export function sha256(data) {
  return createHash('sha256').update(data).digest('hex');
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isFile(p) {
  try {
    return fs.statSync(p).isFile();
  } catch {
    return false;
  }
}

function splitLines(text) {
  return String(text ?? '').split(/\r?\n/);
}

// ---------------------------------------------------------------------------
// Image header inspection (PNG required for outputs; PNG/JPEG/GIF/WebP for references)
// ---------------------------------------------------------------------------

export function sniffImageFormat(buf) {
  if (!Buffer.isBuffer(buf)) return null;
  if (buf.length >= 24 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
      buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a) return 'png';
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpeg';
  if (buf.length >= 6) {
    const gif = buf.toString('ascii', 0, 6);
    if (gif === 'GIF87a' || gif === 'GIF89a') return 'gif';
  }
  if (buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}

export function pngDimensions(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 24 || sniffImageFormat(buf) !== 'png') return null;
  if (buf.toString('ascii', 12, 16) !== 'IHDR') return null;
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  if (width < 1 || height < 1) return null;
  return { width, height };
}

function jpegDimensions(buf) {
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) { i += 1; continue; }
    while (i < buf.length && buf[i] === 0xff) i += 1;
    if (i >= buf.length) break;
    const marker = buf[i];
    i += 1;
    if (marker === 0xd8 || marker === 0xd9 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (marker === 0xda) break; // start of scan
    if (i + 1 >= buf.length) break;
    const segLen = buf.readUInt16BE(i);
    if (segLen < 2) break;
    const isSof = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isSof && i + 7 < buf.length) {
      const height = buf.readUInt16BE(i + 3);
      const width = buf.readUInt16BE(i + 5);
      if (width > 0 && height > 0) return { width, height };
      return null;
    }
    i += segLen;
  }
  return null;
}

function webpDimensions(buf) {
  if (buf.length < 30) return null;
  const chunk = buf.toString('ascii', 12, 16);
  if (chunk === 'VP8X') {
    return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
  }
  if (chunk === 'VP8 ' && buf.length >= 30 && buf[23] === 0x9d && buf[24] === 0x01 && buf[25] === 0x2a) {
    return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
  }
  if (chunk === 'VP8L' && buf.length >= 25 && buf[20] === 0x2f) {
    const bits = buf.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
  }
  return null;
}

export function imageDimensions(buf, format) {
  try {
    if (format === 'png') return pngDimensions(buf);
    if (format === 'jpeg') return jpegDimensions(buf);
    if (format === 'gif' && buf.length >= 10) {
      const width = buf.readUInt16LE(6);
      const height = buf.readUInt16LE(8);
      return width > 0 && height > 0 ? { width, height } : null;
    }
    if (format === 'webp') return webpDimensions(buf);
  } catch {
    // truncated / malformed header
  }
  return null;
}

export function inspectImageFile(filePath) {
  const buf = fs.readFileSync(filePath);
  const format = sniffImageFormat(buf);
  const dims = format ? imageDimensions(buf, format) : null;
  return {
    bytes: buf.length,
    sha256: sha256(buf),
    format,
    width: dims ? dims.width : null,
    height: dims ? dims.height : null,
  };
}

// ---------------------------------------------------------------------------
// Codex CLI discovery / invocation (no auth files are ever inspected)
// ---------------------------------------------------------------------------

export function resolveCodex(explicitPath, env = process.env, platform = process.platform) {
  if (explicitPath) {
    const p = path.resolve(explicitPath);
    if (!isFile(p)) throw new UserError(`Codex CLI not found at --codex path: ${p}`);
    return { path: p, source: '--codex' };
  }
  if (env.CODEX_BIN && env.CODEX_BIN.trim()) {
    const p = path.resolve(env.CODEX_BIN.trim());
    if (!isFile(p)) throw new UserError(`CODEX_BIN does not point to a file: ${p}`);
    return { path: p, source: 'CODEX_BIN' };
  }
  const tried = [];
  const add = (p, source) => {
    if (p && !tried.some((t) => t.path === p)) tried.push({ path: p, source });
  };
  if (platform === 'win32') {
    const local = env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
    const roaming = env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
    add(path.join(local, 'Programs', 'OpenAI', 'Codex', 'bin', 'codex.exe'), 'known default install path');
    add(path.join(roaming, 'npm', 'codex.cmd'), 'npm global shim');
    add(path.join(roaming, 'npm', 'codex.exe'), 'npm global path');
    const r = spawnSync('where.exe', ['codex'], { encoding: 'utf8', windowsHide: true });
    if (r.status === 0) for (const line of splitLines(r.stdout)) if (line.trim()) add(line.trim(), 'PATH (where.exe codex)');
  } else {
    add(path.join(os.homedir(), '.local', 'bin', 'codex'), 'common install path');
    add('/usr/local/bin/codex', 'common install path');
    add('/opt/homebrew/bin/codex', 'common install path');
    const r = spawnSync('which', ['codex'], { encoding: 'utf8' });
    if (r.status === 0) for (const line of splitLines(r.stdout)) if (line.trim()) add(line.trim(), 'PATH (which codex)');
  }
  for (const c of tried) if (isFile(c.path)) return c;
  throw new UserError(
    `Codex CLI not found. Tried: ${tried.map((t) => `${t.path} [${t.source}]`).join('; ') || '(no candidates)'}. ` +
    'Install the official Codex CLI or pass --codex <path> / set CODEX_BIN.',
  );
}

export function buildCodexArgs({ model = null, outputDir, references = [], lastMessagePath }) {
  const args = ['exec'];
  if (model) args.push('-m', model);
  args.push(
    '--enable', 'image_generation',
    '--skip-git-repo-check',
    '--sandbox', 'workspace-write',
    '--color', 'never',
    '-C', outputDir,
  );
  for (const ref of references) args.push('-i', ref);
  args.push('-o', lastMessagePath, '-');
  return args;
}

// Windows can only execute .cmd/.bat shims through cmd.exe. Build that invocation explicitly
// (argv-based, no shell for .exe). All arguments are paths/flags from validated inputs.
export function buildSpawnSpec(codexPath, args, platform = process.platform, env = process.env) {
  if (platform === 'win32' && /\.(cmd|bat)$/i.test(codexPath)) {
    const comspec = env.ComSpec || env.COMSPEC || 'cmd.exe';
    const quoted = [codexPath, ...args].map((a) => `"${String(a)}"`);
    return {
      command: comspec,
      args: ['/d', '/s', '/c', `"${quoted.join(' ')}"`],
      windowsVerbatimArguments: true,
    };
  }
  return { command: codexPath, args: [...args], windowsVerbatimArguments: false };
}

export function readCodexVersion(codexPath, options = {}) {
  const platform = options.platform ?? process.platform;
  const env = options.env ?? process.env;
  const spawnSyncImpl = options.spawnSyncImpl ?? spawnSync;
  try {
    const spec = buildSpawnSpec(codexPath, ['--version'], platform, env);
    const r = spawnSyncImpl(spec.command, spec.args, {
      encoding: 'utf8',
      timeout: 20000,
      windowsHide: true,
      windowsVerbatimArguments: spec.windowsVerbatimArguments,
    });
    if (r.error || r.status !== 0) return null;
    const first = splitLines(`${r.stdout ?? ''}${r.stderr ?? ''}`).find((l) => l.trim());
    return first ? first.trim() : null;
  } catch {
    return null;
  }
}

export function parseSessionId(text) {
  if (!text) return null;
  const m = /^session id:\s*([A-Za-z0-9][A-Za-z0-9_-]{5,})\s*$/m.exec(String(text));
  return m ? m[1] : null;
}

// ---------------------------------------------------------------------------
// Request loading/validation and prompt construction
// ---------------------------------------------------------------------------

export function defaultGeneratedImagesDir(env = process.env) {
  const codexHome = env.CODEX_HOME && env.CODEX_HOME.trim() ? path.resolve(env.CODEX_HOME.trim()) : path.join(os.homedir(), '.codex');
  return path.join(codexHome, 'generated_images');
}

function readTextFile(filePath, label) {
  let text;
  try {
    text = fs.readFileSync(filePath, 'utf8');
  } catch (e) {
    throw new UserError(`Cannot read ${label} (${filePath}): ${e.message}`);
  }
  text = text.replace(/^\uFEFF/, '');
  if (!text.trim()) throw new UserError(`${label} is empty: ${filePath}`);
  return text;
}

export function buildPrompt({ title, brief, references = [] }) {
  const lines = [];
  lines.push("You are invoked only as the official Codex client. Use the built-in `image_gen` tool on the user's ChatGPT plan. Do NOT use the CLI/API fallback, do not ask for an OPENAI_API_KEY, and do not run image generation through any other service, script, or API.");
  lines.push('');
  lines.push('Generate exactly ONE new image for the task below using the built-in `image_gen` tool. The runtime stores the generated original PNG automatically under $CODEX_HOME/generated_images/; the host orchestrator collects it after you finish. Do not write, copy, move, or rename files. Do not create extra variants. Do not read unrelated files or modify any repository. Do not ask follow-up questions; reply briefly confirming that the built-in `image_gen` tool was used.');
  lines.push('');
  lines.push(`# Task: ${String(title).trim()}`);
  lines.push('');
  lines.push(String(brief).trim());
  lines.push('');
  lines.push('## Reference images');
  if (references.length > 0) {
    lines.push('The following reference images are attached to this request in this order:');
    references.forEach((ref, i) => lines.push(`${i + 1}. ${ref.path}`));
    lines.push('');
    lines.push('Use each reference image only as visual guidance for the task above. Do not copy its composition, signature, watermark, or protected elements unless the brief explicitly asks for that.');
  } else {
    lines.push('None. Generate from the text brief alone.');
  }
  lines.push('');
  return lines.join('\n');
}

export function loadRequest(requestPath) {
  if (!requestPath) throw new UserError('Missing --request <request.json>');
  const absRequest = path.resolve(requestPath);
  if (!isFile(absRequest)) throw new UserError(`Request file not found: ${absRequest}`);
  const requestDir = path.dirname(absRequest);
  const requestBytes = fs.readFileSync(absRequest);
  const requestSha256 = sha256(requestBytes);
  let raw;
  try {
    raw = JSON.parse(requestBytes.toString('utf8').replace(/^\uFEFF/, ''));
  } catch (e) {
    throw new UserError(`Request is not valid JSON (${absRequest}): ${e.message}`);
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new UserError('Request must be a JSON object.');

  if (typeof raw.title !== 'string' || !raw.title.trim()) throw new UserError('Request "title" must be a non-empty string.');
  const title = raw.title.trim();

  // Exactly one brief source: prompt, brief, or promptFile (resolved against the request directory).
  const sources = [];
  for (const key of ['prompt', 'brief']) {
    if (raw[key] === undefined) continue;
    if (typeof raw[key] !== 'string' || !raw[key].trim()) throw new UserError(`Request "${key}" must be a non-empty string.`);
    sources.push({ source: key, text: raw[key] });
  }
  if (raw.promptFile !== undefined) {
    if (typeof raw.promptFile !== 'string' || !raw.promptFile.trim()) throw new UserError('Request "promptFile" must be a non-empty path string.');
    const promptFilePath = path.resolve(requestDir, raw.promptFile);
    sources.push({ source: 'promptFile', text: readTextFile(promptFilePath, 'promptFile') });
  }
  if (sources.length === 0) throw new UserError('Request must include one of "prompt", "brief", or "promptFile".');
  if (sources.length > 1) throw new UserError('Provide only one of "prompt", "brief", or "promptFile".');
  const brief = sources[0].text.replace(/\r\n/g, '\n').trim();
  const promptSource = sources[0].source;

  // References: 0..MAX_REFERENCES existing image files; relative to the request directory.
  if (raw.references !== undefined && !Array.isArray(raw.references)) throw new UserError('Request "references" must be an array of image paths.');
  const rawRefs = raw.references ?? [];
  if (rawRefs.length > MAX_REFERENCES) throw new UserError(`Request has ${rawRefs.length} references; at most ${MAX_REFERENCES} are accepted.`);
  const references = [];
  const seen = new Set();
  rawRefs.forEach((entry, i) => {
    if (typeof entry !== 'string' || !entry.trim()) throw new UserError(`references[${i}] must be a non-empty path string.`);
    const resolved = path.resolve(requestDir, entry);
    if (!isFile(resolved)) throw new UserError(`Reference image not found: ${entry} (resolved: ${resolved})`);
    const info = inspectImageFile(resolved);
    if (!info.format) throw new UserError(`Reference is not a recognized image (PNG/JPEG/GIF/WebP): ${resolved}`);
    const key = process.platform === 'win32' ? resolved.toLowerCase() : resolved;
    if (seen.has(key)) throw new UserError(`Duplicate reference image: ${resolved}`);
    seen.add(key);
    references.push({ input: entry, path: resolved, ...info });
  });

  if (typeof raw.outputDir !== 'string' || !raw.outputDir.trim()) throw new UserError('Request "outputDir" must be a non-empty path string.');
  const outputDir = path.resolve(requestDir, raw.outputDir);
  let outStat = null;
  try { outStat = fs.statSync(outputDir); } catch { /* does not exist yet */ }
  if (outStat && !outStat.isDirectory()) throw new UserError(`outputDir exists and is not a directory: ${outputDir}`);
  const paths = {
    prompt: path.join(outputDir, 'prompt.md'),
    requestArchive: path.join(outputDir, 'request.json'),
    stdout: path.join(outputDir, 'codex.stdout.log'),
    stderr: path.join(outputDir, 'codex.stderr.log'),
    lastMessage: path.join(outputDir, 'last-message.md'),
    receipt: path.join(outputDir, 'receipt.json'),
  };
  if (fs.existsSync(paths.receipt)) {
    throw new UserError(`Refusing to overwrite an existing receipt: ${paths.receipt}. Use a fresh outputDir for each request.`);
  }
  const sameAsInput = path.resolve(paths.requestArchive).toLowerCase() === absRequest.toLowerCase();
  let archiveRequest = true;
  if (sameAsInput) archiveRequest = false; // input request already lives at outputDir/request.json; leave it untouched
  else if (fs.existsSync(paths.requestArchive)) throw new UserError(`Refusing to overwrite existing ${paths.requestArchive}; use a fresh outputDir.`);

  let model = null;
  if (raw.model !== undefined && raw.model !== null) {
    if (typeof raw.model !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._:\/@+-]{0,127}$/.test(raw.model.trim())) {
      throw new UserError('Request "model" (optional) must be a plain model id such as "gpt-6-astra"; it selects the Codex agent model (-m), not the image model.');
    }
    model = raw.model.trim();
  }

  let timeoutMs = DEFAULT_TIMEOUT_MS;
  if (raw.timeoutMs !== undefined) {
    if (!Number.isInteger(raw.timeoutMs) || raw.timeoutMs < MIN_TIMEOUT_MS || raw.timeoutMs > MAX_TIMEOUT_MS) {
      throw new UserError(`Request "timeoutMs" must be an integer between ${MIN_TIMEOUT_MS} and ${MAX_TIMEOUT_MS}.`);
    }
    timeoutMs = raw.timeoutMs;
  }

  return {
    requestPath: absRequest, requestDir, requestSha256,
    title, brief, promptSource, references, outputDir, model, timeoutMs,
    archiveRequest, paths,
  };
}

// ---------------------------------------------------------------------------
// Generated-image discovery (snapshot-before; new + newer + valid PNG only)
// ---------------------------------------------------------------------------

function walkPngFiles(root, maxDepth = 4) {
  const out = [];
  const stack = [{ dir: root, depth: 0 }];
  while (stack.length > 0) {
    const { dir, depth } = stack.pop();
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { continue; }
    for (const ent of entries) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        if (depth < maxDepth) stack.push({ dir: full, depth: depth + 1 });
      } else if (ent.isFile() && ent.name.toLowerCase().endsWith('.png')) {
        out.push(full);
      }
    }
  }
  return out;
}

export function snapshotPngs(root) {
  if (!root || !fs.existsSync(root)) return new Set();
  return new Set(walkPngFiles(root));
}

export function findNewPngs(root, beforeSnapshot, startedAtMs, options = {}) {
  const toleranceMs = options.toleranceMs ?? CLOCK_TOLERANCE_MS;
  const before = beforeSnapshot instanceof Set ? beforeSnapshot : new Set(beforeSnapshot ?? []);
  const files = [];
  const rejected = [];
  for (const file of walkPngFiles(root)) {
    if (before.has(file)) continue; // existed before launch: never ours, even if touched later
    let st;
    try { st = fs.statSync(file); } catch { continue; }
    if (st.mtimeMs < startedAtMs - toleranceMs) continue; // too old to belong to this run
    let info = null;
    try { info = inspectImageFile(file); } catch { /* unreadable */ }
    if (!info || info.format !== 'png' || info.width === null || info.height === null) {
      rejected.push({ path: file, reason: info ? `not a valid PNG (detected ${info.format ?? 'unknown'})` : 'unreadable' });
      continue;
    }
    files.push({
      sourcePath: file, name: path.basename(file), sessionDir: path.basename(path.dirname(file)),
      mtimeMs: st.mtimeMs, mtime: new Date(st.mtimeMs).toISOString(),
      bytes: info.bytes, sha256: info.sha256, width: info.width, height: info.height,
    });
  }
  files.sort((a, b) => (b.mtimeMs - a.mtimeMs) || (a.name < b.name ? 1 : a.name > b.name ? -1 : 0));
  return { files, rejected };
}

// If the CLI reported a session id and new PNGs exist under generated_images/<sessionId>/,
// only those belong to this run; new PNGs from other session dirs are reported as ignored.
export function selectSessionFiles(root, sessionId, candidates) {
  if (!sessionId || candidates.length === 0) return { selected: [...candidates], ignored: [], sessionMatched: false };
  const sessionDir = path.join(root, sessionId);
  const inSession = candidates.filter((f) => path.dirname(f.sourcePath) === sessionDir);
  if (inSession.length === 0) return { selected: [...candidates], ignored: [], sessionMatched: false };
  const chosen = new Set(inSession.map((f) => f.sourcePath));
  return { selected: inSession, ignored: candidates.filter((f) => !chosen.has(f.sourcePath)), sessionMatched: true };
}

// ---------------------------------------------------------------------------
// Orchestration
// ---------------------------------------------------------------------------

export async function runRequest(requestPath, options = {}) {
  const env = options.env ?? process.env;
  const platform = options.platform ?? process.platform;
  const now = options.now ?? (() => Date.now());
  const spawnImpl = options.spawnImpl ?? spawn;
  const spawnSyncImpl = options.spawnSyncImpl ?? spawnSync;

  const plan = loadRequest(requestPath);
  const codex = resolveCodex(options.codexPath, env, platform);
  const args = buildCodexArgs({
    model: plan.model,
    outputDir: plan.outputDir,
    references: plan.references.map((r) => r.path),
    lastMessagePath: plan.paths.lastMessage,
  });
  const promptText = buildPrompt({ title: plan.title, brief: plan.brief, references: plan.references });
  const promptBytes = Buffer.from(promptText, 'utf8');
  const spawnSpec = buildSpawnSpec(codex.path, args, platform, env);
  const generatedImagesDir = options.generatedImagesDir ?? defaultGeneratedImagesDir(env);

  if (options.dryRun) {
    return { exitCode: 0, dryRun: true, plan, promptText, promptBytes, codex, args, spawnSpec, generatedImagesDir };
  }

  fs.mkdirSync(plan.outputDir, { recursive: true });
  fs.writeFileSync(plan.paths.prompt, promptBytes);
  const promptInfo = { path: plan.paths.prompt, sha256: sha256(promptBytes), bytes: promptBytes.length, source: plan.promptSource };

  if (plan.archiveRequest) {
    const archive = {
      schema: REQUEST_ARCHIVE_SCHEMA,
      title: plan.title,
      prompt: plan.brief,
      promptSource: plan.promptSource,
      references: plan.references.map((r) => ({ input: r.input, path: r.path, bytes: r.bytes, sha256: r.sha256, format: r.format, width: r.width, height: r.height })),
      outputDir: plan.outputDir,
      model: plan.model,
      timeoutMs: plan.timeoutMs,
      sourceRequestPath: plan.requestPath,
      sourceRequestSha256: plan.requestSha256,
    };
    fs.writeFileSync(plan.paths.requestArchive, `${JSON.stringify(archive, null, 2)}\n`);
  }

  const codexVersion = options.version !== undefined
    ? options.version
    : readCodexVersion(codex.path, { platform, env, spawnSyncImpl });

  const startedAtMs = now();
  const startedAt = new Date(startedAtMs).toISOString();
  const before = snapshotPngs(generatedImagesDir);

  // Strip OPENAI_API_KEY (any casing; Windows env is case-insensitive) so the run cannot
  // silently take the paid API path.
  const childEnv = { ...env };
  for (const key of Object.keys(childEnv)) {
    if (key.toUpperCase() === 'OPENAI_API_KEY') delete childEnv[key];
  }

  let stdout = '';
  let stderr = '';
  let exitCode = null;
  let signal = null;
  let timedOut = false;
  let spawnError = null;

  const outcome = await new Promise((resolve) => {
    let child;
    try {
      child = spawnImpl(spawnSpec.command, spawnSpec.args, {
        cwd: plan.outputDir,
        env: childEnv,
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: true,
        windowsVerbatimArguments: spawnSpec.windowsVerbatimArguments,
      });
    } catch (e) {
      resolve({ spawnError: e });
      return;
    }
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(value);
    };
    const timer = setTimeout(() => {
      timedOut = true;
      try { child.kill(); } catch { /* already gone */ }
    }, plan.timeoutMs);
    if (child.stdout) {
      child.stdout.setEncoding('utf8');
      child.stdout.on('data', (d) => { stdout += d; });
    }
    if (child.stderr) {
      child.stderr.setEncoding('utf8');
      child.stderr.on('data', (d) => { stderr += d; });
    }
    if (child.stdin) child.stdin.on('error', () => { /* EPIPE when Codex exits early; captured via exit code/logs */ });
    child.on('error', (e) => finish({ spawnError: e }));
    child.on('close', (code, sig) => finish({ exitCode: code, signal: sig }));
    try { child.stdin.end(promptBytes); } catch { /* handled via error/close */ }
  });
  if (outcome.spawnError) spawnError = outcome.spawnError;
  if (outcome.exitCode !== undefined) exitCode = outcome.exitCode;
  if (outcome.signal !== undefined) signal = outcome.signal;

  fs.writeFileSync(plan.paths.stdout, stdout);
  fs.writeFileSync(plan.paths.stderr, stderr);

  const sessionId = parseSessionId(stderr) ?? parseSessionId(stdout);
  const baseError = spawnError
    ? `Failed to start Codex: ${spawnError.message}`
    : timedOut
      ? `Codex timed out after ${plan.timeoutMs} ms and was killed`
      : exitCode !== 0
        ? `Codex exited with code ${exitCode}${signal ? ` (signal ${signal})` : ''}`
        : null;

  // Wait briefly for the image file to settle only after a clean exit with nothing found yet.
  const retries = options.discoveryRetries ?? 4;
  const delayMs = options.discoveryDelayMs ?? 300;
  let discovery = { files: [], rejected: [] };
  const attempts = baseError ? 1 : retries + 1;
  for (let i = 0; i < attempts; i += 1) {
    discovery = findNewPngs(generatedImagesDir, before, startedAtMs);
    if (discovery.files.length > 0 || i === attempts - 1) break;
    await sleep(delayMs);
  }

  const selection = selectSessionFiles(generatedImagesDir, sessionId, discovery.files);
  const warnings = [];
  if (sessionId && discovery.files.length > 0 && !selection.sessionMatched) {
    warnings.push(`Parsed session id ${sessionId} did not match a directory under generated_images; newest new PNG(s) were used instead.`);
  }
  if (selection.ignored.length > 0) {
    warnings.push(`Ignored ${selection.ignored.length} new PNG(s) outside session ${sessionId}: ${selection.ignored.map((f) => f.sourcePath).join(', ')}`);
  }
  if (discovery.rejected.length > 0) {
    warnings.push(`Ignored ${discovery.rejected.length} new .png file(s) that were not valid PNGs.`);
  }

  const copied = [];
  let copyError = null;
  for (const f of selection.selected) {
    const dst = path.join(plan.outputDir, f.name);
    if (fs.existsSync(dst)) {
      copyError = `Refusing to overwrite existing file ${dst}`;
      break;
    }
    try {
      fs.copyFileSync(f.sourcePath, dst, fs.constants.COPYFILE_EXCL);
    } catch (e) {
      copyError = `Failed to copy ${f.sourcePath} -> ${dst}: ${e.message}`;
      break;
    }
    const delivered = inspectImageFile(dst);
    copied.push({
      name: f.name, path: dst, sourcePath: f.sourcePath, sessionDir: f.sessionDir,
      bytes: delivered.bytes, sha256: delivered.sha256, width: delivered.width, height: delivered.height,
      mtime: f.mtime,
    });
  }

  let lastMessage = { path: plan.paths.lastMessage, exists: false, bytes: 0 };
  try {
    const st = fs.statSync(plan.paths.lastMessage);
    if (st.isFile()) lastMessage = { ...lastMessage, exists: true, bytes: st.size };
  } catch { /* Codex may not have written it */ }

  let error = baseError ?? copyError;
  if (!error && copied.length === 0) {
    error = `Codex finished with exit code 0 but no new PNG appeared under ${generatedImagesDir} newer than the run start (snapshot was taken before launch).`;
  }

  const finishedAtMs = now();
  const receipt = {
    schema: RECEIPT_SCHEMA,
    tool: { name: TOOL_NAME, version: TOOL_VERSION },
    status: error ? 'failed' : 'ok',
    error: error ?? null,
    title: plan.title,
    mode: 'official-codex-cli-builtin-image_gen',
    model: plan.model,
    startedAt,
    finishedAt: new Date(finishedAtMs).toISOString(),
    durationMs: finishedAtMs - startedAtMs,
    exitCode,
    timedOut,
    codex: {
      path: codex.path,
      source: codex.source,
      version: codexVersion,
      sessionId,
      args,
      cwd: plan.outputDir,
      model: plan.model,
      modelFlag: Boolean(plan.model),
      enableFeature: 'image_generation',
      sandbox: 'workspace-write',
      apiKeyEnvRemoved: true,
    },
    request: {
      sourcePath: plan.requestPath,
      sha256: plan.requestSha256,
      archivedPath: plan.archiveRequest ? plan.paths.requestArchive : plan.requestPath,
      archived: plan.archiveRequest,
    },
    prompt: promptInfo,
    references: plan.references,
    logs: { stdout: plan.paths.stdout, stderr: plan.paths.stderr },
    lastMessage,
    generatedImagesDir,
    files: copied,
    primary: copied.length > 0 ? copied[0].name : null,
    ignored: {
      otherSessionPngs: selection.ignored.map((f) => ({ sourcePath: f.sourcePath, sessionDir: f.sessionDir, mtime: f.mtime })),
      rejectedNewPngs: discovery.rejected,
    },
    warnings,
    timeoutMs: plan.timeoutMs,
  };
  fs.writeFileSync(plan.paths.receipt, `${JSON.stringify(receipt, null, 2)}\n`);
  return { exitCode: error ? 1 : 0, receipt, receiptPath: plan.paths.receipt };
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

export function parseArgs(argv) {
  const opts = { request: null, dryRun: false, codex: null, help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--dry-run') opts.dryRun = true;
    else if (a === '--help' || a === '-h') opts.help = true;
    else if (a === '--request' || a === '--codex') {
      const v = argv[i + 1];
      if (v === undefined || v.startsWith('--')) throw new UserError(`${a} requires a value`);
      opts[a.slice(2)] = v;
      i += 1;
    } else if (a.startsWith('--request=')) opts.request = a.slice('--request='.length);
    else if (a.startsWith('--codex=')) opts.codex = a.slice('--codex='.length);
    else throw new UserError(`Unknown argument: ${a}`);
  }
  return opts;
}

export function formatDryRun(result) {
  const { plan, codex, args, promptText, promptBytes, generatedImagesDir } = result;
  const lines = [];
  lines.push('DRY RUN: no Codex process was spawned; no files were written.');
  lines.push(`request: ${plan.requestPath}`);
  lines.push(`title: ${plan.title}`);
  lines.push(`codex: ${codex.path} (detected via ${codex.source}; version not queried in --dry-run)`);
  lines.push(`model flag (-m, Codex agent model, not the image model): ${plan.model ?? '(none; Codex config default)'}`);
  lines.push(`outputDir: ${plan.outputDir}`);
  lines.push(`generated_images root: ${generatedImagesDir}`);
  lines.push(`references (${plan.references.length}):${plan.references.length ? '' : ' none'}`);
  plan.references.forEach((r, i) => lines.push(`  ${i + 1}. ${r.path} [${r.format} ${r.width ?? '?'}x${r.height ?? '?'}, ${r.bytes} bytes, sha256 ${r.sha256}]`));
  lines.push(`prompt: UTF-8, ${promptBytes.length} bytes; real run writes ${plan.paths.prompt} and pipes it to stdin`);
  lines.push('----- BEGIN PROMPT -----');
  lines.push(promptText.replace(/\n$/, ''));
  lines.push('----- END PROMPT -----');
  lines.push('planned invocation (argv, no shell):');
  lines.push(`  command: ${JSON.stringify(result.spawnSpec.command)}`);
  lines.push(`  args: ${JSON.stringify(result.spawnSpec.args)}`);
  lines.push(`  cwd: ${plan.outputDir}`);
  lines.push(`  env: OPENAI_API_KEY removed from child environment`);
  lines.push(`  stdin: the prompt above (UTF-8)`);
  lines.push('planned outputs: prompt.md, request.json, codex.stdout.log, codex.stderr.log, last-message.md, copied PNG(s), receipt.json');
  return `${lines.join('\n')}\n`;
}

export async function main(argv = process.argv.slice(2), io = { stdout: process.stdout, stderr: process.stderr }) {
  try {
    const opts = parseArgs(argv);
    if (opts.help) {
      io.stdout.write(USAGE);
      return 0;
    }
    if (!opts.request) {
      io.stderr.write(`error: --request <request.json> is required\n\n${USAGE}`);
      return 2;
    }
    const result = await runRequest(opts.request, { dryRun: opts.dryRun, codexPath: opts.codex });
    if (result.dryRun) {
      io.stdout.write(formatDryRun(result));
      return 0;
    }
    const r = result.receipt;
    if (r.status === 'ok') {
      io.stdout.write(`OK: ${r.files.length} original PNG(s) copied into ${path.dirname(r.files[0].path)}\n`);
      for (const f of r.files) io.stdout.write(`  ${f.name} ${f.width}x${f.height} ${f.bytes} bytes sha256=${f.sha256}\n`);
      io.stdout.write(`session: ${r.codex.sessionId ?? '(not parsed)'} | codex: ${r.codex.version ?? '(unknown version)'}\n`);
      io.stdout.write(`receipt: ${result.receiptPath}\n`);
    } else {
      io.stderr.write(`FAILED: ${r.error}\n`);
      io.stderr.write(`logs: ${r.logs.stderr} | ${r.logs.stdout}\nreceipt: ${result.receiptPath}\n`);
    }
    return result.exitCode;
  } catch (e) {
    if (e instanceof UserError) {
      io.stderr.write(`error: ${e.message}\n`);
      return 2;
    }
    io.stderr.write(`error: ${e && e.message ? e.message : String(e)}\n`);
    return 1;
  }
}

function isMainModule() {
  if (!process.argv[1]) return false;
  const invoked = path.resolve(process.argv[1]);
  const self = fileURLToPath(import.meta.url);
  return process.platform === 'win32' ? invoked.toLowerCase() === self.toLowerCase() : invoked === self;
}

if (isMainModule()) {
  const code = await main();
  process.exitCode = code;
}
