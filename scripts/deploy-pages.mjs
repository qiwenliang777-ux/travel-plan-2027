// 通过 GitHub REST API 一键创建仓库、上传源码并开启 GitHub Pages。
// 适用：本机无法直连 github.com（git push 走不通），但 api.github.com 可达。
// 用法：在项目根目录执行  node scripts/deploy-pages.mjs
// Token 来源：环境变量 GH_TOKEN，或项目根目录的 .gh-token 文件（已 gitignore）。
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const root = process.cwd();
const token = (
  process.env.GH_TOKEN ||
  (existsSync(join(root, '.gh-token')) ? readFileSync(join(root, '.gh-token'), 'utf8') : '')
).trim();
if (!token) {
  console.error('缺少 GitHub Token：请设置环境变量 GH_TOKEN，或把 token 写入项目根目录的 .gh-token 文件。');
  process.exit(1);
}

const repoName = process.env.REPO_NAME || 'travel-plan-2027';
const api = 'https://api.github.com';

async function gh(pathname, init = {}) {
  const res = await fetch(api + pathname, {
    ...init,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'travel-plan-deployer',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers || {}),
    },
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { status: res.status, ok: res.ok, data, text };
}

const EXCLUDE_DIRS = new Set(['node_modules', '.git', 'dist', 'dist-single', '.arts', '.codeartsdoer', '.security']);
const EXCLUDE_FILES = new Set(['.env', '.env.local', '.gh-token', '.qr-preview.png', '2027春节云南自驾行程.html']);

function collect(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const rel = relative(root, full).split(sep).join('/');
    if (statSync(full).isDirectory()) {
      if (EXCLUDE_DIRS.has(name)) continue;
      collect(full, out);
    } else if (!EXCLUDE_FILES.has(name)) {
      out.push(rel);
    }
  }
  return out;
}

function readEnvLocal() {
  const map = {};
  const file = join(root, '.env.local');
  if (!existsSync(file)) return map;
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (m) map[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
  return map;
}

async function main() {
  const me = await gh('/user');
  if (!me.ok) throw new Error(`Token 无效或缺少权限: ${me.status} ${me.text.slice(0, 200)}`);
  const owner = me.data.login;
  console.log('GitHub 用户:', owner);

  // 1) 创建仓库（已存在则复用）
  let repoRes = await gh(`/repos/${owner}/${repoName}`);
  if (repoRes.status === 404) {
    const created = await gh('/user/repos', {
      method: 'POST',
      body: JSON.stringify({ name: repoName, private: false, description: '2027 春节云南自驾行程网页' }),
    });
    if (!created.ok) throw new Error(`创建仓库失败: ${created.status} ${created.text.slice(0, 300)}`);
    repoRes = created;
    console.log('已创建仓库:', repoName);
  } else if (repoRes.ok) {
    console.log('复用已有仓库:', repoName);
  } else {
    throw new Error(`查询仓库失败: ${repoRes.status} ${repoRes.text.slice(0, 200)}`);
  }

  // 2) 逐个上传文件为 blob
  const files = collect(root);
  console.log('待上传文件数:', files.length);
  const tree = [];
  for (const rel of files) {
    const content = readFileSync(join(root, rel)).toString('base64');
    const blob = await gh(`/repos/${owner}/${repoName}/git/blobs`, {
      method: 'POST',
      body: JSON.stringify({ content, encoding: 'base64' }),
    });
    if (!blob.ok) throw new Error(`上传失败 ${rel}: ${blob.status} ${blob.text.slice(0, 200)}`);
    tree.push({ path: rel, mode: '100644', type: 'blob', sha: blob.data.sha });
  }

  // 3) 生成 tree / commit / 更新 main 分支
  const treeRes = await gh(`/repos/${owner}/${repoName}/git/trees`, {
    method: 'POST',
    body: JSON.stringify({ tree }),
  });
  if (!treeRes.ok) throw new Error(`创建 tree 失败: ${treeRes.status} ${treeRes.text.slice(0, 250)}`);

  const refRes = await gh(`/repos/${owner}/${repoName}/git/ref/heads/main`);
  const parents = refRes.ok ? [refRes.data.object.sha] : [];

  const commitRes = await gh(`/repos/${owner}/${repoName}/git/commits`, {
    method: 'POST',
    body: JSON.stringify({ message: 'init: 2027春节云南自驾行程网页', tree: treeRes.data.sha, parents }),
  });
  if (!commitRes.ok) throw new Error(`创建 commit 失败: ${commitRes.status} ${commitRes.text.slice(0, 250)}`);

  if (refRes.ok) {
    const upd = await gh(`/repos/${owner}/${repoName}/git/refs/heads/main`, {
      method: 'PATCH',
      body: JSON.stringify({ sha: commitRes.data.sha, force: true }),
    });
    if (!upd.ok) throw new Error(`更新分支失败: ${upd.status} ${upd.text.slice(0, 200)}`);
  } else {
    const createdRef = await gh(`/repos/${owner}/${repoName}/git/refs`, {
      method: 'POST',
      body: JSON.stringify({ ref: 'refs/heads/main', sha: commitRes.data.sha }),
    });
    if (!createdRef.ok) throw new Error(`创建分支失败: ${createdRef.status} ${createdRef.text.slice(0, 200)}`);
  }
  console.log('源码已上传到 main');

  // 4) 开启 GitHub Pages（使用 Actions 工作流构建）
  let pagesRes = await gh(`/repos/${owner}/${repoName}/pages`, {
    method: 'POST',
    body: JSON.stringify({ build_type: 'workflow' }),
  });
  if (pagesRes.ok || pagesRes.status === 409) {
    console.log('Pages 已开启（build_type=workflow）');
  } else {
    console.warn('开启 Pages 返回:', pagesRes.status, pagesRes.text.slice(0, 200));
  }

  // 5) 写入仓库变量（高德 Key，workflow 中 secrets 缺省时回退到 vars）
  const env = readEnvLocal();
  for (const name of ['VITE_AMAP_KEY', 'VITE_AMAP_SECURITY_CODE']) {
    const value = env[name];
    if (!value) continue;
    const created = await gh(`/repos/${owner}/${repoName}/actions/variables`, {
      method: 'POST',
      body: JSON.stringify({ name, value }),
    });
    if (created.status === 409) {
      await gh(`/repos/${owner}/${repoName}/actions/variables/${name}`, {
        method: 'PATCH',
        body: JSON.stringify({ name, value }),
      });
    }
    console.log('已设置变量:', name);
  }

  console.log('');
  console.log('完成。Pages 地址（首次构建需 1–2 分钟）:');
  console.log(`  https://${owner}.github.io/${repoName}/`);
  console.log('Actions 进度:');
  console.log(`  https://github.com/${owner}/${repoName}/actions`);
}

main().catch((err) => {
  console.error('部署失败:', err.message);
  process.exit(1);
});