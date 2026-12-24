import type { CityKey } from '../types';

export interface CityView { label: string; color: string; center: [number, number]; zoom: number; pitch: number; buildings: boolean; }

export const CITY_CONFIG: Record<CityKey, CityView> = {
  kunming: { label: '昆明', color: '#1E6FD9', center: [102.712251, 25.040609], zoom: 12.4, pitch: 0, buildings: false },
  jianshui: { label: '建水', color: '#E2723A', center: [102.826111, 23.634], zoom: 13.2, pitch: 0, buildings: false },
};

export const CITY_LABEL: Record<CityKey, string> = { kunming: '昆明', jianshui: '建水' };

export const CITY_COLOR: Record<CityKey, string> = { kunming: '#1E6FD9', jianshui: '#E2723A' };

const EARTH_RADIUS_METERS = 6371000;

export function straightDistanceMeters(a: { lng: number; lat: number }, b: { lng: number; lat: number }): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return Math.round(EARTH_RADIUS_METERS * c);
}