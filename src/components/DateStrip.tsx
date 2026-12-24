import type { Day } from '../types';
import { CITY_COLOR } from '../data/cityConfig';
import styles from './DateStrip.module.css';

export interface DateStripProps {
  days: Day[];
  selectedDate: string;
  onSelectDate(date: string): void;
}

const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

export function DateStrip({ days, selectedDate, onSelectDate }: DateStripProps) {
  return (
    <div className={styles.strip}>
      {days.map((day) => {
        const dt = new Date(day.date + 'T00:00:00');
        const active = day.date === selectedDate;
        return (
          <button
            key={day.date}
            type="button"
            className={active ? `${styles.chip} ${styles.active}` : styles.chip}
            onClick={() => onSelectDate(day.date)}
          >
            <span className={styles.date}>
              {dt.getMonth() + 1}/{dt.getDate()}
            </span>
            <span className={styles.week}>{WEEK[dt.getDay()]}</span>
            <span className={styles.dot} style={{ background: CITY_COLOR[day.city] }} />
            {day.badge && <span className={styles.badge}>{day.badge}</span>}
          </button>
        );
      })}
    </div>
  );
}