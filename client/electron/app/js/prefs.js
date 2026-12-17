// 本地偏好：启动偏好、设备类型、同步/通知开关
(function () {
  const KEY = 'mty_client_prefs';

  function defaults() {
    return {
      firstRun: true,        // 是否首次启动
      skipLanding: false,    // true=直接进网盘，false=先看宣传页
      deviceType: 'private', // private 私人(保持登录) / public 公共(关闭即退出)
      syncEnabled: false,
      notifyEnabled: false,
      autoStart: false,
      syncFolder: null,
      lastSyncAt: null
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? Object.assign(defaults(), JSON.parse(raw)) : defaults();
    } catch (e) {
      return defaults();
    }
  }

  function save(prefs) {
    localStorage.setItem(KEY, JSON.stringify(prefs));
  }

  window.Prefs = {
    get: load,
    save,
    reset() { localStorage.removeItem(KEY); }
  };
})();
