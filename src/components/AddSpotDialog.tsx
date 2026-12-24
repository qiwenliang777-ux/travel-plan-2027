import { useEffect, useState } from 'react';
import { Loader2, MapPin, Search } from 'lucide-react';
import type { CityKey, NewSpotInput, PoiResult, SpotType } from '../types';
import { CITY_LABEL } from '../data/cityConfig';
import { searchPoi } from '../map/poiSearch';
import styles from './AddSpotDialog.module.css';

export interface AddSpotDialogProps {
  open: boolean;
  city: CityKey;
  onClose(): void;
  onSubmit(input: NewSpotInput): void;
}

const TYPES: SpotType[] = ['景点', '美食', '早餐', '午餐', '晚餐', '停车', '住宿', '交通', '其他'];

export function AddSpotDialog({ open, city, onClose, onSubmit }: AddSpotDialogProps) {
  const [keyword, setKeyword] = useState('');
  const [results, setResults] = useState<PoiResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [name, setName] = useState('');
  const [lng, setLng] = useState('');
  const [lat, setLat] = useState('');
  const [time, setTime] = useState('');
  const [type, setType] = useState<SpotType>('景点');
  const [note, setNote] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setKeyword('');
    setResults([]);
    setName('');
    setLng('');
    setLat('');
    setTime('');
    setType('景点');
    setNote('');
    setDescription('');
    setError('');
  }, [open]);

  if (!open) return null;

  const doSearch = async () => {
    if (!keyword.trim()) return;
    setSearching(true);
    setError('');
    const list = await searchPoi(keyword, city);
    setResults(list);
    setSearching(false);
    if (list.length === 0) setError('没有搜到结果，可手动填写坐标');
  };

  const pick = (poi: PoiResult) => {
    setName(poi.name);
    setLng(poi.lng.toFixed(6));
    setLat(poi.lat.toFixed(6));
  };

  const submit = () => {
    const n = name.trim();
    const nl = Number(lng);
    const na = Number(lat);
    if (!n) {
      setError('请填写景点名称');
      return;
    }
    if (!Number.isFinite(nl) || !Number.isFinite(na)) {
      setError('经纬度必须是数字');
      return;
    }
    onSubmit({ name: n, lng: nl, lat: na, time: time || undefined, type, note: note || undefined, description: description || undefined });
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.dialog} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className={styles.head}>
          <h3 className={styles.title}>添加景点 · {CITY_LABEL[city]}</h3>
          <button type="button" className={styles.close} onClick={onClose} aria-label="关闭">
            ×
          </button>
        </div>

        <div className={styles.searchRow}>
          <input
            className={styles.input}
            placeholder="搜索地点，如：朱家花园"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && doSearch()}
          />
          <button type="button" className={styles.searchBtn} onClick={doSearch} disabled={searching}>
            {searching ? <Loader2 size={15} className={styles.spin} /> : <Search size={15} />}
            搜索
          </button>
        </div>

        {results.length > 0 && (
          <ul className={styles.results}>
            {results.map((poi) => (
              <li key={poi.id}>
                <button type="button" className={styles.result} onClick={() => pick(poi)}>
                  <MapPin size={14} />
                  <span>{poi.name}</span>
                  {poi.address && <em>{poi.address}</em>}
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className={styles.form}>
          <label className={styles.field}>
            <span>名称</span>
            <input className={styles.input} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <div className={styles.grid2}>
            <label className={styles.field}>
              <span>经度</span>
              <input className={styles.input} value={lng} onChange={(e) => setLng(e.target.value)} />
            </label>
            <label className={styles.field}>
              <span>纬度</span>
              <input className={styles.input} value={lat} onChange={(e) => setLat(e.target.value)} />
            </label>
          </div>
          <div className={styles.grid2}>
            <label className={styles.field}>
              <span>时间段</span>
              <input
                className={styles.input}
                placeholder="09:00-10:30"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </label>
            <label className={styles.field}>
              <span>类型</span>
              <select className={styles.input} value={type} onChange={(e) => setType(e.target.value as SpotType)}>
                {TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className={styles.field}>
            <span>备注</span>
            <input className={styles.input} value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <label className={styles.field}>
            <span>介绍</span>
            <textarea
              className={styles.input}
              rows={3}
              placeholder="补充介绍文案，如特色、注意事项"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>
        </div>

        {error && <div className={styles.error}>{error}</div>}

        <div className={styles.actions}>
          <button type="button" className={styles.cancel} onClick={onClose}>
            取消
          </button>
          <button type="button" className={styles.submit} onClick={submit}>
            保存到当天
          </button>
        </div>
      </div>
    </div>
  );
}