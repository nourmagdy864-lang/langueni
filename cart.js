/* ============================================================
   مطبخ لينجويني — order flow (cart → WhatsApp)
   local only: no backend, no accounts, no payment
   ============================================================ */
(function () {
  'use strict';

  var WA = '201117746682';
  var STORE = 'linguini-cart-v1';
  var FORM = 'linguini-cart-form-v1';

  var items = [];          /* [{i,name,price,qty}] */
  var rows = [];           /* menu rows: [{name,price,el}] */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function money(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function total() {
    return items.reduce(function (s, it) { return s + it.price * it.qty; }, 0);
  }
  function hasWt() {
    return items.some(function (it) { return it.wt; });
  }
  function count() {
    return items.reduce(function (s, it) { return s + it.qty; }, 0);
  }
  function countLabel(n) {
    if (n === 1) return 'صنف واحد';
    if (n === 2) return 'صنفين';
    if (n >= 3 && n <= 10) return n + ' أصناف';
    return n + ' صنف';
  }
  function brand() {
    var w = $('.wm .w2');
    var f = $('.wm .w1');
    return ((f ? f.textContent.trim() : '') + ' ' + (w ? w.textContent.trim() : '')).trim();
  }

  /* ---------- storage ---------------------------------------- */
  function load() {
    try {
      var raw = localStorage.getItem(STORE);
      if (raw) {
        var a = JSON.parse(raw);
        if (Array.isArray(a)) items = a.filter(function (x) { return x && x.name && x.price >= 0 && x.qty > 0; });
      }
    } catch (e) { items = []; }
  }
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(items)); } catch (e) {}
  }
  function loadForm() {
    try {
      var raw = localStorage.getItem(FORM);
      return raw ? JSON.parse(raw) : {};
    } catch (e) { return {}; }
  }
  function saveForm(o) {
    try { localStorage.setItem(FORM, JSON.stringify(o)); } catch (e) {}
  }

  /* ---------- build menu controls ---------------------------- */
  function buildRows() {
    rows = [];
    $$('.it').forEach(function (el, i) {
      var nm = $('.nm', el), pr = $('.pr', el);
      if (!nm || !pr) return;
      var price = parseInt(pr.textContent.replace(/[^\d]/g, ''), 10) || 0;
      if (!price && !pr.classList.contains('wt')) return;
      var name = nm.textContent.trim();
      rows.push({ name: name, price: price, wt: !price, el: el });

      el.classList.add('has-qc');
      var qc = document.createElement('span');
      qc.className = 'qc';
      qc.setAttribute('data-i', i);
      qc.innerHTML =
        '<button class="add" type="button" aria-label="أضف ' + name + ' للسلة">+</button>' +
        '<span class="stp">' +
          '<button class="minus" type="button" aria-label="قلل ' + name + '">−</button>' +
          '<span class="qn" aria-live="polite">1</span>' +
          '<button class="plus" type="button" aria-label="زوّد ' + name + '">+</button>' +
        '</span>';
      el.appendChild(qc);
    });
    rows.forEach(function (r, i) { r.i = i; });
  }

  function find(i) {
    for (var k = 0; k < items.length; k++) if (items[k].i === i) return items[k];
    return null;
  }

  function add(i, n) {
    var r = rows[i];
    if (!r) return;
    var it = find(i);
    if (it) { it.qty = Math.min(99, it.qty + (n || 1)); }
    else { items.push({ i: i, name: r.name, price: r.price, wt: !!r.wt, qty: n || 1 }); }
    save(); paint();
  }
  function dec(i) {
    var it = find(i);
    if (!it) return;
    it.qty -= 1;
    if (it.qty <= 0) items = items.filter(function (x) { return x.i !== i; });
    save(); paint();
  }
  function removeAt(i) {
    items = items.filter(function (x) { return x.i !== i; });
    save(); paint();
  }

  /* ---------- header button + dock --------------------------- */
  var cartBtn, cartNum, dock, dockLabel, dockHTML;

  function paintHeader() {
    var n = count();
    if (cartNum) cartNum.textContent = n > 9 ? '9+' : String(n);
    if (cartBtn) {
      cartBtn.classList.toggle('has', n > 0);
      cartBtn.classList.remove('pop');
      void cartBtn.offsetWidth;
      cartBtn.classList.add('pop');
    }
  }

  function paintDock() {
    if (!dock || !dockLabel) return;
    var n = count();
    if (n > 0) {
      dock.classList.add('cart');
      dockLabel.innerHTML = 'السلة · <span class="dc">' + countLabel(items.length) +
        '</span> · ' + money(total()) + ' <i>ج</i>' + (hasWt() ? ' <span class="dwt">+ وزن</span>' : '');
    } else {
      dock.classList.remove('cart');
      dockLabel.innerHTML = 'اطلب على واتساب';
    }
  }

  /* ---------- row controls ----------------------------------- */
  function paintRows() {
    $$('.qc').forEach(function (qc) {
      var i = +qc.getAttribute('data-i');
      var it = find(i);
      qc.classList.toggle('on', !!it);
      if (it) { var n = $('.qn', qc); if (n) n.textContent = it.qty; }
    });
  }

  /* ---------- sheet ------------------------------------------ */
  var wrap, sheet, linesEl, totEl, ccount, form, hint;

  function lineHTML(it, k) {
    return '<div class="cline" data-i="' + it.i + '" style="transition-delay:' + (k * 34) + 'ms">' +
      '<p class="cn">' + it.name + '</p>' +
      '<span class="cl">' + (it.wt ? 'بالوزن' : money(it.price * it.qty) + ' <i>ج</i>') + '</span>' +
      '<p class="cu">' + (it.wt ? 'حسب الوزن' : money(it.price) + ' ج للصنف') +
        ' · <button class="cx" type="button" data-i="' + it.i + '">حذف</button></p>' +
      '<span class="cq">' +
        '<button class="minus" type="button" data-i="' + it.i + '" aria-label="قلل ' + it.name + '">−</button>' +
        '<span class="n">' + it.qty + '</span>' +
        '<button class="plus" type="button" data-i="' + it.i + '" aria-label="زوّد ' + it.name + '">+</button>' +
      '</span>' +
    '</div>';
  }

  function paintSheet() {
    if (!linesEl) return;
    var n = count();
    if (ccount) ccount.textContent = n ? countLabel(items.length) : 'فاضية';
    if (!items.length) {
      linesEl.innerHTML = '<div class="cempty"><b>السلة فاضية</b>' +
        'اختار أصنافك من المنيو واضغط + جنب أي صنف، وهتلاقيها هنا.</div>';
      if (totEl) totEl.style.display = 'none';
      if (form) form.style.display = 'none';
    } else {
      linesEl.innerHTML = items.map(lineHTML).join('');
      if (totEl) {
        totEl.style.display = '';
        $('.ctot b', totEl).innerHTML = money(total()) + ' <i>ج</i>';
      }
      if (form) form.style.display = '';
    }
    paintDock();
  }

  function paint() {
    paintHeader(); paintRows(); paintSheet();
  }

  function open() {
    if (!wrap) return;
    wrap.classList.add('open');
    wrap.removeAttribute('hidden');
    wrap.removeAttribute('aria-hidden');
    document.documentElement.style.overflow = 'hidden';
    paintSheet();
  }
  function close() {
    if (!wrap) return;
    wrap.classList.remove('open');
    document.documentElement.style.overflow = '';
  }

  /* ---------- form + WhatsApp -------------------------------- */
  function fld(k) { return form ? form.elements[k] : null; }

  function normPhone(v) {
    var d = String(v || '').replace(/\D/g, '');
    if (d.length > 11 && d.slice(0, 2) === '20') d = '0' + d.slice(2);
    return d.slice(0, 11);
  }

  function readForm() {
    var o = { name: '', phone: '', addr: '', note: '' };
    if (!form) return o;
    o.name = (fld('name').value || '').trim();
    o.phone = normPhone(fld('phone').value);
    o.addr = (fld('addr').value || '').trim();
    o.note = (fld('note').value || '').trim();
    return o;
  }

  function validate(o) {
    var bad = [];
    var nameOk = o.name.length >= 2;
    var phoneOk = /^01\d{9}$/.test(o.phone);
    var addrOk = o.addr.length >= 3;
    mark(fld('name'), nameOk);
    mark(fld('phone'), phoneOk);
    mark(fld('addr'), addrOk);
    if (!nameOk) bad.push(fld('name'));
    if (!phoneOk) bad.push(fld('phone'));
    if (!addrOk) bad.push(fld('addr'));
    return bad;
  }
  function mark(input, ok) {
    if (!input) return;
    input.classList.toggle('err', !ok);
    var f = input.closest('.fld');
    if (f) f.classList.toggle('bad', !ok);
  }

  function message(o) {
    var L = [];
    L.push('طلب جديد من موقع ' + brand());
    L.push('');
    L.push('الاسم: ' + o.name);
    L.push('الموبايل: ' + o.phone);
    L.push('العنوان / المنطقة: ' + o.addr);
    if (o.note) L.push('ملاحظات: ' + o.note);
    L.push('');
    L.push('الطلب:');
    items.forEach(function (it, k) {
      if (it.wt) {
        L.push((k + 1) + '. ⚖️ ' + it.name + ' — ' + it.qty + ' × حسب الوزن');
      } else {
        L.push((k + 1) + '. ' + it.name + ' — ' + it.qty + ' × ' + money(it.price) +
          ' = ' + money(it.price * it.qty) + ' ج');
      }
    });
    L.push('');
    L.push('الإجمالي: ' + money(total()) + ' ج');
    if (hasWt()) L.push('⚖️ = صنف بالوزن، سعره بيتحدد على الميزان، ومش داخل في الإجمالي.');
    L.push('');
    L.push('التوصيل بيختلف حسب المنطقة، وبنأكد الميعاد والتفاصيل هنا على واتساب.');
    return L.join('\n');
  }

  function submit(e) {
    e.preventDefault();
    if (!items.length) return;
    var o = readForm();
    var bad = validate(o);
    if (bad.length) {
      if (hint) hint.classList.add('on');
      bad[0].focus({ preventScroll: false });
      return;
    }
    if (hint) hint.classList.remove('on');
    fld('phone').value = o.phone;
    saveForm(o);
    var url = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(message(o));
    window.location.href = url;
  }

  /* ---------- wire ------------------------------------------- */
  function wire() {
    cartBtn = document.getElementById('cartBtn');
    cartNum = document.getElementById('cartNum');
    dock = $('.dock');
    var dockA = dock && $('.btn', dock);
    if (dockA) {
      dockHTML = dockA.innerHTML;
      dockA.innerHTML = '<span class="dlab">اطلب على واتساب</span>';
      dockLabel = $('.dlab', dockA);
      dockA.addEventListener('click', function (ev) {
        if (count() > 0) { ev.preventDefault(); open(); }
      });
    }
    if (cartBtn) cartBtn.addEventListener('click', open);

    wrap = $('.cwrap');
    if (wrap) {
      sheet = $('.csheet', wrap);
      linesEl = $('.clines', wrap);
      totEl = $('.ctot', wrap);
      ccount = $('.ccount', wrap);
      form = $('.cform', wrap);
      hint = $('.chint', wrap);

      $('.cback', wrap).addEventListener('click', close);
      $('.cclose', wrap).addEventListener('click', close);
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && wrap.classList.contains('open')) close();
      });

      linesEl.addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b) return;
        var i = +b.getAttribute('data-i');
        if (b.classList.contains('cx')) removeAt(i);
        else if (b.classList.contains('plus')) add(i, 1);
        else if (b.classList.contains('minus')) dec(i);
      });

      form.addEventListener('submit', submit);

      var draft = loadForm();
      ['name', 'phone', 'addr', 'note'].forEach(function (k) {
        var el = fld(k);
        if (draft[k]) el.value = draft[k];
        el.addEventListener('input', function () {
          if (k === 'phone') {
            var d = normPhone(el.value);
            if (d !== el.value) el.value = d;
          }
          mark(el, true);
          saveForm(readForm());
        });
      });

      var sub = $('.csubmit', wrap);
      if (sub) sub.addEventListener('click', function () {
        if (form.requestSubmit) form.requestSubmit();
        else submit({ preventDefault: function () {} });
      });
    }

    document.addEventListener('click', function (e) {
      var b = e.target.closest('.qc button');
      if (!b) return;
      var qc = b.closest('.qc');
      var i = +qc.getAttribute('data-i');
      if (b.classList.contains('add') || b.classList.contains('plus')) add(i, 1);
      else if (b.classList.contains('minus')) dec(i);
    });

    paint();
  }

  document.addEventListener('DOMContentLoaded', function () {
    load();
    buildRows();
    wire();
  });
})();
