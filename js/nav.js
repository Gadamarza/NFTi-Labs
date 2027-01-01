(function () {
  var groups = [
    {
      title: 'Products',
      items: [
        { label: 'Overview', desc: 'The product set, from application through the loan lifecycle.', short: 'The product set, from application through the loan.', view: 'products', href: '/?view=products' },
        { label: 'LAS', desc: 'Loan Application System. Capture, review, consent, and the sealed handoff.', short: 'How borrowers apply once and get verified', href: '/products/las/' },
        { label: 'LOS', desc: 'Loan Origination System. One shared file from receipt through closing.', short: 'One shared file from receipt through closing', href: '/products/los/' },
        { label: 'Rocky', desc: 'The agentic assistant that works every file.', short: 'The assistant that works every loan file', href: '/products/rocky/' }
      ]
    },
    {
      title: 'Platform',
      items: [
        { label: 'How it works', desc: 'How the borrower credential and the loan path fit together.', short: 'How the credential and the loan path fit together', href: '/how-it-works/' },
        { label: 'Tokenize', desc: 'What tokenization unlocks for the loan and the property.', short: 'What gets tokenized and why it matters', href: '/tokenize/' },
        { label: 'Security & audit trail', desc: 'Private records, with a hash only on the public chain.', short: 'Private records, with a hash only on the public chain', href: '/security/' }
      ]
    },
    {
      title: 'Company',
      items: [
        { label: 'For lenders', desc: 'How lenders use the application and origination systems.', short: 'How lenders use the application and origination systems', href: '/lenders/' },
        { label: 'About', desc: 'Who NFTi Labs is and what the company builds.', short: 'Who NFTi Labs is and who founded it', href: '/about/' },
        { label: 'Contact', desc: 'Request a brief from the team.', short: 'Request a brief from the team', href: '/#contact', contact: true }
      ]
    }
  ];

  var onHome = !!document.getElementById('home-view');
  var sheet = document.getElementById('nav-sheet');
  var burger = document.getElementById('nav-burger');
  var lastFocus = null;

  function itemHref(item) {
    if (item.contact && onHome) return '#contact';
    if (item.view && onHome) return '#';
    return item.href;
  }

  function linkHtml(item, home) {
    var view = item.view && onHome ? ' data-view-link="' + item.view + '"' : '';
    var cls = home ? 'nav-home' : 'nav-item';
    var short = item.short ? '<span class="nav-desc-desktop">' + item.short + '</span>' : '';
    var icon = home ? '<svg class="nav-home-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 11.2 L12 4.4 L20 11.2"/><path d="M6.4 10.2 V19.2 H17.6 V10.2"/></svg>' : '';
    return '<a class="' + cls + '" href="' + itemHref(item) + '"' + view + '><strong>' + icon + item.label + '</strong><span>' + item.desc + '</span>' + short + '</a>';
  }

  function mobileMenu() {
    return window.matchMedia && window.matchMedia('(max-width: 979px)').matches;
  }

  function buildMenu() {
    if (!sheet) return;
    var html = '<div class="nav-sheet-top"><span class="brand-lockup">NFTi LABS</span><button class="nav-burger" id="nav-sheet-close" type="button">Close</button></div>';
    html += '<div class="nav-sheet-body">';
    html += linkHtml({ label: 'Home', desc: 'The NFTi Labs home page.', view: 'home', href: '/' }, true);
    html += '<div class="nav-columns">';
    groups.forEach(function (group, index) {
      var panelId = 'sheet-group-' + index;
      html += '<section class="nav-group" data-group="' + group.title + '">';
      html += '<h2 class="nav-group-title">' + group.title + '</h2>';
      html += '<button class="nav-group-toggle" type="button" aria-expanded="false" aria-controls="' + panelId + '"><span>' + group.title + '</span><i class="nav-chevron" aria-hidden="true"></i></button>';
      html += '<div class="nav-group-panel" id="' + panelId + '"><div class="nav-group-panel-inner">';
      group.items.forEach(function (item) { html += linkHtml(item, false); });
      html += '</div></div></section>';
    });
    html += '</div></div>';
    html += '<a class="sheet-cta" href="/investors/">Investors · request access</a>';
    sheet.innerHTML = html;
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-label', 'Site menu');
    sheet.setAttribute('aria-hidden', 'true');
  }

  function setGroupOpen(section, open) {
    if (!section) return;
    var button = section.querySelector('.nav-group-toggle');
    var panel = section.querySelector('.nav-group-panel');
    section.classList.toggle('is-open', open);
    if (button) button.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (panel) panel.setAttribute('aria-hidden', open || !mobileMenu() ? 'false' : 'true');
    if (open && mobileMenu() && window.NFTiDigitize && button) {
      window.NFTiDigitize.reveal(button.querySelector('span') || button);
    }
  }

  function openCurrentGroup() {
    if (!sheet || !mobileMenu()) return;
    var sections = Array.prototype.slice.call(sheet.querySelectorAll('.nav-group'));
    var current = null;
    sections.forEach(function (section) {
      if (!current && section.querySelector('a.is-active')) current = section;
    });
    sections.forEach(function (section) { setGroupOpen(section, section === current); });
  }

  function currentPath() {
    return (location.pathname || '/').replace(/\/index\.html$/, '/');
  }

  function markActive() {
    if (!sheet) return;
    var path = currentPath();
    var view = '';
    if (onHome) {
      var params = new URLSearchParams(location.search);
      view = params.get('view') || '';
      if (typeof activeView === 'string') view = activeView;
      if (!view) view = 'home';
    }
    sheet.querySelectorAll('a').forEach(function (link) {
      var active = false;
      var viewLink = link.getAttribute('data-view-link');
      if (viewLink) active = onHome && view === viewLink;
      else if (link.classList.contains('sheet-cta')) active = path.indexOf('/investors') === 0;
      else {
        var href = link.getAttribute('href') || '';
        if (href === '/' || href === '#') active = onHome && view === 'home' && link.classList.contains('nav-home');
        else if (href.charAt(0) === '/') {
          var target = href.split('?')[0].split('#')[0];
          active = target !== '/' && path.indexOf(target) === 0;
        }
      }
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }

  function focusables() {
    if (!sheet) return [];
    return Array.prototype.slice.call(sheet.querySelectorAll('a, button')).filter(function (el) {
      if (el.disabled || el.offsetParent === null) return false;
      var panel = el.closest('.nav-group-panel');
      if (panel && panel.getAttribute('aria-hidden') === 'true') return false;
      return true;
    });
  }

  function setSheet(open) {
    if (!sheet || !burger) return;
    sheet.classList.toggle('open', open);
    sheet.setAttribute('aria-hidden', open ? 'false' : 'true');
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) {
      lastFocus = document.activeElement;
      markActive();
      openCurrentGroup();
      var closeBtn = document.getElementById('nav-sheet-close');
      if (closeBtn) requestAnimationFrame(function () { closeBtn.focus(); });
    } else if (lastFocus && lastFocus.focus) {
      lastFocus.focus();
    }
  }

  function bindViewLinks() {
    if (typeof initViewNavigation === 'function') initViewNavigation();
  }

  buildMenu();
  bindViewLinks();
  markActive();

  var cta = document.querySelector('.nav-cta');
  if (cta && !cta.querySelector('.nav-cta-long')) {
    cta.innerHTML = '<span class="nav-cta-short">Investors</span><span class="nav-cta-long">Investors · request access</span>';
  }

  if (burger) burger.addEventListener('click', function () { setSheet(!sheet.classList.contains('open')); });
  if (sheet) {
    sheet.addEventListener('click', function (e) {
      if (e.target.closest('#nav-sheet-close')) setSheet(false);
      var toggle = e.target.closest('.nav-group-toggle');
      if (toggle && mobileMenu()) {
        var section = toggle.closest('.nav-group');
        var open = toggle.getAttribute('aria-expanded') !== 'true';
        sheet.querySelectorAll('.nav-group').forEach(function (group) {
          setGroupOpen(group, open && group === section);
        });
        return;
      }
      var link = e.target.closest('a');
      if (link) setSheet(false);
    });
  }

  document.addEventListener('keydown', function (e) {
    if (!sheet || !sheet.classList.contains('open')) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      setSheet(false);
      return;
    }
    var items = focusables();
    if (!items.length) return;
    var i = items.indexOf(document.activeElement);
    if (e.key === 'Tab') {
      if (e.shiftKey && (i <= 0)) {
        e.preventDefault();
        items[items.length - 1].focus();
      } else if (!e.shiftKey && i === items.length - 1) {
        e.preventDefault();
        items[0].focus();
      }
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      items[(i + 1 + items.length) % items.length].focus();
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      items[(i - 1 + items.length) % items.length].focus();
    }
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
        markActive();
        return;
      }
      if (tries++ < 80) setTimeout(wait, 100);
    })();
  }

  if (onHome) {
    var viewTries = 0;
    (function watchView() {
      markActive();
      if (viewTries++ < 40) setTimeout(watchView, 250);
    })();
    document.addEventListener('click', function () { setTimeout(markActive, 0); });
  }

  var coarseOnly = window.matchMedia && window.matchMedia('(pointer: coarse)').matches && !window.matchMedia('(pointer: fine)').matches;
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var idleTimer = null;
  var lastX = -1;
  var lastY = -1;
  var mouseSeen = false;

  function pinnedStoryActive() {
    var pin = document.querySelector('#las-pin, #los-pin, #orbit-pin, #tok-pin, #rocky-pin, #docs-pin');
    if (!pin) return false;
    var style = window.getComputedStyle(pin);
    if (style.position === 'static' || style.display === 'none') return false;
    var rect = pin.getBoundingClientRect();
    return rect.top <= 4 && rect.bottom >= window.innerHeight * 0.55;
  }

  function overSafeTarget(x, y) {
    if (sheet && sheet.classList.contains('open')) return true;
    var el = document.elementFromPoint(x, y);
    if (!el || !el.closest) return false;
    return !!el.closest('a, button, input, textarea, select, label, form, [role="button"], .nav-sheet, nav');
  }

  function showCursor() {
    document.documentElement.classList.remove('story-cursor-hidden');
  }

  function scheduleHide() {
    clearTimeout(idleTimer);
    if (reducedMotion || coarseOnly || !mouseSeen) return;
    idleTimer = setTimeout(function () {
      if (!pinnedStoryActive() || overSafeTarget(lastX, lastY)) {
        showCursor();
        return;
      }
      document.documentElement.classList.add('story-cursor-hidden');
    }, 1500);
  }

  if (!reducedMotion && !coarseOnly) {
    document.addEventListener('mousemove', function (e) {
      if (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return;
      mouseSeen = true;
      lastX = e.clientX;
      lastY = e.clientY;
      showCursor();
      scheduleHide();
    }, { passive: true });
    document.addEventListener('mouseover', function (e) {
      if (e.target && e.target.closest && e.target.closest('a, button, input, textarea, select, label, form, .nav-sheet, nav')) showCursor();
    });
    window.addEventListener('scroll', function () {
      if (!pinnedStoryActive()) showCursor();
    }, { passive: true });
  } else {
    showCursor();
  }
  if (window.matchMedia) {
    window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', function (e) {
      if (e.matches) {
        reducedMotion = true;
        clearTimeout(idleTimer);
        showCursor();
      }
    });
  }
})();
