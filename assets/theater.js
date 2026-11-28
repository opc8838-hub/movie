/* 影院灯箱：把 .lb 变成照片级灯箱。
   底图是灯泡全灭的照片，每颗灯泡上叠一小块“亮灯照片”，.lb.on 时依次淡入；外面再包一层白光光晕。
   用法：<span class="lb" data-mark></span>（中间放 B2W 标志）或 <span class="lb" data-num="01"></span>（中间放编号）。
   素材在 assets/theater/，路径由本脚本所在位置推出。 */
(function () {
  var base = document.currentScript.src.replace(/theater\.js(\?.*)?$/, 'theater/');
  var ON = base + 'lb-on.jpg', OFF = base + 'lb-off.jpg';
  // 6 颗灯泡在 1536 宽原图里的横坐标
  var BX = [126, 387, 653, 896, 1148, 1412];
  var W = 7.6; // 每颗灯泡那块的宽度（占灯箱宽度的百分比）
  function build(lb) {
    if (lb.dataset.ready) return; lb.dataset.ready = 1;
    lb.style.backgroundImage = 'url(' + OFF + ')';
    BX.forEach(function (x, i) {
      var b = document.createElement('i'); b.className = 'bulb';
      var c = x / 1536 * 100;
      b.style.left = c + '%';
      b.style.backgroundImage = 'url(' + ON + ')';
      b.style.backgroundPosition = ((c - W / 2) / (100 - W) * 100) + '% 100%';
      b.style.transitionDelay = (i * 0.09) + 's';
      lb.appendChild(b);
    });
    if (lb.hasAttribute('data-mark')) {
      var m = document.createElement('i'); m.className = 'mark'; lb.appendChild(m);
    } else if (lb.dataset.num) {
      var n = document.createElement('i'); n.className = 'num'; n.textContent = lb.dataset.num; lb.appendChild(n);
    }
    var wrap = document.createElement('span'); wrap.className = 'lbw';
    lb.parentNode.insertBefore(wrap, lb); wrap.appendChild(lb);
    var bl = document.createElement('i'); bl.className = 'bloom'; wrap.appendChild(bl);
  }
  document.querySelectorAll('.lb').forEach(build);
  // 作品墙：按阅读顺序（从左到右、一行一行）排成瀑布流，让灯箱编号 01、02、03 横着读下去。
  // 没有脚本时退回样式表里的分栏布局。
  var grid = document.getElementById('grid');
  if (grid) {
    var cards = Array.prototype.slice.call(grid.querySelectorAll('.card'));
    var layout = function () {
      var n = innerWidth > 1000 ? 3 : innerWidth > 480 ? 2 : 1;
      var cols = [], hs = [];
      for (var k = 0; k < n; k++) { var d = document.createElement('div'); d.className = 'gcol'; cols.push(d); hs.push(0); }
      cards.forEach(function (c) {
        var m = c.querySelector('.media'), ar = (m && parseFloat((m.style.aspectRatio || '16/9').split('/')[0]) / parseFloat((m.style.aspectRatio || '16/9').split('/')[1])) || 1.78;
        if (c.hidden) { cols[0].appendChild(c); return; }
        var j = hs.indexOf(Math.min.apply(null, hs));
        cols[j].appendChild(c); hs[j] += 1 / ar + .62;
      });
      grid.textContent = '';
      cols.forEach(function (d) { grid.appendChild(d); });
      grid.classList.add('js');
    };
    layout();
    var lastN = 0, t;
    addEventListener('resize', function () { clearTimeout(t); t = setTimeout(function () { var n = innerWidth > 1000 ? 3 : innerWidth > 480 ? 2 : 1; if (n !== lastN) { lastN = n; layout(); } }, 150); });
    lastN = innerWidth > 1000 ? 3 : innerWidth > 480 ? 2 : 1;
    document.querySelectorAll('.filter button').forEach(function (b) { b.addEventListener('click', function () { setTimeout(layout, 0); }); });
  }

  // 卡片：鼠标移上去灯泡亮，移开熄灭；没有鼠标的设备（手机）直接常亮
  var hover = matchMedia('(hover: hover)').matches;
  document.querySelectorAll('.card').forEach(function (c) {
    var lb = c.querySelector('.lb'); if (!lb) return;
    if (!hover) { lb.classList.add('on'); return; }
    c.addEventListener('mouseenter', function () { lb.classList.add('on'); });
    c.addEventListener('mouseleave', function () { lb.classList.remove('on'); });
    c.addEventListener('focus', function () { lb.classList.add('on'); });
    c.addEventListener('blur', function () { lb.classList.remove('on'); });
  });
})();
