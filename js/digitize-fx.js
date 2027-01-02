(function () {
  var STYLE_ID = 'nfti-digitize-fx';

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '.pixel-overlay{position:absolute;inset:0;pointer-events:none;overflow:hidden;}',
      '.pixel-overlay .px{position:absolute;width:4px;height:4px;background:#2DA8FF;opacity:0;transform:translate3d(0,0,0);}',
      '.product-node:hover .tile-arrow .pixel-overlay .px{background:#39FF7A;}',
      '.px-burst-out .pixel-overlay .px,.tile-arrow.px-burst-out .pixel-overlay .px{animation:px-out var(--pd,.24s) cubic-bezier(.25,.7,.2,1) forwards;animation-delay:var(--pl,0ms);}',
      '.px-burst-in .pixel-overlay .px,.tile-arrow.px-burst-in .pixel-overlay .px{animation:px-in var(--pd,.24s) cubic-bezier(.25,.7,.2,1) forwards;animation-delay:var(--pl,0ms);}',
      '@keyframes px-out{0%{opacity:.95;transform:translate3d(0,0,0);}100%{opacity:0;transform:translate3d(0,1.5px,0) scale(.9);}}',
      '@keyframes px-in{0%{opacity:0;transform:translate3d(0,-2px,0);}45%{opacity:.92;transform:translate3d(0,0,0) scale(1);}100%{opacity:0;transform:translate3d(0,.8px,0) scale(.95);}}'
    ].join('');
    document.head.appendChild(style);
  }

  function mountPixels(host, cols, rows) {
    if (!host) return null;
    ensureStyle();
    var overlay = host.querySelector(':scope > .pixel-overlay');
    if (overlay) return overlay;
    overlay = document.createElement('span');
    overlay.className = 'pixel-overlay';
    cols = cols || 14;
    rows = rows || 4;
    for (var y = 0; y < rows; y++) {
      for (var x = 0; x < cols; x++) {
        var px = document.createElement('span');
        px.className = 'px';
        px.style.left = ((x / Math.max(1, cols - 1)) * 100) + '%';
        px.style.top = ((y / Math.max(1, rows - 1)) * 100) + '%';
        overlay.appendChild(px);
      }
    }
    host.appendChild(overlay);
    return overlay;
  }

  function randomize(host) {
    if (!host) return;
    Array.prototype.forEach.call(host.querySelectorAll('.px'), function (px) {
      px.style.setProperty('--pl', Math.floor(Math.random() * 220) + 'ms');
      px.style.setProperty('--pd', (360 + Math.floor(Math.random() * 220)) + 'ms');
    });
  }

  function burst(host, dir) {
    if (!host) return;
    mountPixels(host, host.classList.contains('tile-arrow') ? 14 : 8, host.classList.contains('tile-arrow') ? 4 : 3);
    randomize(host);
    host.classList.remove('px-burst-in', 'px-burst-out');
    void host.offsetWidth;
    host.classList.add(dir === 'in' ? 'px-burst-in' : 'px-burst-out');
    window.setTimeout(function () {
      host.classList.remove('px-burst-in', 'px-burst-out');
    }, 1150);
  }

  window.NFTiDigitize = {
    mountPixels: mountPixels,
    randomize: randomize,
    burst: burst
  };
})();
