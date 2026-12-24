import type { Day, Spot } from '../types';
import { CITY_CONFIG } from '../data/cityConfig';
import styles from './DaySummary.module.css';

export interface DaySummaryProps {
  day: Day;
  spots: Spot[];
}

const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

export function DaySummary({ day, spots }: DaySummaryProps) {
  const view = CITY_CONFIG[day.city];
  const dt = new Date(day.date + 'T00:00:00');
  const transfer = day.transfer;
  return (
    <section className={styles.summary}>
      <div className={styles.head}>
        <span className={styles.city} style={{ color: view.color }}>
          {view.label}
        </span>
        <h2 className={styles.date}>
          {dt.getMonth() + 1} 月 {dt.getDate()} 日 · {WEEK[dt.getDay()]}
        </h2>
        {day.badge && <span className={styles.badge}>{day.badge}</span>}
        <span className={styles.count}>{spots.length} 个景点</span>
      </div>
      {transfer && (
        <div className={styles.transfer}>
          <div className={styles.transferTitle}>
            {transfer.fromLabel} → {transfer.toLabel}
          </div>
          <div className={styles.transferSub}>
            自驾 {transfer.distanceKm} km · {transfer.durationText} · 车队 {transfer.vehicles} 辆
          </div>
          {transfer.note && <p className={styles.transferNote}>{transfer.note}</p>}
        </div>
      )}
    </section>
  );
}