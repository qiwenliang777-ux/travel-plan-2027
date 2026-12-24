import { Car, RotateCcw, Users } from 'lucide-react';
import type { TripMeta } from '../types';
import styles from './Header.module.css';

export interface HeaderProps {
  meta: TripMeta;
  notice: string | null;
  onReset(): void;
  onDismissNotice(): void;
}

export function Header({ meta, notice, onReset, onDismissNotice }: HeaderProps) {
  const total = meta.party.adults + meta.party.kids;
  return (
    <header className={styles.header}>
      <div className={styles.brand}>
        <h1 className={styles.title}>{meta.title}</h1>
        <p className={styles.subtitle}>{meta.subtitle}</p>
      </div>
      <div className={styles.meta}>
        <span className={styles.pill}>
          <Users size={15} /> {total}人（{meta.party.adults}大+{meta.party.kids}小）
        </span>
        <span className={styles.pill}>
          <Car size={15} /> 自驾 {meta.party.vehicles} 车
        </span>
        <button className={styles.reset} type="button" onClick={onReset}>
          <RotateCcw size={14} /> 恢复默认
        </button>
      </div>
      {notice && (
        <div className={styles.notice}>
          <span>{notice}</span>
          <button type="button" onClick={onDismissNotice}>
            知道了
          </button>
        </div>
      )}
    </header>
  );
}