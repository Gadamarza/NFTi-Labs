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
      if (next) next.classList.remove('is-on');
      var grantLine = document.getElementById('grant-line');
      if (grantLine) grantLine.style.opacity = t > 0.02 ? '1' : '0';
    } else if (phase === 'next') {
      litUntil = 7;
      px = nodes[7].x;
      py = nodes[7].y;
      narrIndex = 9;
      if (next) next.classList.add('is-on');
      var grantDone = document.getElementById('grant-line');
      if (grantDone) grantDone.style.opacity = '1';
      document.querySelectorAll('.next-ring').forEach(function (ring, i) {
        ring.classList.toggle('is-on', travel > i * 0.28);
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
      if (next) next.classList.remove('is-on');
      var grantKeep = document.getElementById('grant-line');
      if (grantKeep) grantKeep.style.opacity = '1';
    }
    paintNarration('orbit-slide-now', 'orbit-slide-next', 'orbit-count', orbitNarration, narrIndex, 0);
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
      lasLayout = { w: w, h: h, cardW: cardW, cardH: cardH };
      lasBoard.querySelectorAll('.paper-card').forEach(function (card) {
        card.style.width = cardW + 'px';
        card.style.height = cardH + 'px';
      });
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
        if (p > 8.9) opacity = 0;
        paperPlace(card, x, y, 1, opacity);
        card.querySelectorAll('span, em, i').forEach(function (bit) { bit.style.opacity = stack > 0.7 ? '0' : '1'; });
        card.style.zIndex = String(3 - i);
        var fly = paperSpan(p, 4.18 + i * 0.28, 4.4 + i * 0.28);
        var chipOpacity = fly > 0.04 && fly < 0.9 ? 1 : 0;
        paperPlace(chip, paperLerp(midX + 16, stackX + 14, fly), paperLerp(centerY + 48, stackY + 70, fly), 1, chipOpacity);
        if (field) field.classList.toggle('is-on', fly > 0.82 || p > 5);
      });

      var id = document.getElementById('las-id');
      var idEnter = paperSpan(p, 5.02, 5.2);
      var idFocus = paperSpan(p, 5.2, 5.36);
      var idLeave = paperSpan(p, 5.78, 5.96);
      var focus = idFocus * (1 - idLeave);
      var fit = Math.min((L.w - 12) / L.cardW, (L.h - 12) / L.cardH, 2.05);
      var idScale = paperLerp(1, fit, focus);
      var idX = paperLerp(L.w + 12, leftX, idEnter);
      var idY = centerY;
      if (focus > 0) {
        idX = paperLerp(leftX, (L.w - L.cardW * idScale) / 2, focus);
        idY = paperLerp(centerY, Math.max(4, (L.h - L.cardH * idScale) / 2), focus);
      }
      if (idLeave > 0) {
        idX = paperLerp((L.w - L.cardW * idScale) / 2, stackX + L.cardW * 0.58, idLeave);
        idY = paperLerp(Math.max(4, (L.h - L.cardH * idScale) / 2), stackY + L.cardH * 0.62, idLeave);
        idScale = paperLerp(fit, 0.34, idLeave);
      }
      paperPlace(id, idX, idY, idScale, p < 5.02 ? 0 : idEnter);
      id.style.zIndex = '6';
      var reveal = paperClamp((p - 5.34) / 0.4);
      id.querySelectorAll('.id-on, .id-off').forEach(function (line) {
        line.style.opacity = (focus > 0.15 && idLeave < 0.35) || (p > 5.34 && idLeave < 0.35) ? '' : '0';
      });
      id.querySelectorAll('.id-on').forEach(function (line, i) {
        line.classList.toggle('is-on', reveal > i * 0.16 || p > 6);
      });
      id.querySelectorAll('.id-off').forEach(function (line, i) {
        var strike = p > 6 ? 1 : paperClamp((reveal - 0.82 - i * 0.04) / 0.04);
        line.style.setProperty('--strike', String(strike));
      });
      if (focus > 0.05) {
        paperPlace(record, stackX, stackY, 1, paperLerp(1, 0.12, focus));
        ['credit', 'employment', 'asset'].forEach(function (name, i) {
          var card = lasBoard.querySelector('[data-paper="' + name + '"]');
          paperPlace(card, stackX + 8 + i * 5, stackY + 8 + i * 5, 1, paperLerp(1, 0, focus));
        });
      }
      var web3 = record.querySelector('[data-field="web3"]');
      if (web3) web3.classList.toggle('is-on', idLeave > 0.8 || p > 6);
      var seal = document.getElementById('las-seal');
      if (seal) seal.style.opacity = idLeave > 0.85 || p > 6 ? '1' : '0';

      var verified = p > 6.15;
      lasBadge.textContent = verified ? 'VERIFIED' : 'IN REVIEW';
      lasBadge.classList.toggle('is-verified', verified);
      document.getElementById('las-title').textContent = p > 7.3 ? 'SEALED RECORD' : (verified ? 'VERIFIED RECORD' : 'RECORD');

      var ledger = document.getElementById('las-ledger');
      var ledgerIn = paperSpan(p, 7.15, 7.55);
      var ledgerY = Math.min(L.h - L.cardH - 4, centerY + 18);
      paperPlace(ledger, leftX, ledgerY, 1, p > 8.2 ? paperLerp(ledgerIn, 0, paperSpan(p, 8.2, 8.6)) : ledgerIn);
      var hash = document.getElementById('las-hash');
      var hashT = paperSpan(p, 7.45, 8.05);
      paperPlace(hash, paperLerp(stackX + 18, leftX + 16, hashT), paperLerp(stackY + L.cardH - 28, ledgerY + 52, hashT), 1, hashT > 0.04 && hashT < 0.96 ? 1 : 0);

      var under = document.getElementById('las-underwrite');
      var underIn = paperSpan(p, 8.05, 8.4);
      paperPlace(under, rightX, centerY, 1, underIn);
      if (p > 8.55) {
        var land = paperSpan(p, 8.55, 8.95);
        paperPlace(record, paperLerp(stackX, leftX, land), centerY, 1, 1);
        ['credit', 'employment', 'asset'].forEach(function (name, i) {
          var card = lasBoard.querySelector('[data-paper="' + name + '"]');
          paperPlace(card, paperLerp(stackX + 8 + i * 5, leftX + 8 + i * 5, land), centerY + 8 + i * 5, 1, 1);
        });
        paperPlace(id, leftX + L.cardW * 0.58, centerY + L.cardH * 0.62, 0.34, 1 - land);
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
      losLayout = { w: w, h: h, cardW: cardW, cardH: cardH };
      losBoard.querySelectorAll('.paper-card').forEach(function (card) {
        card.style.width = cardW + 'px';
        card.style.height = cardH + 'px';
      });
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
      paperPlace(arrive, p >= 10 ? leftX : centerX, p >= 10 ? centerY : arriveY, 1, p >= 10 ? 1 : arriveIn);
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
      paperPlace(ledger, rightX, centerY, 1, p < 8.45 ? 0 : (p > 10 ? 0 : ledgerIn));
      var hash = document.getElementById('los-hash');
      var hashT = paperSpan(p, 8.55, 8.95);
      paperPlace(hash, paperLerp(leftX + 16, rightX + 16, hashT), paperLerp(centerY + L.cardH - 30, centerY + 54, hashT), 1, hashT > 0.05 && hashT < 0.95 ? 1 : 0);

      var funded = p > 9.2;
      losBadge.textContent = funded ? 'FUNDED' : (p > 1 ? 'IN PROGRESS' : 'PENDING');
      losBadge.classList.toggle('is-verified', funded);
      document.getElementById('los-title').textContent = funded ? 'FUNDED FILE' : 'LOAN FILE';
      if (p > 9 && p < 10) paperPlace(file, rightX, centerY, 1, 1);

      var next = document.getElementById('los-next');
      var nextIn = paperSpan(p, 10.05, 10.45);
      paperPlace(next, rightX, centerY, 1, p < 10 ? 0 : nextIn);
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
    return;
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

  function applyCamera(index, zoom) {
    var cam = document.getElementById('orbit-camera');
    var svg = document.getElementById('did-orbit');
    if (!cam || !svg) return;
    if (reduced || zoom <= 0.001) {
      cam.style.transform = 'translate(0px, 0px) scale(1)';
      return;
    }
    var focus = zoneFocus(index);
    var prev = cam.style.transform;
    cam.style.transform = 'none';
    var camRect = cam.getBoundingClientRect();
    var svgRect = svg.getBoundingClientRect();
    cam.style.transform = prev;
    var camW = camRect.width;
    var camH = camRect.height;
    var svgW = svgRect.width;
    var svgH = svgRect.height;
    var svgLeft = svgRect.left - camRect.left;
    var svgTop = svgRect.top - camRect.top;
    var px = svgLeft + (focus.x / 520) * svgW;
    var py = svgTop + (focus.y / 452) * svgH;
    var scale = 1 + (window.innerWidth < 800 ? 1.15 : 1.35) * zoom;
    var tx = -scale * (px - camW / 2) * zoom;
    var ty = -scale * (py - camH / 2) * zoom;
    cam.style.transform = 'translate(' + tx.toFixed(1) + 'px, ' + ty.toFixed(1) + 'px) scale(' + scale.toFixed(3) + ')';
  }

  function paintScene(index, sceneT, zoom) {
    var cam = document.getElementById('orbit-camera');
    var scenes = document.querySelectorAll('.orbit-scene');
    scenes.forEach(function (scene) {
      var on = Number(scene.getAttribute('data-scene')) === index && sceneT > 0.02;
      scene.classList.toggle('is-on', on);
      scene.style.opacity = on ? String(Math.min(1, sceneT * 1.4)) : '0';
      if (!on) return;
      scene.querySelectorAll('[data-beat]').forEach(function (el) {
        var beat = Number(el.getAttribute('data-beat'));
        el.classList.toggle('is-on', sceneT > beat * 0.22);
      });
    });
    var stage = document.querySelector('.orbit-stage');
    if (stage) stage.classList.toggle('is-scene', sceneT > 0.08 && (reduced || zoom > 0.55));
  }

  function driveOrbit(phaseAttr, travel) {
    if (phaseAttr === 'grant') setOrbit('grant', travel);
    else if (phaseAttr === 'next') setOrbit('next', travel);
    else setOrbit(parseInt(phaseAttr, 10) || 0, travel);
  }

  function ease(t) {
    t = Math.max(0, Math.min(1, t));
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  function update() {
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
    if (current === stages.length - 1 && local > 0.78) {
      zoom = 1;
      sceneT = 1;
    }
    var active = stages[current];
    showStage(active, current);
    driveOrbit(active.getAttribute('data-phase'), travel);
    applyCamera(current, reduced ? 0 : zoom);
    paintScene(current, sceneT, reduced ? 1 : zoom);
    if (reduced) applyCamera(current, 0);
  }
  update();
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
})();
