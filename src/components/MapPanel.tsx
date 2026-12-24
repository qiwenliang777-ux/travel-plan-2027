import { useEffect, useMemo, useRef, useState } from 'react';
import { Compass, RotateCcw } from 'lucide-react';
import type { CityKey, RouteMode, Spot } from '../types';
import { CITY_LABEL } from '../data/cityConfig';
import {
  applyRoute,
  destroyMap,
  focusCity,
  getMapStatus,
  highlightSpot,
  initMap,
  renderMarkers,
  type MapStatus,
} from '../map/mapService';
import { SLOT_COLORS, SLOT_LABELS, type DaySlot } from '../map/route';
import styles from './MapPanel.module.css';

export interface MapPanelProps {
  city: CityKey;
  spots: Spot[];
  selectedSpotId: string | null;
  routeMode: RouteMode;
  onMarkerClick(id: string): void;
  onRouteModeChange(mode: RouteMode): void;
}

const MODES: Array<{ value: RouteMode; label: string }> = [
  { value: 'auto', label: '自动' },
  { value: 'driving', label: '驾车' },
  { value: 'walking', label: '步行' },
  { value: 'none', label: '关闭' },
];

const SLOT_ORDER: DaySlot[] = ['morning', 'noon', 'afternoon', 'evening'];
const MEAL_COLOR = '#E8A33D';

export function MapPanel({ city, spots, selectedSpotId, routeMode, onMarkerClick, onRouteModeChange }: MapPanelProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<MapStatus>(getMapStatus());
  const markerClickRef = useRef(onMarkerClick);
  markerClickRef.current = onMarkerClick;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let alive = true;
    initMap(el, {
      onMarkerClick: (id) => markerClickRef.current(id),
      onStatusChange: (s) => {
        if (alive) setStatus(s);
      },
    }).then((s) => {
      if (alive) setStatus(s);
    });
    return () => {
      alive = false;
      destroyMap();
    };
  }, []);

  const ready = status.state === 'ready';

  useEffect(() => {
    if (ready) focusCity(city);
  }, [ready, city]);

  useEffect(() => {
    if (ready) renderMarkers(spots, selectedSpotId);
    // selectedSpotId 的变化由下方 highlightSpot 处理，不重建 marker
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, spots]);

  useEffect(() => {
    if (ready) highlightSpot(selectedSpotId);
  }, [ready, selectedSpotId]);

  useEffect(() => {
    if (ready) applyRoute({ mode: routeMode, spots });
  }, [ready, routeMode, spots]);

  const legend = useMemo(
    () => [
      ...SLOT_ORDER.map((slot) => ({ color: SLOT_COLORS[slot], text: SLOT_LABELS[slot] })),
      { color: MEAL_COLOR, text: '餐食' },
    ],
    [],
  );

  return (
    <div className={styles.panel}>
      <div ref={containerRef} className={styles.map} />
      <div className={styles.topLeft}>
        <span className={styles.cityTag}>{CITY_LABEL[city]} · 平面地图</span>
      </div>
      <div className={styles.controls}>
        <div className={styles.modes}>
          {MODES.map((m) => (
            <button
              key={m.value}
              type="button"
              className={m.value === routeMode ? `${styles.mode} ${styles.modeActive}` : styles.mode}
              onClick={() => onRouteModeChange(m.value)}
            >
              {m.label}
            </button>
          ))}
        </div>
        <button type="button" className={styles.iconBtn} onClick={() => focusCity(city)} title="复位视角">
          <RotateCcw size={15} />
        </button>
      </div>
      <div className={styles.legend}>
        {legend.map((l) => (
          <span key={l.text} className={styles.legendItem}>
            <i style={{ background: l.color }} />
            {l.text}
          </span>
        ))}
        <span className={styles.legendHint}>
          <Compass size={12} /> 拖拽移动 · 滚轮缩放
        </span>
      </div>
      {status.state === 'error' && (
        <div className={styles.errorCard}>
          <h3>地图未加载</h3>
          <p>
            {status.reason === 'no-key'
              ? '未检测到高德 Key。请把 .env.example 复制为 .env.local 并填写 VITE_AMAP_KEY 与 VITE_AMAP_SECURITY_CODE，然后重启 npm run dev。'
              : '高德 SDK 加载失败，请检查网络或 Key 配置。'}
          </p>
          <a href="https://console.amap.com/dev/key/app" target="_blank" rel="noreferrer">
            前往高德控制台申请 Key
          </a>
        </div>
      )}
    </div>
  );
}