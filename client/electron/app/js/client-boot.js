// 客户端启动入口：首次选择、启动路由、登录页设备类型、设置接入
(function () {
  const $ = id => document.getElementById(id);

  // 首次启动弹窗：选择直接进网盘 / 先看宣传页
  function askFirstRun() {
    return new Promise(resolve => {
      const prefs = Prefs.get();
      if (!prefs.firstRun) return resolve(prefs);

      const mask = document.createElement('div');
      mask.style.cssText = 'position:fixed;top:0;right:0;bottom:0;left:0;background:rgba(0,0,0,.55);z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;font-family:system-ui,-apple-system,"PingFang SC",sans-serif';
      mask.innerHTML = `
        <div style="background:#fff;border-radius:16px;padding:26px;max-width:420px;width:100%;box-shadow:0 20px 60px rgba(0,0,0,.3)">
          <h3 style="margin:0 0 10px;color:#1e2a4a">欢迎使用 ${window.APP_CONFIG.siteName}</h3>
          <p style="margin:0 0 18px;color:#55607a;line-height:1.7">启动时要先显示宣传页吗？关闭后将直接进入网盘，之后可在设置里修改。</p>
          <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:18px">
            <label style="display:flex;gap:8px;align-items:center;font-size:14px;color:#2b3a67"><input type="radio" name="startMode" value="home" checked> 直接进入网盘</label>
            <label style="display:flex;gap:8px;align-items:center;font-size:14px;color:#2b3a67"><input type="radio" name="startMode" value="landing"> 先看宣传页</label>
          </div>
          <button id="frOk" style="width:100%;padding:12px;border:0;border-radius:12px;background:linear-gradient(135deg,#4f7cff,#6ec3ff);color:#fff;font-size:15px;font-weight:700;cursor:pointer">确定</button>
        </div>`;
      document.body.appendChild(mask);

      mask.querySelector('#frOk').onclick = () => {
        const val = mask.querySelector('input[name="startMode"]:checked').value;
        prefs.firstRun = false;
        prefs.skipLanding = val === 'home';
        Prefs.save(prefs);
        mask.remove();
        resolve(prefs);
      };
    });
  }

  // 登录页注入设备类型选项
  function injectDevicePicker() {
    const box = $('deviceTypeBox');
    if (!box) return;
    const prefs = Prefs.get();
    box.innerHTML = `
      <div style="margin:12px 0 4px;text-align:left">
        <div style="font-size:13px;color:#4a5570;margin-bottom:8px;font-weight:600">设备类型</div>
        <label style="display:block;margin:6px 0;font-size:14px;color:#2b3a67"><input type="radio" name="device_type" value="private" ${prefs.deviceType === 'private' ? 'checked' : ''}> 私人设备（保持登录）</label>
        <label style="display:block;margin:6px 0;font-size:14px;color:#2b3a67"><input type="radio" name="device_type" value="public" ${prefs.deviceType === 'public' ? 'checked' : ''}> 公共设备（关闭即退出）</label>
      </div>`;
  }

  function currentDeviceType() {
    const checked = document.querySelector('input[name="device_type"]:checked');
    return checked ? checked.value : Prefs.get().deviceType;
  }

  // 登录成功后记住设备类型
  function rememberDeviceType() {
    const prefs = Prefs.get();
    prefs.deviceType = currentDeviceType();
    Prefs.save(prefs);
  }

  // 启动路由
  async function boot() {
    const page = location.pathname.split('/').pop() || 'index.html';
    // 子页（登录/注册/留言/找回/后台）不弹首次选择、不强制跳转
    if (['login.html', 'register.html', 'support.html', 'forgot.html', 'admin.html'].includes(page)) return;

    const prefs = await askFirstRun();

    // 公共设备启动时校验会话；失效则回登录页
    if (prefs.deviceType === 'public') {
      try {
        const r = await fetch('api_auth.php', { method: 'POST', body: new URLSearchParams({ act: 'whoami' }) });
        const d = await r.json();
        if (!d || d.code !== 1) { location.replace('login.html'); return; }
      } catch (e) { /* 离线兜底 */ }
    }

    if (prefs.skipLanding) location.replace('home.html');
    else location.replace('index.html');
  }

  document.addEventListener('DOMContentLoaded', () => {
    injectDevicePicker();
    // 登录按钮点击后记住设备类型
    const loginBtn = $('loginBtn');
    if (loginBtn) loginBtn.addEventListener('click', rememberDeviceType, { capture: true });
    boot();
  });
})();
