(function () {
  /* ---------- Language ---------- */
  var I = window.MC_I18N, LS = 'mc-lang';
  function pickLang() {
    var saved = null;
    try { saved = localStorage.getItem(LS); } catch (e) {}
    if (saved && I.langs.indexOf(saved) > -1) return saved;
    var list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en'];
    for (var i = 0; i < list.length; i++) {
      var l = String(list[i]).toLowerCase();
      if (l.indexOf('zh') === 0) return /hant|tw|hk|mo/.test(l) ? 'zh-Hant' : 'zh-Hans';
      var base = l.split('-')[0];
      if (['en', 'ja', 'ko', 'es', 'pt'].indexOf(base) > -1) return base;
    }
    return 'en';
  }
  function applyLang(lang) {
    var n = I.langs.indexOf(lang); if (n < 0) { lang = 'en'; n = 0; }
    var t = function (k) { var v = I.t[k]; return v ? (v[n] || v[0]) : null; };
    document.documentElement.lang = I.htmlLang[lang];
    document.querySelectorAll('[data-i18n]').forEach(function (el) { var v = t(el.getAttribute('data-i18n')); if (v != null) el.textContent = v; });
    document.querySelectorAll('[data-i18n-aria]').forEach(function (el) { var v = t(el.getAttribute('data-i18n-aria')); if (v != null) el.setAttribute('aria-label', v); });
    document.querySelectorAll('[data-i18n-html]').forEach(function (el) { var v = t(el.getAttribute('data-i18n-html')); if (v != null) el.innerHTML = v; });
    // Show the other name next to the tagline when the local name differs from the English one
    document.querySelectorAll('[data-alt]').forEach(function (el) {
      var key = el.getAttribute('data-alt'), local = t('name.' + key), en = I.t['name.' + key][0];
      el.textContent = local === en ? '' : (key === 'picki' ? local : en) + ' · ';
    });
    var time = document.querySelector('.site-footer time');
    if (time && window.Intl) {
      try { time.textContent = new Intl.DateTimeFormat(I.htmlLang[lang], { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(time.getAttribute('datetime') + 'T12:00:00')); } catch (e) {}
    }
    document.querySelectorAll('[data-carousel]').forEach(function (root) {
      var caps = root.querySelectorAll('.slide figcaption strong');
      root.querySelectorAll('.dots button').forEach(function (b, i) { if (caps[i]) b.setAttribute('aria-label', caps[i].textContent); });
    });
    document.querySelectorAll('[data-l10n-art]').forEach(function (img) {
      img.src = img.getAttribute('data-l10n-art') + (lang === 'en' ? '' : '.' + lang) + '.svg';
    });
    document.querySelectorAll('[data-thing-privacy], [data-thing-legal], [data-center-legal]').forEach(function (link) {
      var localePath = lang === 'zh-Hant' || lang === 'zh-Hans' ? 'zh/' : (lang === 'ja' ? 'ja/' : '');
      var centerPage = link.getAttribute('data-center-legal');
      if (centerPage) {
        link.href = '/center-keep/' + localePath + centerPage;
        return;
      }
      link.href = '/thing-keep/' + localePath + (link.getAttribute('data-thing-legal') || 'privacy');
    });
    var sel = document.getElementById('lang-select'); if (sel) sel.value = lang;
  }
  if (I) {
    var sel = document.getElementById('lang-select');
    if (sel) {
      I.langs.forEach(function (l) { var o = document.createElement('option'); o.value = l; o.textContent = I.names[l]; sel.appendChild(o); });
      sel.addEventListener('change', function () { try { localStorage.setItem(LS, sel.value); } catch (e) {} applyLang(sel.value); });
    }
    applyLang(pickLang());
  }

  document.querySelector('.theme-toggle').addEventListener('click', function () {
    var theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('mc-theme', theme); } catch (e) {}
  });
  document.querySelectorAll('[data-carousel]').forEach(function (root, group) {
    var slides = Array.from(root.querySelectorAll('.slide'));
    var controls = root.querySelector('.dots');
    var buttons = [];
    var current = 0, timer = null, visible = false;
    var focused = false, touching = false;
    var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    var paused = motion.matches;
    var toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'carousel-playback';
    function updatePlaybackLabel() {
      var key = paused ? 'carousel.play' : 'carousel.pause';
      toggle.setAttribute('data-i18n', key);
      var lang = I ? I.langs.indexOf(document.documentElement.lang) : -1;
      toggle.textContent = I && I.t[key] ? I.t[key][Math.max(0, lang)] : (paused ? 'Play slideshow' : 'Pause slideshow');
    }
    function schedule() {
      clearTimeout(timer);
      timer = null;
      var playing = visible && !paused && !focused && !touching && !document.hidden;
      root.setAttribute('data-playing', String(playing));
      if (playing) timer = setTimeout(function () { show((current + 1) % slides.length); }, 4000);
    }
    toggle.addEventListener('click', function () {
      paused = !paused;
      if (!paused) focused = false;
      updatePlaybackLabel();
      schedule();
    });
    root.appendChild(toggle);
    updatePlaybackLabel();
    // Pointer selection restarts autoplay; only keyboard focus pauses it.
    root.addEventListener('focusin', function (event) {
      focused = event.target.matches(':focus-visible');
      schedule();
    });
    root.addEventListener('focusout', function (event) {
      if (!root.contains(event.relatedTarget)) { focused = false; schedule(); }
    });
    document.addEventListener('visibilitychange', schedule);
    motion.addEventListener('change', function (event) {
      if (event.matches) { paused = true; updatePlaybackLabel(); schedule(); }
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        schedule();
      }, { threshold: 0.3 }).observe(root);
    } else { visible = true; }

    function show(index) {
      current = index;
      slides.forEach(function (slide, i) {
        slide.hidden = i !== index;
        slide.classList.toggle('is-active', i === index);
        buttons[i].classList.toggle('is-active', i === index);
        buttons[i].setAttribute('aria-pressed', String(i === index));
      });
      schedule();
    }
    slides.forEach(function (slide, i) {
      slide.id = 'feature-' + group + '-' + i;
      var title = slide.querySelector('figcaption strong');
      var button = document.createElement('button');
      button.type = 'button';
      button.textContent = title.textContent;
      button.setAttribute('data-i18n', title.getAttribute('data-i18n'));
      button.setAttribute('aria-controls', slide.id);
      button.addEventListener('click', function (event) {
        if (event.detail > 0) focused = false;
        show(i);
      });
      button.addEventListener('keydown', function (event) {
        focused = true; schedule();
        var next;
        if (event.key === 'ArrowRight') next = (i + 1) % slides.length;
        if (event.key === 'ArrowLeft') next = (i + slides.length - 1) % slides.length;
        if (event.key === 'Home') next = 0;
        if (event.key === 'End') next = slides.length - 1;
        if (next !== undefined) { event.preventDefault(); show(next); buttons[next].focus(); }
      });
      buttons.push(button);
      controls.appendChild(button);
    });
    var x = null, y = null;
    root.querySelector('.slides').addEventListener('touchstart', function (event) {
      touching = true; schedule();
      x = event.touches[0].clientX; y = event.touches[0].clientY;
    }, { passive: true });
    root.querySelector('.slides').addEventListener('touchend', function (event) {
      touching = false; schedule();
      if (x === null) return;
      var dx = event.changedTouches[0].clientX - x;
      var dy = event.changedTouches[0].clientY - y;
      x = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
        var current = slides.findIndex(function (slide) { return !slide.hidden; });
        show((current + (dx < 0 ? 1 : -1) + slides.length) % slides.length);
      }
    }, { passive: true });
    root.querySelector('.slides').addEventListener('touchcancel', function () { x = null; touching = false; schedule(); }, { passive: true });
    show(0);
  });
})();
