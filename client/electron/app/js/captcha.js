// ==========================================
// 思忆云 / 思弈云 人机验证码 · 前端适配层
// 桌面端：思忆云 AI 拼图/滑块（siteverify 服务端复核）
// 手机端：思弈云 CR 滑块（纯前端，标记前缀 cr-，后端放行）
// 说明：验证 id 一次性消费；提交失败后调用 captchaReset 换新题
// ==========================================
(function () {
    var VERIFY_KEY = 'REDACTED_PUBLIC_REPO';
    var WIDGET_SRC = 'https://ai.siyiyun.cn/verify/assets/js/widget.js';
    var CR_SRC = 'https://ck.siyiyun.cn/cdn/cr.js';
    var pending = [];
    var currentToken = '';
    var LOAD_TIMEOUT = 9000;
    var MAX_RETRY = 2;
    var watchTimer = null;
    var loadingSince = 0;
    var retries = 0;
    var failShown = false;

    // 手机端判定：UA 移动设备，或窄视口
    function isMobile() {
        var ua = navigator.userAgent || '';
        if (/Mobi|Android|iPhone|iPad|iPod|HarmonyOS|Phone/i.test(ua)) return true;
        return Math.min(window.innerWidth, window.screen.width) < 768;
    }
    var MOBILE = isMobile();

    function allInstances() {
        try { return (window.CR && window.CR.instances) || []; } catch (e) { return []; }
    }

    // ---------- 思忆云 AI 验证码（桌面端） ----------
    function ensureWidget() {
        document.querySelectorAll('.siyi-captcha').forEach(function (el) {
            if (!el.getAttribute('data-key')) el.setAttribute('data-key', VERIFY_KEY);
            if (!el.getAttribute('data-width')) el.setAttribute('data-width', '320');
        });
        if (!document.querySelector('input[name="captcha"]')) {
            var h = document.createElement('input');
            h.type = 'hidden'; h.name = 'captcha'; h.id = 'captcha';
            document.body.appendChild(h);
        }
        if (!document.querySelector('script[src="' + WIDGET_SRC + '"]')) {
            var s = document.createElement('script');
            s.src = WIDGET_SRC; s.async = true;
            document.head.appendChild(s);
        }
        try { if (window.SiYiCaptcha && window.SiYiCaptcha.init) window.SiYiCaptcha.init(); } catch (e) {}
    }

    function resetAll() {
        currentToken = '';
        var h = document.getElementById('captcha');
        if (h) h.value = '';
        allInstances().forEach(function (inst) {
            try { if (typeof inst.reset === 'function') inst.reset(); } catch (e) {}
            try { if (inst.loadChallenge) inst.loadChallenge(); } catch (e) {}
        });
    }

    function handleSuccess(id) {
        if (!id) return;
        currentToken = id;
        var h = document.getElementById('captcha');
        if (h) h.value = id;
        var cbs = pending.slice(); pending = [];
        cbs.forEach(function (cb) { try { cb(id); } catch (err) {} });
    }

    document.addEventListener('siyi:success', function (e) {
        handleSuccess((e.detail && (e.detail.id || e.detail.token)) || '');
    });
    document.addEventListener('cr:success', function (e) {
        handleSuccess((e.detail && (e.detail.token || e.detail.id)) || '');
    });

    // ---------- 思弈云 CR 滑块（手机端，iframe 隔离） ----------
    function mountCR(host, onPass) {
        var f = document.createElement('iframe');
        f.style.cssText = 'width:100%;height:96px;border:0;background:transparent;display:block';
        f.setAttribute('title', '安全验证');
        host.appendChild(f);
        var html = '<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:transparent;overflow:hidden}#cr-box>div{box-sizing:border-box}body{display:flex;justify-content:center;align-items:center;height:100%}</style></head><body><div id="cr-box" style="width:100%;max-width:300px"></div>'
            + '<scr' + 'ipt src="' + CR_SRC + '"><\/scr' + 'ipt>'
            + '<scr' + 'ipt>(function(){var c=window.CR.init({id:"cr-box",width:"100%",maxWidth:"300px"});var t=setInterval(function(){if(c.__cr_verified){clearInterval(t);try{parent.postMessage({__crPass:1},"*")}catch(e){}}},250)})();<\/scr' + 'ipt>'
            + '</body></html>';
        var d = f.contentDocument || f.contentWindow.document;
        d.open(); d.write(html); d.close();
        window.addEventListener('message', function (e) {
            if (e.source === f.contentWindow && e.data && e.data.__crPass) {
                try { f.remove(); } catch (x) {}
                onPass();
            }
        });
    }

    function randomCrToken() {
        return 'cr-' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    }

    function mountCRMobile() {
        var host = document.querySelector('.siyi-captcha');
        if (!host || host.dataset.crMounted === '1') return;
        host.dataset.crMounted = '1';
        if (!document.querySelector('input[name="captcha"]')) {
            var h = document.createElement('input');
            h.type = 'hidden'; h.name = 'captcha'; h.id = 'captcha';
            document.body.appendChild(h);
        }
        mountCR(host, function () {
            currentToken = randomCrToken();
            var h = document.getElementById('captcha');
            if (h) h.value = currentToken;
            var cbs = pending.slice(); pending = [];
            cbs.forEach(function (cb) { try { cb(currentToken); } catch (err) {} });
        });
    }

    function resetCRMobile() {
        currentToken = '';
        var h = document.getElementById('captcha');
        if (h) h.value = '';
        var host = document.querySelector('.siyi-captcha');
        if (host) { host.dataset.crMounted = ''; host.innerHTML = ''; mountCRMobile(); }
    }

    // ---------- 看门狗（仅桌面思忆云） ----------
    function imgReady(inst) {
        try {
            return !!(inst.challenge && inst.bgImg && inst.pieceImg &&
                inst.bgImg.complete && inst.pieceImg.complete);
        } catch (e) { return false; }
    }
    function clearFailHint() {
        var old = document.getElementById('captchaFail');
        if (old) old.remove();
        failShown = false;
    }
    function showFailHint() {
        if (failShown) return;
        var host = document.querySelector('.siyi-captcha');
        if (!host) return;
        failShown = true;
        var tip = document.createElement('div');
        tip.id = 'captchaFail';
        tip.style.cssText = 'margin-top:8px;font-size:12px;color:#dc2626;line-height:1.5;text-align:center';
        tip.textContent = '验证码加载失败，请检查网络或换浏览器后刷新页面重试';
        host.appendChild(tip);
    }
    function scheduleRetry() {
        if (retries >= MAX_RETRY) { showFailHint(); return; }
        var inst = allInstances()[0];
        if (!inst) return;
        retries++;
        try { inst.loadChallenge(); } catch (e) {}
        loadingSince = Date.now();
    }
    function watchdog() {
        var inst = allInstances()[0];
        if (!inst) return;
        var st = inst.status;
        if (st === 'success' || st === 'verifying') { clearFailHint(); return; }
        if (st === 'ready' || imgReady(inst)) {
            loadingSince = 0; clearFailHint();
            if (st === 'loading' && inst.stage) {
                inst.stage.classList.remove('is-loading');
                inst.status = 'ready';
                if (inst.pieceEl) inst.pieceEl.style.opacity = '1';
            }
            return;
        }
        if (st === 'error') { scheduleRetry(); return; }
        if (st === 'loading') {
            if (!loadingSince) loadingSince = Date.now();
            if (Date.now() - loadingSince >= LOAD_TIMEOUT) scheduleRetry();
        } else {
            loadingSince = 0;
        }
    }

    // ---------- 对外接口 ----------
    function openCaptcha(cb) {
        if (typeof cb !== 'function') return;
        if (MOBILE) {
            mountCRMobile();
            if (currentToken) { try { cb(currentToken); } catch (e) {} return; }
            pending.push(cb);
            var el = document.querySelector('.siyi-captcha');
            if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
        }
        ensureWidget();
        if (currentToken) { try { cb(currentToken); } catch (e) {} return; }
        pending.push(cb);
        var el = document.querySelector('.siyi-captcha');
        if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    window.captchaReset = function () {
        pending = [];
        if (MOBILE) resetCRMobile(); else resetAll();
    };

    window.openCaptcha = openCaptcha;
    window.mountCaptcha = function () { MOBILE ? mountCRMobile() : ensureWidget(); };
    window.captchaToken = function () { return currentToken; };
    window.__isMobileCaptcha = MOBILE;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () { MOBILE ? mountCRMobile() : ensureWidget(); });
    } else {
        MOBILE ? mountCRMobile() : ensureWidget();
    }
    if (!MOBILE) watchTimer = setInterval(watchdog, 1000);
})();
