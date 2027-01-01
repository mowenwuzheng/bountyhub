#!/usr/bin/env node
// 单元测试第 N/6 分片执行器：
// 1) 读取 plan-ci 的增量测试清单；当前所有单元测试 = 基线回归（原有） + 增量（新增/修改）
// 2) 每个分片同时跑 后端本分片测试类 + 前端 Vitest 的 shard N/6
// 3) 无论通过/失败都产出 JUnit XML，供 merge-unit-reports.mjs 汇总
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, copyFileSync, writeFileSync, appendFileSync, rmSync } from 'node:fs';
import path from 'node:path';

const shard = Math.max(1, parseInt(process.env.SHARD_INDEX || '1', 10) || 1);
const total = Math.max(1, parseInt(process.env.TOTAL_SHARDS || '6', 10) || 6);
const reportDir = process.env.REPORT_DIR || path.join('reports', 'unit', `shard-${shard}`);
const backendPresent = process.env.BACKEND_PRESENT === 'true';
const frontendPresent = process.env.FRONTEND_PRESENT === 'true';

let incremental = [];
try {
  const parsed = JSON.parse(process.env.INCREMENTAL_TEST_FILES || '[]');
  if (Array.isArray(parsed)) incremental = parsed.map(String);
} catch { /* ignore */ }
const incrementalSet = new Set(incremental);

mkdirSync(reportDir, { recursive: true });
const errors = [];
let failed = false;
let backendSelected = [];
let backendStatus = 'skip';
let frontendStatus = 'skip';
const planned = { baselineFiles: 0, incrementalFiles: 0, backendFiles: 0, frontendFiles: 0 };
const baselineSet = new Set();

function toPosix(p) { return p.split(path.sep).join('/'); }
function walk(dir, filter, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === '.git' || entry === 'dist' || entry === 'coverage') continue;
    const full = path.join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, filter, out);
    else if (!filter || filter(full)) out.push(full);
  }
  return out;
}
function writePlaceholder(name, tests, failures, message) {
  const file = path.join(reportDir, name);
  writeFileSync(file, `<?xml version="1.0" encoding="UTF-8"?>\n<testsuites name="BountyHub unit shard ${shard}/${total}" tests="${tests}" failures="${failures}" errors="0" skipped="0" time="0.000">\n  <testsuite name="${message.replace(/[<&"]/g, '')}" tests="${tests}" failures="${failures}" errors="0" skipped="0" time="0.000"/>\n</testsuites>\n`, 'utf8');
}
function classify(files) {
  let base = 0, inc = 0;
  for (const f of files) {
    const rel = toPosix(path.relative(process.cwd(), f));
    if (incrementalSet.has(rel)) inc++;
    else { base++; baselineSet.add(rel); }
  }
  return { base, inc };
}

/* ---------------- 后端：Maven 测试类按 6 分片均衡分配 ---------------- */
function findBackendTests() {
  const root = path.join('project', 'backend', 'src', 'test', 'java');
  return walk(root, (f) => f.endsWith('.java') && /(?:Test|Tests)\.java$/.test(f)).map((full) => {
    const rel = toPosix(full);
    const relJava = toPosix(path.relative(root, full)).replace(/\.java$/, '');
    return { file: rel, fqcn: relJava.split('/').join('.'), size: statSync(full).size };
  });
}
function pickShard(items) {
  const buckets = Array.from({ length: total }, () => ({ load: 0, items: [] }));
  const sorted = [...items].sort((a, b) => b.size - a.size || a.file.localeCompare(b.file));
  for (const it of sorted) {
    let bi = 0;
    for (let i = 1; i < total; i++) if (buckets[i].load < buckets[bi].load) bi = i;
    buckets[bi].load += it.size;
    buckets[bi].items.push(it);
  }
  return buckets[shard - 1] ? buckets[shard - 1].items : [];
}

function runBackend() {
  if (!backendPresent) return;
  const tests = findBackendTests();
  planned.backendFiles = tests.length;
  const cls = classify(tests.map((t) => t.file));
  planned.baselineFiles += cls.base;
  planned.incrementalFiles += cls.inc;
  const picked = pickShard(tests);
  backendSelected = picked.map((t) => t.fqcn);
  if (!picked.length) {
    backendStatus = tests.length ? 'no-test-in-shard' : 'no-tests';
    return;
  }
  const isWin = process.platform === 'win32';
  const mvn = isWin
    ? (existsSync(path.join('project', 'backend', 'mvnw.cmd')) ? 'mvnw.cmd' : 'mvn.cmd')
    : (existsSync(path.join('project', 'backend', 'mvnw')) && (statSync(path.join('project', 'backend', 'mvnw')).mode & 0o111) ? './mvnw' : 'mvn');
  const args = ['-B', '-ntp', 'test', `-Dtest=${backendSelected.join(',')}`, '-Dsurefire.failIfNoSpecifiedTests=false', '-DfailIfNoTests=false'];
  console.log(`[unit shard ${shard}/${total}] backend: ${mvn} ${args.join(' ')} (${backendSelected.length} classes)`);
  // 清理旧的 surefire 报告，避免共享工作区时把上一次分片的报告重复计入
  (function clearReports(dir) {
    if (!existsSync(dir)) return;
    for (const entry of readdirSync(dir)) {
      if (entry === 'node_modules' || entry === '.git') continue;
      const full = path.join(dir, entry);
      if (!statSync(full).isDirectory()) continue;
      if (entry === 'surefire-reports') { rmSync(full, { recursive: true, force: true }); continue; }
      clearReports(full);
    }
  })('project/backend');
  const res = spawnSync(mvn, args, { cwd: 'project/backend', stdio: 'inherit', env: process.env, shell: isWin });
  backendStatus = res.status === 0 ? 'pass' : 'fail';
  if (res.status !== 0) {
    failed = true;
    errors.push(`backend mvn test exited ${res.status === null ? res.signal : res.status}`);
  }
  // 复制 surefire 报告
  const xmls = walk('project/backend', (f) => /(?:^|[\\/])TEST-.*\.xml$/.test(f) && f.includes('surefire-reports'));
  let copied = 0;
  for (const src of xmls) {
    const dest = path.join(reportDir, `surefire-shard-${shard}-${path.basename(src)}`);
    try { copyFileSync(src, dest); copied++; } catch (e) { errors.push(`copy ${src}: ${e.message}`); }
  }
  if (!copied) {
    if (res.status !== 0) writePlaceholder(`shard-${shard}-backend-error.xml`, 1, 1, `backend shard ${shard} failed without surefire report`);
    else writePlaceholder(`shard-${shard}-backend-empty.xml`, 0, 0, `backend shard ${shard} no report`);
  }
}

/* ---------------- 前端：Vitest --shard 原生分片 ---------------- */
function findFrontendTests() {
  return walk('project/frontend', (f) => /\.(test|spec)\.(ts|tsx|js|jsx|mjs|cjs)$/.test(f));
}
function runFrontend() {
  if (!frontendPresent) return;
  const tests = findFrontendTests();
  planned.frontendFiles = tests.length;
  const cls = classify(tests);
  planned.baselineFiles += cls.base;
  planned.incrementalFiles += cls.inc;

  const pkgPath = path.join('project', 'frontend', 'package.json');
  let pkg = null;
  try { pkg = JSON.parse(readFileSync(pkgPath, 'utf8')); } catch { /* ignore */ }
  if (!pkg || !pkg.scripts || !pkg.scripts['test:unit']) {
    frontendStatus = 'no-test-script';
    return;
  }
  if (!tests.length) {
    frontendStatus = 'no-tests';
    return;
  }
  const isWin = process.platform === 'win32';
  const npm = isWin ? 'npm.cmd' : 'npm';
  if (!existsSync(path.join('project', 'frontend', 'node_modules'))) {
    // 兜底：依赖缓存已由 deps job 恢复；若缺失则补装一次
    const installArgs = existsSync(path.join('project', 'frontend', 'package-lock.json')) ? ['ci', '--no-audit', '--no-fund'] : ['install', '--no-audit', '--no-fund'];
    console.log(`[unit shard ${shard}/${total}] frontend node_modules 缺失，先执行 npm ${installArgs.join(' ')}`);
    const inst = spawnSync(npm, installArgs, { cwd: 'project/frontend', stdio: 'inherit', env: process.env, shell: isWin });
    if (inst.status !== 0) {
      failed = true;
      errors.push('frontend dependency install failed');
      frontendStatus = 'dep-fail';
      writePlaceholder(`shard-${shard}-frontend-error.xml`, 1, 1, `frontend shard ${shard} deps install failed`);
      return;
    }
  }
  const xmlPath = toPosix(path.resolve(reportDir, `vitest-shard-${shard}.xml`));
  const args = ['run', 'test:unit', '--', '--run', `--shard=${shard}/${total}`, '--passWithNoTests', '--reporter=junit', `--outputFile=${xmlPath}`];
  console.log(`[unit shard ${shard}/${total}] frontend: ${npm} ${args.join(' ')}`);
  const res = spawnSync(npm, args, { cwd: 'project/frontend', stdio: 'inherit', env: { ...process.env, CI: 'true' }, shell: isWin });
  frontendStatus = res.status === 0 ? 'pass' : 'fail';
  if (res.status !== 0) {
    failed = true;
    errors.push(`frontend vitest exited ${res.status === null ? res.signal : res.status}`);
  }
  if (!existsSync(xmlPath)) {
    if (res.status !== 0) writePlaceholder(`vitest-shard-${shard}.xml`, 1, 1, `frontend shard ${shard} failed without vitest report`);
    else writePlaceholder(`vitest-shard-${shard}.xml`, 0, 0, `frontend shard ${shard} no test files`);
  }
}

try {
  if (backendPresent) runBackend();
  if (frontendPresent) runFrontend();
} catch (err) {
  failed = true;
  errors.push(`runner exception: ${err && err.stack ? err.stack : err}`);
}

// 保证每个分片至少有一份报告
const hasXml = walk(reportDir, (f) => f.endsWith('.xml')).length > 0;
if (!hasXml) writePlaceholder(`shard-${shard}-skipped.xml`, 0, 0, `unit shard ${shard}/${total} skipped (no backend/frontend tests)`);

const summary = {
  shard, total, failed, backendStatus, frontendStatus,
  backendSelected: backendSelected.length,
  planned,
  errors
};
writeFileSync(path.join(reportDir, `shard-${shard}-summary.json`), JSON.stringify(summary, null, 2), 'utf8');

const md = [
  `## 单元测试分片 ${shard}/${total}`,
  '',
  `- 计划：基线回归文件 **${planned.baselineFiles}** 个 / 增量测试文件 **${planned.incrementalFiles}** 个（后端 ${planned.backendFiles}，前端 ${planned.frontendFiles}）`,
  `- 本分片后端测试类：${backendSelected.length} 个（${backendStatus}）`,
  `- 本分片前端：Vitest shard ${shard}/${total}（${frontendStatus}）`,
  `- 结果：${failed ? '❌ 失败' : '✅ 通过'}${errors.length ? ' — ' + errors.join('；') : ''}`
].join('\n');
console.log(md);
if (process.env.GITHUB_STEP_SUMMARY) {
  try { appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + '\n\n'); } catch { /* ignore */ }
}
process.exit(failed ? 1 : 0);
