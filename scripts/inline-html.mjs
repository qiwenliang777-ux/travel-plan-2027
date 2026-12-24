// 把 dist-single 下的 index.html 变成完全自包含的单文件，
// 并在项目根目录产出一份便于发送到手机的文件。
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const dist = resolve(root, 'dist-single');
const indexPath = resolve(dist, 'index.html');
if (!existsSync(indexPath)) {
  console.error('未找到 dist-single/index.html，请先执行 vite build --mode single');
  process.exit(1);
}

const toDiskPath = (url) => resolve(dist, decodeURI(url.replace(/^\.?\//, '')));

let html = readFileSync(indexPath, 'utf8');

html = html.replace(/<link[^>]*rel="modulepreload"[^>]*>\s*/g, '');

html = html.replace(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g, (_m, href) => {
  const css = readFileSync(toDiskPath(href), 'utf8');
  return `<style>\n${css.replace(/<\/style/gi, '<\\/style')}\n</style>`;
});

html = html.replace(/<script([^>]*?)\ssrc="([^"]+)"([^>]*)><\/script>/g, (_m, pre, src, post) => {
  const js = readFileSync(toDiskPath(src), 'utf8');
  const attrs = `${pre} ${post}`
    .replace(/\s*crossorigin\b/g, '')
    .replace(/\s*type="module"/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const open = attrs ? `<script ${attrs}>` : '<script>';
  return `${open}\n${js.replace(/<\/script/gi, '<\\/script')}\n</script>`;
});

writeFileSync(indexPath, html, 'utf8');
const outFile = resolve(root, '2027春节云南自驾行程.html');
writeFileSync(outFile, html, 'utf8');

const leftover = html.match(/(?:src|href)="\.?\/?assets\//g);
console.log('单文件已生成:', outFile);
console.log('体积:', (Buffer.byteLength(html) / 1024 / 1024).toFixed(2), 'MB');
console.log('残留外部资源引用:', leftover ? leftover.length : 0);