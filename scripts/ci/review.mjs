#!/usr/bin/env node
// CI 审核：提交信息规范（Conventional Commits）、PR 元数据、变更规模、diff 空白错误
// 依据：docs/04-process/development-process.md §6、§7、§10；零依赖，Node >= 20
import { execFileSync } from 'node:child_process';
import { readFileSync, appendFileSync, existsSync } from 'node:fs';

const TYPES = ['feat', 'fix', 'docs', 'style', 'refactor', 'perf', 'test', 'build', 'ci', 'chore', 'revert'];
const SCOPES = ['iam', 'bounty', 'delivery', 'dispute', 'ledger', 'reputation', 'notice', 'reporting', 'shared', 'frontend', 'docs', 'ci', 'deps', 'db'];
const MAX_SUBJECT = 50;
const MAX_EFFECTIVE_LINES = 400;

// 不计入有效 diff 的路径（§7.1）：锁文件、数据库迁移、生成代码、测试夹具
const EXCLUDED_PATHS = [
  /(^|\/)(package-lock\.json|pnpm-lock\.yaml|yarn\.lock|Cargo\.lock|poetry\.lock)$/,
  /(^|\/)db\/migration\//,
  /(^|\/)migrations?\//,
  /(^|\/)generated\//,
  /(^|\/)(fixtures|__fixtures__|__snapshots__)\//,
];

const errors = [];
const warnings = [];
const notes = [];

function git(args) {
  return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).trimEnd();
}
function tryGit(args) {
  try {
    return git(args);
  } catch {
    return null;
  }
}

// ---------- 提交信息 ----------
function checkCommitSubject(raw, label) {
  const first = raw.split(/\r?\n/, 1)[0].trim();

  // GitHub 合并/还原等自动生成的提交不校验
  if (/^Merge (?:branch|pull request|remote-tracking)/.test(first) || /^Revert "/.test(first)) {
    notes.push(`${label}：跳过自动生成提交「${first.slice(0, 40)}」`);
    return;
  }
  if (/^(fixup|squash|amend)! /.test(first)) {
    errors.push(`${label}：存在 fixup!/squash! 临时提交，请先 rebase -i --autosquash 整理`);
    return;
  }
  if (first.includes('：') && !first.includes(':')) {
    errors.push(`${label}：使用了中文冒号「：」，应为英文冒号加一个空格，例如 feat(delivery): 支持附件绑定 —— ${first}`);
    return;
  }
  // Squash 合并后 GitHub 会在标题末尾追加 (#123)，先剥离再校验
  const clean = first.replace(/\s*\(#\d+\)$/, '');
  const m = /^([a-zA-Z]+)(?:\(([^()\s]+)\))?(!)?: (.+)$/.exec(clean);
  if (!m) {
    errors.push(`${label}：不符合 Conventional Commits 格式 —— 「${first}」；示例：feat(delivery): 交付提交支持 0–5 个附件`);
    return;
  }
  const [, type, scope, , subject] = m;
  if (!TYPES.includes(type)) {
    errors.push(`${label}：未知 type「${type}」，允许值：${TYPES.join(' / ')}`);
  }
  if (scope && !SCOPES.includes(scope)) {
    warnings.push(`${label}：scope「${scope}」不在 §6.1 约定列表（${SCOPES.join(' / ')}）；如确需新增请同步更新文档`);
  }
  const length = [...subject].length;
  if (length > MAX_SUBJECT) {
    errors.push(`${label}：subject 长度 ${length} 超过 ${MAX_SUBJECT} 字符（§6.1）—— 「${subject}」`);
  }
  if (/[。．.]$/.test(subject)) {
    errors.push(`${label}：subject 末尾不加句号（§6.1）—— 「${subject}」`);
  }
  if (/^(update|updates?|fix(ed)?|changes?|modif(y|ied)|wip|misc|修改一下|修改|更新一下|更新|改动|调整|修复一下|修复)$/i.test(subject)) {
    errors.push(`${label}：subject 过于笼统（§6.1 禁止），请写清改了什么 —— 「${subject}」`);
  }
}

// ---------- 变更规模 ----------
function effectiveDiff(base, head) {
  let mergeBase = null;
  try {
    mergeBase = git(['merge-base', base, head]);
  } catch {
    mergeBase = base;
  }
  const out = tryGit(['diff', '--numstat', mergeBase, head]);
  if (out === null) return null;
  let total = 0;
  for (const line of out.split('\n')) {
    if (!line.trim()) continue;
    const [add, del, ...rest] = line.split('\t');
    const file = rest.join('\t');
    if (add === '-' || del === '-') continue; // 二进制文件
    if (EXCLUDED_PATHS.some((re) => re.test(file))) continue;
    total += Number(add) + Number(del);
  }
  return total;
}

function checkWhitespace(base, head) {
  let mergeBase = base;
  try {
    mergeBase = git(['merge-base', base, head]);
  } catch {
    /* 用 base 兜底 */
  }
  try {
    git(['diff', '--check', mergeBase, head]);
  } catch (e) {
    const text = String(e.stdout || '').trim();
    if (text) {
      const lines = text.split('\n').filter((l) => !l.startsWith('+') && !l.startsWith('-') && !l.startsWith('@@'));
      errors.push(`diff 存在空白/冲突标记问题（git diff --check）：\n${lines.slice(0, 10).join('\n')}`);
    } else {
      errors.push('diff 存在空白/冲突标记问题（git diff --check 未通过）');
    }
  }
}

// ---------- 主流程 ----------
const eventName = process.env.GITHUB_EVENT_NAME || 'local';
const eventPath = process.env.EVENT_PATH || process.env.GITHUB_EVENT_PATH || '';
let event = {};
if (eventPath && existsSync(eventPath)) {
  event = JSON.parse(readFileSync(eventPath, 'utf8'));
} else if (process.env.LOCAL_EVENT_JSON) {
  event = JSON.parse(process.env.LOCAL_EVENT_JSON);
}

if (eventName === 'pull_request' || event.pull_request) {
  const pr = event.pull_request || {};
  checkCommitSubject(pr.title || '', 'PR 标题');

  // 分支名：拼音前缀-序号（docs/分支命名.md；bots 除外）
  const BRANCH_RE = /^(XZ|XF|CG|WD|CS|YH|GJ|CI|GS|ZX|GH|XG)-[1-9]\d*$/;
  const ref = pr.head?.ref || '';
  if (ref && !/^(dependabot|renovate)\//.test(ref) && !BRANCH_RE.test(ref)) {
    errors.push(
      `PR 来源分支名「${ref}」不符合规范：应为「拼音前缀-序号」（如 XZ-1、XF-2、WD-1），前缀取值 XZ/XF/CG/WD/CS/YH/GJ/CI/GS/ZX/GH/XG，见 docs/分支命名.md`,
    );
  }

  const body = pr.body || '';
  if (!body.trim()) {
    errors.push('PR 描述为空：须按 .github/pull_request_template.md 填写（含 T-xxx 与 FR/US 关联、验证命令与结果）');
  } else if (!/T-\d{3}/.test(body)) {
    errors.push('PR 描述缺少任务卡编号：须包含形如 T-114 的关联（§7.1）');
  }

  // PR 内所有提交信息
  const base = pr.base?.sha || process.env.BASE_SHA || '';
  const head = pr.head?.sha || process.env.HEAD_SHA || 'HEAD';
  if (base) {
    const list = tryGit(['log', '--format=%H%x1f%s%x1f%x1e', `${base}..${head}`]);
    if (list !== null) {
      const commits = list.split('\x1e').map((s) => s.trim()).filter(Boolean);
      commits.forEach((c) => {
        const [sha, subject] = c.split('\x1f');
        // 只校验标题行即可（正文/尾注不限制）
        checkCommitSubject(subject || '', `提交 ${String(sha || '').slice(0, 7)}`);
      });
      notes.push(`共校验 ${commits.length} 个提交信息`);
    } else {
      warnings.push('无法列出 PR 提交列表（浅克隆或对象缺失），仅校验 PR 标题');
    }

    const lines = effectiveDiff(base, head);
    if (lines === null) {
      warnings.push('无法计算 PR 有效 diff 行数，已跳过规模检查');
    } else {
      const labels = (pr.labels || []).map((l) => l.name);
      const excepted = labels.includes('size:exception');
      const mark = lines > MAX_EFFECTIVE_LINES ? (excepted ? '⚠️' : '❌') : '✅';
      notes.push(`有效 diff：${mark} ${lines} 行（上限 ${MAX_EFFECTIVE_LINES}，已排除锁文件/迁移/生成代码/测试夹具）`);
      if (lines > MAX_EFFECTIVE_LINES && !excepted) {
        errors.push(`有效 diff ${lines} 行超过 ${MAX_EFFECTIVE_LINES} 行（§7.1）：请拆分 PR；确需保留时由用户加 \`size:exception\` 标签并在描述说明理由`);
      }
    }
    checkWhitespace(base, head);
  } else {
    warnings.push('事件中缺少 base SHA，已跳过提交列表与 diff 检查');
  }
} else if (eventName === 'push' && Array.isArray(event.commits) && event.commits.length > 0) {
  for (const c of event.commits) {
    checkCommitSubject(c.message || '', `提交 ${String(c.id || '').slice(0, 7)}`);
  }
  notes.push(`push 事件：共校验 ${event.commits.length} 个提交信息`);
} else {
  // workflow_dispatch 或无法获取事件负载：只校验 HEAD
  checkCommitSubject(git(['log', '-1', '--format=%B']), 'HEAD 提交');
}

// ---------- 输出 ----------
for (const w of warnings) console.log(`⚠️  ${w}`);
for (const n of notes) console.log(`ℹ️  ${n}`);
if (errors.length) {
  console.log(`\n❌ 审核未通过，共 ${errors.length} 项：`);
  for (const e of errors) {
    console.log(`  - ${e}`);
    console.log(`::error::${e.replace(/\n/g, ' ')}`);
  }
} else {
  console.log('\n✅ 提交规范与 PR 审核通过');
}

const summaryPath = process.env.GITHUB_STEP_SUMMARY;
if (summaryPath) {
  const lines = ['## 提交与 PR 审核', ''];
  lines.push(errors.length ? `❌ 未通过（${errors.length} 项）` : '✅ 通过');
  if (errors.length) lines.push('', ...errors.map((e) => `- ❌ ${e.replace(/\n/g, ' ')}`));
  if (warnings.length) lines.push('', ...warnings.map((w) => `- ⚠️ ${w}`));
  if (notes.length) lines.push('', ...notes.map((n) => `- ${n}`));
  appendFileSync(summaryPath, lines.join('\n') + '\n');
}

process.exit(errors.length ? 1 : 0);
