(function () {
  function closeDrops(except) {
    document.querySelectorAll('.nav-drop.open').forEach(function (drop) {
      if (drop !== except) {
        drop.classList.remove('open');
        var btn = drop.querySelector('button');
        if (btn) btn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  document.querySelectorAll('.nav-drop > button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var drop = btn.parentElement;
      var open = !drop.classList.contains('open');
      closeDrops(drop);
      drop.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    btn.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowDown') return;
      e.preventDefault();
      var drop = btn.parentElement;
      closeDrops(drop);
      drop.classList.add('open');
      btn.setAttribute('aria-expanded', 'true');
      var first = drop.querySelector('.nav-menu a');
      if (first) first.focus();
    });
  });

  document.querySelectorAll('.nav-menu').forEach(function (menu) {
    menu.addEventListener('keydown', function (e) {
      var links = Array.prototype.slice.call(menu.querySelectorAll('a'));
      var i = links.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        links[Math.min(links.length - 1, i + 1)].focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (i <= 0) {
          var btn = menu.parentElement.querySelector('button');
          if (btn) btn.focus();
        } else {
          links[i - 1].focus();
        }
      }
    });
  });

  var burger = document.getElementById('nav-burger');
  var sheet = document.getElementById('nav-sheet');
  var closeBtn = document.getElementById('nav-sheet-close');
  function setSheet(open) {
    if (!sheet || !burger) return;
    sheet.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.style.overflow = open ? 'hidden' : '';
    if (open && closeBtn) closeBtn.focus();
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeDrops();
      setSheet(false);
    }
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.nav-drop')) closeDrops();
  });

  if (burger) burger.addEventListener('click', function () { setSheet(!sheet.classList.contains('open')); });
  if (closeBtn) closeBtn.addEventListener('click', function () { setSheet(false); });
  if (sheet) {
    sheet.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () { setSheet(false); });
    });
  }

  document.querySelectorAll('.group-toggle').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var panel = document.getElementById(btn.getAttribute('aria-controls'));
      var open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (panel) panel.classList.toggle('open', open);
    });
  });

  var hash = (location.hash || '').replace(/^#/, '');
  var view = new URLSearchParams(location.search).get('view') || (hash === 'about' || hash === 'products' || hash === 'home' ? hash : '');
  if (view === 'products' || view === 'about' || view === 'home') {
    var tries = 0;
    (function wait() {
      var site = document.getElementById('site');
      var ready = site && site.style.display !== 'none' && typeof setActiveView === 'function';
      if (ready) {
        setActiveView(view);
        return;
      }
      if (tries++ < 80) setTimeout(wait, 100);
    })();
  }
})();
