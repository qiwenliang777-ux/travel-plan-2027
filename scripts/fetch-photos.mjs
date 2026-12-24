import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const USER_AGENT =
  'TravelProPhotoFetcher/1.0 (travel-pro static site; contact: travelpro@example.org)';
const API = 'https://commons.wikimedia.org/w/api.php';
const OUT_DIR = fileURLToPath(new URL('../src/assets/photos/', import.meta.url));
const CREDITS_JSON = join(OUT_DIR, 'credits.json');
const CREDITS_MD = fileURLToPath(new URL('../CREDITS.md', import.meta.url));

const MAX_BYTES = 300 * 1024;
const PRIMARY_WIDTH = 800;
const FALLBACK_WIDTH = 640;
const REQUEST_TIMEOUT_MS = 20_000;
const RETRIES = 1;
const TOTAL_BUDGET_MS = Number(process.env.PHOTO_BUDGET_MS) || 8 * 60 * 1000;

// §3.3 实景照片清单：英文检索词优先，附第二检索词提升命中率。顺序即请求顺序（串行）。
const SPOTS = [
  { id: 'k-cuihu', name: '翠湖公园', queries: ['Green Lake Kunming', 'Cuihu Park Kunming'] },
  { id: 'k-jiangwutang', name: '云南陆军讲武堂', queries: ['Yunnan Military Academy', 'Yunnan Military Academy Kunming'] },
  { id: 'k-nanping', name: '南屏街', queries: ['Nanping Street Kunming', 'Nanping Street'] },
  { id: 'k-jinma', name: '金马碧鸡坊', queries: ['Jinma Biji Archway', 'Jinma Biji Archway Kunming'] },
  { id: 'k-dounan', name: '斗南花市', queries: ['Dounan Flower Market', 'Dounan flower market Kunming'] },
  { id: 'k-yuantong', name: '圆通寺', queries: ['Yuantong Temple Kunming', 'Yuantong Temple'] },
  { id: 'k-haigeng', name: '海埂大坝', queries: ['Haigeng Dam Kunming', 'Haigeng Dam Dianchi', 'Dianchi Lake Kunming'] },
  { id: 'k-xishan', name: '西山龙门', queries: ['Dragon Gate Kunming', 'Xishan Dragon Gate Kunming'] },
  { id: 'j-zhujia', name: '朱家花园', queries: ['Zhu Family Garden Jianshui', 'Zhu Family Garden'] },
  { id: 'j-chaoyang', name: '朝阳楼', queries: ['Chaoyang Tower Jianshui', 'Chaoyang Gate Jianshui'] },
  { id: 'j-zitao', name: '紫陶街', queries: ['Jianshui purple pottery', 'Jianshui purple pottery street'] },
  { id: 'j-wenmiao', name: '建水文庙', queries: ['Jianshui Confucius Temple', 'Jianshui Confucian Temple'] },
  { id: 'j-linanfu', name: '临安府署', queries: ["Lin'an Prefecture Jianshui", 'Linan Prefecture Jianshui'] },
  { id: 'j-shuanglong', name: '双龙桥', queries: ['Twin Dragon Bridge Jianshui', 'Double Dragon Bridge Jianshui'] },
  { id: 'j-tuanshan', name: '团山民居', queries: ['Tuanshan Village Jianshui', 'Tuanshan Jianshui'] },
  { id: 'j-train', name: '临安站', queries: ['Jianshui narrow gauge railway station', 'Jianshui railway station'] },
  { id: 'j-yanzidong', name: '燕子洞', queries: ['Swallow Cave Jianshui', 'Yanzidong Jianshui'] },
  { id: 'j-linanlu', name: '建水临安路', queries: ['Jianshui old town street', 'Jianshui Old Town'] },
];

const STOPWORDS = new Set(['the', 'and', 'of', 'in', 'at', 'de', 'la']);

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function request(url, asJson) {
  let lastError;
  for (let attempt = 0; attempt <= RETRIES; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const response = await fetch(url, {
        signal: controller.signal,
        headers: { 'User-Agent': USER_AGENT },
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = asJson
        ? await response.json()
        : Buffer.from(await response.arrayBuffer());
      clearTimeout(timer);
      return data;
    } catch (error) {
      clearTimeout(timer);
      lastError = error;
      if (attempt < RETRIES) await sleep(1000);
    }
  }
  throw lastError;
}

function searchUrl(query, width) {
  const url = new URL(API);
  url.search = new URLSearchParams({
    action: 'query',
    format: 'json',
    formatversion: '2',
    generator: 'search',
    gsrsearch: query,
    gsrnamespace: '6',
    gsrlimit: '12',
    prop: 'imageinfo',
    iiprop: 'url|extmetadata|mime',
    iiurlwidth: String(width),
  }).toString();
  return url.toString();
}

function isJpeg(page) {
  const mime = page.imageinfo?.[0]?.mime;
  if (mime) return mime === 'image/jpeg';
  return /\.jpe?g$/i.test(page.title);
}

function relevanceTokens(query) {
  return query
    .toLowerCase()
    .split(/[^a-z0-9\u4e00-\u9fff]+/)
    .filter(Boolean)
    .filter((token) => !STOPWORDS.has(token))
    .filter((token) => (/[\u4e00-\u9fff]/.test(token) ? token.length >= 2 : token.length >= 4));
}

function isRelevant(title, query) {
  const normalized = title
    .replace(/^File:/i, '')
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[_-]+/g, ' ')
    .toLowerCase();
  const tokens = relevanceTokens(query);
  if (tokens.length === 0) return true;
  return tokens.some((token) => normalized.includes(token));
}

async function findCandidates(query) {
  const json = await request(searchUrl(query, PRIMARY_WIDTH), true);
  const pages = json?.query?.pages;
  if (!Array.isArray(pages)) return [];
  return pages
    .filter((page) => isJpeg(page) && page.imageinfo?.[0])
    .filter((page) => isRelevant(page.title, query))
    .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
    .slice(0, 4);
}

async function refetchAtWidth(title, width) {
  const url = new URL(API);
  url.search = new URLSearchParams({
    action: 'query',
    format: 'json',
    formatversion: '2',
    titles: title,
    prop: 'imageinfo',
    iiprop: 'url|size',
    iiurlwidth: String(width),
  }).toString();
  const json = await request(url.toString(), true);
  return json?.query?.pages?.[0]?.imageinfo?.[0] ?? null;
}

function cleanText(value) {
  if (!value) return '';
  return value
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function processSpot(spot, deadline) {
  for (const query of spot.queries) {
    if (Date.now() > deadline) return { status: 'skipped', reason: 'total-budget-exceeded' };

    let candidates;
    try {
      candidates = await findCandidates(query);
    } catch (error) {
      console.warn(`  ! 搜索失败 "${query}": ${error.message}`);
      continue;
    }

    for (const page of candidates) {
      if (Date.now() > deadline) return { status: 'skipped', reason: 'total-budget-exceeded' };

      const info = page.imageinfo[0];
      const title = page.title;
      const thumbUrl = info.thumburl || info.url;
      if (!thumbUrl) continue;

      let buffer;
      try {
        buffer = await request(thumbUrl, false);
      } catch (error) {
        console.warn(`  ! 下载失败 "${query}": ${error.message}`);
        continue;
      }

      let usedWidth = info.thumbwidth || PRIMARY_WIDTH;
      if (buffer.length > MAX_BYTES) {
        try {
          const smaller = await refetchAtWidth(title, FALLBACK_WIDTH);
          const smallerUrl = smaller?.thumburl || smaller?.url;
          if (smallerUrl) {
            buffer = await request(smallerUrl, false);
            usedWidth = smaller?.thumbwidth || FALLBACK_WIDTH;
          }
        } catch (error) {
          console.warn(`  ! 640 重下失败: ${error.message}`);
        }
      }

      if (buffer.length === 0 || buffer.length > MAX_BYTES) {
        console.warn(`  ! ${spot.id} 候选体积不达标 (${buffer.length} bytes)，尝试下一张`);
        continue;
      }
      if (buffer[0] !== 0xff || buffer[1] !== 0xd8) {
        console.warn(`  ! ${spot.id} 下载内容非 JPEG，尝试下一张`);
        continue;
      }

      const fileName = `${spot.id}.jpg`;
      writeFileSync(join(OUT_DIR, fileName), buffer);

      const metadata = info.extmetadata || {};
      return {
        status: 'ok',
        entry: {
          id: spot.id,
          name: spot.name,
          file: fileName,
          artist: cleanText(metadata.Artist?.value) || 'Unknown',
          license:
            cleanText(metadata.LicenseShortName?.value) ||
            cleanText(metadata.License?.value) ||
            'Unknown',
          descriptionurl:
            info.descriptionurl ||
            `https://commons.wikimedia.org/wiki/${encodeURIComponent(title)}`,
          width: usedWidth,
          bytes: buffer.length,
        },
      };
    }
  }
  return { status: 'skipped', reason: 'no-relevant-image' };
}

function escapeCell(text) {
  return text.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

const SKIP_REASONS = {
  'total-budget-exceeded': '抓取总时长预算用尽，沿用 SVG 占位图',
  'no-relevant-image': '未在 Wikimedia Commons 找到相关照片，沿用 SVG 占位图',
};

function skipReasonText(reason) {
  return SKIP_REASONS[reason] || `抓取失败（${reason}），沿用 SVG 占位图`;
}

function renderCredits(entries, skipped) {
  const lines = [
    '# 图片来源与许可',
    '',
    '> 本文件由 `scripts/fetch-photos.mjs` 依据 `src/assets/photos/credits.json` 自动生成，请勿手工编辑。',
    '',
    '实景照片抓取自 [Wikimedia Commons](https://commons.wikimedia.org/)，版权归原作者所有，按下列许可协议使用。未成功抓取的景点沿用 `src/assets/photos/<id>.svg` 自制占位图（渐变 + 景点名），可自由使用与替换。',
    '',
    `## 实景照片（${entries.length} 张）`,
    '',
  ];

  if (entries.length > 0) {
    lines.push('| 景点 | 作者 | 来源 | 许可 |', '|---|---|---|---|');
    for (const entry of entries) {
      lines.push(
        `| ${entry.name}（${entry.id}） | ${escapeCell(entry.artist)} | [Wikimedia Commons](${entry.descriptionurl}) | ${escapeCell(entry.license)} |`,
      );
    }
  } else {
    lines.push('（本轮未抓取到任何实景照片，全部使用 SVG 占位图。）');
  }
  lines.push('');

  if (skipped.length > 0) {
    lines.push('## 未使用实景照片的景点', '');
    for (const item of skipped) {
      lines.push(`- ${item.spot.name}（${item.spot.id}）：${skipReasonText(item.reason)}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

function loadPreviousEntries() {
  if (process.env.PHOTO_RESUME !== '1') return {};
  try {
    const raw = JSON.parse(readFileSync(CREDITS_JSON, 'utf8'));
    const previous = {};
    for (const entry of raw.photos || []) {
      if (entry?.file && existsSync(join(OUT_DIR, entry.file))) previous[entry.id] = entry;
    }
    return previous;
  } catch {
    return {};
  }
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const deadline = Date.now() + TOTAL_BUDGET_MS;
  const previous = loadPreviousEntries();
  const results = [];

  for (const spot of SPOTS) {
    if (previous[spot.id]) {
      console.log(`· ${spot.id} (${spot.name}) 已有实景照片，保留`);
      results.push({ spot, status: 'ok', entry: previous[spot.id] });
      continue;
    }

    console.log(`→ ${spot.id} (${spot.name})`);
    let result;
    try {
      result = await processSpot(spot, deadline);
    } catch (error) {
      result = { status: 'skipped', reason: `error: ${error.message}` };
    }

    if (result.status === 'ok') {
      console.log(`  ✓ ${result.entry.width}px ${(result.entry.bytes / 1024).toFixed(1)}KB`);
    } else {
      console.log(`  ✗ ${result.reason}`);
    }
    results.push({ spot, ...result });
  }

  const entries = results.filter((item) => item.status === 'ok').map((item) => item.entry);
  const skipped = results.filter((item) => item.status !== 'ok');

  writeFileSync(
    CREDITS_JSON,
    `${JSON.stringify({ generatedAt: new Date().toISOString(), photos: entries }, null, 2)}\n`,
    'utf8',
  );
  writeFileSync(CREDITS_MD, renderCredits(entries, skipped), 'utf8');

  const totalBytes = entries.reduce((sum, entry) => sum + entry.bytes, 0);
  console.log(
    `\n完成：成功 ${entries.length}/${SPOTS.length}，跳过 ${skipped.length}，合计 ${(totalBytes / 1024).toFixed(1)}KB`,
  );
}

main().catch((error) => {
  console.error('抓取脚本异常退出:', error);
  process.exitCode = 1;
});