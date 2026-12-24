export type CityKey = 'kunming' | 'jianshui';
export type RouteMode = 'auto' | 'driving' | 'walking' | 'none';
export type SpotType = '景点' | '美食' | '早餐' | '午餐' | '晚餐' | '停车' | '住宿' | '交通' | '其他';
export interface Spot { id: string; name: string; city: CityKey; lng: number; lat: number; time?: string; type?: SpotType; note?: string; description?: string; origin: 'seed' | 'user'; }
export interface TransferInfo { fromLabel: string; toLabel: string; distanceKm: number; durationText: string; vehicles: number; note?: string; }
export interface Day { date: string; city: CityKey; badge?: '除夕' | '初一' | '转场' | '返程'; transfer?: TransferInfo; spotIds: string[]; }
export interface PartyInfo { adults: number; kids: number; vehicles: number; }
export interface TripMeta { title: string; subtitle: string; startDate: string; endDate: string; homeCity: string; party: PartyInfo; }
export interface NewSpotInput { name: string; lng: number; lat: number; time?: string; type?: SpotType; note?: string; description?: string; }
export interface PoiResult { id: string; name: string; lng: number; lat: number; address?: string; }