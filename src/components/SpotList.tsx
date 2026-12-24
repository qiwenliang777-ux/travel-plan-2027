import { Plus } from 'lucide-react';
import type { Spot } from '../types';
import { SpotCard } from './SpotCard';
import styles from './SpotList.module.css';

export interface SpotListProps {
  spots: Spot[];
  selectedSpotId: string | null;
  onSelectSpot(id: string): void;
  onRequestDelete(id: string): void;
  onAdd(): void;
}

export function SpotList({ spots, selectedSpotId, onSelectSpot, onRequestDelete, onAdd }: SpotListProps) {
  return (
    <section className={styles.wrapper}>
      <div className={styles.list}>
        {spots.length === 0 ? (
          <div className={styles.empty}>今天还没有景点，点下方按钮添加。</div>
        ) : (
          spots.map((spot, i) => (
            <SpotCard
              key={spot.id}
              spot={spot}
              index={i}
              selected={spot.id === selectedSpotId}
              onSelect={() => onSelectSpot(spot.id)}
              onRequestDelete={() => onRequestDelete(spot.id)}
            />
          ))
        )}
      </div>
      <button type="button" className={styles.add} onClick={onAdd}>
        <Plus size={16} /> 添加景点
      </button>
    </section>
  );
}