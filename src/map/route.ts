import type { RouteMode } from '../types';

export type DaySlot = 'morning' | 'noon' | 'afternoon' | 'evening';

export const SLOT_COLORS: Record<DaySlot, string> = {
  morning: '#1E6FD9',
  noon: '#E8A33D',
  afternoon: '#7A5AF8',
  evening: '#2E3A59',
};

export const SLOT_LABELS: Record<DaySlot, string> = {
  morning: '上午',
  noon: '中午',
  afternoon: '下午',
  evening: '晚上',
};

export function slotOf(time?: string): DaySlot {
  if (!time) return 'evening';
  const match = /^(\d{1,2}):(\d{2})/.exec(time.trim());
  if (!match) return 'evening';
  const minutes = Number(match[1]) * 60 + Number(match[2]);
  if (minutes >= 5 * 60 && minutes < 12 * 60) return 'morning';
  if (minutes >= 12 * 60 && minutes < 14 * 60) return 'noon';
  if (minutes >= 14 * 60 && minutes < 18 * 60) return 'afternoon';
  return 'evening';
}

export interface RouteLeg {
  fromId: string;
  toId: string;
  mode: 'driving' | 'walking';
  distanceMeters: number | null;
  path: Array<[number, number]>;
  failed: boolean;
  slot: DaySlot;
}

export function resolveLegMode(mode: RouteMode, straightMeters: number): 'driving' | 'walking' | 'none' {
  if (mode === 'none') return 'none';
  if (mode === 'driving' || mode === 'walking') return mode;
  return straightMeters < 1500 ? 'walking' : 'driving';
}

function haversine(a: { lng: number; lat: number }, b: { lng: number; lat: number }): number {
  const R = 6371000;
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const la1 = a.lat * rad;
  const la2 = b.lat * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}

function planOne(
  kind: 'driving' | 'walking',
  from: { lng: number; lat: number },
  to: { lng: number; lat: number },
): Promise<{ path: Array<[number, number]>; distance: number | null; failed: boolean }> {
  const fallback = {
    path: [[from.lng, from.lat], [to.lng, to.lat]] as Array<[number, number]>,
    distance: null,
    failed: true,
  };
  return new Promise((resolve) => {
    const AMapNS = (window as any).AMap;
    if (!AMapNS) return resolve(fallback);
    const Router = kind === 'walking' ? AMapNS.Walking : AMapNS.Driving;
    if (!Router) return resolve(fallback);
    let router: any;
    try {
      router = new Router({ policy: 0 });
    } catch {
      return resolve(fallback);
    }
    router.search(
      [from.lng, from.lat],
      [to.lng, to.lat],
      (status: string, result: any) => {
        const route = result?.routes?.[0];
        if (status !== 'complete' || !route?.steps) return resolve(fallback);
        const path: Array<[number, number]> = [];
        route.steps.forEach((step: any) => {
          (step.path || []).forEach((p: any) => {
            const lng = typeof p.getLng === 'function' ? p.getLng() : p[0];
            const lat = typeof p.getLat === 'function' ? p.getLat() : p[1];
            path.push([lng, lat]);
          });
        });
        if (!path.length) return resolve(fallback);
        resolve({ path, distance: typeof route.distance === 'number' ? route.distance : null, failed: false });
      },
    );
  });
}

export async function planLegs(params: {
  mode: RouteMode;
  points: Array<{ id: string; lng: number; lat: number; time?: string }>;
}): Promise<RouteLeg[]> {
  const { mode, points } = params;
  if (mode === 'none' || points.length < 2) return [];
  const legs: RouteLeg[] = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const from = points[i];
    const to = points[i + 1];
    const kind = resolveLegMode(mode, haversine(from, to));
    if (kind === 'none') continue;
    const result = await planOne(kind, from, to);
    legs.push({
      fromId: from.id,
      toId: to.id,
      mode: kind,
      distanceMeters: result.distance,
      path: result.path,
      failed: result.failed,
      slot: slotOf(from.time),
    });
  }
  return legs;
}

let overlays: any[] = [];
let lastMap: any = null;

export function drawLegs(map: any, legs: RouteLeg[], fallbackColor: string): void {
  clearDrawnLegs();
  const AMapNS = (window as any).AMap;
  if (!AMapNS || !map) return;
  lastMap = map;
  overlays = legs.map((leg) => {
    const slotColor = SLOT_COLORS[leg.slot];
    const options: any = {
      path: leg.path,
      strokeColor: slotColor || fallbackColor,
      strokeWeight: leg.mode === 'driving' ? 6 : 4,
      strokeOpacity: leg.failed ? 0.45 : 0.92,
      lineJoin: 'round',
      lineCap: 'round',
      showDir: leg.mode === 'driving',
      zIndex: 60,
    };
    if (leg.mode === 'walking') options.strokeStyle = 'dashed';
    const polyline = new AMapNS.Polyline(options);
    map.add(polyline);
    return polyline;
  });
}

export function clearDrawnLegs(): void {
  if (lastMap) {
    overlays.forEach((overlay) => {
      try {
        lastMap.remove(overlay);
      } catch {
        /* ignore */
      }
    });
  }
  overlays = [];
}