/* 影院灯箱：照片级灯箱 + 开灯动效 + 右上角开关灯和亮度。
   每个灯箱三层照片，逐像素对齐：
     底：lb-dark.webp  不通电（白灯灭、钨丝灯灭），背景透明
     中：lb-off.webp   白灯亮（透明度 = 白灯亮度），背景透明
     顶：lb-bulbs.jpg  钨丝灯的光（滤色叠加，每颗单独控制，透明度 = 钨丝灯亮度）
   外面一层 lb-bloom.png 是白光往外溢的光晕，跟着白灯走，另带缓慢呼吸。
   用法：<span class="lb" data-mark></span>（中间放 B2W）或 <span class="lb" data-num="01"></span>（中间放编号）；
   首页和作品页的灯箱加 class="on"：打开页面时闪两下再亮起。作品卡片里的灯箱平时全灭，鼠标指向时亮。 */
(function () {
  var base = document.currentScript.src.replace(/theater\.js(\?.*)?$/, 'theater/');
  var BX = [126, 387, 653, 896, 1148, 1412];   // 6 颗灯泡在 1536 宽原图里的横坐标
  var BW = 7.6;                                  // 每颗灯泡那块的宽度（%）
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var IDLE = { w: .3, b: 0 };  // 作品卡片不指向时的亮度：白灯 30%、钨丝灯灭（负责人 11-29 定）

  // ---------- 全局设置：开关灯、白灯亮度、钨丝灯亮度（只存在本机浏览器里） ----------
  var S = { on: true, W: 1, B: 1 };
  try { var saved = JSON.parse(localStorage.getItem('b2w-light') || 'null'); if (saved) S = Object.assign(S, saved); } catch (e) {}
  function save() { try { localStorage.setItem('b2w-light', JSON.stringify(S)); } catch (e) {} }

  // ---------- 组装灯箱 ----------
  var all = [];
  function build(lb) {
    if (lb.dataset.ready) return; lb.dataset.ready = 1;
    lb.style.backgroundImage = 'url(' + base + 'lb-dark.webp)';
    var lit = document.createElement('i'); lit.className = 'lit'; lit.style.backgroundImage = 'url(' + base + 'lb-off.webp)'; lb.appendChild(lit);
    var bulbs = BX.map(function (x) {
      var b = document.createElement('i'); b.className = 'bulb';
      var c = x / 1536 * 100;
      b.style.left = c + '%';
      b.style.backgroundImage = 'url(' + base + 'lb-bulbs.jpg)';
      b.style.backgroundPosition = ((c - BW / 2) / (100 - BW) * 100) + '% 100%';
      lb.appendChild(b); return b;
    });
    if (lb.hasAttribute('data-mark')) { var m = document.createElement('i'); m.className = 'mark'; lb.appendChild(m); }
    else if (lb.dataset.num) { var n = document.createElement('i'); n.className = 'num'; n.textContent = lb.dataset.num; lb.appendChild(n); }
    var wrap = document.createElement('span'); wrap.className = 'lbw';
    lb.parentNode.insertBefore(wrap, lb); wrap.appendChild(lb);
    var bloom = document.createElement('i'); bloom.className = 'bloom'; var hum = document.createElement('i'); hum.className = 'hum';
    bloom.appendChild(hum); wrap.appendChild(bloom);
    var L = { lb: lb, lit: lit, bulbs: bulbs, bloom: bloom, w: 0, b: BX.map(function () { return 0; }), anim: 0, auto: lb.classList.contains('on') };
    lb.classList.remove('on');
    all.push(L); paint(L); return L;
  }
  function paint(L) {
    L.lit.style.opacity = L.w * S.W;
    L.bloom.style.opacity = L.w * S.W;
    L.bulbs.forEach(function (b, i) { b.style.opacity = L.b[i] * S.B; });
    // 作品封面跟着灯箱：灯全亮时是原图，待机（白灯 30%）时约 55% 亮度，关灯时更暗
    if (L.media) { var k = L.w >= .999 ? 1 : L.w <= .3 ? .25 + L.w : .55 + .45 * (L.w - .3) / .7; L.media.style.filter = k >= .999 ? '' : 'brightness(' + k.toFixed(3) + ')'; }
  }

  // ---------- 动画 ----------
  var ease = function (u) { return 1 - Math.pow(1 - u, 3); };                       // 亮起：先快后慢
  var easeIO = function (u) { return u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
  // 分段曲线：[[秒, 值], ...]，段内线性；最后一段用缓动
  function curve(pts, t, last) {
    if (t <= pts[0][0]) return pts[0][1];
    for (var k = 1; k < pts.length; k++) {
      if (t <= pts[k][0]) {
        var a = pts[k - 1], b = pts[k], u = (t - a[0]) / (b[0] - a[0]);
        if (k === pts.length - 1 && last) u = last(u);
        return a[1] + (b[1] - a[1]) * u;
      }
    }
    return pts[pts.length - 1][1];
  }
  function run(L, dur, fw, fb, done) {
    cancelAnimationFrame(L.anim);
    var t0 = performance.now();
    (function step(now) {
      var t = Math.min(dur, (now - t0) / 1000);
      L.w = fw(t); L.b = L.b.map(function (_, i) { return fb(t, i); }); paint(L);
      if (t < dur) L.anim = requestAnimationFrame(step); else if (done) done();
    })(t0);
  }
  // 开灯：瞬间闪两下，然后平滑亮起；钨丝灯跟着闪，之后一颗颗慢慢热起来
  function powerOn(L) {
    if (!S.on) return;
    if (reduce) { L.w = 1; L.b = L.b.map(function () { return 1; }); paint(L); return; }
    var W = [[0, 0], [.10, 0], [.13, .9], [.19, .06], [.32, .06], [.35, 1], [.43, .12], [.62, .12], [2.0, 1]];
    var Bf = [[0, 0], [.10, 0], [.13, .7], [.19, 0], [.32, 0], [.35, .8], [.43, .05], [.62, .05]];
    run(L, 2.8, function (t) { return curve(W, t, ease); }, function (t, i) {
      if (t < .62) return curve(Bf, t);
      var s = .66 + i * .1; return t < s ? .05 : .05 + .95 * easeIO(Math.min(1, (t - s) / 1.1));
    });
  }
  // 鼠标指向作品：不闪，像呼吸一样慢慢亮起；白灯和钨丝灯一起亮（钨丝灯稍慢一点点）
  function hoverOn(L) {
    if (!S.on) return;
    var w0 = L.w, b0 = L.b.slice();
    if (reduce) { L.w = 1; L.b = L.b.map(function () { return 1; }); paint(L); return; }
    run(L, 1.4, function (t) { return w0 + (1 - w0) * easeIO(Math.min(1, t / 1.2)); }, function (t, i) {
      return b0[i] + (1 - b0[i]) * easeIO(Math.min(1, Math.max(0, t - .12) / 1.2));
    });
  }
  function fadeOff(L, dur, toZero) {
    var w0 = L.w, b0 = L.b.slice(); dur = reduce ? 0.001 : (dur || .8);
    var tw = (L.card && !toZero && S.on) ? IDLE.w : 0, tb = (L.card && !toZero && S.on) ? IDLE.b : 0;
    run(L, dur, function (t) { return w0 + (tw - w0) * easeIO(t / dur); }, function (t, i) { return b0[i] + (tb - b0[i]) * easeIO(t / dur); });
  }

  document.querySelectorAll('.lb').forEach(build);
  var autos = all.filter(function (L) { return L.auto; });
  // 打开页面：等灯箱照片载完再开灯，避免闪的时候图还没出来
  var imgs = ['lb-dark.webp', 'lb-off.webp', 'lb-bulbs.jpg'].map(function (f) { var i = new Image(); i.src = base + f; return i.decode ? i.decode().catch(function () {}) : null; });
  var timers = [], touched = false;
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  function lightAutos(delay) { autos.forEach(function (L, k) { timers.push(setTimeout(function () { powerOn(L); }, delay + k * 120)); }); }
  Promise.all(imgs).then(function () { if (S.on && !touched) lightAutos(250); });

  // ---------- 作品卡片 ----------
  var hover = matchMedia('(hover: hover)').matches;
  var cardL = [];
  document.querySelectorAll('.card').forEach(function (c) {
    var lb = c.querySelector('.lb'); if (!lb) return;
    var L = all.filter(function (x) { return x.lb === lb; })[0]; if (!L) return; L.card = c; L.media = c.querySelector('.media'); cardL.push(L);
    if (S.on) { L.w = IDLE.w; L.b = L.b.map(function () { return IDLE.b; }); }
    paint(L);
    if (hover) {
      c.addEventListener('mouseenter', function () { hoverOn(L); });
      c.addEventListener('mouseleave', function () { fadeOff(L); });
      c.addEventListener('focus', function () { hoverOn(L); });
      c.addEventListener('blur', function () { fadeOff(L); });
    }
  });
  // 手机没有鼠标：卡片滚到屏幕中间时亮起，离开时熄灭
  if (!hover && 'IntersectionObserver' in window) {
    var io, mkIO = function () {
      if (io) io.disconnect();
      var m = -Math.round(innerHeight * .35) + 'px';
      io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { var L = cardL.filter(function (x) { return x.card === e.target; })[0]; if (!L) return; L.inView = e.isIntersecting; e.isIntersecting ? hoverOn(L) : fadeOff(L); });
      }, { rootMargin: m + ' 0px ' + m + ' 0px' });
      cardL.forEach(function (L) { io.observe(L.card); });
    };
    mkIO(); var rt; addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(mkIO, 200); });
  }

  // ---------- 右上角：开关灯 + 亮度 ----------
  var nav = document.querySelector('.bar nav');
  if (nav && all.length) {
    var box = document.createElement('div'); box.className = 'lightctl';
    box.innerHTML =
      '<button type="button" class="lc-power" aria-pressed="true" aria-label="开灯 / 关灯" title="开灯 / 关灯">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/></svg></button>' +
      '<button type="button" class="lc-dim" aria-expanded="false" aria-controls="lcPanel" aria-label="灯光亮度" title="灯光亮度">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg></button>' +
      '<div class="lc-panel" id="lcPanel" hidden>' +
      '<label><span>白灯</span><input type="range" min="0" max="100" step="1" data-k="W"><output></output></label>' +
      '<label><span>钨丝灯</span><input type="range" min="0" max="100" step="1" data-k="B"><output></output></label>' +
      '</div>';
    nav.appendChild(box);
    var pw = box.querySelector('.lc-power'), dm = box.querySelector('.lc-dim'), panel = box.querySelector('.lc-panel');
    var setPower = function () { pw.setAttribute('aria-pressed', S.on); box.classList.toggle('off', !S.on); };
    setPower();
    var turnOn = function (animate) {
      touched = true; clearTimers(); S.on = true; save(); setPower();
      if (animate) lightAutos(0);
      else autos.forEach(function (L) { cancelAnimationFrame(L.anim); L.w = 1; L.b = L.b.map(function () { return 1; }); paint(L); });
      cardL.forEach(function (L) { if (L.inView || L.card.matches(':hover')) hoverOn(L); else fadeOff(L, 1.2); });
    };
    var turnOff = function () { touched = true; clearTimers(); S.on = false; save(); setPower(); all.forEach(function (L) { fadeOff(L, .6, true); }); };
    pw.addEventListener('click', function () { S.on ? turnOff() : turnOn(true); });
    dm.addEventListener('click', function () { var o = panel.hidden; panel.hidden = !o; dm.setAttribute('aria-expanded', o); });
    document.addEventListener('click', function (e) { if (!box.contains(e.target)) { panel.hidden = true; dm.setAttribute('aria-expanded', false); } });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { panel.hidden = true; dm.setAttribute('aria-expanded', false); } });
    box.querySelectorAll('input').forEach(function (r) {
      var out = r.nextElementSibling, k = r.dataset.k;
      r.value = Math.round(S[k] * 100); out.textContent = r.value + '%';
      r.addEventListener('input', function () {
        S[k] = r.value / 100; out.textContent = r.value + '%';
        // 关着灯时拖亮度：顺手把灯打开
        if (!S.on && r.value > 0) turnOn(false);
        save(); all.forEach(paint);
      });
    });
  }

  // ---------- 作品墙：按阅读顺序排成瀑布流，让编号 01、02、03 横着读 ----------
  var grid = document.getElementById('grid');
  if (grid) {
    var cards = Array.prototype.slice.call(grid.querySelectorAll('.card'));
    var ncol = function () { return innerWidth > 1000 ? 3 : innerWidth > 480 ? 2 : 1; };
    var layout = function () {
      var n = ncol(), cols = [], hs = [];
      for (var k = 0; k < n; k++) { var d = document.createElement('div'); d.className = 'gcol'; cols.push(d); hs.push(0); }
      cards.forEach(function (c) {
        var m = c.querySelector('.media'), r = ((m && m.style.aspectRatio) || '16/9').split('/'), ar = parseFloat(r[0]) / parseFloat(r[1]) || 1.78;
        if (c.hidden) { cols[0].appendChild(c); return; }
        var j = hs.indexOf(Math.min.apply(null, hs));
        cols[j].appendChild(c); hs[j] += 1 / ar + .62;
      });
      grid.textContent = '';
      cols.forEach(function (d) { grid.appendChild(d); });
      grid.classList.add('js');
    };
    layout();
    var lastN = ncol(), tm;
    addEventListener('resize', function () { clearTimeout(tm); tm = setTimeout(function () { if (ncol() !== lastN) { lastN = ncol(); layout(); } }, 150); });
    document.querySelectorAll('.filter button').forEach(function (b) { b.addEventListener('click', function () { setTimeout(layout, 0); }); });
  }
})();
