/* ==========================================================
   Nhà Ở Xã Hội Khánh Hòa - Bản 2 (Hiện đại)
   JS thuần, không thư viện. Chèn header/footer/chatbot/nút nổi,
   đọc dữ liệu từ ../content/*.json và dựng nội dung từng trang.
   ========================================================== */
(function () {
  'use strict';

  /* ---------- Cấu hình ---------- */
  var DATA_BASE = '../content/';
  // Điền địa chỉ dịch vụ nhận form (xem chú thích trong submitLead). Để trống = chỉ lưu localStorage.
  var LEAD_ENDPOINT = '';

  var NAV = [
    ['index.html', 'Trang chủ'],
    ['du-an.html', 'Dự án'],
    ['so-sanh.html', 'So sánh'],
    ['quy-trinh.html', 'Quy trình'],
    ['tin-tuc.html', 'Tin tức'],
    ['faq.html', 'Hỏi đáp'],
    ['gioi-thieu.html', 'Giới thiệu'],
    ['lien-he.html', 'Liên hệ']
  ];
  var NAV_CTA = ['kiem-tra.html', 'Kiểm tra điều kiện'];

  var STATUS = {
    'dang-nhan-ho-so': { label: 'Đang nhận hồ sơ', cls: 'b-open' },
    'sap-mo-ban': { label: 'Sắp mở nhận hồ sơ', cls: 'b-soon' },
    'da-dong-ho-so': { label: 'Đã đóng', cls: 'b-closed' },
    'cong-bo-thong-tin': { label: 'Mới công bố thông tin', cls: 'b-info' }
  };

  var D = {};          // dữ liệu đã tải
  var uid = 0;         // bộ đếm id
  var page = (document.body && document.body.getAttribute('data-page')) || '';
  var file = (location.pathname.split('/').pop() || 'index.html');

  /* ---------- Tiện ích ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function safeUrl(u) { return /^https?:\/\//i.test(u || '') ? u : ''; }
  function isNA(v) { return v == null || /^(chưa có thông tin|chưa rõ|không có thông tin)/i.test(String(v).trim()); }
  function num(n) { return n == null ? '' : Number(n).toLocaleString('vi-VN'); }
  function fmtDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
    return m ? m[3] + '/' + m[2] + '/' + m[1] : '';
  }
  function startOfToday() { var d = new Date(); d.setHours(0, 0, 0, 0); return d; }
  function daysUntil(iso) {
    var t = new Date(iso + 'T00:00:00');
    return Math.round((t - startOfToday()) / 86400000);
  }
  function telHref(s) { return 'tel:' + String(s || '').replace(/[^\d+]/g, ''); }
  function nextId(p) { uid += 1; return (p || 'id') + uid; }

  var store = {
    get: function (k, d) {
      try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; }
    },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  };

  var REDUCE = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var ICONS = {
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
    chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    menu: '<path d="M3 8h18M3 16h18"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    wallet: '<path d="M20 12V8H6a2 2 0 0 1 0-4h12v4"/><path d="M4 6v12a2 2 0 0 0 2 2h14v-4"/><path d="M18 12a2 2 0 0 0 0 4h4v-4z"/>',
    scale: '<path d="M12 3v18M7 21h10M5 7h14M5 7l-3 7a4 4 0 0 0 6 0zM19 7l-3 7a4 4 0 0 0 6 0z"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    home: '<path d="m3 11 9-8 9 8"/><path d="M5 10v10h14V10"/>',
    pin: '<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    send: '<path d="m22 2-11 11M22 2l-7 20-4-9-9-4z"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    doc: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M17 4.5a3.5 3.5 0 0 1 0 7M22 21c0-3-1.5-5-4-5.7"/>',
    rings: '<circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M14.5 9c-.6-1-1.5-1.4-2.5-1.4-1.5 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1 0-2-.4-2.5-1.4M12 6v1.6M12 16.4V18"/>',
    print: '<path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="7"/>',
    download: '<path d="M12 3v12m0 0-4-4m4 4 4-4M4 21h16"/>',
    pause: '<path d="M9 5v14M15 5v14"/>',
    play: '<path d="M7 4.5v15l12-7.5z"/>',
    star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>'
  };
  function icon(name, cls, sw) {
    return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="' + (sw || 1.5) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (ICONS[name] || '') + '</svg>';
  }

  /* ---------- Tải dữ liệu ---------- */
  var cache = {};
  function loadJSON(name) {
    if (!cache[name]) {
      cache[name] = fetch(DATA_BASE + name + '.json').then(function (r) {
        if (!r.ok) throw new Error(name + ': HTTP ' + r.status);
        return r.json();
      });
    }
    return cache[name];
  }

  /* ---------- Số điện thoại & lead ---------- */
  function normPhone(s) {
    var p = String(s || '').replace(/[\s.\-()]/g, '');
    if (p.indexOf('+84') === 0) p = '0' + p.slice(3);
    else if (/^84\d{9}$/.test(p)) p = '0' + p.slice(2);
    return p;
  }
  function validPhone(p) { return /^0(3[2-9]|5[25689]|7[06-9]|8[1-9]|9\d)\d{7}$/.test(p); }
  function validEmail(s) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s); }

  /**
   * submitLead: HÀM DUY NHẤT ghi nhận thông tin khách (form dự án, liên hệ, kiểm tra điều kiện,
   * đăng ký nhận tin, chatbot đều gọi hàm này).
   *
   * Hiện tại (bản xem thử, chưa có backend): lưu mảng vào localStorage khóa 'leads'.
   *
   * >>> CHỖ GẮN DỊCH VỤ GỬI THẬT VỀ EMAIL + ZALO <<<
   * Cách đơn giản nhất: đặt LEAD_ENDPOINT (đầu file) là địa chỉ webhook của dịch vụ nhận form
   * (ví dụ Google Apps Script, Formspree, Zapier/Make webhook). Dịch vụ đó chịu trách nhiệm:
   *   1) gửi email thông báo cho nhân viên (lienhe@... của công ty);
   *   2) gửi tin Zalo (Zalo OA/ZNS hoặc bot nhóm Zalo) cho nhân viên phụ trách.
   * Khi LEAD_ENDPOINT có giá trị, đoạn fetch bên dưới sẽ POST JSON; nếu gửi lỗi thì báo lỗi cho khách.
   * Không đặt khóa bí mật (API key) trong file này vì ai cũng xem được; hãy để dịch vụ trung gian giữ khóa.
   */
  function submitLead(lead) {
    var record = {
      id: 'L' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      thoi_gian: new Date().toISOString(),
      trang: file
    };
    Object.keys(lead).forEach(function (k) { record[k] = lead[k]; });
    var all = store.get('leads', []);
    if (!Array.isArray(all)) all = [];
    all.push(record);
    store.set('leads', all);
    if (LEAD_ENDPOINT) {
      return fetch(LEAD_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(record)
      }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return record;
      });
    }
    return Promise.resolve(record);
  }

  /* ---------- Giao diện sáng / tối ---------- */
  function currentTheme() {
    var t = document.documentElement.getAttribute('data-theme');
    if (t === 'dark' || t === 'light') return t;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  function syncThemeButton() {
    var b = $('.theme-toggle');
    if (!b) return;
    var t = currentTheme();
    b.setAttribute('data-mode', t);
    b.setAttribute('aria-label', t === 'dark' ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối');
    b.setAttribute('title', t === 'dark' ? 'Chế độ sáng' : 'Chế độ tối');
    var m = $('meta[name="theme-color"]');
    if (m) m.setAttribute('content', t === 'dark' ? '#000000' : '#ffffff');
  }
  function toggleTheme() {
    var root = document.documentElement;
    var next = currentTheme() === 'dark' ? 'light' : 'dark';
    if (!REDUCE) {
      root.classList.add('theme-switching');
      setTimeout(function () { root.classList.remove('theme-switching'); }, 600);
    }
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) { /* bỏ qua */ }
    syncThemeButton();
  }

  /* ---------- Ribbon / Nav / Footer / nút nổi ---------- */
  function ribbonInfo() {
    var p = (D.projects || []).filter(function (x) { return x.tinh_trang === 'dang-nhan-ho-so' && x.thoi_gian_nhan_ho_so; })[0];
    if (!p) return null;
    var d = /\d{2}\/\d{2}\/\d{4}/.exec(p.thoi_gian_nhan_ho_so);
    if (!d) return null;
    var dot = /Đợt\s*\d+/i.exec(p.thoi_gian_nhan_ho_so);
    return { text: (dot ? dot[0] + ' ' : '') + p.ky_hieu + ' nhận hồ sơ từ ' + d[0], href: 'chi-tiet.html?id=' + encodeURIComponent(p.id) };
  }

  function buildHeader() {
    var cur = file === 'chi-tiet.html' ? 'du-an.html' : file;
    function li(n, extra) {
      var a = n[0] === cur ? ' aria-current="page"' : '';
      return '<li' + (extra ? ' class="' + extra + '"' : '') + '><a href="' + n[0] + '"' + a + '>' + n[1] + '</a></li>';
    }
    var links = NAV.map(function (n) { return li(n); }).join('') + li(NAV_CTA, 'nav-cta');
    var co = D.cong || {};
    var rb = ribbonInfo();
    if (rb) {
      var r = document.createElement('div');
      r.className = 'ribbon';
      r.innerHTML = esc(rb.text) + '. <a href="' + rb.href + '">Tìm hiểu thêm</a>';
      document.body.insertBefore(r, document.body.firstChild);
    }
    var h = document.createElement('header');
    h.className = 'site-nav-bar';
    h.innerHTML =
      '<div class="nav-in">' +
      '<a class="brand" href="index.html" aria-label="' + esc(co.ten || 'Nhà Ở Xã Hội Khánh Hòa') + ' - Trang chủ">' +
      '<span class="logo-chip"><img src="assets/logo.webp" width="35" height="32" alt="Logo Nhà Ở Xã Hội Khánh Hòa"></span>' +
      '<span class="brand-text" aria-hidden="true">Nhà Ở Xã Hội Khánh Hòa</span></a>' +
      '<nav class="nav-links" aria-label="Menu chính"><ul>' + links + '</ul></nav>' +
      '<div class="nav-actions">' +
      '<button type="button" class="icon-btn theme-toggle" aria-label="Chuyển chế độ sáng/tối"><span class="i-sun">' + icon('sun') + '</span><span class="i-moon">' + icon('moon') + '</span></button>' +
      '<button type="button" class="icon-btn menu-toggle" aria-expanded="false" aria-controls="nav-panel" aria-label="Mở menu"><span class="i-menu">' + icon('menu') + '</span><span class="i-x">' + icon('x') + '</span></button>' +
      '</div></div>' +
      '<nav id="nav-panel" class="nav-panel" aria-label="Menu chính (điện thoại)"><ul>' + links + '</ul></nav>';
    document.body.insertBefore(h, rb ? document.body.children[1] : document.body.firstChild);

    var skip = document.createElement('a');
    skip.className = 'skip-link';
    skip.href = '#main';
    skip.textContent = 'Bỏ qua đến nội dung chính';
    document.body.insertBefore(skip, document.body.firstChild);

    $('.theme-toggle', h).addEventListener('click', toggleTheme);
    var mt = $('.menu-toggle', h);
    function setMenu(open) {
      h.classList.toggle('open', open);
      mt.setAttribute('aria-expanded', open ? 'true' : 'false');
      mt.setAttribute('aria-label', open ? 'Đóng menu' : 'Mở menu');
    }
    mt.addEventListener('click', function () { setMenu(!h.classList.contains('open')); });
    h.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && h.classList.contains('open')) { setMenu(false); mt.focus(); }
    });
    $$('.nav-panel a', h).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('click', function (e) { if (h.classList.contains('open') && !h.contains(e.target)) setMenu(false); });
    window.addEventListener('resize', function () { if (window.innerWidth >= 1024) setMenu(false); });
    syncThemeButton();
    if (window.matchMedia) {
      var mq = window.matchMedia('(prefers-color-scheme: dark)');
      if (mq.addEventListener) mq.addEventListener('change', syncThemeButton);
    }
  }

  function subscribeFormHTML() {
    var id = nextId('sub');
    return '<form class="sub-form" data-subscribe novalidate>' +
      '<div class="field"><label for="' + id + '-v">Email hoặc số điện thoại</label>' +
      '<input id="' + id + '-v" name="lienhe" type="text" inputmode="email" autocomplete="email" aria-describedby="' + id + '-e">' +
      '<p class="field-error" id="' + id + '-e" hidden></p></div>' +
      '<label class="consent" for="' + id + '-c"><input id="' + id + '-c" type="checkbox" name="dong_y" aria-describedby="' + id + '-ce"><span>Tôi đồng ý nhận tin dự án mới và để lại thông tin liên hệ này.</span></label>' +
      '<p class="field-error" id="' + id + '-ce" hidden></p>' +
      '<button class="btn btn-primary btn-block" type="submit">Đăng ký nhận tin</button>' +
      '<div class="form-status" role="status" aria-live="polite"></div></form>';
  }

  function buildFooter() {
    var co = D.cong || {};
    var f = document.createElement('footer');
    f.className = 'site-footer';
    function col(title, arr) {
      return '<div><h2>' + title + '</h2><ul>' + arr.map(function (l) { return '<li><a href="' + l[0] + '">' + l[1] + '</a></li>'; }).join('') + '</ul></div>';
    }
    f.innerHTML =
      '<div class="footer-in">' +
      '<p class="disclaimer" id="mien-tru-footer"><strong>Miễn trừ trách nhiệm.</strong> ' + esc(co.mien_tru || '') + '</p>' +
      '<div class="footer-cols">' +
      col('Dự án và công cụ', [['du-an.html', 'Danh sách dự án'], ['so-sanh.html', 'So sánh dự án'], ['kiem-tra.html', 'Kiểm tra điều kiện'], ['quy-trinh.html', 'Quy trình và hồ sơ']]) +
      col('Thông tin', [['tin-tuc.html', 'Tin tức'], ['faq.html', 'Hỏi đáp'], ['gioi-thieu.html', 'Giới thiệu'], ['chinh-sach.html#bao-mat', 'Chính sách bảo mật'], ['chinh-sach.html#mien-tru', 'Miễn trừ trách nhiệm']]) +
      '<div><h2>Liên hệ</h2><ul>' +
      '<li>Hotline: <a href="' + telHref(co.hotline) + '">' + esc(co.hotline) + '</a></li>' +
      '<li>Zalo: <a href="' + esc(safeUrl(co.zalo_link)) + '" target="_blank" rel="noopener">' + esc(co.zalo) + '<span class="sr-only"> (mở tab mới)</span></a></li>' +
      '<li>Email: <a href="mailto:' + esc(co.email) + '">' + esc(co.email) + '</a></li>' +
      '<li>' + esc(co.dia_chi) + '</li><li>' + esc(co.gio_lam_viec) + '</li>' +
      '<li><span class="tag tag-sample">Thông tin công ty là dữ liệu mẫu</span></li></ul></div>' +
      '<div class="sub-col"><h2>Nhận tin dự án mới</h2>' + subscribeFormHTML() + '</div>' +
      '</div>' +
      '<div class="footer-bottom"><span>&copy; ' + new Date().getFullYear() + ' ' + esc(co.ten || 'Nhà Ở Xã Hội Khánh Hòa') + '. Dữ liệu công ty đang là bản mẫu.</span>' +
      '<span>' + esc(co.khau_hieu || '') + '</span></div></div>';
    document.body.appendChild(f);
  }

  function buildFloating() {
    var co = D.cong || {};
    var bar = document.createElement('div');
    bar.className = 'bottom-bar';
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'Liên hệ nhanh');
    bar.innerHTML =
      '<a class="bb-call" href="' + telHref(co.hotline) + '">' + icon('phone') + 'Gọi ngay</a>' +
      '<a class="bb-zalo" href="' + esc(safeUrl(co.zalo_link)) + '" target="_blank" rel="noopener">Chat Zalo<span class="sr-only"> (mở tab mới)</span></a>';
    document.body.appendChild(bar);
    var fc = document.createElement('div');
    fc.className = 'float-contact';
    fc.innerHTML =
      '<a class="fc-call" href="' + telHref(co.hotline) + '" aria-label="Gọi hotline ' + esc(co.hotline) + '" title="Gọi hotline">' + icon('phone') + '</a>' +
      '<a class="fc-zalo" href="' + esc(safeUrl(co.zalo_link)) + '" target="_blank" rel="noopener" aria-label="Nhắn Zalo (mở tab mới)" title="Nhắn Zalo">Zalo</a>';
    document.body.appendChild(fc);
  }

  /* ---------- Chatbot kịch bản cố định ---------- */
  function buildChat() {
    var co = D.cong || {};
    var fab = document.createElement('button');
    fab.type = 'button';
    fab.className = 'chat-fab';
    fab.setAttribute('aria-expanded', 'false');
    fab.setAttribute('aria-controls', 'chat-panel');
    fab.setAttribute('aria-label', 'Mở trò chuyện với trợ lý tự động');
    fab.innerHTML = icon('chat') + '<span class="fab-label">Chat với trợ lý</span>';
    var panel = document.createElement('section');
    panel.className = 'chat-panel';
    panel.id = 'chat-panel';
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Trò chuyện với trợ lý tự động');
    panel.innerHTML =
      '<div class="chat-head"><h2>Trợ lý tự động<small>Chỉ ghi nhận thông tin, không tư vấn pháp lý</small></h2>' +
      '<button type="button" class="chat-restart" aria-label="Bắt đầu lại cuộc trò chuyện">Làm lại</button>' +
      '<button type="button" class="chat-close" aria-label="Đóng khung trò chuyện">' + icon('x') + '</button></div>' +
      '<div class="chat-log" role="log" aria-live="polite" aria-label="Nội dung trò chuyện" tabindex="0"></div>' +
      '<form class="chat-form" novalidate><label class="sr-only" for="chat-input">Nhập tin nhắn</label>' +
      '<input id="chat-input" type="text" autocomplete="off" placeholder="Nhập câu trả lời..." maxlength="200">' +
      '<button class="btn btn-primary" type="submit" aria-label="Gửi">' + icon('send') + '</button></form>';
    document.body.appendChild(fab);
    document.body.appendChild(panel);

    var log = $('.chat-log', panel);
    var input = $('#chat-input', panel);
    var form = $('.chat-form', panel);
    var st = { step: 'name', data: {} };
    var NEEDS = ['Tìm hiểu dự án', 'Kiểm tra điều kiện mua', 'Hướng dẫn hồ sơ'];

    function scroll() { log.scrollTop = log.scrollHeight; }
    function bot(text, html) {
      var m = document.createElement('div');
      m.className = 'msg bot';
      if (html) m.innerHTML = html; else m.textContent = text;
      log.appendChild(m);
      scroll();
      return m;
    }
    function user(text) {
      var m = document.createElement('div');
      m.className = 'msg user';
      m.textContent = text;
      log.appendChild(m);
      scroll();
    }
    function clearQuick() { $$('.quick', log).forEach(function (q) { q.remove(); }); }
    function quick(labels) {
      var q = document.createElement('div');
      q.className = 'quick';
      q.setAttribute('role', 'group');
      q.setAttribute('aria-label', 'Gợi ý trả lời nhanh');
      labels.forEach(function (l) {
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = l;
        b.addEventListener('click', function () { handle(l); });
        q.appendChild(b);
      });
      log.appendChild(q);
      scroll();
    }
    function start() {
      log.innerHTML = '';
      st = { step: 'name', data: {} };
      input.disabled = false;
      input.placeholder = 'Nhập họ tên...';
      input.setAttribute('inputmode', 'text');
      bot('Xin chào! Mình là trợ lý tự động của ' + (co.ten || 'Nhà Ở Xã Hội Khánh Hòa') + '. Mình không tư vấn pháp lý; mình chỉ ghi lại thông tin để nhân viên liên hệ bạn.');
      bot('Trước hết, bạn tên là gì ạ?');
    }
    function finish() {
      var d = st.data;
      var proj = window.__currentProject || '';
      submitLead({ loai: 'chatbot', ten: d.ten, sdt: d.sdt, du_an: proj, ghi_chu: d.nhu_cau, dong_y: true })
        .then(function () {
          st.step = 'done';
          input.placeholder = 'Đã chuyển nhân viên';
          bot('Cảm ơn ' + d.ten + '! Mình đã chuyển thông tin cho nhân viên. Nhân viên sẽ liên hệ số ' + d.sdt + ' trong giờ làm việc (' + (co.gio_lam_viec || '') + '). Các câu hỏi cụ thể, kể cả về pháp lý, nhân viên sẽ giải đáp.');
          var m = bot('', '');
          m.innerHTML = 'Trong lúc chờ, bạn có thể xem: <a href="kiem-tra.html">Kiểm tra điều kiện</a>, <a href="du-an.html">Danh sách dự án</a>, <a href="quy-trinh.html">Quy trình &amp; hồ sơ</a>.';
        })
        .catch(function () {
          bot('Rất tiếc, hệ thống chưa gửi được thông tin. Bạn vui lòng gọi hotline ' + (co.hotline || '') + ' hoặc nhắn Zalo giúp mình nhé.');
        });
    }
    function handle(v) {
      user(v);
      clearQuick();
      var d = st.data;
      if (st.step === 'name') {
        if (v.length < 2) { bot('Bạn vui lòng nhập họ tên (ít nhất 2 ký tự) nhé.'); return; }
        d.ten = v.slice(0, 60);
        st.step = 'phone';
        input.placeholder = 'Số điện thoại...';
        input.setAttribute('inputmode', 'tel');
        bot('Chào ' + d.ten + '! Số điện thoại (hoặc số Zalo) để nhân viên liên hệ là gì ạ?');
      } else if (st.step === 'phone') {
        var p = normPhone(v);
        if (!validPhone(p)) { bot('Số điện thoại chưa đúng định dạng Việt Nam (ví dụ 0912 345 678). Bạn nhập lại giúp mình nhé.'); return; }
        d.sdt = p;
        st.step = 'need';
        input.placeholder = 'Hoặc gõ nhu cầu khác...';
        input.setAttribute('inputmode', 'text');
        bot('Bạn cần hỗ trợ về việc gì? Chọn một gợi ý hoặc gõ nhu cầu của bạn.');
        quick(NEEDS);
      } else if (st.step === 'need') {
        d.nhu_cau = v.slice(0, 200);
        st.step = 'consent';
        input.placeholder = 'Đồng ý / Không đồng ý';
        var m = bot('', '');
        m.innerHTML = 'Bạn có đồng ý để chúng tôi lưu họ tên, số điện thoại và nhu cầu trên để liên hệ tư vấn không? Xem <a href="chinh-sach.html#bao-mat">Chính sách bảo mật</a>.';
        quick(['Đồng ý', 'Không đồng ý']);
      } else if (st.step === 'consent') {
        if (/^kh[ôo]ng/i.test(v)) {
          st.step = 'done';
          bot('Mình sẽ không lưu thông tin của bạn. Bạn có thể gọi hotline ' + (co.hotline || '') + ' hoặc nhắn Zalo ' + (co.zalo || '') + ' bất cứ lúc nào. Bấm "Làm lại" nếu muốn bắt đầu lại.');
        } else if (/^(đồng ý|dong y|ok|có|vâng|ừ|uh|yes)/i.test(v)) {
          finish();
        } else {
          bot('Bạn vui lòng chọn "Đồng ý" hoặc "Không đồng ý" nhé.');
          quick(['Đồng ý', 'Không đồng ý']);
        }
      } else {
        bot('Mình đã chuyển thông tin cho nhân viên rồi ạ. Nhân viên sẽ giải đáp các câu hỏi cụ thể (kể cả pháp lý). Bấm "Làm lại" nếu muốn gửi một yêu cầu khác.');
      }
    }
    function open() {
      panel.hidden = false;
      fab.setAttribute('aria-expanded', 'true');
      if (!log.children.length) start();
      input.focus();
    }
    function close() {
      panel.hidden = true;
      fab.setAttribute('aria-expanded', 'false');
      fab.focus();
    }
    fab.addEventListener('click', function () { if (panel.hidden) open(); else close(); });
    $('.chat-close', panel).addEventListener('click', close);
    $('.chat-restart', panel).addEventListener('click', function () { start(); input.focus(); });
    panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = input.value.trim();
      if (!v) return;
      input.value = '';
      handle(v);
    });
    window.openChat = open;
  }

  /* ---------- Form lead ---------- */
  function projectOptions(selected) {
    return (D.projects || []).map(function (p) {
      return '<option value="' + esc(p.id) + '"' + (p.id === selected ? ' selected' : '') + '>' + esc(p.ten) + '</option>';
    }).join('');
  }
  function leadForm(o) {
    o = o || {};
    var id = nextId('lf');
    return '<form class="lead-form" data-lead data-loai="' + esc(o.loai || 'lead') + '" novalidate>' +
      '<div class="field"><label for="' + id + '-ten">Họ và tên</label>' +
      '<input id="' + id + '-ten" name="ten" type="text" autocomplete="name" required aria-describedby="' + id + '-ten-e">' +
      '<p class="field-error" id="' + id + '-ten-e" hidden></p></div>' +
      '<div class="field"><label for="' + id + '-sdt">Số điện thoại / Zalo</label>' +
      '<input id="' + id + '-sdt" name="sdt" type="tel" inputmode="tel" autocomplete="tel" required placeholder="Ví dụ: 0912 345 678" aria-describedby="' + id + '-sdt-e">' +
      '<p class="field-error" id="' + id + '-sdt-e" hidden></p></div>' +
      '<div class="field"><label for="' + id + '-da">Dự án quan tâm <span class="muted">(không bắt buộc)</span></label>' +
      '<select id="' + id + '-da" name="du_an"><option value="">Chưa chọn / quan tâm chung</option>' + projectOptions(o.projectId) + '</select></div>' +
      (o.message ? '<div class="field"><label for="' + id + '-nd">Nội dung cần hỗ trợ <span class="muted">(không bắt buộc)</span></label><textarea id="' + id + '-nd" name="noi_dung" maxlength="500"></textarea></div>' : '') +
      '<label class="consent" for="' + id + '-dy"><input id="' + id + '-dy" type="checkbox" name="dong_y" aria-describedby="' + id + '-dy-e"><span>Tôi đồng ý để ' + esc((D.cong && D.cong.ten) || 'công ty') + ' lưu và dùng họ tên, số điện thoại để liên hệ tư vấn, theo <a href="chinh-sach.html#bao-mat">Chính sách bảo mật</a>.</span></label>' +
      '<p class="field-error" id="' + id + '-dy-e" hidden></p>' +
      '<button class="btn btn-primary btn-block" type="submit">' + (o.cta || 'Gửi thông tin') + '</button>' +
      '<p class="form-note">Miễn phí. Chỉ thu họ tên, số điện thoại và dự án quan tâm. Chúng tôi không nộp hồ sơ thay bạn.</p>' +
      '<div class="form-status" role="status" aria-live="polite"></div></form>';
  }
  function setErr(form, name, msg) {
    var inp = form.elements[name];
    if (!inp) return;
    var e = document.getElementById(inp.getAttribute('aria-describedby'));
    if (!e) return;
    if (msg) { e.textContent = msg; e.hidden = false; inp.setAttribute('aria-invalid', 'true'); }
    else { e.textContent = ''; e.hidden = true; inp.removeAttribute('aria-invalid'); }
  }
  function successBox(title, text) {
    return '<div class="success" role="status" tabindex="-1"><h3>' + esc(title) + '</h3><p>' + text + '</p></div>';
  }
  function handleLeadSubmit(form) {
    var el = form.elements;
    var ten = el.ten.value.trim();
    var sdt = normPhone(el.sdt.value);
    var bad = null;
    setErr(form, 'ten', ten.length < 2 ? 'Vui lòng nhập họ tên (ít nhất 2 ký tự).' : '');
    if (ten.length < 2) bad = bad || el.ten;
    setErr(form, 'sdt', validPhone(sdt) ? '' : 'Số điện thoại chưa hợp lệ. Ví dụ: 0912 345 678 hoặc +84 912 345 678.');
    if (!validPhone(sdt)) bad = bad || el.sdt;
    setErr(form, 'dong_y', el.dong_y.checked ? '' : 'Bạn cần đồng ý để chúng tôi liên hệ.');
    if (!el.dong_y.checked) bad = bad || el.dong_y;
    if (bad) { bad.focus(); return; }
    var du = el.du_an.value;
    var proj = (D.projects || []).filter(function (p) { return p.id === du; })[0];
    var rec = {
      loai: form.getAttribute('data-loai') || 'lead',
      ten: ten, sdt: sdt, du_an: proj ? proj.ten : '', du_an_id: du, dong_y: true
    };
    if (el.noi_dung && el.noi_dung.value.trim()) rec.ghi_chu = el.noi_dung.value.trim();
    if (form.getAttribute('data-note')) rec.ghi_chu = (rec.ghi_chu ? rec.ghi_chu + ' | ' : '') + form.getAttribute('data-note');
    var btn = $('button[type="submit"]', form);
    btn.disabled = true;
    var status = $('.form-status', form);
    submitLead(rec).then(function () {
      var co = D.cong || {};
      var box = document.createElement('div');
      box.innerHTML = successBox('Cảm ơn ' + ten + '!', 'Chúng tôi đã ghi nhận số <strong>' + esc(sdt) + '</strong>. Nhân viên sẽ liên hệ trong giờ làm việc (' + esc(co.gio_lam_viec || '') + ').') +
        '<p class="form-note">Bản xem thử: thông tin hiện lưu trong trình duyệt của bạn, chưa gửi về máy chủ.</p>';
      form.replaceWith(box);
      var s = $('.success', box);
      if (s) s.focus();
    }).catch(function () {
      btn.disabled = false;
      status.innerHTML = '<p class="field-error">Chưa gửi được. Vui lòng thử lại hoặc gọi hotline ' + esc((D.cong && D.cong.hotline) || '') + '.</p>';
    });
  }
  function handleSubscribeSubmit(form) {
    var el = form.elements;
    var v = el.lienhe.value.trim();
    var p = normPhone(v);
    var isPhone = validPhone(p);
    var isMail = validEmail(v);
    setErr(form, 'lienhe', (isPhone || isMail) ? '' : 'Nhập email hợp lệ hoặc số điện thoại Việt Nam.');
    setErr(form, 'dong_y', el.dong_y.checked ? '' : 'Bạn cần đồng ý để đăng ký.');
    if (!(isPhone || isMail)) { el.lienhe.focus(); return; }
    if (!el.dong_y.checked) { el.dong_y.focus(); return; }
    var rec = { loai: 'dang-ky-tin', dong_y: true };
    if (isPhone) rec.sdt = p; else rec.email = v;
    submitLead(rec).then(function () {
      var box = document.createElement('div');
      box.innerHTML = successBox('Đã đăng ký!', 'Chúng tôi sẽ báo khi có dự án mới.');
      form.replaceWith(box);
    }).catch(function () {
      $('.form-status', form).innerHTML = '<p class="field-error">Chưa gửi được, vui lòng thử lại.</p>';
    });
  }
  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (!f || !f.matches) return;
    if (f.matches('form[data-lead]')) { e.preventDefault(); handleLeadSubmit(f); }
    else if (f.matches('form[data-subscribe]')) { e.preventDefault(); handleSubscribeSubmit(f); }
  });

  /* ---------- Thành phần dùng chung ---------- */
  function statusOf(p) { return STATUS[p.tinh_trang] || { label: p.tinh_trang_text || 'Chưa rõ', cls: 'b-info' }; }
  function badge(p) { var s = statusOf(p); return '<span class="badge ' + s.cls + '">' + esc(s.label) + '</span>'; }
  function verifyTag(p) {
    return (p.can_xac_minh && p.can_xac_minh.length) ? '<span class="tag tag-verify" title="Một số thông tin chưa được đối chiếu với nguồn chính thức">Cần xác minh</span>' : '';
  }
  function valHTML(v) {
    if (isNA(v)) return '<span class="na">' + esc(v == null ? 'Chưa có thông tin' : v) + '</span>';
    return esc(v);
  }
  function kv(label, value) { return '<div><dt>' + esc(label) + '</dt><dd>' + valHTML(value) + '</dd></div>'; }
  function soCan(p) {
    if (p.tong_so_can == null) return 'Chưa có thông tin';
    var s = num(p.tong_so_can) + ' căn';
    if (p.so_can_dot_hien_tai != null && p.so_can_dot_hien_tai !== p.tong_so_can) s += ' (đợt hiện tại: ' + num(p.so_can_dot_hien_tai) + ')';
    return s;
  }
  function getCompare() { var c = store.get('so-sanh', []); return Array.isArray(c) ? c : []; }
  function discl() {
    return '<aside class="notice" aria-label="Miễn trừ trách nhiệm"><strong>Miễn trừ trách nhiệm</strong>' + esc((D.cong && D.cong.mien_tru) || '') + '</aside>';
  }
  function sourceLinks(arr) {
    if (!arr || !arr.length) return '<p class="na">Chưa có thông tin nguồn.</p>';
    return '<ul class="src-list">' + arr.map(function (u) {
      var s = safeUrl(u), host = u;
      try { host = new URL(u).hostname; } catch (e) { /* giữ nguyên */ }
      return s ? '<li><a href="' + esc(s) + '" target="_blank" rel="noopener">' + esc(host) + '<span class="sr-only"> (mở tab mới)</span></a></li>' : '<li>' + esc(u) + '</li>';
    }).join('') + '</ul>';
  }
  function accordion(items) {
    return '<div class="accordion">' + items.map(function (f) {
      return '<details class="acc"><summary>' + esc(f.hoi) + '</summary><div class="acc-body"><p>' + esc(f.dap) + '</p></div></details>';
    }).join('') + '</div>';
  }
  function secHead(title, sub) {
    return '<div class="sec-head"><h2>' + esc(title) + '</h2>' + (sub ? '<p>' + esc(sub) + '</p>' : '') + '</div>';
  }
  function pageTile(title, sub, crumbs, extra) {
    var c = '<nav class="crumbs" aria-label="Đường dẫn"><a href="index.html">Trang chủ</a>' +
      (crumbs || []).map(function (x) {
        return '<span aria-hidden="true">/</span>' + (x[0] ? '<a href="' + x[0] + '">' + esc(x[1]) + '</a>' : '<span aria-current="page">' + esc(x[1]) + '</span>');
      }).join('') + '</nav>';
    return '<section class="tile page">' + c + '<h1 class="t-title">' + esc(title) + '</h1>' + (sub ? '<p class="t-sub">' + esc(sub) + '</p>' : '') + (extra || '') + '</section>';
  }
  function setMeta(title, desc) {
    document.title = title;
    var m = $('meta[name="description"]');
    if (m && desc) m.setAttribute('content', desc);
  }
  function shortDate(d) { return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear(); }

  /* ---------- Hình minh họa: tòa nhà theo dữ liệu ---------- */
  function floorsOf(p) { var m = /(\d+)\s*tầng/i.exec(p.tien_do || ''); return m ? +m[1] : 0; }
  function towersOf(p) { var m = /(\d+)\s*(khối|tháp|tòa)/i.exec(p.tien_do || ''); return m ? Math.min(+m[1], 3) : 0; }
  function hashStr(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 2147483647; return h || 1; }
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

  function buildingArt(p, withNote) {
    var fl = floorsOf(p), tw = towersOf(p);
    var floors = fl || 14, n = Math.max(1, Math.min(tw || 2, 3));
    var fh = Math.min(14, 236 / floors), H = Math.round(floors * fh);
    var W = n === 1 ? 112 : n === 2 ? 96 : 80, gap = 32;
    var total = n * W + (n - 1) * gap, x0 = Math.round((400 - total) / 2 / 16) * 16;
    var id = nextId('bw'), r = rng(hashStr(p.id)), s = '';
    s += '<defs><pattern id="' + id + '" width="16" height="' + fh.toFixed(2) + '" patternUnits="userSpaceOnUse"><rect class="b-win" x="4" y="' + (fh * .22).toFixed(2) + '" width="8" height="' + (fh * .5).toFixed(2) + '" opacity=".9"/></pattern></defs>';
    s = s.replace('</defs>', '<radialGradient id="' + id + 'g"><stop offset="0" stop-color="#f6a04d" stop-opacity=".5"/><stop offset="1" stop-color="#f6a04d" stop-opacity="0"/></radialGradient></defs>');
    s += '<circle cx="200" cy="' + (300 - H * .6) + '" r="' + Math.round(110 + H * .3) + '" fill="url(#' + id + 'g)"/>';
    s += '<rect class="b-back" x="8" y="' + (300 - H * .55) + '" width="64" height="' + (H * .55 + 30) + '"/><rect class="b-back" x="328" y="' + (300 - H * .42) + '" width="64" height="' + (H * .42 + 30) + '"/><rect class="b-back" x="64" y="' + (300 - H * .36) + '" width="48" height="' + (H * .36 + 30) + '"/>';
    for (var i = 0; i < n; i++) {
      var x = x0 + i * (W + gap), y = 300 - H;
      s += '<rect class="b-wall" x="' + x + '" y="' + y + '" width="' + W + '" height="' + (H + 30) + '"/>';
      s += '<rect class="b-wall2" x="' + (x + W * .75) + '" y="' + y + '" width="' + (W * .25) + '" height="' + (H + 30) + '" opacity=".6"/>';
      s += '<rect x="' + x + '" y="' + y + '" width="' + W + '" height="' + (H + 30) + '" fill="url(#' + id + ')"/>';
      s += '<rect class="b-roof" x="' + (x - 3) + '" y="' + (y - 5) + '" width="' + (W + 6) + '" height="6"/>';
      for (var k = 0; k < 5; k++) {
        var col = Math.floor(r() * (W / 16 - 1)), row = Math.floor(r() * Math.max(1, floors - 2));
        s += '<rect class="b-lit" x="' + (x + col * 16 + 4) + '" y="' + (y + row * fh + fh * .22).toFixed(1) + '" width="8" height="' + (fh * .5).toFixed(1) + '"/>';
      }
    }
    var note = fl ? 'Hình minh họa, ' + fl + ' tầng' + (tw ? ', ' + tw + ' khối/tháp' : '') + ' theo nguồn' : 'Hình minh họa chung, không theo thiết kế thật';
    return '<div class="tile-art bld" data-par-c=".06"><svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMax meet" role="img" aria-label="Hình minh họa tòa nhà dự án ' + esc(p.ky_hieu) + '">' + s + '</svg>' +
      (withNote === false ? '' : '<span class="fig-note">' + esc(note) + '</span>') + '</div>';
  }

  /* ---------- Hình minh họa hero: nhiều lớp ---------- */
  function towerLayer(seed, base, hMin, hMax, wMin, wMax, fill, winOp, litProb, falloff) {
    var r = rng(seed), x = -30, out = '', wid = 'hp' + seed;
    out += '<defs><pattern id="' + wid + '" width="14" height="16" patternUnits="userSpaceOnUse"><rect x="4" y="4" width="6" height="8" fill="#fff" opacity="' + winOp + '"/></pattern></defs>';
    while (x < 1470) {
      var w = Math.round(wMin + r() * (wMax - wMin)), cx = x + w / 2;
      var f = falloff + (1 - falloff) * Math.min(1, Math.abs(cx - 720) / 440);
      var h = Math.round((hMin + r() * (hMax - hMin)) * f), y = base - h;
      out += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + (h + 320) + '" fill="' + fill + '"/>';
      out += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + (h + 320) + '" fill="url(#' + wid + ')"/>';
      if (litProb) {
        var cols = Math.floor(w / 14) - 1, rows = Math.floor(h / 16) - 1, cnt = Math.round(litProb * cols * rows);
        for (var k = 0; k < cnt; k++) {
          var gx = Math.ceil(x / 14) * 14 + Math.floor(r() * cols) * 14, gy = Math.ceil(y / 16) * 16 + Math.floor(r() * rows) * 16;
          if (gx + 14 <= x + w) out += '<rect x="' + (gx + 4) + '" y="' + (gy + 4) + '" width="6" height="8" fill="#ffb259" opacity=".9"/>';
        }
      }
      x += w + Math.round(r() * 8);
    }
    return out;
  }
  function layerSVG(inner, cls, par, extra) {
    return '<div class="layer ' + (cls || '') + '" data-par="' + par + '" aria-hidden="true"><svg viewBox="0 0 1440 560" preserveAspectRatio="xMidYMax slice" ' + (extra || '') + '>' + inner + '</svg></div>';
  }
  function heroScene() {
    var sun = '<defs><radialGradient id="hsg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff3d1"/><stop offset=".55" stop-color="#ffc062"/><stop offset="1" stop-color="#ffc062" stop-opacity="0"/></radialGradient></defs>' +
      '<circle cx="720" cy="340" r="200" fill="url(#hsg)" opacity=".5"/><circle cx="720" cy="340" r="84" fill="#ffd98a"/>';
    var mount = '<path d="M0 340 L120 270 L220 320 L360 250 L470 330 L560 300 L640 340 Z" fill="#15347a" opacity=".85"/><path d="M800 340 L900 290 L1010 330 L1130 240 L1260 320 L1340 280 L1440 330 L1440 340 Z" fill="#15347a" opacity=".85"/>';
    var water = '<defs><linearGradient id="hwg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a6cc0"/><stop offset=".5" stop-color="#14346f"/><stop offset="1" stop-color="#050f2b"/></linearGradient></defs>' +
      '<rect y="340" width="1440" height="260" fill="url(#hwg)"/><g stroke="#ffc062" stroke-linecap="round" stroke-width="4" opacity=".7"><line x1="650" y1="356" x2="790" y2="356"/><line x1="670" y1="376" x2="770" y2="376"/><line x1="690" y1="396" x2="750" y2="396"/><line x1="560" y1="366" x2="610" y2="366" opacity=".5"/><line x1="830" y1="386" x2="890" y2="386" opacity=".5"/></g>';
    return '<div class="hero-scene" aria-hidden="true"><div class="hero-sky"></div>' +
      layerSVG(sun, '', .55) +
      '<div class="clouds" aria-hidden="true"><span class="cloud c1"></span><span class="cloud c2"></span><span class="cloud c3"></span></div>' +
      layerSVG(mount, '', .4) + layerSVG(water, '', .32) +
      layerSVG(towerLayer(11, 500, 130, 230, 40, 70, '#1a3a7c', .1, 0, .5), '', .24) +
      layerSVG(towerLayer(23, 540, 160, 290, 46, 74, '#0e275b', .16, .05, .32), '', .15) +
      layerSVG(towerLayer(37, 580, 150, 300, 56, 90, '#050d26', .2, .08, .28), '', .06) +
      '</div>';
  }

  /* ---------- Dữ liệu cho biểu đồ ---------- */
  function parseDMY(s) { var a = s.split('/'); return new Date(a[2] + '-' + a[1] + '-' + a[0] + 'T00:00:00'); }
  function periodOf(p) {
    var t = p.thoi_gian_nhan_ho_so || '', s = null, e = null;
    var ds = t.match(/\d{2}\/\d{2}\/\d{4}/g) || [];
    if (ds.length >= 2) { s = parseDMY(ds[0]); e = parseDMY(ds[1]); }
    else if (p.han_ho_so_iso) {
      var m = /(\d{2})\/(\d{2})\s*[–-]\s*(\d{2})\/(\d{2})/.exec(t);
      if (m) { s = new Date(p.han_ho_so_iso.slice(0, 4) + '-' + m[2] + '-' + m[1] + 'T00:00:00'); e = new Date(p.han_ho_so_iso + 'T00:00:00'); }
    }
    if (!s || !e) return null;
    return { s: s, e: e, est: /dự kiến/i.test(t) };
  }
  function priceNum(p) {
    var t = p.gia_ban_m2 || '';
    if (/hai nguồn|tạm tính/i.test(t)) return null;
    var m = /(\d{1,3}(?:\.\d{3})+)\s*đ\/m²/.exec(t);
    return m ? +m[1].replace(/\./g, '') : null;
  }

  function ganttHTML(ps) {
    var rows = [], none = [];
    ps.forEach(function (p) { var pr = periodOf(p); if (pr) rows.push({ p: p, pr: pr }); else none.push(p); });
    var today = startOfToday();
    if (!rows.length) return '<p class="muted" style="text-align:center">Chưa có dự án nào có mốc thời gian rõ ràng.</p>';
    var min = today.getTime(), max = today.getTime();
    rows.forEach(function (r) { min = Math.min(min, r.pr.s.getTime()); max = Math.max(max, r.pr.e.getTime()); });
    min -= 10 * 86400000; max += 10 * 86400000;
    var span = max - min;
    function pct(t) { return ((t - min) / span * 100); }
    var d0 = new Date(min); var cur = new Date(d0.getFullYear(), d0.getMonth() + 1, 1);
    var ticks = [];
    while (cur.getTime() < max) { ticks.push(new Date(cur)); cur = new Date(cur.getFullYear(), cur.getMonth() + 1, 1); }
    var step = Math.ceil(ticks.length / (window.innerWidth < 600 ? 4 : 9));
    var axis = ticks.filter(function (t, i) { return i % step === 0; }).map(function (t) {
      return '<span style="left:' + pct(t.getTime()).toFixed(2) + '%">' + ('0' + (t.getMonth() + 1)).slice(-2) + '/' + t.getFullYear() + '</span>';
    }).join('');
    var tp = pct(today.getTime()).toFixed(2);
    var h = '<div class="gantt g-wrap" data-in role="group" aria-label="Dòng thời gian nhận hồ sơ các dự án"><div class="g-axis" aria-hidden="true">' + axis +
      '<span class="g-today-label" style="left:' + tp + '%">Hôm nay</span></div>';
    rows.forEach(function (r) {
      var left = pct(r.pr.s.getTime()), w = pct(r.pr.e.getTime()) - left;
      var cls = r.p.tinh_trang === 'da-dong-ho-so' && !r.pr.est ? 'closed' : (r.pr.est ? 'est' : '');
      h += '<div class="g-row"><div class="g-label"><strong>' + esc(r.p.ky_hieu) + '</strong><span class="muted">' + shortDate(r.pr.s) + ' – ' + shortDate(r.pr.e) + (r.pr.est ? ' (dự kiến)' : '') + '</span></div>' +
        '<div class="g-track"><span class="g-today" style="left:' + tp + '%"></span><span class="g-bar ' + cls + '" style="left:' + left.toFixed(2) + '%;width:' + Math.max(w, 1.2).toFixed(2) + '%"></span></div></div>';
    });
    h += '</div>';
    if (none.length) {
      h += '<p class="g-none" style="margin-top:12px">Chưa có mốc rõ ràng để vẽ: ' + none.map(function (p) { return esc(p.ky_hieu) + ' (' + esc(isNA(p.thoi_gian_nhan_ho_so) ? 'chưa có thông tin' : p.thoi_gian_nhan_ho_so.toLowerCase()) + ')'; }).join('; ') + '.</p>';
    }
    h += '<p class="caption" style="margin-top:12px">Thanh sọc là mốc dự kiến, cần xác minh. Vạch đứng là ngày hôm nay theo đồng hồ thiết bị.</p>';
    return h;
  }

  function barsHTML(ps) {
    var items = [], skipped = [];
    ps.forEach(function (p) { var v = priceNum(p); if (v) items.push({ p: p, v: v }); else skipped.push(p); });
    if (!items.length) return '<p class="muted" style="text-align:center">Các dự án đã chọn chưa có giá/m² rõ ràng để vẽ cột.</p>' + (skipped.length ? '<p class="caption" style="text-align:center">Chưa vẽ: ' + skipped.map(function (p) { return esc(p.ky_hieu); }).join(', ') + '.</p>' : '');
    var max = Math.max.apply(null, items.map(function (i) { return i.v; })) * 1.12;
    var h = '<div class="bars" data-in role="img" aria-label="Biểu đồ cột giá bán trên mét vuông các dự án có số liệu rõ ràng">';
    items.forEach(function (i) {
      h += '<div class="bar-row"><div class="bl"><span><strong>' + esc(i.p.ky_hieu) + '</strong> <span class="muted">' + esc(i.p.khu_vuc) + '</span></span><span class="bv">' + (i.v / 1e6).toFixed(2).replace('.', ',') + ' triệu đ/m²</span></div>' +
        '<div class="bar-track"><div class="bar-fill" style="--v:' + (i.v / max).toFixed(4) + '"></div></div></div>';
    });
    h += '</div><p class="caption" style="margin-top:16px">Trục bắt đầu từ 0. Chỉ vẽ dự án có một con số rõ ràng trong dữ liệu. Điều kiện giá (VAT, hệ số vị trí Ki, kinh phí bảo trì) có thể khác nhau giữa các dự án: <strong>Cần xác minh</strong>.' +
      (skipped.length ? ' Chưa vẽ: ' + skipped.map(function (p) { return esc(p.ky_hieu); }).join(', ') + ' (chưa có số đơn nhất).' : '') + '</p>';
    return h;
  }

  function mapHTML(ps) {
    var pos = { 'Bắc Nha Trang': 70, 'Nha Trang': 190, 'Nam Nha Trang': 308 };
    var areas = [];
    ps.forEach(function (p) { if (areas.indexOf(p.khu_vuc) < 0) areas.push(p.khu_vuc); });
    var extra = 0;
    var pins = areas.map(function (a) {
      var list = ps.filter(function (p) { return p.khu_vuc === a; });
      var y = pos[a]; if (y == null) { y = 340 + extra * 0; extra++; }
      var open = list.some(function (p) { return p.tinh_trang === 'dang-nhan-ho-so'; });
      return '<a class="m-pin" href="du-an.html?khu_vuc=' + encodeURIComponent(a) + '" aria-label="' + esc(a) + ': ' + list.length + ' dự án"><g transform="translate(150 ' + y + ')">' +
        (open ? '<circle class="m-pulse" r="22"/>' : '') + '<circle class="ring" r="25"/><circle class="bg" r="20"/><text y="5.5">' + list.length + '</text>' +
        '<text class="m-label" x="34" y="-2" style="text-anchor:start;fill:var(--text);font-size:15px">' + esc(a) + '</text>' +
        '<text class="m-sub" x="34" y="15" style="text-anchor:start;font-weight:400;font-size:13px;fill:var(--text-2)">' + list.length + ' dự án' + (open ? ', có dự án đang nhận hồ sơ' : '') + '</text></g></a>';
    }).join('');
    return '<div class="map-wrap"><svg class="map-svg" viewBox="0 0 360 380" role="group" aria-label="Sơ đồ minh họa Khánh Hòa với số dự án theo khu vực">' +
      '<rect class="m-sea" width="360" height="380" rx="0"/><path class="m-land" d="M0 0H200C185 50 215 95 195 150C175 205 215 250 200 300C190 340 205 362 200 380H0Z"/>' +
      '<path class="m-line" d="M200 0C185 50 215 95 195 150C175 205 215 250 200 300C190 340 205 362 200 380"/>' +
      '<circle cx="300" cy="150" r="5" class="m-land"/><circle cx="318" cy="170" r="3" class="m-land"/><circle cx="290" cy="250" r="4" class="m-land"/>' + pins + '</svg>' +
      '<p class="caption" style="margin:12px 0 0;text-align:center">Sơ đồ minh họa, không đúng tỷ lệ. Số trong vòng tròn là số dự án trong khu vực.</p></div>';
  }

  function routeHTML(items, o) {
    o = o || {};
    return '<div class="route" data-route><svg class="route-svg" viewBox="0 0 2 100" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path class="route-bg" d="M1 0V100"/><path class="route-fg" pathLength="1" d="M1 0V100"/></svg>' +
      '<span class="route-dot" aria-hidden="true"></span><ol style="list-style:none;padding:0;margin:0">' +
      items.map(function (s) {
        return '<li class="route-item' + (s.done ? ' done' : '') + '" data-k="' + esc(s.k || '') + '"><span class="route-node" aria-hidden="true">' + s.so + '</span><h3>' + esc(s.title) + '</h3><p>' + esc(s.desc) + '</p>' + (s.extra || '') + '</li>';
      }).join('') + '</ol></div>';
  }

  function gaugeHTML(level) {
    function pt(a) { var r = a * Math.PI / 180; return [(150 + 110 * Math.cos(r)).toFixed(1), (150 - 110 * Math.sin(r)).toFixed(1)]; }
    function arc(a0, a1, on) { var p0 = pt(a0), p1 = pt(a1); return '<path class="g-seg' + (on ? ' on' : '') + '" d="M' + p0[0] + ' ' + p0[1] + ' A110 110 0 0 1 ' + p1[0] + ' ' + p1[1] + '"/>'; }
    var target = { 'co-the-chua-du': -60, 'can-xem-lai': 0, 'co-the-du': 60 }[level];
    var lab = [['co-the-chua-du', 'Có thể chưa đủ'], ['can-xem-lai', 'Cần xem lại'], ['co-the-du', 'Có thể đủ']];
    return '<svg class="gauge" viewBox="0 0 300 170" role="img" aria-label="Thang gợi ý sơ bộ: ' + esc(lab.filter(function (l) { return l[0] === level; })[0][1]) + '">' +
      arc(180, 124, level === 'co-the-chua-du') + arc(118, 62, level === 'can-xem-lai') + arc(56, 0, level === 'co-the-du') +
      '<g class="needle" data-target="' + target + '" style="transform:rotate(-90deg)"><line x1="150" y1="150" x2="150" y2="62"/><circle cx="150" cy="150" r="7"/></g></svg>' +
      '<div class="gauge-labels">' + lab.map(function (l) { return '<span class="' + (l[0] === level ? 'on' : '') + '">' + l[1] + '</span>'; }).join('') + '</div>' +
      '<p class="caption" style="text-align:center;margin-top:8px">Thang minh họa gợi ý sơ bộ, không phải điểm số chính thức.</p>';
  }

  /* ---------- Ô dự án ---------- */
  function projectTile(p, dark) {
    var checked = getCompare().indexOf(p.id) > -1 ? ' checked' : '';
    var href = 'chi-tiet.html?id=' + encodeURIComponent(p.id);
    return '<article class="tile proj-tile' + (dark ? ' dark' : '') + '" aria-labelledby="pt-' + esc(p.id) + '">' +
      '<div class="tags">' + badge(p) + verifyTag(p) + '</div>' +
      '<p class="kh">' + esc(p.khu_vuc) + '</p>' +
      '<h2 class="t-title" id="pt-' + esc(p.id) + '">' + esc(p.ky_hieu) + '<span class="sr-only">: ' + esc(p.ten) + '</span></h2>' +
      '<p class="t-sub">' + esc(p.tinh_trang_text) + '</p>' +
      '<div class="actions"><a class="btn btn-primary" href="' + href + '">Xem chi tiết<span class="sr-only">: ' + esc(p.ten) + '</span></a>' +
      '<label class="btn btn-secondary btn-check"><input type="checkbox" data-compare value="' + esc(p.id) + '"' + checked + '>So sánh<span class="sr-only">: ' + esc(p.ten) + '</span></label></div>' +
      buildingArt(p) + '</article>';
  }
  function newsCard(n, dark) {
    var href = 'tin-tuc.html?id=' + encodeURIComponent(n.id);
    return '<article class="flat' + (dark ? ' dark' : '') + '"><div class="meta"><span class="badge b-info">' + esc(n.chuyen_muc) + '</span><time datetime="' + esc(n.ngay) + '">' + fmtDate(n.ngay) + '</time></div>' +
      '<h3><a href="' + href + '">' + esc(n.tieu_de) + '</a></h3><p class="muted clamp" style="margin:0">' + esc(n.tom_tat) + '</p>' +
      '<a class="more link-more" href="' + href + '">Đọc tiếp<span class="sr-only">: ' + esc(n.tieu_de) + '</span></a></article>';
  }

  /* ---------- Chuyển động ---------- */
  var M = { pars: [], parc: [], routes: [], hero: null, copy: null, ticking: false, bound: false };
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function setMain(html) {
    var m = $('#main');
    m.innerHTML = html;
    initMotion(m);
  }
  function countUp(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    if (isNaN(target) || REDUCE) { el.textContent = num(target); return; }
    var t0 = null, dur = 1400;
    function tick(t) {
      if (t0 == null) t0 = t;
      var k = clamp((t - t0) / dur, 0, 1), e = 1 - Math.pow(1 - k, 4);
      el.textContent = num(Math.round(target * e));
      if (k < 1) requestAnimationFrame(tick);
    }
    el.textContent = '0';
    requestAnimationFrame(tick);
  }
  function applyNeedles(root) {
    $$('.needle', root).forEach(function (n) {
      var t = n.getAttribute('data-target');
      if (REDUCE) { n.style.transform = 'rotate(' + t + 'deg)'; return; }
      setTimeout(function () { n.style.transform = 'rotate(' + t + 'deg)'; }, 120);
    });
  }
  function initMotion(root) {
    var rvs = $$('[data-rv]', root);
    // tự gắn hiện dần cho các khối chính
    $$('.tile > .t-title, .tile > .t-sub, .tile > .actions, .tile > .tags, .tile > .kh, .tile > .eyebrow, .sec-head, .stat, .flat, .route-item, .accordion, .panel, .notice, .lead-panel, .dl-rows, .map-wrap, .g-wrap, .bars, .table-wrap, .wiz, .result-body, .checklist, .warn-list, .gauge', root)
      .forEach(function (el, i) {
        if (!el.hasAttribute('data-rv')) { el.setAttribute('data-rv', ''); rvs.push(el); }
      });
    $$('.stats-row .stat, .flat-grid .flat, .tile-grid > .tile', root).forEach(function (el, i) { el.style.setProperty('--d', (i % 4) * 0.08 + 's'); });
    function alive(e) { return document.documentElement.contains(e); }
    M.pars = M.pars.filter(alive); M.parc = M.parc.filter(alive); M.routes = M.routes.filter(alive);
    var counters = $$('[data-count]', root);
    var inEls = $$('[data-in]', root);
    M.pars = M.pars.concat($$('[data-par]', root));
    M.parc = M.parc.concat($$('[data-par-c]', root));
    M.routes = M.routes.concat($$('[data-route]', root));
    var hero = $('[data-hero]', root);
    if (hero) { M.hero = hero; M.copy = $('.hero-copy', hero); }
    var tg = $('.motion-toggle', root);
    if (tg) tg.addEventListener('click', function () {
      var p = tg.getAttribute('aria-pressed') !== 'true';
      tg.setAttribute('aria-pressed', p ? 'true' : 'false');
      tg.setAttribute('aria-label', p ? 'Phát lại chuyển động nền' : 'Tạm dừng chuyển động nền');
      document.documentElement.classList.toggle('motion-paused', p);
    });
    applyNeedles(root);
    if (REDUCE || !('IntersectionObserver' in window)) {
      rvs.forEach(function (e) { e.classList.add('in'); });
      counters.forEach(function (c) { c.textContent = num(parseFloat(c.getAttribute('data-count'))); });
      inEls.forEach(function (e) { e.classList.add('in'); });
      $$('.route-item', root).forEach(function (e) { e.classList.add('on'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          var el = en.target;
          if (el.hasAttribute('data-rv')) el.classList.add('in');
          if (el.hasAttribute('data-count')) countUp(el);
          if (el.hasAttribute('data-in')) el.classList.add('in');
          io.unobserve(el);
        });
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
      rvs.concat(counters, inEls).forEach(function (el) { io.observe(el); });
    }
    if (!M.bound) {
      M.bound = true;
      window.addEventListener('scroll', requestUpdate, { passive: true });
      window.addEventListener('resize', requestUpdate);
    }
    requestUpdate();
  }
  function requestUpdate() { if (!M.ticking) { M.ticking = true; requestAnimationFrame(updateMotion); } }
  function updateMotion() {
    M.ticking = false;
    var y = window.pageYOffset || 0, vh = window.innerHeight;
    var nav = $('.site-nav-bar');
    if (nav) nav.classList.toggle('scrolled', y > 8);
    if (!REDUCE) {
      if (M.hero) {
        var hh = M.hero.offsetHeight, yy = Math.min(y, hh);
        if (y < hh + 80) {
          M.pars.forEach(function (el) {
            if (M.hero.contains(el)) el.style.transform = 'translate3d(0,' + (yy * parseFloat(el.getAttribute('data-par'))).toFixed(1) + 'px,0)';
          });
          if (M.copy) {
            var p = clamp(y / (hh * .55), 0, 1);
            M.copy.style.transform = 'translate3d(0,' + (p * 36).toFixed(1) + 'px,0) scale(' + (1 - p * .06).toFixed(3) + ')';
            M.copy.style.opacity = (1 - p * .9).toFixed(3);
          }
        }
      }
      M.parc.forEach(function (el) {
        var r = el.parentNode.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        var off = clamp((r.top + r.height / 2 - vh / 2) * parseFloat(el.getAttribute('data-par-c')), 0, 40);
        el.style.transform = 'translate3d(0,' + off.toFixed(1) + 'px,0)';
      });
    }
    M.routes.forEach(function (rt) {
      var r = rt.getBoundingClientRect();
      if (r.bottom < -50 || r.top > vh + 50) { if (r.top > vh) return; }
      var line = vh * .62;
      var p = clamp((line - r.top) / Math.max(1, r.height), 0, 1);
      var fg = $('.route-fg', rt), dot = $('.route-dot', rt);
      if (fg) fg.style.strokeDashoffset = (1 - p).toFixed(4);
      if (dot) dot.style.transform = 'translate3d(0,' + (p * Math.max(0, r.height - 24)).toFixed(1) + 'px,0)';
      $$('.route-item', rt).forEach(function (it) {
        var n = it.getBoundingClientRect();
        it.classList.toggle('on', n.top < line);
      });
    });
  }
  /* ---------- Trang: Trang chủ ---------- */
  function renderHome() {
    var co = D.cong, ps = D.projects, today = startOfToday();
    var open = ps.filter(function (p) { return p.tinh_trang === 'dang-nhan-ho-so' || p.tinh_trang === 'sap-mo-ban'; });
    var totalUnits = ps.reduce(function (s, p) { return s + (p.tong_so_can || 0); }, 0);
    var upcoming = ps.filter(function (p) { return p.han_ho_so_iso && new Date(p.han_ho_so_iso + 'T00:00:00') >= today; })
      .sort(function (a, b) { return a.han_ho_so_iso < b.han_ho_so_iso ? -1 : 1; })[0];
    var featured = open.slice().sort(function (a, b) { return (a.tinh_trang === 'dang-nhan-ho-so' ? 0 : 1) - (b.tinh_trang === 'dang-nhan-ho-so' ? 0 : 1); }).slice(0, 3);
    var news = D.tin.slice().sort(function (a, b) { return a.ngay < b.ngay ? 1 : -1; }).slice(0, 3);
    var dl = upcoming ? daysUntil(upcoming.han_ho_so_iso) : null;
    var steps = D.quytrinh.cac_buoc.slice(0, 4).map(function (s) {
      return { so: s.so, title: s.tieu_de, desc: String(s.mo_ta).split('. ')[0].replace(/\.$/, '') + '.' };
    });
    var why = [['shield', 'Độc lập'], ['wallet', 'Miễn phí'], ['scale', 'Không môi giới'], ['lock', 'Bảo mật']];

    setMain(
      '<section class="tile dark hero" data-hero><div class="hero-copy">' +
      '<h1 class="t-title">Nhà ở xã hội Khánh Hòa</h1><p class="t-sub">Biết đủ điều kiện, nộp đúng hồ sơ.</p>' +
      '<div class="actions"><a class="btn btn-primary" href="kiem-tra.html">Kiểm tra điều kiện</a><a class="btn btn-secondary" href="du-an.html">Xem dự án</a></div></div>' +
      heroScene() +
      '<button type="button" class="motion-toggle" aria-pressed="false" aria-label="Tạm dừng chuyển động nền"><span class="i-pause">' + icon('pause', '', 2) + '</span><span class="i-play">' + icon('play', '', 2) + '</span></button>' +
      '<span class="fig-note">Hình minh họa</span></section>' +

      '<section class="tile short"><h2 class="t-title">Cái nhìn nhanh</h2><p class="t-sub">Số liệu tổng hợp từ nguồn công khai.</p>' +
      '<div class="stats-row">' +
      '<div class="stat"><span class="num" data-count="' + ps.length + '">' + ps.length + '</span><span class="lbl">dự án đang theo dõi</span></div>' +
      '<div class="stat"><span class="num" data-count="' + open.length + '">' + open.length + '</span><span class="lbl">đang hoặc sắp nhận hồ sơ</span></div>' +
      '<div class="stat"><span class="num" data-count="' + totalUnits + '">' + num(totalUnits) + '</span><span class="lbl">căn theo thông tin công khai</span><span class="sub">Cần xác minh</span></div>' +
      '<div class="stat"><span class="num sm">' + (upcoming ? fmtDate(upcoming.han_ho_so_iso) : 'Chưa có') + '</span><span class="lbl">hạn nhận hồ sơ gần nhất' + (upcoming ? ' (' + esc(upcoming.ky_hieu) + ')' : '') + '</span>' +
      (dl != null ? '<span class="sub">' + (dl === 0 ? 'Hết hạn hôm nay' : 'Còn ' + dl + ' ngày') + '</span>' : '') + '</div>' +
      '</div></section>' +

      (featured[0] ? projectTile(featured[0], true) : '') +
      (featured.length > 1 ? '<div class="tile-grid">' + featured.slice(1).map(function (p, i) { return projectTile(p, i === 1); }).join('') + '</div>' : '') +

      '<section class="tile short"><h2 class="t-title">Bốn bước đầu tiên</h2><p class="t-sub">Từ theo dõi thông báo đến nộp hồ sơ.</p>' + routeHTML(steps) +
      '<div class="actions"><a class="btn btn-primary" href="quy-trinh.html">Xem đủ ' + D.quytrinh.cac_buoc.length + ' bước</a><a class="btn btn-secondary" href="quy-trinh.html#checklist">Checklist hồ sơ</a></div></section>' +

      '<div class="tile-grid">' + co.cam_ket.map(function (c, i) {
        var w = why[i] || ['check', 'Cam kết'];
        return '<section class="tile mini' + ((i === 1 || i === 2) ? ' dark' : '') + '"><div class="wiz-ic">' + icon(w[0], '', 1.25) + '</div><h2 class="t-title">' + w[1] + '</h2><p class="t-sub">' + esc(c) + '</p></section>';
      }).join('') + '</div>' +

      '<section class="tile dark short"><h2 class="t-title">Khắp Khánh Hòa</h2><p class="t-sub">Chọn khu vực để xem dự án.</p>' + mapHTML(ps) +
      '<div class="actions"><a class="btn btn-primary" href="du-an.html">Tất cả dự án</a><a class="btn btn-secondary" href="so-sanh.html">So sánh dự án</a></div></section>' +

      '<section class="section"><div class="wrap">' + secHead('Tin mới', 'Chính sách và thông báo mở bán.') +
      '<div class="flat-grid c3">' + news.map(function (n) { return newsCard(n); }).join('') + '</div>' +
      '<div class="actions"><a class="btn btn-secondary" href="tin-tuc.html">Tất cả tin tức</a></div></div></section>' +

      '<section class="section gray"><div class="wrap narrow">' + secHead('Hỏi đáp', 'Những câu hỏi được hỏi nhiều nhất.') + accordion(D.faq.slice(0, 4)) +
      '<div class="actions"><a class="btn btn-secondary" href="faq.html">Xem tất cả câu hỏi</a></div></div></section>' +

      '<section class="tile dark short"><h2 class="t-title">Để lại số điện thoại</h2><p class="t-sub">Nhân viên gọi lại, tư vấn miễn phí.</p>' +
      '<div class="lead-panel">' + leadForm({ cta: 'Gọi lại cho tôi', loai: 'trang-chu' }) + '</div></section>'
    );
  }

  /* ---------- Trang: Danh sách dự án ---------- */
  function renderProjects() {
    var ps = D.projects;
    var qs = new URLSearchParams(location.search);
    var areas = ps.map(function (p) { return p.khu_vuc; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
    var stKeys = Object.keys(STATUS);
    setMain(
      pageTile('Dự án', 'Nhà ở xã hội tại Khánh Hòa, tổng hợp từ nguồn công khai.', [[null, 'Dự án']]) +
      '<section class="tile dark short"><h2 class="t-title">Khắp Khánh Hòa</h2><p class="t-sub">Chọn khu vực để lọc danh sách.</p>' + mapHTML(ps) + '</section>' +
      '<section class="section"><div class="wrap">' + secHead('Mốc nhận hồ sơ', 'Mỗi thanh là một đợt nhận hồ sơ.') + ganttHTML(ps) + '</div></section>' +
      '<section class="section gray" id="danh-sach"><div class="wrap">' + secHead('Tất cả dự án') +
      '<div class="filters" role="search" aria-label="Lọc dự án">' +
      '<div class="field"><label for="f-kv">Khu vực</label><select id="f-kv"><option value="">Tất cả khu vực</option>' +
      areas.map(function (a) { return '<option value="' + esc(a) + '">' + esc(a) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="f-tt">Tình trạng</label><select id="f-tt"><option value="">Tất cả tình trạng</option>' +
      stKeys.map(function (k) { return '<option value="' + k + '">' + esc(STATUS[k].label) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field" style="align-self:end"><button type="button" class="btn btn-secondary" id="f-reset">Đặt lại</button></div></div>' +
      '<p class="count-line" id="res-count" role="status" aria-live="polite"></p>' +
      '<div class="compare-bar" id="compare-bar"></div></div></section>' +
      '<div class="tile-grid" id="plist"></div>' +
      '<section class="section"><div class="wrap narrow">' + discl() + '</div></section>'
    );
    var kv_ = $('#f-kv'), tt = $('#f-tt');
    if (areas.indexOf(qs.get('khu_vuc')) > -1) kv_.value = qs.get('khu_vuc');
    if (STATUS[qs.get('tinh_trang')]) tt.value = qs.get('tinh_trang');
    function draw() {
      var list = ps.filter(function (p) { return (!kv_.value || p.khu_vuc === kv_.value) && (!tt.value || p.tinh_trang === tt.value); });
      var grid = $('#plist');
      grid.innerHTML = list.length ? list.map(function (p, i) { return projectTile(p, i % 2 === 1); }).join('') : '<p class="tile short" style="min-height:0">Không có dự án phù hợp bộ lọc.</p>';
      $('#res-count').textContent = 'Hiển thị ' + list.length + ' / ' + ps.length + ' dự án';
      updateCompareBar();
      initMotion(grid);
    }
    kv_.addEventListener('change', draw);
    tt.addEventListener('change', draw);
    $('#f-reset').addEventListener('click', function () { kv_.value = ''; tt.value = ''; draw(); kv_.focus(); });
    draw();
  }
  function updateCompareBar() {
    var b = $('#compare-bar');
    if (!b) return;
    var c = getCompare();
    b.innerHTML = '<span id="cmp-live" role="status" aria-live="polite"><strong>' + c.length + '/3</strong> dự án được chọn để so sánh.</span>' +
      '<a class="btn btn-primary" href="so-sanh.html">Mở bảng so sánh</a>';
  }
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (!t || !t.matches || !t.matches('input[data-compare]')) return;
    var c = getCompare();
    var i = c.indexOf(t.value);
    if (t.checked) {
      if (c.length >= 3 && i < 0) {
        t.checked = false;
        var live = $('#cmp-live');
        if (live) live.textContent = 'Chỉ so sánh tối đa 3 dự án. Hãy bỏ chọn một dự án trước.';
        return;
      }
      if (i < 0) c.push(t.value);
    } else if (i > -1) {
      c.splice(i, 1);
    }
    store.set('so-sanh', c);
    $$('input[data-compare]').forEach(function (x) { if (x.value === t.value) x.checked = t.checked; });
    updateCompareBar();
  });

  /* ---------- Trang: Chi tiết dự án ---------- */
  function renderDetail() {
    var id = new URLSearchParams(location.search).get('id');
    var p = D.projects.filter(function (x) { return x.id === id; })[0];
    if (!p) {
      setMeta('Không tìm thấy dự án - Nhà Ở Xã Hội Khánh Hòa', 'Không tìm thấy dự án bạn yêu cầu.');
      setMain(pageTile('Không tìm thấy dự án', 'Đường dẫn có thể đã cũ hoặc dự án chưa có trong danh sách.', [['du-an.html', 'Dự án'], [null, 'Không tìm thấy']],
        '<div class="actions"><a class="btn btn-primary" href="du-an.html">Về danh sách dự án</a></div>'));
      return;
    }
    window.__currentProject = p.ten;
    setMeta(p.ten + ' - Nhà Ở Xã Hội Khánh Hòa', 'Thông tin dự án ' + p.ten + ' tại ' + p.khu_vuc + ': số căn, diện tích, giá, thời gian nhận hồ sơ, pháp lý (tham khảo, cần xác minh).');
    var d = p.han_ho_so_iso ? daysUntil(p.han_ho_so_iso) : null;
    var checked = getCompare().indexOf(p.id) > -1 ? ' checked' : '';
    var verify = (p.can_xac_minh && p.can_xac_minh.length) ?
      '<aside class="notice"><strong>Những điểm cần xác minh</strong><ul>' + p.can_xac_minh.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></aside>' : '';
    function block(title, inner) { return '<div><h2 class="block-title">' + title + '</h2>' + inner + '</div>'; }
    setMain(
      '<section class="tile page" style="padding-bottom:0"><nav class="crumbs" aria-label="Đường dẫn"><a href="index.html">Trang chủ</a><span aria-hidden="true">/</span><a href="du-an.html">Dự án</a><span aria-hidden="true">/</span><span aria-current="page">' + esc(p.ky_hieu) + '</span></nav>' +
      '<div class="tags">' + badge(p) + verifyTag(p) + '</div>' +
      '<h1 class="t-title">' + esc(p.ten) + '</h1><p class="t-sub">' + esc(p.tinh_trang_text) + '</p>' +
      '<div class="actions"><a class="btn btn-primary" href="#quan-tam">Tôi quan tâm</a><label class="btn btn-secondary btn-check"><input type="checkbox" data-compare value="' + esc(p.id) + '"' + checked + '>So sánh</label></div>' +
      buildingArt(p) + '</section>' +

      '<section class="tile dark short"><h2 class="t-title">Một cái nhìn nhanh</h2><div class="stats-row" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">' +
      '<div class="stat"><span class="num"' + (p.tong_so_can != null ? ' data-count="' + p.tong_so_can + '"' : '') + '>' + (p.tong_so_can != null ? num(p.tong_so_can) : '—') + '</span><span class="lbl">tổng số căn</span></div>' +
      (p.so_can_dot_hien_tai != null ? '<div class="stat"><span class="num" data-count="' + p.so_can_dot_hien_tai + '">' + num(p.so_can_dot_hien_tai) + '</span><span class="lbl">căn đợt hiện tại</span></div>' : '') +
      '<div class="stat"><span class="num" style="font-size:1.75rem;line-height:1.2">' + (isNA(p.dien_tich) ? '—' : esc(p.dien_tich)) + '</span><span class="lbl">diện tích</span></div>' +
      (d != null ? '<div class="stat"><span class="num" style="font-size:1.75rem;line-height:1.2">' + (d >= 0 ? (d === 0 ? 'Hôm nay' : d + ' ngày') : 'Đã qua hạn') + '</span><span class="lbl">đến hạn nhận hồ sơ ' + fmtDate(p.han_ho_so_iso) + '</span></div>' : '') +
      '</div><p class="caption" style="margin-top:28px">Số liệu tổng hợp từ báo chí, cập nhật ' + esc(fmtDate(D.dataDate)) + '. <strong>Cần xác minh</strong> với chủ đầu tư.</p></section>' +

      '<section class="section"><div class="wrap narrow stack-gap">' +
      block('Mốc nhận hồ sơ', ganttHTML([p]) + '<dl class="dl-rows" style="margin-top:16px">' + kv('Thời gian', p.thoi_gian_nhan_ho_so) + kv('Nơi nhận', p.noi_nhan_ho_so) + '</dl>') +
      block('Giá bán và thanh toán', '<dl class="dl-rows">' + kv('Giá bán / m²', p.gia_ban_m2) + kv('Giá ước tính', p.gia_uoc_tinh) + kv('Giá thuê mua', p.gia_thue_mua) + kv('Hệ số vị trí (Ki)', p.he_so_ki) + kv('Phương thức thanh toán', 'Chưa có thông tin trong nguồn đã đọc') + '</dl>') +
      block('Tổng quan', '<dl class="dl-rows">' + kv('Khu vực', p.khu_vuc) + kv('Địa điểm', p.dia_diem) + kv('Số căn', soCan(p)) + kv('Diện tích', p.dien_tich) + kv('Đối tượng', p.doi_tuong) + '</dl>') +
      block('Tiện ích và tiến độ', '<dl class="dl-rows">' + kv('Tiện ích', p.tien_ich) + kv('Tiến độ xây dựng', p.tien_do) + '</dl>') +
      block('Pháp lý và chủ đầu tư', '<dl class="dl-rows">' + kv('Chủ đầu tư', p.chu_dau_tu) + kv('Pháp lý', p.phap_ly) + '</dl>') +
      verify +
      block('Nguồn tham khảo', sourceLinks(p.nguon)) + discl() + '</div></section>' +

      '<section class="tile dark short" id="quan-tam"><h2 class="t-title">Quan tâm dự án này?</h2><p class="t-sub">Để lại số điện thoại, nhân viên sẽ gọi lại.</p>' +
      '<div class="lead-panel">' + leadForm({ projectId: p.id, cta: 'Tôi quan tâm dự án này', loai: 'quan-tam-du-an' }) + '</div>' +
      '<div class="actions"><a class="btn btn-secondary" href="kiem-tra.html">Kiểm tra điều kiện</a></div></section>'
    );
  }

  /* ---------- Trang: So sánh ---------- */
  function renderCompare() {
    var ps = D.projects;
    var qIds = (new URLSearchParams(location.search).get('ids') || '').split(',').filter(Boolean);
    var sel = (qIds.length ? qIds : getCompare()).filter(function (id) { return ps.some(function (p) { return p.id === id; }); }).slice(0, 3);
    setMain(
      pageTile('So sánh', 'Chọn 2 đến 3 dự án để xem cạnh nhau.', [[null, 'So sánh']]) +
      '<section class="section"><div class="wrap">' +
      '<fieldset class="pick-list" id="pick"><legend class="sr-only">Chọn 2 đến 3 dự án</legend>' +
      ps.map(function (p) {
        return '<label class="pick"><input type="checkbox" value="' + esc(p.id) + '"' + (sel.indexOf(p.id) > -1 ? ' checked' : '') + '><span><span class="pk-n">' + esc(p.khu_vuc) + '</span>' + esc(p.ky_hieu) + '</span></label>';
      }).join('') + '</fieldset>' +
      '<p id="cmp-msg" class="count-line" role="status" aria-live="polite"></p></div></section>' +
      '<section class="tile short" id="cmp-chart-tile" hidden><h2 class="t-title">Giá bán / m²</h2><p class="t-sub">Chỉ vẽ dự án có số rõ ràng.</p><div class="wrap narrow" style="width:100%;margin-top:32px" id="cmp-chart"></div></section>' +
      '<section class="section" id="cmp-table-sec" hidden><div class="wrap" id="cmp-out"></div></section>' +
      '<section class="section"><div class="wrap narrow">' + discl() + '</div></section>'
    );
    function draw() {
      var ids = $$('#pick input:checked').map(function (i) { return i.value; });
      $$('#pick input').forEach(function (i) { i.disabled = !i.checked && ids.length >= 3; });
      store.set('so-sanh', ids);
      var out = $('#cmp-out');
      if (ids.length < 2) {
        $('#cmp-msg').textContent = ids.length ? 'Chọn thêm ít nhất 1 dự án nữa để so sánh.' : 'Hãy chọn ít nhất 2 dự án.';
        out.innerHTML = '';
        $('#cmp-chart-tile').hidden = true; $('#cmp-table-sec').hidden = true;
        return;
      }
      $('#cmp-msg').textContent = 'Đang so sánh ' + ids.length + ' dự án.';
      var sp = ids.map(function (id) { return ps.filter(function (p) { return p.id === id; })[0]; });
      $('#cmp-chart').innerHTML = barsHTML(sp);
      $('#cmp-chart-tile').hidden = false; $('#cmp-table-sec').hidden = false;
      var rows = [
        ['Tình trạng', function (p) { return badge(p) + '<div class="small muted" style="margin-top:6px">' + esc(p.tinh_trang_text) + '</div>'; }],
        ['Khu vực', function (p) { return valHTML(p.khu_vuc); }],
        ['Địa điểm', function (p) { return valHTML(p.dia_diem); }],
        ['Chủ đầu tư', function (p) { return valHTML(p.chu_dau_tu); }],
        ['Số căn', function (p) { return valHTML(soCan(p)); }],
        ['Diện tích', function (p) { return valHTML(p.dien_tich); }],
        ['Giá bán / m²', function (p) { return valHTML(p.gia_ban_m2); }],
        ['Giá ước tính', function (p) { return valHTML(p.gia_uoc_tinh); }],
        ['Giá thuê mua', function (p) { return valHTML(p.gia_thue_mua); }],
        ['Nhận hồ sơ', function (p) { return valHTML(p.thoi_gian_nhan_ho_so); }],
        ['Tiến độ', function (p) { return valHTML(p.tien_do); }],
        ['Cần xác minh', function (p) { return (p.can_xac_minh && p.can_xac_minh.length) ? '<span class="tag tag-verify">Cần xác minh</span><ul class="small" style="margin:8px 0 0;padding-left:1.1rem">' + p.can_xac_minh.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '<span class="na">Không có ghi chú</span>'; }]
      ];
      out.innerHTML = '<div class="table-wrap" tabindex="0" role="region" aria-label="Bảng so sánh dự án, cuộn ngang nếu cần"><table class="compare"><caption class="sr-only">So sánh ' + ids.length + ' dự án</caption><thead><tr><th scope="col"><span class="sr-only">Tiêu chí</span></th>' +
        sp.map(function (p) { return '<th scope="col"><a href="chi-tiet.html?id=' + encodeURIComponent(p.id) + '">' + esc(p.ky_hieu) + '</a><div class="small muted" style="font-weight:400">' + esc(p.ten) + '</div></th>'; }).join('') + '</tr></thead><tbody>' +
        rows.map(function (r) { return '<tr><th scope="row">' + r[0] + '</th>' + sp.map(function (p) { return '<td>' + r[1](p) + '</td>'; }).join('') + '</tr>'; }).join('') +
        '</tbody></table></div>';
      initMotion($('#cmp-chart-tile'));
    }
    $('#pick').addEventListener('change', draw);
    draw();
  }

  function evaluate(a, q) {
    var reasons = [], notes = [], level = 'co-the-du';
    var cap = a.hon_nhan === 'ket-hon' ? q.tran_thu_nhap_ket_hon_trieu : q.tran_thu_nhap_doc_than_trieu;
    var who = a.hon_nhan === 'ket-hon' ? 'đã kết hôn (tổng thu nhập hai vợ chồng)' : 'độc thân';
    function worsen(l) {
      var order = { 'co-the-du': 0, 'can-xem-lai': 1, 'co-the-chua-du': 2 };
      if (order[l] > order[level]) level = l;
    }
    if (a.nha_o === 'da-huong-ho-tro' || a.nha_o === 'co-nha-du-rong') {
      worsen('co-the-chua-du');
      reasons.push('Điều kiện về nhà ở: ' + (a.nha_o === 'da-huong-ho-tro' ? 'bạn đã được hưởng chính sách hỗ trợ nhà ở của Nhà nước.' : 'bạn đã có nhà ở với diện tích đủ rộng.'));
    }
    if (Number(a.thu_nhap) > cap) {
      if (a.doi_tuong === 'uu-tien') {
        worsen('can-xem-lai');
        reasons.push('Thu nhập ' + a.thu_nhap + ' triệu/tháng vượt mức trần chung ' + cap + ' triệu đối với người ' + who + ', nhưng nhóm ưu tiên không áp dụng điều kiện thu nhập như các nhóm khác nên cần nhân viên xem lại.');
      } else {
        worsen('co-the-chua-du');
        reasons.push('Điều kiện thu nhập: ' + a.thu_nhap + ' triệu/tháng vượt mức trần ' + cap + ' triệu đối với người ' + who + '.');
      }
    }
    if (a.doi_tuong === 'khac') { worsen('can-xem-lai'); reasons.push('Nhóm đối tượng chưa rõ hoặc thuộc nhóm khác, cần nhân viên xác định.'); }
    if (a.cu_tru === 'khong') { worsen('can-xem-lai'); reasons.push('Điều kiện cư trú theo từng dự án và Luật Cư trú, cần xác nhận.'); }
    if (a.nha_o === 'co-nha-dien-tich-thap') notes.push('Bạn có nhà nhưng diện tích bình quân thấp: cần chứng minh diện tích bình quân đầu người dưới ' + q.dien_tich_binh_quan_toi_da_m2 + ' m² sàn.');
    if (level === 'co-the-du') reasons.push('Theo thông tin bạn nhập, chưa thấy điểm vướng về nhà ở, thu nhập (' + a.thu_nhap + ' triệu, trần ' + cap + ' triệu), nhóm đối tượng và cư trú.');
    return { level: level, reasons: reasons, notes: notes, cap: cap };
  }

  /* ---------- Trang: Kiểm tra điều kiện ---------- */
  var Q_ICON = { doi_tuong: 'users', hon_nhan: 'rings', thu_nhap: 'coin', nha_o: 'home', cu_tru: 'pin' };
  function renderCheck() {
    var dk = D.dieukien, qs = dk.cau_hoi, q = dk.quy_tac;
    var ans = {}, idx = 0;
    setMain(
      pageTile('Kiểm tra điều kiện', qs.length + ' câu hỏi, một gợi ý sơ bộ.', [[null, 'Kiểm tra điều kiện']]) +
      '<section class="section" style="padding-top:12px"><div class="wrap narrow">' +
      '<div class="notice" style="margin-bottom:40px"><strong>Chỉ là gợi ý sơ bộ</strong>' + esc(D.cong.mien_tru) + '</div>' +
      '<div class="wiz" id="wiz"></div>' +
      '<p class="caption" style="margin-top:28px;text-align:center">Mức trần đang dùng: người độc thân ' + q.tran_thu_nhap_doc_than_trieu + ' triệu đồng/tháng, người đã kết hôn ' + q.tran_thu_nhap_ket_hon_trieu + ' triệu đồng/tháng. Các mức này <strong>cần xác minh</strong> với văn bản hiện hành. Cập nhật dữ liệu: ' + esc(fmtDate(dk.cap_nhat)) + '.</p>' +
      '</div></section>'
    );
    var wiz = $('#wiz');
    function labelOf(qq, v) {
      if (qq.loai === 'so-trieu-dong') return v + ' triệu đồng/tháng';
      var l = (qq.lua_chon || []).filter(function (x) { return x.gia_tri === v; })[0];
      return l ? l.nhan : v;
    }
    function showQ() {
      var qq = qs[idx];
      var pct = idx / qs.length;
      var body;
      if (qq.loai === 'so-trieu-dong') {
        var val = ans[qq.id] != null ? ans[qq.id] : '';
        body = '<label class="wiz-q" for="q-in" id="q-lg" tabindex="-1">' + esc(qq.hoi) + '</label>' +
          '<div class="field" style="max-width:300px;margin:0 auto"><input id="q-in" name="v" type="number" inputmode="decimal" min="0" step="0.5" value="' + esc(val) + '" aria-describedby="q-hint q-err" style="text-align:center;font-size:1.5rem;min-height:56px">' +
          '<span class="hint" id="q-hint" style="text-align:center">Đơn vị: triệu đồng/tháng (ví dụ 12 hoặc 12,5).</span></div><p class="field-error" id="q-err" hidden></p>';
      } else {
        body = '<fieldset aria-describedby="q-err"><legend class="wiz-q" id="q-lg" tabindex="-1">' + esc(qq.hoi) + '</legend><div class="radio-list">' +
          qq.lua_chon.map(function (c, i) {
            return '<label class="radio"><input type="radio" name="v" value="' + esc(c.gia_tri) + '"' + (ans[qq.id] === c.gia_tri ? ' checked' : '') + (i === 0 ? ' required' : '') + '><span>' + esc(c.nhan) + '</span></label>';
          }).join('') + '</div></fieldset><p class="field-error" id="q-err" hidden></p>';
      }
      wiz.innerHTML = '<form id="wizform" novalidate><div class="wiz-ic">' + icon(Q_ICON[qq.id] || 'doc', '', 1.25) + '</div>' +
        '<p class="wiz-count">Câu ' + (idx + 1) + ' trên ' + qs.length + '</p>' +
        '<div class="progress" role="progressbar" aria-label="Tiến độ trả lời" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(pct * 100) + '"><span style="transform:scaleX(' + pct.toFixed(3) + ')"></span></div>' + body +
        '<div class="wiz-actions"><button type="submit" class="btn btn-primary">' + (idx === qs.length - 1 ? 'Xem gợi ý' : 'Tiếp tục') + '</button>' +
        (idx === 0 ? '' : '<button type="button" class="btn btn-secondary" id="q-back">Quay lại</button>') + '</div></form>';
      var f = $('#wizform');
      var bar = $('.progress > span', f);
      if (!REDUCE) requestAnimationFrame(function () { requestAnimationFrame(function () { bar.style.transform = 'scaleX(' + ((idx + 1) / qs.length).toFixed(3) + ')'; }); });
      else bar.style.transform = 'scaleX(' + ((idx + 1) / qs.length).toFixed(3) + ')';
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var err = $('#q-err');
        var v;
        if (qq.loai === 'so-trieu-dong') {
          var raw = $('#q-in').value.replace(',', '.');
          v = parseFloat(raw);
          if (raw === '' || isNaN(v) || v < 0) { err.textContent = 'Vui lòng nhập một số không âm.'; err.hidden = false; $('#q-in').setAttribute('aria-invalid', 'true'); $('#q-in').focus(); return; }
        } else {
          var c = f.querySelector('input[name="v"]:checked');
          if (!c) { err.textContent = 'Vui lòng chọn một đáp án.'; err.hidden = false; f.querySelector('input[name="v"]').focus(); return; }
          v = c.value;
        }
        ans[qq.id] = v;
        if (idx < qs.length - 1) { idx += 1; showQ(); $('#q-lg').focus({ preventScroll: true }); } else { showResult(); }
      });
      var back = $('#q-back');
      if (back) back.addEventListener('click', function () { idx -= 1; showQ(); $('#q-lg').focus({ preventScroll: true }); });
    }
    function showResult() {
      var r = evaluate(ans, q);
      var title = { 'co-the-du': 'Có thể đủ điều kiện', 'can-xem-lai': 'Cần xem lại', 'co-the-chua-du': 'Có thể chưa đủ điều kiện' }[r.level];
      var summary = qs.map(function (qq) { return qq.id in ans ? [qq.hoi.split('?')[0].split('(')[0].trim(), labelOf(qq, ans[qq.id])] : null; }).filter(Boolean);
      var noteStr = 'Kiểm tra điều kiện: ' + title + '. ' + qs.map(function (qq) { return qq.id + '=' + ans[qq.id]; }).join('; ');
      wiz.innerHTML =
        '<div class="result" role="region" aria-labelledby="res-t">' + gaugeHTML(r.level) +
        '<h2 class="result-title" id="res-t" tabindex="-1">' + title + '</h2><p class="t-sub" style="margin:0 auto;font-size:1.3125rem;max-width:34ch">' + esc(q.nhan_xet[r.level]) + '</p></div>' +
        '<div class="result-body"><h3>Lý do</h3><ul>' + r.reasons.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
        (r.notes.length ? '<h3>Lưu ý thêm</h3><ul>' + r.notes.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
        '<details class="acc"><summary>Xem lại câu trả lời của bạn</summary><div class="acc-body"><dl class="answers">' +
        summary.map(function (s) { return '<div><dt>' + esc(s[0]) + '</dt><dd>' + esc(s[1]) + '</dd></div>'; }).join('') + '</dl></div></details>' +
        '<div class="lead-panel" style="max-width:none;margin-top:32px"><h3 style="margin:0 0 6px">Để lại số điện thoại để nhân viên xác nhận</h3><p class="muted">Kết quả trên chỉ là gợi ý. Nhân viên sẽ gọi để xác nhận và hướng dẫn hồ sơ, miễn phí.</p>' + leadForm({ cta: 'Nhờ nhân viên xác nhận', loai: 'kiem-tra-dieu-kien' }) + '</div>' +
        '<div class="notice" style="margin-top:20px"><strong>Điểm công cụ chưa chắc chắn</strong><ul>' + dk.can_xac_minh.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
        '<div class="notice" style="margin-top:12px"><strong>Lưu ý khi chuẩn bị hồ sơ</strong><ul>' + dk.luu_y.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
        '<div style="margin-top:12px">' + discl() + '</div>' +
        '<div class="actions"><a class="btn btn-primary" href="quy-trinh.html">Xem quy trình và hồ sơ</a><button type="button" class="btn btn-secondary" id="q-redo">Làm lại từ đầu</button></div></div>';
      var lf = $('form[data-lead]', wiz);
      if (lf) lf.setAttribute('data-note', noteStr);
      $('#res-t').focus({ preventScroll: true });
      wiz.scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth', block: 'start' });
      $('#q-redo').addEventListener('click', function () { ans = {}; idx = 0; showQ(); $('#q-lg').focus(); });
      initMotion(wiz);
    }
    showQ();
  }

  /* ---------- Trang: Quy trình & hồ sơ ---------- */
  function renderProcess() {
    var qt = D.quytrinh, dk = D.dieukien;
    var groups = dk.cau_hoi.filter(function (c) { return c.id === 'doi_tuong'; })[0].lua_chon;
    var ck = store.get('checklist', {});
    if (!ck || typeof ck !== 'object') ck = {};
    var grp = store.get('checklist_group', groups[0].gia_tri);
    if (!groups.some(function (g) { return g.gia_tri === grp; })) grp = groups[0].gia_tri;
    function needVerify(t) { return /cần xác minh/i.test(t || ''); }
    var steps = qt.cac_buoc.map(function (s) {
      var k = 'buoc-' + s.so;
      return { so: s.so, k: k, done: !!ck[k], title: s.tieu_de, desc: s.mo_ta,
        extra: '<label class="chk no-print"><input type="checkbox" data-ck="' + k + '"' + (ck[k] ? ' checked' : '') + '> Tôi đã xong bước này</label>' };
    });

    setMain(
      pageTile('Quy trình và hồ sơ', 'Sáu bước, từ thông báo dự án đến hợp đồng.', [[null, 'Quy trình']]) +
      '<section class="section" style="padding-top:12px"><div class="wrap narrow"><div class="notice"><strong>Bản nháp, cần đối chiếu văn bản gốc</strong>Nội dung tổng hợp từ Nghị định 100/2024/NĐ-CP (đã được sửa đổi) và Nghị định 54/2026/NĐ-CP qua nguồn công khai. Mục có nhãn &quot;Cần xác minh&quot; chưa được kiểm chứng đầy đủ. Cập nhật: ' + esc(fmtDate(qt.cap_nhat)) + '.</div></div></section>' +
      '<section class="tile short"><h2 class="t-title">' + qt.cac_buoc.length + ' bước</h2><p class="t-sub">Đánh dấu bước đã xong để theo dõi tiến độ.</p>' +
      '<div class="wrap narrow no-print" style="width:100%;margin-top:28px"><div class="progress-line"><span>Tiến độ của bạn</span><span id="prog-txt"></span></div><div class="progress" role="progressbar" aria-label="Tiến độ các bước" aria-valuemin="0" aria-valuemax="' + qt.cac_buoc.length + '" id="prog" style="margin-bottom:0"><span id="prog-bar"></span></div></div>' +
      '<div style="width:100%;margin-top:40px;padding-bottom:56px">' + routeHTML(steps) + '</div></section>' +

      '<section class="section" id="checklist"><div class="wrap narrow">' + secHead('Checklist hồ sơ', 'Giấy tờ cần chuẩn bị, tích khi đã xong.') +
      '<p class="print-only" id="print-meta"></p>' +
      '<div class="field no-print" style="max-width:420px;margin:0 auto 20px"><label for="grp">Nhóm đối tượng của bạn</label><select id="grp">' + groups.map(function (g) { return '<option value="' + esc(g.gia_tri) + '"' + (g.gia_tri === grp ? ' selected' : '') + '>' + esc(g.nhan) + '</option>'; }).join('') + '</select></div>' +
      '<div class="actions no-print" style="margin:0 0 32px"><button type="button" class="btn btn-primary" id="btn-print">' + icon('print') + 'In hoặc lưu PDF</button><button type="button" class="btn btn-secondary" id="btn-dl">' + icon('download') + 'Tải về (.txt)</button></div>' +
      '<h3 style="margin-bottom:12px">Hồ sơ chung</h3><ul class="checklist" id="cl-chung"></ul>' +
      '<h3 style="margin:32px 0 12px">Giấy tờ riêng theo nhóm đối tượng</h3><ul class="checklist" id="cl-nhom"></ul>' +
      '<p class="no-print" style="text-align:center;margin-top:16px"><button type="button" class="btn-link" id="btn-clr">Bỏ tích tất cả giấy tờ</button></p></div></section>' +

      '<section class="tile dark short"><h2 class="t-title">Lỗi thường gặp</h2><p class="t-sub">Những điều khiến hồ sơ bị trả lại.</p><div class="wrap narrow" style="width:100%;margin-top:32px"><ul class="warn-list">' + qt.loi_thuong_gap.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div></section>' +

      '<section class="section"><div class="wrap narrow stack-gap"><aside class="notice"><strong>Điểm cần xác minh</strong><ul>' + qt.can_xac_minh.map(function (x) {
        var m = /(https?:\/\/\S+)/.exec(x);
        return '<li>' + (m ? esc(x.replace(m[1], '')) + '<a href="' + esc(safeUrl(m[1])) + '" target="_blank" rel="noopener">văn bản gốc<span class="sr-only"> (mở tab mới)</span></a>' : esc(x)) + '</li>';
      }).join('') + '</ul></aside><div><h2 class="block-title">Nguồn tham khảo</h2>' + sourceLinks(qt.nguon) + '</div>' + discl() +
      '<div class="actions no-print"><a class="btn btn-primary" href="kiem-tra.html">Kiểm tra điều kiện của bạn</a><a class="btn btn-secondary" href="lien-he.html">Nhờ nhân viên rà soát hồ sơ</a></div></div></section>'
    );

    function progress() {
      var done = qt.cac_buoc.filter(function (s) { return ck['buoc-' + s.so]; }).length;
      $('#prog-txt').textContent = done + '/' + qt.cac_buoc.length + ' bước';
      $('#prog-bar').style.transform = 'scaleX(' + (done / qt.cac_buoc.length).toFixed(3) + ')';
      $('#prog').setAttribute('aria-valuenow', done);
    }
    function items() {
      var chung = qt.ho_so_chung.map(function (h, i) { return { k: 'chung-' + i, t: h.muc, n: h.ghi_chu }; });
      var nhom = [];
      var t = qt.ho_so_theo_doi_tuong[grp];
      if (t) nhom.push({ k: 'nhom-' + grp, t: t, n: '' });
      return { chung: chung, nhom: nhom };
    }
    function liHTML(it) {
      var id = nextId('ck');
      return '<li><label class="check-item" for="' + id + '"><input type="checkbox" id="' + id + '" data-ck="' + esc(it.k) + '"' + (ck[it.k] ? ' checked' : '') + '><span><span class="ci-title">' + esc(it.t) + '</span>' +
        (it.n ? '<span class="ci-note">' + esc(it.n) + '</span>' : '') + (needVerify(it.t + ' ' + it.n) ? '<span class="tag tag-verify" style="margin-top:6px">Cần xác minh</span>' : '') + '</span></label></li>';
    }
    function drawLists() {
      var it = items();
      $('#cl-chung').innerHTML = it.chung.map(liHTML).join('');
      $('#cl-nhom').innerHTML = it.nhom.length ? it.nhom.map(liHTML).join('') : '<li class="panel">Nhóm này chưa có hướng dẫn riêng trong dữ liệu. Hãy để lại số điện thoại để nhân viên hướng dẫn.</li>';
      var g = groups.filter(function (x) { return x.gia_tri === grp; })[0];
      $('#print-meta').textContent = 'Checklist hồ sơ cho nhóm: ' + g.nhan + ' (in ngày ' + new Date().toLocaleDateString('vi-VN') + '). ' + D.cong.mien_tru;
    }
    function textOut() {
      var it = items();
      var g = groups.filter(function (x) { return x.gia_tri === grp; })[0];
      var L = [];
      L.push(D.cong.ten.toUpperCase() + ' - CHECKLIST HỒ SƠ NHÀ Ở XÃ HỘI');
      L.push('Nhóm đối tượng: ' + g.nhan);
      L.push('Ngày tạo: ' + new Date().toLocaleDateString('vi-VN'));
      L.push('');
      L.push('HỒ SƠ CHUNG');
      it.chung.forEach(function (x) { L.push((ck[x.k] ? '[x] ' : '[ ] ') + x.t + (x.n ? ' (' + x.n + ')' : '')); });
      L.push('');
      L.push('GIẤY TỜ THEO NHÓM ĐỐI TƯỢNG');
      if (it.nhom.length) it.nhom.forEach(function (x) { L.push((ck[x.k] ? '[x] ' : '[ ] ') + x.t); }); else L.push('(Chưa có hướng dẫn riêng, liên hệ nhân viên)');
      L.push('');
      L.push('Lưu ý: ' + D.cong.mien_tru);
      return L.join('\r\n');
    }
    document.addEventListener('change', function (e) {
      var t = e.target;
      if (!t || !t.matches || !t.matches('input[data-ck]')) return;
      var k = t.getAttribute('data-ck');
      if (t.checked) ck[k] = true; else delete ck[k];
      store.set('checklist', ck);
      var li = t.closest('.route-item');
      if (li) li.classList.toggle('done', t.checked);
      progress();
    });
    $('#grp').addEventListener('change', function (e) { grp = e.target.value; store.set('checklist_group', grp); drawLists(); });
    $('#btn-print').addEventListener('click', function () { window.print(); });
    $('#btn-clr').addEventListener('click', function () {
      Object.keys(ck).forEach(function (k) { if (k.indexOf('chung-') === 0 || k.indexOf('nhom-') === 0) delete ck[k]; });
      store.set('checklist', ck); drawLists();
    });
    $('#btn-dl').addEventListener('click', function () {
      var blob = new Blob(['﻿' + textOut()], { type: 'text/plain;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'checklist-ho-so-nha-o-xa-hoi.txt';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    });
    drawLists();
    progress();
  }

  /* ---------- Trang: Tin tức ---------- */
  function renderNews() {
    var list = D.tin.slice().sort(function (a, b) { return a.ngay < b.ngay ? 1 : -1; });
    var id = new URLSearchParams(location.search).get('id');
    var n = list.filter(function (x) { return x.id === id; })[0];
    if (id && n) {
      setMeta(n.tieu_de + ' - Nhà Ở Xã Hội Khánh Hòa', n.tom_tat);
      var src = safeUrl(n.nguon) ? '<a href="' + esc(n.nguon) + '" target="_blank" rel="noopener">' + esc(new URL(n.nguon).hostname) + '<span class="sr-only"> (mở tab mới)</span></a>' : esc(n.nguon || '');
      setMain(
        pageTile(n.tieu_de, n.tom_tat, [['tin-tuc.html', 'Tin tức'], [null, n.chuyen_muc]]) +
        '<section class="section"><div class="article"><div class="tags" style="justify-content:flex-start"><span class="badge b-info">' + esc(n.chuyen_muc) + '</span><time datetime="' + esc(n.ngay) + '">' + fmtDate(n.ngay) + '</time><span class="tag tag-sample">Bài mẫu, chờ biên tập</span></div>' +
        '<div class="body"><p>' + esc(n.noi_dung) + '</p></div><p class="small muted">Nguồn: ' + src + '</p><div style="margin-top:24px">' + discl() + '</div>' +
        '<div class="actions" style="justify-content:flex-start"><a class="btn btn-primary" href="kiem-tra.html">Kiểm tra điều kiện</a><a class="btn btn-secondary" href="tin-tuc.html">Tất cả tin tức</a></div></div></section>'
      );
      return;
    }
    var cats = list.map(function (x) { return x.chuyen_muc; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
    setMain(
      pageTile('Tin tức', 'Chính sách và thông báo mở bán. Bài đăng là bản mẫu, chờ biên tập.', [[null, 'Tin tức']]) +
      '<section class="section"><div class="wrap"><div class="chip-row" role="group" aria-label="Lọc theo chuyên mục"><button type="button" class="chip-btn" data-cat="" aria-pressed="true">Tất cả</button>' +
      cats.map(function (c) { return '<button type="button" class="chip-btn" data-cat="' + esc(c) + '" aria-pressed="false">' + esc(c) + '</button>'; }).join('') + '</div>' +
      '<p class="count-line" id="news-count" role="status" aria-live="polite" style="margin:0 0 16px"></p><div class="flat-grid c3" id="nlist"></div></div></section>'
    );
    function draw(cat) {
      var l = list.filter(function (x) { return !cat || x.chuyen_muc === cat; });
      var g = $('#nlist');
      g.innerHTML = l.map(function (x) { return newsCard(x); }).join('');
      $('#news-count').textContent = l.length + ' bài viết';
      initMotion(g);
    }
    $$('.chip-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('.chip-btn').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        draw(b.getAttribute('data-cat'));
      });
    });
    draw('');
  }

  /* ---------- Trang: FAQ ---------- */
  function renderFAQ() {
    setMain(
      pageTile('Hỏi đáp', 'Giải đáp nhanh về điều kiện, hồ sơ và dịch vụ.', [[null, 'Hỏi đáp']]) +
      '<section class="section"><div class="wrap narrow">' +
      '<div class="field"><label for="faq-q">Tìm trong câu hỏi</label><input id="faq-q" type="search" placeholder="Ví dụ: thu nhập, hồ sơ, phí" autocomplete="off"></div>' +
      '<p class="count-line" id="faq-count" role="status" aria-live="polite" style="text-align:left;margin:0 0 12px"></p><div id="faq-list"></div>' +
      '<p style="margin-top:28px">Chưa thấy câu trả lời? <a href="lien-he.html">Liên hệ nhân viên</a> hoặc thử <a href="kiem-tra.html">công cụ kiểm tra điều kiện</a>.</p>' +
      '<div style="margin-top:16px">' + discl() + '</div></div></section>'
    );
    function draw() {
      var q = $('#faq-q').value.trim().toLowerCase();
      var l = D.faq.filter(function (f) { return !q || (f.hoi + ' ' + f.dap).toLowerCase().indexOf(q) > -1; });
      $('#faq-list').innerHTML = l.length ? accordion(l) : '<p class="panel">Không tìm thấy câu hỏi phù hợp.</p>';
      $('#faq-count').textContent = l.length + ' / ' + D.faq.length + ' câu hỏi';
    }
    $('#faq-q').addEventListener('input', draw);
    draw();
  }

  /* ---------- Trang: Giới thiệu ---------- */
  function renderAbout() {
    var co = D.cong;
    var icons = ['shield', 'wallet', 'scale', 'lock'];
    setMain(
      pageTile('Giới thiệu', co.khau_hieu, [[null, 'Giới thiệu']]) +
      '<section class="section"><div class="wrap narrow"><h2 class="block-title">' + esc(co.ten) + '</h2><p style="font-size:1.1875rem">' + esc(co.gioi_thieu) + '</p>' +
      '<p><span class="tag tag-sample">Thông tin công ty đang là dữ liệu mẫu</span></p>' +
      '<h3 style="margin:32px 0 8px">Chúng tôi giúp bạn việc gì</h3><ul><li>Giới thiệu thông tin các dự án nhà ở xã hội tại Khánh Hòa.</li><li>Kiểm tra điều kiện mua sơ bộ.</li><li>Hướng dẫn và rà soát hồ sơ để bạn tự nộp đúng ngay lần đầu.</li></ul>' +
      '<p class="muted">Bạn là người trực tiếp nộp hồ sơ, chúng tôi không nộp thay.</p></div></section>' +
      '<div class="tile-grid">' + co.cam_ket.map(function (c, i) {
        return '<section class="tile mini' + ((i === 1 || i === 2) ? ' dark' : '') + '"><div class="wiz-ic">' + icon(icons[i % 4], '', 1.25) + '</div><h2 class="t-title">Cam kết ' + (i + 1) + '</h2><p class="t-sub">' + esc(c) + '</p></section>';
      }).join('') + '</div>' +
      '<section class="section"><div class="wrap"><div class="flat-grid c2"><div class="flat"><h3>Giấy phép và pháp lý</h3><p style="margin:0">' + esc(co.giay_phep) + '</p></div>' +
      '<div class="flat"><h3>Đội ngũ <span class="tag tag-sample">Mẫu</span></h3>' + co.doi_ngu.map(function (m) {
        var ini = m.ten.replace(/\(.*\)/, '').trim().split(/\s+/).pop().charAt(0);
        return '<div style="display:grid;grid-template-columns:64px 1fr;gap:14px;align-items:center;margin-top:8px"><div class="avatar" aria-hidden="true" style="margin:0">' + esc(ini) + '</div><div><strong>' + esc(m.ten) + '</strong><div class="muted small">' + esc(m.chuc_vu) + '</div><div class="small">' + esc(m.mo_ta) + '</div></div></div>';
      }).join('') + '</div></div>' +
      '<div class="actions"><a class="btn btn-primary" href="lien-he.html">Liên hệ chúng tôi</a><a class="btn btn-secondary" href="chinh-sach.html">Chính sách</a></div></div></section>'
    );
  }

  /* ---------- Trang: Liên hệ ---------- */
  function renderContact() {
    var co = D.cong;
    var q = new URLSearchParams(location.search).get('du_an');
    setMain(
      pageTile('Liên hệ', 'Gọi, nhắn Zalo hoặc để lại số điện thoại.', [[null, 'Liên hệ']]) +
      '<section class="section"><div class="wrap"><div class="detail-split">' +
      '<div><h2 class="block-title">Thông tin liên hệ <span class="tag tag-sample">Dữ liệu mẫu</span></h2><ul class="contact-list">' +
      '<li><span class="ci">' + icon('phone') + '</span><span><strong>Hotline</strong><a href="' + telHref(co.hotline) + '">' + esc(co.hotline) + '</a></span></li>' +
      '<li><span class="ci">' + icon('chat') + '</span><span><strong>Zalo</strong><a href="' + esc(safeUrl(co.zalo_link)) + '" target="_blank" rel="noopener">' + esc(co.zalo) + '<span class="sr-only"> (mở tab mới)</span></a></span></li>' +
      '<li><span class="ci">' + icon('mail') + '</span><span><strong>Email</strong><a href="mailto:' + esc(co.email) + '">' + esc(co.email) + '</a></span></li>' +
      '<li><span class="ci">' + icon('clock') + '</span><span><strong>Giờ làm việc</strong>' + esc(co.gio_lam_viec) + '</span></li>' +
      '<li><span class="ci">' + icon('pin') + '</span><span><strong>Văn phòng</strong>' + esc(co.dia_chi) + '</span></li></ul>' +
      '<div class="map-wrap" style="margin-top:28px;max-width:none"><svg class="map-svg" viewBox="0 0 360 200" role="img" aria-label="Sơ đồ minh họa vị trí văn phòng tại Nha Trang, Khánh Hòa"><rect class="m-sea" width="360" height="200"/><path class="m-land" d="M0 0H210C195 40 225 80 205 120C190 150 215 180 205 200H0Z"/><path class="m-line" d="M210 0C195 40 225 80 205 120C190 150 215 180 205 200"/><g transform="translate(120 100)"><circle class="m-pulse" r="20"/><circle r="14" fill="#0071e3"/><circle r="5" fill="#fff"/></g><text x="228" y="105" class="m-label">' + esc(co.ban_do) + '</text></svg>' +
      '<p class="caption" style="margin:8px 0 12px;text-align:center">Sơ đồ minh họa, không đúng tỷ lệ, không nhúng bản đồ bên ngoài.</p>' +
      '<div class="actions" style="margin-top:0"><button type="button" class="btn btn-secondary" id="copy-addr">Sao chép địa chỉ</button></div><p id="copy-msg" class="caption" role="status" aria-live="polite" style="text-align:center;margin:8px 0 0"></p></div></div>' +
      '<div class="panel"><h2 class="block-title" style="font-size:1.5rem">Gửi yêu cầu hỗ trợ</h2>' + leadForm({ message: true, projectId: q, cta: 'Gửi liên hệ', loai: 'lien-he' }) + '</div>' +
      '</div></div></section>'
    );
    $('#copy-addr').addEventListener('click', function () {
      var msg = $('#copy-msg');
      function ok() { msg.textContent = 'Đã sao chép địa chỉ.'; }
      function fail() { msg.textContent = 'Không sao chép được, bạn hãy chọn và sao chép thủ công.'; }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(co.dia_chi).then(ok, fail); else fail();
    });
  }

  /* ---------- Trang: Chính sách ---------- */
  function renderPolicy() {
    var co = D.cong;
    setMain(
      pageTile('Chính sách', 'Bảo mật thông tin và miễn trừ trách nhiệm.', [[null, 'Chính sách']]) +
      '<section class="section"><div class="prose">' +
      '<h2 id="bao-mat">Chính sách bảo mật</h2><p>' + esc(co.bao_mat) + '</p>' +
      '<ul><li>Thông tin thu thập: họ tên, số điện thoại, dự án quan tâm (và email nếu bạn đăng ký nhận tin).</li><li>Mục đích: liên hệ tư vấn, báo tin dự án mới.</li><li>Quyền của bạn: yêu cầu xem, sửa, xóa thông tin qua email <a href="mailto:' + esc(co.email) + '">' + esc(co.email) + '</a> hoặc Zalo ' + esc(co.zalo) + '.</li></ul>' +
      '<div class="notice"><strong>Lưu ý về bản xem thử</strong>Trong bản xem thử này, thông tin biểu mẫu được lưu ngay trong trình duyệt của bạn (localStorage), chưa được gửi về máy chủ. Khi website chính thức hoạt động, quy trình gửi và lưu trữ sẽ được cập nhật tại trang này.</div>' +
      '<p style="margin-top:12px"><button type="button" class="btn btn-secondary" id="clear-data">Xóa thông tin đã lưu trên thiết bị này</button></p><p id="clear-msg" class="caption" role="status" aria-live="polite"></p>' +
      '<h2 id="mien-tru">Miễn trừ trách nhiệm</h2><p>' + esc(co.mien_tru) + '</p>' +
      '<ul><li>Giá, hạn nhận hồ sơ và điều kiện cuối cùng theo thông báo của chủ đầu tư và cơ quan có thẩm quyền.</li><li>Thông tin có nhãn &quot;Cần xác minh&quot; chưa được đối chiếu đầy đủ.</li><li>Chúng tôi không phải cơ quan nhà nước và không nộp hồ sơ thay bạn.</li></ul>' +
      '<p><span class="tag tag-sample">Thông tin công ty đang là dữ liệu mẫu</span></p></div></section>'
    );
    $('#clear-data').addEventListener('click', function () {
      if (window.confirm('Xóa các thông tin bạn đã để lại, danh sách so sánh và checklist đã lưu trên thiết bị này?')) {
        ['leads', 'so-sanh', 'checklist', 'checklist_group'].forEach(function (k) { try { localStorage.removeItem(k); } catch (e) { /* bỏ qua */ } });
        $('#clear-msg').textContent = 'Đã xóa.';
      }
    });
  }

  /* ---------- Khởi động ---------- */
  var NEED = {
    home: ['dieukien', 'quytrinh', 'tin', 'faq'],
    projects: [], detail: [], compare: [], check: ['dieukien'], process: ['quytrinh', 'dieukien'],
    news: ['tin'], faq: ['faq'], about: [], contact: [], policy: []
  };
  var RENDER = {
    home: renderHome, projects: renderProjects, detail: renderDetail, compare: renderCompare, check: renderCheck,
    process: renderProcess, news: renderNews, faq: renderFAQ, about: renderAbout, contact: renderContact, policy: renderPolicy
  };
  var FILES = { dieukien: 'dieu-kien', quytrinh: 'quy-trinh', tin: 'tin-tuc', faq: 'faq' };

  function showLoadError(err) {
    var m = $('#main');
    if (!m) return;
    var local = location.protocol === 'file:';
    m.innerHTML = '<section class="section"><div class="wrap narrow"><div class="notice" role="alert"><strong>Chưa tải được dữ liệu.</strong> ' +
      (local ? 'Bạn đang mở trực tiếp từ tệp. Hãy chạy một máy chủ tĩnh (ví dụ <code>python3 -m http.server</code> trong thư mục <code>nhaoxahoi</code>) rồi mở lại trang. ' : 'Vui lòng tải lại trang sau ít phút. ') +
      '<br><span class="small">Chi tiết: ' + esc(err && err.message) + '</span></div></div></section>';
  }

  function init() {
    var m = $('#main');
    var names = (NEED[page] || []);
    Promise.all([loadJSON('cong-ty'), loadJSON('du-an')].concat(names.map(function (n) { return loadJSON(FILES[n]); })))
      .then(function (res) {
        D.cong = res[0];
        D.projects = res[1].du_an;
        D.dataDate = res[1].cap_nhat;
        names.forEach(function (n, i) {
          var r = res[i + 2];
          if (n === 'dieukien') D.dieukien = r;
          if (n === 'quytrinh') D.quytrinh = r;
          if (n === 'tin') D.tin = r.tin_tuc;
          if (n === 'faq') D.faq = r.faq;
        });
        buildHeader();
        buildFooter();
        buildFloating();
        buildChat();
        if (RENDER[page]) RENDER[page]();
      }, function (err) {
        buildHeader();
        showLoadError(err);
        if (window.console) console.warn('Lỗi tải dữ liệu:', err && err.message);
      });
    if (m) m.setAttribute('tabindex', '-1');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
