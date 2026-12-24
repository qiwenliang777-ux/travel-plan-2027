import type { Spot } from '../types';

export interface MarkerEntry {
  id: string;
  marker: any;
  el: HTMLElement;
}

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

const MEAL_TYPES = new Set(['早餐', '午餐', '晚餐', '美食']);

export function spotColor(spot: Spot, cityColor: string): string {
  if (spot.type && MEAL_TYPES.has(spot.type)) return '#E8A33D';
  if (spot.type === '停车') return '#8A94A6';
  return cityColor;
}

export function buildMarkerContent(spot: Spot, color: string, active: boolean, order: number): HTMLElement {
  const wrap = document.createElement('div');
  wrap.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer;transition:transform .18s ease;';
  wrap.style.transform = active ? 'scale(1.12)' : 'scale(1)';
  const label = String(order).padStart(2, '0');
  const timeLineStyle = 'font-size:10px;line-height:1.1;opacity:.72;font-weight:500;';
  const timeLine = spot.time
    ? `<span style="${timeLineStyle}">${escapeHtml(spot.time)}</span>`
    : '';
  const bubbleStyle = 'display:flex;flex-direction:column;align-items:center;gap:1px;padding:3px 9px;'
    + 'border-radius:10px;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,.18);'
    + `background:${active ? color : 'rgba(255,255,255,.94)'};color:${active ? '#fff' : '#1F2328'};`;
  const nameStyle = 'font-size:12px;line-height:1.15;font-weight:600;';
  const badgeStyle = 'min-width:20px;height:20px;padding:0 5px;box-sizing:border-box;display:inline-flex;'
    + 'align-items:center;justify-content:center;border-radius:999px;color:#fff;border:2px solid #fff;'
    + 'box-shadow:0 2px 6px rgba(0,0,0,.3);font-size:11px;font-weight:700;line-height:1;';
  wrap.innerHTML = ''
    + `<span style="${bubbleStyle}">`
    + `<span style="${nameStyle}">${escapeHtml(spot.name)}</span>${timeLine}`
    + '</span>'
    + `<span style="${badgeStyle}background:${color};">${label}</span>`;
  return wrap;
}

export function applyActive(entries: MarkerEntry[], id: string | null, colorFor: (spotId: string) => string): void {
  entries.forEach((entry) => {
    const active = entry.id === id;
    entry.el.style.transform = active ? 'scale(1.14)' : 'scale(1)';
    entry.el.style.opacity = id && !active ? '0.55' : '1';
    const bubble = entry.el.firstElementChild as HTMLElement | null;
    if (bubble) {
      bubble.style.background = active ? colorFor(entry.id) : 'rgba(255,255,255,.94)';
      bubble.style.color = active ? '#fff' : '#1F2328';
    }
  });
}