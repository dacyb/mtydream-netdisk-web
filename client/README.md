# mtydream 共享云盘 · 客户端

mtydream 共享云盘的桌面端壳工程，前端与网页版、安卓端共用同一套页面。

## 目录

- `electron/` — Windows 桌面端（Electron 壳）
  - `src/main.js` — 窗口、托盘、外链跳转逻辑
  - `app/` — 打包进客户端的前端页面副本
  - `package.json` — 依赖与打包配置

## 下载成品

Android APK 与 Windows 便携包请在仓库 **Releases** 页面下载，对应版本号见 Release 标签（如 `v2.2.2`）。

## 本地构建（Windows 包）

前置：Node.js 20+。

```bash
cd electron
npm install
npm run build:win
```

产物在 `electron/dist/`，为 Windows 便携 zip，解压后双击 `.exe` 运行。

## 说明

- 客户端通过本地壳加载线上前端，数据与文件存储在服务端。
- 托盘常驻：点关闭按钮收进托盘，托盘菜单可显示主窗口或退出。
- 文件夹自动同步、断点续传、后台下载通知等原生能力为预留降级项，后续版本逐步接入。
- 本仓库仅公开客户端壳与公开前端；服务端内部实现、后台配置、用户数据不在此公开。

## 版本

当前客户端版本：`2.2.2`
