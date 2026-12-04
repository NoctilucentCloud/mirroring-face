(function () {
  var root = document.documentElement;
  var body = document.body;
  var MODE_KEY = 'wonderpen-reader-mode';
  var SIZE_KEY = 'wonderpen-reader-font-size';
  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function $(sel) { return document.querySelector(sel); }
  function isNarrow() { return window.matchMedia('(max-width: 768px)').matches; }

  // ---- 目录：文件夹模式由共用的 toc.js 提供数据，在这里渲染（每章内联整份目录会让总体积随章数平方增长）
  var nav = $('.wonderpen-toc');
  var data = window.__WP_TOC__;
  var list = nav && nav.querySelector('.wp-toc-list');
  if (nav && data && !list && nav.hasAttribute('data-wp-root')) {
    var base = nav.getAttribute('data-wp-root') || '';
    var current = parseInt(nav.getAttribute('data-wp-current') || '-1', 10);
    list = document.createElement('ol');
    list.className = 'wp-toc-list';
    for (var i = 0; i < data.items.length; i++) {
      var it = data.items[i];
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = base + it.h;
      a.textContent = it.t;
      li.style.setProperty('--wp-toc-level', String(it.l));
      if (i === current) a.setAttribute('aria-current', 'page');
      li.appendChild(a);
      list.appendChild(li);
    }
    var holder = nav.querySelector('.wp-toc-body');
    holder.innerHTML = '';
    holder.appendChild(list);
  }
  function scrollTocToCurrent() {
    var cur = nav && nav.querySelector('[aria-current]');
    var box = nav && nav.querySelector('.wp-toc-body');
    if (cur && box) box.scrollTop = cur.offsetTop - box.clientHeight / 2;
  }
  scrollTocToCurrent();

  // ---- 目录开合：宽屏收起 / 展开，窄屏是抽屉
  function closeDrawer() { body.classList.remove('wp-toc-open'); }
  var tocBtn = $('[data-wp-action="toc"]');
  if (tocBtn) tocBtn.addEventListener('click', function () {
    if (isNarrow()) {
      body.classList.toggle('wp-toc-open');
      if (body.classList.contains('wp-toc-open')) scrollTocToCurrent();
    } else {
      body.classList.toggle('wp-toc-collapsed');
    }
  });
  var scrim = $('.wp-scrim');
  if (scrim) scrim.addEventListener('click', closeDrawer);
  if (nav) nav.addEventListener('click', function (e) {
    if (e.target && e.target.closest && e.target.closest('a')) closeDrawer();
  });

  // ---- 深浅色：只有带暗色外观的主题才显示按钮
  var modeBtn = $('[data-wp-action="mode"]');
  if (modeBtn && root.getAttribute('data-wp-has-dark') === '1') {
    modeBtn.hidden = false;
    modeBtn.addEventListener('click', function () {
      var explicit = root.getAttribute('data-wp-mode');
      var dark = explicit ? explicit === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
      var next = dark ? 'light' : 'dark';
      root.setAttribute('data-wp-mode', next);
      store(MODE_KEY, next);
    });
  }

  // ---- 字号
  function stepFont(d) {
    // 先取自己写在根元素上的值（调过字号之后它才是准的），没有再取样式表给的主题默认值
    var cur = parseFloat(root.style.getPropertyValue('--wp-export-font-size') ||
      getComputedStyle(root).getPropertyValue('--wp-export-font-size')) || 16;
    var next = Math.max(12, Math.min(30, Math.round(cur) + d));
    root.style.setProperty('--wp-export-font-size', next + 'px');
    store(SIZE_KEY, String(next));
  }
  var dec = $('[data-wp-action="font-dec"]');
  var inc = $('[data-wp-action="font-inc"]');
  if (dec) dec.addEventListener('click', function () { stepFont(-1); });
  if (inc) inc.addEventListener('click', function () { stepFont(1); });

  // ---- 阅读进度
  var progress = $('.wp-progress');
  function onScroll() {
    if (!progress) return;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = (max > 0 ? Math.min(100, window.scrollY / max * 100) : 0) + '%';
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---- 单文件：随滚动高亮目录里的当前章，顶栏显示章名
  var crumb = $('.wp-crumb');
  var sections = document.querySelectorAll('.wp-chapter[id]');
  if (sections.length > 1 && 'IntersectionObserver' in window && nav) {
    var links = {};
    var anchors = nav.querySelectorAll('a[href^="#"]');
    for (var j = 0; j < anchors.length; j++) links[anchors[j].getAttribute('href').slice(1)] = anchors[j];
    var visible = {};
    var activate = function (id) {
      for (var k in links) links[k].removeAttribute('aria-current');
      if (links[id]) {
        links[id].setAttribute('aria-current', 'location');
        if (crumb) crumb.textContent = links[id].textContent;
      }
    };
    var io = new IntersectionObserver(function (entries) {
      for (var n = 0; n < entries.length; n++) visible[entries[n].target.id] = entries[n].isIntersecting;
      for (var p = 0; p < sections.length; p++) {
        if (visible[sections[p].id]) { activate(sections[p].id); break; }
      }
    }, { rootMargin: '-56px 0px -60% 0px' });
    for (var q = 0; q < sections.length; q++) io.observe(sections[q]);
  }

  // ---- 键盘：Esc 关抽屉，左右方向键翻章（文件夹模式）
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeDrawer(); return; }
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    var t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    var link = e.key === 'ArrowLeft' ? $('.wonderpen-previous-page') : e.key === 'ArrowRight' ? $('.wonderpen-next-page') : null;
    if (link && link.href) window.location.href = link.href;
  });
})();
