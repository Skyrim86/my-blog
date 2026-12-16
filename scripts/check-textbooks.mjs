#!/usr/bin/env node
// 课程读本发布门禁的固定入口：找到带 PyYAML 的 Python，运行教材清单/站点检查。
// 规则本体在 tools/course-catalog/check_textbooks.py；这里只解决 Windows、CI、管理页
// 可能使用不同 Python 解释器的问题，避免直接调用 python3 时找不到 PyYAML。
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const candidates = [
  process.env.DECK_PYTHON,
  process.env.ADMIN_PYTHON,
  'python3',
  'python',
  'py',
].filter(Boolean);

let found = null;
for (const candidate of candidates) {
  const probe = spawnSync(
    candidate,
    ['-c', 'import sys, yaml; sys.exit(0 if sys.version_info >= (3, 11) else 1)'],
    { encoding: 'utf8', windowsHide: true },
  );
  if (!probe.error && probe.status === 0) {
    found = candidate;
    break;
  }
}

if (!found) {
  console.error('✗ 找不到带 PyYAML 的 Python 3.11+；请设置 DECK_PYTHON 或 ADMIN_PYTHON。');
  process.exit(1);
}

const result = spawnSync(
  found,
  ['-X', 'utf8', 'tools/course-catalog/check_textbooks.py', ...process.argv.slice(2)],
  { cwd: root, stdio: 'inherit', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } },
);
if (result.error) {
  console.error(`✗ 无法运行教材清单检查：${result.error.message}`);
  process.exit(1);
}
process.exit(result.status ?? 1);
