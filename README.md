# 昆明 · 建水 2027 春节自驾旅行规划

自用的单页旅行规划站：地图为主、按天查看、可增删景点、刷新保留。

## 运行

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # 产物在 dist/
```

## 配置高德地图 Key（必需）

1. 打开 https://console.amap.com/dev/key/app ，注册并创建应用。
2. 添加 Key，服务平台选择「Web端(JS API)」。
3. 复制 `.env.example` 为 `.env.local`，填入：

```
VITE_AMAP_KEY=你的Key
VITE_AMAP_SECURITY_CODE=你的安全密钥
```

4. 重启 `npm run dev`。

> Key 在前端可见，属于正常现象。请在高德控制台绑定域名白名单并关注免费额度（个人开发者每日 30 万次）。不要提交 `.env.local`。

未配置 Key 时页面仍可浏览行程，地图区会显示配置指引。

## 照片

景点照片位于 `src/assets/photos/`，由 `src/data/photos.ts` 映射。替换同名文件即可换成你自己的照片。来源与许可见 `CREDITS.md`。

## 行程

2027-02-03 至 2027-02-11，昆明（含除夕、初一）→ 建水 → 返回。19 人（15 大人 + 4 小朋友），自驾 6 车。

## 后续版本

拖拽排序、跨天移动、行程播放、天气、费用记账。