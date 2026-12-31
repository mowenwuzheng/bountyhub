#!/usr/bin/env node
// 端到端测试执行器（Playwright）：优先 tests/e2e，其次 frontend / 根目录
// 输出 reports/e2e/e2e-report.xml 与 e2e-summary.md；未检测到工程时写入跳过占位报告。
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import path from 'node:path';

const reportDir = process.env.REPORT_DIR || path.join('reports', 'e2e');
mkdirSync(reportDir, { recursive: true });
const xmlPath = path.resolve(reportDir, 'e2e-report.xml');
const CONFIGS = ['playwright.config.ts', 'playwright.config.js', 'playwright.config.mjs', 'playwright.config.cjs', 'playwright.config.cts'];
const isWin = process.platform === 'win32';
const npm = isWin ? 'npm.cmd' : 'npm';

function hasConfig(dir) { return CONFIGS.some((f) => existsSync(path.join(dir, f))); }
function readPkg(dir) {
  try { return JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8')); } catch { return null; }
}
function writeReport(tests, failures, name) {
  const safe = String(name).replace(/[<&"]/g, '');
  writeFileSync(xmlPath, `<?xml version="1.0" encoding="UTF-8"?>\n<testsuites name="BountyHub E2E" tests="${tests}" failures="${failures}" errors="0" skipped="0" time="0.000">\n  <testsuite name="${safe}" tests="${tests}" failures="${failures}" errors="0" skipped="0" time="0.000"/>\n</testsuites>\n`, 'utf8');
}

const candidates = ['project/tests/e2e', 'project/frontend', '.'].map((dir) => ({ dir, config: hasConfig(dir), pkg: readPkg(dir) }));
const chosen = candidates.find((c) => c.config) || candidates.find((c) => c.pkg && c.pkg.scripts && c.pkg.scripts['test:e2e']);

let failed = false;
let note = '';
let cmdDesc = '';
let ran = false;

if (!chosen) {
  writeReport(0, 0, 'E2E skipped (no Playwright config / test:e2e script)');
  note = '未检测到 Playwright 配置或 test:e2e 脚本，已跳过';
} else {
  const dir = chosen.dir;
  const pkg = chosen.pkg || {};
  const localBin = path.join(dir, 'node_modules', '.bin', process.platform === 'win32' ? 'playwright.cmd' : 'playwright');
  const useLocal = chosen.config && existsSync(localBin);
  let cmd, args;
  if (useLocal) {
    cmd = localBin;
    args = ['test', '--reporter=junit'];
  } else if (pkg.scripts && pkg.scripts['test:e2e']) {
    cmd = npm;
    args = chosen.config ? ['run', 'test:e2e', '--', '--reporter=junit'] : ['run', 'test:e2e'];
  } else if (chosen.config) {
    cmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
    args = ['--no-install', 'playwright', 'test', '--reporter=junit'];
  } else {
    writeReport(0, 0, 'E2E skipped');
    note = '未找到可执行的 Playwright 命令，已跳过';
  }
  if (cmd) {
    cmdDesc = `cd ${dir} && ${cmd} ${args.join(' ')}`;
    console.log(`[e2e] ${cmdDesc}`);
    const env = { ...process.env, CI: 'true', PLAYWRIGHT_JUNIT_OUTPUT_NAME: xmlPath.split(path.sep).join('/') };
    const res = spawnSync(cmd, args, { cwd: dir, stdio: 'inherit', env, shell: isWin });
    ran = true;
    if (res.status !== 0) {
      failed = true;
      note = `Playwright 退出码 ${res.status === null ? res.signal : res.status}`;
    } else {
      note = 'E2E 执行通过';
    }
    if (!existsSync(xmlPath)) {
      if (failed) writeReport(1, 1, 'E2E failed without junit report');
      else writeReport(0, 0, 'E2E finished without junit report');
    }
  }
}

const md = [
  '## 端到端测试（E2E）',
  '',
  `- 执行位置：${chosen ? '`' + chosen.dir + '`' : '无'}`,
  `- 命令：${cmdDesc ? '`' + cmdDesc + '`' : '—'}`,
  `- 结果：${failed ? '❌ 失败' : (ran ? '✅ 通过' : '⏭️ 跳过')}${note ? ' — ' + note : ''}`,
  `- 报告：\`${path.relative(process.cwd(), xmlPath).split(path.sep).join('/')}\``
].join('\n');
console.log(md);
writeFileSync(path.join(reportDir, 'e2e-summary.md'), md + '\n', 'utf8');
if (process.env.GITHUB_STEP_SUMMARY) {
  try { appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + '\n\n'); } catch { /* ignore */ }
}
process.exit(failed ? 1 : 0);
