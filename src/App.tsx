import { useCallback, useMemo, useState } from 'react';
import { Header } from './components/Header';
import { DateStrip } from './components/DateStrip';
import { DaySummary } from './components/DaySummary';
import { SpotList } from './components/SpotList';
import { MapPanel } from './components/MapPanel';
import { AddSpotDialog } from './components/AddSpotDialog';
import { SpotDetailDialog } from './components/SpotDetailDialog';
import { ConfirmDialog } from './components/ConfirmDialog';
import { useTripStore } from './store/tripStore';
import { sortSpotsByTime } from './data/timeline';
import type { NewSpotInput, Spot } from './types';
import styles from './App.module.css';

const NOTICE_TEXT: Record<string, string> = {
  version: '检测到旧版本本地数据，已恢复为默认行程。',
  corrupt: '本地数据校验失败，已恢复为默认行程。',
};

export default function App() {
  const meta = useTripStore((s) => s.meta);
  const days = useTripStore((s) => s.days);
  const spots = useTripStore((s) => s.spots);
  const selectedDate = useTripStore((s) => s.selectedDate);
  const selectedSpotId = useTripStore((s) => s.selectedSpotId);
  const routeMode = useTripStore((s) => s.routeMode);
  const autoResetNotice = useTripStore((s) => s.autoResetNotice);
  const selectDate = useTripStore((s) => s.selectDate);
  const selectSpot = useTripStore((s) => s.selectSpot);
  const setRouteMode = useTripStore((s) => s.setRouteMode);
  const addSpot = useTripStore((s) => s.addSpot);
  const removeSpot = useTripStore((s) => s.removeSpot);
  const resetToSeed = useTripStore((s) => s.resetToSeed);
  const dismissAutoResetNotice = useTripStore((s) => s.dismissAutoResetNotice);

  const [addOpen, setAddOpen] = useState(false);
  const [detailSpotId, setDetailSpotId] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const currentDay = useMemo(
    () => days.find((d) => d.date === selectedDate) ?? days[0],
    [days, selectedDate],
  );
  // 保持引用稳定：选中景点不应触发 marker 重建与路线重算
  const currentSpots = useMemo<Spot[]>(
    () =>
      currentDay
        ? sortSpotsByTime(currentDay.spotIds.map((id) => spots[id]).filter((x): x is Spot => Boolean(x)))
        : [],
    [currentDay, spots],
  );
  const pendingSpot = pendingDeleteId ? spots[pendingDeleteId] : null;

  const handleMarkerClick = useCallback(
    (id: string) => {
      selectSpot(id);
      setDetailSpotId(id);
      requestAnimationFrame(() => {
        document.getElementById('spot-' + id)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    },
    [selectSpot],
  );

  const handleAdd = (input: NewSpotInput) => {
    addSpot(input);
    setAddOpen(false);
  };

  const handleConfirmDelete = () => {
    if (pendingDeleteId) removeSpot(pendingDeleteId);
    setPendingDeleteId(null);
  };

  if (!currentDay) return null;

  return (
    <div className={styles.app}>
      <Header
        meta={meta}
        notice={autoResetNotice ? NOTICE_TEXT[autoResetNotice] : null}
        onReset={resetToSeed}
        onDismissNotice={dismissAutoResetNotice}
      />
      <main className={styles.layout}>
        <section className={styles.mapCol}>
          <MapPanel
            city={currentDay.city}
            spots={currentSpots}
            selectedSpotId={selectedSpotId}
            routeMode={routeMode}
            onMarkerClick={handleMarkerClick}
            onRouteModeChange={setRouteMode}
          />
        </section>
        <aside className={styles.side}>
          <DateStrip
            days={days}
            selectedDate={selectedDate}
            onSelectDate={(date) => {
              selectDate(date);
              setDetailSpotId(null);
            }}
          />
          <DaySummary day={currentDay} spots={currentSpots} />
          <SpotList
            spots={currentSpots}
            selectedSpotId={selectedSpotId}
            onSelectSpot={(id) => {
              selectSpot(id);
              setDetailSpotId(id);
            }}
            onRequestDelete={(id) => setPendingDeleteId(id)}
            onAdd={() => setAddOpen(true)}
          />
        </aside>
      </main>
      <AddSpotDialog open={addOpen} city={currentDay.city} onClose={() => setAddOpen(false)} onSubmit={handleAdd} />
      <SpotDetailDialog
        spot={detailSpotId ? spots[detailSpotId] ?? null : null}
        onClose={() => setDetailSpotId(null)}
      />
      <ConfirmDialog
        open={Boolean(pendingDeleteId)}
        title="删除这个景点？"
        description={pendingSpot ? `将从当天行程中移除「${pendingSpot.name}」，此操作会立即保存。` : undefined}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDeleteId(null)}
      />
    </div>
  );
}