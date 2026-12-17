// 原生环境探测 + 接口基址拦截 + 统一原生桥接
(function () {
  const API = window.APP_CONFIG.apiBase;

  // ---- 环境探测 ----
  const isTauri = !!(window.__TAURI__ && window.__TAURI__.core);
  const isCapacitor = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());

  window.Env = {
    tauri: isTauri,
    capacitor: isCapacitor,
    native: isTauri || isCapacitor,
    platform: isTauri ? 'desktop' : (isCapacitor ? 'android' : 'web')
  };

  // ---- 接口相对路径拦截：本地副本里的相对请求指向线上后端 ----
  const RELATIVE_API = /^(api_[\w-]+\.php|download\.php|view\.php|view2\.php|share\.php)(\?|$)/;

  function resolveUrl(url) {
    if (typeof url !== 'string') return url;
    if (/^https?:\/\//.test(url)) return url;
    if (url.startsWith('/') || url.startsWith('data:') || url.startsWith('blob:')) return url;
    const clean = url.split('#')[0];
    if (RELATIVE_API.test(clean)) return API + '/' + url;
    return url;
  }

  const _fetch = window.fetch.bind(window);

  function injectDeviceType(input, options) {
    let body = (options && options.body) || (input && input.body);
    if (typeof body !== 'string') return;
    if (!body.includes('act=login') && !body.includes('action=login')) return;

    const params = new URLSearchParams(body);
    if (!params.get('device_type')) {
      params.set('device_type', Prefs.get().deviceType || 'private');
    }
    body = params.toString();

    if (options) { options.body = body; return [input, options]; }
    return [input, { method: 'POST', body }];
  }

  window.fetch = function (input, options) {
    if (typeof input === 'string') {
      input = resolveUrl(input);
    } else if (input && typeof input === 'object' && input.url) {
      input = new Request(resolveUrl(input.url), input);
    }
    const [i2, o2] = injectDeviceType(input, options);
    return _fetch(i2, o2);
  };

  // ---- 原生 invoke 封装 ----
  async function invoke(cmd, args) {
    if (isTauri) return window.__TAURI__.core.invoke(cmd, args || {});
    throw new Error('native command unavailable: ' + cmd);
  }

  // ---- 统一桥接 API ----
  window.Bridge = {
    env: window.Env,

    // 保存本地偏好（Tauri 端由 Rust 落盘，web 端走 localStorage）
    async savePrefs(prefs) {
      if (isTauri) {
        try { await invoke('set_prefs', { prefs: JSON.parse(JSON.stringify(prefs)) }); return; } catch (e) {}
      }
      Prefs.save(prefs);
    },

    // 真正退出：公共设备先作废会话、清 WebView 数据，再退出
    async quit() {
      if (isTauri) { await invoke('real_quit'); return; }
      if (isCapacitor) {
        // 安卓由原生 onDestroy 处理；这里只通知退出
        window.Capacitor.Plugins.App?.exitApp?.(false);
      }
    },

    // 公共设备：退出前在 WebView 内清理本地登录态
    async clearLocalSession() {
      try {
        localStorage.removeItem('mt_ticket_key');
        // 站点登录态依赖服务端会话 Cookie；localStorage 内的登录标记一并清掉
        Object.keys(localStorage).forEach(k => {
          if (/token|login|user|session|auth/i.test(k)) localStorage.removeItem(k);
        });
        sessionStorage.clear();
      } catch (e) {}
    },

    // 选择本地文件夹（桌面端原生弹窗）
    async pickFolder() {
      if (isTauri) return invoke('pick_folder');
      return null;
    },

    // 文件夹增量同步（返回 { added, updated, failed }）
    async syncFolder(folder, remoteList) {
      if (isTauri) return invoke('sync_folder', { folder, remoteList });
      return { added: 0, updated: 0, failed: 0 };
    },

    // 后台下载（桌面端原生下载，带进度事件）
    async downloadFile(url, filename, taskId) {
      if (isTauri) return invoke('download_file', { url, filename, taskId });
      // 浏览器兜底：直接触发下载
      const a = document.createElement('a');
      a.href = url; a.download = filename || ''; a.click();
      return { status: 'done' };
    },

    // 通知权限
    async requestNotify() {
      if (!('Notification' in window)) return 'unsupported';
      if (Notification.permission === 'granted') return 'granted';
      if (Notification.permission === 'denied') return 'denied';
      return await Notification.requestPermission();
    }
  };
})();
