# 昆明 · 建水 2027 春节自驾旅行规划站 — 方案

> 权威技术细节见 `.codeartsdoer/plans/travel-planner/design.md`；任务见同目录 `task.md`。

## 行程
2027-02-03 成都 → 昆明（830km/约10.5h），昆明 4 晚（2/5 除夕、2/6 初一），2/7 昆明 → 建水（220km/约3h），建水 4 晚，2/11 建水 → 成都（1030km/约12h）。19 人（15 大人 + 4 小朋友），自驾 6 车。

## 第一版范围
- 9 天日期切换，标注除夕/初一/转场/返程
- 高德 3D 地图（昆明楼块，建水降级），拖拽/缩放/旋转
- 点卡片平滑飞行定位 + marker 高亮
- 路线：自动（<1.5km 步行虚线，其余驾车实线）、驾车、步行、关闭
- 添加景点（高德 POI 搜索/手填坐标）、删除确认
- localStorage 持久化 + 恢复默认
- 桌面双栏、<900px 单列

## 不做
拖拽排序、跨天移动、行程播放、后端账号、分享导出、费用、天气、AI。

## 技术
Vite 5 + React 18 + TS（strict）+ Zustand persist + 高德 JSAPI 2.0（@amap/amap-jsapi-loader）+ CSS Modules + lucide-react。纯前端，无后端。

## 运行
```bash
npm install
npm run dev
```
高德 Key 写入 `.env.local`（`VITE_AMAP_KEY`、`VITE_AMAP_SECURITY_CODE`）。

## 验收
见 `docs/tasks.md` 末尾 A1–A13。