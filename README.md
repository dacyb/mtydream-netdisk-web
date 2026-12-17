# mtydream 共享云盘 · 前端页面

轻量化自建网盘的纯前端静态页面（HTML/CSS/原生 JS），版本 **V2.2.2**。

## 客户端

桌面端壳工程见 [`client/`](./client/)，Android APK 与 Windows 便携包在 **Releases** 页面下载。

## 包含页面

| 文件 | 说明 |
| --- | --- |
| `index.html` | 网盘主页（文件列表 / 分享 / 我的分享 / 通知） |
| `login.html` | 登录 |
| `register.html` | 注册 |
| `forgot.html` | 找回账号 |
| `about.html` | 关于我们 |
| `privacy.html` | 隐私协议 |
| `useragreement.html` | 用户协议 |
| `favicon.ico/png/svg` | 站点图标 |

## 说明

- 本仓库仅为**前端展示层**，不含后端接口、人机验证适配层与配置文件。
- 页面调用的后端接口（`api_auth.php` / `api_file.php` / `api_share.php` / `api_admin.php` / `download.php`）、分享落地页（`view2.php`）、验证适配层（`captcha.js`）及密钥配置均在**私有后端仓库**中，未随本仓库公开。
- 单独部署本仓库页面无法独立运行，需配合私有后端仓库一起上线。

## 技术栈

原生 HTML / CSS / JavaScript，无构建步骤，无前端框架依赖。
