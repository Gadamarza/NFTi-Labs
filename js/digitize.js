(function () {
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  var seen = typeof WeakSet === 'function' ? new WeakSet() : null;
  var seenList = [];

  function already(el) {
    if (seen) return seen.has(el);
    return seenList.indexOf(el) !== -1;
  }
  function mark(el) {
    if (seen) seen.add(el);
    else seenList.push(el);
  }

  function ensureOverlay(host) {
    var overlay = host.querySelector(':scope > .digitize-pixels');
    if (overlay) return overlay;
    overlay = document.createElement('span');
    overlay.className = 'digitize-pixels';
    overlay.setAttribute('aria-hidden', 'true');
    var cols = 12;
    var rows = 3;
    for (var y = 0; y < rows; y++) {
      for (var x = 0; x < cols; x++) {
        var px = document.createElement('span');
        px.className = 'digitize-px';
        px.style.left = ((x / (cols - 1)) * 100) + '%';
        px.style.top = ((y / (rows - 1)) * 100) + '%';
        overlay.appendChild(px);
      }
    }
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    host.appendChild(overlay);
    return overlay;
  }

  function burst(host, dir) {
    if (!host || reduced) return;
    var overlay = ensureOverlay(host);
    var pixels = overlay.querySelectorAll('.digitize-px');
    for (var i = 0; i < pixels.length; i++) {
      pixels[i].style.setProperty('--pl', Math.floor(Math.random() * 180) + 'ms');
      pixels[i].style.setProperty('--pd', (280 + Math.floor(Math.random() * 160)) + 'ms');
    }
    host.classList.remove('digitize-out', 'digitize-in');
    void host.offsetWidth;
    host.classList.add(dir === 'out' ? 'digitize-out' : 'digitize-in');
    setTimeout(function () { host.classList.remove('digitize-out', 'digitize-in'); }, 620);
  }

  function plainText(el) {
    return (el.getAttribute('data-digitize-text') || el.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function fadeOnly(el) {
    el.classList.add('digitize-fade');
    requestAnimationFrame(function () { el.classList.add('is-digitized'); });
  }

  function scramble(el) {
    if (!el || already(el)) return;
    if (el.closest('.las-story, .los-story, .orbit-story, .tok-story, .docs-story, .rocky-story, .product-node')) return;
    var text = plainText(el);
    if (!text || text.length > 72) return;
    mark(el);
    el.setAttribute('data-digitize-text', text);
    if (reduced) {
      fadeOnly(el);
      return;
    }
    burst(el, 'in');
    var start = performance.now();
    var duration = Math.max(400, Math.min(600, 360 + text.length * 8));
    el.classList.add('is-digitizing');
    function frame(now) {
      var t = Math.min(1, (now - start) / duration);
      var settled = Math.floor(t * text.length);
      var out = '';
      for (var i = 0; i < text.length; i++) {
        var ch = text.charAt(i);
        if (ch === ' ' || i < settled) out += ch;
        else out += glyphs.charAt(Math.floor(Math.random() * glyphs.length));
      }
      el.textContent = out;
      if (t < 1) requestAnimationFrame(frame);
      else {
        el.textContent = text;
        el.classList.remove('is-digitizing');
        el.classList.add('is-digitized');
      }
    }
    requestAnimationFrame(frame);
    setTimeout(function () {
      if (el.textContent !== text) el.textContent = text;
      el.classList.remove('is-digitizing');
      el.classList.add('is-digitized');
    }, duration + 80);
  }

  function watch(nodes) {
    if (!nodes.length) return;
    if (reduced || !('IntersectionObserver' in window)) {
      nodes.forEach(function (el) {
        if (reduced) fadeOnly(el);
        else scramble(el);
      });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        scramble(entry.target);
        io.unobserve(entry.target);
      });
    }, { threshold: 0.35, rootMargin: '0px 0px -6% 0px' });
    nodes.forEach(function (el) { io.observe(el); });
  }

  function collect() {
    var selector = [
      'h1.added-title',
      'h2.tok-h2',
      '#founder-heading',
      '.glow-card h3',
      '.reveal-step h3',
      '.audience-panel h3',
      '.tok-faq h3'
    ].join(',');
    return Array.prototype.slice.call(document.querySelectorAll(selector)).filter(function (el) {
      return !el.closest('.las-story, .los-story, .orbit-story, .tok-story, .docs-story, .rocky-story, .product-node');
    });
  }

  function setupFaq() {
    Array.prototype.forEach.call(document.querySelectorAll('.tok-faq .glow-card'), function (card, index) {
      if (card.dataset.faqReady === '1') return;
      var heading = card.querySelector('h3');
      var answer = card.querySelector('p');
      if (!heading || !answer) return;
      card.dataset.faqReady = '1';
      card.classList.add('faq-item');
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'faq-toggle';
      button.setAttribute('aria-expanded', index === 0 ? 'true' : 'false');
      button.appendChild(heading);
      var panel = document.createElement('div');
      panel.className = 'faq-panel';
      panel.appendChild(answer);
      card.insertBefore(button, card.firstChild);
      card.appendChild(panel);
      card.classList.toggle('is-open', index === 0);
      panel.hidden = index !== 0;
      button.addEventListener('click', function () {
        var open = button.getAttribute('aria-expanded') !== 'true';
        document.querySelectorAll('.tok-faq .faq-item').forEach(function (item) {
          var itemButton = item.querySelector('.faq-toggle');
          var itemPanel = item.querySelector('.faq-panel');
          var itemOpen = open && item === card;
          item.classList.toggle('is-open', itemOpen);
          if (itemButton) itemButton.setAttribute('aria-expanded', itemOpen ? 'true' : 'false');
          if (itemPanel) itemPanel.hidden = !itemOpen;
        });
        if (open) {
          burst(card, 'out');
          if (seen) seen.delete(heading);
          else seenList = seenList.filter(function (item) { return item !== heading; });
          scramble(heading);
        } else {
          burst(card, 'in');
        }
      });
    });
  }

  function setupStakeholders() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-audience-tab]'), function (tab) {
      tab.addEventListener('click', function () {
        var panel = document.querySelector('[data-audience-panel="' + tab.getAttribute('data-audience-tab') + '"]');
        var heading = panel && panel.querySelector('h3');
        if (!heading) return;
        if (seen) seen.delete(heading);
        scramble(heading);
      });
    });
  }

  function start() {
    setupFaq();
    setupStakeholders();
    watch(collect());
  }

  window.NFTiDigitize = { reveal: scramble, burst: burst };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
