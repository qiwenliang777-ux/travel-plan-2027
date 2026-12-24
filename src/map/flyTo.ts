/** 平滑飞行：对 center / zoom 做缓动插值，约 750ms。地图为 2D 平面视图，不再插值俯仰。 */
export function flyTo(
  map: any,
  center: [number, number],
  zoom: number,
  _pitch: number,
  duration = 750,
): void {
  if (!map) return;
  const startCenter = map.getCenter();
  const startLng = startCenter.getLng();
  const startLat = startCenter.getLat();
  const startZoom = map.getZoom();
  const t0 = performance.now();
  const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  const step = (now: number) => {
    const t = Math.min(1, (now - t0) / duration);
    const k = ease(t);
    const lng = startLng + (center[0] - startLng) * k;
    const lat = startLat + (center[1] - startLat) * k;
    map.setZoomAndCenter(startZoom + (zoom - startZoom) * k, [lng, lat], true);
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}