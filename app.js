/* Nhà Ở Xã Hội Khánh Hòa - bản 3 (bố cục kiểu cổng thông tin hành chính; website của công ty tư nhân).
   HTML/CSS/JS thuần, không thư viện. Dữ liệu đọc từ content/*.json. */
(function () {
  'use strict';

  /* ===== Tiện ích ===== */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var reduceMotion = function () { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; };
  var cache = {};
  function load(name) {
    if (!cache[name]) {
      cache[name] = fetch('content/' + name + '.json').then(function (r) {
        if (!r.ok) throw new Error(name + ' ' + r.status);
        return r.json();
      });
    }
    return cache[name];
  }
  function readJSON(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function writeJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* bộ nhớ đầy hoặc bị chặn */ } }
  function fmtDate(iso) { if (!iso) return ''; var p = iso.split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }
  function daysLeft(iso) { return Math.ceil((new Date(iso + 'T23:59:59') - new Date()) / 864e5); }
  function isMissing(v) { return v == null || v === '' || /^(chưa có thông tin|không có thông tin|chưa rõ)/i.test(String(v).trim()); }
  function val(v) {
    if (v == null || v === '') return '<span class="missing">Chưa có thông tin</span> <span class="tag tag-verify">Cần xác minh</span>';
    if (typeof v === 'number') return v.toLocaleString('vi-VN');
    if (isMissing(v)) return '<span class="missing">' + esc(v) + '</span> <span class="tag tag-verify">Cần xác minh</span>';
    return esc(v);
  }
  var STATUS = {
    'dang-nhan-ho-so': { cls: 'tag-ok', label: 'Đang/sắp nhận hồ sơ' },
    'sap-mo-ban': { cls: 'tag-info', label: 'Sắp nhận hồ sơ' },
    'da-dong-ho-so': { cls: '', label: 'Đã/dự kiến qua thời gian nhận hồ sơ' },
    'cong-bo-thong-tin': { cls: 'tag-warn', label: 'Mới công bố thông tin' }
  };
  var FIELDS = [
    ['tinh_trang_text', 'Tình trạng'], ['khu_vuc', 'Khu vực'], ['dia_diem', 'Địa điểm'], ['chu_dau_tu', 'Chủ đầu tư'],
    ['tong_so_can', 'Tổng số căn'], ['so_can_dot_hien_tai', 'Số căn đợt hiện tại'], ['dien_tich', 'Diện tích'],
    ['gia_ban_m2', 'Giá bán'], ['gia_uoc_tinh', 'Giá ước tính'], ['gia_thue_mua', 'Giá thuê mua'], ['he_so_ki', 'Hệ số vị trí (Ki)'],
    ['thoi_gian_nhan_ho_so', 'Thời gian nhận hồ sơ'], ['noi_nhan_ho_so', 'Nơi nhận hồ sơ'], ['doi_tuong', 'Đối tượng'],
    ['tien_do', 'Tiến độ'], ['phap_ly', 'Pháp lý'], ['tien_ich', 'Tiện ích']
  ];
  var CO = null;
  var page = document.body.getAttribute('data-page') || 'home';
  document.body.classList.add('page-' + page);

  /* cỡ chữ A-/A+ */
  var FS = [100, 112, 125], fsIdx = +readJSON('fs', 0) || 0;
  function applyFS() { document.documentElement.style.fontSize = FS[fsIdx] + '%'; }
  applyFS();

  /* ===== Biểu tượng nét mảnh ===== */
  var ICO = {
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14.5c3 .2 5 1.8 5 4.5"/>',
    wallet: '<path d="M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 7l12-4v4"/><circle cx="16.5" cy="13.5" r="1.2"/>',
    home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    pin: '<path d="M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
    alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/>',
    cross: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>'
  };
  function ico(n) { return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + ICO[n] + '</svg>'; }
  var QICON = { doi_tuong: 'user', hon_nhan: 'users', thu_nhap: 'wallet', nha_o: 'home', cu_tru: 'pin' };

  /* ===== Hình minh họa tự vẽ bằng SVG ===== */
  function rays(cx, cy, r1, r2, n, a0, a1, col, w) {
    var s = '';
    for (var i = 0; i < n; i++) {
      var a = (a0 + (a1 - a0) * i / (n - 1)) * Math.PI / 180;
      s += '<line x1="' + (cx + r1 * Math.cos(a)).toFixed(1) + '" y1="' + (cy + r1 * Math.sin(a)).toFixed(1) + '" x2="' + (cx + r2 * Math.cos(a)).toFixed(1) + '" y2="' + (cy + r2 * Math.sin(a)).toFixed(1) + '" style="stroke:' + col + '" stroke-width="' + w + '" stroke-linecap="round"/>';
    }
    return s;
  }
  var uid = 0;
  /* banner nhiều lớp: khu nhà ở bên vịnh (hình minh họa, không phải ảnh thật) */
  function heroArt() {
    var vb = 'viewBox="0 0 1200 440" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" focusable="false"';
    var pat = function (id) { return '<defs><pattern id="' + id + '" width="12" height="14" patternUnits="userSpaceOnUse"><rect x="3" y="3" width="6" height="7" style="fill:var(--win)"/></pattern></defs>'; };
    var i, s;
    var sky = '<svg ' + vb + '><defs><linearGradient id="hsk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--sky-a)"/><stop offset="1" style="stop-color:var(--sky-b)"/></linearGradient></defs><rect width="1200" height="440" fill="url(#hsk)"/>' +
      '<circle cx="930" cy="150" r="96" style="fill:var(--sun)" opacity=".25"/><circle cx="930" cy="150" r="46" style="fill:var(--sun)"/>' +
      '<g class="cloud c1" style="fill:#fff" opacity=".8"><ellipse cx="300" cy="90" rx="70" ry="16"/><ellipse cx="340" cy="76" rx="40" ry="16"/></g>' +
      '<g class="cloud c2" style="fill:#fff" opacity=".65"><ellipse cx="640" cy="60" rx="60" ry="12"/><ellipse cx="670" cy="50" rx="34" ry="12"/></g>' +
      '<g class="cloud c3" style="fill:#fff" opacity=".7"><ellipse cx="1080" cy="100" rx="64" ry="14"/><ellipse cx="1110" cy="88" rx="36" ry="14"/></g></svg>';
    var mtn = '<svg ' + vb + '><path d="M0 300 L90 236 L170 274 L260 206 L360 266 L470 220 L560 272 L660 238 L760 282 L880 228 L1000 272 L1100 238 L1200 272 V440 H0Z" style="fill:var(--mtn1)"/>' +
      '<path d="M120 330 Q190 272 270 330Z M520 330 Q600 286 690 330Z" style="fill:var(--mtn2)"/><path d="M0 310 L120 270 L220 300 L330 262 L430 304 V440 H0Z" style="fill:var(--mtn2)" opacity=".8"/></svg>';
    var waves = '';
    for (i = 0; i < 9; i++) waves += '<path d="M' + (40 + (i * 137) % 1100) + ' ' + (340 + (i * 23) % 70) + ' q14 -6 28 0 t28 0 t28 0" fill="none" stroke="#fff" stroke-width="2" opacity=".35"/>';
    var sea = '<svg ' + vb + '><defs><linearGradient id="hse" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--sea1)"/><stop offset="1" style="stop-color:var(--sea2)"/></linearGradient></defs><rect y="322" width="1200" height="140" fill="url(#hse)"/>' + waves + '</svg>';
    var hs = [60, 90, 70, 110, 80, 100, 66, 120, 84, 98, 72, 108, 90, 76, 114, 86, 96, 70, 104], mid = '';
    for (i = 0; i < hs.length; i++) mid += '<rect x="' + (560 + i * 34) + '" y="' + (392 - hs[i]) + '" width="28" height="' + hs[i] + '" style="fill:var(--b2)"/>';
    var midS = '<svg ' + vb + '>' + pat('hw1') + mid + '<rect x="560" y="300" width="660" height="92" fill="url(#hw1)" opacity=".5"/></svg>';
    var towers = [[700, 66, 212], [786, 60, 276], [866, 76, 190], [962, 58, 244], [1034, 70, 160], [1112, 80, 120], [40, 70, 130], [120, 56, 176], [196, 62, 108]], tw = '';
    towers.forEach(function (t) {
      tw += '<rect x="' + t[0] + '" y="' + (398 - t[2]) + '" width="' + t[1] + '" height="' + t[2] + '" style="fill:var(--b1)"/><rect x="' + (t[0] + 4) + '" y="' + (404 - t[2]) + '" width="' + (t[1] - 8) + '" height="' + (t[2] - 14) + '" fill="url(#hw2)"/>' +
        '<rect x="' + (t[0] + t[1] / 2 - 12) + '" y="' + (392 - t[2]) + '" width="24" height="6" style="fill:#f28c1a"/>';
    });
    var trees = '';
    for (i = 0; i < 12; i++) trees += '<circle cx="' + (30 + i * 104) + '" cy="396" r="' + (11 + (i % 3) * 3) + '" style="fill:var(--grass)"/>';
    var front = '<svg ' + vb + '>' + pat('hw2') + tw + '<rect y="398" width="1200" height="42" style="fill:var(--grass)"/>' + trees + '<rect y="414" width="1200" height="26" style="fill:var(--road)"/><path d="M0 427 H1200" stroke="#fff" stroke-width="2" stroke-dasharray="18 14" opacity=".7"/></svg>';
    s = [[sky, .04], [mtn, .08], [sea, .12], [midS, .18], [front, .26]].map(function (l) { return '<div class="hl" data-speed="' + l[1] + '">' + l[0] + '</div>'; }).join('');
    return s;
  }
  /* tòa nhà theo số tầng trong 'tien_do' (nếu có) */
  function buildingSVG(p) {
    var t = p.tien_do || '', fm = /(\d+)\s*tầng/.exec(t), nf = fm ? +fm[1] : 0, tm = /(\d+)\s*(khối|tháp|tòa)/.exec(t), nt = tm ? Math.max(1, Math.min(3, +tm[1])) : 1;
    var known = nf > 0, floors = known ? nf : 10, fh = Math.max(3.2, Math.min(9, 112 / floors)), th = floors * fh;
    var w = nt === 1 ? 74 : nt === 2 ? 64 : 48, gap = 14, total = nt * w + (nt - 1) * gap, x0 = (220 - total) / 2, base = 132, id = 'bw' + (++uid), s = '';
    s += '<svg viewBox="0 0 220 150" role="img" aria-label="Hình minh họa tòa nhà' + (known ? ' ' + nf + ' tầng' : ', chưa rõ số tầng') + '"><defs><pattern id="' + id + '" width="10" height="' + fh.toFixed(2) + '" patternUnits="userSpaceOnUse"><rect x="2" y="' + (fh * .25).toFixed(2) + '" width="5" height="' + (fh * .5).toFixed(2) + '" style="fill:var(--win)"/></pattern></defs>';
    s += '<circle cx="186" cy="26" r="12" style="fill:var(--orange)" opacity=".85"/>';
    for (var i = 0; i < nt; i++) {
      var x = x0 + i * (w + gap), y = base - th;
      s += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w + '" height="' + th.toFixed(1) + '" style="fill:var(--ill-t)"' + (known ? '' : ' opacity=".35"') + '/>';
      s += '<rect x="' + (x + 3).toFixed(1) + '" y="' + (y + 4).toFixed(1) + '" width="' + (w - 6) + '" height="' + (th - 6).toFixed(1) + '" fill="url(#' + id + ')"' + (known ? '' : ' opacity=".5"') + '/>';
      s += '<path ' + (known ? 'class="draw" pathLength="1"' : 'stroke-dasharray="5 4"') + ' d="M' + x.toFixed(1) + ' ' + base + ' V' + y.toFixed(1) + ' H' + (x + w).toFixed(1) + ' V' + base + '" fill="none" style="stroke:var(--ill-line)" stroke-width="2"/>';
      s += '<rect x="' + (x + w / 2 - 10).toFixed(1) + '" y="' + (y - 5).toFixed(1) + '" width="20" height="5" style="fill:var(--orange)"/>';
    }
    s += '<rect x="0" y="' + base + '" width="220" height="18" style="fill:var(--ill-ground)"/></svg>';
    var cap = known ? nf + ' tầng' + (nt > 1 ? ' x ' + nt + ' khối/tháp' : '') : 'chưa rõ số tầng';
    return '<figure class="ill">' + s + '<figcaption>Hình minh họa: ' + cap + '</figcaption></figure>';
  }
  /* sơ đồ minh họa Khánh Hòa */
  function mapSVG(list, hi) {
    var pos = { 'Bắc Nha Trang': [272, 150], 'Nha Trang': [292, 232], 'Nam Nha Trang': [278, 318] }, used = {}, pins = '', legend = '';
    list.forEach(function (p, i) {
      var b = pos[p.khu_vuc] || [250, 232], n = used[p.khu_vuc] = (used[p.khu_vuc] || 0) + 1, x = b[0] - (n - 1) * 36, y = b[1] + (n - 1) * 6;
      pins += '<a href="chi-tiet.html?id=' + encodeURIComponent(p.id) + '" class="map-pin' + (hi === p.id ? ' hi' : '') + '"><title>' + esc(p.ky_hieu + ' - ' + p.khu_vuc) + '</title><circle cx="' + x + '" cy="' + y + '" r="15"/><text x="' + x + '" y="' + (y + 5) + '" text-anchor="middle">' + (i + 1) + '</text></a>';
      legend += '<li><b aria-hidden="true">' + (i + 1) + '</b><a href="chi-tiet.html?id=' + encodeURIComponent(p.id) + '">' + esc(p.ky_hieu) + '</a> - ' + esc(p.khu_vuc) + (hi === p.id ? ' <span class="tag tag-warn">đang xem</span>' : '') + '</li>';
    });
    var waves = '';
    for (var i = 0; i < 7; i++) waves += '<path class="map-wave" d="M' + (338 + (i % 3) * 22) + ' ' + (50 + i * 55) + ' q8 -5 16 0 t16 0"/>';
    var svg = '<svg viewBox="0 0 400 440" role="img" aria-label="Sơ đồ minh họa tỉnh Khánh Hòa có điểm đánh dấu các dự án theo khu vực"><rect class="map-sea" width="400" height="440"/>' +
      '<path class="map-land draw" pathLength="1" d="M0 0 H345 C358 80 306 120 326 190 C346 250 292 296 304 360 C310 400 292 424 282 440 H0Z"/>' + waves +
      '<text class="map-txt" x="14" y="30" style="font-weight:700">Khánh Hòa</text><text class="map-txt" x="352" y="410" text-anchor="middle" style="opacity:.7">Biển</text>' +
      '<text class="map-txt" x="30" y="156">Bắc Nha Trang</text><text class="map-txt" x="30" y="238">Nha Trang</text><text class="map-txt" x="30" y="324">Nam Nha Trang</text>' +
      '<path d="M150 150 H196 M110 232 H196 M150 318 H196" stroke="currentColor" style="stroke:var(--muted)" stroke-dasharray="3 4"/>' + pins + '</svg>';
    return '<div class="map-box"><figure class="ill">' + svg + '<figcaption>Hình minh họa: sơ đồ minh họa, không đúng tỷ lệ. Điểm đánh dấu chỉ biểu thị khu vực, không phải vị trí thực.</figcaption></figure><ol class="legend">' + legend + '</ol></div>';
  }
  /* dòng thời gian hạn nhận hồ sơ */
  function timelineHTML(list) {
    var items = list.filter(function (p) { return p.han_ho_so_iso; }).map(function (p) { return { p: p, t: +new Date(p.han_ho_so_iso + 'T00:00:00') }; }).sort(function (a, b) { return a.t - b.t; });
    if (!items.length) return '<p class="muted">Chưa có mốc hạn nhận hồ sơ nào.</p>';
    var now = new Date(); now.setHours(0, 0, 0, 0);
    var ts = items.map(function (i) { return i.t; }).concat(now.getTime()), mn = new Date(Math.min.apply(null, ts)), mx = new Date(Math.max.apply(null, ts));
    var a = new Date(mn.getFullYear(), mn.getMonth(), 1), b = new Date(mx.getFullYear(), mx.getMonth() + 2, 1), span = b - a;
    var pct = function (t) { return Math.max(0, Math.min(100, (t - a) / span * 100)); };
    var h = '<div class="tl" role="img" aria-label="Dòng thời gian hạn nhận hồ sơ các dự án, có vạch hôm nay"><div class="tl-line"></div><div class="tl-done" style="width:' + pct(now.getTime()).toFixed(2) + '%"></div>';
    for (var d = new Date(a); d < b; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
      var q = d.getMonth() % 3 === 0;
      h += '<div class="tl-tick' + (q ? '' : ' m') + '" style="left:' + pct(+d).toFixed(2) + '%"><span>T' + (d.getMonth() + 1) + '/' + String(d.getFullYear()).slice(2) + '</span></div>';
    }
    h += '<div class="tl-now" style="left:' + pct(now.getTime()).toFixed(2) + '%"><span>Hôm nay ' + String(now.getDate()).padStart(2, '0') + '/' + String(now.getMonth() + 1).padStart(2, '0') + '</span></div>';
    items.forEach(function (it, i) {
      var x = pct(it.t), dl = daysLeft(it.p.han_ho_so_iso);
      h += '<div class="tl-item ' + (i % 2 ? 'dn' : 'up') + (dl < 0 ? ' past' : '') + (x > 78 ? ' er' : x < 22 ? ' el' : '') + '" style="left:' + x.toFixed(2) + '%"><i></i><div><strong>' + esc(it.p.ky_hieu) + '</strong> ' + fmtDate(it.p.han_ho_so_iso) + '<small>' + (dl >= 0 ? 'còn ' + dl + ' ngày' : 'đã qua mốc') + '</small></div></div>';
    });
    h += '</div>';
    h += '<div class="tbl-wrap" tabindex="0" role="region" aria-label="Bảng hạn nhận hồ sơ"><table class="tbl-min"><caption>Hạn nhận hồ sơ theo thông tin hiện có (cần xác minh với chủ đầu tư)</caption><thead><tr><th scope="col">Dự án</th><th scope="col">Thời gian nhận hồ sơ</th><th scope="col">Mốc kết thúc</th></tr></thead><tbody>' +
      items.map(function (it) { return '<tr><th scope="row"><a href="chi-tiet.html?id=' + encodeURIComponent(it.p.id) + '">' + esc(it.p.ky_hieu) + '</a></th><td>' + val(it.p.thoi_gian_nhan_ho_so) + '</td><td>' + fmtDate(it.p.han_ho_so_iso) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<p class="tl-note">Chỉ hiển thị dự án có ngày kết thúc cụ thể. Dự án chưa có mốc (' + list.filter(function (p) { return !p.han_ho_so_iso; }).map(function (p) { return esc(p.ky_hieu); }).join(', ') + ') được ghi "Cần xác minh" ở trang chi tiết.</p>';
    return h;
  }
  /* lưu đồ quy trình, chủ thể thực hiện tóm tắt từ mô tả từng bước trong quy-trinh.json */
  var ACTORS = {
    1: 'Chủ đầu tư công khai thông tin; Sở Xây dựng, UBND cấp xã đăng tải',
    2: 'Người mua nhà chuẩn bị; cơ quan có thẩm quyền xác nhận từng loại giấy tờ',
    3: 'Người mua nhà nộp cho chủ đầu tư (trực tiếp, trực tuyến, bưu chính hoặc qua nơi làm việc)',
    4: 'Chủ đầu tư lập danh sách; Sở Xây dựng kiểm tra việc đã hưởng chính sách',
    5: 'Chủ đầu tư tổ chức; đại diện Sở Xây dựng, UBND và Công an cấp xã giám sát',
    6: 'Chủ đầu tư và khách hàng'
  };
  function flowHTML(steps, compact) {
    return '<ol class="flow' + (compact ? ' compact' : '') + '">' + steps.map(function (s) {
      return '<li class="fl-step"><div class="fl-no">Bước ' + s.so + '</div><div class="fl-main"><h3>' + esc(s.tieu_de) + '</h3><p>' + esc(s.mo_ta) + '</p></div><div class="fl-actor"><b>Chủ thể thực hiện</b>' + esc(ACTORS[s.so] || '') + '</div></li>';
    }).join('') + '</ol>';
  }
  /* biểu đồ cột giá/m2: chỉ dự án có con số rõ ràng */
  function priceNum(p) { var m = /(\d{1,3}(?:\.\d{3}){2,})\s*đ\/m²/.exec(p.gia_ban_m2 || ''); return m ? parseInt(m[1].replace(/\./g, ''), 10) : null; }
  function barsHTML(ps) {
    var ok = ps.filter(function (p) { return priceNum(p); }), no = ps.filter(function (p) { return !priceNum(p); });
    var h = '';
    if (ok.length) {
      var max = Math.max.apply(null, ok.map(priceNum)) * 1.05;
      h += '<div class="bars" role="list">' + ok.map(function (p) {
        var v = priceNum(p);
        return '<div class="bar-row" role="listitem"><b>' + esc(p.ky_hieu) + '</b><div class="bar-track"><div class="bar-fill" style="width:' + (v / max * 100).toFixed(1) + '%">' + v.toLocaleString('vi-VN') + '</div></div><span class="small muted">Nguyên văn: ' + esc(p.gia_ban_m2) + '</span></div>';
      }).join('') + '</div><div class="axis" aria-hidden="true"><span>0</span><span>' + Math.round(max).toLocaleString('vi-VN') + ' đ/m²</span></div>';
    } else h += '<p>Chưa có dự án nào trong lựa chọn có con số giá/m² rõ ràng để vẽ biểu đồ.</p>';
    if (no.length) h += '<p class="small" style="margin-top:.8rem"><strong>Không vẽ</strong> (chưa có một con số rõ ràng): ' + no.map(function (p) { return esc(p.ky_hieu); }).join(', ') + '. <span class="tag tag-verify">Cần xác minh</span></p>';
    h += '<div class="verify-box" style="margin-top:.6rem"><strong>Cần xác minh:</strong> số liệu lấy từ báo chí và có thể tính theo cơ sở khác nhau (trước hoặc sau hệ số Ki, đã gồm VAT 5%, chưa gồm kinh phí bảo trì, giá bình quân). Không nên so sánh trực tiếp khi chưa đối chiếu thông báo của chủ đầu tư.</div>';
    return h;
  }

  /* ===== Gửi biểu mẫu (lead). MỘT hàm duy nhất ===== */
  var LEAD_ENDPOINT = ''; // điền địa chỉ dịch vụ nhận tin khi có (xem chú thích trong submitLead)
  function submitLead(data) {
    var rec = Object.assign({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      thoi_gian: new Date().toISOString(),
      trang: location.pathname.split('/').pop() || 'index.html'
    }, data);
    var list = readJSON('leads', []);
    list.push(rec);
    writeJSON('leads', list); // hiện chỉ lưu trên trình duyệt này (chưa có backend)
    /* >>> CHỖ GẮN DỊCH VỤ GỬI THẬT VỀ EMAIL + ZALO <<<
       Khi có backend/dịch vụ, đặt URL vào LEAD_ENDPOINT. Ví dụ: Google Apps Script, Formspree, Make/Zapier webhook,
       hoặc API riêng. Phía máy chủ chịu trách nhiệm: (1) gửi email cho công ty, (2) gọi Zalo OA/ZNS hoặc webhook
       Zalo để báo nhân viên. Không đặt khóa bí mật (token Zalo, mật khẩu email) vào file JS này. */
    if (LEAD_ENDPOINT) {
      return fetch(LEAD_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(rec) })
        .then(function (r) { return { ok: r.ok, sent: r.ok }; })
        .catch(function () { return { ok: true, sent: false }; });
    }
    return Promise.resolve({ ok: true, sent: false });
  }
  function normPhone(s) {
    var d = String(s || '').replace(/[\s.\-()]/g, '');
    if (/^\+84/.test(d)) d = '0' + d.slice(3); else if (/^84\d{9}$/.test(d)) d = '0' + d.slice(2);
    return d;
  }
  function validPhone(s) { return /^0(3[2-9]|5[25689]|7[06-9]|8[1-9]|9\d)\d{7}$/.test(normPhone(s)); }
  function validEmail(s) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s); }

  var fid = 0;
  function setErr(input, msg) {
    var e = $('#' + input.getAttribute('aria-describedby'));
    if (msg) { input.setAttribute('aria-invalid', 'true'); if (e) { e.textContent = msg; e.hidden = false; } }
    else { input.removeAttribute('aria-invalid'); if (e) { e.textContent = ''; e.hidden = true; } }
  }
  function leadForm(host, o) {
    o = o || {};
    var n = ++fid, projects = o.projects || [];
    var opt = '<option value="">Chưa chọn / cần tư vấn chung</option>' + projects.map(function (p) {
      return '<option value="' + esc(p.id) + '"' + (o.preselect === p.id ? ' selected' : '') + '>' + esc(p.ten) + '</option>';
    }).join('');
    host.innerHTML = '<form class="form" novalidate>' +
      '<div class="field"><label for="lf' + n + 'a">Họ và tên</label><input id="lf' + n + 'a" name="ten" type="text" autocomplete="name" required aria-describedby="lf' + n + 'ae"><p class="error" id="lf' + n + 'ae" role="alert" hidden></p></div>' +
      '<div class="field"><label for="lf' + n + 'b">Số điện thoại (Zalo)</label><input id="lf' + n + 'b" name="sdt" type="tel" inputmode="tel" autocomplete="tel" required aria-describedby="lf' + n + 'be" placeholder="Ví dụ 09xx xxx xxx"><p class="error" id="lf' + n + 'be" role="alert" hidden></p></div>' +
      '<div class="field"><label for="lf' + n + 'c">Dự án quan tâm (không bắt buộc)</label><select id="lf' + n + 'c" name="du_an">' + opt + '</select></div>' +
      (o.note ? '<div class="field"><label for="lf' + n + 'n">Nội dung cần hỗ trợ (không bắt buộc)</label><textarea id="lf' + n + 'n" name="ghi_chu" maxlength="500"></textarea></div>' : '') +
      '<div class="field"><label class="consent"><input type="checkbox" name="dong_y" aria-describedby="lf' + n + 'de"><span>Tôi đồng ý để ' + esc(CO.ten) + ' xử lý họ tên và số điện thoại của tôi nhằm liên hệ tư vấn (xem <a href="chinh-sach.html#bao-mat">chính sách bảo mật</a>).</span></label><p class="error" id="lf' + n + 'de" role="alert" hidden></p></div>' +
      '<div><button class="btn btn-primary" type="submit">' + esc(o.label || 'Gửi, nhờ nhân viên liên hệ') + '</button></div></form>';
    var f = $('form', host);
    $$('input[type=text],input[type=tel]', f).forEach(function (i) { i.addEventListener('input', function () { setErr(i, ''); }); });
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var ten = f.ten.value.trim(), sdt = f.sdt.value, bad = null;
      if (ten.length < 2) { setErr(f.ten, 'Vui lòng nhập họ và tên.'); bad = bad || f.ten; } else setErr(f.ten, '');
      if (!validPhone(sdt)) { setErr(f.sdt, 'Số điện thoại chưa hợp lệ. Nhập 10 số, ví dụ 0912345678 (hoặc +84912345678).'); bad = bad || f.sdt; } else setErr(f.sdt, '');
      var dy = f.dong_y, de = $('#lf' + n + 'de');
      if (!dy.checked) { de.textContent = 'Vui lòng đồng ý xử lý dữ liệu để chúng tôi liên hệ bạn.'; de.hidden = false; dy.setAttribute('aria-invalid', 'true'); bad = bad || dy; } else { de.hidden = true; dy.removeAttribute('aria-invalid'); }
      if (bad) { bad.focus(); return; }
      var pid = f.du_an.value, pr = projects.filter(function (p) { return p.id === pid; })[0];
      var data = { loai: o.source || 'lien-he', ten: ten, sdt: normPhone(sdt), du_an: pid || null, du_an_ten: pr ? pr.ten : null, dong_y_xu_ly_du_lieu: true };
      if (f.ghi_chu && f.ghi_chu.value.trim()) data.ghi_chu = f.ghi_chu.value.trim();
      if (o.extra) Object.assign(data, o.extra());
      $('button[type=submit]', f).disabled = true;
      submitLead(data).then(function (r) {
        host.innerHTML = '<div class="success" role="status" tabindex="-1">Cảm ơn ' + esc(ten) + '. Chúng tôi đã ghi nhận số ' + esc(data.sdt) + ' và sẽ liên hệ trong giờ làm việc (' + esc(CO.gio_lam_viec) + ').' +
          (r.sent ? '' : '<small>Chế độ thử nghiệm: thông tin mới được lưu trên trình duyệt này, chưa gửi tới nhân viên.</small>') + '</div>';
        $('.success', host).focus();
      });
    });
  }
  function newsletterForm(host) {
    host.innerHTML = '<form class="form" novalidate><div class="field"><label for="nl-c">Email hoặc số điện thoại</label><input id="nl-c" name="lh" type="text" autocomplete="email" aria-describedby="nl-ce" style="color:#1f2937;background:#fff"><p class="error" id="nl-ce" role="alert" hidden></p></div>' +
      '<div class="field"><label class="consent"><input type="checkbox" name="dy" aria-describedby="nl-de"><span>Tôi đồng ý nhận thông báo dự án mới và để công ty xử lý thông tin liên hệ này.</span></label><p class="error" id="nl-de" role="alert" hidden></p></div>' +
      '<button class="btn btn-primary" type="submit">Đăng ký nhận tin</button></form>';
    var f = $('form', host), inp = f.lh;
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var v = inp.value.trim(), ok = validEmail(v) || validPhone(v), bad = null, de = $('#nl-de');
      if (!ok) { setErr(inp, 'Nhập email hợp lệ hoặc số điện thoại 10 số.'); bad = inp; } else setErr(inp, '');
      if (!f.dy.checked) { de.textContent = 'Vui lòng đồng ý để đăng ký.'; de.hidden = false; bad = bad || f.dy; } else de.hidden = true;
      if (bad) { bad.focus(); return; }
      submitLead({ loai: 'dang-ky-tin', lien_he: validEmail(v) ? v : normPhone(v), dong_y_xu_ly_du_lieu: true }).then(function () {
        host.innerHTML = '<div class="success" role="status" tabindex="-1">Đã đăng ký. Chúng tôi sẽ báo khi có dự án mới.</div>'; $('.success', host).focus();
      });
    });
  }

  /* ===== Khung trang ===== */
  var MENU = [
    { h: 'index.html', t: 'Trang chủ', k: ['home'] },
    { h: 'du-an.html', t: 'Dự án', k: ['duan', 'chitiet', 'sosanh'], sub: [['du-an.html', 'Danh sách dự án'], ['so-sanh.html', 'So sánh dự án']] },
    { h: 'kiem-tra.html', t: 'Kiểm tra điều kiện', k: ['kiemtra'] },
    { h: 'quy-trinh.html', t: 'Quy trình &amp; hồ sơ', k: ['quytrinh'], sub: [['quy-trinh.html#so-do', 'Sơ đồ quy trình'], ['quy-trinh.html#checklist', 'Checklist hồ sơ'], ['quy-trinh.html#loi', 'Lỗi thường gặp'], ['quy-trinh.html#can-cu', 'Căn cứ pháp lý']] },
    { h: 'tin-tuc.html', t: 'Tin tức', k: ['tintuc'] },
    { h: 'faq.html', t: 'Hỏi - Đáp', k: ['faq'] },
    { h: 'gioi-thieu.html', t: 'Giới thiệu', k: ['gioithieu', 'chinhsach'], sub: [['gioi-thieu.html', 'Giới thiệu công ty'], ['chinh-sach.html', 'Chính sách &amp; miễn trừ']] },
    { h: 'lien-he.html', t: 'Liên hệ', k: ['lienhe'] }
  ];
  var ICON = {
    moon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z"/></svg>',
    sun: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>',
    caret: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
    phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>',
    chat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-5.4A8 8 0 1 1 21 12z"/></svg>'
  };
  function effTheme() { return document.documentElement.getAttribute('data-theme') || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); }
  var WD = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  function buildHeader() {
    var tel = 'tel:' + CO.hotline.replace(/\D/g, ''), now = new Date(), cur = location.pathname.split('/').pop() || 'index.html';
    var items = MENU.map(function (m) {
      var on = m.k.indexOf(page) > -1, exact = (m.h === cur) && !m.sub;
      var sub = m.sub ? '<button type="button" class="sub-btn" aria-expanded="false" aria-label="Mở menu con ' + m.t.replace('&amp;', 'và') + '">' + ICON.caret + '</button><ul class="submenu">' + m.sub.map(function (s) { return '<li><a href="' + s[0] + '"' + (s[0] === cur ? ' aria-current="page"' : '') + '>' + s[1] + '</a></li>'; }).join('') + '</ul>' : '';
      return '<li class="mi' + (m.sub ? ' has-sub' : '') + (on ? ' cur' : '') + '"><a href="' + m.h + '"' + (on && (exact || (!m.sub)) || (on && m.h === cur) ? ' aria-current="page"' : '') + '>' + m.t + '</a>' + sub + '</li>';
    }).join('');
    $('#site-header').innerHTML = '<header>' +
      '<div class="topbar"><div class="container topbar-in"><span>' + WD[now.getDay()] + ', ' + now.toLocaleDateString('vi-VN') + '</span>' +
      '<div class="tb-tools"><span>Hotline: <a href="' + tel + '">' + esc(CO.hotline) + '</a></span><span class="tb-sep" aria-hidden="true"></span><span class="sr-only">Cỡ chữ</span>' +
      '<button type="button" class="tb-btn" data-fs="-1" aria-label="Giảm cỡ chữ">A-</button><button type="button" class="tb-btn" data-fs="1" aria-label="Tăng cỡ chữ">A+</button><button type="button" class="tb-btn theme-btn"></button></div>' +
      '<p class="tb-note">Website thông tin do Công ty ' + esc(CO.ten) + ' (dữ liệu mẫu) vận hành; không phải cổng thông tin của cơ quan nhà nước.</p></div></div>' +
      '<div class="banner"><div class="container banner-in"><a class="brand" href="index.html"><span class="brand-logo"><img src="assets/logo.webp" alt="Logo Nhà Ở Xã Hội Khánh Hòa" width="64" height="59"></span><span class="brand-name">Nhà ở xã hội Khánh Hòa<span class="brand-sub">' + esc(CO.khau_hieu) + '</span></span></a></div></div>' +
      '<nav class="navbar" aria-label="Menu chính"><div class="container nav-in"><button type="button" class="nav-toggle" aria-expanded="false" aria-controls="menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg><span>Menu</span></button>' +
      '<ul class="menu" id="menu">' + items + '<li class="nav-cta"><a href="kiem-tra.html"' + (page === 'kiemtra' ? ' aria-current="page"' : '') + '>Kiểm tra điều kiện</a></li></ul></div></nav></header>';
    var nt = $('.nav-toggle'), menu = $('#menu');
    function closeAll() { menu.classList.remove('open'); nt.setAttribute('aria-expanded', 'false'); $$('.mi.open').forEach(function (m) { m.classList.remove('open'); $('.sub-btn', m).setAttribute('aria-expanded', 'false'); }); }
    nt.addEventListener('click', function () { var o = !menu.classList.contains('open'); menu.classList.toggle('open', o); nt.setAttribute('aria-expanded', String(o)); });
    $$('.sub-btn').forEach(function (b) {
      b.addEventListener('click', function () { var li = b.parentNode, o = !li.classList.contains('open'); $$('.mi.open').forEach(function (m) { m.classList.remove('open'); $('.sub-btn', m).setAttribute('aria-expanded', 'false'); }); li.classList.toggle('open', o); b.setAttribute('aria-expanded', String(o)); });
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { var was = menu.classList.contains('open') || $('.mi.open'); closeAll(); if (was) nt.offsetParent ? nt.focus() : null; } });
    document.addEventListener('click', function (e) { if (!e.target.closest('.nav-in')) closeAll(); });
    window.addEventListener('resize', function () { if (window.innerWidth >= 1000) closeAll(); });
    $$('[data-fs]').forEach(function (b) { b.addEventListener('click', function () { fsIdx = Math.max(0, Math.min(FS.length - 1, fsIdx + (+b.getAttribute('data-fs')))); applyFS(); writeJSON('fs', fsIdx); }); });
    var tb = $('.theme-btn');
    function paint() {
      var dark = effTheme() === 'dark';
      tb.innerHTML = (dark ? ICON.sun : ICON.moon) + '<span class="sr-only">' + (dark ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối') + '</span>';
      tb.title = dark ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối';
    }
    tb.addEventListener('click', function () {
      var t = effTheme() === 'dark' ? 'light' : 'dark', root = document.documentElement;
      root.classList.add('theme-anim'); root.setAttribute('data-theme', t);
      try { localStorage.setItem('theme', t); } catch (e) { /* bỏ qua */ }
      paint(); setTimeout(function () { root.classList.remove('theme-anim'); }, 500);
    });
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', paint);
    paint();
  }
  var CRUMB = {
    duan: [['Dự án']], chitiet: [['Dự án', 'du-an.html'], ['Chi tiết dự án']], sosanh: [['Dự án', 'du-an.html'], ['So sánh dự án']], kiemtra: [['Kiểm tra điều kiện']],
    quytrinh: [['Quy trình &amp; hồ sơ']], tintuc: [['Tin tức']], faq: [['Hỏi - Đáp']], gioithieu: [['Giới thiệu']], lienhe: [['Liên hệ']], chinhsach: [['Chính sách &amp; miễn trừ']]
  };
  function setCrumb(last) {
    var c = $('#crumb'), t = CRUMB[page]; if (!c || !t) return;
    var tr = t.slice(); if (last) tr = tr.slice(0, tr.length - (page === 'chitiet' ? 1 : 0)).concat(page === 'chitiet' ? [[esc(last)]] : [[esc(last)]]);
    if (page === 'tintuc' && last) tr = [['Tin tức', 'tin-tuc.html'], [esc(last)]];
    c.innerHTML = '<nav class="crumb" aria-label="Đường dẫn trang"><ol><li><a href="index.html">Trang chủ</a></li>' + tr.map(function (x, i) {
      return i === tr.length - 1 ? '<li><span aria-current="page">' + x[0] + '</span></li>' : '<li><a href="' + x[1] + '">' + x[0] + '</a></li>';
    }).join('') + '</ol></nav>';
  }
  function buildFooter() {
    var tel = 'tel:' + CO.hotline.replace(/\D/g, '');
    $('#site-footer').innerHTML = '<footer class="site-footer"><div class="container">' +
      '<div class="foot-grid"><div><h2>' + esc(CO.ten) + '</h2><p>' + esc(CO.khau_hieu) + '</p><p class="small">' + esc(CO.mo_ta_ngan) + '</p></div>' +
      '<div><h2>Chuyên mục</h2><ul>' + MENU.map(function (n) { return '<li><a href="' + n.h + '">' + n.t + '</a></li>'; }).join('') + '<li><a href="kiem-tra.html">Kiểm tra điều kiện</a></li><li><a href="so-sanh.html">So sánh dự án</a></li><li><a href="chinh-sach.html">Chính sách &amp; miễn trừ</a></li></ul></div>' +
      '<div><h2>Liên hệ <span class="tag tag-sample">Dữ liệu mẫu</span></h2><ul><li>Hotline: <a href="' + tel + '">' + esc(CO.hotline) + '</a></li><li>Zalo: <a href="' + esc(CO.zalo_link) + '" target="_blank" rel="noopener">' + esc(CO.zalo) + '<span class="sr-only"> (mở tab mới)</span></a></li><li>Email: <a href="mailto:' + esc(CO.email) + '">' + esc(CO.email) + '</a></li><li>' + esc(CO.dia_chi) + '</li><li>' + esc(CO.gio_lam_viec) + '</li></ul></div>' +
      '<div><h2>Nhận tin dự án mới</h2><div id="newsletter"></div></div></div>' +
      '<p class="foot-not-gov">Website thông tin do Công ty ' + esc(CO.ten) + ' (dữ liệu mẫu) vận hành; không phải cổng thông tin của cơ quan nhà nước.</p>' +
      '<div class="foot-disclaimer"><strong>Miễn trừ trách nhiệm.</strong> ' + esc(CO.mien_tru) + '</div>' +
      '<p class="foot-bottom">Thông tin công ty trên website là dữ liệu mẫu, sẽ được thay bằng thông tin thật trước khi công bố. &copy; ' + esc(CO.ten) + '.</p></div></footer>';
    newsletterForm($('#newsletter'));
  }
  function buildQuickbar() {
    var d = document.createElement('nav'); d.className = 'quickbar noprint'; d.setAttribute('aria-label', 'Liên hệ nhanh');
    d.innerHTML = '<a href="tel:' + CO.hotline.replace(/\D/g, '') + '">' + ICON.phone + 'Gọi ngay</a><a href="' + esc(CO.zalo_link) + '" target="_blank" rel="noopener">' + ICON.chat + 'Chat Zalo<span class="sr-only"> (mở tab mới)</span></a>';
    document.body.appendChild(d);
  }
  var LEGAL = [
    ['Luật Nhà ở 2023', 'Căn cứ chung về đối tượng và điều kiện'],
    ['Nghị định 100/2024/NĐ-CP', 'Quy định chi tiết về nhà ở xã hội (Điều 38: trình tự mua)'],
    ['Nghị định 261/2025', 'Sửa đổi Nghị định 100/2024/NĐ-CP (theo ghi chú nguồn)'],
    ['Nghị định 54/2026/NĐ-CP', 'Hiệu lực từ 09/02/2026; sửa đổi Nghị định 100/2024; Mẫu số 01 đơn đăng ký']
  ];
  function newsItems(tin, n, withSum) {
    var s = tin.slice().sort(function (a, b) { return a.ngay < b.ngay ? 1 : -1; }), top = s[0] && s[0].ngay;
    return '<ul class="newslist">' + s.slice(0, n).map(function (t) {
      return '<li><time datetime="' + t.ngay + '">' + fmtDate(t.ngay) + ' · ' + esc(t.chuyen_muc) + '</time><a href="tin-tuc.html?id=' + encodeURIComponent(t.id) + '">' + esc(t.tieu_de) + '</a>' + (t.ngay === top ? '<span class="badge-new">Mới</span>' : '') + (withSum ? '<p>' + esc(t.tom_tat) + '</p>' : '') + '</li>';
    }).join('') + '</ul>';
  }
  function buildSidebar(skip) {
    var host = $('#sidebar'); if (!host) return Promise.resolve();
    skip = skip || [];
    return Promise.all([load('tin-tuc'), load('du-an'), load('dieu-kien')]).then(function (r) {
      var tin = r[0].tin_tuc, du = r[1].du_an, dk = r[2], tel = 'tel:' + CO.hotline.replace(/\D/g, ''), h = '';
      if (skip.indexOf('news') < 0) h += '<section class="widget"><h2 class="w-title">Thông báo</h2><div class="w-body">' + newsItems(tin, 3) + '<p style="margin-top:.6rem"><a href="tin-tuc.html">Xem tất cả tin tức</a></p></div></section>';
      if (skip.indexOf('proj') < 0) {
        var op = du.filter(function (p) { return p.tinh_trang === 'dang-nhan-ho-so' || p.tinh_trang === 'sap-mo-ban'; });
        h += '<section class="widget"><h2 class="w-title">Dự án đang nhận hồ sơ</h2><div class="w-body"><ul class="newslist">' + op.map(function (p) {
          return '<li><time>' + esc(p.thoi_gian_nhan_ho_so) + '</time><a href="chi-tiet.html?id=' + encodeURIComponent(p.id) + '">' + esc(p.ky_hieu) + ' - ' + esc(p.khu_vuc) + '</a></li>';
        }).join('') + '</ul><p style="margin-top:.6rem"><a href="du-an.html">Tất cả dự án</a></p></div></section>';
      }
      h += '<section class="widget"><h2 class="w-title">Văn bản / căn cứ pháp lý</h2><div class="w-body"><ul class="docs">' + LEGAL.map(function (d) { return '<li><span class="docno">' + esc(d[0]) + '</span>' + esc(d[1]) + '</li>'; }).join('') + '</ul>' +
        '<p class="small" style="margin-top:.6rem"><span class="tag tag-verify">Cần xác minh</span> Trích theo báo chí và cổng thông tin điện tử, chưa đối chiếu văn bản gốc.</p>' +
        (dk.nguon && dk.nguon[0] ? '<p class="small"><a href="' + esc(dk.nguon[0]) + '" target="_blank" rel="noopener">Nguồn tham khảo<span class="sr-only"> (mở tab mới)</span></a></p>' : '') + '</div></section>';
      h += '<section class="widget"><h2 class="w-title">Liên hệ <span class="tag tag-sample" style="color:#fff">Dữ liệu mẫu</span></h2><div class="w-body"><p><strong>' + esc(CO.ten) + '</strong></p><p class="small" style="margin-bottom:.4rem">' + esc(CO.dia_chi) + '</p><p style="margin-bottom:.3rem">Hotline: <a href="' + tel + '">' + esc(CO.hotline) + '</a></p><p style="margin-bottom:.3rem">Zalo: <a href="' + esc(CO.zalo_link) + '" target="_blank" rel="noopener">' + esc(CO.zalo) + '<span class="sr-only"> (mở tab mới)</span></a></p><p class="small">' + esc(CO.gio_lam_viec) + '</p></div></section>';
      host.innerHTML = h;
    }).catch(function () { host.innerHTML = ''; });
  }

  /* ===== Chatbot kịch bản cố định ===== */
  function buildChat() {
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'chat-toggle noprint'; btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'chat-panel');
    btn.innerHTML = ICON.chat + '<span>Nhắn nhân viên</span>';
    var box = document.createElement('div'); box.className = 'chat'; box.id = 'chat-panel'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Trợ lý tự động của ' + CO.ten);
    box.innerHTML = '<div class="chat-head"><strong>Trợ lý tự động</strong><button class="tb-btn" type="button" data-close aria-label="Đóng khung chat"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
      '<div class="chat-log" role="log" aria-live="polite" aria-label="Nội dung trò chuyện"></div><div class="quick"></div>' +
      '<form class="chat-form"><label class="sr-only" for="chat-in">Câu trả lời của bạn</label><input id="chat-in" type="text" autocomplete="off"><button class="btn btn-primary btn-sm" type="submit">Gửi</button></form>';
    document.body.appendChild(btn); document.body.appendChild(box);
    var log = $('.chat-log', box), quick = $('.quick', box), form = $('.chat-form', box), inp = $('#chat-in', box);
    var step = 'name', data = {}, started = false;
    function say(t, who) { var m = document.createElement('div'); m.className = 'msg ' + (who || 'bot'); m.textContent = t; log.appendChild(m); log.scrollTop = log.scrollHeight; }
    function opts(list) {
      quick.innerHTML = '';
      list.forEach(function (o) {
        var e = document.createElement(o.href ? 'a' : 'button'); e.textContent = o.t;
        if (o.href) { e.href = o.href; if (/^http/.test(o.href)) { e.target = '_blank'; e.rel = 'noopener'; } } else { e.type = 'button'; e.addEventListener('click', function () { answer(o.v || o.t); }); }
        quick.appendChild(e);
      });
    }
    function start() {
      log.innerHTML = ''; data = {}; step = 'name'; opts([]); form.hidden = false;
      say('Xin chào! Tôi là trợ lý tự động của ' + CO.ten + '. Tôi không tư vấn pháp lý; tôi chỉ ghi nhận thông tin để nhân viên liên hệ bạn miễn phí.');
      say('Cho tôi biết tên của bạn?'); inp.type = 'text'; inp.placeholder = 'Họ và tên';
    }
    function answer(v) {
      v = String(v).trim(); if (!v) return;
      if (step === 'name') {
        if (v.length < 2 || v.length > 60) { say('Tên có vẻ chưa đúng, bạn nhập lại giúp tôi nhé.'); return; }
        say(v, 'me'); data.ten = v; step = 'phone'; say('Chào ' + v + '. Số điện thoại (hoặc Zalo) để nhân viên liên hệ là gì?'); inp.type = 'tel'; inp.placeholder = 'Ví dụ 0912345678';
      } else if (step === 'phone') {
        if (!validPhone(v)) { say(v, 'me'); say('Số điện thoại chưa hợp lệ. Vui lòng nhập 10 số, ví dụ 0912345678.'); return; }
        say(v, 'me'); data.sdt = normPhone(v); step = 'need'; inp.type = 'text'; inp.placeholder = 'Hoặc gõ nhu cầu của bạn';
        say('Bạn cần hỗ trợ về việc gì?'); opts([{ t: 'Xem dự án đang nhận hồ sơ' }, { t: 'Kiểm tra điều kiện mua' }, { t: 'Hướng dẫn hồ sơ' }, { t: 'Nhu cầu khác' }]);
      } else if (step === 'need') {
        say(v, 'me'); data.nhu_cau = v.slice(0, 300); step = 'done'; opts([]); form.hidden = true;
        submitLead({ loai: 'chatbot', ten: data.ten, sdt: data.sdt, du_an: null, nhu_cau: data.nhu_cau, dong_y_xu_ly_du_lieu: true }).then(function (r) {
          say('Cảm ơn ' + data.ten + '. Tôi đã chuyển thông tin cho nhân viên, họ sẽ liên hệ số ' + data.sdt + ' trong giờ làm việc (' + CO.gio_lam_viec + '). Bằng việc gửi thông tin này bạn đồng ý để công ty liên hệ tư vấn.');
          if (!r.sent) say('(Chế độ thử nghiệm: thông tin mới được lưu trên trình duyệt này.)');
          opts([{ t: 'Xem dự án', href: 'du-an.html' }, { t: 'Kiểm tra điều kiện', href: 'kiem-tra.html' }, { t: 'Quy trình & hồ sơ', href: 'quy-trinh.html' }, { t: 'Gọi hotline', href: 'tel:' + CO.hotline.replace(/\D/g, '') }, { t: 'Bắt đầu lại', v: '__restart' }]);
        });
        return;
      }
      if (step === 'done' && v === '__restart') start();
    }
    function open(o) {
      box.hidden = !o; btn.setAttribute('aria-expanded', String(o)); btn.hidden = o;
      if (o) { if (!started) { started = true; start(); } inp.focus(); } else btn.focus();
    }
    btn.addEventListener('click', function () { open(true); });
    $('[data-close]', box).addEventListener('click', function () { open(false); });
    form.addEventListener('submit', function (e) { e.preventDefault(); var v = inp.value; inp.value = ''; answer(v); inp.focus(); });
    box.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { open(false); return; }
      if (e.key === 'Tab') {
        var f = $$('button,input,a[href]', box).filter(function (x) { return !x.disabled && x.offsetParent !== null; });
        if (!f.length) return; var a = f[0], z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      }
    });
  }

  /* ===== Chuyển động tiết chế: hiện dần, đếm số, parallax, thanh đọc ===== */
  var io = null;
  function countUp(el) {
    var end = +el.getAttribute('data-count'); if (!isFinite(end)) return;
    if (reduceMotion()) { el.textContent = end.toLocaleString('vi-VN'); return; }
    var t0 = null;
    function f(t) { if (t0 == null) t0 = t; var k = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(end * e).toLocaleString('vi-VN'); if (k < 1) requestAnimationFrame(f); }
    requestAnimationFrame(f);
  }
  function observe(root) {
    var els = $$('.sec,.widget,.card,.stat,.tl,.map-box,.fl-step,.tbl-wrap,.proj,.q-card,.bars', root || document).filter(function (e) { return !e.classList.contains('reveal'); });
    if (reduceMotion() || !('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('reveal', 'in'); }); return; }
    if (!io) io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); $$('[data-count]', en.target).forEach(countUp); if (en.target.hasAttribute('data-count')) countUp(en.target); } });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0 });
    els.forEach(function (e) { e.classList.add('reveal'); io.observe(e); });
  }
  function initParallax() {
    var hero = $('.hero'); if (!hero || reduceMotion()) return;
    var L = $$('[data-speed]', hero), t = 0;
    function upd() { t = 0; var y = window.scrollY; if (y > hero.offsetHeight + 80) return; L.forEach(function (l) { l.style.transform = 'translate3d(0,' + (y * l.getAttribute('data-speed')).toFixed(1) + 'px,0)'; }); }
    window.addEventListener('scroll', function () { if (!t) t = requestAnimationFrame(upd); }, { passive: true });
  }
  function initReadbar() {
    var bar = document.createElement('div'); bar.className = 'readbar noprint'; bar.setAttribute('aria-hidden', 'true'); bar.innerHTML = '<i></i>'; document.body.appendChild(bar);
    var i = bar.firstChild, t = 0;
    function u() { t = 0; var h = document.documentElement.scrollHeight - window.innerHeight; bar.hidden = h < window.innerHeight * 0.8; i.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, window.scrollY / h) : 0).toFixed(3) + ')'; }
    window.addEventListener('scroll', function () { if (!t) t = requestAnimationFrame(u); }, { passive: true }); window.addEventListener('resize', u); u();
  }
  function toast(msg) {
    var t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg; document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 2800);
  }

  /* ===== Thẻ dự án ===== */
  function badge(p) { var s = STATUS[p.tinh_trang] || { cls: '', label: p.tinh_trang }; return '<span class="tag ' + s.cls + '">' + esc(p.tinh_trang_text || s.label) + '</span>'; }
  function deadlineText(p) {
    if (!p.han_ho_so_iso) return '';
    var d = daysLeft(p.han_ho_so_iso);
    return d >= 0 ? 'Còn ' + d + ' ngày đến hạn ' + fmtDate(p.han_ho_so_iso) : 'Mốc ' + fmtDate(p.han_ho_so_iso) + ' đã qua';
  }
  function projCard(p, withCompare) {
    var cmp = readJSON('compare', []), url = 'chi-tiet.html?id=' + encodeURIComponent(p.id);
    return '<article class="proj"><a href="' + url + '" tabindex="-1" aria-hidden="true">' + buildingSVG(p) + '</a><div><h3><a href="' + url + '">' + esc(p.ten) + '</a></h3><div>' + badge(p) + '</div>' +
      '<dl class="facts"><div><dt>Khu vực</dt><dd>' + val(p.khu_vuc) + '</dd></div><div><dt>Số căn</dt><dd>' + val(p.tong_so_can) + '</dd></div><div><dt>Diện tích</dt><dd>' + val(p.dien_tich) + '</dd></div><div><dt>Giá bán</dt><dd>' + val(p.gia_ban_m2) + '</dd></div><div><dt>Nhận hồ sơ</dt><dd>' + val(p.thoi_gian_nhan_ho_so) + (p.han_ho_so_iso ? '<br><strong>' + esc(deadlineText(p)) + '</strong>' : '') + '</dd></div></dl>' +
      '<div class="proj-actions"><a class="btn btn-navy btn-sm" href="' + url + '">Xem chi tiết<span class="sr-only"> ' + esc(p.ten) + '</span></a>' +
      (withCompare ? '<label class="check-inline"><input type="checkbox" data-cmp="' + esc(p.id) + '"' + (cmp.indexOf(p.id) > -1 ? ' checked' : '') + '> So sánh</label>' : '') + '</div></div></article>';
  }
  function tocHTML(list) { return '<nav class="toc" aria-label="Mục lục"><strong>Mục lục</strong><ol>' + list.map(function (x) { return '<li><a href="#' + x[0] + '">' + x[1] + '</a></li>'; }).join('') + '</ol></nav>'; }

  /* ===== Các trang ===== */
  var P = {};

  P.home = function () {
    return Promise.all([load('du-an'), load('quy-trinh'), load('tin-tuc'), load('faq')]).then(function (r) {
      var list = r[0].du_an, qt = r[1], tin = r[2].tin_tuc, faq = r[3].faq;
      var open = list.filter(function (p) { return p.tinh_trang === 'dang-nhan-ho-so' || p.tinh_trang === 'sap-mo-ban'; });
      var tong = list.reduce(function (s, p) { return s + (p.tong_so_can || 0); }, 0);
      var next = list.filter(function (p) { return p.han_ho_so_iso && daysLeft(p.han_ho_so_iso) >= 0; }).sort(function (a, b) { return a.han_ho_so_iso < b.han_ho_so_iso ? -1 : 1; })[0];
      $('#hero-art').innerHTML = heroArt() + '<span class="hero-cap">Hình minh họa: khu nhà ở bên vịnh Nha Trang</span><button type="button" class="hero-pause" aria-pressed="false">Tạm dừng hoạt cảnh</button>';
      $('.hero-pause').addEventListener('click', function (e) { var b = e.currentTarget, p = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(p)); b.textContent = p ? 'Chạy lại hoạt cảnh' : 'Tạm dừng hoạt cảnh'; $('.hero').classList.toggle('paused', p); });
      $('#stats').innerHTML = [[list.length, 'dự án đang theo dõi tại Khánh Hòa', 1], [tong, 'căn theo thông báo của các dự án', 1], [open.length, 'dự án đang hoặc sắp nhận hồ sơ', 1], [next ? fmtDate(next.han_ho_so_iso) : '-', next ? 'mốc nhận hồ sơ gần nhất (' + next.ky_hieu + ')' : 'chưa có mốc sắp tới', 0]]
        .map(function (s) { return '<div class="stat"><b' + (s[2] ? ' data-count="' + s[0] + '"' : '') + '>' + (s[2] ? s[0].toLocaleString('vi-VN') : s[0]) + '</b><span>' + esc(s[1]) + '</span></div>'; }).join('');
      $('#news-home').innerHTML = newsItems(tin, 3, true);
      var feat = open.slice().sort(function (a, b) { return (a.han_ho_so_iso || '9') < (b.han_ho_so_iso || '9') ? -1 : 1; }).slice(0, 3);
      $('#featured').innerHTML = feat.map(function (p) { return projCard(p, false); }).join('');
      $('#timeline-home').innerHTML = timelineHTML(list);
      $('#flow-home').innerHTML = flowHTML(qt.cac_buoc, true);
      $('#why-list').innerHTML = CO.cam_ket.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('');
      $('#faq-home').innerHTML = faq.slice(0, 4).map(function (f) { return '<details class="acc"><summary>' + esc(f.hoi) + '</summary><div class="acc-body"><p>' + esc(f.dap) + '</p></div></details>'; }).join('');
      leadForm($('#lead-form'), { projects: list, source: 'trang-chu' });
      initParallax();
    });
  };

  P.duan = function () {
    return load('du-an').then(function (d) {
      var list = d.du_an, host = $('#proj-list'), kv = $('#f-kv'), tt = $('#f-tt');
      var kvs = []; list.forEach(function (p) { if (kvs.indexOf(p.khu_vuc) < 0) kvs.push(p.khu_vuc); });
      kv.innerHTML = '<option value="">Tất cả khu vực</option>' + kvs.map(function (k) { return '<option>' + esc(k) + '</option>'; }).join('');
      var tts = []; list.forEach(function (p) { if (tts.indexOf(p.tinh_trang) < 0) tts.push(p.tinh_trang); });
      tt.innerHTML = '<option value="">Tất cả tình trạng</option>' + tts.map(function (k) { return '<option value="' + esc(k) + '">' + esc((STATUS[k] || { label: k }).label) + '</option>'; }).join('');
      var q = new URLSearchParams(location.search); if (q.get('tt')) tt.value = q.get('tt');
      $('#cap-nhat').textContent = 'Dữ liệu cập nhật ngày ' + fmtDate(d.cap_nhat) + '. Mọi mục cần đối chiếu với thông báo của chủ đầu tư và cơ quan có thẩm quyền.';
      $('#map-host').innerHTML = mapSVG(list);
      $('#timeline').innerHTML = timelineHTML(list);
      function tray() { var c = readJSON('compare', []), t = $('#tray'); t.hidden = c.length === 0; $('#tray-n').textContent = c.length; $('#tray-go').setAttribute('href', 'so-sanh.html?ids=' + c.join(',')); }
      function render() {
        var rs = list.filter(function (p) { return (!kv.value || p.khu_vuc === kv.value) && (!tt.value || p.tinh_trang === tt.value); });
        $('#count').textContent = 'Hiển thị ' + rs.length + ' / ' + list.length + ' dự án';
        host.innerHTML = rs.length ? rs.map(function (p) { return projCard(p, true); }).join('') : '<div class="card"><p>Không có dự án phù hợp với bộ lọc. Hãy chọn "Tất cả".</p></div>';
        $('#proj-tbl').innerHTML = rs.map(function (p) { return '<tr><th scope="row"><a href="chi-tiet.html?id=' + encodeURIComponent(p.id) + '">' + esc(p.ky_hieu) + '</a></th><td>' + esc(p.ten) + '</td><td>' + esc(p.khu_vuc) + '</td><td>' + val(p.tong_so_can) + '</td><td>' + esc(p.tinh_trang_text) + '</td><td>' + val(p.thoi_gian_nhan_ho_so) + '</td></tr>'; }).join('') || '<tr><td colspan="6">Không có dự án phù hợp.</td></tr>';
        observe(host); tray();
      }
      kv.addEventListener('change', render); tt.addEventListener('change', render);
      $('#f-reset').addEventListener('click', function () { kv.value = ''; tt.value = ''; render(); kv.focus(); });
      host.addEventListener('change', function (e) {
        var id = e.target.getAttribute('data-cmp'); if (!id) return;
        var c = readJSON('compare', []), i = c.indexOf(id);
        if (e.target.checked) { if (c.length >= 3) { e.target.checked = false; toast('Chỉ so sánh tối đa 3 dự án.'); return; } if (i < 0) c.push(id); } else if (i > -1) c.splice(i, 1);
        writeJSON('compare', c); tray();
      });
      render();
    });
  };

  P.chitiet = function () {
    return load('du-an').then(function (d) {
      var id = new URLSearchParams(location.search).get('id'), p = d.du_an.filter(function (x) { return x.id === id; })[0], host = $('#detail');
      if (!p) { $('#page-h1').textContent = 'Không tìm thấy dự án'; host.innerHTML = '<div class="card"><p>Đường dẫn chưa đúng hoặc dự án đã được gỡ. <a href="du-an.html">Quay lại danh sách dự án</a>.</p></div>'; setCrumb('Không tìm thấy'); return; }
      document.title = p.ten + ' | ' + CO.ten;
      var md = $('meta[name=description]'); if (md) md.setAttribute('content', 'Thông tin dự án ' + p.ten + ': giá, số căn, thời gian nhận hồ sơ, điều kiện. Dữ liệu tham khảo, cần đối chiếu thông báo chính thức.');
      $('#page-h1').textContent = p.ten; $('#page-sub').textContent = 'Ký hiệu ' + p.ky_hieu + ' · ' + p.khu_vuc;
      setCrumb(p.ten);
      var dl = deadlineText(p);
      var rows = FIELDS.map(function (f) { return '<tr><th scope="row">' + f[1] + '</th><td>' + val(p[f[0]]) + '</td></tr>'; }).join('');
      host.innerHTML = tocHTML([['tong-quan', 'Tổng quan'], ['thong-tin', 'Thông tin chi tiết'], ['moc', 'Mốc thời gian'], ['vi-tri', 'Vị trí (sơ đồ minh họa)'], ['xac-minh', 'Điểm cần xác minh'], ['nguon', 'Nguồn tham khảo'], ['quan-tam', 'Đăng ký quan tâm']]) +
        '<section class="sec" id="tong-quan"><h2 class="sec-title">Tổng quan</h2><div class="map-box" style="grid-template-columns:minmax(0,260px) 1fr">' + buildingSVG(p) + '<div><p>' + badge(p) + '</p>' + (dl ? '<p class="deadline">' + esc(dl) + (p.han_ho_so_iso && new Date(p.han_ho_so_iso) < new Date() ? '. Thông tin hiện có, cần xác nhận lại với chủ đầu tư.' : '.') + '</p>' : '<p>' + val(null) + ' (mốc nhận hồ sơ)</p>') + '<p class="small muted">Hình minh họa tòa nhà chỉ thể hiện số tầng theo thông tin tiến độ (nếu có), không phải ảnh thực tế.</p><p><a class="btn btn-ghost btn-sm" href="so-sanh.html?ids=' + encodeURIComponent(p.id) + '">So sánh với dự án khác</a></p></div></div></section>' +
        '<section class="sec" id="thong-tin"><h2 class="sec-title">Thông tin chi tiết</h2><div class="tbl-wrap" tabindex="0" role="region" aria-label="Bảng thông tin dự án"><table class="kv"><caption>Thông tin dự án (cập nhật ' + fmtDate(d.cap_nhat) + ')</caption><tbody>' + rows + '</tbody></table></div></section>' +
        '<section class="sec" id="moc"><h2 class="sec-title">Mốc thời gian nhận hồ sơ</h2>' + (p.han_ho_so_iso ? timelineHTML([p]) : '<p>' + val(null) + ' Dự án chưa có ngày kết thúc nhận hồ sơ cụ thể (thông tin hiện có: ' + esc(p.thoi_gian_nhan_ho_so) + ').</p>') + '</section>' +
        '<section class="sec" id="vi-tri"><h2 class="sec-title">Vị trí</h2>' + mapSVG([p], p.id) + '</section>' +
        '<section class="sec" id="xac-minh"><h2 class="sec-title">Điểm cần xác minh</h2><div class="verify-box"><p><strong>Cần xác minh</strong> trước khi dựa vào thông tin này:</p><ul>' + (p.can_xac_minh || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div></section>' +
        '<section class="sec" id="nguon"><h2 class="sec-title">Nguồn tham khảo</h2><ul class="src-list">' + (p.nguon || []).map(function (u) { return '<li><a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(u) + '<span class="sr-only"> (mở tab mới)</span></a></li>'; }).join('') + '</ul><p class="disclaimer" style="margin-top:1rem">' + esc(CO.mien_tru) + '</p></section>' +
        '<section class="sec" id="quan-tam"><h2 class="sec-title">Tôi quan tâm dự án này</h2><p class="muted">Để lại số điện thoại, nhân viên sẽ gọi hoặc nhắn Zalo (miễn phí).</p><div class="form-card" id="detail-form"></div></section>';
      leadForm($('#detail-form'), { projects: d.du_an, preselect: p.id, source: 'chi-tiet-du-an' });
    });
  };

  P.sosanh = function () {
    return load('du-an').then(function (d) {
      var list = d.du_an, pick = $('#pick'), out = $('#cmp-out'), onlyDiff = $('#only-diff');
      var q = new URLSearchParams(location.search).get('ids');
      var sel = (q ? q.split(',') : readJSON('compare', [])).filter(function (id) { return list.some(function (p) { return p.id === id; }); }).slice(0, 3);
      pick.innerHTML = list.map(function (p) { return '<label><input type="checkbox" value="' + esc(p.id) + '"' + (sel.indexOf(p.id) > -1 ? ' checked' : '') + '><span><strong>' + esc(p.ten) + '</strong><br><span class="muted small">' + esc(p.tinh_trang_text) + '</span></span></label>'; }).join('');
      function render() {
        var boxes = $$('input', pick); sel = boxes.filter(function (b) { return b.checked; }).map(function (b) { return b.value; });
        boxes.forEach(function (b) { b.disabled = !b.checked && sel.length >= 3; });
        writeJSON('compare', sel);
        if (history.replaceState) history.replaceState(null, '', sel.length ? '?ids=' + sel.join(',') : location.pathname);
        $('#sel-n').textContent = 'Đã chọn ' + sel.length + '/3 dự án';
        if (sel.length < 2) { out.innerHTML = '<div class="card"><p>Chọn ít nhất 2 dự án (tối đa 3) để xem bảng so sánh.</p></div>'; return; }
        var ps = sel.map(function (id) { return list.filter(function (p) { return p.id === id; })[0]; });
        var rows = FIELDS.map(function (f) { return { l: f[1], v: ps.map(function (p) { return p[f[0]]; }) }; });
        rows.push({ l: 'Hạn nhận hồ sơ còn lại', v: ps.map(function (p) { return p.han_ho_so_iso ? deadlineText(p) : null; }) });
        var h = '<div class="tbl-wrap" tabindex="0" role="region" aria-label="Bảng so sánh dự án, cuộn ngang nếu cần"><table class="cmp-tbl"><caption>So sánh ' + ps.length + ' dự án</caption><thead><tr><th scope="col">Tiêu chí</th>' + ps.map(function (p) { return '<th scope="col"><a href="chi-tiet.html?id=' + encodeURIComponent(p.id) + '">' + esc(p.ky_hieu) + '</a></th>'; }).join('') + '</tr></thead><tbody>';
        rows.forEach(function (r) {
          var diff = r.v.some(function (x) { return String(x) !== String(r.v[0]); });
          if (onlyDiff.checked && !diff) return;
          h += '<tr' + (diff ? ' class="diff"' : '') + '><th scope="row">' + r.l + '</th>' + r.v.map(function (x) { return '<td>' + val(x) + '</td>'; }).join('') + '</tr>';
        });
        out.innerHTML = h + '</tbody></table></div><p class="small muted">Nhãn "Cần xác minh" nghĩa là thông tin còn thiếu hoặc mâu thuẫn giữa các nguồn. Giá và thời hạn cuối cùng theo thông báo của chủ đầu tư.</p>' +
          '<h2 class="sec-title" style="margin-top:1.6rem">Biểu đồ giá bán trên mỗi m²</h2>' + barsHTML(ps);
        observe(out);
      }
      pick.addEventListener('change', render); onlyDiff.addEventListener('change', render); render();
    });
  };

  P.kiemtra = function () {
    return Promise.all([load('dieu-kien'), load('du-an')]).then(function (r) {
      var dk = r[0], Q = dk.cau_hoi, R = dk.quy_tac, root = $('#checker'), i = 0, A = {}, started = false;
      var qHas = function (id) { return Q.filter(function (q) { return q.id === id; })[0]; };
      function label(id, v) { var q = qHas(id), o = q && q.lua_chon && q.lua_chon.filter(function (x) { return x.gia_tri === v; })[0]; return o ? o.nhan : v; }
      function cap() { return A.hon_nhan === 'ket-hon' ? R.tran_thu_nhap_ket_hon_trieu : R.tran_thu_nhap_doc_than_trieu; }
      function stones() { return '<ol class="stones" aria-label="Tiến độ câu hỏi">' + Q.map(function (q, k) { return '<li class="' + (k < i ? 'done' : k === i ? 'now' : '') + '"><span class="sr-only">Câu ' + (k + 1) + '</span></li>'; }).join('') + '</ol>'; }
      $('#ref-table').innerHTML = '<tr><th scope="row">Mức thu nhập tối đa, người độc thân</th><td>' + R.tran_thu_nhap_doc_than_trieu + ' triệu đồng/tháng</td></tr><tr><th scope="row">Mức thu nhập tối đa, người đã kết hôn (cộng vợ/chồng)</th><td>' + R.tran_thu_nhap_ket_hon_trieu + ' triệu đồng/tháng</td></tr><tr><th scope="row">Diện tích nhà ở bình quân đầu người</th><td>Dưới ' + R.dien_tich_binh_quan_toi_da_m2 + ' m² sàn thì vẫn có thể xét</td></tr>';
      $('#ref-verify').innerHTML = dk.can_xac_minh.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
      $('#ref-src').innerHTML = dk.nguon.map(function (u) { return '<li><a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(u) + '<span class="sr-only"> (mở tab mới)</span></a></li>'; }).join('');
      $('#ref-date').textContent = 'Bản nháp cập nhật ngày ' + fmtDate(dk.cap_nhat) + '. Tổng hợp từ Luật Nhà ở 2023, Nghị định 100/2024/NĐ-CP (đã sửa bởi NĐ 261/2025 và NĐ 54/2026, hiệu lực 09/02/2026) qua báo chí và Cổng TTĐT Chính phủ; chưa đối chiếu văn bản gốc. Một số báo nêu mức trần thu nhập khác (25/50/35 triệu) nhưng hai nguồn chính thống đã đọc vẫn ghi 15/30 triệu: chưa kết luận được.';
      function renderQ() {
        var q = Q[i], body = '', stored = A[q.id];
        if (q.loai === 'chon-mot') {
          body = '<div class="opts">' + q.lua_chon.map(function (o, k) { return '<label><input type="radio" name="a" value="' + esc(o.gia_tri) + '"' + (stored === o.gia_tri ? ' checked' : '') + (k === 0 ? ' required' : '') + '><span>' + esc(o.nhan) + '</span></label>'; }).join('') + '</div>';
        } else {
          body = '<div class="field" style="margin:1rem 0"><label for="num">Số tiền (triệu đồng/tháng)</label><input id="num" name="a" type="number" inputmode="decimal" min="0" step="0.1" value="' + (stored != null ? stored : '') + '" aria-describedby="num-h num-e"><p class="hint" id="num-h">Mức trần đang dùng để đối chiếu: ' + cap() + ' triệu đồng/tháng (' + (A.hon_nhan === 'ket-hon' ? 'đã kết hôn' : 'độc thân') + '). Mức này cần được xác minh và có thể thay đổi.</p><p class="error" id="num-e" role="alert" hidden></p></div>';
        }
        root.innerHTML = '<div class="q-card">' + stones() + '<form novalidate><fieldset style="border:0;padding:0;margin:0"><legend style="padding:0"><span class="q-head">' + ico(QICON[q.id] || 'user') + '<h2 id="qh" tabindex="-1">Câu ' + (i + 1) + '/' + Q.length + ': ' + esc(q.hoi) + '</h2></span></legend>' + body + '</fieldset>' +
          '<p class="error" id="q-e" role="alert" hidden style="color:var(--bad-ink);font-weight:600"></p><div class="q-nav">' + (i > 0 ? '<button type="button" class="btn btn-ghost" id="back">Quay lại</button>' : '') + '<button type="submit" class="btn btn-primary">' + (i === Q.length - 1 ? 'Xem kết quả' : 'Tiếp tục') + '</button></div></form></div>';
        if (started) $('#qh').focus(); started = true;
        var f = $('form', root);
        if ($('#back')) $('#back').addEventListener('click', function () { i--; renderQ(); });
        f.addEventListener('submit', function (e) {
          e.preventDefault();
          if (q.loai === 'chon-mot') {
            var c = $('input[name=a]:checked', f); if (!c) { var er = $('#q-e'); er.textContent = 'Vui lòng chọn một đáp án để tiếp tục.'; er.hidden = false; return; }
            A[q.id] = c.value;
          } else {
            var inp = $('#num'), n = parseFloat(String(inp.value).replace(',', '.')), er2 = $('#num-e');
            if (!isFinite(n) || n < 0 || inp.value === '') { er2.textContent = 'Vui lòng nhập số tiền hợp lệ (từ 0 trở lên).'; er2.hidden = false; inp.setAttribute('aria-invalid', 'true'); inp.focus(); return; }
            A[q.id] = n;
          }
          if (i < Q.length - 1) { i++; renderQ(); } else result();
        });
      }
      function evaluate() {
        var c = cap(), over = A.thu_nhap > c, items = [], lv = 'co-the-du';
        if (A.nha_o === 'da-huong-ho-tro' || A.nha_o === 'co-nha-du-rong') lv = 'co-the-chua-du';
        else if (over) lv = A.doi_tuong === 'uu-tien' ? 'can-xem-lai' : 'co-the-chua-du';
        else if (A.doi_tuong === 'khac') lv = 'can-xem-lai';
        else if (A.cu_tru === 'khong') lv = 'can-xem-lai';
        items.push(A.doi_tuong === 'khac' ? { s: 'mid', i: 'user', t: 'Đối tượng', d: 'Nhóm đối tượng chưa rõ, cần nhân viên xác nhận.' } : { s: 'ok', i: 'user', t: 'Đối tượng', d: 'Thuộc nhóm: ' + label('doi_tuong', A.doi_tuong) + '.' });
        if (over) items.push(A.doi_tuong === 'uu-tien' ? { s: 'mid', i: 'wallet', t: 'Thu nhập', d: 'Thu nhập ' + A.thu_nhap + ' triệu vượt mức ' + c + ' triệu, nhưng nhóm ưu tiên không áp dụng điều kiện thu nhập như nhóm khác nên cần xem lại.' } : { s: 'low', i: 'wallet', t: 'Thu nhập', d: 'Thu nhập ' + A.thu_nhap + ' triệu/tháng vượt mức trần ' + c + ' triệu (' + (A.hon_nhan === 'ket-hon' ? 'đã kết hôn' : 'độc thân') + ').' });
        else items.push({ s: 'ok', i: 'wallet', t: 'Thu nhập', d: 'Thu nhập ' + A.thu_nhap + ' triệu/tháng không vượt mức trần ' + c + ' triệu.' });
        if (A.nha_o === 'da-huong-ho-tro' || A.nha_o === 'co-nha-du-rong') items.push({ s: 'low', i: 'home', t: 'Nhà ở', d: 'Điều kiện về nhà ở: ' + label('nha_o', A.nha_o) + '.' });
        else if (A.nha_o === 'co-nha-dien-tich-thap') items.push({ s: 'ok', i: 'home', t: 'Nhà ở', d: 'Có nhà nhưng diện tích bình quân dưới ' + R.dien_tich_binh_quan_toi_da_m2 + ' m² sàn/người; cần giấy tờ chứng minh.' });
        else items.push({ s: 'ok', i: 'home', t: 'Nhà ở', d: 'Chưa có nhà ở theo thông tin bạn nhập.' });
        items.push(A.cu_tru === 'khong' ? { s: 'mid', i: 'pin', t: 'Cư trú', d: 'Chưa chắc có đăng ký thường trú/tạm trú tại nơi có dự án; điều kiện cư trú theo từng dự án, cần xác nhận.' } : { s: 'ok', i: 'pin', t: 'Cư trú', d: 'Có đăng ký thường trú hoặc tạm trú tại Khánh Hòa.' });
        return { lv: lv, items: items, cap: c, over: over };
      }
      function result() {
        var ev = evaluate(), cls = { 'co-the-du': 'ok', 'can-xem-lai': 'mid', 'co-the-chua-du': 'low' }[ev.lv], x = { ok: '83.3%', mid: '50%', low: '16.7%' }[cls];
        var title = { 'co-the-du': 'Có thể đủ điều kiện (sơ bộ)', 'can-xem-lai': 'Cần xem lại một vài điểm', 'co-the-chua-du': 'Có thể chưa đủ điều kiện (sơ bộ)' }[ev.lv];
        var tag = { ok: 'Phù hợp', mid: 'Cần xem lại', low: 'Có thể chưa đạt' }, ic = { ok: 'check', mid: 'alert', low: 'cross' };
        var scale = Math.max(ev.cap * 1.6, A.thu_nhap * 1.15), v = Math.min(1, A.thu_nhap / scale);
        root.innerHTML = '<div class="q-card"><div class="res-head ' + cls + '">' + ico(ic[cls]) + '<div><h2 id="rh" tabindex="-1">' + title + '</h2><p>' + esc(R.nhan_xet[ev.lv]) + '</p></div></div>' +
          '<h3>Thang kết quả (minh họa)</h3><div class="gauge" role="img" aria-label="Thang kết quả: ' + title + '"><div class="g-track"><span class="g-z low">Có thể chưa đủ</span><span class="g-z mid">Cần xem lại</span><span class="g-z ok">Có thể đủ</span></div><i class="g-pin" style="--x:' + x + '"></i></div>' +
          '<h3>Thu nhập so với mức trần đang dùng</h3><div class="meter"><div class="m-track" role="img" aria-label="Thu nhập ' + A.thu_nhap + ' triệu, mức trần ' + ev.cap + ' triệu"><div class="m-fill' + (ev.over ? ' over' : '') + '" style="--v:' + (v * 100).toFixed(1) + '%"></div><div class="m-cap" style="--c:' + (ev.cap / scale * 100).toFixed(1) + '%"></div></div><div class="m-lab"><span>0</span><span>Thu nhập của bạn: ' + A.thu_nhap + ' triệu</span><span>Mức trần: ' + ev.cap + ' triệu</span></div></div>' +
          '<h3>Từng điều kiện</h3><ul class="crit">' + ev.items.map(function (it) { return '<li class="' + it.s + '">' + ico(it.i) + '<div><span class="st">' + it.t + ': ' + tag[it.s] + '</span><br>' + esc(it.d) + '</div></li>'; }).join('') + '</ul>' +
          '<div class="form-card"><h3 style="margin-top:0">Để nhân viên xác nhận, hãy để lại số điện thoại</h3><div id="res-form"></div></div>' +
          '<div class="q-nav"><button type="button" class="btn btn-ghost" id="redo">Làm lại từ đầu</button><a class="btn btn-ghost" href="quy-trinh.html">Xem quy trình và hồ sơ</a></div>' +
          '<h3 style="margin-top:1.4rem">Lưu ý</h3><ul>' + dk.luu_y.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
          '<div class="verify-box"><strong>Cần xác minh</strong> (điểm chưa chắc chắn của công cụ này):<ul>' + dk.can_xac_minh.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div></div>';
        $('#rh').focus();
        leadForm($('#res-form'), { projects: r[1].du_an, source: 'kiem-tra-dieu-kien', label: 'Gửi, nhờ nhân viên xác nhận', extra: function () { return { ket_qua_so_bo: ev.lv, tra_loi: JSON.parse(JSON.stringify(A)) }; } });
        $('#redo').addEventListener('click', function () { A = {}; i = 0; renderQ(); });
      }
      renderQ();
      root.removeAttribute('aria-busy');
    });
  };

  P.quytrinh = function () {
    return Promise.all([load('quy-trinh'), load('dieu-kien')]).then(function (r) {
      var qt = r[0], dk = r[1];
      $('#flow-main').innerHTML = flowHTML(qt.cac_buoc, false);
      var aud = dk.cau_hoi.filter(function (q) { return q.id === 'doi_tuong'; })[0].lua_chon.filter(function (o) { return qt.ho_so_theo_doi_tuong[o.gia_tri]; });
      var cur = aud[0].gia_tri, seg = $('#aud'), list = $('#checklist-list');
      seg.innerHTML = '<legend class="sr-only">Chọn đối tượng của bạn</legend>' + aud.map(function (o, k) { return '<label><input type="radio" name="aud" value="' + esc(o.gia_tri) + '"' + (k === 0 ? ' checked' : '') + '><span>' + esc(o.nhan.split(',')[0].split('...')[0]) + '</span></label>'; }).join('');
      function items() { return qt.ho_so_chung.concat([{ muc: 'Giấy tờ theo đối tượng', ghi_chu: qt.ho_so_theo_doi_tuong[cur] }]); }
      function audLabel() { return aud.filter(function (o) { return o.gia_tri === cur; })[0].nhan; }
      function draw() {
        var its = items(), st = readJSON('checklist:' + cur, []);
        list.innerHTML = its.map(function (it, k) { return '<li><label><input type="checkbox" data-k="' + k + '"' + (st.indexOf(k) > -1 ? ' checked' : '') + '><span>' + esc(it.muc) + '<span class="note">' + val(it.ghi_chu) + '</span></span></label></li>'; }).join('');
        $('#print-aud').textContent = audLabel(); $('#print-date').textContent = new Date().toLocaleDateString('vi-VN');
        count();
      }
      function count() {
        var n = $$('input:checked', list).length, t = items().length;
        $('#prog-t').textContent = 'Đã chuẩn bị ' + n + '/' + t + ' mục'; $('#prog-b').style.transform = 'scaleX(' + (n / t) + ')';
      }
      seg.addEventListener('change', function (e) { cur = e.target.value; draw(); });
      list.addEventListener('change', function () { writeJSON('checklist:' + cur, $$('input:checked', list).map(function (x) { return +x.getAttribute('data-k'); })); count(); });
      $('#btn-print').addEventListener('click', function () { window.print(); });
      $('#btn-dl').addEventListener('click', function () {
        var st = readJSON('checklist:' + cur, []);
        var txt = 'CHECKLIST HỒ SƠ NHÀ Ở XÃ HỘI - ' + audLabel() + '\nNgày lập: ' + new Date().toLocaleDateString('vi-VN') + '\n\n' +
          items().map(function (it, k) { return (st.indexOf(k) > -1 ? '[x] ' : '[ ] ') + it.muc + (it.ghi_chu ? '\n    ' + it.ghi_chu : ''); }).join('\n') + '\n\nLỗi thường gặp:\n' + qt.loi_thuong_gap.map(function (x) { return '- ' + x; }).join('\n') + '\n\n' + CO.mien_tru + '\n';
        var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain;charset=utf-8' })); a.download = 'checklist-ho-so-noxh.txt';
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
      });
      draw();
      $('#errors').innerHTML = qt.loi_thuong_gap.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
      $('#verify').innerHTML = '<p><strong>Cần xác minh</strong></p><ul>' + qt.can_xac_minh.map(function (x) { var u = x.split(': ').pop(); return '<li>' + (/^https?:/.test(u) ? esc(x.split(': ')[0]) + ': <a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(u) + '</a>' : esc(x)) + '</li>'; }).join('') + '</ul>';
      $('#src').innerHTML = qt.nguon.map(function (u) { return '<li><a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(u) + '<span class="sr-only"> (mở tab mới)</span></a></li>'; }).join('');
      $('#qt-date').textContent = 'Dữ liệu cập nhật ngày ' + fmtDate(qt.cap_nhat) + '. Bản nháp từ Nghị định 100/2024/NĐ-CP (Điều 38) đã sửa bởi NĐ 54/2026, qua Cổng TTĐT Chính phủ và VietnamPlus; cần đối chiếu văn bản gốc.';
    });
  };

  P.tintuc = function () {
    return load('tin-tuc').then(function (d) {
      var id = new URLSearchParams(location.search).get('id'), host = $('#news-host');
      var tin = d.tin_tuc.slice().sort(function (a, b) { return a.ngay < b.ngay ? 1 : -1; });
      var a = tin.filter(function (t) { return t.id === id; })[0];
      function src(s) { return /^https?:/.test(s) ? '<a href="' + esc(s) + '" target="_blank" rel="noopener">' + esc(s) + '<span class="sr-only"> (mở tab mới)</span></a>' : esc(s); }
      if (id && a) {
        document.title = a.tieu_de + ' | ' + CO.ten; setCrumb(a.tieu_de);
        $('#page-h1').textContent = a.tieu_de; $('#page-sub').textContent = fmtDate(a.ngay) + ' · ' + a.chuyen_muc;
        host.innerHTML = '<article class="sec"><p class="small muted"><span class="tag tag-info">' + esc(a.chuyen_muc) + '</span> ' + fmtDate(a.ngay) + ' <span class="tag tag-sample">Bài mẫu</span></p><p class="lead"><strong>' + esc(a.tom_tat) + '</strong></p><p>' + esc(a.noi_dung) + '</p><p class="small muted">Nguồn: ' + src(a.nguon) + '</p><p class="disclaimer">' + esc(CO.mien_tru) + '</p><p><a href="tin-tuc.html">&larr; Tất cả tin tức</a></p></article>';
        return;
      }
      host.innerHTML = (id ? '<div class="note-box">Không tìm thấy bài viết. Dưới đây là các bài hiện có.</div>' : '') + '<section class="sec"><h2 class="sec-title">Tin mới nhất</h2>' + newsItems(tin, tin.length, true) + '<p class="small muted">Các bài là bài mẫu tóm tắt từ nguồn báo chí; chủ công ty biên tập lại trước khi đăng.</p></section>' +
        '<section class="sec"><h2 class="sec-title">Bảng tổng hợp tin</h2><div class="tbl-wrap" tabindex="0" role="region" aria-label="Bảng tin tức"><table class="tbl-min"><thead><tr><th scope="col">Ngày</th><th scope="col">Chuyên mục</th><th scope="col">Tiêu đề</th><th scope="col">Nguồn</th></tr></thead><tbody>' + tin.map(function (t) { return '<tr><td>' + fmtDate(t.ngay) + '</td><td>' + esc(t.chuyen_muc) + '</td><td><a href="tin-tuc.html?id=' + encodeURIComponent(t.id) + '">' + esc(t.tieu_de) + '</a></td><td>' + src(t.nguon) + '</td></tr>'; }).join('') + '</tbody></table></div></section>';
    });
  };

  P.faq = function () {
    return Promise.all([load('faq'), load('du-an')]).then(function (r) {
      var list = r[0].faq, host = $('#faq-list'), q = $('#faq-q');
      function render() {
        var k = q.value.trim().toLowerCase();
        var rs = list.filter(function (f) { return !k || (f.hoi + ' ' + f.dap).toLowerCase().indexOf(k) > -1; });
        host.innerHTML = rs.length ? rs.map(function (f) { return '<details class="acc"><summary>' + esc(f.hoi) + '</summary><div class="acc-body"><p>' + esc(f.dap) + '</p></div></details>'; }).join('') : '<div class="card"><p>Không có câu hỏi khớp từ khóa. Hãy để lại số điện thoại bên dưới để nhân viên trả lời.</p></div>';
        $('#faq-n').textContent = rs.length + ' câu hỏi';
      }
      q.addEventListener('input', render); render();
      $('#faq-note').textContent = 'Bản nháp: các câu liên quan pháp lý cần được chủ công ty duyệt.';
      leadForm($('#faq-form'), { projects: r[1].du_an, source: 'faq', note: true });
    });
  };

  P.gioithieu = function () {
    return load('du-an').then(function (d) {
      $('#about-text').textContent = CO.gioi_thieu;
      $('#pledges').innerHTML = CO.cam_ket.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('');
      $('#licence').textContent = CO.giay_phep;
      $('#team').innerHTML = CO.doi_ngu.map(function (m) { return '<div class="card"><div class="avatar" aria-hidden="true">' + esc(m.ten.charAt(0)) + '</div><h3>' + esc(m.ten) + '</h3><p><strong>' + esc(m.chuc_vu) + '</strong></p><p>' + esc(m.mo_ta) + '</p></div>'; }).join('');
      leadForm($('#about-form'), { projects: d.du_an, source: 'gioi-thieu' });
    });
  };

  P.lienhe = function () {
    return load('du-an').then(function (d) {
      var tel = 'tel:' + CO.hotline.replace(/\D/g, '');
      $('#contact-info').innerHTML = '<tr><th scope="row">Hotline</th><td><a href="' + tel + '">' + esc(CO.hotline) + '</a></td></tr><tr><th scope="row">Zalo</th><td><a href="' + esc(CO.zalo_link) + '" target="_blank" rel="noopener">' + esc(CO.zalo) + '<span class="sr-only"> (mở tab mới)</span></a></td></tr><tr><th scope="row">Email</th><td><a href="mailto:' + esc(CO.email) + '">' + esc(CO.email) + '</a></td></tr><tr><th scope="row">Giờ làm việc</th><td>' + esc(CO.gio_lam_viec) + '</td></tr>';
      $('#mapbox').innerHTML = '<div class="addr">' + ico('pin') + '<p style="margin:0"><strong>Địa chỉ văn phòng</strong><br>' + esc(CO.dia_chi) + '<br><span class="muted small">Khu vực: ' + esc(CO.ban_do) + '. Không nhúng bản đồ bên ngoài.</span></p></div>';
      leadForm($('#contact-form'), { projects: d.du_an, source: 'lien-he', note: true });
    });
  };

  P.chinhsach = function () {
    $('#privacy').textContent = CO.bao_mat; $('#disc').textContent = CO.mien_tru;
    $('#purge').addEventListener('click', function () {
      if (!window.confirm('Xóa toàn bộ dữ liệu mà website đã lưu trên trình duyệt này (thông tin đã gửi, danh sách so sánh, checklist)? Thao tác không hoàn tác được.')) return;
      ['leads', 'compare'].forEach(function (k) { try { localStorage.removeItem(k); } catch (e) { /* bỏ qua */ } });
      Object.keys(localStorage).forEach(function (k) { if (k.indexOf('checklist:') === 0) localStorage.removeItem(k); });
      $('#purge-msg').textContent = 'Đã xóa dữ liệu lưu trên trình duyệt này.';
    });
    $('#purge-n').textContent = readJSON('leads', []).length;
    return Promise.resolve();
  };

  /* ===== Khởi động ===== */
  function fail(err) {
    var m = $('#main'); if (!m) return;
    m.innerHTML = '<div class="container page-msg"><div class="card"><h1>Chưa tải được dữ liệu</h1><p>Website cần đọc các tệp dữ liệu trong thư mục content nên phải được mở qua máy chủ web (không mở trực tiếp tệp .html). Chi tiết: ' + esc(err && err.message) + '</p></div></div>';
  }
  function init() {
    load('cong-ty').then(function (c) {
      CO = c;
      buildHeader(); buildFooter(); buildQuickbar(); buildChat();
      if (page !== 'home') setCrumb();
      var skip = page === 'home' ? ['news'] : page === 'duan' ? ['proj'] : [];
      return Promise.resolve(P[page] ? P[page]() : null).then(function () {
        $$('[data-mien-tru]').forEach(function (e) { e.textContent = CO.mien_tru; });
        return buildSidebar(skip);
      }).then(function () { observe(); initReadbar(); });
    }).catch(fail);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
