import AMapLoader from '@amap/amap-jsapi-loader';

function env(): Record<string, string | undefined> {
  return ((import.meta as unknown as { env?: Record<string, string> }).env || {}) as Record<string, string | undefined>;
}

export function isAmapConfigured(): boolean {
  const e = env();
  return Boolean(e.VITE_AMAP_KEY && e.VITE_AMAP_SECURITY_CODE);
}

export async function loadAMap(plugins: string[]): Promise<any> {
  const e = env();
  const key = e.VITE_AMAP_KEY;
  const securityJsCode = e.VITE_AMAP_SECURITY_CODE;
  if (!key || !securityJsCode) throw new Error('AMAP_NOT_CONFIGURED');
  window._AMapSecurityConfig = { securityJsCode };
  return AMapLoader.load({ key, version: '2.0', plugins });
}