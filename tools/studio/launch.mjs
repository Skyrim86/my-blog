#!/usr/bin/env node
// ITERLIGHT Studio 统一启动器：同一个本地入口拉起 校勘台（Node）+ Course Studio（Python）。
//
//   node tools/studio/launch.mjs [--no-open] [--no-preview] [--admin-port 1414] [--course-port 1416]
//
// - 只监听 127.0.0.1；端口被占用、已有管理实例持有实例锁时直接失败并说明原因。
// - Course Studio 固定以 --no-preview --no-browser --disable-publish 启动（PYTHONUTF8=1）：
//   预览由管理页的 HugoPreview 提供，发布统一走管理页「发布」工作区的已审阅流程。
// - 管理页默认仍启动自己的 Hugo 预览（--no-preview 可关）。
// - 不会创建额外守护进程或仓库；Ctrl+C 会同时结束两个子进程。
import { spawn, execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { stateDirectory } from '../admin/lib/instance-lock.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(HERE, '..', '..');
const ADMIN_SCRIPT = path.join(REPO_ROOT, 'tools', 'admin', 'server.mjs');
const COURSE_SCRIPT = path.join(REPO_ROOT, 'tools', 'course-studio', 'server.py');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function parseArgs(argv = [], env = process.env) {
  const out = {
    adminPort: Number(env.STUDIO_ADMIN_PORT || 1414),
    coursePort: Number(env.STUDIO_COURSE_PORT || 1416),
    open: env.STUDIO_NO_OPEN !== '1',
    adminPreview: env.STUDIO_NO_PREVIEW !== '1',
    help: false,
  };
  const value = (arg, name, next) => {
    if (arg === name) return next();
    if (arg.startsWith(`${name}=`)) return arg.slice(name.length + 1);
    return undefined;
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const take = () => {
      if (i + 1 >= argv.length) throw new Error(`${arg} 缺少参数`);
      return argv[++i];
    };
    if (arg === '-h' || arg === '--help') out.help = true;
    else if (arg === '--no-open') out.open = false;
    else if (arg === '--no-preview') out.adminPreview = false;
    else if (arg === '--admin-port' || arg.startsWith('--admin-port=')) out.adminPort = Number(value(arg, '--admin-port', take));
    else if (arg === '--course-port' || arg.startsWith('--course-port=')) out.coursePort = Number(value(arg, '--course-port', take));
    else throw new Error(`未知参数：${arg}（可用：--no-open --no-preview --admin-port N --course-port N）`);
  }
  for (const [name, port] of [['管理页端口', out.adminPort], ['课程工作台端口', out.coursePort]]) {
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error(`${name}无效（需要 1–65535）`);
  }
  if (out.adminPort === out.coursePort) throw new Error('管理页与课程工作台不能使用同一个端口');
  return out;
}

export function usage() {
  return [
    'ITERLIGHT Studio 统一启动器',
    '用法：node tools/studio/launch.mjs [选项]',
    '  --no-open         启动后不自动打开浏览器',
    '  --no-preview      不启动管理页的 Hugo 预览（只改文件 / 只用课程工作台时）',
    '  --admin-port N    管理页端口，默认 1414（或 STUDIO_ADMIN_PORT）',
    '  --course-port N   课程工作台端口，默认 1416（或 STUDIO_COURSE_PORT）',
    '  -h, --help        显示这段帮助',
    '仅监听 127.0.0.1。Python 用 STUDIO_PYTHON / ADMIN_PYTHON 指定；状态目录沿用 ADMIN_STATE_DIR。',
  ].join('\n');
}

export function isPortFree(port, host = '127.0.0.1') {
  return new Promise((resolve) => {
    const probe = net.createServer();
    probe.unref();
    probe.once('error', (err) => resolve(err.code === 'EADDRINUSE' ? false : false));
    probe.listen({ port, host, exclusive: true }, () => probe.close(() => resolve(true)));
  });
}

function processAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return err.code === 'EPERM';
  }
}

/** 读取同仓库管理实例锁（不创建、不修改）；只返回仍存活的占用者。 */
export async function probeAdminLock(repoRoot = REPO_ROOT, env = process.env) {
  const stateDir = stateDirectory(repoRoot, env);
  const lockDir = path.join(stateDir, 'instance.lock');
  let raw = null;
  try {
    raw = JSON.parse(await readFile(path.join(lockDir, 'owner.json'), 'utf8'));
  } catch {
    return null;
  }
  if (!raw || !processAlive(raw.pid)) return null;
  return { ...raw, stateDir, lockDir };
}

export function waitForHttp(url, { timeoutMs = 1500 } = {}) {
  return new Promise((resolve) => {
    const request = http.get(url, { timeout: timeoutMs, headers: { Accept: 'application/json' } }, (response) => {
      let body = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => { body += chunk; });
      response.on('end', () => {
        try {
          const data = JSON.parse(body);
          resolve(response.statusCode === 200 && data && data.ok === true);
        } catch {
          resolve(false);
        }
      });
    });
    request.on('timeout', () => { request.destroy(); resolve(false); });
    request.on('error', () => resolve(false));
  });
}

function execFileText(file, args, options = {}) {
  return new Promise((resolve) => {
    execFile(file, args, { encoding: 'utf8', windowsHide: true, timeout: 8000, ...options }, (err, stdout, stderr) => {
      resolve({ ok: !err, stdout: String(stdout || ''), stderr: String(stderr || '') });
    });
  });
}

/** 找到一套同时具备 PyYAML 与 Python 3.10+ 的解释器。返回 { cmd, pre }，直接拼进 spawn 参数。 */
export async function findPython(env = process.env) {
  const candidates = [];
  for (const name of [env.STUDIO_PYTHON, env.ADMIN_PYTHON, 'python', 'python3']) {
    if (name) candidates.push({ cmd: name, pre: [] });
  }
  if (process.platform === 'win32') candidates.push({ cmd: 'py', pre: ['-3'] });
  const check = 'import sys, yaml; sys.exit(0 if sys.version_info >= (3, 10) else 1)';
  const tried = [];
  for (const candidate of candidates) {
    tried.push([candidate.cmd, ...candidate.pre].join(' '));
    const envCheck = { ...env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8' };
    const result = await execFileText(candidate.cmd, [...candidate.pre, '-c', check], { env: envCheck });
    if (result.ok) return candidate;
  }
  throw new Error(
    `找不到 Python 3.10+ 与 PyYAML（试过：${[...new Set(tried)].join('、')}）。请安装依赖，或用 STUDIO_PYTHON 指定解释器路径。`
  );
}

function prefixStream(stream, target, prefix) {
  if (!stream) return;
  let buffer = '';
  stream.setEncoding('utf8');
  stream.on('data', (chunk) => {
    buffer += chunk;
    let index;
    while ((index = buffer.indexOf('\n')) >= 0) {
      target.write(`${prefix}${buffer.slice(0, index).replace(/\r$/, '')}\n`);
      buffer = buffer.slice(index + 1);
    }
  });
  stream.on('end', () => { if (buffer.trim()) target.write(`${prefix}${buffer.trimEnd()}\n`); });
}

function killTree(child) {
  if (!child || child.exitCode !== null || child.pid === undefined) return;
  if (process.platform === 'win32') {
    try {
      execFile('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true }, () => {});
    } catch { /* 已退出 */ }
  } else {
    try { child.kill('SIGTERM'); } catch { /* 已退出 */ }
  }
}

export async function preflight(options, env = process.env) {
  for (const file of [ADMIN_SCRIPT, COURSE_SCRIPT, path.join(REPO_ROOT, 'tools', 'knowledge', 'kb.mjs')]) {
    if (!existsSync(file)) throw new Error(`缺少运行文件：${file}。请在完整的 my-blog 仓库里启动。`);
  }
  for (const [label, port] of [['管理页', options.adminPort], ['课程工作台', options.coursePort]]) {
    if (!(await isPortFree(port))) {
      throw new Error(
        `端口 ${port}（${label}）已被占用。请先关闭占用它的程序（例如已经开着的旧工作室窗口），或用 --admin-port / --course-port 换一组空闲端口。`
      );
    }
  }
  const lock = await probeAdminLock(REPO_ROOT, env);
  if (lock) {
    throw new Error(
      `这个仓库已经有一个管理页实例在运行（PID ${lock.pid}，端口 ${lock.port ?? '未知'}）。同一仓库只允许一个写者：` +
        '请先关闭那个窗口再启动 Studio；不要手删实例锁。'
    );
  }
  const python = await findPython(env);
  return { python };
}

function openBrowser(url) {
  try {
    if (process.platform === 'win32') {
      spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
    } else if (process.platform === 'darwin') {
      spawn('open', [url], { detached: true, stdio: 'ignore' }).unref();
    } else {
      spawn('xdg-open', [url], { detached: true, stdio: 'ignore' }).unref();
    }
  } catch { /* 打不开浏览器不影响服务 */ }
}

export async function main(argv = process.argv.slice(2), env = process.env) {
  let options;
  try {
    options = parseArgs(argv, env);
  } catch (err) {
    console.error(`✗ ${err.message}`);
    console.error(usage());
    return 2;
  }
  if (options.help) {
    console.log(usage());
    return 0;
  }
  let environment;
  try {
    environment = await preflight(options, env);
  } catch (err) {
    console.error(`✗ ${err.message}`);
    if (process.platform === 'win32' && env.STUDIO_TEST_PREFLIGHT !== '1') {
      // 双击 .bat 时窗口会保留错误信息；程序化调用不等待。
      console.error('  提示：若是旧窗口占着端口，关闭它即可；实例锁由管理页自动回收，不要手删。');
    }
    return 1;
  }

  const adminUrl = `http://127.0.0.1:${options.adminPort}/`;
  const courseUrl = `http://127.0.0.1:${options.coursePort}/`;
  let shuttingDown = false;
  let adminChild = null;
  let courseChild = null;

  const shutdown = (code = 0) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log('\n▸ 正在关闭 ITERLIGHT Studio…');
    killTree(adminChild);
    killTree(courseChild);
    setTimeout(() => process.exit(code), 600).unref();
  };

  const adminArgs = [ADMIN_SCRIPT, '--port', String(options.adminPort)];
  if (!options.adminPreview) adminArgs.push('--no-preview');
  console.log(`▸ 启动管理页：${adminUrl}`);
  adminChild = spawn(process.execPath, adminArgs, {
    cwd: REPO_ROOT,
    env: { ...env, COURSE_STUDIO_URL: courseUrl },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });
  prefixStream(adminChild.stdout, process.stdout, '[admin] ');
  prefixStream(adminChild.stderr, process.stderr, '[admin] ');

  const courseArgs = [
    ...environment.python.pre, COURSE_SCRIPT,
    '--port', String(options.coursePort),
    '--no-preview', '--no-browser', '--disable-publish',
  ];
  console.log(`▸ 启动课程工作台：${courseUrl}（${[environment.python.cmd, ...environment.python.pre].join(' ')}，无独立预览、停用直发）`);
  courseChild = spawn(environment.python.cmd, courseArgs, {
    cwd: REPO_ROOT,
    env: { ...env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8' },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });
  prefixStream(courseChild.stdout, process.stdout, '[course] ');
  prefixStream(courseChild.stderr, process.stderr, '[course] ');

  const earlyExit = new Promise((resolve) => {
    adminChild.once('exit', (code) => resolve({ who: '管理页', code }));
    adminChild.once('error', (err) => resolve({ who: '管理页', code: 1, error: err.message }));
    courseChild.once('exit', (code) => resolve({ who: '课程工作台', code }));
    courseChild.once('error', (err) => resolve({ who: '课程工作台', code: 1, error: err.message }));
  });

  const ready = (async () => {
    const deadline = Date.now() + 40000;
    let adminOk = false;
    let courseOk = false;
    while (Date.now() < deadline) {
      if (!adminOk) adminOk = await waitForHttp(`${adminUrl}api/ping`);
      if (!courseOk) courseOk = await waitForHttp(`${courseUrl}api/overview`);
      if (adminOk && courseOk) return { adminOk, courseOk };
      if (adminChild.exitCode !== null || courseChild.exitCode !== null) {
        return { adminOk, courseOk, exited: true };
      }
      await sleep(350);
    }
    return { adminOk, courseOk, timedOut: true };
  })();

  const result = await Promise.race([ready, earlyExit]);
  if (!result || !result.adminOk || !result.courseOk) {
    if (result && result.who) {
      console.error(`✗ ${result.who}提前退出（退出码 ${result.code}${result.error ? `：${result.error}` : ''}）。`);
    } else if (result?.timedOut) {
      console.error('✗ 等待服务就绪超时（40 秒）。请查看上方 [admin] / [course] 日志。');
    } else {
      console.error('✗ 服务未能就绪，请查看上方日志。');
    }
    shuttingDown = true;
    killTree(adminChild);
    killTree(courseChild);
    await sleep(500);
    return 1;
  }

  adminChild.on('exit', (code, signal) => {
    if (!shuttingDown) {
      console.error(`\n✗ 管理页已退出（code ${code ?? signal}）。正在关闭课程工作台。`);
      shuttingDown = true;
      killTree(courseChild);
      setTimeout(() => process.exit(code || 1), 400).unref();
    }
  });
  courseChild.on('exit', (code, signal) => {
    if (!shuttingDown) {
      console.error(`\n✗ 课程工作台已退出（code ${code ?? signal}）。请查看 [course] 日志；管理页仍在运行，课程工作区会显示离线。`);
    }
  });
  process.on('SIGINT', () => shutdown(0));
  process.on('SIGTERM', () => shutdown(0));
  if (process.platform !== 'win32') process.on('SIGHUP', () => shutdown(0));

  console.log('');
  console.log(`✓ ITERLIGHT Studio 已就绪：${adminUrl}`);
  console.log(`  课程工作区嵌入：${courseUrl}?embed=1（已停用自己的预览与直接发布）`);
  console.log('  关闭这个窗口或按 Ctrl+C 会同时结束两个本地服务。');
  if (options.open) openBrowser(adminUrl);

  // 保持进程存活，直到收到信号或子进程全部退出。
  await new Promise(() => {});
  return 0;
}

const invokedDirectly = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (invokedDirectly) {
  main().then((code) => {
    if (Number.isFinite(code) && code !== 0) process.exitCode = code;
  }).catch((err) => {
    console.error(`✗ 启动失败：${err.message}`);
    process.exitCode = 1;
  });
}
