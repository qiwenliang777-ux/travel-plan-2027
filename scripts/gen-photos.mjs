import { mkdirSync, writeFileSync } from 'node:fs';

const spots = [
  ['k-park-cuihu', '翠湖停车场', 'kunming'],
  ['k-cuihu', '翠湖公园', 'kunming'],
  ['k-jiangwutang', '云南陆军讲武堂', 'kunming'],
  ['k-nanping', '南屏街步行街', 'kunming'],
  ['k-jinma', '金马碧鸡坊', 'kunming'],
  ['k-park-dounan', '斗南花市停车场', 'kunming'],
  ['k-dounan', '斗南花市', 'kunming'],
  ['k-yuantong', '圆通寺', 'kunming'],
  ['k-haigeng', '海埂大坝', 'kunming'],
  ['k-xishan', '西山龙门', 'kunming'],
  ['j-park-gucheng', '建水古城停车场', 'jianshui'],
  ['j-zhujia', '朱家花园', 'jianshui'],
  ['j-chaoyang', '朝阳楼', 'jianshui'],
  ['j-zitao', '紫陶街', 'jianshui'],
  ['j-wenmiao', '建水文庙', 'jianshui'],
  ['j-linanfu', '临安府署', 'jianshui'],
  ['j-shuanglong', '双龙桥', 'jianshui'],
  ['j-tuanshan', '团山民居', 'jianshui'],
  ['j-train', '临安站(米轨小火车)', 'jianshui'],
  ['j-yanzidong', '燕子洞', 'jianshui'],
  ['j-linanlu', '建水古城临安路', 'jianshui'],
];

const palette = {
  kunming: [
    ['#1E6FD9', '#7FB0F2'],
    ['#2C6E8F', '#8CC4DC'],
    ['#3A5FCD', '#9BB4F7'],
  ],
  jianshui: [
    ['#E2723A', '#F2B287'],
    ['#B85C2E', '#E8A177'],
    ['#C4501B', '#EC9A6B'],
  ],
};

mkdirSync('src/assets/photos', { recursive: true });

spots.forEach(([id, name, city], i) => {
  const [a, b] = palette[city][i % 3];
  const cx = 70 + ((i * 53) % 420);
  const cy = 60 + ((i * 29) % 70);
  const r = 26 + (i % 4) * 9;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" role="img" aria-label="${name}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>
    <radialGradient id="r" cx="82%" cy="8%" r="62%"><stop offset="0" stop-color="#ffffff" stop-opacity=".32"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="640" height="360" fill="url(#g)"/>
  <rect width="640" height="360" fill="url(#r)"/>
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="#ffffff" fill-opacity=".16"/>
  <circle cx="${cx + 46}" cy="${cy + 34}" r="${Math.max(10, r - 16)}" fill="#ffffff" fill-opacity=".10"/>
  <path d="M0 302 C120 244 220 342 340 282 S540 252 640 302 L640 360 L0 360 Z" fill="#000000" fill-opacity=".12"/>
  <text x="40" y="292" fill="#ffffff" font-size="36" font-family="PingFang SC,Microsoft YaHei,sans-serif" font-weight="700">${name}</text>
  <text x="40" y="322" fill="#ffffff" fill-opacity=".82" font-size="15" font-family="PingFang SC,Microsoft YaHei,sans-serif" letter-spacing="2">${city === 'kunming' ? '昆明' : '建水'} · 2027 春节</text>
</svg>
`;
  writeFileSync(`src/assets/photos/${id}.svg`, svg, 'utf8');
});

console.log('generated', spots.length, 'photos');