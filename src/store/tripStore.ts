import { create } from 'zustand';
import type { Day, NewSpotInput, RouteMode, Spot, TripMeta } from '../types';
import { SEED_DAYS, SEED_SPOTS, TRIP_META } from '../data/seed';

const STORAGE_KEY = 'travelpro.trip.v2';

interface PersistShape {
  version: number;
  data: { meta: TripMeta; spots: Record<string, Spot>; days: Day[]; selectedDate: string; routeMode: RouteMode };
}

export interface TripStore {
  meta: TripMeta;
  spots: Record<string, Spot>;
  days: Day[];
  selectedDate: string;
  selectedSpotId: string | null;
  routeMode: RouteMode;
  autoResetNotice: 'version' | 'corrupt' | null;
  selectDate(date: string): void;
  selectSpot(id: string | null): void;
  setRouteMode(mode: RouteMode): void;
  addSpot(input: NewSpotInput): Spot;
  removeSpot(id: string): void;
  resetToSeed(): void;
  dismissAutoResetNotice(): void;
}

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

function seedState() {
  return {
    meta: clone(TRIP_META),
    spots: clone(SEED_SPOTS),
    days: clone(SEED_DAYS),
    selectedDate: SEED_DAYS[0].date,
    selectedSpotId: null as string | null,
    routeMode: 'auto' as RouteMode,
  };
}

function loadInitial(): { state: ReturnType<typeof seedState>; notice: 'version' | 'corrupt' | null } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { state: seedState(), notice: null };
    const parsed = JSON.parse(raw) as Partial<PersistShape>;
    if (!parsed || parsed.version !== 2) return { state: seedState(), notice: 'version' };
    const data = parsed.data;
    if (!data || !data.meta || !data.spots || !Array.isArray(data.days) || data.days.length !== 9) {
      return { state: seedState(), notice: 'corrupt' };
    }
    const ok = data.days.every(
      (d) => Array.isArray(d.spotIds) && d.spotIds.every((id) => Boolean(data.spots[id])),
    );
    if (!ok) return { state: seedState(), notice: 'corrupt' };
    const merged: Record<string, Spot> = { ...data.spots };
    for (const [id, seedSpot] of Object.entries(SEED_SPOTS)) {
      if (merged[id]?.origin === 'seed') merged[id] = clone(seedSpot);
    }
    return {
      state: {
        meta: data.meta,
        spots: merged,
        days: data.days,
        selectedDate: data.selectedDate || data.days[0].date,
        selectedSpotId: null,
        routeMode: data.routeMode || 'auto',
      },
      notice: null,
    };
  } catch {
    // 区分「数据损坏」与「本地存储不可用」（如 file:// 下被浏览器禁用），后者不打扰用户
    let readable = true;
    try {
      localStorage.getItem(STORAGE_KEY);
    } catch {
      readable = false;
    }
    return { state: seedState(), notice: readable ? 'corrupt' : null };
  }
}

function persistState(s: TripStore) {
  try {
    const payload: PersistShape = {
      version: 2,
      data: { meta: s.meta, spots: s.spots, days: s.days, selectedDate: s.selectedDate, routeMode: s.routeMode },
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    /* storage unavailable: keep in-memory */
  }
}

const initial = loadInitial();

export const useTripStore = create<TripStore>((set, get) => ({
  ...initial.state,
  autoResetNotice: initial.notice,
  selectDate: (date) => {
    set({ selectedDate: date, selectedSpotId: null });
    persistState(get());
  },
  selectSpot: (id) => set({ selectedSpotId: id }),
  setRouteMode: (mode) => {
    set({ routeMode: mode });
    persistState(get());
  },
  addSpot: (input) => {
    const state = get();
    const day = state.days.find((d) => d.date === state.selectedDate);
    if (!day) throw new Error('DAY_NOT_FOUND');
    const id = 'u-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
    const spot: Spot = {
      id,
      name: input.name.trim(),
      city: day.city,
      lng: input.lng,
      lat: input.lat,
      time: input.time,
      type: input.type || '其他',
      note: input.note,
      description: input.description,
      origin: 'user',
    };
    const spots = { ...state.spots, [id]: spot };
    const days = state.days.map((d) => (d.date === state.selectedDate ? { ...d, spotIds: [...d.spotIds, id] } : d));
    set({ spots, days });
    persistState(get());
    return spot;
  },
  removeSpot: (id) => {
    const state = get();
    if (!state.spots[id]) return;
    const spots = { ...state.spots };
    delete spots[id];
    const days = state.days.map((d) => ({ ...d, spotIds: d.spotIds.filter((x) => x !== id) }));
    set({ spots, days, selectedSpotId: state.selectedSpotId === id ? null : state.selectedSpotId });
    persistState(get());
  },
  resetToSeed: () => {
    set({ ...seedState(), autoResetNotice: null });
    persistState(get());
  },
  dismissAutoResetNotice: () => set({ autoResetNotice: null }),
}));

export function getDayOf(date: string): Day | undefined {
  return useTripStore.getState().days.find((d) => d.date === date);
}

export function getSpotsOf(date: string): Spot[] {
  const s = useTripStore.getState();
  const day = s.days.find((d) => d.date === date);
  if (!day) return [];
  return day.spotIds.map((id) => s.spots[id]).filter((x): x is Spot => Boolean(x));
}