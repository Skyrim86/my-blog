import { runPythonScript } from '../tools/admin/lib/exec.mjs';

try {
  const result = await runPythonScript(process.cwd(), 'tools/course-catalog/export_manifest.py', ['--check']);
  process.stdout.write(result.stdout);
  process.stderr.write(result.stderr);
  process.exitCode = result.code ?? 1;
} catch (error) {
  console.error(`✗ 课程资源清单校验无法运行：${error.message}`);
  process.exitCode = 1;
}
