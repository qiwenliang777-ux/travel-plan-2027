import type { CityKey, PoiResult, RouteMode, Spot } from '../types';
import { CITY_LABEL } from '../data/cityConfig';
import { isAmapConfigured, loadAMap } from './loader';

export async function searchPoi(keyword: string, city: CityKey): Promise<PoiResult[]> {
  const q = keyword.trim();
  if (!q || !isAmapConfigured()) return [];
  try {
    const AMapNS = await loadAMap(['AMap.PlaceSearch']);
    const place = new AMapNS.PlaceSearch({ city: CITY_LABEL[city], pageSize: 10, pageIndex: 1 });
    return await new Promise<PoiResult[]>((resolve) => {
      place.search(q, (status: string, result: any) => {
        const pois = result?.poiList?.pois;
        if (status !== 'complete' || !Array.isArray(pois)) return resolve([]);
        resolve(
          pois.map((p: any) => ({
            id: String(p.id ?? ''),
            name: String(p.name ?? ''),
            lng: p.location?.getLng?.() ?? p.location?.[0] ?? 0,
            lat: p.location?.getLat?.() ?? p.location?.[1] ?? 0,
            address: p.address ? String(p.address) : undefined,
          })),
        );
      });
    });
  } catch {
    return [];
  }
}

export function poisToSpots(city: CityKey): Spot[] {
  return [];
}

export type { RouteMode };