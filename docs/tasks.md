# 开发任务清单（AgentTeam）

| 任务 | 内容 | 写入域 | 状态 |
|---|---|---|---|
| T1 | 共享类型、城市配置、设计令牌 | src/types.ts、src/types/assets.d.ts、src/data/cityConfig.ts、src/styles/* | 已完成 |
| T2 | 种子行程与 Zustand 状态仓库 | src/data/seed.ts、src/store/tripStore.ts | 已完成 |
| T3 | 地图服务层（加载/实例/marker/POI） | src/types/amap.d.ts、src/map/{loader,mapService,markers,flyTo,poiSearch}.ts | 已完成 |
| T4 | 路线规划服务（驾车/步行/自动） | src/map/route.ts | 已完成 |
| T5 | 地图面板与控件 | src/components/MapPanel*、MapControls* | 已完成 |
| T6 | 顶栏、日期条、当天概览 | src/components/{Header,DateStrip,DaySummary}* | 已完成 |
| T7 | 卡片、列表、添加/确认对话框 | src/components/{SpotCard,SpotList,AddSpotDialog,ConfirmDialog}* | 已完成 |
| T8 | 21 景点照片与占位资源 | src/assets/photos/**、src/data/photos.ts、CREDITS.md | 已完成 |
| T9 | App 集成 | src/main.tsx、src/App.tsx、src/App.module.css | 已完成 |

> 实现说明：T1 由子代理产出，T2–T9 由主控直接实现（并行子代理会话中断无产出）。
> 偏差：`MapControls` 未单独成文件，四态路线切换与复位按钮内联在 `MapPanel.tsx` / `MapPanel.module.css`。
> 占位图：21 张为自制 SVG 占位（`scripts/gen-photos.mjs`），按 `CREDITS.md` 可替换为真实实景照。

## v2 变更任务

| 任务 | 内容 | 写入域 | 状态 |
|---|---|---|---|
| T10 | 地图 2D 平面化与图例改造 | src/data/cityConfig.ts、src/map/{mapService,flyTo}.ts、src/components/MapPanel* | 已完成 |
| T11 | 时间轴排序、时段分色路线、三餐推荐点 | src/types.ts、src/data/{seed,timeline}.ts、src/map/{route,markers}.ts、src/store/tripStore.ts、src/components/{SpotCard,SpotList,AddSpotDialog}*、src/App.tsx | 已完成 |
| T12 | 18 个景点实景照片 + 授权清单 | scripts/fetch-photos.mjs、src/data/photos.ts、src/assets/photos/**、CREDITS.md | 已完成 |

> v2 说明：路线按上午/中午/下午/晚上四时段分色（`SLOT_COLORS`）；每日景点按 `time` 起始分钟升序；新增 20 个餐食 Spot（早餐/午餐/晚餐类型）；`STORAGE_KEY` 升级为 `travelpro.trip.v2`（旧数据不兼容，首次加载使用新种子）。
> 照片来源：Wikimedia Commons，18/18 抓取成功，单图 ≤300KB，明细见 `CREDITS.md`；停车场、餐食点仍用 SVG 占位。

## 验收标准
- A1 首屏显示 2/3 昆明当天行程、地图、卡片、19人/6车，无报错
- A2 日期条 9 天齐全并含除夕/初一/转场/返程，切换联动地图
- A3 地图为 2D 平面视图（无倾斜、无楼块、不可旋转），标签显示「平面地图」
- A4 点卡片 600–1000ms 平滑定位并高亮
- A5 路线默认自动（短距步行虚线、长距驾车实线），可切驾车/步行/关闭
- A6 添加景点（POI 搜索）后入列并出现 marker
- A7 删除确认后卡片与 marker 同步移除
- A8 刷新后修改保留，恢复默认可用
- A9 375×812 单列布局无横向滚动
- A10 无 Key 时显示配置指引不白屏
- A11 存储损坏/版本不符回退种子并提示
- A12 图片懒加载、单图 ≤300KB
- A13 长途日显示里程/时长/车队信息块
- A14 当日景点按时间升序；路线按上午/中午/下午/晚上分色，图例可辨识
- A15 每天含早/中/晚推荐点，卡片显示餐食徽章与时间，可正常删除
- A16 18 个景点显示实景照片，单图 ≤300KB，CREDITS.md 有作者/来源/许可- A17 点击景点/餐饮卡片或地图 marker 弹出介绍框（照片/类型/时间/介绍），关闭后保留高亮

## v3 变更任务

| 任务 | 内容 | 写入域 | 状态 |
|---|---|---|---|
| T13 | 景点/餐饮介绍框（description 数据 + SpotDetailDialog + 点击交互） | src/types.ts、src/data/seed.ts、src/store/tripStore.ts、src/components/SpotDetailDialog*、src/components/AddSpotDialog.tsx、src/App.tsx | 已完成 |

> v3 说明：`Spot` 增加 `description` 字段，41 个景点/餐食全部补齐介绍文案；点击卡片或 marker 弹详情框，支持遮罩/×/Esc 关闭；手动添加景点也支持填写介绍。