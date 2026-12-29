#!/usr/bin/env node
// CI 仓库卫生检查：Markdown 围栏、冲突标记、禁止入库路径、大文件、密钥特征
// 依据：docs/04-process/development-process.md §5.6、§10；零依赖，Node >= 20
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync, appendFileSync } from 'node:fs';

const errors = [];
const notes = [];

function trackedFiles() {
  return execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
    .split('\0')
    .filter(Boolean);
}

const files = trackedFiles();
const mdFiles = files.filter((f) => /\.md$/i.test(f));

// ---------- 1. Markdown 代码围栏 ----------
for (const file of mdFiles) {
  const text = readFileSync(file, 'utf8');
  const lines = text.split(/\r?\n/);
  let open = null; // { char, len, line, lang, bodyLines }
  let blocks = 0;
  for (let i = 0; i < lines.length; i++) {
    const m = /^\s{0,3}(`{3,}|~{3,})\s*([^`]*)$/.exec(lines[i]);
    if (!m) {
      if (open) open.bodyLines++;
      continue;
    }
    const marker = m[1];
    if (!open) {
      open = { char: marker[0], len: marker.length, line: i + 1, lang: m[2].trim().toLowerCase(), bodyLines: 0 };
    } else if (marker[0] === open.char && marker.length >= open.len && m[2].trim() === '') {
      blocks++;
      if (open.lang === 'mermaid' && open.bodyLines === 0) {
        errors.push(`${file}:${open.line} mermaid 代码块为空`);
      }
      open = null;
    } else if (open) {
      open.bodyLines++;
    }
  }
  if (open) {
    errors.push(`${file}:${open.line} 代码围栏未闭合（缺少与之配对的 ${open.char.repeat(open.len)}）`);
  }
  notes.push(`${file}：${blocks} 个代码块`);
}

// ---------- 2. 冲突标记 + 密钥特征 + 二进制判断 ----------
const SECRET_PATTERNS = [
  { name: '私钥文件头', re: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----/ },
  { name: 'AWS Access Key', re: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: 'GitHub Token', re: /\bgh[pousr]_[A-Za-z0-9]{36,}\b/ },
  { name: 'GitHub Fine-grained Token', re: /\bgithub_pat_[A-Za-z0-9_]{22,}\b/ },
  { name: 'API Key（sk-）', re: /\bsk-[A-Za-z0-9]{20,}\b/ },
];

for (const file of files) {
  let buf;
  try {
    buf = readFileSync(file);
  } catch {
    continue; // 已删除但索引中残留
  }
  if (buf.includes(0)) continue; // 二进制文件跳过文本检查
  const text = buf.toString('utf8');
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^(<{7}|>{7}|\|{7})( |$)/.test(line)) {
      errors.push(`${file}:${i + 1} 存在未解决的合并冲突标记`);
    }
    for (const p of SECRET_PATTERNS) {
      if (p.re.test(line)) {
        errors.push(`${file}:${i + 1} 疑似含敏感信息（${p.name}），禁止入库；请移除并轮换该凭据`);
      }
    }
  }
}

// ---------- 3. 禁止入库路径 ----------
const FORBIDDEN = [
  { re: /(^|\/)node_modules\//, why: '依赖目录 node_modules/' },
  { re: /(^|\/)target\//, why: '构建产物 target/' },
  { re: /(^|\/)(dist|dist-ssr|coverage|build|out)\//, why: '构建/覆盖率产物目录' },
  { re: /(^|\/)\.idea\//, why: 'IDE 私有配置 .idea/' },
  { re: /(^|\/)uploads\//, why: '本地上传数据目录 uploads/' },
  { re: /(^|\/)(logs?|tmp)\//, why: '日志/临时目录' },
  { re: /(^|\/)\.env(\.(?!example$|sample$|template$)[^/]+)?$/, why: '环境变量文件（仅 .env.example 可入库）' },
  { re: /\.(log|class|iml|war|ear)$/i, why: '日志/编译产物文件' },
  { re: /(^|\/)(\.DS_Store|Thumbs\.db)$/, why: '操作系统产生的文件' },
];

for (const file of files) {
  if (file === '.mvn/wrapper/maven-wrapper.jar' || /(^|\/)gradle-wrapper\.jar$/.test(file)) continue;
  for (const rule of FORBIDDEN) {
    if (rule.re.test(file)) {
      errors.push(`${file} 不应入库（${rule.why}）；请从 git 索引移除并补充 .gitignore`);
      break;
    }
  }
}

// ---------- 4. 大文件 ----------
const MAX_FILE_BYTES = 2 * 1024 * 1024;
for (const file of files) {
  let st;
  try {
    st = statSync(file);
  } catch {
    continue;
  }
  if (st.size > MAX_FILE_BYTES) {
    const mb = (st.size / 1024 / 1024).toFixed(1);
    errors.push(`${file} 大小 ${mb} MB，超过 ${MAX_FILE_BYTES / 1024 / 1024} MB 上限；大二进制请勿入库（必要时用 Git LFS 并登记）`);
  }
}

// ---------- 输出 ----------
const summary = [`Markdown ${mdFiles.length} 个，受检文件 ${files.length} 个`];
for (const n of notes) console.log(`ℹ️  ${n}`);
console.log(`ℹ️  ${summary[0]}`);

if (errors.length) {
  console.log(`\n❌ 仓库卫生检查未通过，共 ${errors.length} 项：`);
  for (const e of errors) {
    console.log(`  - ${e}`);
    console.log(`::error::${e}`);
  }
} else {
  console.log('\n✅ 仓库卫生检查通过（围栏/冲突标记/禁止路径/大文件/密钥特征）');
}

const summaryPath = process.env.GITHUB_STEP_SUMMARY;
if (summaryPath) {
  const lines = ['## 文档与仓库卫生', '', errors.length ? `❌ 未通过（${errors.length} 项）` : '✅ 通过', '', ...errors.map((e) => `- ❌ ${e}`), '', `- ${summary[0]}`];
  appendFileSync(summaryPath, lines.join('\n') + '\n');
}

process.exit(errors.length ? 1 : 0);
