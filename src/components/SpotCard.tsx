import { Trash2, Utensils } from 'lucide-react';
import type { Spot } from '../types';
import { CITY_COLOR } from '../data/cityConfig';
import { photoFor } from '../data/photos';
import styles from './SpotCard.module.css';

const MEAL_TYPES = new Set(['早餐', '午餐', '晚餐']);

export interface SpotCardProps {
  spot: Spot;
  index: number;
  selected: boolean;
  onSelect(): void;
  onRequestDelete(): void;
}

export function SpotCard({ spot, index, selected, onSelect, onRequestDelete }: SpotCardProps) {
  const photo = photoFor(spot.id);
  const color = CITY_COLOR[spot.city];
  return (
    <article
      id={'spot-' + spot.id}
      className={selected ? `${styles.card} ${styles.selected}` : styles.card}
      onClick={onSelect}
      style={selected ? { borderColor: color } : undefined}
    >
      <div
        className={styles.thumb}
        style={photo ? undefined : { background: `linear-gradient(135deg, ${color}, ${color}99)` }}
      >
        {photo ? <img src={photo} alt={spot.name} loading="lazy" /> : <span className={styles.placeholder}>{spot.name}</span>}
        <span className={styles.index} style={{ background: color }}>
          {String(index + 1).padStart(2, '0')}
        </span>
      </div>
      <div className={styles.body}>
        <div className={styles.row}>
          <h3 className={styles.name}>{spot.name}</h3>
          <button
            type="button"
            className={styles.delete}
            aria-label={`删除 ${spot.name}`}
            onClick={(e) => {
              e.stopPropagation();
              onRequestDelete();
            }}
          >
            <Trash2 size={14} />
          </button>
        </div>
        <div className={styles.meta}>
          {spot.time && <span className={styles.time}>{spot.time}</span>}
          {spot.type &&
            (MEAL_TYPES.has(spot.type) ? (
              <span className={styles.meal}>
                <Utensils size={11} />
                {spot.type}
              </span>
            ) : (
              <span className={styles.type}>{spot.type}</span>
            ))}
        </div>
        {spot.note && <p className={styles.note}>{spot.note}</p>}
      </div>
    </article>
  );
}