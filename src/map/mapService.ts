import type { CityKey, RouteMode, Spot } from '../types';
import { CITY_COLOR, CITY_CONFIG } from '../data/cityConfig';
import { isAmapConfigured, loadAMap } from './loader';
import { flyTo } from './flyTo';
import { applyActive, buildMarkerContent, spotColor, type MarkerEntry } from './markers';
import { planLegs, drawLegs, clearDrawnLegs } from './route';

const PLUGINS = ['AMap.Driving', 'AMap.Walking', 'AMap.PlaceSearch'];

export type MapStatus =
  | { state: 'idle' }
  | { state: 'ready' }
  | { state: 'error'; reason: 'no-key' | 'sdk-error' };

export interface MapInitCallbacks {
  onMarkerClick?: (id: string) => void;
  onStatusChange?: (status: MapStatus) => void;
}

let map: any = null;
let AMapNS: any = null;
let status: MapStatus = { state: 'idle' };
let markers: MarkerEntry[] = [];
let renderedSpots: Spot[] = [];
let callbacks: MapInitCallbacks = {};
let routeSeq = 0;

function setStatus(next: MapStatus) {
  status = next;
  callbacks.onStatusChange?.(next);
}

export function getMapStatus(): MapStatus {
  return status;
}

export async function initMap(container: HTMLElement, cb: MapInitCallbacks): Promise<MapStatus> {
  callbacks = cb;
  destroyMap();
  if (!isAmapConfigured()) {
    setStatus({ state: 'error', reason: 'no-key' });
    return status;
  }
  try {
    AMapNS = await loadAMap(PLUGINS);
    map = new AMapNS.Map(container, {
      viewMode: '2D',
      mapStyle: 'amap://styles/whitesmoke',
      zoom: 12.4,
      center: [102.712251, 25.040609],
      pitch: 0,
      rotateEnable: false,
      pitchEnable: false,
      resizeEnable: true,
    });
    setStatus({ state: 'ready' });
    return status;
  } catch {
    map = null;
    setStatus({ state: 'error', reason: 'sdk-error' });
    return status;
  }
}

export function destroyMap(): void {
  clearRoute();
  if (map) {
    try {
      map.clearMap();
      map.destroy();
    } catch {
      /* ignore */
    }
  }
  map = null;
  AMapNS = null;
  markers = [];
  renderedSpots = [];
  setStatus({ state: 'idle' });
}

export function focusCity(city: CityKey): void {
  if (!map) return;
  const view = CITY_CONFIG[city];
  flyTo(map, view.center, view.zoom, view.pitch);
}

function clearMarkers(): void {
  markers.forEach((entry) => {
    try {
      map?.remove(entry.marker);
    } catch {
      /* ignore */
    }
  });
  markers = [];
}

export function renderMarkers(spots: Spot[], selectedSpotId: string | null): void {
  if (!map || !AMapNS) return;
  clearMarkers();
  renderedSpots = spots;
  markers = spots.map((spot, index) => {
    const active = spot.id === selectedSpotId;
    const el = buildMarkerContent(spot, spotColor(spot, CITY_COLOR[spot.city]), active, index + 1);
    const marker = new AMapNS.Marker({
      position: [spot.lng, spot.lat],
      content: el,
      anchor: 'bottom-center',
      offset: new AMapNS.Pixel(0, 8),
      zIndex: active ? 120 : 100,
    });
    marker.on('click', () => callbacks.onMarkerClick?.(spot.id));
    map.add(marker);
    return { id: spot.id, marker, el };
  });
}

export function highlightSpot(spotId: string | null): void {
  const colorFor = (id: string) => {
    const spot = renderedSpots.find((s) => s.id === id);
    return spot ? spotColor(spot, CITY_COLOR[spot.city]) : CITY_COLOR.kunming;
  };
  applyActive(markers, spotId, colorFor);
}

export function applyRoute(params: { mode: RouteMode; spots: Spot[] }): void {
  const seq = ++routeSeq;
  if (!map) return;
  if (params.mode === 'none' || params.spots.length < 2) {
    clearRoute();
    return;
  }
  const city = params.spots[0].city;
  planLegs({
    mode: params.mode,
    points: params.spots.map((s) => ({ id: s.id, lng: s.lng, lat: s.lat, time: s.time })),
  })
    .then((legs) => {
      if (seq !== routeSeq || !map) return;
      drawLegs(map, legs, CITY_COLOR[city]);
    })
    .catch(() => {
      /* ignore route errors */
    });
}

export function clearRoute(): void {
  routeSeq += 1;
  clearDrawnLegs();
}