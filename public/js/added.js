(function () {
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var coarsePointer = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  var mobileStory = coarsePointer || window.innerWidth < 900;
  var stackedStories = false;
  if (mobileStory) document.documentElement.classList.add('story-mobile');
  var stableViewport = { w: window.innerWidth, h: window.innerHeight };
  function viewportHeight() {
    return mobileStory ? stableViewport.h : window.innerHeight;
  }
  var lockedStoryScroll = {};
  function lockedScrollable(story, pin) {
    var key = story.id || 'story';
    var width = window.innerWidth;
    if (!lockedStoryScroll[key] || lockedStoryScroll[key].width !== width) {
      lockedStoryScroll[key] = {
        width: width,
        value: Math.max(1, story.offsetHeight - (pin ? pin.offsetHeight : viewportHeight()))
      };
    }
    return lockedStoryScroll[key].value;
  }
  function unlockStoryScroll() {
    lockedStoryScroll = {};
  }
  window.addEventListener('orientationchange', function () {
    setTimeout(unlockStoryScroll, 320);
  });
  function rafScroll(update) {
    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        update();
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    update();
  }
  function rememberViewport() {
    stableViewport.w = window.innerWidth;
    stableViewport.h = window.innerHeight;
  }
  var viewportCommitQueued = false;
  function ignoreToolbarResize() {
    var widthChanged = window.innerWidth !== stableViewport.w;
    if (!widthChanged && mobileStory) return true;
    if (!viewportCommitQueued) {
      viewportCommitQueued = true;
      requestAnimationFrame(function () {
        rememberViewport();
        viewportCommitQueued = false;
      });
    }
    return false;
  }
  window.addEventListener('orientationchange', function () {
    setTimeout(function () {
      rememberViewport();
    }, 300);
  });
  var steps = Array.prototype.slice.call(document.querySelectorAll('.reveal-step'));
  if (reduced || !('IntersectionObserver' in window)) {
    steps.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.28, rootMargin: '0px 0px -8% 0px' });
    steps.forEach(function (el) { io.observe(el); });
  }

  var canvas = document.getElementById('inv-field');
  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext('2d');
    var dots = [];
    var running = !reduced;
    function sizeField() {
      var rect = canvas.parentElement.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      canvas.style.width = rect.width + 'px';
      canvas.style.height = rect.height + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = rect.width < 700 ? 18 : 34;
      dots = [];
      for (var i = 0; i < count; i++) {
        dots.push({
          x: Math.random() * rect.width,
          y: Math.random() * rect.height,
          vx: (Math.random() - .5) * .18,
          vy: (Math.random() - .5) * .12,
          r: Math.random() * 1.3 + .4
        });
      }
    }
    function drawField() {
      var w = canvas.clientWidth;
      var h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < dots.length; i++) {
        var a = dots[i];
        if (running) {
          a.x += a.vx;
          a.y += a.vy;
          if (a.x < 0 || a.x > w) a.vx *= -1;
          if (a.y < 0 || a.y > h) a.vy *= -1;
        }
        ctx.beginPath();
        ctx.fillStyle = 'rgba(45,168,255,.55)';
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fill();
        for (var j = i + 1; j < dots.length; j++) {
          var b = dots[j];
          var dx = a.x - b.x;
          var dy = a.y - b.y;
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 92) {
            ctx.strokeStyle = 'rgba(126,144,140,' + (0.16 * (1 - dist / 92)) + ')';
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
      if (running) requestAnimationFrame(drawField);
    }
    sizeField();
    drawField();
    window.addEventListener('resize', function () {
      sizeField();
      if (!running) drawField();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) running = false;
      else if (!reduced) {
        running = true;
        drawField();
      }
    });
  }

  var stages = Array.prototype.slice.call(document.querySelectorAll('[data-stage]'));
  var label = document.getElementById('flow-now');
  var actor = document.getElementById('flow-actor');
  var bar = document.getElementById('flow-bar');
  var pin = document.getElementById('flow-pin');
  var orbit = document.getElementById('did-orbit');
  var actors = [
    ['01', 'Loan officer'],
    ['02', 'Originator'],
    ['03', 'Processor'],
    ['04', 'Underwriter'],
    ['05', 'Approver'],
    ['06', 'Closer'],
    ['07', 'Funder'],
    ['08', 'Servicing']
  ];
  var nodes = [];
  if (orbit) {
    var group = document.getElementById('orbit-nodes');
    var cx = 260;
    var cy = 196;
    var radius = 112;
    actors.forEach(function (actorInfo, i) {
      var angle = (-Math.PI / 2) + (i * Math.PI / 4);
      var x = cx + Math.cos(angle) * radius;
      var y = cy + Math.sin(angle) * radius;
      var lx = cx + Math.cos(angle) * (radius + 28);
      var ly = cy + Math.sin(angle) * (radius + 28);
      var node = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      node.setAttribute('class', 'orbit-node');
      node.setAttribute('cx', x.toFixed(1));
      node.setAttribute('cy', y.toFixed(1));
      node.setAttribute('r', '7');
      var text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      text.setAttribute('class', 'orbit-node-label');
      text.setAttribute('x', lx.toFixed(1));
      text.setAttribute('y', (ly + 4).toFixed(1));
      text.setAttribute('text-anchor', Math.cos(angle) > 0.3 ? 'start' : Math.cos(angle) < -0.3 ? 'end' : 'middle');
      text.setAttribute('font-size', '14');
      text.textContent = actorInfo[0] + ' ' + actorInfo[1];
      group.appendChild(node);
      group.appendChild(text);
      nodes.push({ x: x, y: y, node: node, text: text });
    });
  }

  var orbitNarration = [
    ['Access grant', 'The borrower grants access. Data stays accessible, not handed over.'],
    ['Application', 'Structured intake, documents, and Web3 ID.'],
    ['Origination', 'A lender-ready application moves into the LOS.'],
    ['Processing', 'OCR, form fields, and third-party checks.'],
    ['Underwriting', 'Credit, AUS, and decision control.'],
    ['Approval', 'A traceable, lender-approved asset.'],
    ['Closing', 'e-sign, RON, and document control.'],
    ['Funding', 'Disbursement on the same record.'],
    ['Post-close', 'Tracking and audit. UNA and UNO are in development.'],
    ['Next loan', 'The same DID re-grants access. Verified data is reused. The public chain receives a hash only.']
  ];
  var orbitActors = [
    'Borrower DID · Institution',
    'Loan officer · Institution',
    'Originator · Institution',
    'Processor · Institution',
    'Underwriter · Institution',
    'Approver · Institution',
    'Closer · Institution',
    'Funder · Institution',
    'Servicing · Institution',
    'Same lender or another lender in the network'
  ];

  function setSlideCopy(slide, step) {
    if (!slide || !step) return;
    var heading = slide.querySelector('h2');
    var copy = slide.querySelector('p');
    if (heading) heading.textContent = step[0];
    if (copy) copy.textContent = step[1];
  }
  function showSlide(slide, opacity, shift) {
    if (!slide) return;
    slide.style.visibility = 'visible';
    slide.style.opacity = String(opacity);
    slide.style.transform = 'translateY(' + shift + 'px)';
    slide.removeAttribute('aria-hidden');
  }
  function hideSlide(slide) {
    if (!slide) return;
    slide.style.opacity = '0';
    slide.style.visibility = 'hidden';
    slide.style.transform = 'translateY(10px)';
    slide.setAttribute('aria-hidden', 'true');
  }
  function paintNarration(nowId, nextId, countId, steps, index, local, blendAt, fadeUntil) {
    var now = document.getElementById(nowId);
    var upcoming = document.getElementById(nextId);
    var count = document.getElementById(countId);
    if (!now || !count) return;
    var cur = steps[Math.max(0, Math.min(steps.length - 1, index))];
    var fadeIn = 1;
    if (!reduced && local < 0.16) fadeIn = Math.max(0.08, local / 0.16);
    count.textContent = (index + 1) + '/' + steps.length;
    now.style.transition = 'none';
    if (upcoming) upcoming.style.transition = 'none';
    setSlideCopy(now, cur);
    showSlide(now, fadeIn, (1 - fadeIn) * 8);
    hideSlide(upcoming);
    var pin = now.closest('.las-pin, .los-pin, .orbit-pin, .tok-pin, .docs-pin, .rocky-pin');
    var story = pin && pin.closest('section');
    if (story && cur) anchorStoryCaption(story, cur[1], null, String(index));
    if (story && typeof window.__nftiPaintRail === 'function') window.__nftiPaintRail(story);
  }

  var captionState = { story: '', text: '', beat: '', x: 0, y: 0, shownAt: 0 };
  function captionHost(story) {
    var pin = story && (story.querySelector('.las-pin, .los-pin, .orbit-pin, .tok-pin, .docs-pin, .rocky-pin') || story);
    if (!pin) return null;
    var box = pin.querySelector('.story-caption');
    if (!box) {
      box = document.createElement('aside');
      box.className = 'story-caption';
      box.innerHTML = '<i class="story-caption-leader" aria-hidden="true"></i><p></p>';
      pin.appendChild(box);
      var live = document.createElement('p');
      live.className = 'story-caption-live';
      live.setAttribute('aria-live', 'polite');
      pin.appendChild(live);
    }
    return box;
  }
  function captionTarget(story, hint) {
    if (hint && hint.getBoundingClientRect) return hint;
    if (!story) return null;
    if (story.id === 'orbit-story') return document.getElementById('orbit-lens') || document.getElementById('orbit-frame');
    if (story.id === 'los-story') {
      var cond = document.querySelector('#los-cond-scene .los-cond.is-active');
      if (cond && Number(cond.style.opacity || 1) > 0.2) return cond;
      var clear = document.getElementById('los-clear-file');
      if (clear && clear.closest('.los-scene') && !clear.closest('.los-scene').hidden) return clear;
      var close = document.querySelector('#los-close-scene .los-sign-doc');
      if (close && close.closest('.los-scene') && !close.closest('.los-scene').hidden) return document.getElementById('los-close-scene');
      return document.getElementById('los-file') || document.getElementById('los-board');
    }
    if (story.id === 'las-story') {
      if (window.__nftiLasChoice && window.__nftiLasChoice.index < 0) {
        var pick = document.querySelector('.las-type-card.is-choice') || document.getElementById('las-pick-caption') || document.getElementById('las-types');
        return pick || document.getElementById('las-board');
      }
      var docsCard = document.getElementById('las-docs');
      if (docsCard && Number(docsCard.style.opacity || 0) > 0.2) {
        return docsCard.querySelector('[data-doc].is-on') || docsCard;
      }
      return document.querySelector('.las-type-card.is-chosen') || document.getElementById('las-account') || document.getElementById('las-board');
    }
    if (story.id === 'tok-story') return document.querySelector('#tok-docs li:not(.is-in)') || document.getElementById('tok-file') || document.getElementById('tok-board');
    if (story.id === 'rocky-story') {
      var rockyCards = Array.prototype.slice.call(document.querySelectorAll('#rocky-board .los-task')).filter(function (card) {
        return Number(card.style.opacity || 0) > 0.35;
      });
      return rockyCards[rockyCards.length - 1] || document.getElementById('rocky-file-panel') || document.getElementById('rocky-board');
    }
    if (story.id === 'docs-story') return document.getElementById('docs-record') || document.getElementById('docs-board') || story.querySelector('.paper-stage');
    return story.querySelector('.paper-stage, .orbit-frame, .route-board');
  }
  function anchorStoryCaption(story, text, hint, beat) {
    if (!story || !text) return;
    var pin = story.querySelector('.las-pin, .los-pin, .orbit-pin, .tok-pin, .docs-pin, .rocky-pin') || story.parentNode;
    var box = captionHost(story);
    if (!box || !pin) return;
    var live = pin.querySelector('.story-caption-live');
    var changed = captionState.story !== story.id || captionState.text !== text || captionState.beat !== String(beat || '');
    if (changed) {
      box.classList.add('is-swap');
      box.querySelector('p').textContent = text;
      if (live) live.textContent = text;
      captionState = { story: story.id, text: text, beat: String(beat || ''), x: captionState.x, y: captionState.y, shownAt: performance.now() };
      window.setTimeout(function () { box.classList.remove('is-swap'); }, 180);
      if (typeof window.__nftiCaptionBeat === 'function') window.__nftiCaptionBeat(story, text);
    }
    var mobile = window.innerWidth < 901;
    var pinBox = pin.getBoundingClientRect();
    if (mobile) {
      box.style.left = '0.8rem';
      box.style.right = '0.8rem';
      box.style.top = 'auto';
      box.style.bottom = '4.6rem';
      box.style.width = 'auto';
      box.classList.add('is-on');
      return;
    }
    var target = captionTarget(story, hint);
    if (story.id === 'orbit-story') target = document.getElementById('orbit-lens') && !document.getElementById('orbit-lens').hidden ? document.getElementById('orbit-lens') : (document.getElementById('orbit-frame') || target);
    var stage = story.querySelector('.paper-stage, .orbit-frame, .route-board') || pin;
    var stageBox = stage.getBoundingClientRect();
    var focus = target ? target.getBoundingClientRect() : stageBox;
    var sceneBounds = null;
    stage.querySelectorAll('*').forEach(function (node) {
      if (node.closest('.story-caption')) return;
      var cs = getComputedStyle(node);
      var hiddenParent = node.parentElement && node.parentElement !== stage && Number(getComputedStyle(node.parentElement).opacity) < 0.12;
      if (Number(cs.opacity) < 0.12 || hiddenParent || cs.visibility === 'hidden' || cs.display === 'none') return;
      var r = node.getBoundingClientRect();
      if (r.width < 16 || r.height < 12) return;
      if (r.width > stageBox.width * 0.96 && r.height > stageBox.height * 0.96) return;
      if (!sceneBounds) sceneBounds = { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
      else {
        sceneBounds.left = Math.min(sceneBounds.left, r.left);
        sceneBounds.top = Math.min(sceneBounds.top, r.top);
        sceneBounds.right = Math.max(sceneBounds.right, r.right);
        sceneBounds.bottom = Math.max(sceneBounds.bottom, r.bottom);
      }
    });
    if (!sceneBounds) sceneBounds = { left: stageBox.left, top: stageBox.top, right: stageBox.right, bottom: stageBox.bottom };
    if (story.id === 'las-story' && window.__nftiLasChoice && window.__nftiLasChoice.index < 0) {
      var cards = Array.prototype.slice.call(document.querySelectorAll('.las-type-card')).filter(function (card) {
        return Number(card.style.opacity || 0) > 0.2 && card.getBoundingClientRect().width > 40;
      });
      if (!cards.length) cards = Array.prototype.slice.call(document.querySelectorAll('#las-types span')).filter(function (card) {
        return card.getBoundingClientRect().width > 20;
      });
      if (cards.length) {
        var left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
        cards.forEach(function (card) {
          var r = card.getBoundingClientRect();
          left = Math.min(left, r.left); top = Math.min(top, r.top); right = Math.max(right, r.right); bottom = Math.max(bottom, r.bottom);
        });
        focus = { left: left, top: top, right: right, bottom: bottom, width: right - left, height: bottom - top };
      }
    }
    var width = story.id === 'docs-story' ? 300 : 260;
    box.style.width = width + 'px';
    var height = box.offsetHeight || 72;
    var gap = 18;
    var blockers = [];
    stage.querySelectorAll('*').forEach(function (node) {
      if (node.closest && node.closest('.story-caption')) return;
      if (node.classList && (node.classList.contains('los-scene') || node.classList.contains('paper-stage') || node.classList.contains('route-board'))) return;
      var cs = getComputedStyle(node);
      if (Number(cs.opacity) < 0.12 || cs.visibility === 'hidden' || cs.display === 'none') return;
      var hiddenParent = node.parentElement && node.parentElement.closest && node.parentElement.closest('[hidden], .los-scene[hidden]');
      if (hiddenParent) return;
      var r = node.getBoundingClientRect();
      if (r.width < 16 || r.height < 12) return;
      if (r.width > stageBox.width * 0.92 && r.height > stageBox.height * 0.92) return;
      if (node.tagName === 'svg' || node.tagName === 'g' || node.tagName === 'SVG' || node.tagName === 'G') return;
      blockers.push(r);
    });
    var routePathPoints = [];
    if (stage.classList && stage.classList.contains('route-board')) {
      stage.querySelectorAll('.route-paths path').forEach(function (path) {
        var len = 0;
        try { len = path.getTotalLength(); } catch (err) { len = 0; }
        if (!len) return;
        var svg = path.ownerSVGElement;
        var matrix = path.getScreenCTM();
        if (!svg || !matrix) return;
        for (var d = 0; d <= len; d += 10) {
          var pt = path.getPointAtLength(d);
          routePathPoints.push({ x: matrix.a * pt.x + matrix.c * pt.y + matrix.e, y: matrix.b * pt.x + matrix.d * pt.y + matrix.f });
        }
      });
    }
    function overlaps(x, y) {
      var cap = { left: x, right: x + width, top: y, bottom: y + height };
      if (placeFocus && cap.left < placeFocus.right + 4 && cap.right > placeFocus.left - 4 && cap.top < placeFocus.bottom + 4 && cap.bottom > placeFocus.top - 4) return true;
      for (var i = 0; i < blockers.length; i++) {
        var b = blockers[i];
        if (cap.left < b.right - 2 && cap.right > b.left + 2 && cap.top < b.bottom - 2 && cap.bottom > b.top + 2) return true;
      }
      for (var p = 0; p < routePathPoints.length; p++) {
        var pt = routePathPoints[p];
        if (pt.x >= cap.left - 6 && pt.x <= cap.right + 6 && pt.y >= cap.top - 6 && pt.y <= cap.bottom + 6) return true;
      }
      return false;
    }
    var placeFocus = focus;
    if (target && target.closest) {
      var card = target.closest('.los-cond-file, .los-clear-file, .paper-card, .los-journey, #los-close-scene, #los-mile-scene, #los-cond-scene');
      if (card && card !== target) placeFocus = card.getBoundingClientRect();
    }
    if (story.id === 'las-story' && window.__nftiLasChoice && window.__nftiLasChoice.index >= 0) {
      var chosenCards = Array.prototype.slice.call(document.querySelectorAll('.las-type-card')).filter(function (card) {
        return Number(card.style.opacity || getComputedStyle(card).opacity) > 0.2 && card.getBoundingClientRect().width > 40;
      });
      if (chosenCards.length) {
        var cLeft = Infinity, cTop = Infinity, cRight = -Infinity, cBottom = -Infinity;
        chosenCards.forEach(function (card) {
          var r = card.getBoundingClientRect();
          cLeft = Math.min(cLeft, r.left); cTop = Math.min(cTop, r.top); cRight = Math.max(cRight, r.right); cBottom = Math.max(cBottom, r.bottom);
        });
        placeFocus = { left: cLeft, top: cTop, right: cRight, bottom: cBottom, width: cRight - cLeft, height: cBottom - cTop };
        focus = placeFocus;
      }
    }
    if (stage.classList && stage.classList.contains('route-board')) {
      var livePiece = Array.prototype.slice.call(stage.querySelectorAll('.route-piece')).find(function (piece) {
        return Number(piece.style.opacity || getComputedStyle(piece).opacity) > 0.2 && piece.getBoundingClientRect().width > 12;
      });
      var routeFile = document.getElementById('route-file');
      focus = (livePiece || routeFile) ? (livePiece || routeFile).getBoundingClientRect() : stageBox;
      placeFocus = focus;
      stage.querySelectorAll('.route-dest, .route-file, .route-piece').forEach(function (node) {
        var r = node.getBoundingClientRect();
        if (r.width > 2 || r.height > 2) blockers.push(r);
      });
      var routeControls = document.querySelector('.route-controls');
      if (routeControls) blockers.push(routeControls.getBoundingClientRect());
      var routeRail = document.querySelector('.sec-route-section .story-rail');
      if (routeRail) blockers.push(routeRail.getBoundingClientRect());
    }
    if (story.id === 'los-story' && document.getElementById('los-mile-scene') && !document.getElementById('los-mile-scene').hidden) {
      var mileScene = document.getElementById('los-mile-scene');
      var mileUnion = null;
      mileScene.querySelectorAll('.los-journey, .los-mint, .los-history, .los-home, .los-history-record, .los-glance, .los-mile-caption').forEach(function (node) {
        if (Number(node.style.opacity || getComputedStyle(node).opacity) < 0.12) return;
        var r = node.getBoundingClientRect();
        if (r.width < 8 || r.height < 8) return;
        if (!mileUnion) mileUnion = { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
        else {
          mileUnion.left = Math.min(mileUnion.left, r.left);
          mileUnion.top = Math.min(mileUnion.top, r.top);
          mileUnion.right = Math.max(mileUnion.right, r.right);
          mileUnion.bottom = Math.max(mileUnion.bottom, r.bottom);
        }
      });
      if (mileUnion) placeFocus = mileUnion;
    }
    if (story.id === 'los-story' && document.getElementById('los-cond-scene') && !document.getElementById('los-cond-scene').hidden) {
      var condScene = document.getElementById('los-cond-scene');
      var union = null;
      condScene.querySelectorAll('.los-cond-file, .los-party, .los-rocky-chip').forEach(function (node) {
        var r = node.getBoundingClientRect();
        if (!union) union = { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
        else {
          union.left = Math.min(union.left, r.left);
          union.top = Math.min(union.top, r.top);
          union.right = Math.max(union.right, r.right);
          union.bottom = Math.max(union.bottom, r.bottom);
        }
      });
      if (union) placeFocus = union;
    }
    var rowLike = focus.height < 84;
    var yRight = rowLike ? focus.top + focus.height / 2 - height / 2 : placeFocus.top;
    var candidates = [
      { x: placeFocus.right + gap, y: yRight, side: 'right' },
      { x: placeFocus.left - width - gap, y: yRight, side: 'left' },
      { x: placeFocus.left, y: placeFocus.bottom + gap, side: 'below' }
    ];
    if (story.id === 'los-story' && document.getElementById('los-mile-scene') && !document.getElementById('los-mile-scene').hidden) {
      candidates = [
        { x: placeFocus.left, y: placeFocus.bottom + gap, side: 'below' },
        { x: placeFocus.left - width - gap, y: placeFocus.top, side: 'left' },
        { x: placeFocus.right + gap, y: placeFocus.top, side: 'right' }
      ];
    }
    if (story.id === 'las-story' && window.__nftiLasChoice && window.__nftiLasChoice.index >= 0) {
      candidates = [
        { x: placeFocus.left + placeFocus.width / 2 - width / 2, y: placeFocus.top - height - gap, side: 'above' },
        { x: placeFocus.right + gap, y: placeFocus.top, side: 'right' },
        { x: placeFocus.left, y: placeFocus.bottom + gap, side: 'below' }
      ];
    }
    if (stage.classList && stage.classList.contains('route-board')) {
      candidates = [
        { x: placeFocus.left + placeFocus.width / 2 - width / 2, y: placeFocus.top - height - gap, side: 'above' },
        { x: placeFocus.right + gap, y: placeFocus.top + placeFocus.height / 2 - height / 2, side: 'right' },
        { x: placeFocus.left - width - gap, y: placeFocus.top + placeFocus.height / 2 - height / 2, side: 'left' },
        { x: placeFocus.left + placeFocus.width / 2 - width / 2, y: placeFocus.bottom + gap, side: 'below' }
      ];
    }
    var chosen = null;
    candidates.forEach(function (cand) {
      if (chosen) return;
      var x = cand.x;
      var y = Math.max(8, cand.y);
      if (x < 8 || x + width > window.innerWidth - 8) return;
      if (y + height > window.innerHeight - 8) return;
      if (!overlaps(x, y)) chosen = { x: x, y: y, side: cand.side };
    });
    if (!chosen) {
      var tries = [
        { x: placeFocus.left, y: placeFocus.top - height - gap, side: 'above' },
        { x: placeFocus.right + gap, y: placeFocus.top, side: 'right' },
        { x: placeFocus.left - width - gap, y: placeFocus.top, side: 'left' },
        { x: placeFocus.left, y: placeFocus.bottom + gap, side: 'below' },
        { x: placeFocus.right + gap, y: placeFocus.bottom - height, side: 'right' },
        { x: placeFocus.left - width - gap, y: placeFocus.bottom - height, side: 'left' }
      ];
      tries.forEach(function (cand) {
        if (chosen) return;
        var x = cand.x;
        var y = cand.y;
        if (x < 8 || x + width > window.innerWidth - 8) return;
        if (y < 8 || y + height > window.innerHeight - 72) return;
        if (!overlaps(x, y)) chosen = { x: x, y: y, side: cand.side };
      });
    }
    if (!chosen) {
      var scanY = Math.max(8, Math.min(window.innerHeight - height - 80, placeFocus.bottom + gap));
      var scanX = Math.max(8, Math.min(window.innerWidth - width - 8, placeFocus.left));
      if (!overlaps(scanX, scanY)) chosen = { x: scanX, y: scanY, side: 'below' };
    }
    if (!chosen && stage.classList && stage.classList.contains('route-board')) {
      for (var sy = Math.max(8, placeFocus.top - height - 40); sy <= placeFocus.bottom + 40 && !chosen; sy += 8) {
        for (var sx = Math.max(8, placeFocus.left - width - 40); sx <= placeFocus.right + 40 && !chosen; sx += 8) {
          if (sx + width > window.innerWidth - 8 || sy + height > window.innerHeight - 72) continue;
          var near = Math.hypot(
            sx + width / 2 < placeFocus.left ? placeFocus.left - (sx + width) : sx > placeFocus.right ? sx - placeFocus.right : 0,
            sy + height / 2 < placeFocus.top ? placeFocus.top - (sy + height) : sy > placeFocus.bottom ? sy - placeFocus.bottom : 0
          );
          if (near > 40) continue;
          if (!overlaps(sx, sy)) chosen = { x: sx, y: sy, side: sy + height <= placeFocus.top ? 'above' : sx >= placeFocus.right ? 'right' : sx + width <= placeFocus.left ? 'left' : 'below' };
        }
      }
    }
    if (!chosen) chosen = { x: Math.max(8, Math.min(window.innerWidth - width - 8, placeFocus.right + gap)), y: Math.max(8, placeFocus.top - height - gap), side: 'above' };
    if (overlaps(chosen.x, chosen.y)) {
      var escape = [
        { x: placeFocus.left - width - gap, y: placeFocus.top, side: 'left' },
        { x: placeFocus.right + gap, y: placeFocus.top, side: 'right' },
        { x: placeFocus.left, y: placeFocus.top - height - gap, side: 'above' },
        { x: Math.max(8, placeFocus.left), y: placeFocus.bottom + gap, side: 'below' }
      ];
      escape.forEach(function (cand) {
        if (!overlaps(chosen.x, chosen.y)) return;
        var x = cand.x;
        var y = Math.max(8, cand.y);
        if (x < 8 || x + width > window.innerWidth - 8) return;
        if (y + height > window.innerHeight - 72) return;
        if (!overlaps(x, y)) chosen = { x: x, y: y, side: cand.side };
      });
    }
    if (story.id === 'los-story' && document.getElementById('los-mile-scene') && !document.getElementById('los-mile-scene').hidden && placeFocus) {
      var mileY = placeFocus.bottom + gap;
      if (mileY + height < window.innerHeight - 72) {
        chosen = { x: Math.max(8, Math.min(window.innerWidth - width - 8, placeFocus.left)), y: mileY, side: 'below' };
      }
    }
    var x = chosen.x;
    var y = chosen.y;
    captionState.x = x - pinBox.left;
    captionState.y = y - pinBox.top;
    box.style.left = captionState.x.toFixed(1) + 'px';
    box.style.top = captionState.y.toFixed(1) + 'px';
    box.style.right = 'auto';
    box.style.bottom = 'auto';
    box.classList.toggle('is-left', chosen.side === 'left');
    box.classList.toggle('is-below', chosen.side === 'below');
    box.classList.add('is-on');
    box._focal = target;
    var leader = box.querySelector('.story-caption-leader');
    if (leader) {
      leader.style.width = gap + 'px';
      if (chosen.side === 'below' || chosen.side === 'above') {
        leader.style.left = '18px';
        leader.style.right = 'auto';
        leader.style.width = '1px';
        leader.style.height = gap + 'px';
        leader.style.top = chosen.side === 'above' ? 'auto' : (-gap) + 'px';
        leader.style.bottom = chosen.side === 'above' ? (-gap) + 'px' : 'auto';
      } else {
        leader.style.height = '1px';
        leader.style.top = Math.max(10, Math.min(height - 10, (focus.top + focus.height / 2) - y)) + 'px';
        leader.style.left = chosen.side === 'left' ? 'auto' : (-gap) + 'px';
        leader.style.right = chosen.side === 'left' ? (-gap) + 'px' : 'auto';
      }
      var endX = chosen.side === 'left' ? focus.right : chosen.side === 'right' ? focus.right : focus.left + Math.min(24, focus.width / 2);
      var endY = chosen.side === 'below' ? focus.bottom : chosen.side === 'above' ? focus.top : focus.top + focus.height / 2;
      box.dataset.leaderX = endX.toFixed(1);
      box.dataset.leaderY = endY.toFixed(1);
    }
  }
  window.__nftiAnchorCaption = anchorStoryCaption;

  function setOrbit(phase, travel) {
    if (!orbit || !nodes.length) return;
    var pulse = document.getElementById('orbit-pulse');
    var next = document.getElementById('orbit-next');
    var litUntil = -1;
    var px = 260;
    var py = 188;
    var narrIndex = 0;
    if (phase === 'grant') {
      var t = Math.max(0, Math.min(1, travel));
      px = 260;
      py = 188 + (84 - 188) * t;
      narrIndex = 0;
      if (next) {
        next.classList.remove('is-on');
        next.style.opacity = '0';
      }
      var grantLine = document.getElementById('grant-line');
      if (grantLine) grantLine.style.opacity = t > 0.02 ? '1' : '0';
    } else if (phase === 'next') {
      litUntil = 7;
      px = nodes[7].x;
      py = nodes[7].y;
      narrIndex = 9;
      var ringT = paperEase(Math.max(0, Math.min(1, (setOrbit.local || travel) - 0.12) / 0.55));
      if (next) {
        next.style.opacity = String(ringT);
        next.style.transform = 'translateY(' + ((1 - ringT) * 14).toFixed(1) + 'px)';
      }
      var grantDone = document.getElementById('grant-line');
      if (grantDone) grantDone.style.opacity = '1';
      document.querySelectorAll('.next-ring').forEach(function (ring, i) {
        var on = ringT > 0.2 + i * 0.22;
        ring.classList.toggle('is-on', on);
        ring.style.opacity = String(Math.max(0, Math.min(1, (ringT - i * 0.18) / 0.28)));
      });
    } else {
      var index = Math.max(0, Math.min(7, phase));
      var prev = index === 0 ? { x: 260, y: 84 } : nodes[index - 1];
      var dest = nodes[index];
      var u = Math.max(0, Math.min(1, travel));
      if (index === 0) {
        px = prev.x + (dest.x - prev.x) * u;
        py = prev.y + (dest.y - prev.y) * u;
      } else {
        var a0 = Math.atan2(prev.y - 196, prev.x - 260);
        var a1 = Math.atan2(dest.y - 196, dest.x - 260);
        var da = a1 - a0;
        while (da > Math.PI) da -= Math.PI * 2;
        while (da < -Math.PI) da += Math.PI * 2;
        var ang = a0 + da * u;
        px = 260 + Math.cos(ang) * 112;
        py = 196 + Math.sin(ang) * 112;
      }
      litUntil = u > 0.85 ? index : index - 1;
      narrIndex = index + 1;
      if (next) {
        next.classList.remove('is-on');
        next.style.opacity = '0';
      }
      var grantKeep = document.getElementById('grant-line');
      if (grantKeep) grantKeep.style.opacity = '1';
    }
    paintNarration('orbit-slide-now', 'orbit-slide-next', 'orbit-count', orbitNarration, narrIndex, setOrbit.local || 0);
    if (actor) actor.textContent = orbitActors[narrIndex];
    nodes.forEach(function (item, i) {
      var on = i <= litUntil || (phase === 'grant' && travel > 0.92 && i === 0);
      item.node.classList.toggle('is-lit', on);
      item.text.classList.toggle('is-lit', on);
    });
    if (pulse && !reduced) {
      pulse.setAttribute('cx', px.toFixed(1));
      pulse.setAttribute('cy', py.toFixed(1));
    }
  }

  function paperEase(t) {
    t = Math.max(0, Math.min(1, t));
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }
  function paperClamp(t) { return Math.max(0, Math.min(1, t)); }
  function paperLerp(a, b, t) { return a + (b - a) * t; }
  function paperPlace(el, x, y, scale, opacity) {
    if (!el) return;
    el.style.opacity = String(paperClamp(opacity));
    el.style.pointerEvents = paperClamp(opacity) < 0.05 ? 'none' : '';
    el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + scale.toFixed(3) + ')';
  }
  function paperSpan(p, a, b) { return paperEase(paperClamp((p - a) / Math.max(0.001, b - a))); }
  var storyRest = false;
  function storyPace(progress, count) {
    if (progress >= 1) {
      storyRest = false;
      return { index: count - 1, local: 1 };
    }
    var scaled = Math.max(0, Math.min(1, progress)) * count;
    var index = Math.min(count - 1, Math.floor(scaled));
    var raw = scaled - index;
    var play = mobileStory ? 0.6 : 0.64;
    storyRest = raw >= play;
    var local = storyRest ? 1 : raw / play;
    return { index: index, local: local };
  }
  var stageAnimTable = {
    'las-story': { 0: 6200, 1: 4200, 2: 1700, 3: 1600, 5: 1800 },
    'los-story': { 1: 9800, 2: 2400, 3: 7600, 4: 6800, 5: 8200, 7: 8600 },
    'orbit-story': { 0: 4600, 1: 4600, 2: 4600, 3: 4600, 4: 4600, 5: 4600, 6: 4600, 7: 4600, 8: 4600, 9: 4600 },
    'tok-story': { 1: 6400, 4: 1700 },
    'docs-story': { 0: 2800, 1: 2000 },
    'rocky-story': { 2: 2800, 3: 3200, 5: 1600 }
  };
  function stageAnimMs(storyId, index) {
    return (stageAnimTable[storyId] && stageAnimTable[storyId][index]) || 1300;
  }
  var lasAccountBeats = {
    card: 420,
    cards: 4,
    pauseCards: 1000,
    select: 700,
    pauseSelect: 1500,
    object: 560,
    gap: 200
  };
  function lasAccountAnimMs() {
    var b = lasAccountBeats;
    return b.card * b.cards + b.pauseCards + b.select + b.pauseSelect + b.object + b.gap + b.object;
  }
  function lasAccountBeat(local) {
    var b = lasAccountBeats;
    var ms = Math.max(0, Math.min(1, local)) * lasAccountAnimMs();
    var cardsEnd = b.card * b.cards;
    var pauseCardsEnd = cardsEnd + b.pauseCards;
    var selectEnd = pauseCardsEnd + b.select;
    var pauseSelectEnd = selectEnd + b.pauseSelect;
    var docEnd = pauseSelectEnd + b.object;
    var gapEnd = docEnd + b.gap;
    var idEnd = gapEnd + b.object;
    var name = 'cards';
    if (ms >= idEnd - 1) name = 'settled';
    else if (ms >= gapEnd) name = 'identity';
    else if (ms >= docEnd) name = 'gap';
    else if (ms >= pauseSelectEnd) name = 'agreement';
    else if (ms >= selectEnd) name = 'pause-select';
    else if (ms >= pauseCardsEnd) name = 'select';
    else if (ms >= cardsEnd) name = 'pause-cards';
    return {
      ms: ms,
      name: name,
      cardsEnd: cardsEnd,
      pauseCardsEnd: pauseCardsEnd,
      selectEnd: selectEnd,
      pauseSelectEnd: pauseSelectEnd,
      docEnd: docEnd,
      gapEnd: gapEnd,
      idEnd: idEnd
    };
  }
  var stageSettleTable = {
    'las-story': { 1: 4500, 2: 4500, 3: 4500, 4: 4500, 5: 4500, 6: 4500, 7: 4500 },
    'los-story': { 0: 4500, 1: 4500, 2: 4500, 3: 5000, 4: 5000, 5: 5000, 6: 4500, 7: 5000 },
    'orbit-story': { 0: 4500, 1: 4500, 2: 4500, 3: 4500, 4: 4500, 5: 4500, 6: 4500, 7: 4500, 8: 4500, 9: 4500 },
    'tok-story': { 0: 4500, 1: 4500, 2: 4500, 3: 4500, 4: 4500, 5: 4500, 6: 4500, 7: 4500 },
    'docs-story': { 0: 4500, 1: 4500, 2: 4500 },
    'rocky-story': { 0: 4500, 1: 4500, 2: 6000, 3: 6000, 4: 4500, 5: 4500 }
  };
  function stageSettleMs(storyId, index) {
    return (stageSettleTable[storyId] && stageSettleTable[storyId][index]) || 0;
  }
  var storyKeyLanded = { id: '', index: -1, at: 0 };
  function noteStoryKey(story, index) {
    if (!story) return;
    if (storyKeyLanded.id === story.id && storyKeyLanded.index === index) return;
    storyKeyLanded = { id: story.id, index: index, at: performance.now() };
    if (typeof window.__nftiStoryKey === 'function') window.__nftiStoryKey(story, index);
  }
  function renderStoryProgress(p, count, render) {
    if (p <= 0) {
      render(0, 0);
      return;
    }
    if (p >= count) {
      render(count - 1, 1);
      return;
    }
    var index = Math.floor(p);
    var local = p - index;
    if (local <= 0.0001 && index > 0) render(index - 1, 1);
    else render(Math.min(count - 1, index), local);
  }
  var storyPlayers = {};
  function createStagePlayer(story, pin, count, render) {
    var p = 0;
    var target = 0;
    var raf = 0;
    var anim = null;
    var started = false;
    var held = false;
    function scrollTarget() {
      var rect = story.getBoundingClientRect();
      var scrollable = lockedScrollable(story, pin);
      var progress = Math.max(0, Math.min(1, -rect.top / scrollable));
      var x = Math.max(0, Math.min(count - 0.001, progress * count));
      var hyst = 0.045;
      if (x >= target + 1 + hyst) return Math.min(count - 1, Math.floor(x));
      if (x < target - hyst) return Math.max(0, Math.floor(x));
      return target;
    }
    function stageOf(value) {
      if (value <= 0) return 0;
      return Math.min(count - 1, Math.max(0, Math.ceil(value - 0.0001) - 1));
    }
    function stopAnim() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      anim = null;
    }
    function runAnimFrame(now) {
      if (!anim || anim.pausedAt) return;
      var t = Math.min(1, (now - anim.start) / anim.duration);
      var linear = (story.id === 'los-story' && anim.duration >= 6400) || (story.id === 'las-story' && anim.toP <= 1.001);
      var eased = linear ? t : (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
      p = anim.from + (anim.toP - anim.from) * eased;
      renderStoryProgress(p, count, render);
      if (t < 1) raf = requestAnimationFrame(runAnimFrame);
      else {
        var done = anim.done;
        var end = anim.toP;
        raf = 0;
        anim = null;
        p = end;
        renderStoryProgress(p, count, render);
        if (done) done();
      }
    }
    var animTo = 0;
    function playTo(toP, duration, done) {
      stopAnim();
      if (reduced || duration <= 0 || Math.abs(toP - p) < 0.001) {
        p = toP;
        renderStoryProgress(p, count, render);
        if (done) done();
        return;
      }
      animTo = toP;
      anim = { from: p, toP: toP, duration: duration, start: performance.now(), done: done, pausedAt: 0 };
      raf = requestAnimationFrame(runAnimFrame);
    }
    function freeze() {
      held = true;
      started = true;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (anim && !anim.pausedAt) anim.pausedAt = performance.now();
    }
    function thaw(done) {
      if (!anim || !anim.pausedAt) return false;
      anim.start += performance.now() - anim.pausedAt;
      anim.pausedAt = 0;
      if (done) anim.done = done;
      raf = requestAnimationFrame(runAnimFrame);
      return true;
    }
    function isFrozenMid() {
      return !!(anim && anim.pausedAt);
    }
    function goTo(nextTarget) {
      var currentStage = stageOf(p);
      target = nextTarget;
      if (reduced) {
        stopAnim();
        p = nextTarget + 1;
        renderStoryProgress(p, count, render);
        return;
      }
      var jump = Math.abs(nextTarget - currentStage) > 1;
      if (nextTarget > currentStage) {
        var afterCatch = function () {
          if (target !== nextTarget) return;
          p = nextTarget;
          playTo(nextTarget + 1, stageAnimMs(story.id, nextTarget));
        };
        if (jump) playTo(currentStage + 1, 250, afterCatch);
        else if (p < nextTarget) playTo(nextTarget, 250, afterCatch);
        else afterCatch();
      } else if (nextTarget < currentStage) {
        var settle = nextTarget + 1;
        if (jump) playTo(settle, 250);
        else playTo(settle, stageAnimMs(story.id, currentStage));
      } else if (p < nextTarget + 1 && !anim) {
        playTo(nextTarget + 1, stageAnimMs(story.id, nextTarget));
      }
    }
    function syncFromScroll() {
      if (held) return;
      if (typeof railJumpUntil === 'number' && performance.now() < railJumpUntil) return;
      var next = scrollTarget();
      if (!started) {
        started = true;
        target = next;
        p = next;
        goTo(next);
        return;
      }
      if (next !== target) goTo(next);
      else if (!anim) renderStoryProgress(p, count, render);
    }
    function redraw() {
      renderStoryProgress(p, count, render);
    }
    function hold() {
      held = true;
      started = true;
    }
    function scrollStageNow() {
      var rect = story.getBoundingClientRect();
      var scrollable = lockedScrollable(story, pin);
      var progress = Math.max(0, Math.min(1, -rect.top / scrollable));
      return Math.max(0, Math.min(count - 1, Math.floor(progress * count)));
    }
    function release() {
      held = false;
      stopAnim();
      started = true;
      var next = scrollStageNow();
      target = next;
      p = next;
      goTo(next);
    }
    function settleFromScroll() {
      held = false;
      stopAnim();
      started = true;
      var next = scrollStageNow();
      target = next;
      p = next + 1;
      renderStoryProgress(p, count, render);
    }
    function jumpTo(value) {
      stopAnim();
      held = true;
      started = true;
      p = Math.max(0, Math.min(count, value));
      target = Math.max(0, Math.min(count - 1, Math.floor(Math.max(0, p - 0.001))));
      renderStoryProgress(p, count, render);
    }
    function playStage(index, duration, done) {
      held = true;
      started = true;
      target = index;
      if (p < index) p = index;
      playTo(index + 1, duration, done);
    }
    function scrollStage() {
      return scrollTarget();
    }
    var api = {
      syncFromScroll: syncFromScroll,
      redraw: redraw,
      hold: hold,
      freeze: freeze,
      thaw: thaw,
      isFrozenMid: isFrozenMid,
      release: release,
      settleFromScroll: settleFromScroll,
      jumpTo: jumpTo,
      playStage: playStage,
      scrollStage: scrollStage,
      isHeld: function () { return held; },
      progress: function () { return p; }
    };
    storyPlayers[story.id] = api;
    return api;
  }
  function createReducedPlayer(story, count, render) {
    var index = 0;
    function show(next) {
      index = Math.max(0, Math.min(count - 1, next));
      render(index, 1);
    }
    var api = {
      syncFromScroll: function () {},
      redraw: function () { render(index, 1); },
      hold: function () {},
      freeze: function () {},
      thaw: function () { return false; },
      isFrozenMid: function () { return false; },
      release: function () {},
      settleFromScroll: function () {},
      jumpTo: function (value) { show(Math.floor(value)); },
      playStage: function (next, duration, done) {
        show(next);
        if (done) done();
      },
      scrollStage: function () { return index; },
      isHeld: function () { return true; },
      progress: function () { return index + 1; }
    };
    storyPlayers[story.id] = api;
    show(0);
    return api;
  }

  function stackCard(kicker, title, lines) {
    return '<div class="story-stack-card"><span>' + kicker + '</span><b>' + title + '</b>' +
      lines.map(function (line) { return '<em>' + line + '</em>'; }).join('') + '</div>';
  }
  function mountStackedStory(story, stages, visualFor) {
    if (!story) return;
    var pin = story.querySelector('[id$="-pin"]');
    if (pin) pin.hidden = true;
    var next = story.nextElementSibling;
    if (next && !next.id) next.id = story.id + '-after';
    var wrap = document.createElement('div');
    wrap.className = 'story-stack';
    if (next) {
      var skip = document.createElement('a');
      skip.className = 'story-skip-inline';
      skip.href = '#' + next.id;
      skip.textContent = 'Skip example';
      wrap.appendChild(skip);
    }
    stages.forEach(function (stage, i) {
      var article = document.createElement('article');
      article.className = 'story-stack-stage';
      var title = stage[1] || stage[0];
      var copy = stage[2] || stage[1];
      article.innerHTML = '<span class="story-stack-count">' + (i + 1) + '/' + stages.length + '</span><h2>' + title + '</h2><p>' + copy + '</p>' + visualFor(i, stage);
      wrap.appendChild(article);
    });
    story.appendChild(wrap);
    var items = Array.prototype.slice.call(wrap.querySelectorAll('.story-stack-stage'));
    if (reduced || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      });
    }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
    items.forEach(function (el) { io.observe(el); });
  }

  var lasStory = document.getElementById('las-story');
  if (lasStory) {
    var lasPin = document.getElementById('las-pin');
    var lasBoard = document.getElementById('las-board');
    var lasBadge = document.getElementById('las-badge');
    var lasSteps = [
      ['account', 'Account', 'The borrower signs up, verifies identity, and chooses a loan type.'],
      ['documents', 'Documents', 'A checklist for that loan. Documents are uploaded or pulled, and each one is safety-checked.'],
      ['scan', 'Scan', 'OCR fills the application, with no re-keying.'],
      ['review', 'Borrower review', 'The borrower reviews the filled application, fills any gaps, then consents and e-signs.'],
      ['credit', 'Credit', 'Credit is optional. Only if the borrower agrees, administrators and the bank decide which loans go to AUS.'],
      ['web3', 'Web3 ID', 'The Web3 ID is created and bound to the file.'],
      ['seal', 'Sealed record', 'The sealed record stays private. The public chain receives a hash only.'],
      ['handoff', 'Handoff', 'The sealed application is sent to the loan officer in the LOS. Rocky notifies the loan officer.']
    ];
    var lasNarration = lasSteps.map(function (step) { return [step[1], step[2]]; });
    lasStory._narration = lasNarration;
    if (stackedStories) {
      mountStackedStory(lasStory, lasSteps, function (i) {
        var cards = [
          stackCard('ACCOUNT', 'Purchase', ['Identity verified', 'Loan type chosen']),
          stackCard('DOCUMENTS', 'Checklist', ['Paystub · checked', 'Tax return · checked', 'Bank statement · checked', 'ID · checked']),
          stackCard('SCAN', 'OCR filled', ['Borrower', 'Income', 'Property', 'Employer']),
          stackCard('BORROWER REVIEW', 'Consent and e-sign', ['Gaps filled', 'Application signed']),
          stackCard('OPTIONAL CREDIT', 'Borrower consent', ['Only if the borrower agrees', 'Administrators and the bank decide AUS']),
          stackCard('WEB3 ID', 'Bound to the file', ['Identity verified', 'No SSN on the ID', 'PII stays off-chain']),
          stackCard('SEALED RECORD', 'Private', ['Record sealed', 'Public chain receives a hash only']),
          stackCard('HANDOFF', 'To the loan officer', ['Sealed application sent to the LOS', 'Rocky notifies the loan officer'])
        ];
        return cards[i] || '';
      });
    } else {
    var lasLayout = null;
    function measureLas() {
      var w = lasBoard.clientWidth;
      var h = lasBoard.clientHeight;
      var cardW = Math.min((w - 18) / 2, 168);
      if (w > 800) cardW = Math.min(210, (w - 48) / 2);
      if (w > 980) cardW = Math.min(268, (w - 72) / 2.15);
      var cardH = cardW / 0.77;
      if (cardH > h * 0.78) {
        cardH = h * 0.78;
        cardW = cardH * 0.77;
      }
      var idW = Math.min(w - 8, w > 800 ? 372 : w - 8);
      var idH = idW / 1.586;
      if (idH > h * 0.46) {
        idH = h * 0.46;
        idW = idH * 1.586;
      }
      lasLayout = { w: w, h: h, cardW: cardW, cardH: cardH, idW: idW, idH: idH };
      lasBoard.querySelectorAll('.paper-card').forEach(function (card) {
        if (card.classList.contains('las-type-card')) return;
        card.style.width = cardW + 'px';
        card.style.height = cardH + 'px';
      });
      var idCard = document.getElementById('las-id');
      if (idCard) {
        idCard.style.width = idW + 'px';
        idCard.style.height = idH + 'px';
      }
      var off = document.getElementById('las-id-off');
      if (off) off.style.width = idW + 'px';
      var strip = document.getElementById('las-ledger');
      if (strip) strip.style.width = Math.min(w - 12, w > 800 ? 420 : w - 12) + 'px';
    }
    function renderLas(index, local) {
      if (!lasLayout || lasLayout.w !== lasBoard.clientWidth || lasLayout.h !== lasBoard.clientHeight) measureLas();
      var p = index + local;
      var L = lasLayout;
      var gap = 10;
      var centerX = (L.w - L.cardW) / 2;
      var centerY = Math.max(8, (L.h - L.cardH) / 2);
      var leftX = Math.max(4, (L.w - L.cardW * 2 - gap) / 2);
      var rightX = leftX + L.cardW + gap;
      var doc = document.getElementById('las-doc');
      var record = document.getElementById('las-record');
      var scan = document.getElementById('las-scan');
      lasBoard.setAttribute('data-step', lasSteps[index][0]);

      var account = document.getElementById('las-account');
      var types = document.getElementById('las-types');
      var docsCard = document.getElementById('las-docs');
      var review = document.getElementById('las-review');
      var branch = document.getElementById('las-branch');
      var accountOn = p < 1.08 ? 1 : 1 - paperSpan(p, 1.02, 1.16);
      var docsOn = paperSpan(p, 1.18, 1.36) * (1 - paperSpan(p, 2.02, 2.22));
      var desktopTypes = L.w > 800;
      var typeCards = Array.prototype.slice.call(lasBoard.querySelectorAll('.las-type-card'));
      var chosenLoan = window.__nftiLasChoice ? window.__nftiLasChoice.index : -1;
      var loanPick = window.__nftiLasChoice && window.__nftiLasChoice.option;
      var typeCarry = paperSpan(p, 1.02, 1.28) * (1 - paperSpan(p, 1.55, 1.78));
      var stage0 = p < 1.02;
      var cardIn = function () { return stage0 ? 1 : 1; };
      var selected = stage0 && chosenLoan >= 0;
      var selectFade = selected ? 1 : 0;
      var leavePick = p < 1.02 ? 1 : 1 - paperSpan(p, 1.02, 1.16);
      var typeW = 0;
      var typeH = 0;
      var fanY = 0;
      var typesY = 0;
      var mobileCardY = 0;
      if (desktopTypes) {
        paperPlace(account, centerX, centerY, 1, 0);
        if (types) paperPlace(types, 0, 0, 1, 0);
        typeW = Math.min(L.w > 980 ? 176 : 132, (L.w - 72) / 4.2);
        typeH = Math.min(L.h * 0.46, Math.max(148, typeW * 0.92));
        var gapCards = 16;
        var fan = typeW * 4 + gapCards * 3;
        var fanX = (L.w - fan) / 2;
        fanY = Math.max(18, (L.h - typeH) / 2 - 8);
        typeCards.forEach(function (card, i) {
          card.style.width = typeW + 'px';
          card.style.height = typeH + 'px';
          var arrive = cardIn(i);
          var lit = arrive > 0.55;
          var chosen = i === chosenLoan && selected && p < 1.02;
          card.classList.toggle('is-on', lit);
          card.classList.toggle('is-chosen', chosen);
          card.classList.toggle('is-choice', stage0 && chosenLoan < 0);
          card.classList.toggle('is-dim', selected && p < 1.02 && i !== chosenLoan);
          card.setAttribute('role', 'button');
          card.setAttribute('tabindex', stage0 && chosenLoan < 0 ? '0' : '-1');
          card.setAttribute('aria-pressed', chosen ? 'true' : 'false');
          var x = fanX + i * (typeW + gapCards);
          var y = fanY + (1 - arrive) * 16;
          var rot = 0;
          var op = accountOn * arrive;
          if (selected && p < 1.02 && i !== chosenLoan) op = Math.min(op, 0.28);
          if (p >= 1) {
            op = i === chosenLoan ? Math.max(typeCarry, 0) : 0;
            x = paperLerp(x, Math.max(8, leftX), paperSpan(p, 1.02, 1.28));
            y = paperLerp(y, centerY, paperSpan(p, 1.02, 1.28));
            rot = paperLerp(rot, 0, paperSpan(p, 1.02, 1.28));
          }
          card.style.opacity = String(paperClamp(op));
          card.style.pointerEvents = paperClamp(op) > 0.2 && stage0 && chosenLoan < 0 ? 'auto' : 'none';
          card.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) rotate(' + rot.toFixed(2) + 'deg) scale(' + (chosen ? 1.04 : 1) + ')';
          card.style.zIndex = chosen ? '14' : '12';
        });
      } else {
        typeCards.forEach(function (card) {
          card.style.opacity = '0';
          card.style.pointerEvents = 'none';
          card.classList.remove('is-chosen', 'is-on');
        });
        var typesW = Math.min(L.w - 8, 320);
        typesY = Math.max(4, centerY - 72);
        mobileCardY = Math.min(L.h - L.cardH - 4, typesY + 50);
        paperPlace(account, centerX, mobileCardY, 1, 0);
        if (account) account.style.zIndex = '4';
        if (types) {
          types.style.width = typesW + 'px';
          paperPlace(types, (L.w - typesW) / 2, typesY, 1, accountOn * leavePick);
          types.querySelectorAll('span').forEach(function (item, i) {
            var arrive = cardIn(i);
            item.style.opacity = String(arrive);
            item.classList.toggle('is-on', arrive > 0.55);
            item.classList.toggle('is-chosen', i === chosenLoan && selected && p < 1.02);
            item.classList.toggle('is-choice', stage0 && chosenLoan < 0);
            item.classList.toggle('is-dim', selected && p < 1.02 && i !== chosenLoan);
            item.setAttribute('role', 'button');
            item.setAttribute('tabindex', stage0 && chosenLoan < 0 ? '0' : '-1');
            item.setAttribute('aria-pressed', i === chosenLoan && selected ? 'true' : 'false');
          });
        }
      }
      if (account && desktopTypes) account.style.zIndex = '4';
      var pickDoc = document.getElementById('las-pick-doc');
      var pickId = document.getElementById('las-pick-id');
      var pickDocLabel = document.getElementById('las-pick-doc-label');
      var pickIdLabel = document.getElementById('las-pick-id-label');
      var pickCaption = document.getElementById('las-pick-caption');
      var pickCursor = document.getElementById('las-pick-cursor');
      var docArrive = selected ? 1 : 0;
      var idArrive = selected ? 1 : 0;
      var captionOn = stage0 ? leavePick : 0;
      lasBoard.setAttribute('data-beat', stage0 ? (selected ? 'chosen' : 'choose') : '');
      lasBoard.classList.toggle('is-settled', stage0 && selected);
      lasBoard.classList.toggle('is-awaiting-choice', stage0 && chosenLoan < 0);
      lasBoard.classList.toggle('is-nudged', stage0 && chosenLoan < 0 && !!(window.__nftiLasChoice && window.__nftiLasChoice.nudge));
      if (loanPick) {
        var docEm = pickDoc && pickDoc.querySelector('em');
        if (docEm) docEm.textContent = loanPick.doc;
        if (pickDocLabel) pickDocLabel.textContent = loanPick.doc;
        var loanType = document.getElementById('las-loan-type');
        if (loanType) loanType.textContent = loanPick.name;
      }
      var objW = Math.min(156, (L.w - 28) / 2);
      var objH = 68;
      var rowY = desktopTypes ? Math.min(L.h - objH - 28, fanY + typeH + 18) : Math.min(L.h - objH - 28, typesY + 52);
      if (rowY < 8) rowY = 8;
      var docX = desktopTypes ? Math.max(8, L.w / 2 - objW - 8) : (L.w - objW) / 2;
      var idX = desktopTypes ? Math.min(L.w - objW - 8, L.w / 2 + 8) : (L.w - objW) / 2;
      var idY = desktopTypes ? rowY : Math.min(L.h - objH - 22, rowY + objH + 22);
      if (pickCaption) {
        var waiting = stage0 && chosenLoan < 0;
        var prompt = pickCaption.querySelector('.las-pick-prompt') || pickCaption;
        prompt.textContent = waiting ? 'Choose a loan type to begin' : (loanPick ? ('Selected ' + loanPick.name) : '');
        pickCaption.style.opacity = String(captionOn);
        pickCaption.style.bottom = 'auto';
        pickCaption.style.left = '50%';
        pickCaption.style.transform = 'translateX(-50%)';
        var promptTop = desktopTypes ? Math.max(4, fanY - 72) : Math.max(4, typesY - 68);
        pickCaption.style.top = promptTop + 'px';
      }
      if (pickDoc) {
        pickDoc.style.width = objW + 'px';
        pickDoc.style.height = objH + 'px';
        paperPlace(pickDoc, docX, rowY + (1 - docArrive) * 14, 1, docArrive * leavePick);
      }
      if (pickDocLabel) {
        pickDocLabel.style.width = objW + 'px';
        pickDocLabel.style.transform = 'translate(' + docX.toFixed(1) + 'px,' + (rowY + objH + 4).toFixed(1) + 'px)';
        pickDocLabel.style.opacity = String(docArrive * leavePick);
      }
      if (pickId) {
        pickId.style.width = objW + 'px';
        pickId.style.height = objH + 'px';
        paperPlace(pickId, idX, idY + (1 - idArrive) * 14, 1, idArrive * leavePick);
      }
      if (pickIdLabel) {
        pickIdLabel.style.width = objW + 'px';
        pickIdLabel.style.transform = 'translate(' + idX.toFixed(1) + 'px,' + (idY + objH + 4).toFixed(1) + 'px)';
        pickIdLabel.style.opacity = String(idArrive * leavePick);
      }
      if (pickCursor) {
        var anchor = desktopTypes ? typeCards[0] : (types && types.querySelector('[data-type="0"]'));
        if (false && anchor && selected && p < 1.02) {
          var boardBox = lasBoard.getBoundingClientRect();
          var cardBox = anchor.getBoundingClientRect();
          var tapX = cardBox.left - boardBox.left + cardBox.width * 0.62;
          var tapY = cardBox.top - boardBox.top + cardBox.height * 0.55;
          pickCursor.style.setProperty('--tap-x', tapX.toFixed(1) + 'px');
          pickCursor.style.setProperty('--tap-y', tapY.toFixed(1) + 'px');
          pickCursor.style.transform = 'translate(' + tapX.toFixed(1) + 'px,' + tapY.toFixed(1) + 'px)';
          if (pickCursor.dataset.armed !== '1') {
            pickCursor.dataset.armed = '1';
            pickCursor.classList.remove('is-on');
            void pickCursor.offsetWidth;
            pickCursor.classList.add('is-on');
          }
        } else if (pickCursor.dataset.armed === '1' && (!selected || beat.ms >= beat.selectEnd + 80 || p >= 1.02)) {
          pickCursor.dataset.armed = '0';
          pickCursor.classList.remove('is-on');
        }
      }
      var docsClock = window.__nftiLasDocsClock;
      if (loanPick && p >= 1 && p < 2.2) {
        if (!docsClock || docsClock.loan !== loanPick.name) {
          docsClock = window.__nftiLasDocsClock = { loan: loanPick.name, start: performance.now() };
        }
      } else if (p < 1 || p >= 2.2) {
        if (p < 1) window.__nftiLasDocsClock = null;
      }
      var docsElapsed = docsClock ? performance.now() - docsClock.start : 0;
      var docsShown = docsClock ? Math.min(4, 1 + Math.floor(docsElapsed / 1000)) : 0;
      var docsSettledAt = 3000;
      var docsHold = Math.max(4000, 1500 + 16 * 200);
      var docsLeave = 0;
      if (loanPick && docsCard && p >= 1 && p < 2.15) {
        var typeCard = typeCards[chosenLoan] || document.getElementById('las-account');
        var pairTypeW = desktopTypes ? Math.min(220, L.w * 0.28) : Math.min(L.w - 24, 280);
        var pairDocsW = desktopTypes ? Math.min(280, L.w * 0.34) : Math.min(L.w - 24, 300);
        var pairGap = desktopTypes ? 64 : 18;
        var pairW = desktopTypes ? pairTypeW + pairGap + pairDocsW : pairDocsW;
        var pairX = Math.max(8, (L.w - pairW) / 2);
        var pairY = Math.max(16, (L.h - 168) / 2);
        if (typeCard && desktopTypes) {
          typeCard.style.width = pairTypeW + 'px';
          typeCard.style.height = '96px';
          typeCard.style.opacity = String(1 - docsLeave);
          typeCard.style.transform = 'translate(' + pairX.toFixed(1) + 'px,' + pairY.toFixed(1) + 'px)';
          typeCard.style.zIndex = '6';
          var typeEm = typeCard.querySelector('em');
          if (typeEm) typeEm.textContent = loanPick.name;
          var typeSpan = typeCard.querySelector('span');
          if (typeSpan) typeSpan.textContent = 'LOAN TYPE';
        }
        docsCard.style.width = pairDocsW + 'px';
        docsCard.style.height = 'auto';
        var docsX = desktopTypes ? pairX + pairTypeW + pairGap : pairX;
        var docsY = desktopTypes ? pairY : pairY + 148;
        paperPlace(docsCard, docsX + docsLeave * 36, docsY, 1, docsOn * (1 - docsLeave * 0.15));
        var link = document.getElementById('las-doc-link');
        if (link && desktopTypes) {
          link.style.width = (pairGap - 12) + 'px';
          link.style.transform = 'translate(' + (pairX + pairTypeW + 6).toFixed(1) + 'px,' + (pairY + 64).toFixed(1) + 'px)';
          link.style.opacity = String(docsOn * (1 - docsLeave));
        }
      } else {
        paperPlace(docsCard, desktopTypes && p < 1.7 ? rightX : centerX, centerY, 1, docsOn);
        var linkOff = document.getElementById('las-doc-link');
        if (linkOff) linkOff.style.opacity = '0';
      }
      if (docsCard) {
        docsCard.style.zIndex = '4';
        docsCard.querySelectorAll('[data-doc]').forEach(function (item, i) {
          if (loanPick && loanPick.docs[i]) item.textContent = loanPick.docs[i];
          var on = docsClock ? i < docsShown : p > 1.2 + i * 0.12;
          item.classList.toggle('is-on', on);
          item.style.opacity = on ? '1' : '0';
          if (docsLeave > 0) item.style.transform = 'translateX(' + (docsLeave * 28).toFixed(1) + 'px)';
          else item.style.transform = '';
        });
      }
      var reviewOn = paperSpan(p, 3.05, 3.3) * (1 - paperSpan(p, 4.02, 4.22));
      if (review) {
        review.style.width = Math.min(L.w - 8, 280) + 'px';
        paperPlace(review, (L.w - Math.min(L.w - 8, 280)) / 2, Math.min(L.h - 70, centerY + L.cardH + 8), 1, reviewOn);
      }
      var branchOn = paperSpan(p, 4.05, 4.3) * (1 - paperSpan(p, 5.02, 5.22));
      if (branch) {
        branch.style.width = Math.min(L.w - 8, 300) + 'px';
        paperPlace(branch, (L.w - Math.min(L.w - 8, 300)) / 2, Math.min(L.h - 92, centerY + L.cardH + 8), 1, branchOn);
      }

      var split = paperSpan(p, 2.55, 2.9);
      var intakeX = paperLerp(centerX, leftX, split);
      var scanLift = paperSpan(p, 2.05, 2.28) * (1 - paperSpan(p, 3.0, 3.25));
      var intakeY = paperLerp(centerY, Math.max(6, centerY - 52), scanLift);
      var intakeOpacity = paperSpan(p, 2.02, 2.2);
      if (p > 2.7) intakeOpacity = paperLerp(intakeOpacity, 0.42, paperSpan(p, 2.7, 3.0));
      if (p > 3.0) intakeOpacity = paperLerp(0.42, 0, paperSpan(p, 3.0, 3.25));
      paperPlace(doc, intakeX, intakeY, 1, intakeOpacity);
      if (scan) {
        scan.style.opacity = p > 2 && p < 2.7 ? '1' : '0';
        scan.style.transform = 'translateY(' + (paperSpan(p, 2, 2.7) * (L.cardH - 16)).toFixed(1) + 'px)';
      }
      ['borrower', 'income', 'property', 'employer'].forEach(function (name) {
        var line = doc.querySelector('[data-line="' + name + '"]');
        if (line) line.style.opacity = p > 2.2 ? '0.45' : '1';
      });

      var recordIn = paperSpan(p, 2.7, 3.05);
      var recordX = paperLerp(L.w + 8, rightX, recordIn);
      var recordOpacity = p < 2.7 ? 0 : recordIn;
      var stackScale = 1;
      var stackX = rightX;
      var stackY = paperLerp(centerY, intakeY, split * (1 - paperSpan(p, 3.28, 3.55)));
      if (p > 6.2) {
        var sealMove = paperSpan(p, 6.2, 6.8);
        stackX = paperLerp(rightX, centerX, sealMove);
      }
      if (p > 7.15) {
        var hand = paperSpan(p, 7.15, 7.85);
        stackX = paperLerp(centerX, leftX, hand);
      }
      if (p > 3.28 && p < 5.0) {
        stackX = paperLerp(rightX, centerX, paperSpan(p, 3.28, 3.55));
      }
      paperPlace(record, stackX, stackY, stackScale, recordOpacity);
      record.style.zIndex = '4';

      var chipNames = ['borrower', 'income', 'property', 'employer'];
      chipNames.forEach(function (name, i) {
        var chip = lasBoard.querySelector('[data-chip="' + name + '"]');
        var line = doc.querySelector('[data-line="' + name + '"]');
        var field = record.querySelector('[data-field="' + name + '"]');
        var lift = paperSpan(p, 2.35 + i * 0.12, 2.52 + i * 0.12);
        var fly = paperSpan(p, 2.72 + i * 0.08, 2.95 + i * 0.08);
        var startX = intakeX + (line ? line.offsetLeft : 12);
        var startY = intakeY + (line ? line.offsetTop : 28 + i * 16);
        var holdX = intakeX + (i % 2) * 78;
        var holdY = intakeY + L.cardH + 8 + Math.floor(i / 2) * 24;
        var endX = stackX + (field ? field.offsetLeft : 12);
        var endY = stackY + (field ? field.offsetTop : 28 + i * 16);
        var x = paperLerp(startX, holdX, lift);
        var y = paperLerp(startY, holdY, lift);
        if (fly > 0) {
          x = paperLerp(holdX, endX, fly);
          y = paperLerp(holdY, endY, fly);
        }
        var opacity = lift > 0.05 && fly < 0.92 ? 1 : 0;
        if (p < 2.35) opacity = 0;
        paperPlace(chip, x, y, 1, opacity);
        if (field) field.classList.toggle('is-on', fly > 0.85 || p > 3.05);
      });

      ['credit'].forEach(function (name) {
        var card = lasBoard.querySelector('[data-paper="' + name + '"]');
        var field = record.querySelector('[data-field="' + name + '"]');
        var enter = paperSpan(p, 4.2, 4.45);
        var opacity = p < 4.2 ? 0 : enter * (1 - paperSpan(p, 4.7, 4.95));
        if (card) {
          var creditOn = paperSpan(p, 4.12, 4.38) * (1 - paperSpan(p, 4.88, 5.04));
          paperPlace(card, leftX, centerY, 1, creditOn);
        }
        if (field) field.classList.toggle('is-on', p > 4.55);
      });
      ['employment', 'asset'].forEach(function (name) {
        var chip = lasBoard.querySelector('[data-chip="' + name + '"]');
        if (chip) paperPlace(chip, 0, 0, 1, 0);
        var field = record.querySelector('[data-field="' + name + '"]');
        if (field) field.classList.toggle('is-on', p > 3.05);
      });

      var id = document.getElementById('las-id');
      var off = document.getElementById('las-id-off');
      var idEnter = paperSpan(p, 5.06, 5.26);
      var idFocus = paperSpan(p, 5.18, 5.38);
      var idLeave = paperSpan(p, 5.72, 6.12);
      var focus = idFocus * (1 - idLeave);
      var detailX = (L.w - L.idW) / 2;
      var detailY = Math.max(4, (L.h - L.idH - 148) / 2);
      var web3 = record.querySelector('[data-field="web3"]');
      var miniW = Math.min(L.cardW - 16, L.w > 800 ? 128 : 116);
      var tabScale = miniW / L.idW;
      var settle = idLeave > 0 ? 1 : 0;
      if (settle > 0 && p < 6.05) stackX = centerX;
      var idScale = 1;
      var idX = detailX;
      var idY = paperLerp(detailY + 16, detailY, idEnter);
      var shrink = paperClamp(idLeave / 0.72);
      var dock = paperClamp((idLeave - 0.72) / 0.28);
      function slotFor(scale, originX, originY) {
        var labelBottom = originY + (web3.getBoundingClientRect().bottom - record.getBoundingClientRect().top) * scale;
        var recordBottom = originY + L.cardH * scale;
        var room = recordBottom - labelBottom - 8;
        var h = Math.min(L.idH * tabScale * scale, Math.max(46, room));
        var w = h * 1.586;
        var maxW = L.cardW * scale - 12;
        if (w > maxW) { w = maxW; h = w / 1.586; }
        var x = originX + L.cardW * scale - w - 6;
        var y = labelBottom + 4;
        if (y + h > recordBottom - 4) y = recordBottom - h - 4;
        if (y < labelBottom + 3) y = labelBottom + 3;
        return { x: x, y: y, scale: w / L.idW };
      }
      if (idLeave > 0) {
        idScale = paperLerp(1, tabScale, shrink);
        idX = (L.w - L.idW * idScale) / 2;
        idY = paperLerp(detailY, Math.max(4, detailY - 8), shrink);
        if (dock > 0) {
          var slot = slotFor(1, stackX, stackY);
          idScale = paperLerp(idScale, slot.scale, dock);
          idX = paperLerp(idX, slot.x, dock);
          idY = paperLerp(idY, slot.y, dock);
        }
      }
      paperPlace(id, idX, idY, idScale, p < 5.06 ? 0 : idEnter);
      id.style.zIndex = '8';
      id.style.setProperty('--id-scale', String(Math.max(0.12, idScale)));
      var body = id.querySelector('.id-card-body');
      var mini = id.querySelector('.id-mini');
      var detailFade = 1 - paperClamp((idLeave - 0.42) / 0.22);
      var miniFade = paperClamp((idLeave - 0.5) / 0.2);
      if (p >= 6.12) { detailFade = 0; miniFade = 1; }
      if (body) body.style.opacity = String(detailFade);
      if (mini) mini.style.opacity = String(miniFade);
      var reveal = paperClamp((p - 5.32) / 0.36);
      id.querySelectorAll('.id-attest li').forEach(function (line, i) {
        line.classList.toggle('is-on', reveal > 0.12 + i * 0.14 || p > 6);
      });
      if (off) {
        var offY = detailY + L.idH + 12;
        paperPlace(off, detailX, offY, 1, focus > 0.2 ? paperLerp(0, 1, paperSpan(focus, 0.2, 0.7)) * (1 - paperClamp(idLeave / 0.28)) : 0);
        off.querySelectorAll('.id-off').forEach(function (line, i) {
          var strike = p > 6 ? 1 : paperClamp((reveal - 0.42 - i * 0.08) / 0.1);
          line.style.setProperty('--strike', String(strike));
        });
      }
      if (p >= 4.92 && p < 6.12) {
        var recordBack = p < 5.04 ? 1 - paperSpan(p, 5.02, 5.16) : 0;
        if (dock > 0.82) recordBack = paperLerp(0, 1, (dock - 0.82) / 0.18);
        paperPlace(record, p < 5.04 ? rightX : stackX, stackY, 1, recordBack);
        paperPlace(doc, intakeX, intakeY, 1, 0);
      } else if (settle > 0 && p < 6.05) {
        paperPlace(record, stackX, stackY, 1, 1);
      }
      if (web3) web3.classList.toggle('is-on', idLeave > 0.82 || p > 6.05);
      var seal = document.getElementById('las-seal');
      if (seal) seal.style.opacity = '0';

      var verifiedT = paperSpan(p, 6.08, 6.42);
      var reviewOp = 1 - paperClamp(verifiedT / 0.46);
      var verifiedOp = paperClamp((verifiedT - 0.54) / 0.46);
      var reviewBadge = lasBadge.querySelector('.badge-review');
      var verifiedBadge = lasBadge.querySelector('.badge-verified');
      if (reviewBadge) {
        reviewBadge.style.opacity = String(reviewOp);
        reviewBadge.style.transform = 'scale(' + paperLerp(1, 0.96, 1 - reviewOp).toFixed(3) + ')';
      }
      if (verifiedBadge) {
        verifiedBadge.style.opacity = String(verifiedOp);
        verifiedBadge.style.transform = 'scale(' + paperLerp(0.94, 1, verifiedOp).toFixed(3) + ')';
      }
      lasBadge.classList.toggle('is-verified', verifiedOp > 0.5);
      lasBadge.style.borderColor = verifiedOp > 0 ? '#39FF7A' : '#2DA8FF';
      lasBadge.style.color = verifiedOp > 0 ? '#39FF7A' : '#2DA8FF';
      document.getElementById('las-title').textContent = (p > 6.15 ? 'SEALED' : 'RECORD') + (loanPick ? ' · ' + loanPick.name.toUpperCase() : '');

      var end = paperSpan(p, 6.05, 6.4);
      var recordEndX = (L.w - L.cardW) / 2;
      var recordEndY = 4;
      var ledgerH = 34;
      var gap = 10;
      var recordScale = Math.min(1, (L.h - ledgerH - gap * 2 - 8) / (L.cardH * 2));
      if (end > 0) {
        stackX = paperLerp(stackX, recordEndX, end);
        stackY = paperLerp(stackY, recordEndY, end);
        paperPlace(record, stackX, stackY, paperLerp(1, recordScale, end), 1);
        record.style.zIndex = '5';
      }
      var shownScale = end > 0 ? paperLerp(1, recordScale, end) : 1;
      if (p >= 6.12) {
        var bound = slotFor(shownScale, stackX, stackY);
        paperPlace(id, bound.x, bound.y, bound.scale, 1);
        id.style.zIndex = '8';
        id.style.setProperty('--id-scale', String(Math.max(0.12, bound.scale)));
        var boundBody = id.querySelector('.id-card-body');
        var boundMini = id.querySelector('.id-mini');
        if (boundBody) boundBody.style.opacity = '0';
        if (boundMini) boundMini.style.opacity = '1';
      }

      var ledger = document.getElementById('las-ledger');
      var ledgerIn = paperSpan(p, 6.28, 6.58);
      var ledgerW = ledger.offsetWidth || Math.min(L.w - 12, 420);
      var ledgerX = (L.w - ledgerW) / 2;
      var shownRecordH = L.cardH * shownScale;
      var ledgerY = recordEndY + shownRecordH + gap;
      var ledgerOpacity = p < 6.28 ? 0 : ledgerIn;
      paperPlace(ledger, ledgerX, ledgerY, 1, ledgerOpacity);
      ledger.style.zIndex = '6';
      var hash = document.getElementById('las-hash');
      var hashT = paperSpan(p, 6.48, 6.92);
      paperPlace(hash, paperLerp(stackX + 16, ledgerX + ledgerW - 78, hashT), paperLerp(stackY + shownRecordH - 26, ledgerY + 8, hashT), 1, hashT > 0.02 && hashT < 0.78 ? 1 : 0);
      hash.style.zIndex = '9';
      var tick = document.getElementById('las-ledger-tick');
      if (tick) tick.style.opacity = String(paperSpan(p, 6.9, 7.08));
      if (p > 6.95) noteStoryKey(lasStory, 6);
      if (p > 7.85) noteStoryKey(lasStory, 7);

      var under = document.getElementById('las-underwrite');
      var underIn = paperSpan(p, 7.12, 7.42);
      var underScale = recordScale;
      var underX = (L.w - L.cardW * underScale) / 2;
      var underY = ledgerY + ledgerH + gap;
      if (underY + L.cardH * underScale > L.h - 2) underY = Math.max(ledgerY + ledgerH + 6, L.h - L.cardH * underScale - 2);
      paperPlace(under, underX, underY, underScale, underIn);
      under.style.zIndex = '7';
      if (p > 7.42) {
        var land = paperSpan(p, 7.42, 7.9);
        var landY = paperLerp(recordEndY, Math.max(recordEndY, ledgerY - L.cardH * recordScale - 8), land);
        paperPlace(record, recordEndX, landY, recordScale, 1);
        record.style.zIndex = '5';
        var landed = slotFor(recordScale, recordEndX, landY);
        paperPlace(id, landed.x, landed.y, landed.scale, 1);
        id.style.zIndex = '8';
        id.style.setProperty('--id-scale', String(Math.max(0.12, landed.scale)));
      }

      if (index === 1 && local >= 0.58) noteStoryKey(lasStory, 1);
      if (index === 2 && local >= 0.96) noteStoryKey(lasStory, 2);
      if (index === 3 && local >= 0.58) noteStoryKey(lasStory, 3);
      if (index === 4 && local >= 0.96) noteStoryKey(lasStory, 4);
      if (index === 5 && local >= 0.98) noteStoryKey(lasStory, 5);
      if (index === 6 && local >= 0.98) noteStoryKey(lasStory, 6);
      if (index === 7 && local >= 0.92) noteStoryKey(lasStory, 7);
      paintNarration('las-slide-now', 'las-slide-next', 'las-count', lasNarration, index, local);
    }
    var lasLoanOptions = [
      { name: 'Purchase', doc: 'Purchase agreement', docs: ['Purchase agreement · checked', 'Paystub · checked', 'Bank statement · checked', 'ID · checked'] },
      { name: 'Refinance', doc: 'Payoff statement', docs: ['Payoff statement · checked', 'Current mortgage statement · checked', 'Paystub · checked', 'ID · checked'] },
      { name: 'Cash-out', doc: 'Cash-out purpose', docs: ['Cash-out purpose · checked', 'Paystub · checked', 'Bank statement · checked', 'ID · checked'] },
      { name: 'Second mortgage', doc: 'First-lien statement', docs: ['First-lien statement · checked', 'Paystub · checked', 'Bank statement · checked', 'ID · checked'] }
    ];
    window.__nftiLasChoice = { index: -1, option: null, nudge: false, waiting: false };
    var lasChoiceTimer = 0;
    var lasNudgeTimer = 0;
    function announceLasChoice(text) {
      var live = document.getElementById('las-choice-live');
      if (live) live.textContent = text;
    }
    function resetLasChoice() {
      window.__nftiLasChoice = { index: -1, option: null, nudge: false, waiting: false };
      if (lasChoiceTimer) clearTimeout(lasChoiceTimer);
      if (lasNudgeTimer) clearTimeout(lasNudgeTimer);
      lasChoiceTimer = 0;
      lasNudgeTimer = 0;
      announceLasChoice('');
    }
    function armLasChoiceWait() {
      window.__nftiLasChoice.waiting = true;
      window.__nftiLasChoice.nudge = false;
      if (lasNudgeTimer) clearTimeout(lasNudgeTimer);
      lasNudgeTimer = setTimeout(function () {
        if (!window.__nftiLasChoice.waiting || window.__nftiLasChoice.index >= 0) return;
        window.__nftiLasChoice.nudge = true;
        announceLasChoice('Choose a loan type to begin');
        if (lasPlayer) lasPlayer.redraw();
      }, 12000);
      announceLasChoice('Choose a loan type to begin');
    }
    function chooseLasLoan(index) {
      if (index < 0 || index > 3) return;
      if (lasNudgeTimer) clearTimeout(lasNudgeTimer);
      lasNudgeTimer = 0;
      window.__nftiLasChoice = { index: index, option: lasLoanOptions[index], nudge: false, waiting: false };
      announceLasChoice(lasLoanOptions[index].name + ' selected. ' + lasLoanOptions[index].doc);
      if (lasPlayer) {
        lasPlayer.hold();
        lasPlayer.jumpTo(0.999);
      }
      if (typeof window.__nftiLasRailRefresh === 'function') window.__nftiLasRailRefresh();
      if (lasChoiceTimer) clearTimeout(lasChoiceTimer);
      lasChoiceTimer = setTimeout(function () {
        lasChoiceTimer = 0;
        if (typeof window.__nftiLasContinue === 'function') {
          window.__nftiLasContinue();
          return;
        }
        var story = document.getElementById('las-story');
        var pin = document.getElementById('las-pin');
        if (!story || !pin || !lasPlayer) return;
        var scrollable = Math.max(1, story.offsetHeight - pin.offsetHeight);
        var top = story.getBoundingClientRect().top + window.scrollY;
        window.scrollTo(0, top + scrollable * (1.12 / 8));
        lasPlayer.jumpTo(1.15);
        lasPlayer.release();
      }, 2800);
    }
    function bindLasChoiceControls() {
      var nodes = Array.prototype.slice.call(lasBoard.querySelectorAll('.las-type-card, #las-types span'));
      nodes.forEach(function (node) {
        if (node.dataset.choiceBound === '1') return;
        node.dataset.choiceBound = '1';
        function pick(event) {
          if (!lasBoard.classList.contains('is-awaiting-choice')) return;
          event.preventDefault();
          var index = Number(node.getAttribute('data-loan') || node.getAttribute('data-type'));
          chooseLasLoan(index);
        }
        node.addEventListener('click', pick);
        node.addEventListener('keydown', function (event) {
          if (event.key === 'Enter' || event.key === ' ') pick(event);
        });
      });
    }
    bindLasChoiceControls();
    window.__nftiLasArm = armLasChoiceWait;
    window.__nftiLasReset = resetLasChoice;
    window.__nftiLasRailRefresh = function () {
      if (typeof paintStoryRail === 'function') paintStoryRail(lasStory, 1);
    };
    var lasPlayer = null;
    function updateLas() {
      if (reduced) {
        measureLas();
        if (!lasPlayer) lasPlayer = createReducedPlayer(lasStory, lasSteps.length, renderLas);
        renderLas(lasSteps.length - 1, 1);
        var list = document.getElementById('las-static-steps');
        if (list) list.hidden = false;
        return;
      }
      if (!lasPlayer) lasPlayer = createStagePlayer(lasStory, lasPin, lasSteps.length, renderLas);
      lasPlayer.syncFromScroll();
      var lasRect = lasStory.getBoundingClientRect();
      var lasVisible = lasRect.top < viewportHeight() * 0.72 && lasRect.bottom > viewportHeight() * 0.35;
      var docsClock = window.__nftiLasDocsClock;
      if (docsClock && window.__nftiLasChoice.index >= 0) {
        var docsNeed = 3000 + Math.max(4000, 1500 + 16 * 200) + 1200;
        if (performance.now() - docsClock.start < docsNeed) {
          lasPlayer.hold();
          lasPlayer.jumpTo(1.62);
          renderLas(1, 0.62);
          if (!window.__nftiLasDocsTick) {
            window.__nftiLasDocsTick = setInterval(function () {
              if (!window.__nftiLasDocsClock || !lasPlayer) return;
              renderLas(1, 0.62);
            }, 200);
          }
          return;
        }
        if (window.__nftiLasDocsTick) {
          clearInterval(window.__nftiLasDocsTick);
          window.__nftiLasDocsTick = 0;
        }
        if (lasPlayer.progress() < 2.05) {
          var storyEl = document.getElementById('las-story');
          var pinEl = document.getElementById('las-pin');
          var scrollable = Math.max(1, storyEl.offsetHeight - pinEl.offsetHeight);
          var top = storyEl.getBoundingClientRect().top + window.scrollY;
          window.scrollTo(0, top + scrollable * (2.15 / 8));
          lasPlayer.jumpTo(2.2);
          lasPlayer.release();
        }
      }
      if (lasVisible && window.__nftiLasChoice.index < 0 && lasPlayer.progress() < 1.02) {
        lasPlayer.hold();
        if (lasPlayer.progress() < 0.2) lasPlayer.jumpTo(0.999);
        if (!window.__nftiLasChoice.waiting) armLasChoiceWait();
        renderLas(0, 0.999);
      }
    }
    measureLas();
    updateLas();
    rafScroll(updateLas);
    window.addEventListener('resize', function () { if (ignoreToolbarResize()) return; measureLas(); if (lasPlayer) lasPlayer.redraw(); else updateLas(); });
    window.addEventListener('orientationchange', function () { measureLas(); updateLas(); });
    }
  }

  var losStory = document.getElementById('los-story');
  if (losStory) {
    var losPin = document.getElementById('los-pin');
    var losBoard = document.getElementById('los-board');
    var losBadge = document.getElementById('los-badge');
    var losSteps = [
      ['received', 'File received', 'The sealed application lands with the loan officer. If OCR or credit did not happen in LAS, they run here.'],
      ['processing', 'Processing', 'Rocky organizes every document into the file: 81 items across 8 sections, and chases anything missing.'],
      ['underwriting', 'Underwriting', 'The underwriter reviews a file Rocky has already prepped. The underwriter makes the call.'],
      ['conditions', 'Conditions', 'Additional documents are requested and cleared on the same file.'],
      ['clear', 'Clear to close', 'The file is clear to close.'],
      ['closing', 'Closing', 'Closing agents and notaries, e-signature, and document control.'],
      ['funding', 'Handoff to funding', 'The closed file passes to funding, which is outside the LOS.'],
      ['milestones', 'Milestones', 'Each milestone is stamped as a token, to mitigate data corruption, shortcuts, and bias.']
    ];
    var losNarration = losSteps.map(function (step) { return [step[1], step[2]]; });
    losStory._narration = losNarration;
    var losDocSections = [
      ['Borrower documents', ['Tax Returns', 'Pay Statement', 'Bank Statement', 'Information Returns', 'Mortgage Statement', 'Investment Statement', 'Insurance Quote', 'Government Issued ID', 'DD-214', 'Award Letters']],
      ['Verifications & underwriting', ['AUS Return', 'Credit Report', 'CAIVRS', 'Written Verification of Employment', 'Verbal Verification of Employment', 'Investment Statement', 'Insurance Quote', 'Government Issued ID', 'Condo Questionnaire', 'Appraisal Report', 'Appraisal Invoice', 'Credit Report Invoice', 'Appraisal SSR', 'Interest Rate Lock Form', 'Attorney Invoice', 'Underwriting Conditional Approval', 'Change of Circumstance', 'Mortgage Insurance Quote']],
      ['Application & authorizations', ['Electronic Communications Consent Form', 'Credit Authorization Form', 'Employment Verification Form', 'Borrower Certification & Authorization', 'Tax Transcripts (4506-C)', 'Tax Payer Consent Form', 'IRS Reporting Disclosure (W-9)', 'Form SSA-89', 'Supplemental Consumer Information Form', 'Intent to Proceed', 'Appraisal Authorization Form', 'Title Insurance Authorization']],
      ['Disclosures', ['Home Loan Toolkit Acknowledgment', 'TILA Disclosure Statement', 'ECOA Disclosures', 'Fair Lending Notice', 'Anti-Steering Disclosure', 'FCRA Disclosure', 'FACT Act Notice', 'Servicing Disclosure Statement', 'Mortgage Insurance Disclosure', 'Mortgage Fraud Disclosure']],
      ['Verifications', ['Verification of Deposit', 'Asset & Liability Verification Forms', 'Identity Affidavit', 'Occupancy Affidavit', 'No Additional Debt Certification', 'US Patriot Act Form']],
      ['Property & title', ['Title Commitment', 'Title Endorsement', 'Title Insurance Policy', 'Title Quote / Preliminary Closing Disclosure', 'Plat Survey', 'Legal Description']],
      ['Closing', ['HUD-1', 'Closing Worksheet', 'Closing Instructions', 'Promissory Note', 'Mortgage Deed or Trust', 'Acknowledgment of Loan Terms', 'Notice of Right to Cancel', '1-4 Family Rider', 'Initial Amortization Schedule', 'First Payment Sheet', 'Tax and Insurance Information Sheet', 'Errors and Omissions / Compliance Agreement', 'Cover Sheet']],
      ['Insurance & escrow', ['Flood Hazard Disclosure', 'Initial Escrow Disclosure Form', 'Home Owners Insurance Requirement Disclosure', 'Notice of Right to Receive Appraisal', 'Collateral Protection Act Notice', 'Mortgage Escrow Account Act Applicability']]
    ];
    var losDocGrid = document.getElementById('los-docgrid');
    var losDocChips = [];
    var losDocCards = [];
    var losPeelAt = [];
    var losPeelDur = [];
    var losPeelTotal = 0;
    if (losDocGrid) {
      var meter = document.createElement('div');
      meter.className = 'los-doc-meter';
      meter.innerHTML = '<span>0 / 81 received</span><i></i>';
      losDocGrid.appendChild(meter);
      losDocSections.forEach(function (section, s) {
        var tile = document.createElement('article');
        tile.className = 'los-doc-tile';
        tile.setAttribute('data-section', String(s));
        var head = document.createElement('header');
        head.innerHTML = '<b></b><span></span><em></em>';
        head.querySelector('b').textContent = section[0];
        head.querySelector('span').textContent = '0/' + section[1].length + ' received';
        head.querySelector('em').textContent = '✓';
        tile.appendChild(head);
        var list = document.createElement('div');
        list.className = 'los-doc-chips';
        section[1].forEach(function (name, i) {
          var chip = document.createElement('i');
          chip.textContent = name;
          var flag = document.createElement('em');
          flag.className = 'los-doc-flag';
          chip.appendChild(flag);
          chip.setAttribute('data-doc', section[0]);
          list.appendChild(chip);
          losDocChips.push({
            el: chip,
            section: s,
            index: i,
            chase: name === 'Bank Statement' || name === 'Credit Report' || name === 'Title Commitment' || name === 'Promissory Note'
          });
        });
        tile.appendChild(list);
        losDocGrid.appendChild(tile);
      });
      var stack = document.createElement('div');
      stack.className = 'los-doc-stack';
      losDocChips.forEach(function (item, order) {
        var card = document.createElement('b');
        card.className = 'los-doc-card';
        card.textContent = item.el.textContent;
        stack.appendChild(card);
        losDocCards.push(card);
        var dur = 600;
        if (order >= 6) {
          var t = (order - 6) / 74;
          dur = 40 + (100 - 40) * Math.pow(1 - t, 1.25);
        }
        losPeelAt.push(losPeelTotal);
        losPeelDur.push(dur);
        losPeelTotal += dur;
      });
      stageAnimTable['los-story'][1] = Math.round(losPeelTotal / 0.86);
      losDocGrid.appendChild(stack);
      var rockyMark = document.createElement('div');
      rockyMark.className = 'los-doc-rocky';
      rockyMark.innerHTML = '<img src="/assets/rocky-logo-white.png" alt=""><span>Rocky</span>';
      losDocGrid.appendChild(rockyMark);
      var complete = document.createElement('div');
      complete.className = 'los-doc-complete';
      complete.textContent = 'File complete';
      losDocGrid.appendChild(complete);
    }
    if (stackedStories) {
      mountStackedStory(losStory, losSteps, function (i) {
        var cards = [
          stackCard('SEALED FILE', 'Received', ['From LAS', 'Lands with the loan officer']),
          stackCard('PROCESSING', 'Rocky works the file', ['Documents requested and filed', 'Every task leaves proof']),
          stackCard('UNDERWRITER', 'Prepped file', ['Guidelines, agency guides, overlays', 'AUS findings and consented credit', 'The underwriter makes the call']),
          stackCard('CONDITIONS', 'Same file', ['Additional documents requested', 'Cleared on the same file']),
          stackCard('CLEAR TO CLOSE', 'Conditions cleared', ['File is clear to close']),
          stackCard('CLOSING', 'Document control', ['Closing agents and notaries', 'e-signature']),
          stackCard('FUNDING', 'Outside the LOS', ['Closed file passed on']),
          stackCard('MILESTONES', 'Tokenized', ['Each milestone stamped', 'Tamper-evident by design'])
        ];
        return cards[i] || '';
      });
    } else {
    var losLayout = null;
    function measureLos() {
      var w = losBoard.clientWidth;
      var h = losBoard.clientHeight;
      var cardW = Math.min((w - 18) / 2, 168);
      if (w > 800) cardW = Math.min(210, (w - 48) / 2);
      if (w > 980) cardW = Math.min(268, (w - 72) / 2.15);
      var cardH = cardW / 0.77;
      if (cardH > h * 0.52) {
        cardH = h * 0.52;
        cardW = cardH * 0.77;
      }
      var idW = Math.min(w - 12, w > 800 ? 372 : 328);
      var idH = idW / 1.586;
      if (idH > h * 0.5) {
        idH = h * 0.5;
        idW = idH * 1.586;
      }
      losLayout = { w: w, h: h, cardW: cardW, cardH: cardH, idW: idW, idH: idH };
      losBoard.querySelectorAll('.paper-card').forEach(function (card) {
        card.style.width = cardW + 'px';
        card.style.height = cardH + 'px';
      });
      var fund = document.getElementById('los-fund');
      if (fund) {
        fund.style.width = cardW + 'px';
        fund.style.height = cardH + 'px';
      }
    }
    function renderLos(index, local) {
      if (!losLayout || losLayout.w !== losBoard.clientWidth || losLayout.h !== losBoard.clientHeight) measureLos();
      var p = index + local;
      var L = losLayout;
      var centerX = (L.w - L.cardW) / 2;
      var centerY = Math.max(8, (L.h - L.cardH) / 2 - 18);
      losBoard.setAttribute('data-step', losSteps[index][0]);
      var file = document.getElementById('los-file');
      var fileIn = paperSpan(p, 0.02, 0.35);
      var fileY = paperLerp(-L.cardH - 8, centerY, fileIn);
      var handoff = paperSpan(p, 6.15, 6.55);
      var narrow = L.w < 720;
      var fileX = centerX;
      if (handoff > 0 && !narrow) fileX = paperLerp(centerX, Math.max(4, (L.w - L.cardW * 2 - 12) / 2), handoff);
      if (handoff > 0 && narrow) fileY = paperLerp(fileY, 38, handoff);
      paperPlace(file, fileX, fileY, 1, 1);
      file.style.zIndex = '4';
      var tab = document.getElementById('los-id-tab');
      if (tab) tab.style.opacity = String(paperSpan(p, 0.2, 0.45));

      var fieldAt = { received: 0.25, processing: 1.35, underwriting: 2.35, conditions: 3.35, clear: 4.35, closing: 5.35 };
      Object.keys(fieldAt).forEach(function (name) {
        var field = file.querySelector('[data-field="' + name + '"]');
        if (field) field.classList.toggle('is-on', p > fieldAt[name]);
      });
      var badges = ['RECEIVED', 'PROCESSING', 'UNDERWRITING', 'CONDITIONS', 'CLEAR', 'CLOSING', 'CLOSED', 'MILESTONES'];
      losBadge.textContent = badges[Math.min(badges.length - 1, index)];
      losBadge.classList.toggle('is-verified', index >= 4);
      file.classList.toggle('is-clear', index === 4);
      file.classList.toggle('is-closing', index === 5);
      document.getElementById('los-title').textContent = index >= 6 ? 'CLOSED FILE' : 'SEALED FILE';

      var process = document.getElementById('los-process');
      var processOn = paperSpan(p, 1.02, 1.12) * (1 - paperSpan(p, 1.16, 1.26));
      var docPhase = 0;
      if (p >= 1 && p < 2) docPhase = paperSpan(p, 1, 1.05);
      else if (p >= 2 && p < 2.12) docPhase = 1 - paperSpan(p, 2, 2.12);
      if (docPhase > 0.2) processOn = 0;
      if (process) {
        process.style.width = Math.min(L.w - 8, 320) + 'px';
        var processH = process.offsetHeight || 88;
        var mileTop = Math.max(4, L.h - 78);
        var processY = Math.min(mileTop - processH - 36, centerY + L.cardH + 8);
        if (processY < 36) processY = 36;
        paperPlace(process, (L.w - Math.min(L.w - 8, 320)) / 2, processY, 1, processOn);
      }
      var taskPhase = 0;
      if (docPhase > 0) {
        paperPlace(file, fileX, fileY, 1, 1 - docPhase);
      }
      if (losPin) {
        var docsOn = docPhase > 0.35;
        if (losPin.classList.contains('is-docs') !== docsOn) {
          losPin.classList.toggle('is-docs', docsOn);
          measureLos();
          L = losLayout;
        }
      }
      if (index >= 2) docPhase = 0;
      if (losDocGrid) {
        losDocGrid.style.opacity = String(docPhase);
        losDocGrid.style.visibility = docPhase > 0.05 ? 'visible' : 'hidden';
        var localDoc = p >= 2 ? 1 : Math.max(0, Math.min(1, p - 1));
        var appear = paperClamp(localDoc / 0.05);
        var peelT = paperClamp((localDoc - 0.06) / 0.86);
        var finish = paperClamp((localDoc - 0.93) / 0.07);
        var tiles = losDocGrid.querySelectorAll('.los-doc-tile');
        var mobileDocs = L.w < 720;
        var cols = mobileDocs ? 2 : 4;
        var rows = mobileDocs ? 4 : 2;
        var gap = 6;
        var stackBand = mobileDocs ? Math.min(108, L.h * 0.24) : 0;
        var gridTop = stackBand + 16;
        var gridH = Math.max(120, L.h - gridTop - 4);
        var tileW = (L.w - gap * (cols - 1)) / cols;
        var tileH = (gridH - gap * (rows - 1)) / rows;
        var peelMs = peelT * losPeelTotal;
        var flying = -1;
        var landedCount = 0;
        losDocChips.forEach(function (item, order) {
          var start = losPeelAt[order];
          var dur = losPeelDur[order];
          var localFly = (peelMs - start) / Math.max(1, dur);
          item.fly = localFly;
          if (localFly >= 1) landedCount += 1;
          else if (localFly > 0 && flying < 0) flying = order;
        });
        tiles.forEach(function (tile, s) {
          var col = s % cols;
          var row = Math.floor(s / cols);
          tile.style.width = tileW + 'px';
          tile.style.height = tileH + 'px';
          tile.style.left = (col * (tileW + gap)).toFixed(1) + 'px';
          tile.style.top = (gridTop + row * (tileH + gap)).toFixed(1) + 'px';
          var settle = finish > 0 ? paperLerp(1, 0.94, finish) : 1;
          tile.style.transform = 'translateY(' + ((1 - appear) * 10).toFixed(1) + 'px) scale(' + settle.toFixed(3) + ')';
          tile.style.opacity = String(appear);
          var chips = tile.querySelectorAll('.los-doc-chips i');
          var got = 0;
          chips.forEach(function (chip, i) {
            var order = 0;
            for (var k = 0; k < s; k++) order += losDocSections[k][1].length;
            order += i;
            var item = losDocChips[order];
            var landed = item.fly >= 1;
            if (landed && !item.landedAt) item.landedAt = performance.now();
            if (!landed) item.landedAt = 0;
            var requesting = item.chase && landed && peelT < 1 && item.landedAt && (performance.now() - item.landedAt < 780);
            var received = landed && (!item.chase || !requesting);
            var pulsing = requesting && !received;
            var pulse = 0.62 + 0.38 * (0.5 + 0.5 * Math.sin(performance.now() / 130));
            chip.style.opacity = landed ? String(pulsing ? pulse : 1) : '0';
            chip.style.transform = pulsing ? 'scale(' + (1.04 + 0.04 * Math.sin(performance.now() / 130)).toFixed(3) + ')' : 'none';
            chip.classList.toggle('is-requested', pulsing);
            chip.classList.toggle('is-received', received);
            chip.classList.toggle('is-current', order === flying);
            var flag = chip.querySelector('.los-doc-flag');
            if (flag) flag.textContent = pulsing ? '· Requested' : (received ? '✓' : '');
            if (received) got += 1;
          });
          var counter = tile.querySelector('header span');
          if (counter) counter.textContent = got + '/' + chips.length + ' received';
          var sectionDone = got === chips.length && chips.length > 0;
          tile.classList.toggle('is-active', flying >= 0 && losDocChips[flying].section === s);
          tile.classList.toggle('is-done', sectionDone);
        });
        var stackX = L.w / 2;
        var stackY = mobileDocs ? stackBand * 0.5 : L.h * 0.48;
        var cardW = mobileDocs ? Math.min(138, L.w * 0.44) : 176;
        var cardH = mobileDocs ? 22 : 30;
        var remaining = Math.max(0, losDocCards.length - landedCount);
        losDocCards.forEach(function (card, order) {
          var item = losDocChips[order];
          var depth = order - landedCount;
          var restX = stackX - cardW / 2 + ((order * 17) % 9 - 4) * (mobileDocs ? 2.6 : 3.8);
          var restY = stackY - cardH / 2 + ((order * 13) % 7 - 3) * (mobileDocs ? 1.5 : 2.2) + Math.max(0, depth) * (mobileDocs ? 0.42 : 0.58);
          var rot = ((order * 11) % 13 - 6) * 2.6;
          if (order === flying) {
            var chip = item.el;
            var gridBox = losDocGrid.getBoundingClientRect();
            var chipBox = chip.getBoundingClientRect();
            var destX = chipBox.left - gridBox.left;
            var destY = chipBox.top - gridBox.top;
            var fly = paperClamp(item.fly);
            var ease = fly < 0.5 ? 2 * fly * fly : 1 - Math.pow(-2 * fly + 2, 2) / 2;
            var x = paperLerp(restX, destX, ease);
            var y = paperLerp(restY, destY, ease);
            var scale = paperLerp(1, Math.max(0.55, chipBox.width / cardW), ease);
            var chasePulse = item.chase && fly > 0.55 ? 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(performance.now() / 130)) : 1;
            card.style.width = cardW + 'px';
            card.style.height = cardH + 'px';
            card.style.opacity = String(docPhase * appear * chasePulse);
            card.style.zIndex = '96';
            card.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) rotate(' + (rot * (1 - ease)).toFixed(2) + 'deg) scale(' + scale.toFixed(3) + ')';
            card.classList.toggle('is-requested', item.chase && fly > 0.55);
            card.classList.toggle('is-top', true);
            card.textContent = item.chase && fly > 0.55 ? item.el.childNodes[0].textContent + ' · Requested' : item.el.childNodes[0].textContent;
          } else if (order >= landedCount && depth < remaining && appear > 0) {
            var pileOpacity = depth === 0 ? 1 : Math.max(0.18, 0.92 - depth * 0.018);
            card.style.width = cardW + 'px';
            card.style.height = cardH + 'px';
            card.style.opacity = String(docPhase * appear * pileOpacity);
            card.style.zIndex = String(90 - depth);
            card.style.transform = 'translate(' + restX.toFixed(1) + 'px,' + restY.toFixed(1) + 'px) rotate(' + rot.toFixed(2) + 'deg)';
            card.classList.toggle('is-requested', false);
            card.classList.toggle('is-top', depth === 0);
            card.textContent = item.el.childNodes[0].textContent;
          } else {
            card.style.opacity = '0';
            card.style.zIndex = '0';
            card.classList.remove('is-top');
          }
        });
        var meter = losDocGrid.querySelector('.los-doc-meter');
        if (meter) {
          meter.style.opacity = String(appear);
          meter.querySelector('span').textContent = landedCount + ' / 81 received';
          meter.querySelector('i').style.transform = 'scaleX(' + (landedCount / 81).toFixed(3) + ')';
        }
        var mark = losDocGrid.querySelector('.los-doc-rocky');
        if (mark) {
          var mw = mark.offsetWidth || 72;
          mark.style.opacity = String(docPhase * appear * (finish > 0.7 ? 1 - finish : 1));
          mark.style.transform = 'translate(' + (stackX + cardW * 0.42).toFixed(1) + 'px,' + (stackY - 28).toFixed(1) + 'px)';
        }
        var complete = losDocGrid.querySelector('.los-doc-complete');
        if (complete) {
          complete.style.opacity = String(finish);
          complete.style.transform = 'translate(-50%, -50%) scale(' + paperLerp(0.92, 1, finish).toFixed(3) + ')';
        }
        if (landedCount >= losDocChips.length && finish > 0.98) noteStoryKey(losStory, 1);
      }
      var roles = document.getElementById('los-roles');
      if (roles) {
        roles.style.width = Math.min(L.w - 8, 340) + 'px';
        paperPlace(roles, (L.w - Math.min(L.w - 8, 340)) / 2, 4, 1, paperSpan(p, 0.35, 0.6) * (1 - paperSpan(p, 6.05, 6.25)));
        roles.querySelectorAll('span').forEach(function (item, i) {
          var on = i === 0 ? p > 0.4 : i === 1 ? p > 1.15 : p > 2.15;
          item.classList.toggle('is-on', on);
        });
      }
      var miles = document.getElementById('los-miles');
      if (miles) {
        miles.style.width = Math.min(L.w - 8, 360) + 'px';
        var mileY = Math.max(4, L.h - 78);
        paperPlace(miles, (L.w - Math.min(L.w - 8, 360)) / 2, mileY, 1, paperSpan(p, 0.15, 0.4) * (1 - taskPhase * 0.92));
        miles.querySelectorAll('li').forEach(function (item, i) {
          item.classList.toggle('is-on', p > 0.45 + i);
        });
      }
      if (docPhase > 0) {
        if (roles) roles.style.opacity = '0';
        if (miles) miles.style.opacity = '0';
      }
      var fund = document.getElementById('los-fund');
      var fundIn = paperSpan(p, 6.2, 6.55);
      if (fund) {
        var fundX = narrow ? centerX : fileX + L.cardW + 12;
        var fundY = narrow ? Math.min(L.h - L.cardH - 82, fileY + L.cardH + 8) : centerY;
        paperPlace(fund, fundX, fundY, 1, fundIn);
        fund.style.zIndex = '5';
      }
      var tasks = document.getElementById('los-tasks');
      var signoff = document.getElementById('los-signoff');
      var filedNow = document.getElementById('los-filed-now');
      var taskOn = taskPhase;
      var fileScale = taskPhase > 0 && narrow ? 0.86 : 1;
      var fileBottom = fileY + L.cardH * fileScale;
      if (tasks) {
        var taskW = Math.min(L.w - 8, narrow ? L.w - 8 : 240);
        var taskY = narrow ? fileBottom + 8 : Math.max(40, fileY);
        var taskX = narrow ? (L.w - taskW) / 2 : Math.min(L.w - taskW - 4, fileX + L.cardW + 12);
        var filedLabel = '';
        tasks.querySelectorAll('.los-task[data-task]').forEach(function (card, i) {
          var start = 1.08 + i * 0.07;
          var pick = paperSpan(p, start, start + 0.016);
          var done = paperSpan(p, start + 0.02, start + 0.034);
          var proof = paperSpan(p, start + 0.034, start + 0.048);
          var fileIn = paperSpan(p, start + 0.056, start + 0.07);
          var visible = taskOn * pick * (1 - fileIn);
          var x = paperLerp(taskX, taskX, pick);
          var y = paperLerp(taskY + 12, taskY, pick);
          if (fileIn > 0) {
            x = paperLerp(taskX, fileX + 10, fileIn);
            y = paperLerp(taskY, fileY + 36, fileIn);
          }
          card.style.width = taskW + 'px';
          paperPlace(card, x, y, paperLerp(1, 0.7, fileIn), visible);
          card.classList.toggle('is-done', done > 0.55);
          card.classList.toggle('is-proof', proof > 0.45);
          card.style.zIndex = '6';
          if (p > start + 0.068) filedLabel = card.querySelector('b').textContent + ' · proof filed';
        });
        var branchCards = {
          ask: tasks.querySelector('[data-branch="ask"]'),
          borrower: tasks.querySelector('[data-branch="borrower"]'),
          upload: tasks.querySelector('[data-branch="upload"]'),
          request: tasks.querySelector('[data-branch="request"]'),
          coe: tasks.querySelector('[data-branch="coe"]')
        };
        function showBranch(card, start, end, x, y, w) {
          if (!card) return;
          var pick = paperSpan(p, start, start + 0.025);
          var leave = paperSpan(p, end - 0.025, end);
          card.style.width = w + 'px';
          paperPlace(card, x, y, 1, taskOn * pick * (1 - leave));
          card.classList.toggle('is-done', p > start + 0.03 && p < end);
          card.classList.toggle('is-proof', p > start + 0.045 && p < end);
          card.style.zIndex = '6';
        }
        showBranch(branchCards.ask, 1.5, 1.58, taskX, taskY, taskW);
        showBranch(branchCards.borrower, 1.58, 1.66, taskX, taskY, taskW);
        var half = narrow ? L.w - 8 : 168;
        var branchY = taskY;
        showBranch(branchCards.upload, 1.66, 1.76, narrow ? 4 : taskX, branchY, half);
        showBranch(branchCards.request, 1.66, 1.78, narrow ? 4 : taskX, branchY + (narrow ? 96 : 108), half);
        if (branchCards.request && p > 1.72) {
          branchCards.request.classList.add('is-done');
          branchCards.request.classList.add('is-proof');
        }
        if (branchCards.upload && p > 1.72) branchCards.upload.style.opacity = String(Math.min(Number(branchCards.upload.style.opacity || 0), 0.72));
        showBranch(branchCards.coe, 1.76, 1.86, taskX, taskY, taskW);
        if (p > 1.54) filedLabel = 'DD-214 requested';
        if (p > 1.82) filedLabel = 'COE · proof filed';
        if (filedNow) {
          filedNow.textContent = filedLabel;
          filedNow.classList.toggle('is-on', taskOn > 0.2 && filedLabel !== '');
        }
      }
      if (signoff) {
        signoff.style.width = Math.min(L.w - 8, 360) + 'px';
        paperPlace(signoff, (L.w - Math.min(L.w - 8, 360)) / 2, Math.max(4, L.h - 68), 1, 0);
      }
      var uw = document.getElementById('los-uw');
      var uwOn = paperSpan(p, 2.04, 2.2) * (1 - paperSpan(p, 3.04, 3.18));
      if (uw) {
        if (uwOn > 0) {
          fileY = 36;
          paperPlace(file, fileX, fileY, narrow ? 0.82 : 1, 1);
        }
        var uwW = Math.min(L.w - 8, narrow ? L.w - 8 : 268);
        var uwX = narrow ? (L.w - uwW) / 2 : Math.min(L.w - uwW - 4, fileX + L.cardW + 12);
        var uwY = narrow ? fileY + L.cardH * (narrow ? 0.82 : 1) + 8 : Math.max(40, fileY);
        if (uwY + 210 > L.h - 8) uwY = Math.max(8, L.h - 218);
        uw.style.width = uwW + 'px';
        paperPlace(uw, uwX, uwY, 1, uwOn);
        uw.style.zIndex = '6';
        uw.querySelectorAll('[data-uw]').forEach(function (item, i) {
          item.classList.toggle('is-on', p > 2.14 + i * 0.06);
        });
        uw.querySelectorAll('[data-uw-chip]').forEach(function (chip, i) {
          chip.classList.toggle('is-on', p > 2.5 + i * 0.06);
        });
        var decision = uw.querySelector('[data-uw-decision]');
        if (decision) decision.classList.toggle('is-on', p > 2.68);
        if (miles && uwOn > 0) miles.style.opacity = String(Math.min(Number(miles.style.opacity || 0), 1 - uwOn * 0.92));
      }
      paintLosScenes(index, local, L, narrow, file, fileX, fileY);
      if (index === 0 && local >= 0.62) noteStoryKey(losStory, 0);
      if (index === 2 && local >= 0.72) noteStoryKey(losStory, 2);
      if (index === 3 && local >= 0.9) noteStoryKey(losStory, 3);
      if (index === 4 && local >= 0.9) noteStoryKey(losStory, 4);
      if (index === 5 && local >= 0.92) noteStoryKey(losStory, 5);
      if (index === 6 && local >= 0.58) noteStoryKey(losStory, 6);
      if (index === 7 && local >= 0.94) noteStoryKey(losStory, 7);
      paintNarration('los-slide-now', 'los-slide-next', 'los-count', losNarration, index, local, index === 1 || index === 2 ? 0.88 : 0.68, index === 1 ? 0.07 : 0.28);
      var losBeat = losNarration[index][1];
      var losHint = document.getElementById('los-file');
      if (index === 3) {
        var activeCond = document.querySelector('#los-cond-scene .los-cond.is-active') || document.querySelector('#los-cond-scene .los-cond.is-clear');
        var condName = activeCond && activeCond.querySelector('b') ? activeCond.querySelector('b').textContent : '';
        if (condName) losBeat = (activeCond.classList.contains('is-clear') ? 'Cleared: ' : 'Rocky requests ') + condName + (activeCond.classList.contains('is-clear') ? '' : '.');
        losHint = activeCond || document.getElementById('los-cond-file');
      } else if (index === 4) losHint = document.getElementById('los-clear-file');
      else if (index === 5) losHint = document.querySelector('#los-close-scene .los-sign-doc') || document.getElementById('los-close-scene');
      else if (index === 7) losHint = document.getElementById('los-journey');
      anchorStoryCaption(losStory, losBeat, losHint, index + ':' + losBeat);
    }
    function losBurst(el, key) {
      if (!el || !window.NFTiDigitize) return;
      if (el.dataset.burst === key) return;
      el.dataset.burst = key;
      window.NFTiDigitize.burst(el, 'in');
    }
    function paintLosScenes(index, local, L, narrow, file, fileX, fileY) {
      var cond = document.getElementById('los-cond-scene');
      var clear = document.getElementById('los-clear-scene');
      var close = document.getElementById('los-close-scene');
      var mile = document.getElementById('los-mile-scene');
      var uwScene = document.getElementById('los-uw-scene');
      [cond, clear, close, mile, uwScene].forEach(function (scene) {
        if (!scene) return;
        scene.hidden = true;
        scene.style.opacity = '0';
      });
      var roles = document.getElementById('los-roles');
      var miles = document.getElementById('los-miles');
      if (index === 2 || index === 3 || index === 4 || index === 5 || index === 7) {
        if (roles) roles.style.opacity = '0';
        if (miles) miles.style.opacity = '0';
        if (file) file.style.opacity = '0';
        var fundCard = document.getElementById('los-fund');
        if (fundCard) fundCard.style.opacity = '0';
        var uwCard = document.getElementById('los-uw');
        if (uwCard) uwCard.style.opacity = '0';
      }
      if (index === 2) paintUwScene(local, L, narrow, file);
      if (index === 3 && cond) paintCondScene(local, L, narrow, file);
      if (index === 4 && clear) paintClearScene(local, L, narrow, file);
      if (index === 5 && close) paintCloseScene(local, L, narrow, file, fileX, fileY);
      if (index === 7 && mile) paintMileScene(local, L, narrow, file);
    }
    function showScene(scene) {
      scene.hidden = false;
      scene.style.opacity = '1';
      if (window.NFTiScene) window.NFTiScene.mount(scene);
    }
    function sceneBox(L, narrow) {
      var kit = window.NFTiScene;
      if (kit && kit.centerBox) return kit.centerBox(L, narrow ? 0.94 : 0.78, narrow ? 0.92 : 0.8);
      var w = L.w * (narrow ? 0.94 : 0.78);
      var h = L.h * (narrow ? 0.92 : 0.8);
      return { x: (L.w - w) / 2, y: (L.h - h) / 2, w: w, h: h };
    }
    function paintUwScene(local, L, narrow, file) {
      var scene = document.getElementById('los-uw-scene');
      if (!scene) return;
      showScene(scene);
      if (file) file.style.opacity = '0';
      var uw = document.getElementById('los-uw');
      if (uw) uw.style.opacity = '0';
      var box = sceneBox(L, narrow);
      var folder = document.getElementById('los-uw-folder');
      var officer = document.getElementById('los-uw-officer');
      var rocky = document.getElementById('los-uw-rocky');
      var folderW = narrow ? 150 : 210;
      var folderH = narrow ? 120 : 156;
      var folderX = box.x + (box.w - folderW) / 2;
      var folderY = box.y + (box.h - folderH) / 2;
      if (folder) {
        folder.style.width = folderW + 'px';
        folder.style.height = folderH + 'px';
        paperPlace(folder, folderX, folderY, 1, 1);
      }
      if (rocky) {
        rocky.style.width = '108px';
        rocky.style.height = '92px';
        paperPlace(rocky, Math.max(box.x, folderX - 128), folderY + 28, 1, 1);
      }
      if (officer) {
        officer.style.width = '118px';
        officer.style.height = '108px';
        paperPlace(officer, Math.min(box.x + box.w - 118, folderX + folderW + 18), folderY + 20, 1, paperClamp(local / 0.2));
      }
      scene.querySelectorAll('.los-uw-doc').forEach(function (doc, i) {
        var on = paperClamp((local - 0.12 - i * 0.1) / 0.12);
        doc.style.width = '54px';
        doc.style.height = '64px';
        paperPlace(doc, 16 + i * 60, 48, 1, on);
      });
      var stamp = document.getElementById('los-uw-stamp');
      if (stamp) {
        stamp.style.width = '78px';
        stamp.style.height = '78px';
        paperPlace(stamp, folderX + (folderW - 78) / 2, Math.min(box.y + box.h - 82, folderY + folderH + 8), 1, paperClamp((local - 0.62) / 0.16));
      }
    }
    function paintCondScene(local, L, narrow, file) {
      var scene = document.getElementById('los-cond-scene');
      showScene(scene);
      if (file) file.style.opacity = '0';
      var box = sceneBox(L, narrow);
      var fileW = narrow ? Math.min(box.w, 300) : Math.min(400, box.w * 0.46);
      var fileH = narrow ? 228 : 214;
      var fileX = box.x + (box.w - fileW) / 2;
      var fileY = box.y + (narrow ? 56 : (box.h - fileH) / 2);
      var condFile = document.getElementById('los-cond-file');
      if (condFile) {
        condFile.style.width = fileW + 'px';
        condFile.style.height = fileH + 'px';
        paperPlace(condFile, fileX, fileY, 1, 1);
      }
      var partyFor = [0, 0, 2, 1];
      var rowBoxes = [];
      scene.querySelectorAll('.los-cond').forEach(function (row) {
        rowBoxes.push(row.getBoundingClientRect());
      });
      var cleared = 0;
      var active = -1;
      scene.querySelectorAll('.los-cond').forEach(function (row, i) {
        var start = 0.08 + i * 0.2;
        var done = local >= start + 0.16;
        var current = local >= start && local < start + 0.2;
        if (done) cleared += 1;
        if (current) active = i;
        row.classList.toggle('is-clear', done);
        row.classList.toggle('is-active', current && !done);
        row.querySelector('em').textContent = done ? 'Cleared' : 'Open';
      });
      var count = document.getElementById('los-cond-count');
      if (count) count.textContent = 'Conditions ' + cleared + '/4';
      var doneNote = document.getElementById('los-cond-done');
      if (doneNote) doneNote.style.opacity = cleared === 4 ? '1' : '0';
      var rocky = document.getElementById('los-cond-rocky');
      var rockyW = narrow ? 92 : 118;
      var rockyH = narrow ? 78 : 96;
      var rockyX = narrow ? box.x : Math.max(box.x, fileX - rockyW - 8);
      var rockyY = narrow ? box.y : fileY + fileH / 2 - rockyH / 2;
      if (rocky) {
        rocky.style.width = rockyW + 'px';
        rocky.style.height = rockyH + 'px';
        rocky.classList.toggle('is-working', active >= 0);
        paperPlace(rocky, rockyX, rockyY, 1, 1);
      }
      var partyW = narrow ? Math.min(96, (box.w - 16) / 3) : 118;
      var partyH = narrow ? 78 : 92;
      var partyX = narrow ? box.x : Math.min(box.x + box.w - partyW, fileX + fileW + 22);
      var partyYs = [];
      scene.querySelectorAll('.los-party').forEach(function (party, i) {
        party.style.width = partyW + 'px';
        party.style.height = partyH + 'px';
        var y = narrow ? fileY + fileH + 8 : fileY + i * (partyH + 14);
        var x = narrow ? box.x + i * (partyW + 8) : partyX;
        partyYs.push({ x: x, y: y });
        party.classList.toggle('is-active', active >= 0 && partyFor[active] === i);
        paperPlace(party, x, y, 1, 1);
      });
      var lines = document.getElementById('los-cond-lines');
      var pathD = '';
      var travel = 0;
      scene.querySelectorAll('.los-return').forEach(function (doc) { doc.style.opacity = '0'; });
      var spoke = '';
      partyYs.forEach(function (target) {
        var sx = rockyX + rockyW - 4;
        var sy = rockyY + rockyH / 2;
        var tx = target.x;
        var ty = target.y + partyH / 2;
        spoke += 'M' + sx.toFixed(1) + ' ' + sy.toFixed(1) + ' Q' + ((sx + tx) / 2).toFixed(1) + ' ' + Math.max(8, fileY - 18).toFixed(1) + ' ' + tx.toFixed(1) + ' ' + ty.toFixed(1) + ' ';
      });
      if (active >= 0 && partyYs[partyFor[active]]) {
        var start = 0.08 + active * 0.2;
        var target = partyYs[partyFor[active]];
        var x1 = rockyX + rockyW + 4;
        var y1 = rockyY + 16;
        var x2 = target.x + partyW / 2;
        var y2 = target.y;
        var kit = window.NFTiScene;
        pathD = kit && kit.curveAround
          ? kit.curveAround(x1, y1, x2, y2, { x: fileX, y: fileY, w: fileW, h: fileH })
          : 'M' + x1 + ' ' + y1 + ' Q' + ((x1 + x2) / 2) + ' ' + Math.max(8, fileY - 28) + ' ' + x2 + ' ' + y2;
        var send = paperClamp((local - start) / 0.08);
        var back = paperClamp((local - start - 0.08) / 0.08);
        travel = back > 0 ? 1 - back : send;
        var doc = scene.querySelector('.los-return[data-return="' + active + '"]');
        if (doc && lines) {
          var probe = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          probe.setAttribute('d', pathD);
          lines.innerHTML = '';
          lines.appendChild(probe);
          var len = probe.getTotalLength ? probe.getTotalLength() : 0;
          var pt = len ? probe.getPointAtLength(len * travel) : { x: x1, y: y1 };
          paperPlace(doc, pt.x - 20, pt.y - 20, 1, back > 0 && back < 1 ? 1 : send > 0 && send < 1 ? 1 : 0);
          if (back > 0.92) losBurst(doc, 'cond-' + active + '-' + Math.floor(local * 100));
        }
      }
      if (lines) {
        lines.setAttribute('viewBox', '0 0 ' + L.w + ' ' + L.h);
        lines.style.opacity = pathD ? '1' : '0';
        lines.style.opacity = (spoke || pathD) ? '1' : '0';
        lines.innerHTML = (spoke ? '<path d="' + spoke + '" style="opacity:.7"></path>' : '') + (pathD ? '<path d="' + pathD + '" pathLength="100" style="stroke-dasharray:100;stroke-dashoffset:' + ((1 - Math.min(1, travel || 0.02)) * 100).toFixed(1) + '"></path>' : '');
      }
    }
    function paintClearScene(local, L, narrow) {
      var scene = document.getElementById('los-clear-scene');
      showScene(scene);
      var box = sceneBox(L, narrow);
      var items = scene.querySelectorAll('#los-checks-sweep li');
      var done = 0;
      items.forEach(function (item, i) {
        var on = local > 0.06 + i * 0.08;
        item.classList.toggle('is-on', on);
        if (on) done += 1;
      });
      var pct = Math.round((done / items.length) * 100);
      var ring = narrow ? 132 : 200;
      var gauge = document.getElementById('los-gauge');
      var fileW = narrow ? Math.min(box.w, 300) : 332;
      var stampSoon = local > 0.62;
      var fileH = narrow ? (stampSoon ? 332 : 292) : (stampSoon ? 348 : 286);
      var groupW = narrow ? fileW : ring + 28 + fileW;
      var groupX = box.x + (box.w - groupW) / 2;
      var groupY = box.y + (narrow ? 0 : Math.max(0, (box.h - fileH - 52) / 2));
      if (gauge) {
        gauge.style.width = ring + 'px';
        gauge.style.height = ring + 'px';
        gauge.querySelector('b').textContent = pct + '%';
        gauge.querySelector('span').style.opacity = pct === 100 ? '1' : '0';
        var fill = document.getElementById('los-ready-fill');
        var circ = 2 * Math.PI * 78;
        if (fill) {
          fill.style.strokeDasharray = String(circ);
          fill.style.strokeDashoffset = String(circ * (1 - pct / 100));
        }
        paperPlace(gauge, narrow ? box.x + (box.w - ring) / 2 : groupX, groupY, 1, 1);
      }
      var clearFile = document.getElementById('los-clear-file');
      var fileX = narrow ? box.x + (box.w - fileW) / 2 : groupX + ring + 28;
      var fileY = narrow ? groupY + ring + 10 : groupY;
      if (clearFile) {
        clearFile.style.width = fileW + 'px';
        clearFile.style.height = fileH + 'px';
        paperPlace(clearFile, fileX, fileY, 1, 1);
      }
      var stamp = document.getElementById('los-clear-stamp');
      var stampOn = pct === 100 ? paperClamp((local - 0.64) / 0.1) : 0;
      if (stamp) {
        var squash = stampOn > 0.72 ? 1 - (stampOn - 0.72) * 0.28 : paperLerp(0.78, 1.04, Math.min(1, stampOn / 0.72));
        stamp.style.width = Math.min(220, fileW - 36) + 'px';
        stamp.style.opacity = String(stampOn);
        var stampW = Math.min(220, fileW - 36);
        var stampH = stamp.offsetHeight || 36;
        var stampX = (fileW - stampW) / 2;
        var stampY = Math.max(8, fileH - stampH - 16);
        stamp.style.width = stampW + 'px';
        stamp.style.left = '0px';
        stamp.style.top = '0px';
        stamp.style.transform = 'translate(' + stampX.toFixed(1) + 'px,' + stampY.toFixed(1) + 'px) scale(' + squash.toFixed(3) + ')';
        stamp.style.zIndex = '6';
        if (stampOn > 0.75) losBurst(stamp, 'clear-stamp');
      }
      var date = document.getElementById('los-close-date');
      var pulse = document.getElementById('los-close-pulse');
      var slide = pct === 100 ? paperClamp((local - 0.76) / 0.1) : 0;
      var chipY = Math.min(L.h - 78, fileY + fileH + 10);
      if (date) {
        date.style.width = '196px';
        date.style.height = '64px';
        paperPlace(date, fileX + (fileW - 196) / 2, fileY + fileH + 12, 1, slide);
      }
      if (pulse) {
        pulse.style.width = '168px';
        pulse.style.height = '64px';
        paperPlace(pulse, Math.min(L.w - 176, fileX + fileW - 168), chipY, 1, 0);
        pulse.hidden = true;
        pulse.style.display = 'none';
        pulse.style.opacity = '0';
      }
    }
    function paintCloseScene(local, L, narrow, file) {
      var scene = document.getElementById('los-close-scene');
      showScene(scene);
      if (file) file.style.opacity = '0';
      var box = sceneBox(L, narrow);
      var avatarW = narrow ? 84 : 108;
      var avatarH = narrow ? 96 : 118;
      var leftX = box.x;
      var rightX = box.x + box.w - avatarW;
      var topY = box.y;
      var borrower = scene.querySelector('[data-avatar="borrower"]');
      var closer = scene.querySelector('[data-avatar="closer"]');
      if (borrower) {
        borrower.style.width = avatarW + 'px';
        borrower.style.height = avatarH + 'px';
        paperPlace(borrower, leftX, topY, 1, paperClamp(local / 0.08));
      }
      if (closer) {
        closer.style.width = avatarW + 'px';
        closer.style.height = avatarH + 'px';
        paperPlace(closer, rightX, topY, 1, 1);
      }
      var table = document.getElementById('los-close-table');
      if (table) {
        table.style.width = Math.max(40, rightX - leftX - avatarW - 16) + 'px';
        table.style.left = (leftX + avatarW + 8) + 'px';
        table.style.top = (topY + avatarH * 0.62) + 'px';
        table.style.opacity = String(paperClamp(local / 0.1));
      }
      var docW = narrow ? Math.min(108, (box.w - 36) / 3) : Math.min(132, (box.w - 48) / 3);
      var docH = narrow ? 108 : 132;
      var fanW = docW * 3 + 36;
      var fanX = box.x + (box.w - fanW) / 2;
      var fanY = topY + avatarH + (narrow ? 8 : 16);
      var signed = 0;
      var activeDoc = -1;
      scene.querySelectorAll('.los-sign-doc').forEach(function (doc, i) {
        var on = 1;
        var draw = paperClamp((local - 0.16 - i * 0.1) / 0.1);
        if (draw >= 1) signed += 1;
        if (draw > 0 && draw < 1) activeDoc = i;
        doc.style.width = docW + 'px';
        doc.style.height = docH + 'px';
        var x = fanX + i * (docW + 18);
        var y = fanY + (i === 1 ? 0 : 10);
        paperPlace(doc, x, y, 1, on);
        doc.style.zIndex = String(4 + i);
        var line = doc.querySelector('.los-sign-line');
        if (line) line.style.transform = 'scaleX(' + draw.toFixed(3) + ')';
        var check = doc.querySelector('.los-sign-check');
        if (check) check.style.opacity = draw >= 1 ? '1' : '0';
      });
      var pen = document.getElementById('los-close-pen');
      if (pen) {
        var penDoc = activeDoc >= 0 ? activeDoc : Math.min(2, Math.floor(paperClamp((local - 0.16) / 0.1) * 3));
        var penOn = local > 0.14 && local < 0.68 ? 1 : 0;
        pen.style.width = '42px';
        pen.style.height = '42px';
        paperPlace(pen, fanX + penDoc * (docW - 14) + docW * 0.42, fanY + docH - 28, 1, penOn);
      }
      var later = paperClamp((local - 0.46) / 0.08);
      var home = document.getElementById('los-close-home');
      var lien = document.getElementById('los-close-lien');
      var keys = document.getElementById('los-close-keys');
      var homeX = Math.min(box.x + box.w - (narrow ? 84 : 108), fanX + fanW + 8);
      var homeY = Math.min(box.y + box.h - 124, fanY + docH + 16);
      if (home) {
        home.style.width = (narrow ? 84 : 108) + 'px';
        home.style.height = (narrow ? 96 : 118) + 'px';
        paperPlace(home, homeX, homeY, 1, Math.max(later, local > 0.42 ? 1 : 0));
      }
      var deed = scene.querySelector('[data-sign="dot"]');
      if (deed && local > 0.5 && local < 0.68) {
        var fly = paperClamp((local - 0.5) / 0.12);
        paperPlace(deed, paperLerp(fanX + 2 * (docW + 18), homeX, fly), paperLerp(fanY + 10, homeY, fly), 1, 1);
      }
      if (lien) {
        lien.style.width = '84px';
        lien.style.height = '72px';
        paperPlace(lien, Math.max(box.x, homeX - 92), homeY + 28, 1, paperClamp((local - 0.58) / 0.08));
        if (local > 0.62) losBurst(lien, 'close-lien');
      }
      var keyT = paperClamp((local - 0.62) / 0.1);
      if (keys) {
        keys.style.width = '96px';
        keys.style.height = '92px';
        paperPlace(keys, paperLerp(homeX - 96, leftX + 8, keyT), homeY + 8, 1, keyT);
      }
      var pack = document.getElementById('los-sealed-pack');
      var fund = document.getElementById('los-close-fund');
      var packT = paperClamp((local - 0.8) / 0.12);
      if (pack) {
        pack.style.width = '168px';
        pack.style.height = '92px';
        paperPlace(pack, box.x + (box.w - 168) / 2, Math.min(box.y + box.h - 100, homeY + 8), 1, packT);
        if (packT > 0.45) losBurst(pack, 'close-pack');
      }
      if (fund) {
        fund.style.width = '96px';
        fund.style.height = '86px';
        paperPlace(fund, Math.max(box.x, homeX - 108), Math.min(box.y + box.h - 90, homeY + 86), 1, packT);
      }
    }
    function paintMileScene(local, L, narrow, file) {
      var scene = document.getElementById('los-mile-scene');
      showScene(scene);
      if (file) file.style.opacity = '0';
      var box = sceneBox(L, narrow);
      var journey = document.getElementById('los-journey');
      var stops = journey.querySelectorAll('[data-mile-stop]');
      var travel = paperClamp(local / 0.62);
      var journeyW = narrow ? Math.min(box.w, 168) : box.w;
      var journeyH = narrow ? Math.min(box.h - 150, 280) : 176;
      journey.style.width = journeyW + 'px';
      journey.style.height = journeyH + 'px';
      paperPlace(journey, box.x + (box.w - journeyW) / 2, box.y, 1, 1 - paperClamp((local - 0.78) / 0.08));
      stops.forEach(function (stop, i) {
        stop.classList.toggle('is-on', travel >= i / 6);
        if (narrow) {
          stop.style.left = '28px';
          stop.style.top = (6 + i * ((journeyH - 20) / 6)) + 'px';
        } else {
          stop.style.left = (8 + i * ((journeyW - 16) / 7)) + 'px';
          stop.style.top = (i % 2 === 0 ? 108 : 8) + 'px';
          stop.style.width = Math.max(72, (journeyW / 7) - 8) + 'px';
        }
      });
      var lineFill = journey.querySelector('.los-journey-line b');
      if (lineFill) lineFill.style.transform = narrow ? 'scaleY(' + travel.toFixed(3) + ')' : 'scaleX(' + travel.toFixed(3) + ')';
      var marker = document.getElementById('los-journey-marker');
      if (marker) {
        if (narrow) {
          marker.style.left = '8px';
          marker.style.top = (8 + travel * (journeyH - 24)) + 'px';
        } else {
          marker.style.left = (travel * (journeyW - 16)) + 'px';
          marker.style.top = '78px';
        }
      }
      var minted = 0;
      scene.querySelectorAll('.los-mint').forEach(function (token, i) {
        var on = travel >= (i + 0.15) / 7 && local < 0.84;
        if (travel >= (i + 0.1) / 7) minted = i + 1;
        token.style.width = narrow ? '72px' : '78px';
        token.style.height = '52px';
        var x = narrow ? box.x + box.w - 78 : box.x + 8 + i * ((box.w - 86) / 7);
        var y = narrow ? box.y + 8 + i * 34 : box.y + 196;
        paperPlace(token, x, y, 1, on ? 1 : 0);
        if (on) losBurst(token, 'mint-' + i);
      });
      var midY = box.y + (narrow ? journeyH + 12 : 262);
      var history = document.getElementById('los-history');
      var histW = narrow ? 132 : 176;
      if (history) {
        history.style.width = histW + 'px';
        history.style.height = '78px';
        var label = history.querySelector('span');
        if (label) label.textContent = 'Loan history · ' + Math.min(minted, 7);
        paperPlace(history, box.x + box.w / 2 - histW - 16, midY, 1, paperClamp((local - 0.18) / 0.1) * (1 - paperClamp((local - 0.78) / 0.08)));
      }
      var home = document.getElementById('los-mile-home');
      if (home) {
        home.style.width = '96px';
        home.style.height = '96px';
        paperPlace(home, box.x + box.w / 2 + 20, midY - 8, 1, paperClamp((local - 0.22) / 0.08) * (1 - paperClamp((local - 0.8) / 0.08)));
      }
      var record = document.getElementById('los-history-record');
      var seal = paperClamp((local - 0.78) / 0.1);
      if (record) {
        record.style.width = '240px';
        record.style.height = '96px';
        paperPlace(record, (L.w - 240) / 2, box.y + box.h * 0.34, 1, seal);
        if (seal > 0.6) losBurst(record, 'mile-record');
      }
      scene.querySelectorAll('.los-glance').forEach(function (glance, i) {
        glance.style.width = '112px';
        glance.style.height = '78px';
        paperPlace(glance, (L.w - 360) / 2 + i * 124, box.y + box.h - 150, 1, paperClamp((local - 0.86 - i * 0.02) / 0.06));
      });
      var caption = document.getElementById('los-mile-caption');
      if (caption) {
        caption.style.width = Math.min(box.w, 520) + 'px';
        paperPlace(caption, (L.w - Math.min(box.w, 520)) / 2, box.y + box.h - 36, 1, paperClamp((local - 0.9) / 0.06));
      }
    }
    var losPlayer = null;
    function updateLos() {
      if (reduced) {
        measureLos();
        if (!losPlayer) losPlayer = createReducedPlayer(losStory, losSteps.length, renderLos);
        renderLos(losSteps.length - 1, 1);
        var list = document.getElementById('los-static-steps');
        if (list) list.hidden = false;
        return;
      }
      if (!losPlayer) losPlayer = createStagePlayer(losStory, losPin, losSteps.length, renderLos);
      losPlayer.syncFromScroll();
    }
    measureLos();
    updateLos();
    rafScroll(updateLos);
    window.addEventListener('resize', function () { if (ignoreToolbarResize()) return; measureLos(); updateLos(); });
    window.addEventListener('orientationchange', function () { measureLos(); updateLos(); });
    }
  }

  if (!stages.length || !label || !bar) {
    if (orbit) setOrbit(reduced ? 'next' : 'grant', reduced ? 1 : 0.35);
  }

  function showStage(stage, index) {
    label.textContent = stage.getAttribute('data-stage');
    if (actor) actor.textContent = stage.getAttribute('data-actor') || '';
    bar.style.width = (((index + 1) / stages.length) * 100) + '%';
  }

  function zoneFocus(index) {
    if (index <= 0) return { x: 260, y: 84 };
    if (index >= 9) return { x: 260, y: 360 };
    var node = nodes[Math.min(nodes.length - 1, index - 1)];
    return node ? { x: node.x, y: node.y } : { x: 260, y: 196 };
  }

  var orbitGeom = null;
  function measureOrbit() {
    var cam = document.getElementById('orbit-camera');
    var svg = document.getElementById('did-orbit');
    var frame = document.getElementById('orbit-frame');
    if (!cam || !svg || !frame) return;
    var svgStyle = getComputedStyle(svg);
    var svgW = parseFloat(svgStyle.width) || 0;
    var svgH = parseFloat(svgStyle.height) || 0;
    if (frame.clientWidth < 2 || frame.clientHeight < 2 || svgW < 2 || svgH < 2) {
      orbitGeom = null;
      return;
    }
    orbitGeom = {
      frameW: frame.clientWidth,
      frameH: frame.clientHeight,
      camW: cam.clientWidth,
      camH: cam.clientHeight,
      svgW: svgW,
      svgH: svgH,
      svgLeft: (cam.clientWidth - svgW) / 2,
      svgTop: (cam.clientHeight - svgH) / 2
    };
  }
  function orbitGeomCurrent() {
    var frame = document.getElementById('orbit-frame');
    if (!frame) return false;
    var rect = frame.getBoundingClientRect();
    if (!orbitGeom) return false;
    return Math.abs(orbitGeom.frameW - rect.width) < 0.5 && Math.abs(orbitGeom.frameH - rect.height) < 0.5;
  }

  function slotHitsLabels() {
    var scene = document.querySelector('.orbit-scene[data-scene="' + (slotHitsLabels.index || 0) + '"]') || document.getElementById('orbit-slot');
    if (!scene) return false;
    var card = scene.getBoundingClientRect();
    var pad = 8;
    var labels = document.querySelectorAll('.orbit-node-label, #orbit-next text');
    for (var i = 0; i < labels.length; i++) {
      var box = labels[i].getBoundingClientRect();
      if (box.width < 2 || box.height < 2) continue;
      if (getComputedStyle(labels[i].parentNode).opacity === '0') continue;
      var hit = !(box.right < card.left - pad || box.left > card.right + pad || box.bottom < card.top - pad || box.top > card.bottom + pad);
      if (hit) return true;
    }
    return false;
  }

  function applyCamera(index, zoom, clearSlot) {
    var cam = document.getElementById('orbit-camera');
    var svg = document.getElementById('did-orbit');
    var slot = document.getElementById('orbit-slot');
    if (!cam || !svg) return;
    if (!orbitGeomCurrent()) measureOrbit();
    if (slot) slot.style.transform = slot.closest('.orbit-lens') ? 'none' : 'translate(-50%, -50%)';
    cam.style.transform = 'translate(0px, 0px) scale(1)';
    cam.style.opacity = String(1 - 0.12 * Math.max(0, zoom));
    paintOrbitLens(index, reduced ? 0 : zoom);
  }
  function fitOrbitFrame() {
    var frame = document.getElementById('orbit-frame');
    var svg = document.getElementById('did-orbit');
    var pin = document.getElementById('orbit-pin');
    var head = document.getElementById('orbit-head');
    if (!frame || !svg || !pin || !head) return;
    var nextOn = document.getElementById('orbit-next') && document.getElementById('orbit-next').classList.contains('is-on');
    var vb = nextOn ? [0, 16, 520, 440] : [0, 8, 520, 360];
    svg.setAttribute('viewBox', vb.join(' '));
    var availW = Math.max(180, frame.clientWidth - 8);
    var captionReserve = window.innerWidth < 901 ? 78 : 0;
    var availH = Math.max(180, pin.clientHeight - head.offsetHeight - 28 - captionReserve);
    frame.style.height = availH + 'px';
    var scale = Math.min(availW / vb[2], availH / vb[3]) * (window.innerWidth < 901 ? 0.92 : 0.98);
    svg.style.width = (vb[2] * scale).toFixed(1) + 'px';
    svg.style.height = (vb[3] * scale).toFixed(1) + 'px';
    svg.style.maxWidth = 'none';
    svg.style.maxHeight = 'none';
    orbitGeom = null;
  }
  function paintOrbitLens(index, zoom) {
    var lens = document.getElementById('orbit-lens');
    var frame = document.getElementById('orbit-frame');
    var svg = document.getElementById('did-orbit');
    var connector = document.getElementById('orbit-connector');
    if (!lens || !frame || !svg) return;
    fitOrbitFrame();
    var frameBox = frame.getBoundingClientRect();
    var svgBox = svg.getBoundingClientRect();
    var vb = (svg.getAttribute('viewBox') || '0 0 520 452').split(/\s+/).map(Number);
    function toFrame(x, y) {
      return {
        x: svgBox.left - frameBox.left + ((x - vb[0]) / vb[2]) * svgBox.width,
        y: svgBox.top - frameBox.top + ((y - vb[1]) / vb[3]) * svgBox.height
      };
    }
    var center = toFrame(260, 196);
    var focusPt = zoneFocus(index);
    var nodeEl = nodes[Math.max(0, Math.min(nodes.length - 1, index <= 0 ? 0 : index >= 9 ? 7 : index - 1))];
    var nodeBox = nodeEl && nodeEl.node ? nodeEl.node.getBoundingClientRect() : null;
    var node = nodeBox ? { x: nodeBox.left - frameBox.left + nodeBox.width / 2, y: nodeBox.top - frameBox.top + nodeBox.height / 2 } : toFrame(focusPt.x, focusPt.y);
    var inner = (74 / vb[2]) * svgBox.width;
    var size = inner * 2;
    var t = Math.max(0, Math.min(1, zoom));
    var x = node.x + (center.x - node.x) * t;
    var y = node.y + (center.y - node.y) * t;
    var scale = 0.28 + 0.72 * t;
    lens.style.width = size + 'px';
    lens.style.height = size + 'px';
    lens.style.opacity = String(t);
    lens.style.transform = 'translate(' + (x - size / 2).toFixed(1) + 'px,' + (y - size / 2).toFixed(1) + 'px) scale(' + scale.toFixed(3) + ')';
    lens.hidden = t < 0.02;
    if (connector) {
      var connBox = connector.getBoundingClientRect();
      var connW = Math.max(1, connBox.width);
      var connH = Math.max(1, connBox.height);
      var nodeScreenX = nodeBox ? nodeBox.left + nodeBox.width / 2 : frameBox.left + node.x;
      var nodeScreenY = nodeBox ? nodeBox.top + nodeBox.height / 2 : frameBox.top + node.y;
      var lensScreenX = frameBox.left + x;
      var lensScreenY = frameBox.top + y;
      var lensRadius = (size * scale) / 2;
      var cdx = nodeScreenX - lensScreenX;
      var cdy = nodeScreenY - lensScreenY;
      var cdist = Math.max(1, Math.hypot(cdx, cdy));
      var nodePad = nodeBox ? Math.max(nodeBox.width, nodeBox.height) / 2 : 8;
      var startX = nodeScreenX - connBox.left - (cdx / cdist) * nodePad;
      var startY = nodeScreenY - connBox.top - (cdy / cdist) * nodePad;
      var endX = lensScreenX - connBox.left + (cdx / cdist) * lensRadius;
      var endY = lensScreenY - connBox.top + (cdy / cdist) * lensRadius;
      connector.style.width = '100%';
      connector.style.height = '100%';
      connector.setAttribute('viewBox', '0 0 ' + connW.toFixed(1) + ' ' + connH.toFixed(1));
      connector.innerHTML = t > 0.2 ? '<line x1="' + startX.toFixed(1) + '" y1="' + startY.toFixed(1) + '" x2="' + endX.toFixed(1) + '" y2="' + endY.toFixed(1) + '"></line>' : '';
      connector.style.opacity = String(Math.max(0, (t - 0.2) / 0.8));
    }
    var story = document.getElementById('orbit-story');
    var copy = document.querySelector('#orbit-slide-now p');
    if (story && copy) anchorStoryCaption(story, copy.textContent, lens.hidden ? document.querySelector('.orbit-node.is-lit') : lens, document.getElementById('orbit-count').textContent);
  }

  function paintWordlessScene(scene, sceneT) {
    var beats = scene.querySelectorAll('[data-beat]');
    beats.forEach(function (el) {
      var beat = Number(el.getAttribute('data-beat'));
      var t = paperClamp((sceneT - (beat - 1) * 0.28) / 0.24);
      el.style.opacity = String(0.15 + 0.85 * t);
      el.style.transform = 'translateY(' + ((1 - t) * 6).toFixed(1) + 'px)';
    });
    var needle = scene.querySelector('.wl-needle');
    if (needle) needle.style.transform = 'rotate(' + (-50 + paperClamp(sceneT / 0.28) * 70).toFixed(1) + 'deg)';
    var glass = scene.querySelector('.wl-glass');
    if (glass) glass.style.transform = 'translate(' + (paperClamp(sceneT / 0.28) * 10).toFixed(1) + 'px, 0)';
    var stamp = scene.querySelector('.wl-stamp');
    if (stamp) {
      var drop = paperClamp((sceneT - 0.28) / 0.22);
      var squash = drop > 0.82 ? 1 - (drop - 0.82) * 0.8 : 1;
      stamp.style.transform = 'translateY(' + ((1 - drop) * -28).toFixed(1) + 'px) scaleY(' + squash.toFixed(3) + ')';
    }
    var key = scene.querySelector('.wl-key');
    if (key) key.style.transform = 'translateX(' + (paperClamp(sceneT / 0.3) * 78).toFixed(1) + 'px)';
    var file = scene.querySelector('.wl-file');
    if (file) file.style.transform = 'translateX(' + (paperClamp((sceneT - 0.2) / 0.3) * 70).toFixed(1) + 'px)';
    var deed = scene.querySelector('.wl-deed');
    if (deed) deed.style.transform = 'translateX(' + (paperClamp((sceneT - 0.28) / 0.24) * 46).toFixed(1) + 'px)';
    var token = scene.querySelector('.wl-token');
    if (token) token.style.transform = 'translateX(' + (paperClamp((sceneT - 0.28) / 0.24) * 28).toFixed(1) + 'px)';
    scene.querySelectorAll('.wl-coin').forEach(function (coin, i) {
      var t = paperClamp((sceneT - 0.12 - i * 0.22) / 0.2);
      coin.style.transform = 'translateX(' + (t * 18).toFixed(1) + 'px)';
    });
    var block = scene.querySelector('.wl-block');
    if (block && sceneT > 0.72 && window.NFTiDigitize && block.dataset.burst !== '1') {
      block.dataset.burst = '1';
      window.NFTiDigitize.burst(block, 'in');
    }
    if (block && sceneT < 0.5) block.dataset.burst = '';
  }
  function paintScene(index, sceneT, zoom, leavePrev) {
    var scenes = document.querySelectorAll('.orbit-scene');
    var prevShown = leavePrev || 0;
    scenes.forEach(function (scene) {
      var sceneIndex = Number(scene.getAttribute('data-scene'));
      var mine = sceneIndex === index;
      var shown = mine ? sceneT : (sceneIndex === index - 1 ? prevShown : 0);
      scene.style.opacity = String(shown);
      scene.style.visibility = shown > 0.02 ? 'visible' : 'hidden';
      var mobileMini = scene.classList.contains('mini-scene') && window.innerWidth <= 800;
      scene.style.transform = scene.closest('.orbit-lens')
        ? 'none'
        : scene.classList.contains('id-scene')
        ? 'translateY(calc(-50% + ' + ((1 - shown) * 12).toFixed(1) + 'px))'
        : mobileMini
          ? 'translate(-50%, calc(-50% + ' + ((1 - shown) * 12).toFixed(1) + 'px))'
          : 'translateY(' + ((1 - shown) * 12).toFixed(1) + 'px)';
      scene.style.pointerEvents = shown > 0.6 ? 'auto' : 'none';
      scene.setAttribute('aria-hidden', shown > 0.6 ? 'false' : 'true');
      if (!mine) return;
      paintWordlessScene(scene, sceneT);
    });
    var core = document.querySelector('.did-core');
    var coreHide = Math.max(sceneT, prevShown);
    if (core) {
      core.style.opacity = String(Math.max(0, 1 - coreHide));
      core.style.visibility = coreHide > 0.98 ? 'hidden' : 'visible';
      core.style.transform = 'scale(' + (1 - 0.28 * coreHide).toFixed(3) + ')';
    }
    var stage = document.querySelector('.orbit-stage');
    if (stage) stage.classList.toggle('is-scene', coreHide > 0.08 && (reduced || zoom > 0.2));
  }

  function driveOrbit(phaseAttr, travel, local) {
    setOrbit.local = local;
    if (phaseAttr === 'grant') setOrbit('grant', travel);
    else if (phaseAttr === 'next') setOrbit('next', travel);
    else setOrbit(parseInt(phaseAttr, 10) || 0, travel);
  }

  function ease(t) {
    t = Math.max(0, Math.min(1, t));
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  function renderOrbit(current, local) {
    if (!stages.length || !label || !bar) return;
    var travel = 0;
    var zoom = 0;
    var sceneT = 0;
    var leavePrev = 0;
    if (current === 0 && local < 0.001) {
      travel = 0;
      zoom = 0;
      sceneT = 0;
    } else if (current > 0 && local < 0.2) {
      zoom = 1 - ease(local / 0.2);
      leavePrev = zoom;
      travel = 0;
    } else if (local < 0.4) {
      travel = ease((local - (current > 0 ? 0.2 : 0)) / (current > 0 ? 0.2 : 0.4));
      zoom = 0;
    } else if (local < 0.58) {
      travel = 1;
      zoom = ease((local - 0.4) / 0.18);
    } else {
      travel = 1;
      zoom = 1;
      sceneT = ease(Math.min(1, (local - 0.58) / 0.28));
    }
    var active = stages[current];
    showStage(active, current);
    driveOrbit(active.getAttribute('data-phase'), travel, local);
    applyCamera(current, reduced ? 0 : zoom, sceneT > 0.15 || leavePrev > 0.15);
    paintScene(current, sceneT, reduced ? 1 : zoom, leavePrev);
    if (reduced) applyCamera(current, 0, false);
    var orbitStory = document.getElementById('orbit-story');
    if (orbitStory && local >= 0.88 && sceneT >= 0.98) noteStoryKey(orbitStory, current);
  }
  var orbitPlayer = null;
  function update() {
    if (!stages.length || !label || !bar) return;
    var track = document.getElementById('orbit-story');
    var hold = document.getElementById('orbit-pin');
    if (reduced) {
      if (track && !orbitPlayer) orbitPlayer = createReducedPlayer(track, stages.length, renderOrbit);
      renderOrbit(stages.length - 1, 1);
      return;
    }
    if (track && hold) {
      var pinRect = hold.getBoundingClientRect();
      var storyEngaged = pinRect.top <= 12 && pinRect.bottom >= viewportHeight() * 0.55;
      if (!orbitPlayer && !storyEngaged) {
        renderOrbit(0, 0);
        return;
      }
      if (!orbitPlayer) orbitPlayer = createStagePlayer(track, hold, stages.length, renderOrbit);
      orbitPlayer.syncFromScroll();
      var rect2 = track.getBoundingClientRect();
      var scrollable2 = lockedScrollable(track, hold);
      var progress2 = Math.max(0, Math.min(1, -rect2.top / scrollable2));
      hold.style.opacity = progress2 > 0.985 ? String(1 - (progress2 - 0.985) / 0.015 * 0.35) : '1';
    } else {
      renderOrbit(0, 0);
    }
  }
  if (stackedStories && document.getElementById('orbit-story')) {
    var orbitStages = orbitNarration.map(function (item, i) { return [String(i), item[0], item[1]]; });
    mountStackedStory(document.getElementById('orbit-story'), orbitStages, function (i) {
      var cards = [
        stackCard('BORROWER DID', 'Access grant', ['Permissioned access', 'Data stays accessible', 'PII stays off-chain']),
        stackCard('01 · LAS', 'Application', ['Structured intake', 'Documents', 'Web3 ID']),
        stackCard('02 · LOS', 'Origination', ['Lender-ready application', 'Moves into the LOS']),
        stackCard('03 · LOS', 'Processing', ['OCR and form fields', 'Third-party checks']),
        stackCard('04 · LOS', 'Underwriting', ['Credit and AUS', 'Decision control']),
        stackCard('05 · LOS', 'Approval', ['Traceable lender-approved asset']),
        stackCard('06 · LOS', 'Closing', ['e-sign and RON', 'Document control']),
        stackCard('07', 'Funding', ['Disbursement on the same record']),
        stackCard('08', 'Post-close', ['Tracking and audit', 'UNA and UNO in development']),
        stackCard('NEXT LOAN', 'Same DID', ['Verified data reused', 'Public chain receives a hash only'])
      ];
      return cards[i] || '';
    });
  } else if (stages.length && label && bar) {
    measureOrbit();
    update();
    rafScroll(update);
    window.addEventListener('resize', function () { if (ignoreToolbarResize()) return; measureOrbit(); update(); });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { measureOrbit(); update(); });
    }
    requestAnimationFrame(function () {
      measureOrbit();
      update();
    });
  }

  var tokStory = document.getElementById('tok-story');
  if (tokStory) {
    var tokPin = document.getElementById('tok-pin');
    var tokBoard = document.getElementById('tok-board');
    var tokSteps = [
      ['sealed', 'Loan file', 'The loan file stays private. Sensitive data stays off-chain.'],
      ['mint', 'Mint the token', 'The loan’s documents are minted as a tokenized data room.'],
      ['ledger', 'Anchored', 'The token is anchored on XRPL.'],
      ['origin', 'Originator', 'The originator holds the token. The loan’s documents begin to gather with it.'],
      ['investor', 'Investor due diligence', 'The investor can review the token’s documents before buying. Access is granted and revocable.'],
      ['servicer', 'Servicer', 'Payment records and the servicing history accrue with the loan.'],
      ['title', 'Title', 'The property history stays with the home. The loan token can move on, and a new owner or loan can link to the same property history.'],
      ['web3', 'Web3 ID', 'The borrower credential can be tokenized. Access can be revoked.']
    ];
    var tokNarration = tokSteps.map(function (step) { return [step[1], step[2]]; });
    tokStory._narration = tokNarration;
    if (stackedStories) {
      mountStackedStory(tokStory, tokSteps, function (i) {
        var cards = [
          stackCard('LOAN FILE', 'Private', ['Sensitive data stays off-chain']),
          stackCard('LOAN TOKEN', 'Data room', ['Documents minted with the token']),
          stackCard('XRPL', 'Anchored', ['Hash anchored', '7c2a…e91b']),
          stackCard('ORIGINATOR', 'Holds the token', ['Documents begin to gather with it']),
          stackCard('INVESTOR', 'Review before buying', ['Access granted', 'Revocable']),
          stackCard('SERVICER', 'History accrues', ['Payment records', 'Servicing history']),
          stackCard('TITLE', 'Property history', ['Stays with the home', 'Loan token can move on']),
          stackCard('WEB3 ID', 'Borrower credential', ['Can be tokenized', 'Access can be revoked'])
        ];
        return cards[i] || '';
      });
    } else {
    var tokLayout = null;
    function measureTok() {
      var w = tokBoard.clientWidth;
      var h = tokBoard.clientHeight;
      var cardW = Math.min(196, Math.max(148, w * 0.52));
      if (w > 800) cardW = 220;
      if (w > 980) cardW = 286;
      var cardH = cardW / 0.78;
      if (cardH > h * 0.62) {
        cardH = h * 0.62;
        cardW = cardH * 0.78;
      }
      var idW = Math.min(w - 4, w > 800 ? 340 : w - 4);
      var idH = idW / 1.586;
      if (idH > h * 0.42) {
        idH = h * 0.42;
        idW = idH * 1.586;
      }
      tokLayout = { w: w, h: h, cardW: cardW, cardH: cardH, idW: idW, idH: idH };
      ['tok-file', 'tok-title', 'tok-next'].forEach(function (id) {
        var card = document.getElementById(id);
        card.style.width = cardW + 'px';
        card.style.height = cardH + 'px';
      });
      var idCard = document.getElementById('tok-id');
      idCard.style.width = idW + 'px';
      idCard.style.height = idH + 'px';
      var ledger = document.getElementById('tok-ledger');
      ledger.style.width = Math.min(w - 4, w > 800 ? 420 : w - 4) + 'px';
      var partyW = Math.min(108, (w - 16) / 3);
      ['tok-origin', 'tok-investor', 'tok-servicer'].forEach(function (id) {
        document.getElementById(id).style.width = partyW + 'px';
      });
      document.getElementById('tok-diligence').style.width = Math.min(w - 8, w > 800 ? 320 : w - 8) + 'px';
      document.getElementById('tok-home').style.width = Math.min(w - 8, 220) + 'px';
    }
    function renderTok(index, local) {
      if (!tokLayout || tokLayout.w !== tokBoard.clientWidth || tokLayout.h !== tokBoard.clientHeight) measureTok();
      var p = index + local;
      var L = tokLayout;
      var file = document.getElementById('tok-file');
      var sealedFace = file.querySelector('.tok-face-sealed');
      var tokenFace = file.querySelector('.tok-face-token');
      var ledger = document.getElementById('tok-ledger');
      var tick = document.getElementById('tok-tick');
      var origin = document.getElementById('tok-origin');
      var investor = document.getElementById('tok-investor');
      var servicer = document.getElementById('tok-servicer');
      var diligence = document.getElementById('tok-diligence');
      var title = document.getElementById('tok-title');
      var next = document.getElementById('tok-next');
      var home = document.getElementById('tok-home');
      var link = document.getElementById('tok-link');
      var idCard = document.getElementById('tok-id');
      var mint = index === 0 ? 0 : (index === 1 ? paperClamp(local / 0.12) : 1);
      var ledgerIn = paperSpan(p, 2.05, 2.45);
      var partiesIn = paperSpan(p, 3.02, 3.35);
      var toInvestor = paperSpan(p, 4.08, 4.62);
      var toServicer = paperSpan(p, 5.08, 5.62);
      var titleClear = paperSpan(p, 6.02, 6.16);
      var titleIn = paperSpan(p, 6.12, 6.32);
      var homeLeave = paperSpan(p, 6.4, 6.54);
      var nextIn = paperSpan(p, 6.54, 6.66);
      var idIn = paperSpan(p, 7.12, 7.52);
      var centerX = (L.w - L.cardW) / 2;
      var centerY = Math.max(6, (L.h - L.cardH) / 2 - 8);
      var fileX = centerX;
      var fileY = centerY;
      var fileScale = 1;
      if (ledgerIn > 0 && partiesIn === 0) {
        fileY = Math.max(4, centerY - 28);
      }
      var partyW = origin.offsetWidth || 90;
      var partyGap = 6;
      var partyRow = partyW * 3 + partyGap * 2;
      var partyX = (L.w - partyRow) / 2;
      var partyY = 4;
      if (partiesIn > 0) {
        fileScale = paperLerp(1, 1, partiesIn);
        fileX = paperLerp(centerX, (L.w - L.cardW) / 2, partiesIn);
        fileY = paperLerp(fileY, partyY + 34, partiesIn);
      }
      var pairScale = 0.78;
      var pair = L.cardW * pairScale * 2 + 28;
      var left = Math.max(2, (L.w - pair) / 2);
      var right = left + L.cardW * pairScale + 28;
      if (right + L.cardW * pairScale > L.w - 2) right = L.w - L.cardW * pairScale - 2;
      var pairY = Math.max(4, (L.h - L.cardH * pairScale) / 2 - (idIn > 0 ? 36 : 0));
      if (titleIn > 0) {
        fileScale = paperLerp(fileScale, pairScale, titleIn);
        fileX = paperLerp(fileX, left, titleIn);
        fileY = paperLerp(fileY, pairY, titleIn);
      }
      if (homeLeave > 0) {
        fileX = paperLerp(fileX, -L.cardW * pairScale - 12, homeLeave);
      }
      if (idIn > 0) {
        fileY = paperLerp(fileY, 4, idIn);
        fileScale = paperLerp(fileScale, Math.min(fileScale, 0.62), idIn);
      }
      paperPlace(file, fileX, fileY, fileScale, 1 - homeLeave);
      file.style.zIndex = '4';
      sealedFace.style.opacity = String(1 - mint);
      tokenFace.style.opacity = String(mint);
      file.style.borderColor = mint > 0.6 ? '#39FF7A' : '#A8B8B4';

      var ledgerW = ledger.offsetWidth || Math.min(L.w - 4, 320);
      if (tick) tick.style.opacity = String(paperSpan(p, 2.4, 2.7) * (1 - partiesIn));

      paperPlace(origin, partyX, partyY, 1, partiesIn * (1 - titleClear));
      paperPlace(investor, partyX + partyW + partyGap, partyY, 1, partiesIn * (1 - titleClear));
      paperPlace(servicer, partyX + (partyW + partyGap) * 2, partyY, 1, partiesIn * (1 - titleClear));
      origin.classList.toggle('is-on', partiesIn > 0.6 && toInvestor < 0.5);
      investor.classList.toggle('is-on', toInvestor >= 0.5 && toServicer < 0.5);
      servicer.classList.toggle('is-on', toServicer >= 0.5);

      var docs = document.getElementById('tok-docs');
      var mintLocal = index === 1 ? local : (p >= 2 ? 1 : 0);
      var docOn = [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) {
        if (p >= 2) return 1;
        if (index !== 1) return 0;
        var start = 0.22 + i * 0.07;
        return paperClamp((mintLocal - (start + 0.05)) / 0.025);
      });
      docs.querySelectorAll('li').forEach(function (item, i) {
        var on = mint > 0.45 ? 1 : 0;
        var checked = docOn[i] > 0.6;
        item.style.maxHeight = on ? '36px' : '0px';
        item.style.minHeight = on ? '32px' : '0px';
        item.style.opacity = String(on * (1 - titleIn));
        item.style.marginBottom = on ? '4px' : '0px';
        item.classList.toggle('is-in', checked);
        var status = item.querySelector('em');
        if (status) status.textContent = checked ? 'In token' : 'Waiting';
      });
      if (window.NFTiScene) window.NFTiScene.mount(document.getElementById('tok-board'));
      var hashEl = file.querySelector('.tok-hash');
      var hashOn = p >= 2 ? 1 : (index === 1 ? paperClamp((local - 0.86) / 0.05) : 0);
      if (index === 1 && hashOn > 0.95) noteStoryKey(tokStory, 1);
      if (index !== 1 && local >= 0.9) noteStoryKey(tokStory, index);
      if (hashEl) hashEl.style.opacity = String(hashOn * (1 - titleIn));
      if (mint > 0.55) {
        var fitted = Math.min(L.h - 16, narrowTok(L) ? 360 : 400);
        file.style.width = Math.min(L.w - 24, narrowTok(L) ? 300 : 360) + 'px';
        file.style.height = fitted + 'px';
        L.cardW = parseFloat(file.style.width);
        L.cardH = fitted;
        fileX = (L.w - L.cardW) / 2;
        fileY = Math.max(8, (L.h - L.cardH) / 2);
        paperPlace(file, fileX, fileY, 1, 1 - homeLeave);
      } else {
        file.style.width = tokLayout.cardW + 'px';
        file.style.height = tokLayout.cardH + 'px';
      }
      var ledgerX = (L.w - ledgerW) / 2;
      var ledgerY = fileY + L.cardH * fileScale + 16;
      if (ledgerY + 36 > L.h) ledgerY = Math.max(fileY + L.cardH * fileScale + 8, L.h - 40);
      paperPlace(ledger, ledgerX, ledgerY, 1, ledgerIn * (1 - paperSpan(p, 2.82, 3.02)));
      ledger.style.zIndex = '3';
      var diligenceOn = paperSpan(p, 4.2, 4.5) * (1 - paperSpan(p, 5.02, 5.18));
      var diligenceW = diligence.offsetWidth || Math.min(L.w - 8, 280);
      var diligenceX = (L.w - diligenceW) / 2;
      var diligenceY = fileY + L.cardH * fileScale + 8;
      if (diligenceY + 62 > L.h) diligenceY = Math.max(4, L.h - 64);
      paperPlace(diligence, diligenceX, diligenceY, 1, diligenceOn);
      diligence.style.zIndex = '5';

      var titleScale = pairScale;
      var titleX = paperLerp(L.w + 8, right, titleIn);
      var titleY = pairY;
      if (idIn > 0) {
        titleY = paperLerp(pairY, 4, idIn);
        titleScale = paperLerp(pairScale, 0.62, idIn);
        titleX = paperLerp(right, Math.max(2, L.w - L.cardW * titleScale - 2), idIn);
      }
      paperPlace(title, titleX, titleY, titleScale, titleIn);
      title.style.zIndex = '4';

      var nextScale = titleScale;
      var nextX = paperLerp(-L.cardW * nextScale - 8, idIn > 0 ? 2 : left, nextIn);
      var nextY = titleY;
      paperPlace(next, nextX, nextY, nextScale, nextIn);
      next.style.zIndex = '5';

      var linked = nextIn > 0.2;
      var linkFromX = linked ? nextX : fileX;
      var linkFromScale = linked ? nextScale : fileScale;
      var linkX = linkFromX + L.cardW * linkFromScale + 4;
      var linkW = Math.max(8, titleX - linkX - 4);
      var linkOn = titleIn * (linked ? nextIn : (1 - homeLeave));
      if (titleX < linkX + 8) linkOn = 0;
      link.style.width = linkW + 'px';
      paperPlace(link, linkX, titleY + L.cardH * titleScale * 0.45, 1, linkOn);
      link.style.transform = 'translate(' + linkX.toFixed(1) + 'px,' + (titleY + L.cardH * titleScale * 0.45).toFixed(1) + 'px) scaleX(' + linkOn.toFixed(3) + ')';

      var homeOn = paperSpan(p, 6.32, 6.42) * (1 - paperSpan(p, 7.0, 7.1));
      var homeY = titleY + L.cardH * titleScale + 8;
      var homeX = Math.max(2, Math.min((L.w - (home.offsetWidth || 160)) / 2, L.w - (home.offsetWidth || 160) - 2));
      if (homeY + 64 > L.h) homeY = Math.max(titleY + L.cardH * titleScale + 4, L.h - 66);
      paperPlace(home, homeX, homeY, 1, homeOn);
      home.querySelectorAll('li').forEach(function (item, i) {
        var on = i === 0 ? homeOn > 0.6 : (i === 1 ? homeOn > 0.8 : nextIn > 0.7);
        item.classList.toggle('is-on', on);
      });

      var idX = (L.w - L.idW) / 2;
      var cardsBottom = titleY + L.cardH * Math.max(titleScale, nextIn > 0 ? nextScale : titleScale);
      if (titleIn === 0) cardsBottom = fileY + L.cardH * fileScale;
      var idY = cardsBottom + 12;
      if (idY + L.idH > L.h - 2) idY = Math.max(cardsBottom + 8, L.h - L.idH - 2);
      paperPlace(idCard, idX, idY, 1, idIn);
      idCard.style.zIndex = '6';

      paintTokCast(index, local, L, fileX, fileY, fileScale);
      paintNarration('tok-slide-now', 'tok-slide-next', 'tok-count', tokNarration, index, local);
      if (index === 1) {
        var activeRow = document.querySelector('#tok-docs li:not(.is-in)') || document.querySelector('#tok-docs li.is-in');
        var rowName = activeRow && activeRow.querySelector('b') ? activeRow.querySelector('b').textContent : 'document';
        var beat = hashOn > 0.4 ? 'The hash settles on the token.' : rowName + ' moves into the data room.';
        anchorStoryCaption(tokStory, beat, file, 'mint-' + beat);
      } else {
        anchorStoryCaption(tokStory, tokNarration[index][1], file, 'tok-' + index);
      }
    }
    function narrowTok(L) { return L.w < 720; }
    function paintTokCast(stage, local, L, fileX, fileY, fileScale) {
      var cast = document.getElementById('tok-cast');
      if (!cast) return;
      var narrow = L.w < 720;
      stage = Math.max(0, Math.min(7, stage));
      var show = {
        0: ['borrower', 'lender', 'id', 'w2', 'bank'],
        1: ['rocky', 'w2', 'bank', 'appraisal', 'title', 'cd', 'note', 'dot', 'id', 'hash'],
        2: ['hash'],
        3: ['lender', 'w2', 'bank', 'appraisal', 'title'],
        4: ['investor', 'check', 'w2', 'bank', 'appraisal', 'id'],
        5: ['pay', 'service', 'check'],
        6: ['home', 'title', 'dot', 'note', 'lien'],
        7: ['borrower', 'id', 'check']
      };
      var mintKeys = ['w2', 'bank', 'appraisal', 'title', 'cd', 'note', 'dot', 'id'];
      var names = show[stage] || [];
      var cardBottom = fileY + L.cardH * fileScale;
      var cardRight = fileX + L.cardW * fileScale;
      var mintScene = document.getElementById('tok-mint-scene');
      if (mintScene) {
        var minting = stage === 1;
        mintScene.hidden = !minting;
        if (minting) paintTokMint(local, L, fileX, fileY, fileScale);
      }
      cast.querySelectorAll('[data-cast]').forEach(function (chip) {
        var key = chip.getAttribute('data-cast');
        if (stage === 1) {
          chip.style.opacity = '0';
          chip.style.visibility = 'hidden';
          return;
        }
        var slot = names.indexOf(key);
        var on = slot >= 0 ? Math.max(0, Math.min(1, (local - 0.12 - slot * 0.06) / 0.18)) : 0;
        if (local >= 0.98 && stage !== 1) on = slot >= 0 ? 1 : 0;
        var x;
        var y;
        var chipW = narrow ? Math.min(132, (L.w - 16) / 2) : 148;
        chip.style.width = chipW + 'px';
        if (stage === 1 && slot >= 0) {
          var order = key === 'hash' ? 8 : mintKeys.indexOf(key);
          if (key === 'rocky') {
            var active = Math.max(0, Math.min(7, Math.floor((local - 0.22) / 0.07)));
            var sideRocky = active % 2 === 0 ? -1 : 1;
            x = sideRocky < 0 ? Math.max(4, fileX - chipW - 18) : Math.min(L.w - chipW - 4, cardRight + 18);
            y = Math.max(6, fileY - 30);
            on = local > 0.04 && local < 0.96 ? 1 : Math.max(0, 1 - Math.abs(local - 0.5) * 0.2);
            if (narrow) {
              x = Math.max(4, (L.w - chipW) / 2);
              y = Math.max(4, fileY - 28);
            }
          } else if (order >= 0) {
            var startAt = order === 8 ? 0.8 : 0.22 + order * 0.07;
            var travel = paperClamp((local - startAt) / 0.05);
            var dissolve = paperClamp((local - (startAt + 0.05)) / 0.055);
            var side = order % 2 === 0 ? -1 : 1;
            var lane = Math.floor(order / 2);
            var startX = side < 0 ? 6 : Math.max(6, L.w - chipW - 6);
            var startY = Math.max(6, Math.min(L.h - 28, fileY + 10 + lane * 28));
            var endX = side < 0 ? Math.max(6, fileX - chipW - 8) : Math.min(L.w - chipW - 6, cardRight + 8);
            var endY = Math.max(6, fileY + 36 + lane * 8);
            if (narrow) {
              startX = order % 2 === 0 ? 4 : Math.max(4, L.w - chipW - 4);
              startY = Math.min(L.h - 26, cardBottom + 8 + Math.floor(order / 2) * 24);
              endX = (L.w - chipW) / 2;
              endY = Math.min(L.h - 26, cardBottom + 6);
            }
            x = startX + (endX - startX) * travel;
            y = startY + (endY - startY) * travel;
            on = local >= startAt && dissolve < 1 ? 1 : 0;
            if (dissolve > 0 && dissolve < 1 && window.NFTiDigitize && chip.dataset.burst !== String(order) + ':' + stage) {
              chip.dataset.burst = String(order) + ':' + stage;
              window.NFTiDigitize.burst(chip, 'out');
            }
            if (dissolve >= 1 || local < startAt) chip.dataset.burst = '';
            on = on * (1 - dissolve);
          } else {
            x = 6;
            y = 6;
            on = 0;
          }
        } else if (narrow) {
          var col = slot % 2;
          var row = Math.floor(Math.max(0, slot) / 2);
          x = 4 + col * ((L.w - 8) / 2);
          y = Math.min(L.h - 28, cardBottom + 8 + row * 26);
          if (y + 24 > L.h) y = Math.max(4, fileY - 28 - row * 24);
        } else {
          var sideLane = slot % 2 === 0 ? -1 : 1;
          var laneDesk = Math.floor(Math.max(0, slot) / 2);
          x = sideLane < 0 ? 8 : Math.max(8, L.w - chipW - 8);
          y = Math.max(8, fileY + laneDesk * 34);
          if (stage === 2 && key === 'hash') {
            y = Math.min(L.h - 28, cardBottom + 16);
            x = (L.w - chipW) / 2;
          }
        }
        chip.style.opacity = String(on);
        chip.style.transform = 'translate(' + x.toFixed(1) + 'px,' + (y + (1 - Math.min(1, on)) * 8).toFixed(1) + 'px)';
        chip.style.visibility = on > 0.04 ? 'visible' : 'hidden';
      });
    }
    function paintTokMint(local, L, fileX, fileY, fileScale) {
      var scene = document.getElementById('tok-mint-scene');
      var rocky = document.getElementById('tok-mint-rocky');
      var lines = document.getElementById('tok-mint-lines');
      var cardW = L.cardW * fileScale;
      var rockyW = 78;
      var rockyX = Math.max(8, fileX - rockyW - 28);
      var rockyY = fileY + 36;
      if (rocky) {
        rocky.style.width = rockyW + 'px';
        paperPlace(rocky, rockyX, rockyY, 1, local > 0.04 ? 1 : 0);
      }
      var rows = document.querySelectorAll('#tok-docs li');
      var pathD = '';
      scene.querySelectorAll('.tok-fly-doc').forEach(function (doc, i) {
        var startAt = 0.16 + i * 0.08;
        var travel = paperClamp((local - startAt) / 0.06);
        var dissolve = paperClamp((local - (startAt + 0.06)) / 0.04);
        var row = rows[i];
        var rowBox = row ? row.getBoundingClientRect() : null;
        var board = tokBoard.getBoundingClientRect();
        var endX = rowBox ? Math.max(8, rowBox.left - board.left - 78) : fileX - 70;
        var endY = rowBox ? rowBox.top - board.top - 8 : fileY + 70 + i * 24;
        var startX = rockyX + rockyW - 8;
        var startY = rockyY + 18;
        var x = startX + (endX - startX) * travel;
        var y = startY + (endY - startY) * travel - Math.sin(travel * Math.PI) * 28;
        doc.style.width = '92px';
        var on = local >= startAt && dissolve < 1 ? 1 : 0;
        paperPlace(doc, x, y, 1, on);
        if (travel > 0 && travel < 1) {
          var cx = (startX + endX) / 2;
          var cy = Math.min(startY, endY) - 36;
          pathD = 'M' + startX.toFixed(1) + ' ' + startY.toFixed(1) + ' Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + endX.toFixed(1) + ' ' + endY.toFixed(1);
        }
        if (dissolve > 0 && dissolve < 1 && window.NFTiDigitize && doc.dataset.burst !== 'in-' + i) {
          doc.dataset.burst = 'in-' + i;
          window.NFTiDigitize.burst(row || doc, 'in');
        }
        if (dissolve >= 1 || local < startAt) {
          doc.querySelectorAll('.pixel-overlay').forEach(function (overlay) { overlay.remove(); });
          if (row) row.querySelectorAll('.pixel-overlay').forEach(function (overlay) { overlay.remove(); });
          doc.dataset.burst = '';
        }
      });
      if (lines) {
        lines.setAttribute('viewBox', '0 0 ' + L.w + ' ' + L.h);
        lines.innerHTML = pathD ? '<path d="' + pathD + '"></path>' : '';
      }
    }
    var tokPlayer = null;
    function updateTok() {
      if (reduced) {
        measureTok();
        if (!tokPlayer) tokPlayer = createReducedPlayer(tokStory, tokSteps.length, renderTok);
        renderTok(tokSteps.length - 1, 1);
        var list = document.getElementById('tok-static-steps');
        if (list) list.hidden = false;
        tokPin.style.height = 'auto';
        return;
      }
      if (!tokPlayer) tokPlayer = createStagePlayer(tokStory, tokPin, tokSteps.length, renderTok);
      tokPlayer.syncFromScroll();
    }
    measureTok();
    updateTok();
    rafScroll(updateTok);
    window.addEventListener('resize', function () { if (ignoreToolbarResize()) return; measureTok(); updateTok(); });
    window.addEventListener('orientationchange', function () { measureTok(); updateTok(); });
    }
  }

  var rockyStory = document.getElementById('rocky-story');
  if (rockyStory) {
    var rockyPin = document.getElementById('rocky-pin');
    var rockyBoard = document.getElementById('rocky-board');
    var rockySteps = [
      ['file', 'VA file', 'A VA file is in processing. Rocky works the file.'],
      ['ask', 'Ask borrower', 'The VA asks for a DD-214. Rocky asks the borrower for a copy.'],
      ['upload', 'Borrower uploads', 'If the borrower has one, it\'s uploaded and filed.'],
      ['request', 'Request record', 'If not, Rocky requests the record from the VA and follows up.'],
      ['coe', 'COE added', 'Rocky adds the Certificate of Eligibility. Rocky knows the next step.'],
      ['proof', 'Proof filed', 'Every task leaves proof: a timestamped capture filed with the loan. Tokenized proof. Tamper-evident by design.']
    ];
    var rockyNarration = rockySteps.map(function (step) { return [step[1], step[2]]; });
    rockyStory._narration = rockyNarration;
    if (stackedStories) {
      mountStackedStory(rockyStory, rockySteps, function (i) {
        var cards = [
          stackCard('VA FILE', 'Processing', ['From LAS', 'Rocky works the file']),
          stackCard('ASK BORROWER', 'DD-214', ['Rocky asks the borrower for a copy']),
          stackCard('BORROWER UPLOADS', 'DD-214 filed', ['If the borrower has one, it is uploaded and filed']),
          stackCard('REQUEST RECORD', 'VA follow-up', ['If not, Rocky requests the record from the VA and follows up']),
          stackCard('COE', 'Added to file', ['Rocky knows the next step']),
          stackCard('PROOF', 'Filed with the loan', ['Timestamped capture', 'Tamper-evident by design'])
        ];
        return cards[i] || '';
      });
    } else {
    var rockyLayout = null;
    function measureRocky() {
      rockyLayout = { w: rockyBoard.clientWidth, h: rockyBoard.clientHeight };
    }
    function showRockyCard(card, x, y, w, on, done) {
      if (!card) return;
      card.style.width = w + 'px';
      paperPlace(card, x, y, 1, on);
      card.classList.toggle('is-done', !!done && on > 0.4);
      card.classList.toggle('is-proof', !!done && on > 0.55);
      card.style.zIndex = '6';
    }
    function paintRockyScene(index, local, L, narrow) {
      var scene = document.getElementById('rocky-scene');
      if (!scene) return;
      if (window.NFTiScene) window.NFTiScene.mount(scene);
      var actors = {};
      scene.querySelectorAll('[data-rocky-actor]').forEach(function (node) { actors[node.getAttribute('data-rocky-actor')] = node; });
      var left = narrow ? 8 : Math.max(12, L.w * 0.06);
      var mid = L.w * 0.34;
      var baseY = Math.max(24, L.h * 0.28);
      function put(name, x, y, on) {
        var node = actors[name];
        if (!node) return;
        node.style.width = '92px';
        node.style.height = '88px';
        paperPlace(node, x, y, 1, on);
      }
      var panel = document.getElementById('rocky-file-panel');
      var panelX = left;
      var panelY = baseY;
      if (panel) {
        panel.style.width = '168px';
        panel.style.height = 'auto';
        paperPlace(panel, panelX, panelY, 1, 1);
        var filedDd = panel.querySelector('[data-filed="dd214"]');
        var filedCoe = panel.querySelector('[data-filed="coe"]');
        if (filedDd) filedDd.hidden = index < 2 || (index === 2 && local < 0.62);
        if (filedCoe) filedCoe.hidden = index < 4;
      }
      put('folder', left, baseY, 0);
      put('rocky', left + 190, baseY + 8, 1);
      put('borrower', left - 8, baseY + 168, 1);
      put('va', left + 210, baseY + 168, index >= 3 ? 1 : 0);
      var fly = index === 2 ? paperClamp((local - 0.12) / 0.42) : index > 2 ? 1 : 0;
      var ddX = paperLerp(left + 8, panelX + 36, fly);
      var ddY = paperLerp(baseY + 150, panelY + 58, fly);
      put('dd214', ddX, ddY, index === 2 && fly < 0.98 ? 1 : 0);
      var req = index === 3 ? paperClamp((local - 0.08) / 0.28) : 0;
      var back = index === 3 ? paperClamp((local - 0.48) / 0.28) : 0;
      if (index === 3) {
        put('dd214', paperLerp(left + 190, left + 190, req) + (back > 0 ? paperLerp(0, panelX + 36 - (left + 190), back) : paperLerp(0, 8, req)), paperLerp(baseY + 20, baseY + 150, req) + (back > 0 ? paperLerp(0, panelY + 58 - (baseY + 150), back) : 0), back < 0.98 ? 1 : 0);
      }
      put('coe', panelX + 36, panelY + 78, index >= 4 ? 1 : 0);
      var proof = document.querySelector('#rocky-scene [data-rocky-actor="proof"]');
      if (proof) {
        var proofLabel = proof.querySelector('b');
        if (proofLabel) proofLabel.textContent = index >= 3 && (index > 3 || local > 0.78) ? 'Proof 10:51' : 'Proof 10:44';
        put('proof', panelX + 4, panelY + 118, (index === 2 && local > 0.66) || index > 2 ? 1 : 0);
      }
    }
    function renderRocky(index, local) {
      if (!rockyLayout || rockyLayout.w !== rockyBoard.clientWidth || rockyLayout.h !== rockyBoard.clientHeight) measureRocky();
      var p = index + local;
      var L = rockyLayout;
      var narrow = L.w < 720;
      var file = document.getElementById('rocky-file');
      var cardW = narrow ? Math.min(L.w - 8, 168) : (L.w > 900 ? 228 : 168);
      var cardH = cardW / 0.77;
      if (cardH > L.h * 0.42) {
        cardH = L.h * 0.42;
        cardW = cardH * 0.77;
      }
      file.style.width = cardW + 'px';
      file.style.height = cardH + 'px';
      var fileX = narrow ? (L.w - cardW) / 2 : Math.max(8, (L.w - cardW - 250) / 2);
      var fileY = narrow ? 8 : Math.max(12, (L.h - cardH) / 2 - 24);
      paperPlace(file, fileX, fileY, 1, 0);
      file.style.zIndex = '4';
      paintRockyScene(index, local, L, narrow);
      file.querySelector('[data-rocky="file"]').classList.toggle('is-on', p > 0.15);
      file.querySelector('[data-rocky="ask"]').classList.toggle('is-on', p > 1.35);
      file.querySelector('[data-rocky="coe"]').classList.toggle('is-on', p > 3.35);
      document.getElementById('rocky-proof-line').classList.toggle('is-on', p > 4.2);
      document.getElementById('rocky-badge').textContent = p > 3.4 ? 'COE' : 'PROCESSING';
      var taskW = Math.min(L.w - 8, narrow ? L.w - 8 : 240);
      var taskX = narrow ? (L.w - taskW) / 2 : Math.min(L.w - taskW - 4, fileX + cardW + 12);
      var taskY = narrow ? fileY + cardH + 10 : Math.max(16, fileY);
      var askOn = index === 1 ? 1 : 0;
      var uploadOn = index === 2 ? 1 : index === 3 ? 0.38 : 0;
      var requestOn = index === 3 ? 1 : 0;
      var coeOn = index === 4 ? 1 : 0;
      showRockyCard(document.getElementById('rocky-ask'), taskX, taskY, taskW, askOn, local > 0.45);
      var half = narrow ? L.w - 8 : 220;
      showRockyCard(document.getElementById('rocky-upload'), narrow ? 4 : taskX, taskY, half, uploadOn, index > 2 || local > 0.62);
      showRockyCard(document.getElementById('rocky-request'), narrow ? 4 : taskX, taskY + (narrow ? 108 : 118), half, requestOn, local > 0.72);
      showRockyCard(document.getElementById('rocky-coe'), taskX, taskY, taskW, coeOn, local > 0.45);
      var signoff = document.getElementById('rocky-signoff');
      signoff.style.width = Math.min(L.w - 8, 360) + 'px';
      paperPlace(signoff, (L.w - Math.min(L.w - 8, 360)) / 2, Math.max(4, L.h - 58), 1, paperSpan(p, 0.2, 0.45));
      if (index === 0 && local >= 0.5) noteStoryKey(rockyStory, 0);
      if (index === 1 && local >= 0.45) noteStoryKey(rockyStory, 1);
      if (index === 2 && local >= 0.7) noteStoryKey(rockyStory, 2);
      if (index === 3 && local >= 0.78) noteStoryKey(rockyStory, 3);
      if (index === 4 && local >= 0.45) noteStoryKey(rockyStory, 4);
      if (index === 5 && local >= 0.5) noteStoryKey(rockyStory, 5);
      paintNarration('rocky-slide-now', 'rocky-slide-next', 'rocky-count', rockyNarration, index, local);
    }
    var rockyPlayer = null;
    function updateRocky() {
      if (reduced) {
        measureRocky();
        if (!rockyPlayer) rockyPlayer = createReducedPlayer(rockyStory, rockySteps.length, renderRocky);
        renderRocky(rockySteps.length - 1, 1);
        var list = document.getElementById('rocky-static-steps');
        if (list) list.hidden = false;
        return;
      }
      if (!rockyPlayer) rockyPlayer = createStagePlayer(rockyStory, rockyPin, rockySteps.length, renderRocky);
      rockyPlayer.syncFromScroll();
    }
    measureRocky();
    updateRocky();
    rafScroll(updateRocky);
    window.addEventListener('resize', function () { if (ignoreToolbarResize()) return; measureRocky(); updateRocky(); });
    window.addEventListener('orientationchange', function () { measureRocky(); updateRocky(); });
    }
  }

  var docsStory = document.getElementById('docs-story');
  if (docsStory) {
    var docsPin = document.getElementById('docs-pin');
    var docsBoard = document.getElementById('docs-board');
    var docsMeter = document.getElementById('docs-meter');
    var docsTally = document.getElementById('docs-tally');
    var docsRecord = document.getElementById('docs-record');
    var docsContrast = document.getElementById('docs-contrast');
    var docsStatic = document.getElementById('docs-static');
    var docsCatalog = [
      ['borrower', 'Borrower Documents', [
        'Tax Returns', 'Pay Statement', 'Bank Statement', 'Information Returns', 'Mortgage Statement',
        'Investment Statement', 'Insurance Quote', 'Government Issued ID', 'DD-214', 'Award Letters'
      ]],
      ['forms', 'Loan Forms', [
        'Electronic Communications Consent Form', 'Credit Authorization Form', 'Employment Verification Form',
        'Home Loan Toolkit Acknowledgment', 'Appraisal Authorization Form', 'Borrower Certification & Authorization',
        'Flood Hazard Disclosure', 'Initial Escrow Disclosure Form', 'Tax Transcripts (4506-C)', 'Title Insurance Policy',
        'Plat Survey', 'Notice of Right to Cancel', 'Servicing Disclosure Statement', 'HUD-1',
        'Title Quote / Preliminary Closing Disclosure', 'TILA Disclosure Statement', 'Mortgage Deed or Trust',
        'Promissory Note', 'Acknowledgment of Loan Terms', 'Notice of Right to Receive Appraisal', 'US Patriot Act Form',
        'ECOA Disclosures', 'Fair Lending Notice', 'Anti-Steering Disclosure', 'Verification of Deposit',
        'Asset & Liability Verification Forms', 'Title Insurance Authorization', 'Home Owners Insurance Requirement Disclosure',
        'Occupancy Affidavit', 'FCRA Disclosure', 'Mortgage Insurance Disclosure', 'IRS Reporting Disclosure (W-9)',
        'Identity Affidavit', 'No Additional Debt Certification', 'Title Commitment', 'Title Endorsement',
        'FACT Act Notice', 'Tax Payer Consent Form', 'Tax and Insurance Information Sheet',
        'Mortgage Escrow Account Act Applicability', 'Legal Description', 'Closing Worksheet', 'Closing Instructions',
        'Initial Amortization Schedule', 'Mortgage Fraud Disclosure', 'Collateral Protection Act Notice',
        'Errors and Omissions / Compliance Agreement', '1-4 Family Rider', 'Cover Sheet', 'First Payment Sheet',
        'Form SSA-89', 'Supplemental Consumer Information Form', 'Intent to Proceed'
      ]],
      ['loan', 'Loan Documents', [
        'AUS Return', 'Credit Report', 'CAIVRS', 'Written Verification of Employment', 'Verbal Verification of Employment',
        'Investment Statement', 'Insurance Quote', 'Government Issued ID', 'Condo Questionnaire', 'Appraisal Report',
        'Appraisal Invoice', 'Credit Report Invoice', 'Appraisal SSR', 'Interest Rate Lock Form', 'Attorney Invoice',
        'Underwriting Conditional Approval', 'Change of Circumstance', 'Mortgage Insurance Quote'
      ]]
    ];
    var docsItems = [];
    var docsGroups = [];
    docsCatalog.forEach(function (group) {
      var label = document.createElement('div');
      label.className = 'docs-group';
      label.textContent = group[1];
      docsBoard.appendChild(label);
      docsGroups.push({ key: group[0], title: group[1], el: label, items: [] });
      group[2].forEach(function (name) {
        var tile = document.createElement('div');
        tile.className = 'docs-tile';
        tile.setAttribute('data-group', group[0]);
        var text = document.createElement('span');
        text.textContent = name;
        tile.appendChild(text);
        docsBoard.appendChild(tile);
        var item = { name: name, group: group[0], el: tile, index: docsItems.length };
        docsItems.push(item);
        docsGroups[docsGroups.length - 1].items.push(item);
      });
    });
    var docsSteps = [
      ['pile', '81 documents', 'Borrower documents, loan forms, and loan documents fill the file.'],
      ['seal', 'One token', 'The documents compress into one sealed loan record, then one token.'],
      ['review', 'Review before buying', 'An investor or auditor can review one verified, tamper-evident record before buying.']
    ];
    var docsNarration = docsSteps.map(function (step) { return [step[1], step[2]]; });
    docsStory._narration = docsNarration;
    if (stackedStories) {
      mountStackedStory(docsStory, docsSteps, function (i) {
        var cards = [
          stackCard('81 DOCUMENTS', 'Three groups', ['Borrower Documents · 10', 'Loan Forms · 53', 'Loan Documents · 18']),
          stackCard('ONE TOKEN', 'Sealed record', ['Documents compress into one record', 'Then one token']),
          stackCard('WITH NFTI', 'Review before buying', ['One verified record', 'Tamper-evident'])
        ];
        return cards[i] || '';
      });
    } else {
    var docsLayout = null;
    function docsJitter(i, narrow) {
      if (narrow) {
        return {
          rot: ((i * 17) % 7) - 3,
          dx: ((i * 13) % 5) - 2,
          dy: ((i * 7) % 3) - 1
        };
      }
      return {
        rot: ((i * 17) % 15) - 7,
        dx: ((i * 13) % 11) - 5,
        dy: ((i * 7) % 9) - 4
      };
    }
    function docsPlace(el, x, y, scale, opacity, rot) {
      if (!el) return;
      el.style.opacity = String(paperClamp(opacity));
      el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + scale.toFixed(3) + ') rotate(' + (rot || 0).toFixed(2) + 'deg)';
    }
    function measureDocs() {
      var w = docsBoard.clientWidth;
      var h = docsBoard.clientHeight;
      var narrow = w < 720;
      var cardW = Math.min(196, Math.max(148, w * 0.42));
      if (w > 800) cardW = 220;
      if (w > 980) cardW = 286;
      var cardH = cardW / 0.78;
      if (cardH > h * 0.46) {
        cardH = h * 0.46;
        cardW = cardH * 0.78;
      }
      docsRecord.style.width = cardW + 'px';
      docsRecord.style.height = cardH + 'px';
      var contrastW = Math.min(w - 4, w > 800 ? 640 : w - 4);
      docsContrast.style.width = contrastW + 'px';
      var groups = [];
      if (narrow) {
        var colsFor = [2, 4, 3];
        var gapN = 2;
        var headN = 13;
        var rowsN = docsGroups.map(function (group, gi) { return Math.ceil(group.items.length / colsFor[gi]); });
        var gapsN = 6;
        var tileH = Math.max(11, Math.min(15, (h - 4 - headN * 3 - gapsN * 2 - 4) / (rowsN[0] + rowsN[1] + rowsN[2]) - 1));
        var y = 1;
        docsGroups.forEach(function (group, gi) {
          var cols = colsFor[gi];
          var tileW = Math.max(48, (w - 4 - gapN * (cols - 1)) / cols);
          groups.push({
            key: group.key,
            x: 1,
            y: y,
            w: w - 2,
            cols: cols,
            tileW: tileW,
            tileH: tileH,
            gap: gapN,
            headH: headN,
            rowGap: 1
          });
          y += headN + rowsN[gi] * (tileH + 1) + gapsN;
        });
      } else {
        var pad = 4;
        var gapX = 8;
        var usable = w - pad * 2;
        var widths = [usable * 0.20, usable * 0.54, usable * 0.26];
        var colsD = [2, w > 1100 ? 7 : 6, 3];
        var headD = 16;
        var maxRows = Math.max(
          Math.ceil(docsGroups[0].items.length / colsD[0]),
          Math.ceil(docsGroups[1].items.length / colsD[1]),
          Math.ceil(docsGroups[2].items.length / colsD[2])
        );
        var tileHD = Math.max(18, Math.min(28, (h - headD - 16) / maxRows - 2));
        var pileH = headD + maxRows * (tileHD + 2);
        var y0 = Math.max(2, (h - pileH) / 2);
        var x = pad;
        docsGroups.forEach(function (group, gi) {
          var cols = colsD[gi];
          var gap = 3;
          var tileW = Math.max(58, (widths[gi] - gap * (cols - 1)) / cols);
          groups.push({
            key: group.key,
            x: x,
            y: y0,
            w: widths[gi],
            cols: cols,
            tileW: tileW,
            tileH: tileHD,
            gap: gap,
            headH: headD,
            rowGap: 2
          });
          x += widths[gi] + gapX;
        });
      }
      docsItems.forEach(function (item) {
        var layout = groups.filter(function (g) { return g.key === item.group; })[0];
        item.el.style.width = layout.tileW + 'px';
        item.el.style.height = layout.tileH + 'px';
      });
      docsLayout = { w: w, h: h, narrow: narrow, cardW: cardW, cardH: cardH, contrastW: contrastW, groups: groups };
    }
    function pileSlot(item) {
      var layout = docsLayout.groups.filter(function (g) { return g.key === item.group; })[0];
      var local = 0;
      docsGroups.forEach(function (group) {
        if (group.key === item.group) {
          local = group.items.indexOf(item);
        }
      });
      var col = local % layout.cols;
      var row = Math.floor(local / layout.cols);
      var jitter = docsJitter(item.index, docsLayout.narrow);
      var x = layout.x + col * (layout.tileW + layout.gap) + jitter.dx;
      var y = layout.y + layout.headH + row * (layout.tileH + (layout.rowGap || 2)) + jitter.dy;
      return {
        x: Math.max(0, Math.min(docsLayout.w - layout.tileW, x)),
        y: Math.max(layout.y + layout.headH, Math.min(docsLayout.h - layout.tileH, y)),
        rot: jitter.rot
      };
    }
    function renderDocs(index, local) {
      if (!docsLayout || docsLayout.w !== docsBoard.clientWidth || docsLayout.h !== docsBoard.clientHeight) measureDocs();
      var p = index + local;
      var L = docsLayout;
      var appear = paperSpan(p, 0.02, 0.88);
      var compress = paperSpan(p, 1.04, 1.78);
      var token = paperSpan(p, 1.62, 2.05);
      var contrast = paperSpan(p, 2.12, 2.62);
      var shown = Math.round(appear * docsItems.length);
      if (docsTally) docsTally.textContent = String(p >= 1 ? docsItems.length : shown);
      if (index === 0 && appear > 0.98) noteStoryKey(docsStory, 0);
      if (index === 1 && local >= 0.96) noteStoryKey(docsStory, 1);
      if (index === 2 && contrast > 0.98) noteStoryKey(docsStory, 2);
      if (docsMeter) docsMeter.style.opacity = String(1 - contrast * 0.85);
      docsGroups.forEach(function (group, gi) {
        var layout = L.groups[gi];
        docsPlace(group.el, layout.x, layout.y, 1, appear * (1 - compress), 0);
      });
      var stackX = (L.w - L.cardW) / 2;
      var stackY = Math.max(4, (L.h - L.cardH) / 2 - (contrast > 0 ? 28 : 8));
      if (contrast > 0) stackY = Math.max(2, 4);
      docsItems.forEach(function (item) {
        var slot = pileSlot(item);
        var arrive = paperClamp((appear * docsItems.length - item.index) / 1.4);
        var fly = paperEase(paperClamp((compress - item.index / docsItems.length * 0.28) / 0.72));
        var x = paperLerp(slot.x, stackX + (item.index % 5) * 1.4, fly);
        var y = paperLerp(slot.y, stackY + (item.index % 7) * 1.1, fly);
        var scale = paperLerp(1, 0.42, fly);
        var rot = paperLerp(slot.rot, 0, fly);
        var opacity = arrive * (1 - paperSpan(fly, 0.72, 1));
        docsPlace(item.el, x, y, scale, opacity, rot);
        item.el.style.zIndex = String(2 + (item.index % 6));
      });
      var sealedFace = docsRecord.querySelector('.tok-face-sealed');
      var tokenFace = docsRecord.querySelector('.tok-face-token');
      var recordOn = paperSpan(compress, 0.72, 1);
      var recordScale = paperLerp(0.86, 1, recordOn);
      if (contrast > 0) recordScale = paperLerp(recordScale, L.narrow ? 0.62 : 0.72, contrast);
      var recordX = (L.w - L.cardW * recordScale) / 2;
      var recordY = stackY;
      paperPlace(docsRecord, recordX, recordY, recordScale, recordOn);
      docsRecord.style.zIndex = '8';
      sealedFace.style.opacity = String(1 - token);
      tokenFace.style.opacity = String(token);
      docsRecord.style.borderColor = token > 0.55 ? '#39FF7A' : '#A8B8B4';
      var contrastH = docsContrast.offsetHeight || (L.narrow ? 168 : 108);
      var contrastX = (L.w - L.contrastW) / 2;
      var contrastY = recordY + L.cardH * recordScale + 10;
      if (contrastY + contrastH > L.h - 2) contrastY = Math.max(recordY + 8, L.h - contrastH - 2);
      paperPlace(docsContrast, contrastX, contrastY, 1, contrast);
      docsContrast.style.zIndex = '9';
      paintNarration('docs-slide-now', 'docs-slide-next', 'docs-count', docsNarration, index, local, 0.97);
    }
    function fillDocsStatic() {
      if (!docsStatic) return;
      var before = docsStatic.querySelector('[data-static="before"] ul');
      if (!before || before.childNodes.length) return;
      docsCatalog.forEach(function (group) {
        var head = document.createElement('li');
        head.setAttribute('data-head', '');
        head.textContent = group[1] + ' · ' + group[2].length;
        before.appendChild(head);
        group[2].forEach(function (name) {
          var li = document.createElement('li');
          li.textContent = name;
          before.appendChild(li);
        });
      });
    }
    var docsPlayer = null;
    function updateDocs() {
      if (reduced) {
        fillDocsStatic();
        if (!docsPlayer) docsPlayer = createReducedPlayer(docsStory, docsSteps.length, renderDocs);
        if (docsStatic) docsStatic.hidden = false;
        if (docsBoard) docsBoard.hidden = true;
        if (docsMeter) docsMeter.hidden = true;
        docsPin.style.height = 'auto';
        paintNarration('docs-slide-now', 'docs-slide-next', 'docs-count', [
          ['Today', '81 documents, scattered across systems, re-reviewed at every handoff.'],
          ['With NFTi', 'One verified, tamper-evident record an investor or auditor can review before buying.']
        ], 1, 1);
        return;
      }
      if (!docsPlayer) docsPlayer = createStagePlayer(docsStory, docsPin, docsSteps.length, renderDocs);
      docsPlayer.syncFromScroll();
    }
    measureDocs();
    updateDocs();
    rafScroll(updateDocs);
    window.addEventListener('resize', function () { if (ignoreToolbarResize()) return; measureDocs(); updateDocs(); });
    window.addEventListener('orientationchange', function () { measureDocs(); updateDocs(); });
    }
  }

  var storySkip = document.getElementById('story-skip');
  var storyPlay = document.getElementById('story-play');
  var storyControls = document.getElementById('story-controls');
    var orbitStoryEl = document.getElementById('orbit-story');
    if (orbitStoryEl) orbitStoryEl._narration = orbitNarration;
    var storySections = Array.prototype.slice.call(document.querySelectorAll('#las-story, #los-story, #orbit-story, #tok-story, #docs-story, #rocky-story'));
  if (storySkip && storySections.length) {
    var activeStory = null;
    var storyCounts = { 'las-story': 8, 'los-story': 8, 'orbit-story': 10, 'tok-story': 8, 'docs-story': 3, 'rocky-story': 6 };
    var heavyStages = {
      'las-story': { 1: 1, 3: 1, 5: 1 },
      'los-story': { 1: 1, 2: 1 },
      'orbit-story': { 3: 1, 4: 1 },
      'tok-story': { 4: 1 },
      'docs-story': { 0: 1, 1: 1 },
      'rocky-story': { 2: 1, 3: 1, 5: 1 }
    };
    var autoplay = {
      story: null,
      playing: false,
      userPaused: false,
      ended: false,
      holdTimer: 0,
      holdLeft: 0,
      holdIndex: 0,
      holdStory: null,
      dwellRaf: 0,
      dwellStory: null,
      stageStarted: 0,
      dwellTotal: 0,
      dwellStarted: 0,
      gen: 0,
      startScroll: 0,
      pauseScroll: 0,
      started: false
    };
    var playOverlay = document.createElement('div');
    playOverlay.className = 'story-play-overlay';
    playOverlay.id = 'story-play-overlay';
    playOverlay.hidden = true;
    playOverlay.innerHTML = '<button type="button" class="story-play-orb" id="story-play-orb"><span class="story-play-tri" aria-hidden="true"></span><span>Play walkthrough</span></button>';
    var endOverlay = document.createElement('div');
    endOverlay.className = 'story-end-overlay';
    endOverlay.id = 'story-end-overlay';
    endOverlay.hidden = true;
    endOverlay.innerHTML = '<button type="button" class="story-continue" id="story-continue">Continue</button><button type="button" class="story-replay" id="story-replay">Replay</button>';
    document.body.appendChild(playOverlay);
    document.body.appendChild(endOverlay);
    var playOrb = document.getElementById('story-play-orb');
    var continueBtn = document.getElementById('story-continue');
    var replayBtn = document.getElementById('story-replay');

    function storyInView(story) {
      var rect = story.getBoundingClientRect();
      var next = story.nextElementSibling;
      var nextTop = next ? next.getBoundingClientRect().top : rect.bottom;
      var pin = story.querySelector('[id$="-pin"]');
      var pinned = pin && getComputedStyle(pin).position !== 'static';
      if (pinned) return rect.top <= 96 && nextTop > viewportHeight() * 0.42 && rect.bottom > 80;
      return rect.top < viewportHeight() * 0.78 && rect.bottom > 96 && nextTop > 88;
    }
    function menuIsOpen() {
      return document.getElementById('nav-sheet') && document.getElementById('nav-sheet').classList.contains('open');
    }
    function setPlayLabel() {
      if (!storyPlay) return;
      var playing = autoplay.playing;
      storyPlay.textContent = playing ? 'Pause' : 'Play';
      storyPlay.setAttribute('aria-pressed', playing ? 'true' : 'false');
      storyPlay.setAttribute('aria-label', playing ? 'Pause story' : 'Play story');
    }
    function storyPin(story) {
      return story.querySelector('[id$="-pin"]');
    }
    function stageCount(story) {
      return storyCounts[story.id] || 1;
    }
    function playerFor(story) {
      return story ? storyPlayers[story.id] : null;
    }
    function stageReadingMs(story, index) {
      var steps = story && story._narration;
      var step = steps && steps[index];
      var text = step ? (step[0] + ' ' + step[1]) : '';
      if (!text) {
        var pin = storyPin(story);
        var heading = pin && pin.querySelector('.story-slide h2');
        var copy = pin && pin.querySelector('.story-slide p');
        text = (((heading && heading.textContent) || '') + ' ' + ((copy && copy.textContent) || '')).trim();
      }
      if (captionState.story === story.id && captionState.text) text = captionState.text;
      var words = text ? text.split(/\s+/).length : 0;
      return Math.max(4000, 1500 + words * 200);
    }
    function stageHoldMs(story, index) {
      var anim = reduced ? 0 : stageAnimMs(story.id, index);
      if (reduced) return Math.max(1100, stageReadingMs(story, index));
      var hold = Math.max(anim, stageReadingMs(story, index));
      if (index === 0) hold = Math.max(6000, hold + 1200);
      return hold;
    }
    function setDwellProgress(story, ratio) {
      var pin = storyPin(story);
      if (!pin) return;
      var bar = pin.querySelector('.story-dwell i');
      if (!bar) {
        var wrap = document.createElement('div');
        wrap.className = 'story-dwell';
        wrap.setAttribute('aria-hidden', 'true');
        wrap.innerHTML = '<i></i>';
        var head = pin.querySelector('.story-head');
        if (head) head.appendChild(wrap);
        else pin.appendChild(wrap);
        bar = wrap.querySelector('i');
      }
      bar.style.transform = 'scaleX(' + Math.max(0, Math.min(1, ratio)) + ')';
      paintStoryRail(story, ratio);
    }
    function railDesktop() {
      return window.innerWidth >= 901;
    }
    function storyStageIndex(story) {
      var pin = storyPin(story);
      var countEl = pin && pin.querySelector('.story-count');
      var match = countEl && String(countEl.textContent || '').match(/(\d+)\s*\/\s*(\d+)/);
      if (match) return Math.max(0, Math.min(stageCount(story) - 1, Number(match[1]) - 1));
      var player = playerFor(story);
      var count = stageCount(story);
      if (!player) return 0;
      var p = player.progress();
      if (p >= count) return count - 1;
      if (p <= 0) return 0;
      var index = Math.floor(p);
      var local = p - index;
      if (local <= 0.0001 && index > 0) return index - 1;
      return Math.min(count - 1, index);
    }
    function storyStageLabels(story) {
      var steps = story && story._narration;
      var labels = steps && steps.length ? steps.map(function (step) { return step[0]; }) : [];
      if (story && story.id === 'las-story' && labels.length) {
        var choice = window.__nftiLasChoice;
        labels[0] = choice && choice.option ? choice.option.name : 'Choose loan type';
      }
      return labels;
    }
    function mountStoryRail(story) {
      var pin = storyPin(story);
      if (!pin || pin.querySelector('.story-rail')) return pin && pin.querySelector('.story-rail');
      var labels = storyStageLabels(story);
      var count = stageCount(story);
      var rail = document.createElement('nav');
      rail.className = 'story-rail';
      rail.setAttribute('aria-label', 'Story stages');
      var line = document.createElement('i');
      line.className = 'story-rail-line';
      line.innerHTML = '<b></b>';
      var list = document.createElement('ol');
      for (var i = 0; i < count; i++) {
        var item = document.createElement('li');
        var button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('data-stage', String(i));
        button.innerHTML = '<span class="story-rail-num">' + (i + 1) + '/' + count + '</span><span class="story-rail-name"></span><i class="story-rail-fill"><b></b></i>';
        button.querySelector('.story-rail-name').textContent = labels[i] || ('Stage ' + (i + 1));
        button.querySelector('.story-rail-name').setAttribute('data-rail-name', '');
        button.addEventListener('click', function (event) {
          event.preventDefault();
          event.stopPropagation();
          jumpToStoryStage(story, Number(this.getAttribute('data-stage')));
        });
        item.appendChild(button);
        list.appendChild(item);
      }
      rail.appendChild(line);
      rail.appendChild(list);
      pin.appendChild(rail);
      return rail;
    }
    window.__nftiPaintRail = function (story) { paintStoryRail(story); };
    function paintStoryRail(story, dwellRatio) {
      if (!story || !railDesktop()) return;
      var rail = mountStoryRail(story);
      if (!rail) return;
      var count = stageCount(story);
      var index = storyStageIndex(story);
      var player = playerFor(story);
      var p = player ? player.progress() : 0;
      var local = Math.max(0, Math.min(1, p - index));
      if (p >= index + 1) local = 1;
      var fill = typeof dwellRatio === 'number' ? dwellRatio : local;
      if (autoplay.dwellStory === story && autoplay.dwellTotal) {
        var elapsed = autoplay.dwellPaused ? autoplay.dwellElapsed : (performance.now() - autoplay.dwellStarted);
        fill = Math.max(0, Math.min(1, elapsed / autoplay.dwellTotal));
      }
      var labels = storyStageLabels(story);
      rail.querySelectorAll('button').forEach(function (button, i) {
        var name = button.querySelector('.story-rail-name');
        if (name) name.textContent = labels[i] || ('Stage ' + (i + 1));
        button.classList.toggle('is-done', i < index);
        button.classList.toggle('is-current', i === index);
        button.classList.toggle('is-next', i > index);
        button.setAttribute('aria-current', i === index ? 'step' : 'false');
        var bar = button.querySelector('.story-rail-fill b');
        if (bar) bar.style.transform = 'scaleX(' + (i === index ? fill : (i < index ? 1 : 0)) + ')';
      });
      var line = rail.querySelector('.story-rail-line b');
      var advanced = count <= 1 ? 1 : (index + (index === count - 1 ? fill : fill * 0.85)) / (count - 1);
      if (line) line.style.transform = 'scaleY(' + Math.max(0, Math.min(1, advanced)) + ')';
    }
    var railJumpUntil = 0;
    function jumpToStoryStage(story, index) {
      var player = playerFor(story);
      var pin = storyPin(story);
      if (!player || !pin) return;
      if (autoplay.playing && autoplay.story === story) pauseInPlace(true, false);
      if (story.id === 'las-story' && index === 0 && typeof window.__nftiLasReset === 'function') window.__nftiLasReset();
      autoplay.story = story;
      autoplay.started = true;
      autoplay.ended = false;
      autoplay.holdLeft = 0;
      stopDwellMeter();
      player.hold();
      var count = stageCount(story);
      index = Math.max(0, Math.min(count - 1, index));
      player.jumpTo(index + 0.999);
      var scrollable = Math.max(1, story.offsetHeight - pin.offsetHeight);
      var top = story.getBoundingClientRect().top + window.scrollY;
      railJumpUntil = performance.now() + 500;
      window.scrollTo(0, top + scrollable * ((index + 0.92) / count));
      hideOverlays();
      setPlayLabel();
      paintStoryRail(story, 1);
      requestAnimationFrame(function () {
        player.hold();
        player.jumpTo(index + 0.999);
        paintStoryRail(story, 1);
      });
    }
    function paintVisibleRails() {
      if (!railDesktop()) return;
      storySections.forEach(function (story) {
        if (storyInView(story)) paintStoryRail(story);
      });
    }
    function tickDwellMeter(story) {
      function tick(now) {
        if (!autoplay.playing || autoplay.dwellStory !== story) return;
        var elapsed = now - autoplay.dwellStarted;
        setDwellProgress(story, elapsed / Math.max(1, autoplay.dwellTotal));
        if (elapsed < autoplay.dwellTotal) autoplay.dwellRaf = requestAnimationFrame(tick);
      }
      autoplay.dwellRaf = requestAnimationFrame(tick);
    }
    function startDwellMeter(story, total, index) {
      stopDwellMeter();
      autoplay.dwellStory = story;
      autoplay.dwellIndex = index;
      autoplay.dwellTotal = total;
      autoplay.dwellStarted = performance.now();
      autoplay.dwellElapsed = 0;
      autoplay.dwellPaused = 0;
      pinHoldClass(story, false);
      tickDwellMeter(story);
    }
    function pauseDwellMeter() {
      if (autoplay.dwellStarted && !autoplay.dwellPaused) {
        autoplay.dwellElapsed = performance.now() - autoplay.dwellStarted;
        autoplay.dwellPaused = performance.now();
      }
      if (autoplay.dwellRaf) cancelAnimationFrame(autoplay.dwellRaf);
      autoplay.dwellRaf = 0;
      if (autoplay.dwellStory) pinHoldClass(autoplay.dwellStory, false);
    }
    function resumeDwellMeter(story) {
      if (!story || autoplay.dwellStory !== story) return;
      autoplay.dwellStarted = performance.now() - (autoplay.dwellElapsed || 0);
      autoplay.dwellPaused = 0;
      tickDwellMeter(story);
    }
    function stopDwellMeter() {
      if (autoplay.dwellRaf) cancelAnimationFrame(autoplay.dwellRaf);
      autoplay.dwellRaf = 0;
      if (autoplay.dwellStory) pinHoldClass(autoplay.dwellStory, false);
      autoplay.dwellElapsed = 0;
      autoplay.dwellPaused = 0;
    }
    function pinHoldClass(story, on) {
      var pin = storyPin(story);
      if (pin) pin.classList.toggle('is-stage-hold', !!on);
    }
    function clearHold() {
      if (autoplay.holdTimer) clearTimeout(autoplay.holdTimer);
      autoplay.holdTimer = 0;
    }
    function stopInPlace() {
      autoplay.gen += 1;
      clearHold();
      if (autoplay.introTimer) {
        autoplay.introLeft = Math.max(0, autoplay.introLeft - (performance.now() - (autoplay.introStarted || performance.now())));
        clearTimeout(autoplay.introTimer);
        autoplay.introTimer = 0;
      }
    }
    function placeOverlays(story) {
      var pin = storyPin(story);
      if (!pin) return;
      if (playOverlay.parentNode !== pin) pin.appendChild(playOverlay);
      if (endOverlay.parentNode !== pin) pin.appendChild(endOverlay);
    }
    function hideOverlays() {
      playOverlay.hidden = true;
      endOverlay.hidden = true;
    }
    function showPlayOverlay(story) {
      placeOverlays(story);
      endOverlay.hidden = true;
      var lasCount = document.getElementById('las-count');
      var pinNow = activeStory && storyPin(activeStory);
      var pinBox = pinNow && pinNow.getBoundingClientRect();
      var pinVisible = pinBox && pinBox.top < 80 && pinBox.bottom > window.innerHeight * 0.6;
      playOverlay.hidden = !!pinVisible;
    }
    function showEndOverlay(story) {
      placeOverlays(story);
      playOverlay.hidden = true;
      endOverlay.hidden = false;
    }
    function storyMotionNodes(story) {
      var pin = storyPin(story);
      return pin || story;
    }
    function pauseStoryMotion(story) {
      var root = storyMotionNodes(story);
      if (!root) return;
      root.classList.add('is-motion-paused');
      if (root.getAnimations) {
        root.getAnimations({ subtree: true }).forEach(function (animation) {
          if (animation.playState === 'running') animation.pause();
        });
      }
    }
    function resumeStoryMotion(story) {
      var root = storyMotionNodes(story);
      if (!root) return;
      root.classList.remove('is-motion-paused');
      if (root.getAnimations) {
        root.getAnimations({ subtree: true }).forEach(function (animation) {
          if (animation.playState === 'paused') animation.play();
        });
      }
    }
    function pauseInPlace(fromUser, resync) {
      var story = autoplay.story;
      var player = playerFor(story);
      autoplay.playing = false;
      if (fromUser) autoplay.userPaused = true;
      autoplay.pauseScroll = window.scrollY;
      if (autoplay.holdTimer) {
        autoplay.holdLeft = Math.max(0, autoplay.holdLeft - (performance.now() - (autoplay.holdStarted || performance.now())));
      } else {
        autoplay.holdLeft = 0;
      }
      stopInPlace();
      pauseDwellMeter();
      if (player) {
        if (resync) {
          autoplay.holdLeft = 0;
          stopDwellMeter();
          player.release();
          resumeStoryMotion(story);
        } else if (player.freeze) {
          player.freeze();
          pauseStoryMotion(story);
          pinHoldClass(story, false);
        } else {
          player.hold();
        }
      }
      setPlayLabel();
      if (story && autoplay.ended) showEndOverlay(story);
      else hideOverlays();
    }
    function finishInPlace(story) {
      autoplay.playing = false;
      autoplay.ended = true;
      stopInPlace();
      stopDwellMeter();
      setPlayLabel();
      showEndOverlay(story);
    }
    function runStage(story, index) {
      var player = playerFor(story);
      if (!autoplay.playing || autoplay.story !== story || !player) return;
      var gen = autoplay.gen;
      var anim = reduced ? 0 : stageAnimMs(story.id, index);
      var settle = reduced ? 0 : stageSettleMs(story.id, index);
      var dwell = settle > 0 ? settle : stageHoldMs(story, index);
      var resumeSame = autoplay.dwellStory === story && autoplay.dwellIndex === index && autoplay.dwellElapsed > 0;
      autoplay.stageStarted = performance.now();
      if (storyKeyLanded.id !== story.id || storyKeyLanded.index !== index) storyKeyLanded = { id: '', index: -1, at: 0 };
      window.__nftiStoryKey = function (keyStory, keyIndex) {
        if (gen !== autoplay.gen || !autoplay.playing || keyStory !== story || keyIndex !== index || settle <= 0) return;
        if (autoplay.dwellStory === story && autoplay.dwellIndex === index) return;
        startDwellMeter(story, settle, index);
      };
      if (resumeSame) resumeDwellMeter(story);
      else if (settle <= 0) startDwellMeter(story, dwell, index);
      else setDwellProgress(story, 0);
      function afterStage() {
        if (gen !== autoplay.gen || !autoplay.playing) return;
        pinHoldClass(story, true);
        var wait;
        if (settle > 0) {
          if (!storyKeyLanded.at || storyKeyLanded.index !== index) {
            storyKeyLanded = { id: story.id, index: index, at: performance.now() };
            startDwellMeter(story, settle, index);
          }
          wait = Math.max(0, settle - (performance.now() - storyKeyLanded.at));
          wait = Math.max(wait, stageReadingMs(story, index) - (performance.now() - autoplay.stageStarted));
        } else {
          var elapsed = performance.now() - autoplay.dwellStarted;
          wait = Math.max(0, dwell - elapsed);
        }
        autoplay.holdIndex = index;
        autoplay.holdStory = story;
        autoplay.holdLeft = wait;
        autoplay.holdStarted = performance.now();
        autoplay.holdTimer = setTimeout(function () {
          if (gen !== autoplay.gen || !autoplay.playing) return;
          autoplay.holdTimer = 0;
          autoplay.holdLeft = 0;
          stopDwellMeter();
          if (index >= stageCount(story) - 1) finishInPlace(story);
          else runStage(story, index + 1);
        }, wait);
      }
      if (player.isFrozenMid && player.isFrozenMid() && player.thaw && player.thaw(afterStage)) return;
      if (story.id === 'las-story' && index === 0 && (!window.__nftiLasChoice || window.__nftiLasChoice.index < 0)) {
        player.hold();
        player.jumpTo(0.999);
        pinHoldClass(story, true);
        stopDwellMeter();
        setDwellProgress(story, 0);
        if (typeof window.__nftiLasArm === 'function') window.__nftiLasArm();
        autoplay.playing = false;
        setPlayLabel();
        window.__nftiLasContinue = function () {
          autoplay.story = story;
          autoplay.playing = true;
          autoplay.userPaused = false;
          setPlayLabel();
          runStage(story, 1);
        };
        return;
      }
      var needsIntro = index === 0 && !reduced && !resumeSame;
      if (needsIntro) {
        var introMs = autoplay.introLeft > 0 ? autoplay.introLeft : 1200;
        autoplay.introLeft = introMs;
        autoplay.introStarted = performance.now();
        player.jumpTo(0);
        pinHoldClass(story, true);
        autoplay.introTimer = setTimeout(function () {
          autoplay.introTimer = 0;
          autoplay.introLeft = 0;
          if (gen !== autoplay.gen || !autoplay.playing) return;
          player.playStage(index, anim, afterStage);
        }, introMs);
        return;
      }
      player.playStage(index, anim, afterStage);
    }
    function startInPlace(story, fromStart) {
      var player = playerFor(story);
      if (!story || !player) return;
      var pin = storyPin(story);
      if (!pin) return;
      if (!reduced && getComputedStyle(pin).position === 'static') return;
      stopInPlace();
      if (fromStart && story.id === 'las-story' && typeof window.__nftiLasReset === 'function') window.__nftiLasReset();
      autoplay.story = story;
      autoplay.playing = true;
      autoplay.userPaused = false;
      autoplay.ended = false;
      autoplay.started = true;
      autoplay.startScroll = window.scrollY;
      hideOverlays();
      setPlayLabel();
      resumeStoryMotion(story);
      player.hold();
      var index = 0;
      if (!fromStart) {
        if (autoplay.holdLeft > 0 && autoplay.holdStory === story) {
          var heldIndex = autoplay.holdIndex;
          var left = autoplay.holdLeft;
          var genHold = autoplay.gen;
          autoplay.holdLeft = 0;
          autoplay.holdStarted = performance.now();
          resumeDwellMeter(story);
          pinHoldClass(story, true);
          autoplay.holdTimer = setTimeout(function () {
            if (genHold !== autoplay.gen || !autoplay.playing) return;
            autoplay.holdTimer = 0;
            stopDwellMeter();
            if (heldIndex >= stageCount(story) - 1) finishInPlace(story);
            else runStage(story, heldIndex + 1);
          }, left);
          return;
        }
        var progress = player.progress();
        index = Math.max(0, Math.min(stageCount(story) - 1, Math.floor(progress)));
        if (player.isFrozenMid && player.isFrozenMid()) {
          runStage(story, index);
          return;
        }
        if (progress >= stageCount(story) - 0.02) {
          finishInPlace(story);
          return;
        }
      } else {
        autoplay.holdLeft = 0;
        player.jumpTo(0);
      }
      runStage(story, index);
    }
    var continueScroll = { active: false, raf: 0, story: null };
    function continueTarget(story) {
      var next = story.nextElementSibling;
      if (!next) return null;
      if (!next.id) next.id = story.id + '-after';
      next.style.scrollMarginTop = '4.6rem';
      return Math.max(0, next.getBoundingClientRect().top + window.scrollY - 56);
    }
    function releaseContinueStory(story) {
      var player = playerFor(story);
      if (player && player.isHeld() && player.settleFromScroll) player.settleFromScroll();
      else if (player && player.isHeld()) player.release();
    }
    function stopContinueScroll(release) {
      if (continueScroll.raf) cancelAnimationFrame(continueScroll.raf);
      continueScroll.raf = 0;
      var story = continueScroll.story;
      continueScroll.active = false;
      continueScroll.story = null;
      if (release && story) {
        autoplay.ended = false;
        releaseContinueStory(story);
      }
    }
    function jumpPastStory(story) {
      var top = continueTarget(story);
      if (top == null) return;
      var player = playerFor(story);
      if (player) player.hold();
      window.scrollTo(0, top);
      autoplay.ended = false;
      releaseContinueStory(story);
    }
    function scrollPastStory(story) {
      var top = continueTarget(story);
      if (top == null) return;
      var player = playerFor(story);
      if (player) player.hold();
      hideOverlays();
      if (reduced) {
        jumpPastStory(story);
        return;
      }
      stopContinueScroll(false);
      var from = window.scrollY;
      var dist = Math.abs(top - from);
      if (dist < 2) {
        jumpPastStory(story);
        return;
      }
      var duration = 1000 + 400 * Math.min(1, dist / 2800);
      var start = performance.now();
      continueScroll.active = true;
      continueScroll.story = story;
      function frame(now) {
        if (!continueScroll.active) return;
        var t = Math.min(1, (now - start) / duration);
        var eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        window.scrollTo(0, from + (top - from) * eased);
        if (t < 1) continueScroll.raf = requestAnimationFrame(frame);
        else {
          continueScroll.raf = 0;
          window.scrollTo(0, top);
          stopContinueScroll(true);
        }
      }
      continueScroll.raf = requestAnimationFrame(frame);
    }
    function updateStorySkip() {
      var previous = activeStory;
      activeStory = null;
      for (var i = 0; i < storySections.length; i++) {
        if (storyInView(storySections[i])) {
          activeStory = storySections[i];
          break;
        }
      }
      if (!activeStory && previous) {
        var prevRect = previous.getBoundingClientRect();
        var prevNext = previous.nextElementSibling;
        var prevNextTop = prevNext ? prevNext.getBoundingClientRect().top : prevRect.bottom;
        if (prevRect.bottom > 48 && prevNextTop > 96) activeStory = previous;
      }
      var open = menuIsOpen();
      if (storyControls) storyControls.hidden = !activeStory || open;
      else storySkip.hidden = !activeStory || open;
      if (storyPlay) storyPlay.hidden = !activeStory || open;
      paintVisibleRails();
      if (open && autoplay.playing) pauseInPlace(true, false);
      if (!activeStory) {
        if (autoplay.playing) pauseInPlace(false, true);
        autoplay.story = null;
        autoplay.userPaused = false;
        autoplay.ended = false;
        autoplay.started = false;
        hideOverlays();
        setPlayLabel();
        return;
      }
      if (previous !== activeStory) {
        if (autoplay.playing) pauseInPlace(false, true);
        autoplay.story = activeStory;
        autoplay.userPaused = false;
        autoplay.ended = false;
        autoplay.started = false;
        setPlayLabel();
      }
      var player = playerFor(activeStory);
      var stage = player ? player.scrollStage() : 0;
      if (autoplay.playing || continueScroll.active) {
        hideOverlays();
      } else if (autoplay.ended && autoplay.story === activeStory) {
        showEndOverlay(activeStory);
      } else if (!autoplay.started && stage < 1 && !open) {
        showPlayOverlay(activeStory);
      } else {
        hideOverlays();
      }
    }
    function userTakesControl(event) {
      if (event && event.target && event.target.closest && event.target.closest('#story-controls, #story-play-overlay, #story-end-overlay')) return;
      if (continueScroll.active) {
        stopContinueScroll(true);
        return;
      }
      if (!autoplay.playing) {
        if (autoplay.story && playerFor(autoplay.story) && playerFor(autoplay.story).isHeld()) {
          playerFor(autoplay.story).release();
        }
        return;
      }
      var moved = Math.abs(window.scrollY - autoplay.startScroll) > 6;
      pauseInPlace(true, moved);
    }
    storySkip.addEventListener('click', function (event) {
      if (!activeStory) return;
      pauseInPlace(true, false);
      var next = activeStory.nextElementSibling;
      if (!next) return;
      if (!next.id) next.id = activeStory.id + '-after';
      next.style.scrollMarginTop = '4.6rem';
      if (mobileStory) {
        storySkip.setAttribute('href', '#' + next.id);
        return;
      }
      event.preventDefault();
      var top = next.getBoundingClientRect().top + window.scrollY - 56;
      window.scrollTo({ top: Math.max(0, top), behavior: reduced ? 'auto' : 'smooth' });
    });
    if (storyPlay) {
      storyPlay.addEventListener('click', function (event) {
        event.preventDefault();
        event.stopPropagation();
        if (!activeStory) return;
        if (autoplay.playing) pauseInPlace(true, false);
        else startInPlace(activeStory, false);
      });
    }
    playOrb.addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
      if (!activeStory) return;
      startInPlace(activeStory, true);
    });
    continueBtn.addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
      if (!activeStory) return;
      scrollPastStory(activeStory);
    });
    replayBtn.addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
      if (!activeStory) return;
      startInPlace(activeStory, true);
    });
    updateStorySkip();
    rafScroll(updateStorySkip);
    window.addEventListener('resize', function () {
      if (ignoreToolbarResize()) return;
      unlockStoryScroll();
      updateStorySkip();
    });
    document.addEventListener('click', function () { setTimeout(updateStorySkip, 0); });
    window.addEventListener('wheel', userTakesControl, { passive: true });
    window.addEventListener('touchstart', userTakesControl, { passive: true });
    window.addEventListener('touchmove', userTakesControl, { passive: true });
    window.addEventListener('pointerdown', userTakesControl, { passive: true });
    window.addEventListener('scroll', function () {
      if (continueScroll.active) return;
      if (autoplay.playing) {
        if (Math.abs(window.scrollY - autoplay.startScroll) > 6) pauseInPlace(true, true);
        return;
      }
      if (autoplay.userPaused) {
        if (Math.abs(window.scrollY - autoplay.pauseScroll) <= 8) return;
        autoplay.userPaused = false;
        autoplay.holdLeft = 0;
      }
      var player = playerFor(autoplay.story || activeStory);
      if (player && player.isHeld()) {
        resumeStoryMotion(autoplay.story || activeStory);
        player.release();
      }
    }, { passive: true });
    window.addEventListener('keydown', function (event) {
      var keys = { ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, PageUp: 1, PageDown: 1, Home: 1, End: 1, ' ': 1, Spacebar: 1 };
      if (keys[event.key]) userTakesControl(event);
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && autoplay.playing) pauseInPlace(true, false);
    });
  }

  function wrapAcronyms(root) {
    if (!root) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (node) {
      if (!node.nodeValue || !/\b(LAS|LOS|UNA|UNO)\b/.test(node.nodeValue)) return;
      if (node.parentNode && node.parentNode.closest && node.parentNode.closest('.acronym-lockup, .added-kicker, script, style, textarea')) return;
      var frag = document.createDocumentFragment();
      var parts = node.nodeValue.split(/\b(LAS|LOS|UNA|UNO)\b/);
      parts.forEach(function (part) {
        if (/^(LAS|LOS|UNA|UNO)$/.test(part)) {
          var span = document.createElement('span');
          span.className = 'acronym-lockup';
          span.textContent = part;
          frag.appendChild(span);
        } else if (part) {
          frag.appendChild(document.createTextNode(part));
        }
      });
      node.parentNode.replaceChild(frag, node);
    });
  }
  (function startLendBoard() {
    var board = document.getElementById('lend-board');
    var lanes = document.getElementById('lend-lanes');
    if (!board || !lanes) return;
    var columns = ['Application', 'Processing', 'Underwriting', 'Closing'];
    var tasks = ['VOE verified', 'Flood cert ordered', 'Paystub checked', 'Title cleared'];
    var files = [
      { id: '1042', type: 'Purchase', col: 0, progress: 28 },
      { id: '1108', type: 'Refinance', col: 0, progress: 18 },
      { id: '1184', type: 'Cash-out', col: 1, progress: 46 },
      { id: '1210', type: 'Purchase', col: 1, progress: 52 },
      { id: '1266', type: 'Second lien', col: 2, progress: 71 },
      { id: '1302', type: 'Refinance', col: 2, progress: 64 },
      { id: '1338', type: 'Purchase', col: 3, progress: 92 },
      { id: '1391', type: 'Cash-out', col: 3, progress: 88 }
    ];
    lanes.innerHTML = columns.map(function (name, i) {
      return '<section class="lend-lane" data-col="' + i + '"><header><h3>' + name + '</h3><b>0</b></header><div class="lend-stack"></div></section>';
    }).join('');
    function paint() {
      columns.forEach(function (_, i) {
        var lane = lanes.querySelector('.lend-lane[data-col="' + i + '"]');
        var stack = lane.querySelector('.lend-stack');
        var cards = files.filter(function (file) { return file.col === i; });
        lane.querySelector('header b').textContent = String(cards.length);
        stack.innerHTML = cards.map(function (file) {
          return '<article class="lend-card" data-file="' + file.id + '" data-icon="folder" data-icon-size="26"><strong>File #' + file.id + '</strong><em>' + file.type + '</em><i><span style="width:' + file.progress + '%"></span></i><span class="lend-proof-chip">Proof filed · tamper-evident</span><span class="lend-rocky-pop"><img src="/assets/rocky-logo-white.png" alt="" width="22" height="22" /><span></span></span></article>';
        }).join('');
      });
      if (window.NFTiScene) window.NFTiScene.mount(lanes);
    }
    paint();
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var step = 0;
    var timer = 0;
    function tick() {
      var movable = files.filter(function (file) { return file.col < 3; });
      if (!movable.length) {
        files.forEach(function (file, i) { file.col = i % 4; file.progress = 20 + (i * 9) % 70; });
        paint();
      }
      movable = files.filter(function (file) { return file.col < 3; });
      var file = movable[step % movable.length];
      step += 1;
      var card = lanes.querySelector('.lend-card[data-file="' + file.id + '"]');
      if (card) {
        card.classList.add('is-working');
        var label = card.querySelector('.lend-rocky-pop span');
        if (label) label.textContent = tasks[step % tasks.length];
      }
      window.setTimeout(function () {
        file.col += 1;
        file.progress = Math.min(96, file.progress + 16);
        paint();
        var moved = lanes.querySelector('.lend-card[data-file="' + file.id + '"]');
        if (moved) moved.classList.add('is-proof');
      }, 900);
      timer = window.setTimeout(tick, 4200);
    }
    var io = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting && !timer) tick();
      if (!entries[0].isIntersecting && timer) { window.clearTimeout(timer); timer = 0; }
    }, { threshold: 0.25 });
    io.observe(board);
  })();
  wrapAcronyms(document.querySelector('.page-hero'));
  wrapAcronyms(document.querySelector('.page-body'));
  wrapAcronyms(document.querySelector('.founder-hero'));

  document.querySelectorAll('.lend-page .product-node, .about-page .product-node:not(.about-continuum)').forEach(function (card) {
    card.setAttribute('tabindex', '0');
    card.addEventListener('click', function () {
      var open = !card.classList.contains('is-open');
      document.querySelectorAll('.product-node.is-open').forEach(function (item) {
        if (item !== card) item.classList.remove('is-open');
      });
      card.classList.toggle('is-open', open);
    });
  });

  var routeBoard = document.getElementById('route-board');
  if (routeBoard) {
    var routeMap = {
      hash: 'public',
      loan: 'nfti',
      docs: 'corp',
      personal: 'wallet',
      all: 'warehouse'
    };
    var routePieceCopy = {
      hash: 'The hash moves to the public XRPL.',
      loan: 'The private record moves to the NFTi ledger.',
      docs: 'The institution record moves to the corporate ledger.',
      personal: 'Personal data moves to the borrower wallet.',
      all: 'The working record moves to the data warehouse.'
    };
    var routePieceOrder = ['hash', 'loan', 'docs', 'personal', 'all'];
    var routeStages = [
      'File enters',
      'Split',
      'Public XRPL hash',
      'Private NFTi ledger',
      'Corporate ledger',
      'Borrower wallet',
      'Data warehouse'
    ];
    var routeStageDest = ['', '', 'public', 'nfti', 'corp', 'wallet', 'warehouse'];
    var routePlay = { index: 0, playing: false, timer: 0, raf: 0, fill: 0 };
    var routeHost = routeBoard.parentNode;
    function routeDesktop() {
      return window.innerWidth >= 901;
    }
    function mountRouteRail() {
      if (!routeDesktop() || routeHost.querySelector('.story-rail')) return;
      var rail = document.createElement('nav');
      rail.className = 'story-rail';
      rail.setAttribute('aria-label', 'Routing stages');
      var line = document.createElement('i');
      line.className = 'story-rail-line';
      line.innerHTML = '<b></b>';
      var list = document.createElement('ol');
      routeStages.forEach(function (label, i) {
        var item = document.createElement('li');
        var button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('data-stage', String(i));
        button.innerHTML = '<span class="story-rail-num">' + (i + 1) + '/' + routeStages.length + '</span><span class="story-rail-name"></span><i class="story-rail-fill"><b></b></i>';
        button.querySelector('.story-rail-name').textContent = label;
        button.addEventListener('click', function (event) {
          event.preventDefault();
          jumpRouteStage(Number(this.getAttribute('data-stage')));
        });
        item.appendChild(button);
        list.appendChild(item);
      });
      rail.appendChild(line);
      rail.appendChild(list);
      routeHost.insertBefore(rail, routeBoard);
      var controls = document.createElement('div');
      controls.className = 'route-controls';
      controls.innerHTML = '<button type="button" data-route="play">Play</button><button type="button" data-route="replay">Replay</button>';
      routeBoard.parentNode.insertBefore(controls, routeBoard.nextSibling);
      controls.addEventListener('click', function (event) {
        var action = event.target && event.target.getAttribute('data-route');
        if (action === 'play') {
          if (routePlay.playing || routeLoop.holdingFinal) {
            routeLoop.userPaused = true;
            pauseRoute();
          } else startRoute(false);
        } else if (action === 'replay') {
          routeLoop.userPaused = false;
          startRoute(true);
        }
      });
    }
    function paintRouteRail() {
      mountRouteRail();
      var rail = routeHost.querySelector('.story-rail');
      if (!rail) return;
      rail.querySelectorAll('button').forEach(function (button, i) {
        button.classList.toggle('is-done', i < routePlay.index);
        button.classList.toggle('is-current', i === routePlay.index);
        button.classList.toggle('is-next', i > routePlay.index);
        var bar = button.querySelector('.story-rail-fill b');
        if (bar) bar.style.transform = 'scaleX(' + (i === routePlay.index ? routePlay.fill : (i < routePlay.index ? 1 : 0)) + ')';
      });
      var line = rail.querySelector('.story-rail-line b');
      var advanced = (routePlay.index + routePlay.fill) / Math.max(1, routeStages.length - 1);
      if (line) line.style.transform = 'scaleY(' + Math.max(0, Math.min(1, advanced)) + ')';
      var playBtn = routeHost.querySelector('[data-route="play"]');
      if (playBtn) playBtn.textContent = routePlay.playing ? 'Pause' : 'Play';
    }
    function routePoint(dest) {
      var board = routeBoard.getBoundingClientRect();
      var file = document.getElementById('route-file').getBoundingClientRect();
      var target = routeBoard.querySelector('.route-dest[data-dest="' + dest + '"]').getBoundingClientRect();
      var x0 = file.left - board.left + file.width / 2;
      var y0 = file.top - board.top + file.height / 2;
      var x1 = target.left - board.left + target.width / 2;
      var y1 = target.top - board.top + target.height / 2;
      var dx = x1 - x0;
      var dy = y1 - y0;
      var dist = Math.max(1, Math.hypot(dx, dy));
      return {
        x0: x0 + dx / dist * (file.width / 2 + 8),
        y0: y0 + dy / dist * (file.height / 2 + 8),
        x1: x1 - dx / dist * (target.width / 2 + 6),
        y1: y1 - dy / dist * (target.height / 2 + 6)
      };
    }
    var routeSplitDrawMs = 900;
    var routeSplitTravelMs = 1200;
    var routeSplitGapMs = 600;
    function routeSplitMs() {
      return routeSplitDrawMs + routePieceOrder.length * routeSplitTravelMs + (routePieceOrder.length - 1) * routeSplitGapMs;
    }
    function routeSplitHoldMs() {
      var text = 'The file splits. Personal data, documents, and the hash take separate paths.';
      var words = text.split(/\s+/).length;
      return Math.max(4000, 1500 + words * 200) + 2000;
    }
    function routeCurve(dest) {
      var p = routePoint(dest);
      return {
        p: p,
        cx: (p.x0 + p.x1) / 2,
        cy: Math.min(p.y0, p.y1) - 28,
        d: ''
      };
    }
    function routeCurvePath(dest) {
      var c = routeCurve(dest);
      c.d = 'M' + c.p.x0.toFixed(1) + ' ' + c.p.y0.toFixed(1) + ' Q' + c.cx.toFixed(1) + ' ' + c.cy.toFixed(1) + ' ' + c.p.x1.toFixed(1) + ' ' + c.p.y1.toFixed(1);
      return c;
    }
    function paintRoutePaths(draws) {
      var paths = document.getElementById('route-paths');
      if (!paths) return;
      paths.setAttribute('viewBox', '0 0 ' + routeBoard.clientWidth + ' ' + routeBoard.clientHeight);
      var html = '';
      routePieceOrder.forEach(function (key) {
        var dest = routeMap[key];
        var draw = draws && draws[dest] != null ? draws[dest] : 0;
        if (draw <= 0.01) return;
        var c = routeCurvePath(dest);
        var drawing = draw < 0.995;
        html += '<path data-dest="' + dest + '" pathLength="100" class="' + (drawing ? 'is-drawing' : '') + '" d="' + c.d + '" style="stroke-dashoffset:' + ((1 - draw) * 100).toFixed(1) + (drawing ? '' : ';stroke-dasharray:7 6') + '"></path>';
      });
      paths.innerHTML = html;
    }
    function placeRoutePiece(piece, dest, t) {
      var c = routeCurvePath(dest);
      var u = 1 - t;
      var x = u * u * c.p.x0 + 2 * u * t * c.cx + t * t * c.p.x1;
      var y = u * u * c.p.y0 + 2 * u * t * c.cy + t * t * c.p.y1;
      piece.style.width = '118px';
      piece.style.transform = 'translate(' + (x - 59).toFixed(1) + 'px,' + (y - 32).toFixed(1) + 'px)';
      piece.style.opacity = t <= 0 ? '0' : '1';
      piece.classList.toggle('is-active', t > 0.02 && t < 0.98);
    }
    function showRouteStage(index, local) {
      var file = document.getElementById('route-file');
      routeBoard.querySelectorAll('.route-dest').forEach(function (dest) { dest.classList.remove('is-on'); });
      routeBoard.querySelectorAll('.route-piece').forEach(function (piece) {
        piece.style.opacity = '0';
        piece.classList.remove('is-active');
      });
      var routePaths = document.getElementById('route-paths');
      if (routePaths) routePaths.innerHTML = '';
      if (window.NFTiScene) window.NFTiScene.mount(routeBoard);
      if (file) {
        file.style.opacity = index === 0 ? String(Math.max(0.15, local)) : '1';
        file.style.transform = window.innerWidth < 801
          ? 'translateY(' + (index === 0 ? ((1 - local) * 16).toFixed(1) : '0') + 'px)'
          : 'translate(-50%, -50%) translateY(' + (index === 0 ? ((1 - local) * 16).toFixed(1) : '0') + 'px)';
      }
      routeStages.forEach(function (_, stage) {
        if (stage < 2 || stage > index) return;
        var destName = routeStageDest[stage];
        var dest = routeBoard.querySelector('[data-dest="' + destName + '"]');
        var arrived = stage < index || (stage === index && local > 0.86);
        if (dest && arrived) dest.classList.add('is-on');
        if (stage === index && local < 1) {
          routeBoard.querySelectorAll('.route-piece').forEach(function (piece) {
            if (routeMap[piece.getAttribute('data-piece')] !== destName) return;
            placeRoutePiece(piece, destName, local);
          });
        }
      });
      var splitCaption = '';
      if (index === 1) {
        var elapsed = Math.max(0, Math.min(1, local)) * routeSplitMs();
        var draws = {};
        var drawT = paperEase(paperClamp(elapsed / routeSplitDrawMs));
        routePieceOrder.forEach(function (key) { draws[routeMap[key]] = drawT; });
        paintRoutePaths(draws);
        routePieceOrder.forEach(function (key, i) {
          var piece = routeBoard.querySelector('.route-piece[data-piece="' + key + '"]');
          if (!piece) return;
          var depart = routeSplitDrawMs + i * (routeSplitTravelMs + routeSplitGapMs);
          var raw = paperClamp((elapsed - depart) / routeSplitTravelMs);
          var t = paperEase(raw);
          if (raw <= 0) {
            piece.style.opacity = '0';
            return;
          }
          placeRoutePiece(piece, routeMap[key], t);
          if (raw < 1) splitCaption = routePieceCopy[key];
          var dest = routeBoard.querySelector('.route-dest[data-dest="' + routeMap[key] + '"]');
          if (dest && raw >= 1) dest.classList.add('is-on');
          if (raw >= 1) piece.style.opacity = '0';
        });
        if (!splitCaption && drawT < 1) splitCaption = 'Routes draw from the file to each destination.';
        if (!splitCaption && local >= 1) splitCaption = 'Each piece has landed where it belongs.';
      } else if (index >= 2) {
        var laterDraws = {};
        routePieceOrder.forEach(function (key, i) {
          if (i + 2 <= index) laterDraws[routeMap[key]] = 1;
        });
        paintRoutePaths(laterDraws);
      }
      routePlay.fill = local;
      var routeCopy = [
        'The loan file enters once. Each piece then goes where it belongs.',
        'The file splits. Personal data, documents, and the hash take separate paths.',
        'The public ledger receives a hash only.',
        'Loan data, documents, and MBS records stay on the private NFTi ledger.',
        'The institution keeps its own private record.',
        'The borrower keeps personal data and documents with the Web3 ID.',
        'The warehouse keeps the working record off-chain.'
      ];
      var routeHint = document.getElementById('route-board');
      anchorStoryCaption(routeBoard.closest('section') || routeBoard.parentNode, splitCaption || routeCopy[index] || routeStages[index], routeHint, 'route-' + index + '-' + (splitCaption || ''));
      paintRouteRail();
    }
    var routeLoop = { inView: false, holdingFinal: false, holdLeft: 8000, holdStarted: 0, resetting: false, userPaused: false, started: false };
    function routeCanRun() {
      return !reduced && routeLoop.inView && !document.hidden && !routeLoop.userPaused;
    }
    function pauseRoute() {
      routePlay.playing = false;
      if (routePlay.timer) clearTimeout(routePlay.timer);
      routePlay.timer = 0;
      if (routePlay.raf) cancelAnimationFrame(routePlay.raf);
      routePlay.raf = 0;
      if (routeLoop.holdingFinal && routeLoop.holdStarted) {
        routeLoop.holdLeft = Math.max(0, routeLoop.holdLeft - (performance.now() - routeLoop.holdStarted));
        routeLoop.holdStarted = 0;
      }
      paintRouteRail();
    }
    function scheduleRouteReplay() {
      routeLoop.holdingFinal = true;
      routePlay.playing = false;
      routeBoard.classList.add('is-routed');
      routeBoard.querySelectorAll('.route-dest').forEach(function (dest) { dest.classList.add('is-on'); });
      paintRouteRail();
      if (!routeCanRun()) return;
      routeLoop.holdStarted = performance.now();
      routePlay.timer = setTimeout(replayRoute, routeLoop.holdLeft);
    }
    function resetRouteSmooth(done) {
      routeLoop.resetting = true;
      routeLoop.holdingFinal = false;
      if (window.NFTiDigitize) window.NFTiDigitize.burst(routeBoard, 'out');
      routeBoard.style.transition = 'opacity .5s ease';
      routeBoard.style.opacity = '0.15';
      window.setTimeout(function () {
        routePlay.index = 0;
        routePlay.fill = 0;
        routeBoard.classList.remove('is-routed');
        showRouteStage(0, 0);
        if (window.NFTiDigitize) window.NFTiDigitize.burst(routeBoard, 'in');
        routeBoard.style.opacity = '1';
        window.setTimeout(function () {
          routeLoop.resetting = false;
          routeLoop.holdLeft = 8000;
          if (done) done();
        }, 500);
      }, 500);
    }
    function replayRoute() {
      routePlay.timer = 0;
      if (!routeCanRun() || routeLoop.resetting) return;
      resetRouteSmooth(function () {
        if (routeCanRun()) startRoute(true);
      });
    }
    function runRouteStage(index) {
      routeLoop.holdingFinal = false;
      routePlay.index = index;
      routePlay.playing = true;
      var start = performance.now();
      var duration = reduced ? 0 : (index === 1 ? routeSplitMs() : 1400);
      function frame(now) {
        if (!routePlay.playing) return;
        var local = duration <= 0 ? 1 : Math.min(1, (now - start) / duration);
        showRouteStage(index, local);
        if (local < 1) routePlay.raf = requestAnimationFrame(frame);
        else {
          routePlay.raf = 0;
          routePlay.timer = setTimeout(function () {
            routePlay.timer = 0;
            if (!routePlay.playing) return;
            if (index >= routeStages.length - 1) scheduleRouteReplay();
            else runRouteStage(index + 1);
          }, index >= routeStages.length - 1 ? 0 : (index === 1 ? routeSplitHoldMs() : 2200));
        }
      }
      routePlay.raf = requestAnimationFrame(frame);
    }
    function startRoute(fromStart) {
      pauseRoute();
      routeLoop.userPaused = false;
      routeBoard.classList.remove('is-routed');
      routeBoard.style.opacity = '1';
      if (fromStart) {
        routePlay.index = 0;
        routeLoop.holdLeft = 8000;
      }
      runRouteStage(routePlay.index);
    }
    function jumpRouteStage(index) {
      routeLoop.userPaused = true;
      pauseRoute();
      routeLoop.holdingFinal = false;
      routePlay.index = Math.max(0, Math.min(routeStages.length - 1, index));
      showRouteStage(routePlay.index, 1);
    }
    function syncRouteVisibility() {
      if (reduced) return;
      if (!routeLoop.inView || document.hidden) {
        if (routePlay.playing || routeLoop.holdingFinal || routeLoop.resetting) pauseRoute();
        return;
      }
      if (routeLoop.userPaused || routeLoop.resetting) return;
      if (routeLoop.holdingFinal) {
        if (!routePlay.timer) {
          routeLoop.holdStarted = performance.now();
          routePlay.timer = setTimeout(replayRoute, routeLoop.holdLeft);
        }
        return;
      }
      if (!routePlay.playing) startRoute(!routeLoop.started);
      routeLoop.started = true;
    }
    mountRouteRail();
    paintRouteRail();
    if (reduced) {
      jumpRouteStage(routeStages.length - 1);
      routeBoard.querySelectorAll('.route-dest').forEach(function (dest) { dest.classList.add('is-on'); });
    } else if ('IntersectionObserver' in window) {
      var routeIo = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          var first = entry.isIntersecting && !routeLoop.started;
          routeLoop.inView = entry.isIntersecting;
          if (first) {
            routeLoop.started = true;
            startRoute(true);
          } else syncRouteVisibility();
        });
      }, { threshold: 0.28 });
      routeIo.observe(routeBoard);
      document.addEventListener('visibilitychange', syncRouteVisibility);
    } else {
      routeLoop.inView = true;
      startRoute(true);
    }
    window.addEventListener('resize', function () { mountRouteRail(); paintRouteRail(); });
  }
  (function startTokHeroWave() {
    var field = document.getElementById('tok-hero-field');
    var hero = document.querySelector('.hero-tok');
    if (!field || !hero) return;
    var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function build() {
      var width = hero.clientWidth || window.innerWidth;
      var count = Math.max(8, Math.floor(width / 46));
      if (field.childElementCount === count) return;
      field.innerHTML = '';
      for (var i = 0; i < count; i++) {
        var bar = document.createElement('i');
        bar.className = 'tok-hero-bar';
        bar.classList.remove('is-lift');
        field.appendChild(bar);
      }
    }
    build();
    if (reducedMotion) return;
    var bars = [];
    var index = 0;
    var timer = 0;
    var waitTimer = 0;
    var running = false;
    var visible = true;
    function clearLift() {
      field.querySelectorAll('.tok-hero-bar').forEach(function (bar) {
        bar.classList.remove('is-lift');
        bar.style.boxShadow = 'none';
      });
    }
    function step() {
      if (!running || !visible || document.hidden) return;
      bars = Array.prototype.slice.call(field.querySelectorAll('.tok-hero-bar'));
      if (index >= bars.length) {
        running = false;
        waitTimer = window.setTimeout(function () {
          clearLift();
          startPass();
        }, 10000);
        return;
      }
      (function (bar) {
        bar.classList.add('is-lift');
        window.setTimeout(function () {
          bar.classList.remove('is-lift');
          bar.style.boxShadow = '';
        }, 1400);
      })(bars[index]);
      index += 1;
      timer = window.setTimeout(step, 560);
    }
    function startPass() {
      if (!visible || document.hidden || reducedMotion) return;
      build();
      bars = Array.prototype.slice.call(field.querySelectorAll('.tok-hero-bar'));
      index = 0;
      running = true;
      step();
    }
    function pause() {
      running = false;
      if (timer) window.clearTimeout(timer);
      if (waitTimer) window.clearTimeout(waitTimer);
      timer = 0;
      waitTimer = 0;
      clearLift();
    }
    var io = new IntersectionObserver(function (entries) {
      visible = entries[0] && entries[0].isIntersecting;
      if (!visible || document.hidden) pause();
      else if (!running && !waitTimer) startPass();
    }, { threshold: 0.2 });
    io.observe(hero);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) pause();
      else if (visible) startPass();
    });
    window.addEventListener('resize', function () { build(); });
  })();
})();
