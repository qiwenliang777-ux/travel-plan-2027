import { useEffect } from 'react';
import { Utensils } from 'lucide-react';
import type { Spot } from '../types';
import { CITY_COLOR } from '../data/cityConfig';
import { SPOT_DETAILS } from '../data/spotDetails';
import { photoFor } from '../data/photos';
import styles from './SpotDetailDialog.module.css';

export interface SpotDetailDialogProps {
  spot: Spot | null;
  onClose(): void;
}

const MEAL_TYPES = new Set(['早餐', '午餐', '晚餐', '美食']);

function paragraphsFor(spot: Spot): string[] {
  const detailed = SPOT_DETAILS[spot.id];
  if (detailed && detailed.length > 0) return detailed;
  if (spot.description) return [spot.description];
  if (spot.note) return [spot.note];
  return ['暂无介绍'];
}

export function SpotDetailDialog({ spot, onClose }: SpotDetailDialogProps) {
  useEffect(() => {
    if (!spot) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [spot, onClose]);

  if (!spot) return null;

  const photo = photoFor(spot.id);
  const color = CITY_COLOR[spot.city];
  const paragraphs = paragraphsFor(spot);

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.dialog} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div
          className={styles.photo}
          style={photo ? undefined : { background: `linear-gradient(135deg, ${color}, ${color}99)` }}
        >
          {photo ? (
            <img src={photo} alt={spot.name} />
          ) : (
            <span className={styles.placeholder}>{spot.name}</span>
          )}
        </div>
        <button type="button" className={styles.close} onClick={onClose} aria-label="关闭">
          ×
        </button>
        <div className={styles.body}>
          {spot.type &&
            (MEAL_TYPES.has(spot.type) ? (
              <span className={styles.meal}>
                <Utensils size={11} />
                {spot.type}
              </span>
            ) : (
              <span className={styles.type}>{spot.type}</span>
            ))}
          <h3 className={styles.name}>{spot.name}</h3>
          {spot.time && <div className={styles.time}>{spot.time}</div>}
          <div className={styles.scroll}>
            {paragraphs.map((paragraph, index) => (
              <p key={index} className={styles.desc}>
                {paragraph}
              </p>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}