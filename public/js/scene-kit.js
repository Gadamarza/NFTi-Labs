(function () {
  var stroke = 'fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"';
  var icons = {
    person: '<circle cx="24" cy="16" r="7" ' + stroke + '/><path d="M10 40c2-9 26-9 28 0" ' + stroke + '/>',
    closer: '<circle cx="24" cy="15" r="7" ' + stroke + '/><path d="M10 40c2-9 26-9 28 0" ' + stroke + '/><path d="M32 11h9v7h-9z" ' + stroke + '/>',
    house: '<path d="M8 24 L24 10 L40 24" ' + stroke + '/><path d="M13 22 V40 H35 V22" ' + stroke + '/><path d="M21 40 V30 H27 V40" ' + stroke + '/>',
    key: '<circle cx="16" cy="24" r="7" ' + stroke + '/><path d="M23 24 H40 M34 24 V31 M40 24 V29" ' + stroke + '/>',
    pen: '<path d="M12 36 L32 12 L38 18 L18 42 Z" ' + stroke + '/><path d="M12 36 L10 42 L18 42" ' + stroke + '/>',
    doc: '<path d="M14 6 H30 L38 14 V42 H14 Z" ' + stroke + '/><path d="M30 6 V14 H38" ' + stroke + '/><path d="M19 22 H33 M19 28 H33 M19 34 H28" ' + stroke + '/>',
    signature: '<path d="M8 30 C16 18, 22 36, 30 24 C34 18, 38 28, 42 22" ' + stroke + '/>',
    stamp: '<rect x="14" y="8" width="20" height="10" rx="2" ' + stroke + '/><path d="M18 18 V26 H30 V18" ' + stroke + '/><circle cx="24" cy="34" r="8" ' + stroke + '/>',
    shield: '<path d="M24 6 L40 12 V24 C40 34 24 42 24 42 C24 42 8 34 8 24 V12 Z" ' + stroke + '/>',
    coin: '<circle cx="24" cy="24" r="14" ' + stroke + '/><path d="M24 16 V32 M19 20 H27 M19 28 H27" ' + stroke + '/>',
    calendar: '<rect x="8" y="12" width="32" height="28" rx="3" ' + stroke + '/><path d="M8 20 H40 M16 8 V16 M32 8 V16" ' + stroke + '/>',
    chain: '<rect x="6" y="16" width="18" height="16" rx="8" ' + stroke + '/><rect x="24" y="16" width="18" height="16" rx="8" ' + stroke + '/>',
    block: '<rect x="10" y="10" width="28" height="28" rx="3" ' + stroke + '/><path d="M16 24 H32" ' + stroke + '/>',
    eye: '<path d="M6 24 C14 12, 34 12, 42 24 C34 36, 14 36, 6 24 Z" ' + stroke + '/><circle cx="24" cy="24" r="5" ' + stroke + '/>',
    folder: '<path d="M6 16 H18 L22 20 H42 V40 H6 Z" ' + stroke + '/>',
    gauge: '<path d="M10 32 A14 14 0 0 1 38 32" ' + stroke + '/><path d="M24 32 L32 22" ' + stroke + '/>',
    bank: '<path d="M8 20 L24 10 L40 20" ' + stroke + '/><path d="M12 20 V34 M24 20 V34 M36 20 V34 M8 38 H40" ' + stroke + '/>',
    scroll: '<path d="M14 10 H34 V38 H14 Z" ' + stroke + '/><path d="M18 18 H30 M18 24 H30 M18 30 H26" ' + stroke + '/>',
    check: '<path d="M12 25 L20 33 L36 15" ' + stroke + '/>',
    fingerprint: '<path d="M16 30c0-8 16-8 16 0 M14 26c2-12 18-12 20 0 M18 34c1-5 11-5 12 0 M24 18 v4" ' + stroke + '/>',
    lock: '<rect x="14" y="22" width="20" height="16" rx="2" ' + stroke + '/><path d="M18 22 v-5 a6 6 0 0 1 12 0 v5" ' + stroke + '/>',
    building: '<path d="M12 40 V14 H28 V40 M28 22 H36 V40 M16 20 H20 M16 26 H20 M16 32 H20 M31 28 H33 M31 34 H33" ' + stroke + '/>',
    wallet: '<rect x="10" y="16" width="28" height="20" rx="3" ' + stroke + '/><path d="M28 26 H38 V32 H28 Z" ' + stroke + '/>',
    database: '<ellipse cx="24" cy="14" rx="12" ry="5" ' + stroke + '/><path d="M12 14 V34 C12 38 36 38 36 34 V14 M12 24 C12 28 36 28 36 24" ' + stroke + '/>'
  };
  function icon(name, size) {
    var body = icons[name] || icons.doc;
    var px = size || 64;
    return '<svg class="scene-icon" viewBox="0 0 48 48" width="' + px + '" height="' + px + '" aria-hidden="true">' + body + '</svg>';
  }
  function mount(root) {
    if (!root) return;
    root.querySelectorAll('[data-icon]').forEach(function (node) {
      if (node.dataset.iconMounted === '1') return;
      node.dataset.iconMounted = '1';
      node.insertAdjacentHTML('afterbegin', icon(node.getAttribute('data-icon'), Number(node.getAttribute('data-icon-size') || 56)));
    });
  }
  function centerBox(L, fracW, fracH) {
    var w = L.w * (fracW || 0.78);
    var h = L.h * (fracH || 0.78);
    return { x: (L.w - w) / 2, y: (L.h - h) / 2, w: w, h: h };
  }
  function row(count, x, y, width, gap) {
    var item = (width - gap * (count - 1)) / count;
    var out = [];
    for (var i = 0; i < count; i++) out.push({ x: x + i * (item + gap), y: y, w: item });
    return out;
  }
  function column(count, x, y, height, gap) {
    var item = (height - gap * (count - 1)) / count;
    var out = [];
    for (var i = 0; i < count; i++) out.push({ x: x, y: y + i * (item + gap), h: item });
    return out;
  }
  function hubSpoke(hub, spokes) {
    return spokes.map(function (spoke) {
      return { from: hub, to: spoke };
    });
  }
  function curveAround(x1, y1, x2, y2, obstacle) {
    var top = obstacle ? obstacle.y - 28 : Math.min(y1, y2) - 36;
    var cx = (x1 + x2) / 2;
    return 'M' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' Q' + cx.toFixed(1) + ' ' + top.toFixed(1) + ' ' + x2.toFixed(1) + ' ' + y2.toFixed(1);
  }
  window.NFTiScene = {
    icon: icon,
    mount: mount,
    centerBox: centerBox,
    row: row,
    column: column,
    hubSpoke: hubSpoke,
    curveAround: curveAround
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { mount(document); });
  } else {
    mount(document);
  }
})();
