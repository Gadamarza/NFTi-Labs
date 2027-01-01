(function () {
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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

  function paintNarration(nowId, nextId, countId, steps, index, local) {
    var now = document.getElementById(nowId);
    var upcoming = document.getElementById(nextId);
    var count = document.getElementById(countId);
    if (!now || !count) return;
    var blend = 0;
    if (!reduced && index < steps.length - 1 && local > 0.68) {
      blend = Math.max(0, Math.min(1, (local - 0.68) / 0.32));
    }
    var fadeOut = blend < 0.5 ? blend * 2 : 1;
    var fadeIn = blend < 0.5 ? 0 : (blend - 0.5) * 2;
    var shown = blend > 0.5 ? Math.min(steps.length - 1, index + 1) : index;
    count.textContent = (shown + 1) + '/' + steps.length;
    now.querySelector('h2').textContent = steps[index][0];
    now.querySelector('p').textContent = steps[index][1];
    now.style.opacity = String(1 - fadeOut);
    now.style.transform = 'translateY(' + (-10 * fadeOut) + 'px)';
    if (upcoming) {
      var nextStep = steps[Math.min(steps.length - 1, index + 1)];
      upcoming.querySelector('h2').textContent = nextStep[0];
      upcoming.querySelector('p').textContent = nextStep[1];
      upcoming.style.opacity = String(fadeIn);
      upcoming.style.transform = 'translateY(' + (10 * (1 - fadeIn)) + 'px)';
    }
  }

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
      px = prev.x + (dest.x - prev.x) * u;
      py = prev.y + (dest.y - prev.y) * u;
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
    el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + scale.toFixed(3) + ')';
  }
  function paperSpan(p, a, b) { return paperEase(paperClamp((p - a) / Math.max(0.001, b - a))); }

  var lasStory = document.getElementById('las-story');
  if (lasStory) {
    var lasPin = document.getElementById('las-pin');
    var lasBoard = document.getElementById('las-board');
    var lasBadge = document.getElementById('las-badge');
    var lasSteps = [
      ['intake', 'Intake document', 'The loan file starts as one intake document.'],
      ['scan', 'Scanning documents', 'OCR reads the intake document.'],
      ['extract', 'Extracting OCR fields', 'Masked fields lift off the document.'],
      ['structure', 'Building the record', 'Extracted fields move onto the checklist and tick off what they fulfill.'],
      ['checks', 'Third-party checks', 'Credit, employment, and asset checks confirm the fields.'],
      ['web3', 'Web3 ID', 'The Web3 ID binds to the file and ties back to the borrower DID.'],
      ['verified', 'Verified', 'The checks are complete. The record is verified.'],
      ['seal', 'Sealed and anchored', 'The sealed record stays private. The public chain receives a hash only.'],
      ['handoff', 'Handed to underwriting', 'The sealed record moves to underwriting in the LOS.']
    ];
    var lasNarration = lasSteps.map(function (step) { return [step[1], step[2]]; });
    var lasLayout = null;
    function measureLas() {
      var w = lasBoard.clientWidth;
      var h = lasBoard.clientHeight;
      var cardW = Math.min((w - 18) / 2, 168);
      if (w > 800) cardW = Math.min(210, (w - 48) / 2);
      var cardH = cardW / 0.77;
      if (cardH > h * 0.78) {
        cardH = h * 0.78;
        cardW = cardH * 0.77;
      }
      var idW = Math.min(w - 8, w > 800 ? 372 : 348);
      var idH = idW / 1.586;
      if (idH > h * 0.46) {
        idH = h * 0.46;
        idW = idH * 1.586;
      }
      lasLayout = { w: w, h: h, cardW: cardW, cardH: cardH, idW: idW, idH: idH };
      lasBoard.querySelectorAll('.paper-card').forEach(function (card) {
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

      var split = paperSpan(p, 3.0, 3.45);
      var intakeX = paperLerp(centerX, leftX, split);
      var intakeY = centerY;
      var intakeOpacity = 1;
      if (p > 2.15) intakeOpacity = paperLerp(1, 0.42, paperSpan(p, 2.15, 2.8));
      if (p > 4.2) intakeOpacity = paperLerp(0.42, 0, paperSpan(p, 4.2, 4.7));
      paperPlace(doc, intakeX, intakeY, 1, intakeOpacity);
      if (scan) {
        scan.style.opacity = p > 1 && p < 2 ? '1' : '0';
        scan.style.transform = 'translateY(' + (paperSpan(p, 1, 2) * (L.cardH - 16)).toFixed(1) + 'px)';
      }
      ['borrower', 'income', 'property', 'employer'].forEach(function (name) {
        var line = doc.querySelector('[data-line="' + name + '"]');
        if (line) line.style.opacity = p > 2.2 ? '0.45' : '1';
      });

      var recordIn = paperSpan(p, 3.0, 3.5);
      var recordX = paperLerp(L.w + 8, rightX, recordIn);
      var recordOpacity = p < 3 ? 0 : recordIn;
      var stackScale = 1;
      var stackX = rightX;
      var stackY = centerY;
      if (p > 7.2) {
        var sealMove = paperSpan(p, 7.2, 7.8);
        stackX = paperLerp(rightX, centerX, sealMove);
      }
      if (p > 8.15) {
        var hand = paperSpan(p, 8.15, 8.85);
        stackX = paperLerp(centerX, leftX, hand);
      }
      paperPlace(record, stackX, stackY, stackScale, recordOpacity);
      record.style.zIndex = '4';

      var chipNames = ['borrower', 'income', 'property', 'employer'];
      chipNames.forEach(function (name, i) {
        var chip = lasBoard.querySelector('[data-chip="' + name + '"]');
        var line = doc.querySelector('[data-line="' + name + '"]');
        var field = record.querySelector('[data-field="' + name + '"]');
        var lift = paperSpan(p, 2.05 + i * 0.16, 2.28 + i * 0.16);
        var fly = paperSpan(p, 3.15 + i * 0.12, 3.45 + i * 0.12);
        var startX = intakeX + (line ? line.offsetLeft : 12);
        var startY = intakeY + (line ? line.offsetTop : 28 + i * 16);
        var holdX = intakeX + 8;
        var holdY = intakeY + L.cardH + 10 + i * 22;
        if (holdY + 16 > L.h) holdY = intakeY + 36 + i * 18;
        var endX = stackX + (field ? field.offsetLeft : 12);
        var endY = stackY + (field ? field.offsetTop : 28 + i * 16);
        var x = paperLerp(startX, holdX, lift);
        var y = paperLerp(startY, holdY, lift);
        if (fly > 0) {
          x = paperLerp(holdX, endX, fly);
          y = paperLerp(holdY, endY, fly);
        }
        var opacity = lift > 0.05 && fly < 0.92 ? 1 : 0;
        if (p < 2.05) opacity = 0;
        paperPlace(chip, x, y, 1, opacity);
        if (field) field.classList.toggle('is-on', fly > 0.85 || p > 4);
      });

      ['credit', 'employment', 'asset'].forEach(function (name, i) {
        var card = lasBoard.querySelector('[data-paper="' + name + '"]');
        var chip = lasBoard.querySelector('[data-chip="' + name + '"]');
        var field = record.querySelector('[data-field="' + name + '"]');
        var enter = paperSpan(p, 4.05 + i * 0.28, 4.28 + i * 0.28);
        var stack = paperSpan(p, 4.22 + i * 0.28, 4.48 + i * 0.28);
        var fromX = L.w + 12;
        var fromY = centerY;
        var showX = paperLerp(leftX, rightX, 0);
        var midX = leftX;
        var x = paperLerp(fromX, midX, enter);
        var y = fromY;
        if (stack > 0) {
          x = paperLerp(midX, stackX + 8 + i * 5, stack);
          y = paperLerp(fromY, stackY + 8 + i * 5, stack);
        }
        var opacity = p < 4.05 + i * 0.28 ? 0 : enter;
        if (stack > 0.85) opacity = 1;
        if (stack > 0.96 || p > 4.62) opacity = 0;
        paperPlace(card, x, y, 1, opacity);
        card.querySelectorAll('span, em, i').forEach(function (bit) { bit.style.opacity = stack > 0.7 ? '0' : '1'; });
        card.style.zIndex = String(3 - i);
        var fly = paperSpan(p, 4.18 + i * 0.28, 4.4 + i * 0.28);
        var chipOpacity = fly > 0.04 && fly < 0.9 ? 1 : 0;
        paperPlace(chip, paperLerp(midX + 16, stackX + 14, fly), paperLerp(centerY + 48, stackY + 70, fly), 1, chipOpacity);
        if (field) field.classList.toggle('is-on', fly > 0.82 || p > 5);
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
      if (settle > 0 && p < 7.05) stackX = centerX;
      var idScale = 1;
      var idX = paperLerp(L.w + 12, detailX, idEnter);
      var idY = detailY;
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
        var recordBack = p < 5.04 ? 1 - paperSpan(p, 4.92, 5.04) : 0;
        if (dock > 0.82) recordBack = paperLerp(0, 1, (dock - 0.82) / 0.18);
        paperPlace(record, p < 5.04 ? rightX : stackX, stackY, 1, recordBack);
        paperPlace(doc, intakeX, intakeY, 1, 0);
      } else if (settle > 0 && p < 7.05) {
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
      document.getElementById('las-title').textContent = p > 7.15 ? 'SEALED' : 'RECORD';

      var end = paperSpan(p, 7.05, 7.4);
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
      var ledgerIn = paperSpan(p, 7.28, 7.58);
      var ledgerW = ledger.offsetWidth || Math.min(L.w - 12, 420);
      var ledgerX = (L.w - ledgerW) / 2;
      var shownRecordH = L.cardH * shownScale;
      var ledgerY = recordEndY + shownRecordH + gap;
      var ledgerOpacity = p < 7.28 ? 0 : ledgerIn;
      paperPlace(ledger, ledgerX, ledgerY, 1, ledgerOpacity);
      ledger.style.zIndex = '6';
      var hash = document.getElementById('las-hash');
      var hashT = paperSpan(p, 7.48, 7.92);
      paperPlace(hash, paperLerp(stackX + 16, ledgerX + ledgerW - 78, hashT), paperLerp(stackY + shownRecordH - 26, ledgerY + 8, hashT), 1, hashT > 0.02 && hashT < 0.92 ? 1 : 0);
      hash.style.zIndex = '9';
      var tick = document.getElementById('las-ledger-tick');
      if (tick) tick.style.opacity = String(paperSpan(p, 7.9, 8.08));

      var under = document.getElementById('las-underwrite');
      var underIn = paperSpan(p, 8.12, 8.42);
      var underScale = recordScale;
      var underX = (L.w - L.cardW * underScale) / 2;
      var underY = ledgerY + ledgerH + gap;
      if (underY + L.cardH * underScale > L.h - 2) underY = Math.max(ledgerY + ledgerH + 6, L.h - L.cardH * underScale - 2);
      paperPlace(under, underX, underY, underScale, underIn);
      under.style.zIndex = '7';
      if (p > 8.42) {
        var land = paperSpan(p, 8.42, 8.9);
        var landY = paperLerp(recordEndY, Math.max(recordEndY, ledgerY - L.cardH * recordScale - 8), land);
        paperPlace(record, recordEndX, landY, recordScale, 1);
        record.style.zIndex = '5';
        var landed = slotFor(recordScale, recordEndX, landY);
        paperPlace(id, landed.x, landed.y, landed.scale, 1);
        id.style.zIndex = '8';
        id.style.setProperty('--id-scale', String(Math.max(0.12, landed.scale)));
      }

      paintNarration('las-slide-now', 'las-slide-next', 'las-count', lasNarration, index, local);
    }
    function updateLas() {
      if (reduced) {
        measureLas();
        renderLas(lasSteps.length - 1, 1);
        var list = document.getElementById('las-static-steps');
        if (list) list.hidden = false;
        return;
      }
      var rect = lasStory.getBoundingClientRect();
      var scrollable = Math.max(1, lasStory.offsetHeight - lasPin.offsetHeight);
      var progress = Math.max(0, Math.min(1, -rect.top / scrollable));
      var scaled = progress * lasSteps.length;
      var index = Math.min(lasSteps.length - 1, Math.floor(scaled));
      var local = scaled - index;
      if (progress >= 1) {
        index = lasSteps.length - 1;
        local = 1;
      }
      renderLas(index, local);
    }
    measureLas();
    updateLas();
    window.addEventListener('scroll', updateLas, { passive: true });
    window.addEventListener('resize', function () { measureLas(); updateLas(); });
    window.addEventListener('orientationchange', function () { measureLas(); updateLas(); });
  }

  var losStory = document.getElementById('los-story');
  if (losStory) {
    var losPin = document.getElementById('los-pin');
    var losBoard = document.getElementById('los-board');
    var losBadge = document.getElementById('los-badge');
    var losSteps = [
      ['pending', 'File pending', 'A lender-ready application arrives from LAS after the borrower DID grant.'],
      ['origination', 'Origination', 'The lender-ready application is in the LOS.'],
      ['processing', 'Processing', 'OCR, form fields, and third-party checks stay on the same loan file.'],
      ['underwriting', 'Underwriting', 'Credit, AUS, and the decision stay on the same loan record.'],
      ['conditions', 'Conditions', 'Underwriting conditions clear on the same loan record.'],
      ['approval', 'Approval', 'The file becomes a traceable, lender-approved asset.'],
      ['roles', 'Role views', 'Borrower, lender, and processor see the same file.'],
      ['closing', 'Closing and funding', 'e-sign / RON, document control, and disbursement stay on the same record.'],
      ['anchored', 'Sealed and anchored', 'The audit record is updated. The public chain receives a hash only.'],
      ['funded', 'Funded', 'Disbursement is posted on the same record. The file is complete.'],
      ['carry', 'Carry forward', 'The borrower DID carries the file to a refinance or the next lender.']
    ];
    var losNarration = losSteps.map(function (step) { return [step[1], step[2]]; });
    var losLayout = null;
    function measureLos() {
      var w = losBoard.clientWidth;
      var h = losBoard.clientHeight;
      var cardW = Math.min((w - 18) / 2, 168);
      if (w > 800) cardW = Math.min(210, (w - 48) / 2);
      var cardH = cardW / 0.77;
      if (cardH > h * 0.72) {
        cardH = h * 0.72;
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
      var nextCard = document.getElementById('los-next');
      if (nextCard) {
        nextCard.style.width = idW + 'px';
        nextCard.style.height = idH + 'px';
      }
      var strip = document.getElementById('los-ledger');
      if (strip) strip.style.width = Math.min(w - 12, w > 800 ? 420 : w - 12) + 'px';
    }
    function losCard(name) {
      return losBoard.querySelector('[data-paper="' + name + '"]');
    }
    function renderLos(index, local) {
      if (!losLayout || losLayout.w !== losBoard.clientWidth || losLayout.h !== losBoard.clientHeight) measureLos();
      var p = index + local;
      var L = losLayout;
      var gap = 10;
      var centerX = (L.w - L.cardW) / 2;
      var centerY = Math.max(8, (L.h - L.cardH) / 2);
      var leftX = Math.max(4, (L.w - L.cardW * 2 - gap) / 2);
      var rightX = leftX + L.cardW + gap;
      losBoard.setAttribute('data-step', losSteps[index][0]);
      var arrive = document.getElementById('los-arrive');
      var file = document.getElementById('los-file');
      var arriveIn = p < 1 ? 1 : 1 - paperSpan(p, 1.0, 1.35);
      var arriveY = paperLerp(-L.cardH - 8, centerY, paperSpan(p, 0, 0.45));
      if (p >= 1) arriveY = centerY;
      paperPlace(arrive, p >= 10 ? leftX : centerX, p >= 10 ? centerY : arriveY, 1, p >= 10 ? 1 - paperSpan(p, 10.05, 10.4) : arriveIn);
      var fileIn = paperSpan(p, 1.0, 1.4);
      var fileX = paperLerp(L.w + 8, rightX, fileIn);
      var fileOpacity = p < 1 ? 0 : (p > 10 ? 1 - paperSpan(p, 10, 10.3) : fileIn);
      paperPlace(file, fileX, centerY, 1, fileOpacity);
      file.style.zIndex = '4';

      var stageAt = { origination: 1, processing: 2, underwriting: 3, conditions: 4, approval: 5, closing: 7 };
      Object.keys(stageAt).forEach(function (name) {
        var card = losCard(name);
        var at = stageAt[name];
        var enter = paperSpan(p, at + 0.02, at + 0.32);
        var stack = paperSpan(p, at + 0.28, at + 0.55);
        var x = paperLerp(-L.cardW - 8, leftX, enter);
        var y = centerY;
        var opacity = p < at ? 0 : enter;
        if (p > at + 1 && name !== 'conditions') opacity = paperLerp(opacity, 0, paperSpan(p, at + 1, at + 1.25));
        if (name === 'conditions' && p > 5) opacity = paperLerp(1, 0, paperSpan(p, 5, 5.3));
        if (p > 9.2) opacity = 0;
        paperPlace(card, x, y, 1, opacity);
      });
      ['income', 'asset', 'title'].forEach(function (name, i) {
        var card = losCard('conditions');
        if (card) card.classList.toggle('is-clear-' + name, p > 4.25 + i * 0.2);
      });
      var fieldAt = { application: 1.4, processing: 2.4, underwriting: 3.4, approval: 5.4, closing: 7.35, funding: 7.7 };
      Object.keys(fieldAt).forEach(function (name) {
        var field = file.querySelector('[data-field="' + name + '"]');
        if (field) field.classList.toggle('is-on', p > fieldAt[name]);
      });

      ['borrower', 'lender', 'processor'].forEach(function (name, i) {
        var card = losCard(name);
        var enter = paperSpan(p, 6.05 + i * 0.18, 6.28 + i * 0.18);
        var x = paperLerp(L.w + 8, leftX, enter);
        var y = Math.min(L.h - L.cardH - 2, 8 + i * 16);
        var opacity = p < 6.05 + i * 0.18 ? 0 : enter;
        if (p > 7) opacity = paperLerp(opacity, 0, paperSpan(p, 7, 7.3));
        paperPlace(card, x, y, 1, Math.min(opacity, 1));
      });

      var audit = document.getElementById('los-audit');
      var auditIn = paperSpan(p, 8.02, 8.35);
      paperPlace(audit, leftX, centerY, 1, p < 8 ? 0 : (p > 10 ? 0 : auditIn));
      [['arrive', 8.15], ['decision', 8.3], ['close', 8.45], ['hash', 8.7]].forEach(function (pair) {
        var row = audit.querySelector('[data-log="' + pair[0] + '"]');
        if (row) row.classList.toggle('is-on', p > pair[1]);
      });
      var ledger = document.getElementById('los-ledger');
      var ledgerIn = paperSpan(p, 8.45, 8.8);
      var ledgerW = ledger.offsetWidth || Math.min(L.w - 12, 420);
      var ledgerX = (L.w - ledgerW) / 2;
      var ledgerY = Math.min(L.h - 40, centerY + L.cardH + 10);
      paperPlace(ledger, ledgerX, ledgerY, 1, p < 8.45 ? 0 : (p > 10 ? 0 : ledgerIn));
      var hash = document.getElementById('los-hash');
      var hashT = paperSpan(p, 8.55, 8.95);
      paperPlace(hash, paperLerp(leftX + 16, ledgerX + 18, hashT), paperLerp(centerY + L.cardH - 30, ledgerY + 8, hashT), 1, hashT > 0.05 && hashT < 0.95 ? 1 : 0);
      var losTick = document.getElementById('los-ledger-tick');
      if (losTick) losTick.style.opacity = String(p > 8.95 && p < 10 ? 1 : 0);

      var funded = p > 9.2;
      losBadge.textContent = funded ? 'FUNDED' : (p > 1 ? 'IN PROGRESS' : 'PENDING');
      losBadge.classList.toggle('is-verified', funded);
      document.getElementById('los-title').textContent = funded ? 'FUNDED FILE' : 'LOAN FILE';
      if (p > 9 && p < 10) paperPlace(file, rightX, centerY, 1, 1);

      var next = document.getElementById('los-next');
      var nextIn = paperSpan(p, 10.05, 10.45);
      paperPlace(next, (L.w - L.idW) / 2, Math.max(6, (L.h - L.idH) / 2), 1, p < 10 ? 0 : nextIn);
      next.style.zIndex = '6';
      var note = document.getElementById('los-arrive-note');
      if (note) note.textContent = p >= 10 ? 'Carried by the borrower DID' : 'Arrives from LAS';

      var support = losSteps[index][2];
      if (index === 7) support = local > 0.55 ? 'Funding posts disbursement on the same record.' : 'Closing uses e-sign / RON and document control.';
      else if (index === 8) support = p > 8.7 ? 'A hash is anchored to the public ledger. The public chain receives a hash only. PII stays off the chain.' : 'Intake, the decision, and the close are recorded on the audit record.';
      losNarration[index] = [losSteps[index][1], support];
      paintNarration('los-slide-now', 'los-slide-next', 'los-count', losNarration, index, local);
    }
    function updateLos() {
      if (reduced) {
        measureLos();
        renderLos(losSteps.length - 1, 1);
        var list = document.getElementById('los-static-steps');
        if (list) list.hidden = false;
        return;
      }
      var rect = losStory.getBoundingClientRect();
      var scrollable = Math.max(1, losStory.offsetHeight - losPin.offsetHeight);
      var progress = Math.max(0, Math.min(1, -rect.top / scrollable));
      var scaled = progress * losSteps.length;
      var index = Math.min(losSteps.length - 1, Math.floor(scaled));
      var local = scaled - index;
      if (progress >= 1) {
        index = losSteps.length - 1;
        local = 1;
      }
      renderLos(index, local);
    }
    measureLos();
    updateLos();
    window.addEventListener('scroll', updateLos, { passive: true });
    window.addEventListener('resize', function () { measureLos(); updateLos(); });
    window.addEventListener('orientationchange', function () { measureLos(); updateLos(); });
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
    var prev = cam.style.transform;
    cam.style.transform = 'none';
    var frameRect = frame.getBoundingClientRect();
    var camRect = cam.getBoundingClientRect();
    var svgRect = svg.getBoundingClientRect();
    cam.style.transform = prev || 'translate(0px, 0px) scale(1)';
    orbitGeom = {
      frameW: frameRect.width,
      frameH: frameRect.height,
      camW: camRect.width,
      camH: camRect.height,
      svgW: svgRect.width,
      svgH: svgRect.height,
      svgLeft: svgRect.left - camRect.left,
      svgTop: svgRect.top - camRect.top
    };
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
    if (!orbitGeom) measureOrbit();
    if (reduced || zoom <= 0.001 || !orbitGeom) {
      cam.style.transform = 'translate(0px, 0px) scale(1)';
      cam.style.opacity = '1';
      return;
    }
    var focus = zoneFocus(index);
    var g = orbitGeom;
    var px = g.svgLeft + (focus.x / 520) * g.svgW;
    var py = g.svgTop + (focus.y / 452) * g.svgH;
    var scale = 1 + (window.innerWidth < 800 ? 0.42 : 0.55) * zoom;
    var targetX = g.camW / 2;
    var targetY = g.camH / 2;
    if (clearSlot && slot) {
      slot.style.transform = 'translate(-50%, calc(-50% + ' + (zoom * 54).toFixed(1) + 'px))';
      var slotRect = slot.getBoundingClientRect();
      var camRect = cam.getBoundingClientRect();
      targetY = Math.max(36, slotRect.top - camRect.top - 36);
    } else if (slot) {
      slot.style.transform = 'translate(-50%, -50%)';
    }
    var tx = (targetX - px) * scale * zoom;
    var ty = (targetY - py) * scale * zoom;
    cam.style.transform = 'translate(' + tx.toFixed(1) + 'px, ' + ty.toFixed(1) + 'px) scale(' + scale.toFixed(3) + ')';
    if (clearSlot) {
      slotHitsLabels.index = index;
      var guard = 0;
      var lift = 0;
      var maxLift = Math.min(72, g.frameH * 0.12);
      while (guard < 8 && slotHitsLabels() && lift < maxLift) {
        lift += 12;
        cam.style.transform = 'translate(' + tx.toFixed(1) + 'px, ' + (ty - lift).toFixed(1) + 'px) scale(' + scale.toFixed(3) + ')';
        guard += 1;
      }
    }
  }

  function paintScene(index, sceneT, zoom) {
    var scenes = document.querySelectorAll('.orbit-scene');
    scenes.forEach(function (scene) {
      var mine = Number(scene.getAttribute('data-scene')) === index;
      var shown = mine ? sceneT : 0;
      scene.style.opacity = String(shown > 0.92 ? 1 : shown);
      scene.style.transform = scene.classList.contains('id-scene')
        ? 'translateY(calc(-50% + ' + ((1 - shown) * 12).toFixed(1) + 'px))'
        : 'translateY(' + ((1 - shown) * 12).toFixed(1) + 'px)';
      scene.style.pointerEvents = shown > 0.6 ? 'auto' : 'none';
      if (!mine) return;
      scene.querySelectorAll('[data-beat]').forEach(function (el) {
        var beat = Number(el.getAttribute('data-beat'));
        var t = paperClamp((sceneT - (beat - 1) * 0.18) / 0.22);
        el.style.opacity = String(t);
        el.style.transform = 'translateY(' + ((1 - t) * 8).toFixed(1) + 'px)';
        if (el.classList.contains('pov-stroke')) el.style.setProperty('--draw', String(t));
        if (el.matches('li')) el.classList.toggle('is-on', t > 0.85);
      });
    });
    var core = document.querySelector('.did-core');
    if (core) {
      core.style.opacity = String(1 - sceneT);
      core.style.transform = 'scale(' + (1 - 0.28 * sceneT).toFixed(3) + ')';
    }
    var stage = document.querySelector('.orbit-stage');
    if (stage) stage.classList.toggle('is-scene', sceneT > 0.08 && (reduced || zoom > 0.2));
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

  function update() {
    if (!stages.length || !label || !bar) return;
    var track = document.getElementById('orbit-story');
    var hold = document.getElementById('orbit-pin');
    var current = 0;
    var local = 0;
    if (track && hold) {
      var rect = track.getBoundingClientRect();
      var scrollable = Math.max(1, track.offsetHeight - hold.offsetHeight);
      var progress = Math.max(0, Math.min(1, -rect.top / scrollable));
      var scaled = progress * stages.length;
      current = Math.min(stages.length - 1, Math.floor(scaled));
      local = scaled - current;
      if (progress >= 1) {
        current = stages.length - 1;
        local = 1;
      }
    }
    var travel = 0;
    var zoom = 0;
    var sceneT = 0;
    if (local < 0.18) {
      travel = ease(local / 0.18);
    } else if (local < 0.38) {
      travel = 1;
      zoom = ease((local - 0.18) / 0.2);
    } else if (local < 0.78) {
      travel = 1;
      zoom = 1;
      sceneT = ease((local - 0.38) / 0.4);
    } else {
      travel = 1;
      zoom = 1 - ease((local - 0.78) / 0.22);
      sceneT = 1 - ease((local - 0.78) / 0.16);
    }
    if (current === stages.length - 1 && local > 0.72) {
      var leave = ease((local - 0.72) / 0.26);
      zoom = 1 - leave;
      sceneT = 1 - leave;
    }
    var active = stages[current];
    showStage(active, current);
    driveOrbit(active.getAttribute('data-phase'), travel, local);
    applyCamera(current, reduced ? 0 : zoom, sceneT > 0.15);
    paintScene(current, sceneT, reduced ? 1 : zoom);
    if (reduced) applyCamera(current, 0, false);
    var pinEl = document.getElementById('orbit-pin');
    if (pinEl && track) {
      var rect2 = track.getBoundingClientRect();
      var scrollable2 = Math.max(1, track.offsetHeight - hold.offsetHeight);
      var progress2 = Math.max(0, Math.min(1, -rect2.top / scrollable2));
      pinEl.style.opacity = progress2 > 0.985 ? String(1 - (progress2 - 0.985) / 0.015 * 0.35) : '1';
    }
  }
  if (stages.length && label && bar) {
    measureOrbit();
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', function () { measureOrbit(); update(); });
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
    var tokLayout = null;
    function measureTok() {
      var w = tokBoard.clientWidth;
      var h = tokBoard.clientHeight;
      var cardW = Math.min(196, Math.max(148, w * 0.52));
      if (w > 800) cardW = 220;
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
      var mint = paperSpan(p, 1.05, 1.55);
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
      var ledgerX = (L.w - ledgerW) / 2;
      var ledgerY = fileY + L.cardH * fileScale + 10;
      if (ledgerY + 36 > L.h) ledgerY = L.h - 38;
      paperPlace(ledger, ledgerX, ledgerY, 1, ledgerIn * (1 - paperSpan(p, 2.82, 3.02)));
      ledger.style.zIndex = '3';
      if (tick) tick.style.opacity = String(paperSpan(p, 2.4, 2.7) * (1 - partiesIn));

      paperPlace(origin, partyX, partyY, 1, partiesIn * (1 - titleClear));
      paperPlace(investor, partyX + partyW + partyGap, partyY, 1, partiesIn * (1 - titleClear));
      paperPlace(servicer, partyX + (partyW + partyGap) * 2, partyY, 1, partiesIn * (1 - titleClear));
      origin.classList.toggle('is-on', partiesIn > 0.6 && toInvestor < 0.5);
      investor.classList.toggle('is-on', toInvestor >= 0.5 && toServicer < 0.5);
      servicer.classList.toggle('is-on', toServicer >= 0.5);

      var docs = document.getElementById('tok-docs');
      var docOn = [
        paperSpan(p, 3.2, 3.45),
        paperSpan(p, 3.38, 3.62),
        paperSpan(p, 3.55, 3.8),
        paperSpan(p, 3.72, 3.98),
        paperSpan(p, 4.15, 4.4),
        paperSpan(p, 4.35, 4.6),
        paperSpan(p, 5.15, 5.4),
        paperSpan(p, 5.4, 5.68)
      ];
      docs.querySelectorAll('li').forEach(function (item, i) {
        var on = docOn[i] * (1 - titleIn);
        item.style.maxHeight = (on * 16).toFixed(1) + 'px';
        item.style.opacity = String(on);
        item.style.marginBottom = (on * 2).toFixed(1) + 'px';
      });
      var diligenceOn = paperSpan(p, 4.2, 4.5) * (1 - paperSpan(p, 4.92, 5.08));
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

      paintNarration('tok-slide-now', 'tok-slide-next', 'tok-count', tokNarration, index, local);
    }
    function updateTok() {
      if (reduced) {
        measureTok();
        renderTok(tokSteps.length - 1, 1);
        var list = document.getElementById('tok-static-steps');
        if (list) list.hidden = false;
        tokPin.style.height = 'auto';
        return;
      }
      var rect = tokStory.getBoundingClientRect();
      var scrollable = Math.max(1, tokStory.offsetHeight - tokPin.offsetHeight);
      var progress = Math.max(0, Math.min(1, -rect.top / scrollable));
      var scaled = progress * tokSteps.length;
      var index = Math.min(tokSteps.length - 1, Math.floor(scaled));
      var local = scaled - index;
      if (progress >= 1) {
        index = tokSteps.length - 1;
        local = 1;
      }
      renderTok(index, local);
    }
    measureTok();
    updateTok();
    window.addEventListener('scroll', updateTok, { passive: true });
    window.addEventListener('resize', function () { measureTok(); updateTok(); });
    window.addEventListener('orientationchange', function () { measureTok(); updateTok(); });
  }
})();
