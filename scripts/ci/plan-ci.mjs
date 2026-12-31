#!/usr/bin/env node
// CI 变更规划：输出工程是否存在、依赖哈希、增量测试文件清单与是否需要 E2E。
// 零依赖，Node >= 20；输出写入 GITHUB_OUTPUT（若存在）并打印可读摘要。
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

function git(args) {
  try {
    return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  } catch {
    return '';
  }
}
function toPosix(p) { return p.split(path.sep).join('/'); }
function readJson(file) {
  try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return null; }
}
function walk(dir, filter, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === '.git' || entry === 'dist' || entry === 'coverage') continue;
    const full = path.join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, filter, out);
    else if (!filter || filter(full)) out.push(toPosix(full));
  }
  return out;
}

const eventName = process.env.EVENT_NAME || 'local';
let fullRun = eventName !== 'pull_request';
let base = process.env.BASE_SHA || '';
let changed = [];

if (!fullRun) {
  if (!base) base = 'origin/main';
  const valid = git(['rev-parse', '--verify', `${base}^{commit}`]) !== '';
  if (!valid) {
    fullRun = true;
    base = '';
  } else {
    const out = git(['diff', '--name-status', `${base}...HEAD`]);
    if (!out) {
      // 可能是与 base 完全一致或 diff 失败；视为无源码变化
      changed = [];
    } else {
      changed = out.split('\n').map((line) => {
        const parts = line.split('\t');
        if (parts.length < 2) return null;
        return { status: parts[0][0], file: parts[parts.length - 1] };
      }).filter(Boolean);
    }
  }
}

const backendPresent = existsSync('project/backend/pom.xml');
const frontendPresent = existsSync('project/frontend/package.json');
const e2ePkg = existsSync('project/tests/e2e/package.json');
function hasE2EConfig(dir) {
  return ['playwright.config.ts', 'playwright.config.js', 'playwright.config.mjs', 'playwright.config.cjs', 'playwright.config.cts']
    .some((f) => existsSync(path.join(dir, f)));
}
const frontendPkg = readJson('project/frontend/package.json');
const e2ePresent = hasE2EConfig('project/tests/e2e') || hasE2EConfig('project/frontend') || hasE2EConfig('.')
  || Boolean(frontendPkg && frontendPkg.scripts && frontendPkg.scripts['test:e2e'])
  || e2ePkg;

function hashPaths(paths) {
  const h = createHash('sha256');
  let any = false;
  for (const rel of [...new Set(paths)].filter((p) => existsSync(p)).sort()) {
    any = true;
    h.update(rel);
    h.update('\0');
    h.update(readFileSync(rel));
    h.update('\0');
  }
  return any ? h.digest('hex').slice(0, 16) : 'none';
}

const backendPoms = walk('project/backend', (f) => path.basename(f) === 'pom.xml');
const frontendDeps = ['project/frontend/package.json', 'project/frontend/package-lock.json', 'project/frontend/npm-shrinkwrap.json', 'project/frontend/pnpm-lock.yaml', 'frontend/yarn.lock']
  .filter((f) => existsSync(f));
const e2eDeps = [
  ...frontendDeps,
  'project/tests/e2e/package.json', 'project/tests/e2e/package-lock.json', 'project/tests/e2e/pnpm-lock.yaml', 'project/tests/e2e/yarn.lock',
  ...['project/tests/e2e/playwright.config.ts', 'project/tests/e2e/playwright.config.js', 'project/tests/e2e/playwright.config.mjs', 'project/tests/e2e/playwright.config.cjs']
].filter((f) => existsSync(f));

const backendHash = hashPaths(backendPoms);
const frontendHash = hashPaths(frontendDeps);
const e2eHash = hashPaths(e2eDeps);

function isUnitTestFile(rel) {
  if (!existsSync(rel)) return false;
  if (rel.startsWith('project/backend/src/test/') && rel.endsWith('.java')) {
    return /(?:Test|Tests)\.java$/.test(rel);
  }
  if (rel.startsWith('project/frontend/') && /\.(test|spec)\.(ts|tsx|js|jsx|mjs|cjs)$/.test(rel)) return true;
  return false;
}

// 增量测试：本分支相对基线新增 / 修改的单元测试文件；其余当前测试文件都属于“基线回归”
const incrementalFiles = fullRun
  ? []
  : changed.filter((c) => c.status !== 'D' && isUnitTestFile(c.file)).map((c) => c.file);

const ciInfraChanged = changed.some((c) => /^(\.github\/workflows\/|scripts\/ci\/)/.test(c.file));
const codeChanged = changed.some((c) => /^(backend\/|frontend\/|tests\/|\.github\/workflows\/|scripts\/ci\/)/.test(c.file));
const e2eNeeded = fullRun || codeChanged;

const outputs = {
  full_run: String(fullRun),
  backend_present: String(backendPresent),
  frontend_present: String(frontendPresent),
  e2e_present: String(e2ePresent),
  e2e_pkg: String(e2ePkg),
  e2e_needed: String(e2eNeeded),
  backend_hash: backendHash,
  frontend_hash: frontendHash,
  e2e_hash: e2eHash,
  incremental_files: JSON.stringify(incrementalFiles),
  changed_count: String(changed.length),
  base_used: base || ''
};

const outFile = process.env.GITHUB_OUTPUT;
if (outFile) {
  const lines = Object.entries(outputs).map(([k, v]) => `${k}=${v}`).join('\n') + '\n';
  try {
    const fs = await import('node:fs');
    fs.appendFileSync(outFile, lines);
  } catch { /* ignore */ }
}

const summary = [
  '## CI 变更规划',
  '',
  `- 事件：\`${eventName}\`，运行模式：${fullRun ? '全量（非 PR / 无基线）' : 'PR 增量识别 + 基线回归'}`,
  `- 工程探测：后端=${backendPresent ? '有' : '无'}，前端=${frontendPresent ? '有' : '无'}，E2E=${e2ePresent ? '有' : '无'}，E2E 需要运行=${e2eNeeded}`,
  `- 依赖哈希：backend=\`${backendHash}\`，frontend=\`${frontendHash}\`，e2e=\`${e2eHash}\``,
  `- 增量单元测试文件（${incrementalFiles.length}）：${incrementalFiles.length ? incrementalFiles.map((f) => '`' + f + '`').join('、') : '无（全部按基线回归执行）'}`,
  `- 变更文件数：${changed.length}${ciInfraChanged ? '（含 CI 基础设施改动，E2E 需运行）' : ''}`
].join('\n');
console.log(summary);
if (process.env.GITHUB_STEP_SUMMARY) {
  try {
    const fs = await import('node:fs');
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + '\n');
  } catch { /* ignore */ }
}
