#!/usr/bin/env node
// 合并 6 个单元测试分片的 JUnit XML 报告为一份：merged-unit-report.xml + merged-unit-report.md
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync, appendFileSync } from 'node:fs';
import path from 'node:path';

function arg(name, fallback) {
  const i = process.argv.indexOf(name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}
const inputDir = arg('--input', path.join('reports', 'unit'));
const outDir = arg('--out-dir', path.join('reports', 'merged'));

function walk(dir, filter, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, filter, out);
    else if (!filter || filter(full)) out.push(full);
  }
  return out;
}
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function parseAttrs(tag) {
  const attrs = {};
  const re = /([A-Za-z_:][-A-Za-z0-9_:.]*)\s*=\s*"([^"]*)"/g;
  let m;
  while ((m = re.exec(tag))) attrs[m[1]] = m[2];
  return attrs;
}
function num(v) {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
}

mkdirSync(outDir, { recursive: true });

const xmlFiles = walk(inputDir, (f) => f.toLowerCase().endsWith('.xml'));
const suites = [];
for (const file of xmlFiles) {
  const text = readFileSync(file, 'utf8');
  const re = /<testsuite\b([^>]*)>/g;
  let m;
  while ((m = re.exec(text))) {
    const a = parseAttrs(m[1]);
    // 跳过纯容器（没有计数字段）
    if (a.tests == null && a.failures == null && a.errors == null) continue;
    suites.push({
      file: path.relative(inputDir, file).split(path.sep).join('/'),
      name: a.name || path.basename(file),
      tests: Math.round(num(a.tests)),
      failures: Math.round(num(a.failures)),
      errors: Math.round(num(a.errors)),
      skipped: Math.round(num(a.skipped)),
      time: num(a.time)
    });
  }
}

// 按 shard 汇总（文件名包含 shard-N / unit-report-N）
const shards = {};
for (let i = 1; i <= 6; i++) shards[i] = { tests: 0, failures: 0, errors: 0, skipped: 0, time: 0, files: 0 };
let other = { tests: 0, failures: 0, errors: 0, skipped: 0, time: 0, files: 0 };
for (const s of suites) {
  const text = s.file.replace(/\\/g, '/');
  const m = text.match(/shard[-_]?(\d+)/i) || text.match(/unit-report-(\d+)/i);
  let bucket = other;
  if (m) {
    const n = parseInt(m[1], 10);
    if (n >= 1 && n <= 6) bucket = shards[n];
  }
  bucket.tests += s.tests;
  bucket.failures += s.failures;
  bucket.errors += s.errors;
  bucket.skipped += s.skipped;
  bucket.time += s.time;
  bucket.files++;
}

// 读取分片 summary（计划文件数：基线回归 / 增量测试）
const summaries = {};
for (const f of walk(inputDir, (x) => /shard-\d+-summary\.json$/i.test(x))) {
  try {
    const j = JSON.parse(readFileSync(f, 'utf8'));
    if (j && j.shard) summaries[j.shard] = j;
  } catch { /* ignore */ }
}
const firstSummary = Object.values(summaries)[0] || null;

const total = Object.values(shards).reduce((acc, s) => ({
  tests: acc.tests + s.tests,
  failures: acc.failures + s.failures,
  errors: acc.errors + s.errors,
  skipped: acc.skipped + s.skipped,
  time: acc.time + s.time
}), { tests: 0, failures: 0, errors: 0, skipped: 0, time: 0 });
const passed = total.failures === 0 && total.errors === 0;
const missingShards = Object.keys(shards).filter((n) => shards[n].files === 0).map(Number);

// 合并后的单个 JUnit XML
const xmlLines = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  `<testsuites name="BountyHub 单元测试（6 分片合并）" tests="${total.tests}" failures="${total.failures}" errors="${total.errors}" skipped="${total.skipped}" time="${total.time.toFixed(3)}">`
];
for (let i = 1; i <= 6; i++) {
  const s = shards[i];
  xmlLines.push(`  <testsuite name="shard-${i}/6" tests="${s.tests}" failures="${s.failures}" errors="${s.errors}" skipped="${s.skipped}" time="${s.time.toFixed(3)}"/>`);
}
if (other.files) {
  xmlLines.push(`  <testsuite name="other" tests="${other.tests}" failures="${other.failures}" errors="${other.errors}" skipped="${other.skipped}" time="${other.time.toFixed(3)}"/>`);
}
xmlLines.push('</testsuites>', '');
writeFileSync(path.join(outDir, 'merged-unit-report.xml'), xmlLines.join('\n'), 'utf8');

// Markdown 摘要
const md = [];
md.push('# 单元测试合并报告（6 分片）', '');
md.push(`- 结果：${passed ? '✅ 通过' : '❌ 失败'}（tests **${total.tests}** / failures **${total.failures}** / errors **${total.errors}** / skipped **${total.skipped}** / time **${total.time.toFixed(2)}s**）`);
if (firstSummary && firstSummary.planned) {
  md.push(`- 测试范围：基线回归文件 **${firstSummary.planned.baselineFiles}** 个 + 增量测试文件 **${firstSummary.planned.incrementalFiles}** 个（后端 ${firstSummary.planned.backendFiles} / 前端 ${firstSummary.planned.frontendFiles}）`);
}
md.push(`- 报告来源：${xmlFiles.length} 个 XML 文件，合并为 1 份 \`merged-unit-report.xml\``);
if (missingShards.length) md.push(`- ⚠️ 缺失分片报告：${missingShards.map((n) => `shard-${n}`).join('、')}`);
md.push('', '| 分片 | 测试数 | 失败 | 错误 | 跳过 | 耗时(s) | 结果 |', '|---|---:|---:|---:|---:|---:|---|');
for (let i = 1; i <= 6; i++) {
  const s = shards[i];
  const ok = s.files > 0 && s.failures === 0 && s.errors === 0;
  md.push(`| shard-${i}/6 | ${s.tests} | ${s.failures} | ${s.errors} | ${s.skipped} | ${s.time.toFixed(2)} | ${s.files === 0 ? '⚠️ 无报告' : (ok ? '✅' : '❌')} |`);
}
md.push(`| **合计** | **${total.tests}** | **${total.failures}** | **${total.errors}** | **${total.skipped}** | **${total.time.toFixed(2)}** | **${passed ? '✅' : '❌'}** |`);
md.push('');
writeFileSync(path.join(outDir, 'merged-unit-report.md'), md.join('\n'), 'utf8');

const text = md.join('\n');
console.log(text);
if (process.env.GITHUB_STEP_SUMMARY) {
  try { appendFileSync(process.env.GITHUB_STEP_SUMMARY, text + '\n'); } catch { /* ignore */ }
}
if (!xmlFiles.length) {
  console.error('未找到任何单元测试 XML 报告');
  process.exit(1);
}
process.exit(passed ? 0 : 1);
