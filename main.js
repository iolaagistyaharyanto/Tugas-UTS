/* ==========================================================
   Safarku - main.js
   1) Menu mobile   2) Penanda halaman aktif   3) Lompat mulus
   4) Validasi form masuk (+ pengiriman ke server bila dikonfigurasi)
   ========================================================== */
(function () {
  'use strict';

  /* Konfigurasi: isi loginUrl dengan alamat API Anda, mis. '/api/masuk'.
     Boleh diatur dari halaman: <script>window.SAFARKU = { loginUrl: '/api/masuk' }</script> */
  var CONFIG = Object.assign({ loginUrl: '', afterLogin: 'index.html' }, window.SAFARKU || {});

  /* ---------- 1) Menu mobile ---------- */
  var header = document.querySelector('.hd');
  var menuBtn = document.querySelector('.menu-btn');

  function setMenu(open) {
    if (!header || !menuBtn) return;
    header.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
    menuBtn.innerHTML = open ? '&times;' : '&#9776;';
  }

  if (menuBtn && header) {
    menuBtn.addEventListener('click', function () {
      setMenu(!header.classList.contains('open'));
    });
    header.querySelectorAll('nav a').forEach(function (a) {
      a.addEventListener('click', function () { setMenu(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && header.classList.contains('open')) {
        setMenu(false);
        menuBtn.focus();
      }
    });
    document.addEventListener('click', function (e) {
      if (header.classList.contains('open') && !header.contains(e.target)) setMenu(false);
    });
    window.matchMedia('(min-width: 901px)').addEventListener('change', function (m) {
      if (m.matches) setMenu(false);
    });
  }

  /* ---------- 2) Penanda halaman aktif ---------- */
  var current = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  document.querySelectorAll('.hd nav a').forEach(function (a) {
    var href = a.getAttribute('href') || '';
    if (a.classList.contains('btn') || href.indexOf('#') !== -1) return;
    if (href.toLowerCase() === current) a.setAttribute('aria-current', 'page');
  });

  /* ---------- 3) Lompat mulus ke bagian halaman ---------- */
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (id.length < 2) return;
      var target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      var offset = header ? header.offsetHeight : 0;
      var top = target.getBoundingClientRect().top + window.pageYOffset - offset - 8;
      var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: top, behavior: reduce ? 'auto' : 'smooth' });
      if (history.pushState) history.pushState(null, '', id);
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    });
  });

  /* ---------- 4) Form masuk ---------- */
  var form = document.getElementById('form-login');
  if (!form) return;

  var hp = form.querySelector('#hp');
  var sandi = form.querySelector('#sandi');
  var errBox = document.getElementById('login-error');
  var submitBtn = form.querySelector('button[type="submit"]');

  function normalizePhone(v) {
    return String(v || '').replace(/[\s\-().]/g, '');
  }
  function validPhone(v) {
    // Nomor seluler Indonesia: 08xx..., 628xx..., atau +628xx...
    return /^(\+62|62|0)8[1-9][0-9]{7,11}$/.test(normalizePhone(v));
  }
  function mark(input, bad) {
    if (bad) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }
  function showError(msg, focusEl) {
    errBox.className = 'err';
    errBox.textContent = msg;
    if (focusEl) focusEl.focus();
  }
  function showInfo(msg) {
    errBox.className = 'err info';
    errBox.textContent = msg;
  }
  function clearError() {
    errBox.className = 'err';
    errBox.textContent = '';
    mark(hp, false);
    mark(sandi, false);
  }

  [hp, sandi].forEach(function (el) {
    el.addEventListener('input', function () {
      mark(el, false);
      if (errBox.textContent && !errBox.classList.contains('info')) clearError();
    });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    clearError();

    if (!hp.value.trim()) {
      mark(hp, true);
      return showError('Nomor HP belum diisi. Contoh: 081234567890.', hp);
    }
    if (!validPhone(hp.value)) {
      mark(hp, true);
      return showError('Nomor HP tidak valid. Gunakan nomor seluler Indonesia, contoh: 081234567890.', hp);
    }
    if (!sandi.value) {
      mark(sandi, true);
      return showError('Sandi belum diisi.', sandi);
    }
    if (sandi.value.length < 6) {
      mark(sandi, true);
      return showError('Sandi minimal 6 karakter.', sandi);
    }

    var payload = {
      peran: (form.querySelector('input[name="peran"]:checked') || {}).value || 'jemaah',
      hp: normalizePhone(hp.value),
      sandi: sandi.value,
      ingat: !!(form.querySelector('input[type="checkbox"]') || {}).checked
    };

    if (!CONFIG.loginUrl) {
      // Belum ada server: formulir hanya divalidasi.
      showInfo('Data sudah benar, tetapi formulir belum terhubung ke server. Isi SAFARKU.loginUrl untuk mengaktifkan masuk.');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Memproses...';

    fetch(CONFIG.loginUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(payload)
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          return { ok: res.ok, data: data };
        });
      })
      .then(function (r) {
        if (!r.ok) throw new Error(r.data.message || 'Nomor HP atau sandi tidak cocok. Periksa lalu coba lagi.');
        location.href = r.data.redirect || CONFIG.afterLogin;
      })
      .catch(function (err) {
        var offline = err instanceof TypeError;
        showError(offline ? 'Tidak dapat terhubung. Periksa koneksi internet Anda lalu coba lagi.' : err.message);
        submitBtn.disabled = false;
        submitBtn.textContent = 'Masuk';
      });
  });
})();
