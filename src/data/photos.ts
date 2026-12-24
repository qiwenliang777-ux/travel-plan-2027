type UrlMap = Record<string, string>;

// 使用默认导入（而非 ?url），以便在单文件构建时按 assetsInlineLimit 内联为 base64。
const jpgModules = (import.meta as any).glob('../assets/photos/*.jpg', {
  eager: true,
  import: 'default',
}) as UrlMap;

const svgModules = (import.meta as any).glob('../assets/photos/*.svg', {
  eager: true,
  import: 'default',
}) as UrlMap;

export const PHOTO_MAP: UrlMap = {};

function collect(modules: UrlMap, ext: string): void {
  const suffix = new RegExp(`\\.${ext}$`);
  for (const [path, url] of Object.entries(modules)) {
    const id = path.split('/').pop()!.replace(suffix, '');
    PHOTO_MAP[id] = url;
  }
}

// SVG 占位先入表、JPG 实景后入表覆盖同 id，实现「有照片用照片，否则回退占位」。
collect(svgModules, 'svg');
collect(jpgModules, 'jpg');

export function photoFor(spotId: string): string | undefined {
  return PHOTO_MAP[spotId];
}