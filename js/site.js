(function () {
  'use strict';

  var nav = document.querySelector('.site-nav');
  var toggle = document.querySelector('.nav-toggle');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  var cursor = document.getElementById('cursor-block');
  if (cursor && !window.matchMedia('(hover: none), (pointer: coarse)').matches) {
    if (!cursor.querySelector('.cube-back')) {
      var back = document.createElement('span');
      back.className = 'cube-part cube-back';
      cursor.appendChild(back);
      ['e1', 'e2', 'e3', 'e4'].forEach(function (name) {
        var edge = document.createElement('span');
        edge.className = 'cube-part cube-edge ' + name;
        cursor.appendChild(edge);
      });
    }
    var hoverSel = 'a, button, [role="button"], .geo-item, input, textarea, select, label';
    document.addEventListener('mousemove', function (e) {
      cursor.style.transform = 'translate3d(' + e.clientX + 'px,' + e.clientY + 'px,0)';
    }, { passive: true });
    document.addEventListener('mouseover', function (e) {
      if (e.target.closest(hoverSel)) cursor.classList.add('is-hover');
    });
    document.addEventListener('mouseout', function (e) {
      if (e.target.closest(hoverSel)) cursor.classList.remove('is-hover');
    });
  } else if (cursor) {
    cursor.style.display = 'none';
  }

  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('visible'); });
  }

  document.querySelectorAll('[data-audience-tab]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var id = btn.getAttribute('data-audience-tab');
      document.querySelectorAll('[data-audience-tab]').forEach(function (b) { b.classList.toggle('active', b === btn); });
      document.querySelectorAll('[data-audience-panel]').forEach(function (p) {
        p.classList.toggle('active', p.getAttribute('data-audience-panel') === id);
      });
    });
  });

  var panels = document.getElementById('mission');
  if (panels) {
    panels.querySelectorAll('.mv-panel').forEach(function (panel) {
      panel.addEventListener('click', function () {
        var name = panel.getAttribute('data-panel');
        panels.setAttribute('data-active', panels.getAttribute('data-active') === name ? 'none' : name);
      });
    });
  }

  var flaps = [
    { value: '$11,615', sub: 'Average cost to originate one mortgage, Q3 2026' },
    { value: '$2,900', sub: 'Average retail fulfillment cost per closed loan, vs. about $2,000 in 2021' },
    { value: '65%', sub: 'Of loan repurchases trace back to lost or duplicate documents' }
  ];
  var flapEl = document.getElementById('cost-flap');
  var flapSub = document.getElementById('cost-flap-sub');
  if (flapEl && flapSub) {
    var idx = 0;
    var paint = function (item) {
      flapEl.innerHTML = '';
      item.value.split('').forEach(function (ch) {
        var span = document.createElement('span');
        span.className = 'flap-char';
        span.textContent = ch;
        flapEl.appendChild(span);
      });
      flapSub.textContent = item.sub;
    };
    paint(flaps[0]);
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setInterval(function () {
        idx = (idx + 1) % flaps.length;
        paint(flaps[idx]);
      }, 4200);
    }
  }

  var pre = document.getElementById('preloader');
  if (pre) {
    var KEY = 'nfti_intro_seen';
    var skipBtn = document.getElementById('skip-intro');
    var site = document.getElementById('site');
    function showSite() {
      pre.style.display = 'none';
      if (site) site.style.display = 'block';
      if (skipBtn) skipBtn.hidden = true;
      try { localStorage.setItem(KEY, '1'); } catch (e) {}
    }
    var seen = false;
    try { seen = localStorage.getItem(KEY) === '1'; } catch (e) {}
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (seen || reduced) {
      showSite();
    } else {
      if (site) site.style.display = 'none';
      setTimeout(function () {
        if (pre.style.display !== 'none') showSite();
      }, 12000);
      if (skipBtn) skipBtn.hidden = false;
      var lines = [
        { tag: '[SYSTEM]', text: 'Preparing mortgage infrastructure...' },
        { tag: '[DATA]', text: 'Loading application to post-close record...' },
        { tag: '[AI]', text: 'Calibrating agentic workflows...' },
        { tag: '[STATUS]', text: 'System ready.' }
      ];
      var terminal = document.getElementById('terminal');
      var wrap = document.getElementById('btn-wrap');
      lines.forEach(function (line, i) {
        setTimeout(function () {
          if (!terminal || pre.style.display === 'none') return;
          var row = document.createElement('div');
          row.className = 'term-line active' + (i === lines.length - 1 ? ' line-ready' : '');
          row.innerHTML = '<span class="term-tag"></span> ';
          row.querySelector('.term-tag').textContent = line.tag;
          var content = document.createElement('span');
          row.appendChild(content);
          terminal.appendChild(row);
          var n = 0;
          (function type() {
            if (n < line.text.length) {
              content.textContent += line.text.charAt(n++);
              setTimeout(type, 28);
            } else if (i === lines.length - 1 && wrap) {
              setTimeout(function () { wrap.classList.add('visible'); }, 600);
            }
          })();
        }, i * 900);
      });
      var enter = document.getElementById('tokenize-btn');
      if (enter) enter.addEventListener('click', showSite);
      if (skipBtn) skipBtn.addEventListener('click', showSite);
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') showSite(); });
    }
  }
})();
